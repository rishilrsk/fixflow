// password.js: the only place that knows HOW passwords are hashed (D-023).

import bcrypt from 'bcrypt';

// Cost factor: bcrypt repeats its work 2^12 = 4096 times. Each hash takes roughly
// 200–300 ms. Unnoticeable for one login, but painfully slow for an attacker
// trying millions of guesses against a stolen database.
const SALT_ROUNDS = 12;

export function hashPassword(plainPassword) {
  // The async version runs in Node's background thread pool, so hashing
  // doesn't block other requests (the event loop stays free).
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export function verifyPassword(plainPassword, passwordHash) {
  // bcrypt reads the salt and cost from the stored hash, re-hashes the attempt
  // the same way, and compares.
  return bcrypt.compare(plainPassword, passwordHash);
}
