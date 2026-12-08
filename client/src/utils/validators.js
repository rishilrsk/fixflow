// validators.js: quick checks in the browser BEFORE calling the API.
//
// Why validate twice (here AND on the server)?
//   - Here: instant feedback, and no wasted request. That matters, because
//     registration is rate-limited (10/hour) and every rejected request counts.
//   - Server: the REAL guard. Browser checks can be bypassed (D-024).
// The rules below mirror server/src/validators/auth.schemas.js.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkEmail(email) {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address';
  return null;
}

export function validateLogin({ email, password }) {
  const errors = {};
  const emailError = checkEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister({ shopName, ownerName, email, password }) {
  const errors = {};
  if (shopName.trim().length < 2) errors.shopName = 'Shop name must be at least 2 characters';
  if (ownerName.trim().length < 2) errors.ownerName = 'Your name must be at least 2 characters';
  const emailError = checkEmail(email);
  if (emailError) errors.email = emailError;
  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (new TextEncoder().encode(password).length > 72) {
    errors.password = 'Password is too long (maximum 72 bytes)';
  }
  return errors;
}

export const hasErrors = (errors) => Object.keys(errors).length > 0;
