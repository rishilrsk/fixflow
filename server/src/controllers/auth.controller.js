// auth.controller.js: the "waiters". They read the (already validated) request,
// call the service, set the cookie, and send the response. No business rules here.
//
// No try/catch needed: in Express 5, if a service throws, the error goes
// straight to our central errorHandler.

import * as authService from '../services/auth.service.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../utils/token.js';
import { disconnectUser } from '../live/live.js';

// POST /api/auth/register
export async function register(req, res) {
  const { user, shop } = await authService.registerShopOwner(req.body);

  // Log the new owner in straight away.
  setAuthCookie(res, signToken(user.id));
  res.status(201).json({ user, shop });
}

// POST /api/auth/login
export async function login(req, res) {
  const { user, shop } = await authService.loginUser(req.body);

  setAuthCookie(res, signToken(user.id));
  res.status(200).json({ user, shop });
}

// POST /api/auth/logout
export function logout(req, res) {
  clearAuthCookie(res);
  res.status(200).json({ message: 'Logged out' });
}

// POST /api/auth/logout-all   "Log out of all devices" (D-176)
export async function logoutAll(req, res) {
  await authService.revokeAllSessions(req.user.id);
  disconnectUser(req.user.id); // live screens are cut off at once
  clearAuthCookie(res); // this device is logged out too
  res.status(200).json({ message: 'Logged out of all devices' });
}

// POST /api/auth/password   body: { currentPassword, newPassword }
export async function changePassword(req, res) {
  const user = await authService.changePassword(req.user.id, req.body);
  disconnectUser(req.user.id); // old sessions' live screens too (this one reconnects with its new cookie)
  // The change invalidated every older token, including this browser's.
  // A fresh cookie keeps THIS session logged in.
  setAuthCookie(res, signToken(user.id));
  res.status(200).json({ user });
}

// GET /api/auth/me  (requireAuth runs first, so req.user is trusted)
export async function me(req, res) {
  const { user, shop } = await authService.getCurrentUser(req.user.id);
  res.status(200).json({ user, shop });
}
