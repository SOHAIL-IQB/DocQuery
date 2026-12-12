import type { Types } from 'mongoose';
import { notFound } from '../../lib/errors.ts';
import { Chat } from '../../models/chat.ts';
import { Message } from '../../models/message.ts';

export const DEFAULT_TITLE = 'New chat';
export const titleFrom = (question: string) => (question.length > 60 ? `${question.slice(0, 60).trim()}…` : question);

export async function ownedChat(userId: Types.ObjectId, chatId: Types.ObjectId) {
  const chat = await Chat.findOne({ _id: chatId, userId });
  if (!chat) throw notFound('Chat');
  return chat;
}

export async function recentTurns(chatId: Types.ObjectId, limit = 6) {
  const rows = await Message.find({ chatId }).sort({ createdAt: -1 }).limit(limit).select('role content').lean();
  return rows.reverse().map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
}

export function toMarkdown(title: string, messages: Array<{ role: string; content: string; sources?: Array<{ fileName?: string; page?: number }> | null }>) {
  const lines = [`# ${title}`, '', `_Exported from DocQuery on ${new Date().toISOString().slice(0, 10)}_`, ''];
  for (const m of messages) {
    lines.push(`### ${m.role === 'user' ? 'You' : 'DocQuery'}`, '', m.content, '');
    const sources = (m.sources ?? []).map((s, i) => `${i + 1}. ${s.fileName ?? 'Document'}${s.page ? `, page ${s.page}` : ''}`);
    if (sources.length) lines.push('**Sources**', '', ...sources, '');
  }
  return lines.join('\n');
}
