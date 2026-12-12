import { Router } from 'express';
import { z } from 'zod';
import { LIMITS } from '../../config/limits.ts';
import { badRequest } from '../../lib/errors.ts';
import { parse, parseId } from '../../lib/validate.ts';
import { currentUser, requireAuth } from '../../middleware/auth.ts';
import { importLimiter } from '../../middleware/rate-limit.ts';
import { upload } from '../../middleware/upload.ts';
import { DocumentModel } from '../../models/document.ts';
import { extractPages, MIME } from '../../rag/extract.ts';
import { addDocument, assertCapacity, deleteDocument, ownedDocument, renameDocument } from './documents.service.ts';
import { importUrl } from './url-import.ts';

const urlSchema = z.object({ url: z.string().trim().pipe(z.url({ protocol: /^https?$/, error: 'Enter a valid http(s) link.' })) });
const noteSchema = z.object({
  title: z.string().trim().min(1, 'Give the note a title.').max(120),
  content: z.string().trim().min(20, 'Notes need at least 20 characters.').max(LIMITS.maxNoteChars, 'This note is too long.'),
});
const renameSchema = z.object({ fileName: z.string().trim().min(1, 'Name cannot be empty.').max(200) });

export const documentRoutes = Router();
documentRoutes.use(requireAuth);

documentRoutes.get('/', async (req, res) => {
  const docs = await DocumentModel.find({ userId: currentUser(req)._id }).sort({ createdAt: -1 }).lean();
  res.json({ data: docs });
});

documentRoutes.post('/', importLimiter, upload, async (req, res) => {
  const file = req.file;
  if (!file) throw badRequest('Choose a file to upload.');
  const doc = await addDocument(
    currentUser(req)._id,
    { fileName: file.originalname, fileSize: file.size, mimeType: file.mimetype, sourceType: 'file' },
    () => extractPages(file.buffer, file.mimetype),
  );
  res.status(202).json({ data: doc });
});

documentRoutes.post('/url', importLimiter, async (req, res) => {
  const { url } = parse(urlSchema, req.body);
  const userId = currentUser(req)._id;
  await assertCapacity(userId, 0);
  const page = await importUrl(url);
  const doc = await addDocument(
    userId,
    { fileName: page.title, fileSize: page.bytes, mimeType: page.mimeType, sourceType: 'url', sourceUrl: page.url },
    async () => page.pages,
  );
  res.status(202).json({ data: doc });
});

documentRoutes.post('/note', importLimiter, async (req, res) => {
  const note = parse(noteSchema, req.body);
  const buffer = Buffer.from(note.content, 'utf8');
  const doc = await addDocument(
    currentUser(req)._id,
    { fileName: note.title, fileSize: buffer.length, mimeType: MIME.md, sourceType: 'note' },
    () => extractPages(buffer, MIME.md),
  );
  res.status(202).json({ data: doc });
});

documentRoutes.get('/:id', async (req, res) => {
  res.json({ data: await ownedDocument(currentUser(req)._id, parseId(req.params.id, 'Document')) });
});

documentRoutes.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id, 'Document');
  const { fileName } = parse(renameSchema, req.body);
  res.json({ data: await renameDocument(currentUser(req)._id, id, fileName) });
});

documentRoutes.delete('/:id', async (req, res) => {
  await deleteDocument(currentUser(req)._id, parseId(req.params.id, 'Document'));
  res.json({ data: { ok: true } });
});
