import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { env, SERVER_ROOT } from './env.js';
import { logger } from '../utils/logger.js';

let memoryServer = null;

/**
 * Connect to MongoDB.
 *
 * `MONGODB_URI=memory` boots a real, on-disk MongoDB instance for local
 * development when no database is installed. Never allowed in production.
 */
export async function connectDatabase() {
  let uri = env.mongoUri;

  if (uri === 'memory') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const instance = { dbName: 'thumbforge', storageEngine: 'wiredTiger' };

    if (!env.isTest) {
      const dbPath = path.join(SERVER_ROOT, '.data', 'mongo');
      fs.mkdirSync(dbPath, { recursive: true });
      instance.dbPath = dbPath;
    }

    memoryServer = await MongoMemoryServer.create({ instance });
    uri = memoryServer.getUri('thumbforge');
    logger.info({ dbPath: instance.dbPath ?? ':memory:' }, 'Started embedded MongoDB for local development');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 20_000 });
  logger.info({ database: mongoose.connection.name }, 'Connected to MongoDB');
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect().catch(() => {});
  if (memoryServer) {
    await memoryServer.stop().catch(() => {});
    memoryServer = null;
  }
}
