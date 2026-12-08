// job.service.js: job rules. Every query is scoped by shopId (D-021).

import { Job } from '../models/Job.js';
import { Shop } from '../models/Shop.js';
import { AppError } from '../utils/AppError.js';
import { findOrCreateCustomer } from './customer.service.js';

export const PAGE_SIZE = 20;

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

export async function createJob(shopId, { customer, device, problem, accessories }) {
  const customerDoc = await findOrCreateCustomer(shopId, customer);
  const jobNumber = await nextJobNumber(shopId);

  const job = await Job.create({
    shopId, // from the token, never from the request body
    jobNumber, // generated here, never from the request body
    customer: customerDoc._id,
    device,
    problem,
    accessories,
    // status is left to the schema default ('RECEIVED')
  });

  // Return it with the customer filled in, the same shape as getJob().
  return job.populate('customer', 'name phone');
}

/**
 * One page of the shop's jobs, newest first.
 */
export async function listJobs(shopId, page) {
  const filter = { shopId };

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
  const job = await Job.findOne({ _id: jobId, shopId }).populate('customer', 'name phone');
  if (!job) throw new AppError('Job not found', 404);
  return job;
}
