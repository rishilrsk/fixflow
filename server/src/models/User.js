// User: a staff member who logs in: the shop owner or a technician.
// Customers are NOT users. They use a secret tracking link instead (D-002).

import mongoose from 'mongoose';

export const ROLES = Object.freeze(['owner', 'technician']);

const userSchema = new mongoose.Schema(
  {
    // Which shop this person works for. Indexed because almost every staff
    // query will filter by it ("all technicians of my shop").
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },

    name: { type: String, required: true, trim: true, maxlength: 100 },

    // unique: true creates a UNIQUE INDEX in MongoDB, so the database itself refuses
    // a second account with the same email, even if two requests arrive at once.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },

    // NEVER the real password, only the bcrypt hash (D-023).
    // select: false → this field is NOT returned by queries unless we explicitly
    // ask for it with .select('+passwordHash'). Only login needs it.
    passwordHash: { type: String, required: true, select: false },

    role: { type: String, enum: ROLES, required: true },

    // Deactivate instead of delete, so job history keeps pointing to a real person (D-018).
    isActive: { type: Boolean, default: true },

    lastLoginAt: { type: Date },

    // true for a technician whose password was set by the owner (new account or
    // reset): they must choose their own before using the app (D-128).
    mustChangePassword: { type: Boolean, default: false },

    // When the password last changed. Login tokens issued BEFORE this moment are
    // refused, so changing/resetting a password logs out old sessions (D-129).
    passwordChangedAt: { type: Date },

    // Phase 7: when the user pressed "Log out of all devices". Same idea as
    // passwordChangedAt: tokens issued BEFORE this moment are refused (D-176).
    sessionsRevokedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      // Second safety net: even if passwordHash was selected, it never leaves the API.
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.passwordChangedAt;
        delete ret.sessionsRevokedAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);
