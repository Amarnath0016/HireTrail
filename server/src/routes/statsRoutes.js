// Defines the protected stats route for dashboard summary metrics.

import { Router } from 'express';
import { getStats } from '../controllers/statsController.js';
import protect from '../middleware/auth.js';

const router = Router();

router.get('/', protect, getStats);

export default router;
