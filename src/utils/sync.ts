import type { Bookmark, BookmarkStore, Category } from '../types/bookmark';
import { STORE_VERSION } from '../data/defaultBookmarks';
import { isSafeHttpUrl } from './favicon';

const MAX_SYNC_TOKEN_LENGTH = 512_000;
const MAX_SYNC_CATEGORIES = 500;
const MAX_SYNC_BOOKMARKS = 5_000;

// Ultra-compact v2 tuple format: [version, categoryNames[], [name, urlWithoutHttps, categoryIndex][]]
type CompactStoreV2 = [
  number,
  string[],
  Array<[string, string, number]>,
];

// Legacy v1 format fallback
type CompactStoreV1 = [
  number,
  Array<[string, string]>,
  Array<[string, string, string, string]>,
];

function makeId(prefix: string, index: number): string {
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${index.toString(36)}-${rand}`;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function serializeTiny(categories: Category[], bookmarks: Bookmark[]): string {
  const catIndexMap = new Map<string, number>();
  const catNames: string[] = [];
  categories.forEach((c, i) => {
    catIndexMap.set(c.id, i);
    catNames.push(c.name);
  });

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
    const name = rawCats[i];
    if (typeof name !== 'string' || !name.trim()) return null;
    const lower = name.trim().toLowerCase();
    const id =
      lower === 'quick picks'
        ? 'cat-quick-picks'
        : lower === 'ai'
          ? 'cat-ai'
          : lower === 'job portals'
            ? 'cat-jobs'
            : lower === 'productivity'
              ? 'cat-productivity'
              : lower === 'development'
                ? 'cat-development'
                : lower === 'design & inspiration'
                  ? 'cat-design'
                  : lower === 'daily & media'
                    ? 'cat-daily'
                    : makeId('cat', i);
    categories.push({ id, name: name.trim() });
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

function deserializeLegacyV1(json: string): BookmarkStore | null {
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

const DEPLOYED_ORIGIN = 'https://shelf-bookmark.vercel.app';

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

async function deflateBytes(input: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    // Consume readable side concurrently with writing to avoid backpressure deadlock
    const readPromise = new Response(cs.readable).arrayBuffer();
    const writePromise = (async () => {
      await writer.write(new Uint8Array(input));
      await writer.close();
    })();
    const [buf] = await withTimeout(Promise.all([readPromise, writePromise]), 2500);
    return new Uint8Array(buf);
  } catch (err) {
    console.warn('Deflate compression failed, falling back to uncompressed token:', err);
    return null;
  }
}

async function inflateBytes(input: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const readPromise = new Response(ds.readable).arrayBuffer();
    const writePromise = (async () => {
      await writer.write(new Uint8Array(input));
      await writer.close();
    })();
    const [buf] = await withTimeout(Promise.all([readPromise, writePromise]), 2500);
    return new Uint8Array(buf);
  } catch (err) {
    console.warn('Inflate decompression failed:', err);
    return null;
  }
}

/**
 * Compresses the current Shelf store into a compact shareable `?sync=` URL
 * that transfers all categories and bookmarks cleanly with zero backend.
 */
export async function buildSyncUrl(
  categories: Category[],
  bookmarks: Bookmark[]
): Promise<{
  url: string;
  shortLabel: string;
  byteLength: number;
  usedFallbackOrigin: boolean;
}> {
  const json = serializeTiny(categories, bookmarks);
  const rawBytes = new TextEncoder().encode(json);
  const deflated = await deflateBytes(rawBytes);

  const token = deflated
    ? `z2.${toBase64Url(deflated)}`
    : `u2.${toBase64Url(rawBytes)}`;

  const isLocal =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  const origin = isLocal ? DEPLOYED_ORIGIN : window.location.origin;
  const pathname = isLocal || window.location.pathname === '/' ? '/' : window.location.pathname;
  const displayHost = origin.replace(/^https?:\/\//, '');

  const url = `${origin}${pathname}?sync=${token}`;
  const shortTag = token.slice(-6).replace(/[^a-zA-Z0-9]/g, 'X').toUpperCase();
  const shortLabel = `${displayHost}/?sync=sh-${shortTag}`;

  return {
    url,
    shortLabel,
    byteLength: url.length,
    usedFallbackOrigin: isLocal,
  };
}

/**
 * Decodes and validates a `?sync=` payload into a BookmarkStore.
 * Supports v2 (compact) and v1 (legacy) tokens.
 */
export async function decodeSyncToken(token: string): Promise<BookmarkStore | null> {
  try {
    const trimmed = token.trim();
    if (!trimmed || trimmed.length > MAX_SYNC_TOKEN_LENGTH) return null;
    if (trimmed.startsWith('z2.')) {
      const jsonBytes = await inflateBytes(fromBase64Url(trimmed.slice(3)));
      return jsonBytes ? deserializeTiny(new TextDecoder().decode(jsonBytes)) : null;
    }
    if (trimmed.startsWith('u2.')) {
      return deserializeTiny(new TextDecoder().decode(fromBase64Url(trimmed.slice(3))));
    }
    if (trimmed.startsWith('z1.')) {
      const jsonBytes = await inflateBytes(fromBase64Url(trimmed.slice(3)));
      return jsonBytes ? deserializeLegacyV1(new TextDecoder().decode(jsonBytes)) : null;
    }
    if (trimmed.startsWith('u1.')) {
      return deserializeLegacyV1(new TextDecoder().decode(fromBase64Url(trimmed.slice(3))));
    }
    return null;
  } catch {
    return null;
  }
}
