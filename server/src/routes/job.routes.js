// job.routes.js: every job route requires a logged-in user.

import { Router } from 'express';
import { create, list, getOne, changeStatus, assign } from '../controllers/job.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createJobSchema, changeStatusSchema, assignSchema } from '../validators/job.schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/', list);
router.post('/', validate(createJobSchema), create);
router.get('/:id', getOne);
// Its own endpoint (not a general "edit job"), so status can ONLY change through the workflow.
router.patch('/:id/status', validate(changeStatusSchema), changeStatus);
// Who works on the job. Role rules live in the service (owner vs. "Assign to me").
router.patch('/:id/assignee', validate(assignSchema), assign);

export default router;
