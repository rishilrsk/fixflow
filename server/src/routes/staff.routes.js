// staff.routes.js: OWNER ONLY. Both checks run before every route below.

import { Router } from 'express';
import { list, create, setActive, resetPassword } from '../controllers/staff.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { createStaffSchema, resetPasswordSchema, setActiveSchema } from '../validators/staff.schemas.js';

const router = Router();

router.use(requireAuth, requireRole('owner'));

router.get('/', list);
router.post('/', validate(createStaffSchema), create);
router.patch('/:id', validate(setActiveSchema), setActive);
router.post('/:id/reset-password', validate(resetPasswordSchema), resetPassword);

export default router;
