// Connects the server to MongoDB using Mongoose.

import mongoose from 'mongoose';

// Connects to MongoDB if a connection string is configured so the API can store and read data.
async function connectDatabase() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.warn('MONGO_URI is not set. Skipping database connection.');
    return;
  }

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');
}

export default connectDatabase;
