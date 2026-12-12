import { Router } from 'express';
import { notFound } from '../../lib/errors.ts';
import { Chat } from '../../models/chat.ts';
import { Message } from '../../models/message.ts';

/** Public, read-only view of a chat its owner chose to share. */
export const sharedRoutes = Router();

sharedRoutes.get('/:shareId', async (req, res) => {
  const shareId = String(req.params.shareId);
  if (!/^[\w-]{6,32}$/.test(shareId)) throw notFound('Shared chat');
  const chat = await Chat.findOne({ shareId }).select('title updatedAt').lean();
  if (!chat) throw notFound('Shared chat');
  const messages = await Message.find({ chatId: chat._id }).sort({ createdAt: 1 }).select('role content sources createdAt').lean();
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.json({ data: { chat: { title: chat.title, updatedAt: chat.updatedAt }, messages } });
});
