import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { parse, parseId } from '../../lib/validate.ts';
import { currentUser, requireAuth } from '../../middleware/auth.ts';
import { Chat } from '../../models/chat.ts';
import { Message } from '../../models/message.ts';
import { DEFAULT_TITLE, ownedChat, toMarkdown } from './chats.service.ts';

const listSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  cursor: z.string().regex(/^\d{4}-[\d:.TZ-]+_[a-f\d]{24}$/, 'Invalid cursor.').optional(),
});
const createSchema = z.object({ title: z.string().trim().max(100).optional() });
const patchSchema = z.object({ title: z.string().trim().min(1, 'Title cannot be empty.').max(100).optional(), isPinned: z.boolean().optional() });

export const chatRoutes = Router();
chatRoutes.use(requireAuth);

/** Pinned chats first (on the first page), then everything else by recency with cursor pagination. */
chatRoutes.get('/', async (req, res) => {
  const { limit, cursor } = parse(listSchema, req.query);
  const userId = currentUser(req)._id;
  const fields = 'title isPinned shareId createdAt updatedAt';
  const sort = { updatedAt: -1, _id: -1 } as const;
  // Cursor = "<updatedAt>_<id>" so chats updated in the same millisecond are never skipped.
  const [at, id] = cursor?.split('_') ?? [];
  const after = cursor ? { $or: [{ updatedAt: { $lt: new Date(at!) } }, { updatedAt: new Date(at!), _id: { $lt: id } }] } : {};
  const [pinned, rest] = await Promise.all([
    cursor ? [] : Chat.find({ userId, isPinned: true }).sort(sort).select(fields).lean(),
    Chat.find({ userId, isPinned: { $ne: true }, ...after }).sort(sort).limit(limit + 1).select(fields).lean(),
  ]);
  const page = rest.slice(0, limit);
  const last = page.at(-1);
  const nextCursor = rest.length > limit && last ? `${last.updatedAt.toISOString()}_${last._id}` : null;
  res.json({ data: [...pinned, ...page], nextCursor });
});

chatRoutes.post('/', async (req, res) => {
  const { title } = parse(createSchema, req.body);
  const chat = await Chat.create({ userId: currentUser(req)._id, title: title || DEFAULT_TITLE });
  res.status(201).json({ data: chat.toObject() });
});

chatRoutes.get('/:id', async (req, res) => {
  const chat = await ownedChat(currentUser(req)._id, parseId(req.params.id, 'Chat'));
  const messages = await Message.find({ chatId: chat._id }).sort({ createdAt: 1 }).lean();
  res.json({ data: { chat: chat.toObject(), messages } });
});

chatRoutes.patch('/:id', async (req, res) => {
  const chat = await ownedChat(currentUser(req)._id, parseId(req.params.id, 'Chat'));
  const input = parse(patchSchema, req.body);
  chat.set(input);
  await chat.save({ timestamps: false }); // renaming or pinning must not reorder the list
  res.json({ data: chat.toObject() });
});

chatRoutes.delete('/:id', async (req, res) => {
  const chat = await ownedChat(currentUser(req)._id, parseId(req.params.id, 'Chat'));
  await Message.deleteMany({ chatId: chat._id });
  await chat.deleteOne();
  res.json({ data: { ok: true } });
});

chatRoutes.get('/:id/export', async (req, res) => {
  const chat = await ownedChat(currentUser(req)._id, parseId(req.params.id, 'Chat'));
  const messages = await Message.find({ chatId: chat._id }).sort({ createdAt: 1 }).lean();
  const slug = chat.title.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'chat';
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${slug}.md"`);
  res.send(toMarkdown(chat.title, messages as never));
});

chatRoutes.post('/:id/share', async (req, res) => {
  const chat = await ownedChat(currentUser(req)._id, parseId(req.params.id, 'Chat'));
  chat.shareId ??= randomBytes(9).toString('base64url');
  await chat.save({ timestamps: false });
  res.json({ data: { shareId: chat.shareId } });
});

chatRoutes.delete('/:id/share', async (req, res) => {
  const chat = await ownedChat(currentUser(req)._id, parseId(req.params.id, 'Chat'));
  chat.shareId = undefined;
  await chat.save({ timestamps: false });
  res.json({ data: { ok: true } });
});
