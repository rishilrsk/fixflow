// part.controller.js: inventory. Listing is for all staff; changes are owner-only.

import * as partService from '../services/part.service.js';
import { partsChanged } from '../live/live.js';

// GET /api/parts
export async function list(req, res) {
  const parts = await partService.listParts(req.user.shopId);
  res.status(200).json({ parts });
}

// POST /api/parts   { name, costPrice, stock?, lowStockAt? }
export async function create(req, res) {
  const part = await partService.createPart(req.user.shopId, req.body);
  partsChanged(req.user.shopId);
  res.status(201).json({ part });
}

// PATCH /api/parts/:id   { name?, costPrice?, lowStockAt? }
export async function update(req, res) {
  const part = await partService.updatePart(req.user.shopId, req.params.id, req.body);
  partsChanged(req.user.shopId);
  res.status(200).json({ part });
}

// POST /api/parts/:id/restock   { quantity }
export async function restock(req, res) {
  const part = await partService.restockPart(req.user.shopId, req.params.id, req.body.quantity);
  partsChanged(req.user.shopId);
  res.status(200).json({ part });
}
