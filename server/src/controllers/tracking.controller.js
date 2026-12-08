// tracking.controller.js: the public tracking endpoint. NO login required.

import { getTrackedJob } from '../services/tracking.service.js';
import { AppError } from '../utils/AppError.js';

// Exactly what newTrackingToken() produces: 22 URL-safe base64 characters.
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{22}$/;

// GET /api/track/:token
export async function track(req, res) {
  // Anything that can't be a token is "not found" straight away, with no
  // database query, and with the same answer as a well-formed wrong token.
  if (!TOKEN_FORMAT.test(req.params.token)) throw new AppError('Tracking link not found', 404);

  const job = await getTrackedJob(req.params.token);
  // The status changes over time, and this page may be opened on shared
  // devices: never let a browser or proxy store a copy.
  res.set('Cache-Control', 'no-store');
  res.status(200).json(job);
}
