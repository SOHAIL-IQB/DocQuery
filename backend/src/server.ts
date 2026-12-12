import { loadEmbedder } from './ai/embeddings.ts';
import { llmEnabled } from './ai/llm.ts';
import { app } from './app.ts';
import { env } from './config/env.ts';
import { connectDb, disconnectDb } from './lib/db.ts';
import { logger } from './lib/logger.ts';
import { prepareDemoSamples, removeExpiredDemos } from './modules/demo/demo.service.ts';
import { recoverInterruptedDocuments } from './modules/documents/ingest.ts';

await connectDb();
await recoverInterruptedDocuments();

const server = app.listen(env.PORT, () => {
  logger.info(`API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  if (!llmEnabled) logger.warn('GROQ_API_KEY not set: answers will quote passages instead of AI-written text');
});

// Warm the model and demo vectors in the background so the first request is fast.
loadEmbedder().then(prepareDemoSamples).catch((err) => logger.error({ err }, 'Warm-up failed'));

const cleanup = setInterval(() => removeExpiredDemos().catch((err) => logger.error({ err }, 'Demo cleanup failed')), 30 * 60 * 1000);
cleanup.unref();

let closing = false;
async function shutdown(signal: string) {
  if (closing) return;
  closing = true;
  logger.info(`${signal} received, shutting down`);
  server.close();
  server.closeAllConnections();
  await disconnectDb().catch(() => {});
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
