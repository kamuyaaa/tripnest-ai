import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

export async function connectTestDatabase() {
  const database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  return database;
}

export async function disconnectTestDatabase(database) {
  await mongoose.disconnect();
  await database.stop();
}
