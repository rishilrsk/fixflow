// live.controller.js: hands out live tickets (D-178). See live/live.js and utils/token.js.

import { signLiveTicket } from '../utils/token.js';

// GET /api/live/ticket   (requireAuth runs first: only a logged-in staff member gets one)
export function staffTicket(req, res) {
  res.set('Cache-Control', 'no-store');
  res.status(200).json({ ticket: signLiveTicket('staff', req.user.id) });
}
