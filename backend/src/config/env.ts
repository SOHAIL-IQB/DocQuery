import { existsSync } from 'node:fs';
import { z } from 'zod';

if (existsSync('.env')) process.loadEnvFile('.env');

const optional = z.preprocess((v) => (v === '' ? undefined : v), z.string().optional());

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5001),
  MONGO_URI: optional,
  JWT_SECRET: optional,
  GROQ_API_KEY: optional,
  GROQ_MODEL: optional,
  GROQ_FAST_MODEL: optional,
  CLIENT_URLS: optional,
  LOG_LEVEL: optional,
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:', z.treeifyError(parsed.error));
  process.exit(1);
}
const raw = parsed.data;

const isProd = raw.NODE_ENV === 'production';
const isTest = raw.NODE_ENV === 'test';

if (isProd && !raw.JWT_SECRET) throw new Error('JWT_SECRET is required in production.');
if (isProd && !raw.MONGO_URI) throw new Error('MONGO_URI is required in production.');

export const env = {
  ...raw,
  isProd,
  isTest,
  jwtSecret: raw.JWT_SECRET ?? 'docquery-local-dev-secret',
  logLevel: raw.LOG_LEVEL ?? (isTest ? 'silent' : isProd ? 'info' : 'debug'),
  clientOrigins: new Set([
    'http://localhost:5173',
    'http://localhost:4173',
    'https://doc-querry.vercel.app',
    'https://docqueryai.vercel.app',
    ...(raw.CLIENT_URLS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  ]),
};
