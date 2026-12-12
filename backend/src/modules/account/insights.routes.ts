import { Router } from 'express';
import { LIMITS } from '../../config/limits.ts';
import { currentUser, requireAuth } from '../../middleware/auth.ts';
import { Chat } from '../../models/chat.ts';
import { Chunk } from '../../models/chunk.ts';
import { DocumentModel } from '../../models/document.ts';
import { Message } from '../../models/message.ts';
import { storageUsage } from './account.service.ts';

const DAYS = 14;

export const insightsRoutes = Router();
insightsRoutes.use(requireAuth);

/** Usage analytics for the Insights dashboard, computed in a handful of parallel aggregations. */
insightsRoutes.get('/', async (req, res) => {
  const userId = currentUser(req)._id;
  const chatIds = await Chat.find({ userId }).distinct('_id');
  const since = new Date(Date.now() - (DAYS - 1) * 86_400_000);
  since.setUTCHours(0, 0, 0, 0);
  const answers = { chatId: { $in: chatIds }, role: 'assistant' };

  const [storage, readyDocuments, chunks, questions, daily, perf, feedback, topDocs] = await Promise.all([
    storageUsage(userId),
    DocumentModel.countDocuments({ userId, status: 'Ready' }),
    Chunk.countDocuments({ userId }),
    Message.countDocuments({ chatId: { $in: chatIds }, role: 'user' }),
    Message.aggregate<{ _id: string; count: number }>([
      { $match: { chatId: { $in: chatIds }, role: 'user', createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
    Message.aggregate<{ firstToken: number; total: number; cached: number; measured: number }>([
      { $match: { ...answers, metrics: { $exists: true } } },
      { $group: {
        _id: null,
        firstToken: { $avg: '$metrics.firstTokenMs' },
        total: { $avg: '$metrics.totalMs' },
        cached: { $sum: { $cond: ['$metrics.isCached', 1, 0] } },
        measured: { $sum: 1 },
      } },
    ]),
    Message.aggregate<{ _id: number; count: number }>([
      { $match: { ...answers, feedback: { $in: [1, -1] } } },
      { $group: { _id: '$feedback', count: { $sum: 1 } } },
    ]),
    Message.aggregate<{ _id: string; fileName: string; citations: number }>([
      { $match: { ...answers, 'sources.0': { $exists: true } } },
      { $unwind: '$sources' },
      { $group: { _id: '$sources.documentId', fileName: { $last: '$sources.fileName' }, citations: { $sum: 1 } } },
      { $sort: { citations: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const counts = new Map(daily.map((d) => [d._id, d.count]));
  const activity = Array.from({ length: DAYS }, (_, i) => {
    const date = new Date(since.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    return { date, questions: counts.get(date) ?? 0 };
  });
  const p = perf[0];

  res.json({
    data: {
      totals: { documents: storage.count, readyDocuments, chunks, chats: chatIds.length, questions },
      storage: { usedBytes: storage.bytes, limitBytes: LIMITS.maxStorageBytes, documentLimit: LIMITS.maxDocuments },
      activity,
      performance: {
        avgFirstTokenMs: p?.firstToken ? Math.round(p.firstToken) : null,
        avgTotalMs: p?.total ? Math.round(p.total) : null,
        cacheHitRate: p?.measured ? p.cached / p.measured : null,
      },
      feedback: { up: feedback.find((f) => f._id === 1)?.count ?? 0, down: feedback.find((f) => f._id === -1)?.count ?? 0 },
      topDocuments: topDocs.map((d) => ({ documentId: d._id, fileName: d.fileName, citations: d.citations })),
    },
  });
});
