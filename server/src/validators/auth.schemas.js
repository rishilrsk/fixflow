// auth.schemas.js: the exact shape we accept for each auth request (zod).
//
// Two jobs:
// 1. Reject bad input with a clear 400 (missing fields, invalid email, short password).
// 2. Keep ONLY the fields listed here. Anything extra the client sends, like
//    "role": "owner" or "shopId": "...", is silently dropped (mass assignment, T-06).
//
// Because each field must be a string, an object like { "$gt": "" } is rejected
// (NoSQL injection, T-07).

import { z } from 'zod';

// A string field with friendly messages:
//   missing        → "Email is required"
//   not a string   → "Email must be text"   (e.g. someone sent { "$gt": "" })
function text(label) {
  return z.string({
    error: (issue) => (issue.input === undefined ? `${label} is required` : `${label} must be text`),
  });
}

export const email = text('Email')
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address' }).max(254));

// bcrypt only uses the first 72 BYTES of a password. Anything after that is ignored,
// so we refuse longer passwords instead of silently truncating them.
export const newPassword = text('Password')
  .min(8, { error: 'Password must be at least 8 characters' })
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
    error: 'Password is too long (maximum 72 bytes)',
  });

export const registerSchema = z.object({
  shopName: text('Shop name')
    .trim()
    .min(2, { error: 'Shop name must be at least 2 characters' })
    .max(100, { error: 'Shop name must be at most 100 characters' }),
  shopPhone: text('Shop phone')
    .trim()
    .max(20, { error: 'Shop phone must be at most 20 characters' })
    .optional(),
  ownerName: text('Your name')
    .trim()
    .min(2, { error: 'Your name must be at least 2 characters' })
    .max(100, { error: 'Your name must be at most 100 characters' }),
  email,
  password: newPassword,
});

export const loginSchema = z.object({
  email,
  // On login, don't re-check the password rules: just make sure it's a sensible string.
  password: text('Password')
    .min(1, { error: 'Password is required' })
    .max(200, { error: 'Password is too long' }),
});

export const changePasswordSchema = z
  .object({
    currentPassword: text('Current password')
      .min(1, { error: 'Current password is required' })
      .max(200, { error: 'Password is too long' }),
    newPassword,
  })
  .refine((body) => body.newPassword !== body.currentPassword, {
    error: 'Choose a password different from the current one',
    path: ['newPassword'],
  });
