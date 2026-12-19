// Configures the Express application, middleware, and API routes.

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimiters.js';
import applicationRoutes from './routes/applicationRoutes.js';
import authRoutes from './routes/authRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import statsRoutes from './routes/statsRoutes.js';

const app = express();
// Render sits behind a reverse proxy, so trust the first proxy to read the real client IP for rate limiting.
app.set('trust proxy', 1);

// Set security-related HTTP headers (and hide X-Powered-By) to harden against common web attacks.
app.use(helmet());

// Log HTTP requests in development only to avoid noisy logs or overhead in production and tests.
if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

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

// Apply general rate limiting across all API routes before body parsing to reduce request flooding.
app.use('/api', generalLimiter);

// Cap JSON payload size to prevent large request bodies from exhausting memory.
app.use(express.json({ limit: '10kb' }));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/stats', statsRoutes);

// Catch unmatched routes first, then send all errors through the JSON error handler.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
