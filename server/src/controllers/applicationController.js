// Handles CRUD operations for a user's job and internship applications.

import Application from '../models/Application.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const UPDATABLE_FIELDS = [
  'company',
  'role',
  'status',
  'jobLink',
  'location',
  'salary',
  'notes',
  'appliedDate',
  'followUpDate',
];

// Creates a new application owned by the logged-in user so every record is tied to an account.
const createApplication = asyncHandler(async function createApplicationHandler(req, res) {
  const applicationData = {
    // Always take the owner from req.user instead of req.body so users cannot create records for others.
    user: req.user._id,
    company: req.body.company,
    role: req.body.role,
    status: req.body.status,
    jobLink: req.body.jobLink,
    location: req.body.location,
    salary: req.body.salary,
    notes: req.body.notes,
    appliedDate: req.body.appliedDate,
    followUpDate: req.body.followUpDate,
  };

  const application = await Application.create(applicationData);

  res.status(201).json({
    success: true,
    application,
  });
});

// Returns all applications belonging to the logged-in user, newest first.
const getApplications = asyncHandler(async function getApplicationsHandler(req, res) {
  // Ownership check: scope the query to req.user._id so users only see their own applications.
  const filter = { user: req.user._id };

  if (req.query.status) {
    filter.status = req.query.status;
  }

  const applications = await Application.find(filter).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: applications.length,
    applications,
  });
});

// Returns a single application if it exists and belongs to the logged-in user.
const getApplicationById = asyncHandler(async function getApplicationByIdHandler(req, res) {
  // Ownership check: match both _id and user so another user's application returns 404 instead of leaking its existence.
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  res.status(200).json({
    success: true,
    application,
  });
});

// Updates an existing application's editable fields if it belongs to the logged-in user.
const updateApplication = asyncHandler(async function updateApplicationHandler(req, res) {
  // Copy only allowed fields so a caller cannot overwrite protected fields like user or _id.
  const updates = {};
  for (const field of UPDATABLE_FIELDS) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  // Ownership check: only update the document if both _id and user match; otherwise treat it as not found (404).
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    updates,
    { new: true, runValidators: true }
  );

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  res.status(200).json({
    success: true,
    application,
  });
});

// Deletes an application if it exists and belongs to the logged-in user.
const deleteApplication = asyncHandler(async function deleteApplicationHandler(req, res) {
  // Ownership check: match both _id and user so users cannot delete another user's application (returns 404).
  const application = await Application.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  res.status(200).json({
    success: true,
    message: 'Application deleted',
  });
});

export {
  createApplication,
  getApplications,
  getApplicationById,
  updateApplication,
  deleteApplication,
};
