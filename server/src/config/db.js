// Connects the server to MongoDB using Mongoose.

import mongoose from 'mongoose';

// Connects to MongoDB and exits the process on failure so the API does not run without a database.
async function connectDatabase() {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    const connection = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${connection.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
  }
}

export default connectDatabase;
