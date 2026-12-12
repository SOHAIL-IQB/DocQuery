import pino from 'pino';
import { env } from '../config/env.ts';

export const logger = pino({
  level: env.logLevel,
  ...(!env.isProd && !env.isTest
    ? { transport: { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' } } }
    : {}),
});
