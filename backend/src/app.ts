import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { embedderReady } from './ai/embeddings.ts';
import { currentModel } from './ai/llm.ts';
import { env } from './config/env.ts';
import { dbState } from './lib/db.ts';
import { errorHandler, routeNotFound } from './middleware/error-handler.ts';
import { requestLog } from './middleware/request-log.ts';
import { accountRoutes } from './modules/account/account.routes.ts';
import { insightsRoutes } from './modules/account/insights.routes.ts';
import { authRoutes } from './modules/auth/auth.routes.ts';
import { chatRoutes } from './modules/chats/chats.routes.ts';
import { messageRoutes } from './modules/chats/messages.routes.ts';
import { documentRoutes } from './modules/documents/documents.routes.ts';
import { eventRoutes } from './modules/events/events.routes.ts';
import { searchRoutes } from './modules/search/search.routes.ts';
import { sharedRoutes } from './modules/share/shared.routes.ts';

export const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(requestLog);
app.use(helmet());
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || env.clientOrigins.has(origin)),
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 86_400,
}));
app.use(compression({ filter: (req, res) => !String(res.getHeader('Content-Type')).includes('event-stream') && compression.filter(req, res) }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    data: {
      status: dbState() === 'up' ? 'ok' : 'degraded',
      db: dbState(),
      embedder: embedderReady() ? 'ready' : 'loading',
      llm: currentModel(),
      uptime: Math.round(process.uptime()),
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/shared', sharedRoutes);

app.get('/', (_req, res) => res.type('text').send('DocQuery API'));
app.use(routeNotFound);
app.use(errorHandler);
