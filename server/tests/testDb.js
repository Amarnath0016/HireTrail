// Manages an in-memory MongoDB instance for isolated API integration tests.

import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongoServer;

// Starts an in-memory MongoDB server and connects Mongoose before a test suite runs.
async function connectTestDb() {
  process.env.JWT_SECRET = 'test_jwt_secret';
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}

// Deletes all documents from every collection between tests so each case runs isolated.
async function clearTestDb() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

// Closes the Mongoose connection and stops the in-memory MongoDB server after tests finish.
async function closeTestDb() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

export { connectTestDb, clearTestDb, closeTestDb };
