// job.routes.js: every job route requires a logged-in user.

import { Router } from 'express';
import { create, list, getOne } from '../controllers/job.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createJobSchema } from '../validators/job.schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/', list);
router.post('/', validate(createJobSchema), create);
router.get('/:id', getOne);

export default router;
