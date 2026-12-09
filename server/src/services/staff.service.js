// staff.service.js: the owner manages their shop's technicians.
// Every query is scoped by shopId (D-021), and only role 'technician' accounts
// can be changed here, so an owner can never lock themselves out.

import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword } from '../utils/password.js';

const STAFF_FIELDS = 'name email role isActive mustChangePassword lastLoginAt createdAt';

export function listStaff(shopId) {
  // Owner first, then technicians A–Z.
  return User.find({ shopId }).select(STAFF_FIELDS).sort({ role: 1, name: 1 });
}

export async function createTechnician(shopId, { name, email, temporaryPassword }) {
  if (await User.exists({ email })) {
    throw new AppError('An account with this email already exists', 409);
  }
  const user = await User.create({
    shopId, // the owner's shop, from the token
    name,
    email,
    passwordHash: await hashPassword(temporaryPassword),
    role: 'technician', // set by the server, never from the request (T-06)
    mustChangePassword: true,
  });
  return User.findById(user._id).select(STAFF_FIELDS);
}

// Only technicians of THIS shop. Another shop's id, or the owner's own id → 404.
async function findTechnician(shopId, userId) {
  const user = await User.findOne({ _id: userId, shopId, role: 'technician' });
  if (!user) throw new AppError('Staff member not found', 404);
  return user;
}

export async function setActive(shopId, userId, isActive) {
  const user = await findTechnician(shopId, userId);
  user.isActive = isActive; // takes effect on their very next request (requireAuth)
  // Switching someone off also ends every login they had, for good. Otherwise
  // switching them back on would bring old sessions back to life, including one
  // on a lost or stolen phone (the reason they were switched off).
  if (!isActive) user.sessionsRevokedAt = new Date();
  await user.save();
  return User.findById(user._id).select(STAFF_FIELDS);
}

export async function resetPassword(shopId, userId, temporaryPassword) {
  const user = await findTechnician(shopId, userId);
  user.passwordHash = await hashPassword(temporaryPassword);
  user.mustChangePassword = true;
  user.passwordChangedAt = new Date(); // logs them out everywhere (D-129)
  await user.save();
  return User.findById(user._id).select(STAFF_FIELDS);
}
