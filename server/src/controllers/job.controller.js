// job.controller.js: HTTP layer for jobs. shopId always comes from req.user (D-021).

import * as jobService from '../services/job.service.js';
import { nextStatuses } from '../workflow/jobStatus.js';

// A single job always travels with the buttons it may show next, so the React
// app never needs its own copy of the workflow rules.
const withNextSteps = (job) => ({ job, nextStatuses: nextStatuses(job.status) });

// POST /api/jobs   (body already validated and cleaned by validate(createJobSchema))
export async function create(req, res) {
  const job = await jobService.createJob(req.user.shopId, req.user.id, req.body);
  res.status(201).json(withNextSteps(job));
}

// GET /api/jobs?page=2&view=active
export async function list(req, res) {
  // Anything that isn't a positive whole number ("abc", "-3", missing) → page 1.
  const requested = Number.parseInt(String(req.query.page ?? '1'), 10);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;

  // view is only compared against fixed names in the service; String() turns a
  // repeated ?view=a&view=b (an array) into something that simply won't match.
  const result = await jobService.listJobs(req.user.shopId, page, String(req.query.view ?? ''));
  res.status(200).json(result);
}

// GET /api/jobs/:id
export async function getOne(req, res) {
  const job = await jobService.getJob(req.user.shopId, req.params.id);
  res.status(200).json(withNextSteps(job));
}

// PATCH /api/jobs/:id/status   body: { status, note? }
export async function changeStatus(req, res) {
  const job = await jobService.changeStatus(req.user.shopId, req.params.id, req.user.id, req.body);
  res.status(200).json(withNextSteps(job));
}
