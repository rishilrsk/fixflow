// auth.routes.js: URL → [middleware...] → controller.
// Read each line left to right: that's the exact order a request goes through.

import { Router } from 'express';
import { register, login, logout, logoutAll, me, changePassword } from '../controllers/auth.controller.js';
import { requireAuth, requireAuthAllowingTemporaryPassword } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginLimiter, passwordLimiter, registerLimiter } from '../middleware/rateLimiters.js';
import { changePasswordSchema, loginSchema, registerSchema } from '../validators/auth.schemas.js';

const router = Router();

router.post('/register', registerLimiter, validate(registerSchema), register);
router.post('/login', loginLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.post('/logout-all', requireAuth, logoutAll);
// These two must work while the user still has a temporary password (D-128).
router.get('/me', requireAuthAllowingTemporaryPassword, me);
router.post(
  '/password',
  passwordLimiter,
  requireAuthAllowingTemporaryPassword,
  validate(changePasswordSchema),
  changePassword
);

export default router;
