// tracking.routes.js: public routes (no requireAuth). Rate-limited instead.

import { Router } from 'express';
import { track, decide, liveTicket } from '../controllers/tracking.controller.js';
import { trackingLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { decisionSchema } from '../validators/job.schemas.js';

const router = Router();

router.get('/:token', trackingLimiter, track);
router.get('/:token/live-ticket', trackingLimiter, liveTicket);
// The link IS the permission (D-002): whoever has it may answer the estimate, once.
router.post('/:token/decision', trackingLimiter, validate(decisionSchema), decide);

export default router;
