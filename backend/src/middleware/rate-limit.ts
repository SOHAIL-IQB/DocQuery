import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../config/env.ts';

const limiter = (windowMs: number, limit: number, message: string, skipSuccessfulRequests = false) =>
  rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.isTest && process.env.RATE_LIMIT !== 'on',
    keyGenerator: (req: Request) => (req.user ? `u:${req.user.id}` : ipKeyGenerator(req.ip ?? '')),
    handler: (_req, res) => res.status(429).json({ error: { code: 'RATE_LIMITED', message } }),
  });

const MINUTE = 60_000;
export const loginLimiter = limiter(15 * MINUTE, 20, 'Too many failed attempts. Try again in a few minutes.', true);
export const registerLimiter = limiter(60 * MINUTE, 20, 'Too many accounts created from this network. Try again later.');
export const demoLimiter = limiter(60 * MINUTE, 10, 'Too many demo workspaces from this network. Try again later.');
export const askLimiter = limiter(MINUTE, 20, 'You are sending messages too quickly. Please slow down.');
export const importLimiter = limiter(60 * MINUTE, 60, 'Upload limit reached. Try again later.');
export const searchLimiter = limiter(MINUTE, 60, 'Too many searches. Please slow down.');
