// staff.schemas.js: what the owner may send when managing staff.
// There is NO role field anywhere: technicians are always created as
// technicians by the server (T-06).

import { z } from 'zod';
import { email, newPassword } from './auth.schemas.js';

export const createStaffSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(2, { error: 'Name must be at least 2 characters' })
    .max(100, { error: 'Name must be at most 100 characters' }),
  email,
  temporaryPassword: newPassword,
});

export const setActiveSchema = z.object({
  isActive: z.boolean({ error: 'isActive must be true or false' }),
});

export const resetPasswordSchema = z.object({
  temporaryPassword: newPassword,
});
