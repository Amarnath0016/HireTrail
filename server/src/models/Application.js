// Defines the Mongoose Application schema for tracking job and internship applications.

import mongoose from 'mongoose';

const APPLICATION_STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: 'Status must be wishlist, applied, interview, offer, or rejected',
      },
      default: 'wishlist',
    },
    jobLink: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    salary: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    appliedDate: {
      type: Date,
    },
    followUpDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Supports listing a user's applications newest-first and counting recent additions in stats.
applicationSchema.index({ user: 1, createdAt: -1 });

// Supports filtering a user's applications by status and grouping status counts in stats.
applicationSchema.index({ user: 1, status: 1 });

// Supports sorting by followUpDate and finding upcoming follow-ups in stats.
applicationSchema.index({ user: 1, followUpDate: 1 });

const Application = mongoose.model('Application', applicationSchema);

export { APPLICATION_STATUSES };
export default Application;
