// Job: one device brought in for repair. The heart of FixFlow.
// Phase 3 stores only what this phase uses; estimate, photos, parts, assignment
// and the tracking link are added by the phases that build them.

import mongoose from 'mongoose';

export const DEVICE_TYPES = Object.freeze(['phone', 'laptop', 'tablet', 'other']);

// Phase 4 adds the rest of the workflow (diagnosing, awaiting approval, ...).
export const JOB_STATUSES = Object.freeze(['RECEIVED']);

const jobSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },

    // Human-friendly number printed on the slip, e.g. "FF-1042". Unique per shop.
    jobNumber: { type: String, required: true },

    // REFERENCE, not embedded: one customer has many jobs, and their details
    // should be edited in one place (D-015). Named `customer` (not `customerId`)
    // because after .populate('customer') it holds the customer object itself.
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },

    // EMBEDDED sub-document: the device only exists as part of this job.
    device: {
      type: { type: String, enum: DEVICE_TYPES, required: true },
      brand: { type: String, required: true, trim: true, maxlength: 50 },
      model: { type: String, required: true, trim: true, maxlength: 80 },
      serial: { type: String, trim: true, maxlength: 60 },
    },

    problem: { type: String, required: true, trim: true, maxlength: 1000 },

    // What the customer handed over with the device (charger, case, SIM...),
    // so there's no argument at pickup about what was left.
    accessories: { type: [String], default: [] },

    status: { type: String, enum: JOB_STATUSES, default: 'RECEIVED' },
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

// Every query filters by shopId first, so every index starts with it.
jobSchema.index({ shopId: 1, jobNumber: 1 }, { unique: true }); // no duplicate numbers
jobSchema.index({ shopId: 1, createdAt: -1 }); // the jobs list: newest first
jobSchema.index({ shopId: 1, customer: 1 }); // a customer's jobs

export const Job = mongoose.model('Job', jobSchema);
