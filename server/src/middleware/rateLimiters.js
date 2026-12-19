// Defines rate limiters to protect the API from abuse and brute-force auth attempts.

import { rateLimit } from 'express-rate-limit';

// Skips rate limiting during automated tests so test suites do not hit 429 errors.
function shouldSkipRateLimit() {
  return process.env.NODE_ENV === 'test';
}

// Limits general /api traffic to reduce abuse and protect server resources from request floods.
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: shouldSkipRateLimit,
  message: {
    success: false,
    message: 'Too many requests, please try again later',
  },
});

// Strictly limits login and register endpoints to slow down brute-force and credential-stuffing attacks.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: shouldSkipRateLimit,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later',
  },
});

export { generalLimiter, authLimiter };
