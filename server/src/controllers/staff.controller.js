// staff.controller.js: owner-only staff management (requireRole('owner') runs first).

import * as staffService from '../services/staff.service.js';
import { disconnectUser } from '../live/live.js';

// GET /api/staff
export async function list(req, res) {
  const staff = await staffService.listStaff(req.user.shopId);
  res.status(200).json({ staff });
}

// POST /api/staff   { name, email, temporaryPassword }
export async function create(req, res) {
  const user = await staffService.createTechnician(req.user.shopId, req.body);
  res.status(201).json({ user });
}

// PATCH /api/staff/:id   { isActive }
export async function setActive(req, res) {
  const user = await staffService.setActive(req.user.shopId, req.params.id, req.body.isActive);
  if (!req.body.isActive) disconnectUser(req.params.id); // a deactivated technician stops hearing updates now
  res.status(200).json({ user });
}

// POST /api/staff/:id/reset-password   { temporaryPassword }
export async function resetPassword(req, res) {
  const user = await staffService.resetPassword(req.user.shopId, req.params.id, req.body.temporaryPassword);
  disconnectUser(req.params.id); // their old sessions just ended (D-129)
  res.status(200).json({ user });
}
