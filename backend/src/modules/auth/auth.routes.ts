import { Router } from 'express';
import { z } from 'zod';
import { AppError, conflict } from '../../lib/errors.ts';
import { parse } from '../../lib/validate.ts';
import { signToken, toAuthUser } from '../../middleware/auth.ts';
import { demoLimiter, loginLimiter, registerLimiter } from '../../middleware/rate-limit.ts';
import { checkPassword, User } from '../../models/user.ts';
import { createDemoWorkspace } from '../demo/demo.service.ts';

const email = z.string().trim().pipe(z.email({ error: 'Please enter a valid email address.' }));
const password = z.string().min(6, 'Password must be at least 6 characters.').max(128, 'Password is too long.');
const registerSchema = z.object({ email, password, name: z.string().trim().max(50).optional() });
const loginSchema = z.object({ email: z.string().trim().min(1, 'Email is required.'), password: z.string().min(1, 'Password is required.') });

const session = (user: Parameters<typeof toAuthUser>[0]) => {
  const u = toAuthUser(user);
  return { user: u, token: signToken(u.id) };
};

export const authRoutes = Router();

authRoutes.post('/register', registerLimiter, async (req, res) => {
  const input = parse(registerSchema, req.body);
  const normalized = input.email.toLowerCase();
  if (await User.exists({ email: { $in: [normalized, input.email] } })) throw conflict('An account with this email already exists.');
  const user = await User.create({ email: normalized, password: input.password, ...(input.name ? { name: input.name } : {}) });
  res.status(201).json({ data: session(user) });
});

authRoutes.post('/login', loginLimiter, async (req, res) => {
  const input = parse(loginSchema, req.body);
  const user = await User.findOne({ email: { $in: [input.email.toLowerCase(), input.email] } }).select('+password');
  if (!user || !(await checkPassword(input.password, user.password))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }
  res.json({ data: session(user) });
});

authRoutes.post('/demo', demoLimiter, async (_req, res) => {
  const user = await createDemoWorkspace();
  res.status(201).json({ data: session(user) });
});

authRoutes.post('/logout', (_req, res) => res.json({ data: { ok: true } }));
