// originGuard.js: in production, refuse requests that didn't come through Vercel.
//
// Why: the browser talks to Vercel, and Vercel forwards /api/* to Render. Vercel
// also writes the visitor's real IP into X-Forwarded-For, which our rate
// limiters rely on. But the Render address (*.onrender.com) is public: someone
// could call it DIRECTLY with a made-up X-Forwarded-For and get a fresh
// rate-limit allowance with every request (bypassing T-01's protection).
//
// Vercel adds a secret header (x-origin-secret) to every request it forwards.
// Requests without the right secret are rejected before reaching any route.

import { timingSafeEqual } from 'node:crypto';
import { config } from '../config/env.js';

const expected = Buffer.from(config.originSecret ?? '');

function isValidSecret(received) {
  const given = Buffer.from(received ?? '');
  // timingSafeEqual takes the same time whether 1 or 31 characters match,
  // so the secret can't be guessed character by character from response times.
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function originGuard(req, res, next) {
  if (!config.isProduction) return next(); // locally there's no Vercel in front
  if (isValidSecret(req.get('x-origin-secret'))) return next();
  res.status(403).json({ message: 'Forbidden' });
}
