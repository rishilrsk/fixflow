// live.routes.js: the ticket a logged-in screen needs to open a live connection.

import { Router } from 'express';
import { staffTicket } from '../controllers/live.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/ticket', requireAuth, staffTicket);

export default router;
