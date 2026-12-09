// auth.service.js: the business rules of authentication.
// No req/res here: services receive plain data and return plain results,
// so they're easy to read, reuse and test.

import { Shop } from '../models/Shop.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

// A real bcrypt hash of a random value, created once at startup.
// When someone logs in with an email that doesn't exist, we still run bcrypt
// against this hash, so "unknown email" takes as long as "wrong password".
// Otherwise an attacker could time responses to discover which emails exist.
const DUMMY_HASH = await hashPassword(crypto.randomUUID());

const INVALID_CREDENTIALS = 'Invalid email or password';

/**
 * Creates a new shop AND its owner account.
 */
export async function registerShopOwner({ shopName, shopPhone, ownerName, email, password }) {
  // Friendly early check. The unique index on email is the real guarantee
  // (two simultaneous sign-ups would both pass this check, but only one insert succeeds).
  if (await User.exists({ email })) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await hashPassword(password);
  const shop = await Shop.create({ name: shopName, phone: shopPhone });

  try {
    const user = await User.create({
      shopId: shop._id,
      name: ownerName,
      email,
      passwordHash,
      role: 'owner', // set by the SERVER, never taken from the request (T-06)
    });
    return { user, shop };
  } catch (err) {
    // The user couldn't be created (e.g. the same email won a race), so remove
    // the shop we just made. Otherwise we'd leave an orphan shop with no owner.
    // (A MongoDB transaction would do this automatically, but transactions need
    // a replica set; our local dev database is a single server. See D-046.)
    await Shop.deleteOne({ _id: shop._id });
    throw err;
  }
}

/**
 * Checks email + password. Returns the user and their shop if they match.
 */
export async function loginUser({ email, password }) {
  // passwordHash is select:false, so we must ask for it explicitly.
  const user = await User.findOne({ email }).select('+passwordHash');

  // Always run bcrypt, even when the user doesn't exist (see DUMMY_HASH above).
  const passwordMatches = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

  // Same message for "no such email" and "wrong password", so attackers
  // can't use the login form to find out who has an account.
  if (!user || !passwordMatches) {
    throw new AppError(INVALID_CREDENTIALS, 401);
  }

  // Only revealed AFTER the correct password, so it doesn't leak anything to guessers.
  if (!user.isActive) {
    throw new AppError('This account has been deactivated. Contact your shop owner.', 403);
  }

  user.lastLoginAt = new Date();
  await user.save();

  // Return the shop too, so the frontend has everything after ONE request.
  const shop = await Shop.findById(user.shopId);
  return { user, shop };
}

/**
 * The logged-in user's profile plus their shop.
 */
export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Please log in to continue', 401);
  }
  const shop = await Shop.findById(user.shopId);
  return { user, shop };
}

/**
 * "Log out of all devices": every login token issued until now stops working,
 * including the one on the device that asked (D-176). Use after a lost phone or
 * anything suspicious.
 */
export async function revokeAllSessions(userId) {
  await User.updateOne({ _id: userId }, { sessionsRevokedAt: new Date() });
}

/**
 * A logged-in user changes their own password (also how a technician replaces
 * the owner-given temporary one).
 */
export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    // 400, not 401: they ARE logged in; the 401 handler in React would log them out.
    throw new AppError('Current password is incorrect', 400);
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  user.passwordChangedAt = new Date(); // every OTHER session of this user ends (D-129)
  await user.save();
  return user;
}
