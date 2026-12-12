import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { createCache } from '../lib/cache.ts';
import { unauthorized } from '../lib/errors.ts';
import { User } from '../models/user.ts';
import type { AuthUser } from '../types/express.d.ts';

const TOKEN_TTL = '30d';
const users = createCache<AuthUser>(5000, 30_000);

export const signToken = (userId: string) => jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: TOKEN_TTL });
export const forgetUser = (userId: string) => users.delete(userId);

export function toAuthUser(u: { _id: unknown; name?: string | null; email: string; avatar?: string | null; isDemo?: boolean | null; createdAt?: Date | null }): AuthUser {
  const _id = u._id as AuthUser['_id'];
  return {
    _id,
    id: String(_id),
    name: u.name ?? 'User',
    email: u.email,
    avatar: u.avatar ?? 'avatar1',
    isDemo: Boolean(u.isDemo),
    createdAt: u.createdAt ?? new Date(0),
  };
}

/** Verifies the bearer token; the user record is cached for 30 s to skip a query per request. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw unauthorized();

  let userId: string;
  try {
    userId = (jwt.verify(token, env.jwtSecret) as { id: string }).id;
  } catch {
    throw unauthorized('Your session has expired. Please sign in again.');
  }

  let user = users.get(userId);
  if (!user) {
    const doc = await User.findById(userId).lean();
    if (!doc) throw unauthorized('This account no longer exists.');
    user = toAuthUser(doc);
    users.set(userId, user);
  }
  req.user = user;
  next();
}

/** For handlers behind requireAuth. */
export const currentUser = (req: Request) => req.user!;
