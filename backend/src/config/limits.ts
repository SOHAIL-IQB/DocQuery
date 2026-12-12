/** Per-account limits. One place so the API, uploads and the UI agree. */
export const LIMITS = {
  maxFileBytes: 10 * 1024 * 1024,
  maxStorageBytes: 50 * 1024 * 1024,
  maxDocuments: 20,
  maxChunksPerDocument: 400,
  maxQuestionChars: 4000,
  maxNoteChars: 200_000,
  demoTtlMs: 24 * 60 * 60 * 1000,
} as const;
