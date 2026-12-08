// customer.controller.js: HTTP layer for customers. shopId always comes from req.user.

import * as customerService from '../services/customer.service.js';
import { lookupQuerySchema } from '../validators/job.schemas.js';
import { AppError } from '../utils/AppError.js';

// GET /api/customers/lookup?phone=98765%2043210
// Used by the intake form: "is this phone already one of our customers?"
export async function lookup(req, res) {
  // Validated here rather than with validate(): in Express 5, req.query is
  // read-only, so there's no cleaned version to put back on the request.
  const result = lookupQuerySchema.safeParse(req.query);
  if (!result.success) throw new AppError('Enter a valid phone number', 400);

  const customer = await customerService.findCustomerByPhone(req.user.shopId, result.data.phone);
  res.status(200).json({ customer }); // null when not found: not an error, just "new customer"
}

// GET /api/customers/:id
export async function getOne(req, res) {
  const { customer, jobs } = await customerService.getCustomerWithJobs(req.user.shopId, req.params.id);
  res.status(200).json({ customer, jobs });
}
