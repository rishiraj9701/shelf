/**
 * Optional zero-dependency Vercel Serverless Function for short QR snapshot URLs.
 * Automatically activates when Vercel KV / Upstash Redis REST env vars are set:
 *   - KV_REST_API_URL + KV_REST_API_TOKEN (Vercel KV), OR
 *   - UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (Upstash Redis free tier)
 *
 * When unconfigured, returns 501 so the client seamlessly falls back to compact `#s=` URLs.
 */

const SNAPSHOT_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const MAX_TOKEN_LENGTH = 200_000;
const SHORT_ID_REGEX = /^[A-Za-z0-9]{8}$/;
const TOKEN_REGEX = /^(?:v3|u3|z2|u2|z1|u1)\.[A-Za-z0-9_-]+$/;
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

interface RedisConfig {
  url: string;
  token: string;
}

function getEnv(name: string): string | undefined {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  const val = g.process?.env?.[name];
  return typeof val === 'string' && val.trim() ? val.trim() : undefined;
}

function getRedisConfig(): RedisConfig | null {
  const kvUrl = getEnv('KV_REST_API_URL') ?? getEnv('UPSTASH_REDIS_REST_URL');
  const kvToken = getEnv('KV_REST_API_TOKEN') ?? getEnv('UPSTASH_REDIS_REST_TOKEN');
  if (!kvUrl || !kvToken) return null;
  return {
    url: kvUrl.replace(/\/+$/, ''),
    token: kvToken,
  };
}

function jsonResponse(body: Record<string, unknown>, status: number, cache = 'no-store'): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cache,
    },
  });
}

function generateShortId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let id = '';
  for (let i = 0; i < 8; i++) {
    id += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return id;
}

async function redisCommand(
  cfg: RedisConfig,
  command: Array<string | number>
): Promise<{ result?: unknown; error?: string }> {
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) {
    throw new Error(`Redis REST HTTP ${res.status}`);
  }
  return (await res.json()) as { result?: unknown; error?: string };
}

export async function POST(request: Request): Promise<Response> {
  const cfg = getRedisConfig();
  if (!cfg) {
    return jsonResponse({ error: 'Snapshot store not configured' }, 501);
  }

  let body: { token?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > MAX_TOKEN_LENGTH + 256) {
      return jsonResponse({ error: 'Snapshot too large' }, 413);
    }
    body = JSON.parse(raw) as { token?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const token = typeof body.token === 'string' ? body.token.trim() : '';
  if (!token || token.length > MAX_TOKEN_LENGTH || !TOKEN_REGEX.test(token)) {
    return jsonResponse({ error: 'Invalid snapshot token' }, 400);
  }

  try {
    // Generate a unique 8-char ID using NX retry on unlikely collision
    for (let attempt = 0; attempt < 3; attempt++) {
      const id = generateShortId();
      const resp = await redisCommand(cfg, [
        'SET',
        `shelf:s:${id}`,
        token,
        'EX',
        SNAPSHOT_TTL_SECONDS,
        'NX',
      ]);
      if (resp.result === 'OK') {
        const origin = new URL(request.url).origin;
        return jsonResponse({ id, shortUrl: `${origin}/?s=${id}` }, 201);
      }
    }
    return jsonResponse({ error: 'Could not allocate snapshot ID' }, 503);
  } catch {
    return jsonResponse({ error: 'Snapshot storage failed' }, 502);
  }
}

export async function GET(request: Request): Promise<Response> {
  const cfg = getRedisConfig();
  if (!cfg) {
    return jsonResponse({ error: 'Snapshot store not configured' }, 501);
  }

  const id = new URL(request.url).searchParams.get('id')?.trim() ?? '';
  if (!SHORT_ID_REGEX.test(id)) {
    return jsonResponse({ error: 'Invalid snapshot ID' }, 400);
  }

  try {
    const resp = await redisCommand(cfg, ['GET', `shelf:s:${id}`]);
    if (typeof resp.result !== 'string' || !resp.result) {
      return jsonResponse({ error: 'Snapshot not found or expired' }, 404);
    }
    return jsonResponse(
      { token: resp.result },
      200,
      'private, max-age=300'
    );
  } catch {
    return jsonResponse({ error: 'Snapshot lookup failed' }, 502);
  }
}
