import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { badRequest } from './errors.ts';

const PRIVATE_V4 = [
  /^0\./, /^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^198\.1[89]\./, /^22[4-9]\./, /^2[3-5]\d\./,
];

export function isPrivateAddress(ip: string): boolean {
  const v4 = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  if (isIP(v4) === 4) return PRIVATE_V4.some((re) => re.test(v4));
  const v6 = ip.toLowerCase();
  return v6 === '::' || v6 === '::1' || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6);
}

async function assertPublicUrl(url: URL) {
  if (!['http:', 'https:'].includes(url.protocol)) throw badRequest('Only http and https links can be imported.');
  if (url.username || url.password) throw badRequest('Links with credentials are not allowed.');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address);
  if (!addresses.length) throw badRequest('That website could not be reached.');
  if (addresses.some(isPrivateAddress)) throw badRequest('That address is not allowed.');
}

/**
 * Fetches a public URL with SSRF protection: every redirect hop is re-validated,
 * private/loopback addresses are refused, and the body is capped in size and time.
 */
export async function safeFetch(input: string, { maxBytes = 5 * 1024 * 1024, timeoutMs = 10_000 } = {}) {
  let url = new URL(input);
  const signal = AbortSignal.timeout(timeoutMs);
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicUrl(url);
    const res = await fetch(url, {
      redirect: 'manual',
      signal,
      headers: { 'User-Agent': 'DocQueryBot/2.0 (+https://docqueryai.vercel.app)', Accept: 'text/html,text/plain,application/pdf;q=0.9,*/*;q=0.5' },
    }).catch(() => {
      throw badRequest('That website could not be reached.');
    });
    const location = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url);
      continue;
    }
    if (!res.ok) throw badRequest(`The website responded with ${res.status}.`);
    if (Number(res.headers.get('content-length') ?? 0) > maxBytes) throw badRequest('That page is too large to import.');

    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of res.body ?? []) {
      size += chunk.length;
      if (size > maxBytes) throw badRequest('That page is too large to import.');
      chunks.push(chunk);
    }
    return { url: url.toString(), contentType: res.headers.get('content-type') ?? '', body: Buffer.concat(chunks) };
  }
  throw badRequest('Too many redirects.');
}
