import { isObjectIdOrHexString, Types } from 'mongoose';
import { z } from 'zod';
import { AppError, notFound } from './errors.ts';

/** Parses untrusted input at the API boundary; throws a 400 with field messages on failure. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields = z.flattenError(result.error).fieldErrors as Record<string, string[] | undefined>;
  const first = Object.values(fields).flat()[0] ?? result.error.issues[0]?.message ?? 'Invalid request';
  throw new AppError(400, 'VALIDATION_ERROR', first, fields);
}

/** Malformed ids are reported as "not found" so they never reach a query. */
export function parseId(value: unknown, resource: string): Types.ObjectId {
  if (typeof value !== 'string' || !isObjectIdOrHexString(value)) throw notFound(resource);
  return new Types.ObjectId(value);
}

export const isObjectId = (value: unknown): value is string =>
  typeof value === 'string' && isObjectIdOrHexString(value);

export const objectIdList = z
  .array(z.string())
  .max(50)
  .default([])
  .transform((ids) => [...new Set(ids.filter(isObjectId))]);
