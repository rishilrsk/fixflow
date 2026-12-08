// tracking.service.js: what a CUSTOMER sees through their tracking link.
//
// This is the only data FixFlow shows without a login, so the response is
// built field by field (an allow-list, T-12). Adding a field to the Job model
// can never leak it here by accident.

import { Job } from '../models/Job.js';
import { AppError } from '../utils/AppError.js';

export async function getTrackedJob(token) {
  const job = await Job.findOne({ trackingToken: token })
    .select('jobNumber device status statusHistory createdAt shopId')
    .populate('shopId', 'name phone');
  if (!job) throw new AppError('Tracking link not found', 404);

  return {
    jobNumber: job.jobNumber,
    device: { type: job.device.type, brand: job.device.brand, model: job.device.model }, // no serial
    status: job.status,
    receivedAt: job.createdAt,
    // Statuses and dates only: staff notes and who made each change stay internal.
    timeline: job.statusHistory.map((entry) => ({ status: entry.status, at: entry.at })),
    shop: { name: job.shopId.name, phone: job.shopId.phone ?? null },
  };
}
