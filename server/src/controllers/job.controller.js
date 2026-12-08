// job.controller.js: HTTP layer for jobs. shopId always comes from req.user (D-021).

import * as jobService from '../services/job.service.js';

// POST /api/jobs   (body already validated and cleaned by validate(createJobSchema))
export async function create(req, res) {
  const job = await jobService.createJob(req.user.shopId, req.body);
  res.status(201).json({ job });
}

// GET /api/jobs?page=2
export async function list(req, res) {
  // Anything that isn't a positive whole number ("abc", "-3", missing) → page 1.
  const requested = Number.parseInt(String(req.query.page ?? '1'), 10);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;

  const result = await jobService.listJobs(req.user.shopId, page);
  res.status(200).json(result);
}

// GET /api/jobs/:id
export async function getOne(req, res) {
  const job = await jobService.getJob(req.user.shopId, req.params.id);
  res.status(200).json({ job });
}
