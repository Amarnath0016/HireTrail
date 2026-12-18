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

const Application = mongoose.model('Application', applicationSchema);

export { APPLICATION_STATUSES };
export default Application;
