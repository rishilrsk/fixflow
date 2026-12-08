// Shop: one repair business. Every other record (users, customers, jobs, parts)
// points back to a shop through `shopId`. That's how multi-tenancy works (D-003).

import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, maxlength: 20 },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
    toJSON: {
      transform(doc, ret) {
        delete ret.__v; // Mongoose's internal version key: noise for API clients
        return ret;
      },
    },
  }
);

export const Shop = mongoose.model('Shop', shopSchema);
