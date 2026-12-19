import mongoose from 'mongoose';
import { createApp } from './app.js';
import { assertProductionEnv, env } from './config/env.js';

async function start() {
  assertProductionEnv();

  let mongoUri = env.MONGODB_URI;
  if (env.USE_IN_MEMORY_DB) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mem = await MongoMemoryServer.create();
    mongoUri = mem.getUri();
    console.log('[MindMentor] Running with MongoMemoryServer (ephemeral local demo DB)');
  }

  await mongoose.connect(mongoUri);
  console.log('[MindMentor] Connected to MongoDB');

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`[MindMentor] API listening on http://localhost:${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('[MindMentor] Failed to start server:', err.message);
  process.exit(1);
});
