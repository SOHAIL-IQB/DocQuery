import type { Types } from 'mongoose';
import { embedBatch } from '../../ai/embeddings.ts';
import { LIMITS } from '../../config/limits.ts';
import { AppError } from '../../lib/errors.ts';
import { publish } from '../../lib/events.ts';
import { logger } from '../../lib/logger.ts';
import { Chunk, packVector } from '../../models/chunk.ts';
import { DocumentModel } from '../../models/document.ts';
import { chunkPages, type Passage } from '../../rag/chunker.ts';
import { invalidateCorpus } from '../../rag/corpus.ts';
import { documentInsights, type DocumentInsights } from '../../rag/enrich.ts';
import type { Page } from '../../rag/extract.ts';

const BATCH = 32;

interface IngestJob {
  documentId: Types.ObjectId;
  userId: Types.ObjectId;
  fileName: string;
  load: () => Promise<Page[]>;
  /** Precomputed results (used by the demo workspace) skip the model and the LLM. */
  precomputed?: { passages: Passage[]; vectors: Float32Array[]; insights: DocumentInsights };
}

async function update(job: IngestJob, fields: Record<string, unknown>) {
  const doc = await DocumentModel.findByIdAndUpdate(job.documentId, fields, { returnDocument: 'after' }).lean();
  if (doc) publish(String(job.userId), { type: 'document', document: doc });
  return doc;
}

const exists = (id: Types.ObjectId) => DocumentModel.exists({ _id: id });

/** Extract → chunk → embed → store → summarize, streaming progress to the user's open tabs. */
export async function ingestDocument(job: IngestJob): Promise<void> {
  const userId = String(job.userId);
  try {
    const pages = job.precomputed ? [] : await job.load();
    const passages = job.precomputed?.passages ?? chunkPages(pages);
    if (passages.length > LIMITS.maxChunksPerDocument) {
      throw new AppError(422, 'TOO_LONG', `This document is too long (${passages.length} sections, limit ${LIMITS.maxChunksPerDocument}). Try splitting it into smaller files.`);
    }
    const text = job.precomputed ? passages.map((p) => p.text).join('\n') : pages.map((p) => p.text).join('\n\n');
    const pageCount = pages.filter((p) => p.page).length || undefined;
    await update(job, { characterCount: text.length, pageCount, progress: 5 });

    for (let i = 0; i < passages.length; i += BATCH) {
      if (!(await exists(job.documentId))) return;
      const batch = passages.slice(i, i + BATCH);
      const vectors = job.precomputed?.vectors.slice(i, i + BATCH) ?? (await embedBatch(batch.map((p) => p.text)));
      await Chunk.insertMany(batch.map((p, j) => ({
        documentId: job.documentId,
        userId: job.userId,
        text: p.text,
        page: p.page,
        vec: packVector(vectors[j]!),
        chunkIndex: i + j,
      })));
      await update(job, { progress: 5 + Math.round(((i + batch.length) / passages.length) * 85) });
    }

    const insights = job.precomputed?.insights ?? (await documentInsights(job.fileName, text));
    const ready = await update(job, { status: 'Ready', progress: 100, chunkCount: passages.length, ...insights });
    if (!ready) {
      await Chunk.deleteMany({ documentId: job.documentId });
      return;
    }
    invalidateCorpus(userId);
    logger.info({ documentId: String(job.documentId), chunks: passages.length }, 'Document ready');
  } catch (err) {
    const message = err instanceof AppError ? err.message : 'We could not read this file. It may be corrupted or password-protected.';
    if (!(err instanceof AppError)) logger.error({ err, documentId: String(job.documentId) }, 'Document processing failed');
    await Chunk.deleteMany({ documentId: job.documentId });
    await update(job, { status: 'Failed', error: message, progress: 0 });
  }
}

/** Documents left "Processing" by a restart can never finish. */
export async function recoverInterruptedDocuments() {
  const { modifiedCount } = await DocumentModel.updateMany(
    { status: 'Processing' },
    { status: 'Failed', error: 'Processing was interrupted. Please delete and add this document again.', progress: 0 },
  );
  if (modifiedCount) logger.warn({ count: modifiedCount }, 'Marked interrupted documents as failed');
}
