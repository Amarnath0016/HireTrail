// Configures the Express application, middleware, and API routes.

import cors from 'cors';
import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import applicationRoutes from './routes/applicationRoutes.js';
import authRoutes from './routes/authRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import statsRoutes from './routes/statsRoutes.js';

const app = express();

// Builds the list of allowed frontend origins from CLIENT_URL with trailing slashes removed.
function getAllowedOrigins() {
  const rawOrigins = process.env.CLIENT_URL || 'http://localhost:5173';
  return rawOrigins
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

// Verifies the incoming request Origin header against allowed frontend URLs.
function checkCorsOrigin(origin, callback) {
  // Allow non-browser requests (such as curl or automated tests) that send no Origin header.
  if (!origin) {
    return callback(null, true);
  }

  const normalizedOrigin = origin.replace(/\/+$/, '');
  const allowedOrigins = getAllowedOrigins();

  if (allowedOrigins.includes(normalizedOrigin)) {
    return callback(null, true);
  }

  return callback(null, false);
}

app.use(
  cors({
    origin: checkCorsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/stats', statsRoutes);

// Catch unmatched routes first, then send all errors through the JSON error handler.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
