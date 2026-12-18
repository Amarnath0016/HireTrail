// Middleware that checks express-validator results and forwards validation errors.

import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

// Returns a 400 ApiError with combined messages if any validation rules failed.
function validateRequest(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const message = errors
      .array()
      .map((err) => err.msg)
      .join(', ');
    return next(new ApiError(400, message));
  }

  next();
}

export default validateRequest;
