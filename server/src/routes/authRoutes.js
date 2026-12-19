// Defines authentication routes for registering, logging in, and viewing the current user.

import { Router } from 'express';
import { body } from 'express-validator';
import { getCurrentUser, loginUser, registerUser } from '../controllers/authController.js';
import protect from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import validateRequest from '../middleware/validateRequest.js';

const router = Router();

// Cap name length to prevent oversized user input, and cap password at 72 chars because bcrypt truncates past 72 bytes.
const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 60 })
    .withMessage('Name must be at most 60 characters'),
  body('email').trim().isEmail().withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .isLength({ max: 72 })
    .withMessage('Password must be at most 72 characters'),
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .isLength({ max: 72 })
    .withMessage('Password must be at most 72 characters'),
];

// Apply the strict auth rate limiter before validation and DB lookups to slow brute-force attempts.
router.post('/register', authLimiter, registerValidation, validateRequest, registerUser);
router.post('/login', authLimiter, loginValidation, validateRequest, loginUser);
router.get('/me', protect, getCurrentUser);

export default router;
