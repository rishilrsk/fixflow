// customer.routes.js: every customer route requires a logged-in user.

import { Router } from 'express';
import { lookup, getOne } from '../controllers/customer.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// router.use() runs requireAuth before EVERY route below, so none can be forgotten.
router.use(requireAuth);

// '/lookup' must come before '/:id', or Express would treat "lookup" as an id.
router.get('/lookup', lookup);
router.get('/:id', getOne);

export default router;
