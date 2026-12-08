// job.schemas.js: what a valid job-intake request and phone lookup look like.

import { z } from 'zod';
import { DEVICE_TYPES } from '../models/Job.js';
import { JOB_STATUSES, NOTE_REQUIRED } from '../workflow/jobStatus.js';

// Same friendly messages as the auth schemas: "X is required" / "X must be text".
function text(label) {
  return z.string({
    error: (issue) => (issue.input === undefined ? `${label} is required` : `${label} must be text`),
  });
}

// "+91 98765-43210" → "+919876543210". Spaces, dashes, dots and brackets are
// removed, then we require 7–15 digits with an optional leading +.
export const phone = text('Phone')
  .transform((value) => value.replace(/[\s\-().]/g, ''))
  .pipe(z.string().regex(/^\+?\d{7,15}$/, { error: 'Enter a valid phone number' }));

export const lookupQuerySchema = z.object({ phone });

export const createJobSchema = z.object({
  customer: z.object(
    {
      phone,
      name: text('Customer name')
        .trim()
        .min(2, { error: 'Customer name must be at least 2 characters' })
        .max(100, { error: 'Customer name must be at most 100 characters' }),
    },
    { error: 'Customer details are required' }
  ),
  device: z.object(
    {
      type: z.enum(DEVICE_TYPES, { error: 'Choose a device type' }),
      brand: text('Brand').trim().min(1, { error: 'Brand is required' }).max(50),
      model: text('Model').trim().min(1, { error: 'Model is required' }).max(80),
      serial: text('Serial / IMEI').trim().max(60).optional(),
    },
    { error: 'Device details are required' }
  ),
  problem: text('Problem')
    .trim()
    .min(5, { error: 'Describe the problem in at least 5 characters' })
    .max(1000, { error: 'Problem description is too long' }),
  accessories: z
    .array(text('Accessory').trim().min(1).max(50), { error: 'Accessories must be a list' })
    .max(10, { error: 'At most 10 accessories' })
    .default([]),
});

// PATCH /api/jobs/:id/status. Whether the move is ALLOWED depends on the job's
// current status, which only the service knows; here we check the shape.
export const changeStatusSchema = z
  .object({
    status: z.enum(JOB_STATUSES, { error: 'Choose a valid status' }),
    note: text('Note')
      .trim()
      .max(500, { error: 'Note must be at most 500 characters' })
      .optional()
      .transform((note) => note || undefined), // "" (an empty box) means no note
  })
  .refine((body) => body.note || !NOTE_REQUIRED.includes(body.status), {
    error: 'Please give a reason',
    path: ['note'], // shown under the note box
  });

// PATCH /api/jobs/:id/assignee  { userId: "<24 hex>" } or { userId: null } to unassign.
// Checking the FORMAT here gives a clean 400 instead of a database cast error.
export const assignSchema = z.object({
  userId: z
    .string({ error: 'Choose a staff member' })
    .regex(/^[a-f\d]{24}$/i, { error: 'Choose a staff member' })
    .nullable(),
});
