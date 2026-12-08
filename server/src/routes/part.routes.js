// part.routes.js: everyone logged in can SEE the parts (to add them to jobs);
// only the owner can create, edit or restock them (D-143).

import { Router } from 'express';
import { list, create, update, restock } from '../controllers/part.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { createPartSchema, restockSchema, updatePartSchema } from '../validators/part.schemas.js';

const router = Router();

router.use(requireAuth);

const ownerOnly = requireRole('owner');

router.get('/', list);
router.post('/', ownerOnly, validate(createPartSchema), create);
router.patch('/:id', ownerOnly, validate(updatePartSchema), update);
router.post('/:id/restock', ownerOnly, validate(restockSchema), restock);

export default router;
