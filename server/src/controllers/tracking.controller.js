// tracking.controller.js: the public tracking endpoints. NO login required.

import { decideEstimate, findJobRef, getTrackedJob } from '../services/tracking.service.js';
import { AppError } from '../utils/AppError.js';
import { signLiveTicket } from '../utils/token.js';
import { jobChanged } from '../live/live.js';

// Exactly what newTrackingToken() produces: 22 URL-safe base64 characters.
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{22}$/;

// Anything that can't be a token is "not found" straight away, with no
// database query, and with the same answer as a well-formed wrong token.
function checkToken(token) {
  if (!TOKEN_FORMAT.test(token)) throw new AppError('Tracking link not found', 404);
}

// GET /api/track/:token
export async function track(req, res) {
  checkToken(req.params.token);
  const job = await getTrackedJob(req.params.token);
  // The status changes over time, and this page may be opened on shared
  // devices: never let a browser or proxy store a copy.
  res.set('Cache-Control', 'no-store');
  res.status(200).json(job);
}

// POST /api/track/:token/decision   { decision: 'approve' | 'decline' }
export async function decide(req, res) {
  checkToken(req.params.token);
  const job = await decideEstimate(req.params.token, req.body.decision);
  jobChanged(await findJobRef(req.params.token)); // the shop's screens show the answer at once
  res.set('Cache-Control', 'no-store');
  res.status(200).json(job);
}

// GET /api/track/:token/live-ticket
// The tracking link IS the permission (D-002), so it also earns a live ticket,
// good only for hearing about THIS one repair.
export async function liveTicket(req, res) {
  checkToken(req.params.token);
  const job = await findJobRef(req.params.token);
  res.set('Cache-Control', 'no-store');
  res.status(200).json({ ticket: signLiveTicket('customer', job._id) });
}
