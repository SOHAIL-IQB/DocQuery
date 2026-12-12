import OpenAI from 'openai';
import { env } from '../config/env.ts';
import { logger } from '../lib/logger.ts';

type Message = { role: 'system' | 'user' | 'assistant'; content: string };
interface CompletionOptions {
  messages: Message[];
  fast?: boolean;
  json?: boolean;
  maxTokens?: number;
  temperature?: number;
  signal?: AbortSignal;
}

const client = env.GROQ_API_KEY
  ? new OpenAI({ baseURL: 'https://api.groq.com/openai/v1', apiKey: env.GROQ_API_KEY, maxRetries: 2, timeout: 60_000 })
  : null;

export const llmEnabled = Boolean(client);

/** Models are tried in order; a retired model is skipped once and remembered. */
const chain = (preferred: string | undefined, defaults: string[]) => [...new Set([preferred, ...defaults].filter(Boolean))] as string[];
const chains = {
  main: chain(env.GROQ_MODEL, ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b']),
  fast: chain(env.GROQ_FAST_MODEL, ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b']),
};
const active = { main: 0, fast: 0 };

const isRetired = (err: unknown) => {
  const e = err as { status?: number; code?: string; message?: string };
  return e?.status === 404 || e?.code === 'model_not_found' || e?.code === 'model_decommissioned' ||
    /model .*(does not exist|decommissioned|not found)/i.test(e?.message ?? '');
};

export const currentModel = () => (client ? chains.main[active.main]! : null);

async function withFallback<T>(tier: 'main' | 'fast', call: (model: string) => Promise<T>): Promise<T> {
  if (!client) throw new Error('GROQ_API_KEY is not configured');
  const models = chains[tier];
  for (let i = active[tier]; i < models.length; i++) {
    try {
      const result = await call(models[i]!);
      if (i !== active[tier]) {
        logger.warn({ from: models[active[tier]], to: models[i] }, 'Groq model unavailable, switched');
        active[tier] = i;
      }
      return result;
    } catch (err) {
      if (!isRetired(err) || i === models.length - 1) throw err;
    }
  }
  throw new Error('No Groq model available');
}

const params = (model: string, o: CompletionOptions) => ({
  model,
  messages: o.messages,
  temperature: o.temperature ?? 0.2,
  ...(o.maxTokens ? { max_completion_tokens: o.maxTokens } : {}),
  ...(o.json ? { response_format: { type: 'json_object' as const } } : {}),
  ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' as const } : {}),
});

/**
 * The models like typographic spacing: narrow no-break spaces before figures ("60\u202Fdays") and
 * non-breaking hyphens. Many fonts draw U+202F almost zero-width, and both break plain-text matching
 * (evidence, export, search), so model text is mapped to plain spaces and hyphens on the way in.
 */
export const normalizeModelText = (text: string) => text.replace(/[\u00A0\u2007\u202F]/g, ' ').replace(/[\u2010\u2011]/g, '-');

export async function complete(o: CompletionOptions): Promise<string> {
  const res = await withFallback(o.fast ? 'fast' : 'main', (model) =>
    client!.chat.completions.create(params(model, o), { signal: o.signal }),
  );
  return normalizeModelText(res.choices[0]?.message?.content ?? '');
}

export async function* streamCompletion(o: CompletionOptions): AsyncGenerator<string> {
  const stream = await withFallback('main', (model) =>
    client!.chat.completions.create({ ...params(model, o), stream: true }, { signal: o.signal }),
  );
  for await (const part of stream) {
    const delta = part.choices[0]?.delta?.content;
    if (delta) yield normalizeModelText(delta);
  }
}

/** Parses a JSON completion defensively: model output is untrusted. */
export async function completeJson<T>(o: CompletionOptions, fallback: T): Promise<T> {
  try {
    return JSON.parse(await complete({ ...o, json: true })) as T;
  } catch (err) {
    logger.debug({ err: (err as Error).message }, 'JSON completion skipped');
    return fallback;
  }
}
