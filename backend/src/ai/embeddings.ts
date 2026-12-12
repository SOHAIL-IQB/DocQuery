import { createCache } from '../lib/cache.ts';
import { logger } from '../lib/logger.ts';

const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';
export const EMBEDDING_DIMS = 384;

type Extractor = (input: string | string[], opts: object) => Promise<{ data: Float32Array; dims: number[] }>;
let extractor: Promise<Extractor> | null = null;
let ready = false;

/** Loads the local MiniLM model once; concurrent callers share the same load. */
export function loadEmbedder(): Promise<Extractor> {
  extractor ??= (async () => {
    const { pipeline } = await import('@huggingface/transformers');
    // q8 is the quantized model v1 used, so vectors already stored stay comparable.
    const pipe = (await pipeline('feature-extraction', MODEL_ID, { dtype: 'q8' })) as unknown as Extractor;
    ready = true;
    logger.info(`Embedding model ${MODEL_ID} loaded`);
    return pipe;
  })().catch((err) => {
    extractor = null;
    throw err;
  });
  return extractor;
}

export const embedderReady = () => ready;

/** Embeds many passages in one forward pass. Vectors are L2-normalized. */
export async function embedBatch(texts: string[]): Promise<Float32Array[]> {
  if (!texts.length) return [];
  const embed = await loadEmbedder();
  const { data, dims } = await embed(texts, { pooling: 'mean', normalize: true });
  const width = dims[1] ?? EMBEDDING_DIMS;
  return texts.map((_, i) => data.slice(i * width, (i + 1) * width));
}

const queryCache = createCache<Float32Array>(2000, 60 * 60 * 1000);

/** Embeds a search query, memoized: repeated questions skip the model entirely. */
export async function embedQuery(text: string): Promise<Float32Array> {
  const key = text.trim().toLowerCase();
  const hit = queryCache.get(key);
  if (hit) return hit;
  const [vector] = await embedBatch([key]);
  queryCache.set(key, vector!);
  return vector!;
}

export function dot(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i]! * b[i]!;
  return sum;
}
