// requireAuth: the "security guard" for protected routes.
//
//   1. Read the token from the httpOnly cookie
//   2. Verify its signature and expiry
//   3. Load the user FRESH from the database (still active? password changed since?)
//   4. Attach a trusted req.user = { id, shopId, role, ... } for the controllers
//
// Everything after this middleware can trust req.user, because it came from a token
// only our server could have signed, not from anything the client typed (D-021).

import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE, verifyToken } from '../utils/token.js';

function authenticate({ allowTemporaryPassword }) {
  return async function (req, res, next) {
    const token = req.cookies?.[AUTH_COOKIE];
    if (!token) {
      throw new AppError('Please log in to continue', 401);
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      // Expired, tampered with, or signed with a different secret. We don't say
      // which: the client only needs to know it must log in again.
      throw new AppError('Your session has expired. Please log in again.', 401);
    }

    const user = await User.findById(payload.sub).select(
      'shopId role name email isActive mustChangePassword passwordChangedAt sessionsRevokedAt'
    );
    if (!user || !user.isActive) {
      throw new AppError('Please log in to continue', 401);
    }

    // A token issued before the last password change belongs to an old session
    // (D-129). `iat` ("issued at") is in SECONDS, so compare in seconds: the new
    // token created right after a change has the same second and stays valid.
    if (user.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
      throw new AppError('Your password was changed. Please log in again.', 401);
    }

    // Same check for "Log out of all devices" (D-176).
    if (user.sessionsRevokedAt && payload.iat < Math.floor(user.sessionsRevokedAt.getTime() / 1000)) {
      throw new AppError('You were logged out of all devices. Please log in again.', 401);
    }

    // Still on the owner-given temporary password: only "who am I" and
    // "change my password" are allowed (D-128). The React redirect is just
    // convenience; THIS is the rule.
    if (user.mustChangePassword && !allowTemporaryPassword) {
      throw new AppError('Please choose a new password first.', 403);
    }

    req.user = {
      id: user.id,
      shopId: user.shopId, // ← every multi-tenant query uses THIS, never the request body
      role: user.role,
      name: user.name,
      email: user.email,
    };
    next();
  };
}

export const requireAuth = authenticate({ allowTemporaryPassword: false });

// Only for GET /auth/me and POST /auth/password.
export const requireAuthAllowingTemporaryPassword = authenticate({ allowTemporaryPassword: true });
