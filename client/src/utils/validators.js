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

// Same rule as a new account's password (server: newPassword in auth.schemas.js).
export function checkNewPassword(password) {
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (new TextEncoder().encode(password).length > 72) return 'Password is too long (maximum 72 bytes)';
  return null;
}

export function validateChangePassword({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};
  if (!currentPassword) errors.currentPassword = 'Enter your current password';
  const passwordError = checkNewPassword(newPassword);
  if (passwordError) errors.newPassword = passwordError;
  else if (newPassword === currentPassword) errors.newPassword = 'Choose a password different from the current one';
  if (confirmPassword !== newPassword) errors.confirmPassword = "The passwords don't match";
  return errors;
}

// Mirrors server/src/validators/staff.schemas.js
export function validateNewStaff({ name, email, temporaryPassword }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  else if (name.trim().length > 100) errors.name = 'Name must be at most 100 characters';
  const emailError = checkEmail(email);
  if (emailError) errors.email = emailError;
  const passwordError = checkNewPassword(temporaryPassword);
  if (passwordError) errors.temporaryPassword = passwordError;
  return errors;
}

// ── Job intake (mirrors server/src/validators/job.schemas.js) ────────

// "98765 43210", "(98765)-43210" → "9876543210": the same cleanup the server does.
export const normalizePhone = (phone) => phone.replace(/[\s\-().]/g, '');
export const isValidPhone = (phone) => /^\+?\d{7,15}$/.test(normalizePhone(phone));

// "Charger, SIM tray , " → ["Charger", "SIM tray"]
export const splitAccessories = (text) =>
  text
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

export function validateNewJob(values, { returningCustomer }) {
  const errors = {};
  if (!isValidPhone(values.phone)) errors.phone = 'Enter a valid phone number';
  // A returning customer's saved name is used, so the name box isn't shown.
  if (!returningCustomer && values.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!values.brand.trim()) errors.brand = 'Brand is required';
  else if (values.brand.trim().length > 50) errors.brand = 'Brand must be at most 50 characters';
  if (!values.model.trim()) errors.model = 'Model is required';
  else if (values.model.trim().length > 80) errors.model = 'Model must be at most 80 characters';
  if (values.serial.trim().length > 60) errors.serial = 'Serial must be at most 60 characters';
  if (values.problem.trim().length < 5) errors.problem = 'Describe the problem (at least 5 characters)';
  else if (values.problem.trim().length > 1000) errors.problem = 'Problem must be at most 1000 characters';
  const accessories = splitAccessories(values.accessories);
  if (accessories.length > 10) errors.accessories = 'At most 10 accessories';
  else if (accessories.some((item) => item.length > 50)) errors.accessories = 'Each accessory must be at most 50 characters';
  return errors;
}

// ── Money and parts (mirrors server/src/validators/job.schemas.js + part.schemas.js) ──

// What was typed in a number box → a whole number, or null if it isn't one.
// "4,500" and " 4500 " are accepted; "45.5" and "abc" are not.
export function parseWhole(text) {
  const cleaned = String(text).replace(/[,\s]/g, '');
  return /^\d+$/.test(cleaned) ? Number(cleaned) : null;
}

export function checkRupees(text, { label = 'Amount', min = 1, max = 1_000_000 } = {}) {
  const value = parseWhole(text);
  if (value === null) return `${label} must be a whole number of rupees`;
  if (value < min) return `${label} must be at least ₹${min}`;
  if (value > max) return `${label} must be at most ₹${max.toLocaleString('en-IN')}`;
  return null;
}

export function validatePart({ name, costPrice, stock, lowStockAt }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  else if (name.trim().length > 80) errors.name = 'Name must be at most 80 characters';
  const costError = checkRupees(costPrice, { label: 'Cost price', min: 0 });
  if (costError) errors.costPrice = costError;
  if (stock !== undefined && parseWhole(stock) === null) errors.stock = 'Stock must be a whole number';
  if (parseWhole(lowStockAt) === null) errors.lowStockAt = 'Must be a whole number';
  return errors;
}
