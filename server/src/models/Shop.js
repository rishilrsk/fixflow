// Shop: one repair business. Every other record (users, customers, jobs, parts)
// points back to a shop through `shopId`. That's how multi-tenancy works (D-003).

import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, maxlength: 20 },

    // How many jobs this shop has created. Job numbers are FF-(1000 + counter),
    // so the first job is FF-1001. Always incremented atomically with $inc (D-019).
    // Starting at 0 also works for shops created before this field existed:
    // $inc on a missing field treats it as 0.
    jobCounter: { type: Number, default: 0 },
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
