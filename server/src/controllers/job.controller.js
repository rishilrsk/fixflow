// job.controller.js: HTTP layer for jobs. shopId always comes from req.user (D-021).

import * as jobService from '../services/job.service.js';
import { nextStatuses } from '../workflow/jobStatus.js';
import { jobChanged, partsChanged } from '../live/live.js';

// A single job always travels with the buttons it may show next, whether THIS
// user may press them, and what the customer owes, so the React app never needs
// its own copy of the rules. (The server still checks on every change.)
function withNextSteps(job, user) {
  return {
    job,
    nextStatuses: nextStatuses(job.status),
    canChangeStatus: jobService.canWork(user, job),
    billing: jobService.billing(job),
  };
}

// POST /api/jobs   (body already validated and cleaned by validate(createJobSchema))
export async function create(req, res) {
  const job = await jobService.createJob(req.user.shopId, req.user.id, req.body);
  jobChanged(job); // every open screen of this shop, and the customer's page, reloads it
  res.status(201).json(withNextSteps(job, req.user));
}

// GET /api/jobs?page=2&view=active   or   ?q=priya   or   ?view=mine
export async function list(req, res) {
  // Anything that isn't a positive whole number ("abc", "-3", missing) → page 1.
  const requested = Number.parseInt(String(req.query.page ?? '1'), 10);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;

  // view is only compared against fixed names in the service; String() turns a
  // repeated ?view=a&view=b (an array) into something that simply won't match.
  // Search text: same String() trick, trimmed and cut to a sane length (T-17).
  // Invisible control characters are dropped: a "null" character (%00) can't be
  // sent to MongoDB inside a search pattern and used to crash the request (500).
  const q = String(req.query.q ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, jobService.MAX_SEARCH_LENGTH);

  const result = await jobService.listJobs(req.user.shopId, page, String(req.query.view ?? ''), {
    userId: req.user.id,
    q,
  });
  res.status(200).json(result);
}

// GET /api/jobs/:id
export async function getOne(req, res) {
  const job = await jobService.getJob(req.user.shopId, req.params.id);
  res.status(200).json(withNextSteps(job, req.user));
}

// PATCH /api/jobs/:id/status   body: { status, note?, estimate? }
export async function changeStatus(req, res) {
  const job = await jobService.changeStatus(req.user.shopId, req.params.id, req.user, req.body);
  jobChanged(job);
  res.status(200).json(withNextSteps(job, req.user));
}

// PATCH /api/jobs/:id/assignee   body: { userId | null }
export async function assign(req, res) {
  const job = await jobService.assignJob(req.user.shopId, req.params.id, req.user, req.body.userId);
  jobChanged(job);
  res.status(200).json(withNextSteps(job, req.user));
}

// POST /api/jobs/:id/parts   body: { partId, quantity }
export async function addPart(req, res) {
  const job = await jobService.addPart(req.user.shopId, req.params.id, req.user, req.body);
  jobChanged(job);
  partsChanged(req.user.shopId); // the stock count changed too
  res.status(200).json(withNextSteps(job, req.user));
}

// DELETE /api/jobs/:id/parts/:entryId
export async function removePart(req, res) {
  const job = await jobService.removePart(req.user.shopId, req.params.id, req.user, req.params.entryId);
  jobChanged(job);
  partsChanged(req.user.shopId); // the stock count changed too
  res.status(200).json(withNextSteps(job, req.user));
}

// POST /api/jobs/:id/payments   body: { amount, method }
export async function addPayment(req, res) {
  const job = await jobService.addPayment(req.user.shopId, req.params.id, req.user, req.body);
  jobChanged(job);
  res.status(200).json(withNextSteps(job, req.user));
}

// DELETE /api/jobs/:id/payments/:paymentId   (owner only)
export async function deletePayment(req, res) {
  const job = await jobService.deletePayment(req.user.shopId, req.params.id, req.params.paymentId, req.user.id);
  jobChanged(job);
  res.status(200).json(withNextSteps(job, req.user));
}
