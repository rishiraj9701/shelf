import type { Bookmark, BookmarkStore, Category } from '../types/bookmark';
import { STORE_VERSION } from '../data/defaultBookmarks';
import { isSafeHttpUrl } from './favicon';

const MAX_SYNC_TOKEN_LENGTH = 512_000;
const MAX_SYNC_CATEGORIES = 500;
const MAX_SYNC_BOOKMARKS = 5_000;
const STREAM_TIMEOUT_MS = 2_500;
const DEPLOYED_ORIGIN = 'https://shelf-bookmark.vercel.app';

// Ultra-compact v2 tuple format: [version, categoryNames[], [name, urlWithoutHttps, categoryIndex][]]
type CompactStoreV2 = [
  number,
  string[],
  Array<[string, string, number]>,
];

const BUILT_IN_CATEGORY_IDS: Record<string, string> = {
  'quick picks': 'cat-quick-picks',
  ai: 'cat-ai',
  'job portals': 'cat-jobs',
  productivity: 'cat-productivity',
  development: 'cat-development',
  'design & inspiration': 'cat-design',
  'daily & media': 'cat-daily',
};

function makeId(prefix: string, index: number): string {
  return `${prefix}-${index.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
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

function serializeTiny(categories: Category[], bookmarks: Bookmark[]): string {
  const catIndexMap = new Map<string, number>();
  const catNames: string[] = [];
  for (let i = 0; i < categories.length; i++) {
    catIndexMap.set(categories[i].id, i);
    catNames.push(categories[i].name);
  }

  const compactBms: Array<[string, string, number]> = [];
  for (const bm of bookmarks) {
    const catIdx = catIndexMap.get(bm.categoryId);
    if (catIdx === undefined) continue;
    const shortUrl = bm.url.startsWith('https://') ? bm.url.slice(8) : bm.url;
    compactBms.push([bm.name, shortUrl, catIdx]);
  }

  const payload: CompactStoreV2 = [STORE_VERSION, catNames, compactBms];
  return JSON.stringify(payload);
}

function deserializeTiny(json: string): BookmarkStore | null {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed) || parsed.length !== 3) return null;

  const [version, rawCats, rawBms] = parsed;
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
    const id = BUILT_IN_CATEGORY_IDS[name.toLowerCase()] ?? makeId('cat', i);
    categories.push({ id, name });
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

/**
 * Compresses the current Shelf store into a compact point-in-time `?sync=` URL
 * that transfers all categories and bookmarks client-side with zero backend.
 */
export async function buildSyncUrl(
  categories: Category[],
  bookmarks: Bookmark[]
): Promise<{ url: string; shortLabel: string }> {
  const json = serializeTiny(categories, bookmarks);
  const rawBytes = new TextEncoder().encode(json);
  const deflated =
    typeof CompressionStream !== 'undefined'
      ? await transformBytes(rawBytes, new CompressionStream('deflate-raw'))
      : null;

  const token = deflated
    ? `z2.${toBase64Url(deflated)}`
    : `u2.${toBase64Url(rawBytes)}`;

  const isLocal =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  const origin = isLocal ? DEPLOYED_ORIGIN : window.location.origin;
  const pathname = isLocal || window.location.pathname === '/' ? '/' : window.location.pathname;
  const displayHost = origin.replace(/^https?:\/\//, '');

  const shortTag = token.slice(-6).replace(/[^a-zA-Z0-9]/g, 'X').toUpperCase();
  return {
    url: `${origin}${pathname}?sync=${token}`,
    shortLabel: `${displayHost}/?sync=sh-${shortTag}`,
  };
}

/**
 * Decodes and validates a `?sync=` / `#sync=` snapshot token into a BookmarkStore.
 * Enforces safe http/https URLs and strict payload/category/bookmark bounds.
 */
export async function decodeSyncToken(token: string): Promise<BookmarkStore | null> {
  try {
    const trimmed = token.trim();
    if (!trimmed || trimmed.length > MAX_SYNC_TOKEN_LENGTH) return null;

    let jsonBytes: Uint8Array | null = null;
    if (trimmed.startsWith('z2.')) {
      if (typeof DecompressionStream === 'undefined') return null;
      jsonBytes = await transformBytes(
        fromBase64Url(trimmed.slice(3)),
        new DecompressionStream('deflate-raw')
      );
    } else if (trimmed.startsWith('u2.')) {
      jsonBytes = fromBase64Url(trimmed.slice(3));
    } else {
      return null;
    }

    if (!jsonBytes) return null;
    return deserializeTiny(new TextDecoder().decode(jsonBytes));
  } catch {
    return null;
  }
}
