import type { Types } from 'mongoose';
import { LIMITS } from '../../config/limits.ts';
import { limitReached, notFound } from '../../lib/errors.ts';
import { publish } from '../../lib/events.ts';
import { Chunk } from '../../models/chunk.ts';
import { DocumentModel } from '../../models/document.ts';
import { invalidateCorpus } from '../../rag/corpus.ts';
import type { Page } from '../../rag/extract.ts';
import { storageUsage } from '../account/account.service.ts';
import { ingestDocument } from './ingest.ts';

interface NewDocument {
  fileName: string;
  fileSize: number;
  mimeType: string;
  sourceType: 'file' | 'url' | 'note';
  sourceUrl?: string;
}

export async function assertCapacity(userId: Types.ObjectId, bytes: number) {
  const usage = await storageUsage(userId);
  if (usage.count >= LIMITS.maxDocuments) throw limitReached(`Document limit reached (${LIMITS.maxDocuments}). Delete a document to add another.`);
  if (usage.bytes + bytes > LIMITS.maxStorageBytes) throw limitReached('Storage limit reached (50 MB). Delete documents to free up space.');
}

/** Creates the document record and processes it in the background; returns immediately. */
export async function addDocument(userId: Types.ObjectId, meta: NewDocument, load: () => Promise<Page[]>) {
  await assertCapacity(userId, meta.fileSize);
  const doc = await DocumentModel.create({ userId, ...meta, fileName: meta.fileName.slice(0, 200), status: 'Processing' });
  void ingestDocument({ documentId: doc._id, userId, fileName: doc.fileName, load });
  return doc.toObject();
}

export async function ownedDocument(userId: Types.ObjectId, id: Types.ObjectId) {
  const doc = await DocumentModel.findOne({ _id: id, userId }).lean();
  if (!doc) throw notFound('Document');
  return doc;
}

export async function renameDocument(userId: Types.ObjectId, id: Types.ObjectId, fileName: string) {
  const doc = await DocumentModel.findOneAndUpdate({ _id: id, userId }, { fileName }, { returnDocument: 'after' }).lean();
  if (!doc) throw notFound('Document');
  invalidateCorpus(String(userId));
  publish(String(userId), { type: 'document', document: doc });
  return doc;
}

export async function deleteDocument(userId: Types.ObjectId, id: Types.ObjectId) {
  const doc = await DocumentModel.findOneAndDelete({ _id: id, userId }).lean();
  if (!doc) throw notFound('Document');
  await Chunk.deleteMany({ documentId: id });
  invalidateCorpus(String(userId));
  publish(String(userId), { type: 'document.deleted', id: String(id) });
}
