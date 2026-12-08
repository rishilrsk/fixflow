// tracking.routes.js: public routes (no requireAuth). Rate-limited instead.

import { Router } from 'express';
import { track } from '../controllers/tracking.controller.js';
import { trackingLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.get('/:token', trackingLimiter, track);

export default router;
