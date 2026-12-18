// Defines authentication routes for registering, logging in, and viewing the current user.

import { Router } from 'express';
import { body } from 'express-validator';
import { getCurrentUser, loginUser, registerUser } from '../controllers/authController.js';
import protect from '../middleware/auth.js';
import validateRequest from '../middleware/validateRequest.js';

const router = Router();

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().isEmail().withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
];

router.post('/register', registerValidation, validateRequest, registerUser);
router.post('/login', loginValidation, validateRequest, loginUser);
router.get('/me', protect, getCurrentUser);

export default router;
