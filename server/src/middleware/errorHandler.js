// Express middleware for handling unmatched 404 routes and formatting API/database errors.

import ApiError from '../utils/ApiError.js';

// Catches requests that do not match any route and passes a 404 ApiError to the error handler.
function notFoundHandler(req, res, next) {
  const error = new ApiError(404, `Route not found: ${req.originalUrl}`);
  next(error);
}

// Formats errors into a consistent JSON response and maps known Mongoose errors to 400 status codes.
function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';

  // Mongoose ValidationError: happens when required fields are missing or fail schema validation rules.
  if (error.name === 'ValidationError') {
    statusCode = 400;
    const fieldMessages = Object.values(error.errors || {}).map((err) => err.message);
    if (fieldMessages.length > 0) {
      message = fieldMessages.join(', ');
    }
  }

  // MongoDB duplicate key error (code 11000): happens when a unique field like email already exists.
  if (error.code === 11000) {
    statusCode = 400;
    const duplicateField = Object.keys(error.keyValue || {})[0];
    message = duplicateField
      ? `${duplicateField} already exists`
      : 'Duplicate value already exists';
  }

  // Mongoose CastError: happens when a value (such as a route :id param) is not a valid MongoDB ObjectId.
  if (error.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${error.path || 'id'}: ${error.value}`;
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

export { notFoundHandler, errorHandler };
