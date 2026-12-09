// token.js: creating and checking login tokens (JWTs) and the cookie that carries them.

import { createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export const AUTH_COOKIE = 'ff_session';

// ── JWT ─────────────────────────────────────────────────────────────

// The token holds ONLY the user's id (the standard "sub" = subject claim).
// Role, shop and active status are looked up fresh from the database on each
// request, so a deactivated user or a changed role takes effect immediately.
export function signToken(userId) {
  return jwt.sign({}, config.jwtSecret, {
    subject: String(userId),
    expiresIn: `${config.sessionHours}h`,
    algorithm: 'HS256',
  });
}

// Throws if the token was tampered with, signed with another secret, or expired.
// `algorithms` is pinned so an attacker can't make us accept a token signed with
// a different (weaker) algorithm.
export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
}

// ── Cookie ──────────────────────────────────────────────────────────

function cookieOptions() {
  return {
    httpOnly: true, // JavaScript in the browser can't read it → XSS can't steal it (D-022)
    secure: config.isProduction, // HTTPS only in production (localhost uses plain HTTP)
    sameSite: 'lax', // not sent on cross-site POST/PATCH/DELETE → blocks CSRF (T-05)
    path: '/',
  };
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE, token, {
    ...cookieOptions(),
    maxAge: config.sessionHours * 60 * 60 * 1000, // same lifetime as the token
  });
}

export function clearAuthCookie(res) {
  // The browser only deletes a cookie if the options match the ones used to set it.
  res.clearCookie(AUTH_COOKIE, cookieOptions());
}

// ── Live tickets (Phase 7, D-178) ───────────────────────────────────
// A live connection (Socket.io) goes straight to the API server, not through
// Vercel, so the login cookie doesn't travel with it. Instead the app first asks
// for a TICKET over a normal logged-in request, then shows that ticket when it
// connects. A ticket:
//   - lasts 60 seconds (only long enough to connect);
//   - says who it's for: { kind: 'staff', sub: userId } or { kind: 'customer', sub: jobId };
//   - is signed with a DIFFERENT key from login tokens (derived from JWT_SECRET),
//     so a ticket can never be used as a login cookie, nor a login token as a ticket.
const liveKey = createHmac('sha256', config.jwtSecret).update('fixflow-live-ticket').digest();

export function signLiveTicket(kind, id) {
  return jwt.sign({ kind }, liveKey, { subject: String(id), expiresIn: '60s', algorithm: 'HS256' });
}

export function verifyLiveTicket(ticket) {
  return jwt.verify(String(ticket ?? ''), liveKey, { algorithms: ['HS256'] });
}
