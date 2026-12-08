// rateLimiters.js: slow down automated attacks on the auth endpoints (T-01).
//
// Limits are counted per IP address. When exceeded, the client gets
// 429 Too Many Requests until the window resets.

import { rateLimit } from 'express-rate-limit';

const common = {
  standardHeaders: 'draft-8', // tell the client its limit via the RateLimit header
  legacyHeaders: false, // don't send the old X-RateLimit-* headers
};

// 10 FAILED login attempts per 15 minutes. Successful logins don't count, so a real
// user who typed their password right isn't punished for earlier typos.
export const loginLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: 'Too many login attempts. Please try again in 15 minutes.' },
});

// 10 registrations per hour per IP: plenty for real shops, annoying for spam bots.
export const registerLimiter = rateLimit({
  ...common,
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: { message: 'Too many accounts created from this network. Please try again later.' },
});
