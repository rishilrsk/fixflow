// db.js: opens (and closes) the connection to MongoDB through Mongoose.

import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDB() {
  // If a query filters on a field that isn't in the schema, THROW instead of
  // silently dropping that filter. Example: a typo like { shopld: id } would
  // otherwise be removed, and the query would return EVERY shop's data.
  mongoose.set('strictQuery', 'throw');

  await mongoose.connect(config.mongoUri, {
    // Give up after 5 seconds if the database can't be reached,
    // so a wrong URI fails quickly with a clear error.
    serverSelectionTimeoutMS: 5000,
  });

  const { host, name } = mongoose.connection;
  console.log(`🍃 MongoDB connected: ${host}/${name}`);
}

export async function disconnectDB() {
  await mongoose.connection.close();
  console.log('🍃 MongoDB connection closed');
}

// Human-readable connection state, used by the health check.
export function dbStatus() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] ?? 'unknown';
}
