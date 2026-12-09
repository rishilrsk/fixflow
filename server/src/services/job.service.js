// job.service.js: job rules. Every query is scoped by shopId (D-021).

import { randomBytes } from 'node:crypto';

import { Customer } from '../models/Customer.js';
import { Job } from '../models/Job.js';
import { Part } from '../models/Part.js';
import { Shop } from '../models/Shop.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { findOrCreateCustomer } from './customer.service.js';
import { STATUS_GROUPS, canTransition } from '../workflow/jobStatus.js';

export const PAGE_SIZE = 20;

// What every single-job response fills in: the customer, who it's assigned to,
// and the NAME of whoever made each status change (the timeline shows "by Ravi Kumar").
const JOB_DETAILS = [
  { path: 'customer', select: 'name phone' },
  { path: 'assignedTo', select: 'name' },
  { path: 'statusHistory.changedBy', select: 'name' },
  { path: 'partsUsed.addedBy', select: 'name' },
  { path: 'payments.recordedBy', select: 'name' },
  { path: 'payments.deletedBy', select: 'name' },
];

// Closed jobs can't take parts: the device has left the bench.
const CLOSED = STATUS_GROUPS.closed;

/**
 * May this user work on this job (move it, add parts, record payments)?
 * The owner: any job. A technician: only jobs assigned to them (D-132).
 */
export function canWork(user, job) {
  const assigneeId = job.assignedTo?._id ?? job.assignedTo; // populated or not
  return user.role === 'owner' || (assigneeId != null && String(assigneeId) === user.id);
}

// The extra filter that makes a technician's update atomic with the check:
// "...and it's STILL assigned to me" (a reassignment a second ago → no match).
const stillMine = (user) => (user.role === 'technician' ? { assignedTo: user.id } : {});

/**
 * What the customer owes (D-139): the quoted price, once they approved it.
 * Before approval, after a decline, or on a cancelled job: nothing is due (total null).
 */
export function billing(job) {
  const due = job.estimate?.approvedAt && job.status !== 'CANCELLED';
  const total = due ? job.estimate.amount : null;
  return { total, paid: job.amountPaid, balance: total === null ? null : total - job.amountPaid };
}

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

// Turn typed text into a regular expression that matches it LITERALLY.
// Without escaping, "a.*" or "(((" typed in the search box would be regex code:
// wrong results, errors, or a pattern slow enough to stall the database (ReDoS, T-07).
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const MAX_SEARCH_LENGTH = 50;

/**
 * Which jobs match a search (D-150): job number, device brand/model, or the
 * customer's name or phone. Case-insensitive, "contains". Always within the shop.
 */
async function searchFilter(shopId, q) {
  const text = new RegExp(escapeRegex(q), 'i');
  // Phones are stored without spaces or dashes, so search "98765 43210" as "9876543210".
  const digits = q.replace(/[\s\-().]/g, '');
  const phone = /^\+?\d{3,}$/.test(digits) ? new RegExp(escapeRegex(digits)) : null;

  // Step 1: the shop's customers whose name (or phone) matches. Capped: a search
  // matching hundreds of customers is too vague to be useful anyway.
  const customers = await Customer.find({ shopId, $or: [{ name: text }, ...(phone ? [{ phone }] : [])] })
    .select('_id')
    .limit(200);

  // Step 2: jobs that match directly, or belong to one of those customers.
  return {
    $or: [
      { jobNumber: text },
      { 'device.brand': text },
      { 'device.model': text },
      { customer: { $in: customers.map((c) => c._id) } },
    ],
  };
}

/**
 * One page of the shop's jobs, newest first.
 *   view: 'active' | 'ready' | 'closed' → one tab; 'mine' → my open jobs (D-151);
 *         anything else = all jobs.
 *   q:    search text (D-150). A search looks through ALL the shop's jobs, whatever the tab.
 */
