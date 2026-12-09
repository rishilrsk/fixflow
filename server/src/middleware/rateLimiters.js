// rateLimiters.js: slow down automated attacks on the auth endpoints (T-01).
//
// Limits are counted per IP address. When exceeded, the client gets
// 429 Too Many Requests until the window resets.

import { rateLimit } from 'express-rate-limit';

const common = {
  standardHeaders: 'draft-8', // tell the client its limit via the RateLimit header
  legacyHeaders: false, // don't send the old X-RateLimit-* headers
};

// EVERY API route (T-17, Phase 7). The routes above get their own, stricter
// limits on top. 1000 requests per 15 minutes per IP is far more than a busy
// shop uses (several staff on one shop Wi-Fi share an IP, and live updates
// trigger reloads), but it stops a script hammering the API.
export const apiLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  message: { message: 'Too many requests. Please wait a few minutes and try again.' },
});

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

// The public tracking page (T-11). A customer refreshing now and then uses a
// handful; a script trying to scrape or guess links hits the limit quickly.
export const trackingLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 100,
  message: { message: 'Too many requests. Please wait a few minutes and try again.' },
});

// Changing a password requires the current one. Without a limit, someone holding
// an unlocked phone with a logged-in session could guess it endlessly.
export const passwordLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: 'Too many attempts. Please try again in 15 minutes.' },
});
