// Customer: the person who brings a device in. Customers don't log in (D-002).
// They're created at job intake and identified by phone number within a shop.

import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    // Stored normalised (digits, optional leading +), so "98765 43210" and
    // "98765-43210" are the same customer. Normalising happens in validation.
    phone: { type: String, required: true, maxlength: 16 },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// One customer per phone number PER SHOP: the same person can be a customer
// of two different shops, but never twice in one shop. The index also makes
// "find customer by phone in my shop" fast.
customerSchema.index({ shopId: 1, phone: 1 }, { unique: true });

export const Customer = mongoose.model('Customer', customerSchema);
