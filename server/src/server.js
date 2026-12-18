// Entry point that loads environment variables, connects to the database, and starts the HTTP server.

// Load .env variables first so modules imported below can read process.env immediately.
import 'dotenv/config';
import app from './app.js';
import connectDatabase from './config/db.js';

const port = process.env.PORT || 5000;

// Connects to MongoDB first so the server does not accept requests before the database is ready.
async function startServer() {
  try {
    await connectDatabase();

    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
