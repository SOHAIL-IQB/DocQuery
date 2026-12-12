export interface User {
  _id: string;
  id: string;
  name: string;
  email: string;
  avatar: string;
  isDemo: boolean;
  createdAt: string;
}

export type DocumentStatus = 'Processing' | 'Ready' | 'Failed';

export interface DocumentItem {
  _id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  sourceType?: 'file' | 'url' | 'note';
  sourceUrl?: string;
  status: DocumentStatus;
  progress?: number;
  chunkCount?: number;
  characterCount?: number;
  pageCount?: number;
  error?: string;
  summary?: string;
  topics?: string[];
  suggestedQuestions?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Source {
  documentId: string;
  fileName: string;
  chunkText: string;
  chunkIndex: number;
  page?: number;
  score: number;
}

export interface Metrics {
  query?: string;
  model?: string;
  isCached: boolean;
  retrievalMs?: number;
  firstTokenMs?: number;
  totalMs: number;
}

export interface Message {
  _id: string;
  chatId: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  followUps?: string[];
  feedback?: -1 | 0 | 1;
  metrics?: Metrics;
  createdAt: string;
}

export interface Chat {
  _id: string;
  title: string;
  isPinned?: boolean;
  shareId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Insights {
  totals: { documents: number; readyDocuments: number; chunks: number; chats: number; questions: number };
  storage: { usedBytes: number; limitBytes: number; documentLimit: number };
  activity: Array<{ date: string; questions: number }>;
  performance: { avgFirstTokenMs: number | null; avgTotalMs: number | null; cacheHitRate: number | null };
  feedback: { up: number; down: number };
  topDocuments: Array<{ documentId: string; fileName: string; citations: number }>;
}

export type Stage = 'rewriting' | 'searching' | 'generating';

export type AnswerEvent =
  | { type: 'chat'; chat: Chat; questionId: string }
  | { type: 'status'; stage: Stage }
  | { type: 'sources'; sources: Source[] }
  | { type: 'token'; value: string }
  | { type: 'followups'; items: string[] }
  | { type: 'done'; message: Message }
  | { type: 'error'; message: string };
