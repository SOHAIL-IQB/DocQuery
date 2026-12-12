import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { env } from '../config/env.ts';
import { AppError } from '../lib/errors.ts';
import { logger } from '../lib/logger.ts';

export const routeNotFound = (req: Request, res: Response) =>
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `Route not found: ${req.method} ${req.originalUrl}` } });

function normalize(err: unknown): AppError {
  if (err instanceof AppError) return err;
  const e = err as { name?: string; code?: number | string; type?: string; message?: string; errors?: Record<string, { message: string }>; keyPattern?: Record<string, unknown> };
  if (err instanceof multer.MulterError) {
    return err.code === 'LIMIT_FILE_SIZE'
      ? new AppError(413, 'FILE_TOO_LARGE', 'File is too large. The maximum size is 10 MB.')
      : new AppError(400, 'BAD_UPLOAD', err.message);
  }
  if (e.name === 'ValidationError') return new AppError(400, 'VALIDATION_ERROR', Object.values(e.errors ?? {}).map((v) => v.message).join(' '));
  if (e.code === 11000) return new AppError(409, 'CONFLICT', e.keyPattern?.email ? 'An account with this email already exists.' : 'This record already exists.');
  if (e.name === 'CastError') return new AppError(404, 'NOT_FOUND', 'Resource not found');
  if (e.type === 'entity.parse.failed') return new AppError(400, 'BAD_JSON', 'Malformed JSON body');
  if (e.type === 'entity.too.large') return new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  return new AppError(500, 'INTERNAL', env.isProd ? 'Something went wrong. Please try again.' : (e.message ?? 'Server error'));
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const error = normalize(err);
  if (error.status >= 500) logger.error({ err, requestId: req.requestId }, 'Unhandled error');
  if (res.headersSent) return res.end();
  res.status(error.status).json({ error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) } });
}
