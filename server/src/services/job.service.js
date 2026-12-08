// job.service.js: job rules. Every query is scoped by shopId (D-021).

import { randomBytes } from 'node:crypto';

import { Job } from '../models/Job.js';
import { Shop } from '../models/Shop.js';
import { AppError } from '../utils/AppError.js';
import { findOrCreateCustomer } from './customer.service.js';
import { STATUS_GROUPS, canTransition } from '../workflow/jobStatus.js';

export const PAGE_SIZE = 20;

// What every single-job response fills in: the customer, and the NAME of whoever
// made each status change (the timeline shows "by Ravi Kumar").
const JOB_DETAILS = [
  { path: 'customer', select: 'name phone' },
  { path: 'statusHistory.changedBy', select: 'name' },
];

/**
 * Next job number for a shop: FF-1001, FF-1002, ...
 *
 * $inc is ATOMIC: MongoDB adds 1 and returns the new value in one step, so two
 * simultaneous intakes always get different numbers. "Count the jobs and add 1"
 * would give both of them the same number (a race condition, D-019).
 */
async function nextJobNumber(shopId) {
  const shop = await Shop.findOneAndUpdate(
    { _id: shopId },
    { $inc: { jobCounter: 1 } },
    { returnDocument: 'after' } // give back the document AFTER the increment
  );
  return `FF-${1000 + shop.jobCounter}`;
}

// 16 random bytes = 128 bits from the operating system's secure random source,
// written as 22 URL-safe characters. Guessing one is practically impossible
// (more combinations than grains of sand on Earth, many times over).
const newTrackingToken = () => randomBytes(16).toString('base64url');

export async function createJob(shopId, userId, { customer, device, problem, accessories }) {
  const customerDoc = await findOrCreateCustomer(shopId, customer);
  const jobNumber = await nextJobNumber(shopId);

  const job = await Job.create({
    shopId, // from the token, never from the request body
    jobNumber, // generated here, never from the request body
    customer: customerDoc._id,
    device,
    problem,
    accessories,
    // status is left to the schema default ('RECEIVED'); the timeline starts here
    statusHistory: [{ status: 'RECEIVED', changedBy: userId }],
    trackingToken: newTrackingToken(),
  });

  // Same shape as getJob().
  return job.populate(JOB_DETAILS);
}

/**
 * One page of the shop's jobs, newest first.
 * view: 'active' | 'ready' | 'closed' limits it to one tab; anything else = all jobs.
 */
export async function listJobs(shopId, page, view) {
  const filter = { shopId };
  // Object.hasOwn, not STATUS_GROUPS[view]: a view named "constructor" or
  // "__proto__" must not reach into the object's built-in properties.
  if (Object.hasOwn(STATUS_GROUPS, view)) filter.status = { $in: STATUS_GROUPS[view] };

  // Run the page query and the count at the same time.
  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .sort({ createdAt: -1, _id: -1 }) // _id breaks ties between jobs created in the same millisecond
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      // POPULATE: replace each job's customer id with { _id, name, phone }.
      // Mongoose runs ONE extra query for all customers on the page, not one per job.
      .populate('customer', 'name phone'),
    Job.countDocuments(filter),
  ]);

  return {
    jobs,
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
  };
}

export async function getJob(shopId, jobId) {
  const job = await Job.findOne({ _id: jobId, shopId }).populate(JOB_DETAILS);
  if (!job) throw new AppError('Job not found', 404);
  return job;
}

/**
 * Move a job to its next status, enforcing the state machine (D-004, T-10).
 */
export async function changeStatus(shopId, jobId, userId, { status, note }) {
  // 1. Read the current status (scoped by shop, as always).
  const current = await Job.findOne({ _id: jobId, shopId }).select('status');
  if (!current) throw new AppError('Job not found', 404);

  // 2. Is this move allowed from where the job is now?
  if (!canTransition(current.status, status)) {
    throw new AppError(`A job can't move from ${current.status} to ${status}`, 409);
  }

  // 3. Save it, but ONLY IF the status is still what we just checked.
  //    Between steps 1 and 3 a colleague may have changed the job. Putting
  //    `status: current.status` in the filter makes check-and-save one atomic
  //    step in MongoDB: if the status moved meanwhile, nothing matches and
  //    nothing is written. ("Optimistic concurrency", D-097.)
  const job = await Job.findOneAndUpdate(
    { _id: jobId, shopId, status: current.status },
    {
      $set: { status },
      $push: { statusHistory: { status, note, changedBy: userId, at: new Date() } },
    },
    { returnDocument: 'after', runValidators: true }
  ).populate(JOB_DETAILS);

  if (!job) {
    throw new AppError('Someone else just updated this job. Refresh to see its latest status.', 409);
  }
  return job;
}
