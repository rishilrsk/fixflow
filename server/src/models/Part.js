// Part: one kind of spare part the shop keeps in stock ("iPhone 12 screen").
// Only the owner creates, edits and restocks parts (D-143); staff take them out
// of stock by adding them to a job.

import mongoose from 'mongoose';

const wholeNumber = { validator: Number.isInteger, message: 'Must be a whole number' };

const partSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    // What the shop paid for one. No selling price: the customer pays the quoted
    // price (D-139); the cost tells the owner what a repair really cost.
    costPrice: { type: Number, required: true, min: 0, validate: wholeNumber },
    // min: 0 is a safety net. The real guard is the atomic { stock: { $gte } }
    // filter in the job service (T-15).
    stock: { type: Number, default: 0, min: 0, validate: wholeNumber },
    // Shown as "Low stock" when stock is at or below this.
    lowStockAt: { type: Number, default: 2, min: 0, validate: wholeNumber },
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

// One "Battery" per shop, whatever the capitals: strength 2 = case-insensitive.
export const CASE_INSENSITIVE = { locale: 'en', strength: 2 };
partSchema.index({ shopId: 1, name: 1 }, { unique: true, collation: CASE_INSENSITIVE });

export const Part = mongoose.model('Part', partSchema);
