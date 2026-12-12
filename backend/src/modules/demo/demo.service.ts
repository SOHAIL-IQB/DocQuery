import { randomBytes, randomUUID } from 'node:crypto';
import { embedBatch } from '../../ai/embeddings.ts';
import { LIMITS } from '../../config/limits.ts';
import { logger } from '../../lib/logger.ts';
import { DocumentModel } from '../../models/document.ts';
import { User } from '../../models/user.ts';
import { chunkText, type Passage } from '../../rag/chunker.ts';
import { MIME } from '../../rag/extract.ts';
import { deleteUserData } from '../account/account.service.ts';
import { ingestDocument } from '../documents/ingest.ts';
import { DEMO_SAMPLES } from './samples.ts';

type Prepared = { passages: Passage[]; vectors: Float32Array[] };
let prepared: Promise<Prepared[]> | null = null;

/** Chunks and embeds the sample documents once per process; every demo reuses the vectors. */
export function prepareDemoSamples() {
  prepared ??= Promise.all(
    DEMO_SAMPLES.map(async (s) => {
      const passages = chunkText(s.content).map((text) => ({ text }));
      return { passages, vectors: await embedBatch(passages.map((p) => p.text)) };
    }),
  ).catch((err) => {
    prepared = null;
    throw err;
  });
  return prepared;
}

/** Creates a temporary account with sample documents ready to question. Expires after 24 hours. */
export async function createDemoWorkspace() {
  const samples = await prepareDemoSamples();
  const user = await User.create({
    name: 'Demo User',
    email: `demo-${randomUUID().slice(0, 12)}@demo.docquery.app`,
    password: randomBytes(24).toString('base64url'),
    isDemo: true,
    expiresAt: new Date(Date.now() + LIMITS.demoTtlMs),
  });
  await Promise.all(
    DEMO_SAMPLES.map(async (sample, i) => {
      const doc = await DocumentModel.create({
        userId: user._id,
        fileName: sample.fileName,
        fileSize: Buffer.byteLength(sample.content),
        mimeType: MIME.md,
        sourceType: 'file',
        status: 'Processing',
      });
      await ingestDocument({
        documentId: doc._id,
        userId: user._id,
        fileName: sample.fileName,
        load: async () => [],
        precomputed: {
          ...samples[i]!,
          insights: { summary: sample.summary, topics: sample.topics, suggestedQuestions: sample.suggestedQuestions },
        },
      });
    }),
  );
  return user;
}

export async function removeExpiredDemos() {
  const expired = await User.find({ isDemo: true, expiresAt: { $lt: new Date() } }).select('_id').lean();
  for (const u of expired) await deleteUserData(u._id);
  if (expired.length) logger.info({ count: expired.length }, 'Removed expired demo workspaces');
}
