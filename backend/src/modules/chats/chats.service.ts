import type { Types } from 'mongoose';
import { notFound } from '../../lib/errors.ts';
import { Chat } from '../../models/chat.ts';
import { Message } from '../../models/message.ts';
import { supportingSentence } from '../../rag/evidence.ts';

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

interface ExportSource {
  fileName?: string;
  page?: number;
  chunkIndex?: number;
  chunkText?: string;
}


/** A chat as Markdown. Each answer lists only the sources it cites, quoting the sentence that supports it, so the export can be checked. */
export function toMarkdown(title: string, messages: Array<{ role: string; content: string; sources?: ExportSource[] | null }>) {
  const lines = [`# ${title}`, '', `_Exported from DocQuery on ${new Date().toISOString().slice(0, 10)}_`, ''];
  for (const m of messages) {
    lines.push(`### ${m.role === 'user' ? 'You' : 'DocQuery'}`, '', m.content, '');
    const sources = m.sources ?? [];
    const cited = [...new Set([...m.content.matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1])))].filter((n) => n >= 1 && n <= sources.length).sort((a, b) => a - b);
    if (!cited.length) continue;
    lines.push('**Sources**', '');
    for (const n of cited) {
      const s = sources[n - 1]!;
      const where = [s.page ? `page ${s.page}` : '', s.chunkIndex != null ? `passage ${s.chunkIndex + 1}` : ''].filter(Boolean).join(', ');
      lines.push(`[${n}] ${s.fileName ?? 'Document'}${where ? ` (${where})` : ''}`, '', `> ${supportingSentence(s.chunkText ?? '', m.content)}`, '');
    }
  }
  return lines.join('\n');
}
