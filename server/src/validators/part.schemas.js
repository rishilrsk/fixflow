// part.schemas.js: the inventory requests (owner only).

import { z } from 'zod';
import { rupees } from './job.schemas.js';

const count = (label, max) =>
  z
    .number({ error: `${label} must be a number` })
    .int({ error: `${label} must be a whole number` })
    .min(0, { error: `${label} can't be negative` })
    .max(max, { error: `${label} must be at most ${max}` });

const name = z
  .string({ error: (issue) => (issue.input === undefined ? 'Name is required' : 'Name must be text') })
  .trim()
  .min(2, { error: 'Name must be at least 2 characters' })
  .max(80, { error: 'Name must be at most 80 characters' });

export const createPartSchema = z.object({
  name,
  costPrice: rupees('Cost price', { min: 0 }),
  stock: count('Stock', 100_000).default(0),
  lowStockAt: count('Low-stock level', 1000).default(2),
});

// Stock is NOT editable here: it only changes through restock (+) and jobs (−),
// both atomic $inc, so two changes at once can't overwrite each other (D-143).
export const updatePartSchema = z.object({
  name: name.optional(),
  costPrice: rupees('Cost price', { min: 0 }).optional(),
  lowStockAt: count('Low-stock level', 1000).optional(),
});

export const restockSchema = z.object({
  quantity: count('Quantity', 100_000).min(1, { error: 'Quantity must be at least 1' }),
});
