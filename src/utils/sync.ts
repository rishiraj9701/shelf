import type { Bookmark, BookmarkStore, Category } from '../types/bookmark';
import { STORE_VERSION } from '../data/defaultBookmarks';
import { isSafeHttpUrl } from './favicon';

const MAX_SYNC_TOKEN_LENGTH = 512_000;
const MAX_SYNC_CATEGORIES = 500;
const MAX_SYNC_BOOKMARKS = 5_000;
const STREAM_TIMEOUT_MS = 2_500;
const SHORT_LINK_TIMEOUT_MS = 2_500;
const SHORT_FETCH_TIMEOUT_MS = 4_000;
const DEPLOYED_ORIGIN = 'https://shelf-bookmark.vercel.app';

/** Maximum URL length considered reliably scannable on mobile cameras. */
export const MAX_SCANNABLE_QR_CHARS = 800;

/** Only overlay a center logo badge on sparse QR codes (version <= 10 with ECC Q). */
export const MAX_LOGO_QR_VERSION = 10;

const SHORT_ID_REGEX = /^[A-Za-z0-9]{8}$/;

// Legacy v2 tuple format: [version, categoryNames[], [name, urlWithoutHttps, categoryIndex][]]
type CompactStoreV2 = [number, string[], Array<[string, string, number]>];

// Legacy v1 tuple format: [version, [id, name][], [id, name, url, catId][]]
type CompactStoreV1 = [
  number,
  Array<[string, string]>,
  Array<[string, string, string, string]>,
];

const BUILT_IN_CATEGORIES: ReadonlyArray<{ code: string; id: string; name: string }> = [
  { code: '~0', id: 'cat-quick-picks', name: 'Quick Picks' },
  { code: '~1', id: 'cat-ai', name: 'AI' },
  { code: '~2', id: 'cat-productivity', name: 'Productivity' },
  { code: '~3', id: 'cat-development', name: 'Development' },
  { code: '~4', id: 'cat-jobs', name: 'Job Portals' },
  { code: '~5', id: 'cat-design', name: 'Design & Inspiration' },
  { code: '~6', id: 'cat-daily', name: 'Daily & Media' },
];

const CODE_TO_CATEGORY = new Map(BUILT_IN_CATEGORIES.map((c) => [c.code, c]));
const NAME_TO_CATEGORY = new Map(
  BUILT_IN_CATEGORIES.map((c) => [c.name.toLowerCase(), c])
);

