// tracking.service.js: what a CUSTOMER sees through their tracking link, and
// the one thing they can do there: answer the estimate (D-142).
//
// This is the only data FixFlow shows without a login, so the response is
// built field by field (an allow-list, T-12). Adding a field to the Job model
// can never leak it here by accident.

import { Job } from '../models/Job.js';
import { AppError } from '../utils/AppError.js';
import { billing } from './job.service.js';

// The job's id and shop, for live updates (D-177). Never sent to the customer.
export async function findJobRef(token) {
  const job = await Job.findOne({ trackingToken: token }).select('_id shopId');
  if (!job) throw new AppError('Tracking link not found', 404);
  return job;
}

export async function getTrackedJob(token) {
  const job = await Job.findOne({ trackingToken: token })
    .select('jobNumber device status statusHistory createdAt shopId estimate amountPaid')
    .populate('shopId', 'name phone');
  if (!job) throw new AppError('Tracking link not found', 404);

  return {
    jobNumber: job.jobNumber,
    device: { type: job.device.type, brand: job.device.brand, model: job.device.model }, // no serial
    status: job.status,
    receivedAt: job.createdAt,
    // Statuses and dates only: staff notes and who made each change stay internal.
    timeline: job.statusHistory.map((entry) => ({ status: entry.status, at: entry.at })),
    // The quote, written FOR the customer. Parts, costs and payments stay internal.
    estimate: job.estimate ? { amount: job.estimate.amount, details: job.estimate.details ?? null } : null,
    balanceDue: billing(job).balance, // null until they approved
    shop: { name: job.shopId.name, phone: job.shopId.phone ?? null },
  };
}

/**
 * The customer approves or declines the estimate from their tracking link.
 * Approve → IN_REPAIR, decline → RETURN_UNREPAIRED, recorded "by the customer".
 */
export async function decideEstimate(token, decision) {
  const approved = decision === 'approve';
  const status = approved ? 'IN_REPAIR' : 'RETURN_UNREPAIRED';
  const now = new Date();

  const set = { status };
  if (approved) set['estimate.approvedAt'] = now;

  // ATOMIC and ONE-TIME: only a job that is STILL waiting for an answer (and has
  // a quote) matches. A double tap, a second device, or staff recording a phone
  // answer at the same moment: whoever is first wins, the rest get 409.
  const job = await Job.findOneAndUpdate(
    { trackingToken: token, status: 'AWAITING_APPROVAL', estimate: { $ne: null } },
    {
      $set: set,
      $push: {
        statusHistory: {
          status,
          note: approved ? 'Estimate approved online by the customer' : 'Estimate declined online by the customer',
          byCustomer: true, // no staff member: changedBy stays empty
          at: now,
        },
      },
    }
  );

  if (!job) {
    if (!(await Job.exists({ trackingToken: token }))) throw new AppError('Tracking link not found', 404);
    throw new AppError('This estimate has already been answered', 409);
  }
  return getTrackedJob(token);
}
