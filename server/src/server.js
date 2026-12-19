// Entry point that loads environment variables, connects to the database, and starts the HTTP server.

// Load .env variables first so modules imported below can read process.env immediately.
import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import connectDatabase from './config/db.js';
import validateEnv from './config/env.js';

const port = process.env.PORT || 5000;
let isShuttingDown = false;

// Closes the HTTP server first and then MongoDB so in-flight requests can finish before the process exits.
function gracefulShutdown(server) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log('SIGTERM received. Shutting down gracefully...');

  server.close(async () => {
    try {
      await mongoose.connection.close();
      console.log('MongoDB connection closed');
      process.exit(0);
    } catch (error) {
      console.error('Error closing MongoDB connection:', error.message);
      process.exit(1);
    }
  });
}

// Validates env vars and connects to MongoDB first so the server does not accept requests before it is ready.
async function startServer() {
  try {
    // Fail fast at startup if required environment variables are missing.
    validateEnv();
    await connectDatabase();

    const server = app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });

    // Catch HTTP server startup errors such as port-in-use (EADDRINUSE).
    server.on('error', (error) => {
      console.error('HTTP server error:', error.message);
      process.exit(1);
    });

    // Listen for SIGTERM so hosting platforms and containers can stop the server without dropping requests.
    process.on('SIGTERM', () => gracefulShutdown(server));
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

// Catch any unhandled promise rejections outside Express middleware and exit cleanly.
process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error('Unhandled promise rejection:', message);
  process.exit(1);
});

startServer();