function makeId(prefix: string, index: number): string {
  return `${prefix}-${index.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function escapeField(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\t/g, '\\t')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
}

function unescapeField(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\\' && i + 1 < value.length) {
      const next = value[++i];
      if (next === 't') out += '\t';
      else if (next === 'n') out += '\n';
      else if (next === 'r') out += '\r';
      else out += next;
    } else {
      out += ch;
    }
  }
  return out;
}

function inferNameFromShortUrl(shortUrl: string): string {
  const host = shortUrl.split('/')[0] ?? shortUrl;
  const base = host.split('.')[0] ?? host;
  if (!base) return 'Untitled';
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Ultra-compact v3 grouped TSV serializer.
 * - Groups bookmarks under their category header (no repeated category indices).
 * - Replaces built-in category names with 2-char codes (~0..~6).
 * - Strips https://, www., and trailing slashes (prefixes http:// with !).
 * - Omits bookmark names when they can be losslessly inferred from single-level domains.
 */
function serializeV3(categories: Category[], bookmarks: Bookmark[]): string {
  const byCategory = new Map<string, Bookmark[]>();
  for (const cat of categories) {
    byCategory.set(cat.id, []);
  }
  for (const bm of bookmarks) {
    const list = byCategory.get(bm.categoryId);
    if (list) list.push(bm);
  }

  const lines: string[] = [];
  for (const cat of categories) {
    const trimmedName = cat.name.trim();
    const known = NAME_TO_CATEGORY.get(trimmedName.toLowerCase());
    if (known && known.id === cat.id) {
      lines.push(known.code);
    } else {
      const escaped = escapeField(trimmedName);
      lines.push(escaped.startsWith('~') ? `\\${escaped}` : escaped);
    }

    const items = byCategory.get(cat.id) ?? [];
    for (const bm of items) {
      let shortUrl = bm.url.trim();
      let isHttp = false;
      if (shortUrl.startsWith('https://')) {
        shortUrl = shortUrl.slice(8);
      } else if (shortUrl.startsWith('http://')) {
        shortUrl = shortUrl.slice(7);
        isHttp = true;
      }
      if (shortUrl.startsWith('www.')) {
        shortUrl = shortUrl.slice(4);
      }
      shortUrl = shortUrl.replace(/\/+$/, '');

      const encodedUrl = isHttp ? `!${shortUrl}` : shortUrl;
      const canOmitName =
        !isHttp &&
        !shortUrl.includes('/') &&
        !shortUrl.includes('?') &&
        !shortUrl.includes('#') &&
        shortUrl.split('.').length === 2 &&
        bm.name.trim().toLowerCase() === shortUrl.split('.')[0].toLowerCase() &&
        bm.name.trim() === inferNameFromShortUrl(shortUrl);

      if (canOmitName) {
        lines.push(`\t${escapeField(encodedUrl)}`);
      } else {
        lines.push(`\t${escapeField(bm.name.trim())}\t${escapeField(encodedUrl)}`);
      }
    }
  }

  return lines.join('\n');
}

function deserializeV3(text: string): BookmarkStore | null {
  if (!text) return null;
  const lines = text.split('\n');
  const categories: Category[] = [];
  const bookmarks: Bookmark[] = [];
  let currentCat: Category | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    if (line.startsWith('\t')) {
      if (!currentCat) return null;
      if (bookmarks.length >= MAX_SYNC_BOOKMARKS) return null;

      const parts = line.slice(1).split('\t');
      let name: string;
      let rawShortUrl: string;
      if (parts.length === 1) {
        rawShortUrl = unescapeField(parts[0]);
        name = inferNameFromShortUrl(rawShortUrl);
      } else if (parts.length === 2) {
        name = unescapeField(parts[0]);
        rawShortUrl = unescapeField(parts[1]);
      } else {
        return null;
      }

      if (!name || !rawShortUrl) return null;
      const url = rawShortUrl.startsWith('!')
        ? `http://${rawShortUrl.slice(1)}`
        : /^https?:\/\//i.test(rawShortUrl)
          ? rawShortUrl
          : `https://${rawShortUrl}`;
      if (!isSafeHttpUrl(url)) return null;

      bookmarks.push({
        id: makeId('bm', bookmarks.length),
        name,
        url,
        categoryId: currentCat.id,
      });
    } else {
      if (categories.length >= MAX_SYNC_CATEGORIES) return null;
      const known = CODE_TO_CATEGORY.get(line);
      if (known) {
        currentCat = { id: known.id, name: known.name };
      } else {
        const name = unescapeField(line).trim();
        if (!name) return null;
        const matched = NAME_TO_CATEGORY.get(name.toLowerCase());
        currentCat = matched
          ? { id: matched.id, name }
          : { id: makeId('cat', categories.length), name };
      }
      categories.push(currentCat);
    }
  }

  if (categories.length === 0) return null;
  return {
    version: STORE_VERSION,
    categories,
    bookmarks,
  };
}

function deserializeV2(json: string): BookmarkStore | null {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed) || parsed.length !== 3) return null;

  const [version, rawCats, rawBms] = parsed as CompactStoreV2;
  if (
    !Array.isArray(rawCats) ||
    !Array.isArray(rawBms) ||
    rawCats.length > MAX_SYNC_CATEGORIES ||
    rawBms.length > MAX_SYNC_BOOKMARKS
  ) {
    return null;
  }

  const categories: Category[] = [];
  for (let i = 0; i < rawCats.length; i++) {
    const rawName = rawCats[i];
    if (typeof rawName !== 'string' || !rawName.trim()) return null;
    const name = rawName.trim();
    const matched = NAME_TO_CATEGORY.get(name.toLowerCase());
    categories.push({ id: matched ? matched.id : makeId('cat', i), name });
  }

  const bookmarks: Bookmark[] = [];
  for (let i = 0; i < rawBms.length; i++) {
    const item = rawBms[i];
    if (!Array.isArray(item) || item.length !== 3) return null;
    const [name, shortUrl, catIdx] = item;
    if (
      typeof name !== 'string' ||
      typeof shortUrl !== 'string' ||
      typeof catIdx !== 'number' ||
      !Number.isInteger(catIdx) ||
      catIdx < 0 ||
      catIdx >= categories.length
    ) {
      return null;
    }
    const url = /^https?:\/\//i.test(shortUrl) ? shortUrl : `https://${shortUrl}`;
    if (!isSafeHttpUrl(url)) return null;
    bookmarks.push({
      id: makeId('bm', i),
      name,
      url,
      categoryId: categories[catIdx].id,
    });
  }

  return {
    version: typeof version === 'number' ? version : STORE_VERSION,
    categories,
    bookmarks,
  };
}

