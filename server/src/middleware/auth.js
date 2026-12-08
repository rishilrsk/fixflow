// requireAuth: the "security guard" for protected routes.
//
//   1. Read the token from the httpOnly cookie
//   2. Verify its signature and expiry
//   3. Load the user FRESH from the database (are they still active?)
//   4. Attach a trusted req.user = { id, shopId, role, ... } for the controllers
//
// Everything after this middleware can trust req.user, because it came from a token
// only our server could have signed, not from anything the client typed (D-021).

import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE, verifyToken } from '../utils/token.js';

export async function requireAuth(req, res, next) {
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

  const user = await User.findById(payload.sub).select('shopId role name email isActive');
  if (!user || !user.isActive) {
    throw new AppError('Please log in to continue', 401);
  }

  req.user = {
    id: user.id,
    shopId: user.shopId, // ← every multi-tenant query will use THIS, never the request body
    role: user.role,
    name: user.name,
    email: user.email,
  };
  next();
}
