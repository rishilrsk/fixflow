// Job: one device brought in for repair. The heart of FixFlow.
// Estimate, photos and parts are added by the phases that build them.

import mongoose from 'mongoose';
import { JOB_STATUSES } from '../workflow/jobStatus.js';

export const DEVICE_TYPES = Object.freeze(['phone', 'laptop', 'tablet', 'other']);

// One entry per status change: the job's timeline. EMBEDDED in the job (D-014):
// it belongs to this job only, is always shown with it, and stays small.
const statusEntrySchema = new mongoose.Schema(
  {
    status: { type: String, enum: JOB_STATUSES, required: true },
    note: { type: String, trim: true, maxlength: 500 },
    // A reference, so the name shown is always the user's current name.
    // Users are deactivated, never deleted (D-018), so this never dangles.
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false } // entries are never looked up on their own, so no id needed
);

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

    // Only ever changed through changeStatus() in the job service, which
    // enforces the state machine in workflow/jobStatus.js.
    status: { type: String, enum: JOB_STATUSES, default: 'RECEIVED' },
    statusHistory: { type: [statusEntrySchema], default: [] },

    // The secret in the customer's tracking link (/track/<token>). Random, NOT
    // the _id: ObjectIds are partly predictable (D-017). Set by createJob;
    // jobs created before Phase 5 have none.
    trackingToken: { type: String },

    // The technician (or owner) working on this job. null = unassigned, which is
    // what "Assign to me" looks for. Changed only through assignJob() (D-131).
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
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
jobSchema.index({ shopId: 1, status: 1, createdAt: -1 }); // a tab of the jobs list (Active / Ready / Closed)
// The public tracking lookup. Not shop-scoped: the token alone identifies the job.
// sparse: jobs without a token are left out, so they don't collide as duplicates.
jobSchema.index({ trackingToken: 1 }, { unique: true, sparse: true });

export const Job = mongoose.model('Job', jobSchema);
