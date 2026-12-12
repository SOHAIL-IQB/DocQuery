import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import mongoose from 'mongoose';
import { env } from '../config/env.ts';
import { logger } from './logger.ts';

type MemoryServer = { getUri(): string; stop(opts: { doCleanup: boolean }): Promise<unknown> };
let memoryServer: MemoryServer | null = null;

/** Starts a local MongoDB when MONGO_URI is empty, so `npm run dev` works with zero setup. */
async function startLocalMongo(inMemory: boolean): Promise<string> {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  if (inMemory) {
    memoryServer = await MongoMemoryServer.create();
    return memoryServer.getUri();
  }
  const dbPath = join(import.meta.dirname, '..', '..', '.data', 'mongo');
  mkdirSync(dbPath, { recursive: true });
  for (let attempt = 1; ; attempt++) {
    try {
      memoryServer = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
      return memoryServer.getUri();
    } catch (err) {
      if (!/DBPathInUse|lock file/i.test(String((err as Error).message)) || attempt >= 10) throw err;
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

export async function connectDb() {
  const uri = env.MONGO_URI ?? (await startLocalMongo(env.isTest));
  await mongoose.connect(uri, { dbName: 'docuquery' });
  logger.info({ local: Boolean(memoryServer) }, 'MongoDB connected');
}

export async function disconnectDb() {
  await mongoose.disconnect();
  await memoryServer?.stop({ doCleanup: env.isTest });
  memoryServer = null;
}

export const dbState = () => (mongoose.connection.readyState === 1 ? 'up' : 'down');