export async function listJobs(shopId, page, view, { userId, q } = {}) {
  const filter = { shopId };
  if (q) {
    Object.assign(filter, await searchFilter(shopId, q));
  } else if (view === 'mine') {
    filter.assignedTo = userId;
    filter.status = { $nin: STATUS_GROUPS.closed };
  } else if (Object.hasOwn(STATUS_GROUPS, view)) {
    // Object.hasOwn, not STATUS_GROUPS[view]: a view named "constructor" or
    // "__proto__" must not reach into the object's built-in properties.
    filter.status = { $in: STATUS_GROUPS[view] };
  }

  // Run the page query and the count at the same time.
  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .sort({ createdAt: -1, _id: -1 }) // _id breaks ties between jobs created in the same millisecond
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      // POPULATE: replace each job's customer id with { _id, name, phone }.
      // Mongoose runs ONE extra query for all customers on the page, not one per job.
      .populate('customer', 'name phone')
      .populate('assignedTo', 'name'),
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
 * user = req.user. Owners may move any job; technicians only jobs assigned to them (D-132).
 */
export async function changeStatus(shopId, jobId, user, { status, note, estimate }) {
  // 1. Read the current status (scoped by shop, as always).
  const current = await Job.findOne({ _id: jobId, shopId }).select('status assignedTo');
  if (!current) throw new AppError('Job not found', 404);

  if (!canWork(user, current)) {
    throw new AppError('Only the technician assigned to this job can change its status', 403);
  }

  // 2. Is this move allowed from where the job is now?
  if (!canTransition(current.status, status)) {
    throw new AppError(`A job can't move from ${current.status} to ${status}`, 409);
  }

  // 3. Save it, but ONLY IF the status is still what we just checked.
  //    Between steps 1 and 3 a colleague may have changed the job. Putting
  //    `status: current.status` in the filter makes check-and-save one atomic
  //    step in MongoDB: if the status moved meanwhile, nothing matches and
  //    nothing is written. ("Optimistic concurrency", D-097.)
  //    For a technician the filter ALSO says "still assigned to me", so a job
  //    the owner reassigned a moment ago can't be moved by its old technician.
  const filter = { _id: jobId, shopId, status: current.status, ...stillMine(user) };

  const set = { status };
  // "Diagnosis done: ask customer" carries the quote; it's saved in the same step (D-141).
  if (status === 'AWAITING_APPROVAL') set.estimate = estimate;
  // Approved (by phone, recorded by staff): from now on the quote is the bill.
  if (current.status === 'AWAITING_APPROVAL' && status === 'IN_REPAIR') set['estimate.approvedAt'] = new Date();

  const job = await Job.findOneAndUpdate(
    filter,
    {
      $set: set,
      $push: { statusHistory: { status, note, changedBy: user.id, at: new Date() } },
    },
    { returnDocument: 'after', runValidators: true }
  ).populate(JOB_DETAILS);

  if (!job) {
    throw new AppError('Someone else just updated this job. Refresh to see its latest status.', 409);
  }
  return job;
}

/**
 * Assign a job, unassign it (userId = null), or claim it ("Assign to me").
 * user = req.user (D-131):
 *   owner      → any ACTIVE member of their own shop, or nobody;
 *   technician → only themselves, and only if the job is unassigned.
 */
export async function assignJob(shopId, jobId, user, userId) {
  if (user.role === 'technician') {
    if (userId !== user.id) {
      throw new AppError('You can only assign unassigned jobs to yourself', 403);
    }
    // ATOMIC claim: "set me as assignee, but only if nobody (or already me) is,
    // and the job is still open". Two technicians pressing "Assign to me" at the
    // same moment: MongoDB lets exactly one of the two updates match; the other gets null → 409.
    const job = await Job.findOneAndUpdate(
      { _id: jobId, shopId, assignedTo: { $in: [null, user.id] }, status: { $nin: CLOSED } },
      { $set: { assignedTo: user.id } },
      { returnDocument: 'after' }
    ).populate(JOB_DETAILS);
    if (job) return job;

    const existing = await Job.findOne({ _id: jobId, shopId }).select('status');
    if (!existing) throw new AppError('Job not found', 404);
    if (CLOSED.includes(existing.status)) throw new AppError('This job is closed', 409);
    throw new AppError('This job is already assigned to someone else', 409);
  }

  // Owner. The id came from the request, so check it's really an active member
  // of THIS shop; never trust an id just because it looks valid (T-08).
  if (userId !== null && !(await User.exists({ _id: userId, shopId, isActive: true }))) {
    throw new AppError('Choose an active member of your staff', 400);
  }

  const job = await Job.findOneAndUpdate(
    { _id: jobId, shopId },
    { $set: { assignedTo: userId } },
    { returnDocument: 'after' }
  ).populate(JOB_DETAILS);
  if (!job) throw new AppError('Job not found', 404);
  return job;
}

// Read the job once to give a precise error, before the atomic update.
async function findWorkableJob(shopId, jobId, user, action) {
  const job = await Job.findOne({ _id: jobId, shopId }).select('status assignedTo estimate amountPaid partsUsed');
  if (!job) throw new AppError('Job not found', 404);
  if (!canWork(user, job)) throw new AppError(`Only the technician assigned to this job can ${action}`, 403);
  return job;
}

const changedMeanwhile = () =>
  new AppError('Someone else just updated this job. Refresh to see its latest state.', 409);

/**
 * Use a part on a job: take it out of stock, then record it on the job (D-143).
 */
export async function addPart(shopId, jobId, user, { partId, quantity }) {
  const current = await findWorkableJob(shopId, jobId, user, 'add parts');
  if (CLOSED.includes(current.status)) throw new AppError('This job is closed', 409);

  // 1. Take from stock ATOMICALLY: "subtract, but only if there are enough".
  //    Two technicians grabbing the last screen at once: MongoDB applies the
  //    updates one at a time, so the second no longer matches (T-15).
  const part = await Part.findOneAndUpdate(
    { _id: partId, shopId, stock: { $gte: quantity } },
    { $inc: { stock: -quantity } },
    { returnDocument: 'after' }
  );
  if (!part) {
    const existing = await Part.findOne({ _id: partId, shopId }).select('name stock');
    if (!existing) throw new AppError('Choose a part from your inventory', 400);
    throw new AppError(`Only ${existing.stock} × ${existing.name} left in stock`, 409);
  }

  // 2. Record it on the job (still open, still mine).
  const job = await Job.findOneAndUpdate(
    { _id: jobId, shopId, status: { $nin: CLOSED }, ...stillMine(user) },
    {
      $push: {
        partsUsed: { part: part._id, name: part.name, costPrice: part.costPrice, quantity, addedBy: user.id },
      },
    },
    { returnDocument: 'after' }
  ).populate(JOB_DETAILS);

  if (!job) {
    // The job closed or was reassigned between step 1 and 2. Put the stock
    // back: a COMPENSATING action, like registration in Phase 1 (D-046).
    await Part.updateOne({ _id: part._id }, { $inc: { stock: quantity } });
    throw changedMeanwhile();
  }
  return job;
}

/**
 * Take a part off a job (added by mistake, or not needed) and put it back in stock.
 */
export async function removePart(shopId, jobId, user, entryId) {
  const current = await findWorkableJob(shopId, jobId, user, 'remove parts');
  if (CLOSED.includes(current.status)) throw new AppError('This job is closed', 409);
  const entry = current.partsUsed.id(entryId);
  if (!entry) throw new AppError('That part is not on this job', 404);

  // $pull FIRST, with the entry in the filter: if two people press "Remove"
  // together, only one pull matches, so the stock is returned only once.
  const job = await Job.findOneAndUpdate(
    { _id: jobId, shopId, 'partsUsed._id': entryId, status: { $nin: CLOSED }, ...stillMine(user) },
    { $pull: { partsUsed: { _id: entryId } } },
    { returnDocument: 'after' }
  ).populate(JOB_DETAILS);
  if (!job) throw changedMeanwhile();

  await Part.updateOne({ _id: entry.part, shopId }, { $inc: { stock: entry.quantity } });
  return job;
}

/**
 * Record money received (cash / UPI / card). Never more than is due (D-145).
 */
export async function addPayment(shopId, jobId, user, { amount, method }) {
  const current = await findWorkableJob(shopId, jobId, user, 'record payments');
  const { total, balance } = billing(current);
  if (total === null) throw new AppError("Nothing is due yet: the customer hasn't approved an estimate", 409);
  if (amount > balance) throw new AppError(`That's more than the ₹${balance} still due`, 400);

  // The overpayment check is IN the filter, so two payments recorded at the same
  // moment can't add up to more than the total: "only if paid so far ≤ total − amount".
  // Written as "NOT more than" because jobs from before Phase 6b have no amountPaid
  // field at all, and $lte never matches a missing field ($not does).
  const job = await Job.findOneAndUpdate(
    { _id: jobId, shopId, amountPaid: { $not: { $gt: total - amount } }, ...stillMine(user) },
    {
      $push: { payments: { amount, method, recordedBy: user.id } },
      $inc: { amountPaid: amount },
    },
    { returnDocument: 'after' }
  ).populate(JOB_DETAILS);
  if (!job) throw changedMeanwhile();
  return job;
}

/**
 * Owner only: delete a payment entered by mistake (requireRole in the route).
 */
// Owner only (the route checks). The payment STAYS in the list, marked as deleted
// by this user at this time: an audit trail, so money can't vanish without a
// record of who removed it (D-179).
export async function deletePayment(shopId, jobId, paymentId, userId) {
  const current = await Job.findOne({ _id: jobId, shopId }).select('payments');
  const payment = current?.payments.id(paymentId);
  if (!payment || payment.deletedAt) throw new AppError('Payment not found', 404);

  // "Not deleted yet" is IN the filter, so two clicks at once subtract only once.
  // $elemMatch finds the right payment; "payments.$" updates that same one.
  const job = await Job.findOneAndUpdate(
    { _id: jobId, shopId, payments: { $elemMatch: { _id: paymentId, deletedAt: null } } },
    {
      $set: { 'payments.$.deletedAt': new Date(), 'payments.$.deletedBy': userId },
      $inc: { amountPaid: -payment.amount },
    },
    { returnDocument: 'after' }
  ).populate(JOB_DETAILS);
  if (!job) throw new AppError('Payment not found', 404);
  return job;
}