function deserializeV1(json: string): BookmarkStore | null {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed) || parsed.length !== 3) return null;
  const [version, rawCats, rawBms] = parsed as CompactStoreV1;
  if (
    !Array.isArray(rawCats) ||
    !Array.isArray(rawBms) ||
    rawCats.length > MAX_SYNC_CATEGORIES ||
    rawBms.length > MAX_SYNC_BOOKMARKS
  ) {
    return null;
  }

  const catIds = new Set<string>();
  const categories: Category[] = [];
  for (const item of rawCats) {
    if (!Array.isArray(item) || item.length !== 2) return null;
    const [id, name] = item;
    if (typeof id !== 'string' || !id.trim() || typeof name !== 'string' || catIds.has(id)) {
      return null;
    }
    catIds.add(id);
    categories.push({ id, name });
  }

  const bmIds = new Set<string>();
  const bookmarks: Bookmark[] = [];
  for (const item of rawBms) {
    if (!Array.isArray(item) || item.length !== 4) return null;
    const [id, name, url, categoryId] = item;
    if (
      typeof id !== 'string' ||
      !id.trim() ||
      typeof name !== 'string' ||
      typeof url !== 'string' ||
      typeof categoryId !== 'string' ||
      !catIds.has(categoryId) ||
      bmIds.has(id) ||
      !isSafeHttpUrl(url)
    ) {
      return null;
    }
    bmIds.add(id);
    bookmarks.push({ id, name, url, categoryId });
  }

  return {
    version: typeof version === 'number' ? version : STORE_VERSION,
    categories,
    bookmarks,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function fetchWithTimeout(input: string, init: RequestInit, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Runs native deflate-raw compression/decompression while consuming the readable
 * stream concurrently with writing to avoid backpressure deadlocks.
 */
async function transformBytes(
  input: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream
): Promise<Uint8Array | null> {
  try {
    const writer = stream.writable.getWriter();
    const readPromise = new Response(stream.readable).arrayBuffer();
    const writePromise = (async () => {
      await writer.write(input);
      await writer.close();
    })();
    const [buf] = await withTimeout(Promise.all([readPromise, writePromise]), STREAM_TIMEOUT_MS);
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export function isShortSnapshotId(value: string): boolean {
  return SHORT_ID_REGEX.test(value.trim());
}

export interface SyncUrlResult {
  /** Full shareable URL (short `/?s=<id>` when serverless store is active, else compact `/#s=<token>`). */
  url: string;
  /** Accurate display label for the read-only input bar. */
  displayUrl: string;
  /** True when backed by the short-link endpoint (tiny QR). */
  isShortLink: boolean;
  /** True when URL is short enough for reliable mobile camera scanning. */
  isQrScannable: boolean;
}

/**
 * Encodes the current Shelf store into the most compact shareable URL possible:
 * 1. Tries `POST /api/snapshot` (when deployed with Vercel KV / Upstash Redis) for a tiny `/?s=<id>` URL.
 * 2. Falls back cleanly to an offline, ultra-compact hash fragment `/#s=v3.<deflate-base64url>`.
 */
export async function buildSyncUrl(
  categories: Category[],
  bookmarks: Bookmark[]
): Promise<SyncUrlResult> {
  const serialized = serializeV3(categories, bookmarks);
  const rawBytes = new TextEncoder().encode(serialized);
  const deflated =
    typeof CompressionStream !== 'undefined'
      ? await transformBytes(rawBytes, new CompressionStream('deflate-raw'))
      : null;

  const token = deflated
    ? `v3.${toBase64Url(deflated)}`
    : `u3.${toBase64Url(rawBytes)}`;

  const isLocal =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  const origin = isLocal ? DEPLOYED_ORIGIN : window.location.origin;
  const pathname = isLocal || window.location.pathname === '/' ? '/' : window.location.pathname;
  const displayHost = origin.replace(/^https?:\/\//, '');

  // Attempt optional same-origin serverless shortener (skipped on localhost where /api doesn't run)
  if (!isLocal) {
    try {
      const res = await fetchWithTimeout(
        '/api/snapshot',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        },
        SHORT_LINK_TIMEOUT_MS
      );
      if (res.ok) {
        const data = (await res.json()) as { id?: unknown };
        if (typeof data.id === 'string' && isShortSnapshotId(data.id)) {
          const shortUrl = `${origin}${pathname}?s=${data.id}`;
          return {
            url: shortUrl,
            displayUrl: `${displayHost}${pathname}?s=${data.id}`,
            isShortLink: true,
            isQrScannable: true,
          };
        }
      }
    } catch {
      // Unconfigured / offline / timeout: fall through to direct hash payload
    }
  }

  const hashUrl = `${origin}${pathname}#s=${token}`;
  const preview =
    token.length > 20 ? `${token.slice(0, 12)}…${token.slice(-6)}` : token;

  return {
    url: hashUrl,
    displayUrl: `${displayHost}${pathname}#s=${preview}`,
    isShortLink: false,
    isQrScannable: hashUrl.length <= MAX_SCANNABLE_QR_CHARS,
  };
}

/**
 * Fetches a snapshot token from the optional `/api/snapshot` endpoint by short ID.
 */
export async function resolveShortSnapshot(id: string): Promise<BookmarkStore | null> {
  if (!isShortSnapshotId(id)) return null;
  try {
    const res = await fetchWithTimeout(
      `/api/snapshot?id=${encodeURIComponent(id.trim())}`,
      { method: 'GET' },
      SHORT_FETCH_TIMEOUT_MS
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { token?: unknown };
    if (typeof data.token !== 'string') return null;
    return await decodeSyncToken(data.token);
  } catch {
    return null;
  }
}

/**
 * Decodes and validates a snapshot token into a BookmarkStore.
 * Supports:
 * - v3 compact grouped TSV (`v3.` deflate-raw, `u3.` raw)
 * - Legacy v2 JSON tuple (`z2.` deflate-raw, `u2.` raw)
 * - Legacy v1 JSON tuple (`z1.` deflate-raw, `u1.` raw)
 * Enforces safe http/https URLs and strict payload/category/bookmark bounds.
 */
export async function decodeSyncToken(token: string): Promise<BookmarkStore | null> {
  try {
    const trimmed = token.trim();
    if (!trimmed || trimmed.length > MAX_SYNC_TOKEN_LENGTH) return null;

    if (trimmed.startsWith('v3.')) {
      if (typeof DecompressionStream === 'undefined') return null;
      const bytes = await transformBytes(
        fromBase64Url(trimmed.slice(3)),
        new DecompressionStream('deflate-raw')
      );
      return bytes ? deserializeV3(new TextDecoder().decode(bytes)) : null;
    }
    if (trimmed.startsWith('u3.')) {
      return deserializeV3(new TextDecoder().decode(fromBase64Url(trimmed.slice(3))));
    }
    if (trimmed.startsWith('z2.')) {
      if (typeof DecompressionStream === 'undefined') return null;
      const bytes = await transformBytes(
        fromBase64Url(trimmed.slice(3)),
        new DecompressionStream('deflate-raw')
      );
      return bytes ? deserializeV2(new TextDecoder().decode(bytes)) : null;
    }
    if (trimmed.startsWith('u2.')) {
      return deserializeV2(new TextDecoder().decode(fromBase64Url(trimmed.slice(3))));
    }
    if (trimmed.startsWith('z1.')) {
      if (typeof DecompressionStream === 'undefined') return null;
      const bytes = await transformBytes(
        fromBase64Url(trimmed.slice(3)),
        new DecompressionStream('deflate-raw')
      );
      return bytes ? deserializeV1(new TextDecoder().decode(bytes)) : null;
    }
    if (trimmed.startsWith('u1.')) {
      return deserializeV1(new TextDecoder().decode(fromBase64Url(trimmed.slice(3))));
    }
    return null;
  } catch {
    return null;
  }
}
