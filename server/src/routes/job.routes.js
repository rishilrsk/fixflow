// job.routes.js: every job route requires a logged-in user.

import { Router } from 'express';
import {
  create,
  list,
  getOne,
  changeStatus,
  assign,
  addPart,
  removePart,
  addPayment,
  deletePayment,
} from '../controllers/job.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import {
  createJobSchema,
  changeStatusSchema,
  assignSchema,
  addPartSchema,
  paymentSchema,
} from '../validators/job.schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/', list);
router.post('/', validate(createJobSchema), create);
router.get('/:id', getOne);
// Its own endpoint (not a general "edit job"), so status can ONLY change through the workflow.
router.patch('/:id/status', validate(changeStatusSchema), changeStatus);
// Who works on the job. Role rules live in the service (owner vs. "Assign to me").
router.patch('/:id/assignee', validate(assignSchema), assign);
// Parts and payments: owner or assigned technician (checked in the service).
router.post('/:id/parts', validate(addPartSchema), addPart);
router.delete('/:id/parts/:entryId', removePart);
router.post('/:id/payments', validate(paymentSchema), addPayment);
router.delete('/:id/payments/:paymentId', requireRole('owner'), deletePayment);

export default router;
