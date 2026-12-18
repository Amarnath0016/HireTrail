// Defines the health check route used to verify the API is up and reachable.

import { Router } from 'express';

const router = Router();

// Returns a basic status payload so uptime checks and developers know the server is running.
function getHealthStatus(req, res) {
  res.status(200).json({
    status: 'ok',
    message: 'HireTrail API is running',
  });
}

router.get('/', getHealthStatus);

export default router;
