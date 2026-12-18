// Defines protected routes and input validation for job and internship applications.

import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  createApplication,
  deleteApplication,
  getApplicationById,
  getApplications,
  updateApplication,
} from '../controllers/applicationController.js';
import protect from '../middleware/auth.js';
import validateRequest from '../middleware/validateRequest.js';
import { APPLICATION_STATUSES } from '../models/Application.js';

const router = Router();

// Shared validation rules for optional fields accepted on both create and update.
const optionalFieldRules = [
  body('status')
    .optional()
    .isIn(APPLICATION_STATUSES)
    .withMessage('Status must be wishlist, applied, interview, offer, or rejected'),
  body('jobLink')
    .optional({ values: 'falsy' })
    .isURL()
    .withMessage('Job link must be a valid URL'),
  body('location').optional().isString().withMessage('Location must be text').trim(),
  body('salary').optional().isString().withMessage('Salary must be text').trim(),
  body('notes').optional().isString().withMessage('Notes must be text').trim(),
  body('appliedDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Applied date must be a valid date'),
  body('followUpDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Follow-up date must be a valid date'),
];

const createValidation = [
  body('company').trim().notEmpty().withMessage('Company is required'),
  body('role').trim().notEmpty().withMessage('Role is required'),
  ...optionalFieldRules,
];

const listValidation = [
  query('status')
    .optional()
    .isIn(APPLICATION_STATUSES)
    .withMessage('Status filter must be wishlist, applied, interview, offer, or rejected'),
];

const idValidation = [param('id').isMongoId().withMessage('Invalid application ID')];

const updateValidation = [
  ...idValidation,
  body('company').optional().trim().notEmpty().withMessage('Company cannot be empty'),
  body('role').optional().trim().notEmpty().withMessage('Role cannot be empty'),
  ...optionalFieldRules,
];

// Require a valid JWT on every application route.
router.use(protect);

router.post('/', createValidation, validateRequest, createApplication);
router.get('/', listValidation, validateRequest, getApplications);
router.get('/:id', idValidation, validateRequest, getApplicationById);
router.put('/:id', updateValidation, validateRequest, updateApplication);
router.delete('/:id', idValidation, validateRequest, deleteApplication);

export default router;
