import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { logger } from '../lib/logger.ts';

/** Tags every request with an id (echoed in X-Request-Id) and logs method, path, status and duration. */
export function requestLog(req: Request, res: Response, next: NextFunction) {
  const started = performance.now();
  req.requestId = String(req.headers['x-request-id'] ?? randomUUID());
  res.setHeader('X-Request-Id', req.requestId);
  res.on('finish', () => {
    if (req.path === '/api/health') return;
    logger.info({ id: req.requestId, method: req.method, path: req.originalUrl, status: res.statusCode, ms: Math.round(performance.now() - started) }, 'request');
  });
  next();
}
