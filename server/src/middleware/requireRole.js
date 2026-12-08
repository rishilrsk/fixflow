// requireRole: "only owners may do this" (function-level authorisation, T-09).
//
//   router.use(requireAuth, requireRole('owner'))
//
// Runs AFTER requireAuth, so req.user.role comes from the database, not the client.
// 401 = "who are you?" (not logged in). 403 = "I know who you are, and you can't".

import { AppError } from '../utils/AppError.js';

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError("You don't have permission to do that", 403);
    }
    next();
  };
}
