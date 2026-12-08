// customer.service.js: customer rules. EVERY query includes shopId (D-021),
// so one shop can never read or change another shop's customers.

import { Customer } from '../models/Customer.js';
import { Job } from '../models/Job.js';
import { AppError } from '../utils/AppError.js';

export function findCustomerByPhone(shopId, phone) {
  return Customer.findOne({ shopId, phone });
}

/**
 * Job intake: reuse the shop's customer with this phone, or create them.
 * An existing customer's name is NOT overwritten by what was typed at intake.
 */
export async function findOrCreateCustomer(shopId, { phone, name }) {
  const existing = await findCustomerByPhone(shopId, phone);
  if (existing) return existing;

  try {
    return await Customer.create({ shopId, phone, name });
  } catch (err) {
    // Two intakes for the same new phone at the same moment: the unique index
    // lets only one insert win. The loser simply uses the winner's customer.
    if (err.code === 11000) return findCustomerByPhone(shopId, phone);
    throw err;
  }
}

/**
 * A customer and all their jobs, newest first.
 */
export async function getCustomerWithJobs(shopId, customerId) {
  // Scoped by shopId: another shop's customer id returns null → 404,
  // which doesn't even reveal that the id exists (T-08).
  const customer = await Customer.findOne({ _id: customerId, shopId });
  if (!customer) throw new AppError('Customer not found', 404);

  const jobs = await Job.find({ shopId, customer: customer._id }).sort({ createdAt: -1, _id: -1 });
  return { customer, jobs };
}
