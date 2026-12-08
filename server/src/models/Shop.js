// Shop: one repair business. Every other record (users, customers, jobs, parts)
// points back to a shop through `shopId`. That's how multi-tenancy works (D-003).

import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, maxlength: 20 },
    address: { type: String, trim: true, maxlength: 300 },

    // Used to generate job numbers (FF-1001, FF-1002, ...) in Phase 3.
    // Incremented atomically with $inc so two jobs never get the same number (D-019).
    jobCounter: { type: Number, default: 1000 },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
    toJSON: {
      transform(doc, ret) {
        delete ret.__v; // Mongoose's internal version key: noise for API clients
        delete ret.jobCounter; // internal bookkeeping, not something the client needs
        return ret;
      },
    },
  }
);

export const Shop = mongoose.model('Shop', shopSchema);
