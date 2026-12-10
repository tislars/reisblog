/**
 * Cloudflare Worker that stores the likes under posts, in a D1 (SQLite) database. See worker/README.md.
 *
 *   GET    /likes?post=…&visitor=…   who liked a post (the visitor's own like separately)
 *   POST   /likes  {post, visitor, name?}   like (again: updates the name)
 *   DELETE /likes?post=…&visitor=…   unlike
 *   POST   /name   {visitor, name?}   change the name on all likes of this browser
 *   GET    /admin?key=…              overview for the blog's owner, with delete buttons
 */
import { cleanName, isPostId, isVisitorId, type LikeSummary } from '../../src/lib/likes';

// The part of Cloudflare's D1 API used here (saves a dependency on @cloudflare/workers-types).
export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}
export interface D1Database {
  prepare(sql: string): D1PreparedStatement;
}

export interface Env {
  DB: D1Database;
  /** Comma-separated origins allowed to like, e.g. "https://tislars.github.io,http://localhost:4321". */
  ALLOWED_ORIGINS: string;
  /** Secret for /admin (`wrangler secret put ADMIN_KEY`); without it /admin is off. */
  ADMIN_KEY?: string;
}

/** Writes allowed per IP address per 10 minutes: plenty for a reader, a wall for a script. */
export const MAX_WRITES = 60;
const SLOT_MS = 10 * 60 * 1000;

interface Row {
  post: string;
  visitor: string;
  name: string | null;
  created_at: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await handle(request, env);
    } catch (error) {
      console.error(error);
      return json({ error: 'Er ging iets mis.' }, 500, cors(request, env));
    }
  },
};

export async function handle(request: Request, env: Env, now = new Date()): Promise<Response> {
  const url = new URL(request.url);
  const headers = cors(request, env);

  if (url.pathname === '/admin') return admin(request, env, url);
  if (url.pathname === '/admin/delete' && request.method === 'POST') return adminDelete(request, env);

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });

  if (url.pathname === '/likes' && request.method === 'GET') {
    const post = url.searchParams.get('post');
    const visitor = url.searchParams.get('visitor');
    if (!isPostId(post)) return json({ error: 'Onbekend bericht.' }, 400, headers);
    return json(await summary(env.DB, post, isVisitorId(visitor) ? visitor : undefined), 200, headers);
  }

  const isWrite = (url.pathname === '/likes' && (request.method === 'POST' || request.method === 'DELETE')) || (url.pathname === '/name' && request.method === 'POST');
  if (!isWrite) return json({ error: 'Niet gevonden.' }, 404, headers);

  // Other sites may not like on a reader's behalf. (A script can fake this header; the rate limit is for that.)
  if (!headers.has('Access-Control-Allow-Origin')) return json({ error: 'Niet toegestaan.' }, 403, headers);
  if (!(await allowWrite(request, env, now))) return json({ error: 'Even rustig aan, probeer het zo nog eens.' }, 429, headers);

  if (url.pathname === '/name') {
    const body = await readJson(request);
    if (!isVisitorId(body.visitor)) return json({ error: 'Ongeldig verzoek.' }, 400, headers);
    await env.DB.prepare('UPDATE likes SET name = ? WHERE visitor = ?')
      .bind(cleanName(body.name) ?? null, body.visitor)
      .run();
    return json({ ok: true }, 200, headers);
  }

  if (request.method === 'DELETE') {
    const post = url.searchParams.get('post');
    const visitor = url.searchParams.get('visitor');
    if (!isPostId(post) || !isVisitorId(visitor)) return json({ error: 'Ongeldig verzoek.' }, 400, headers);
    await env.DB.prepare('DELETE FROM likes WHERE post = ? AND visitor = ?').bind(post, visitor).run();
    return json(await summary(env.DB, post, visitor), 200, headers);
  }

  const body = await readJson(request);
  if (!isPostId(body.post) || !isVisitorId(body.visitor)) return json({ error: 'Ongeldig verzoek.' }, 400, headers);
  await env.DB.prepare(
    'INSERT INTO likes (post, visitor, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (post, visitor) DO UPDATE SET name = excluded.name',
  )
    .bind(body.post, body.visitor, cleanName(body.name) ?? null, now.toISOString())
    .run();
  return json(await summary(env.DB, body.post, body.visitor), 200, headers);
}

export async function summary(db: D1Database, post: string, visitor?: string): Promise<LikeSummary> {
  const { results } = await db.prepare('SELECT visitor, name FROM likes WHERE post = ? ORDER BY rowid').bind(post).all<Pick<Row, 'visitor' | 'name'>>();
  const others = results.filter((row) => row.visitor !== visitor);
  return {
    liked: others.length < results.length,
    names: others.flatMap((row) => (row.name ? [row.name] : [])),
    anonymous: others.filter((row) => !row.name).length,
  };
}

/** Counts this write against the sender's IP address (hashed, with a salt that changes daily). */
async function allowWrite(request: Request, env: Env, now: Date): Promise<boolean> {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const key = await sha256(`${now.toISOString().slice(0, 10)}|${env.ADMIN_KEY ?? ''}|${ip}`);
  const slot = Math.floor(now.getTime() / SLOT_MS);
  await env.DB.prepare('DELETE FROM hits WHERE slot < ?').bind(slot).run();
  const row = await env.DB.prepare('INSERT INTO hits (key, slot, count) VALUES (?, ?, 1) ON CONFLICT (key, slot) DO UPDATE SET count = count + 1 RETURNING count')
    .bind(key, slot)
    .first<{ count: number }>();
  return (row?.count ?? 0) <= MAX_WRITES;
}

function cors(request: Request, env: Env): Headers {
  const headers = new Headers({ Vary: 'Origin' });
  const origin = request.headers.get('Origin');
  const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
  if (origin && allowed.includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    headers.set('Access-Control-Max-Age', '86400');
  }
  return headers;
}

function json(data: unknown, status: number, headers: Headers): Response {
  const out = new Headers(headers);
  out.set('Content-Type', 'application/json; charset=utf-8');
  out.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(data), { status, headers: out });
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compares in constant time, so the key cannot be guessed one character at a time. */
async function isAdmin(env: Env, key: unknown): Promise<boolean> {
  if (!env.ADMIN_KEY || typeof key !== 'string') return false;
  const [a, b] = await Promise.all([sha256(key), sha256(env.ADMIN_KEY)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const ANONYMOUS = '(zonder naam)';

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const htmlHeaders = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'",
};

async function admin(request: Request, env: Env, url: URL): Promise<Response> {
  const key = url.searchParams.get('key');
  if (request.method !== 'GET' || !(await isAdmin(env, key))) return new Response('Niet gevonden.', { status: 404 });

  const { results } = await env.DB.prepare('SELECT post, visitor, name, created_at FROM likes ORDER BY post DESC, rowid').all<Row>();
  const readers = new Map<string, number>();
  for (const row of results) {
    const name = row.name ?? ANONYMOUS;
    readers.set(name, (readers.get(name) ?? 0) + 1);
  }
  const byPost = Map.groupBy(results, (row) => row.post);
  const date = (iso: string) =>
    new Date(iso).toLocaleString('nl-NL', { timeZone: 'America/Panama', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  const html = `<!doctype html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Likes · Reisblog</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 44rem; margin: 2rem auto; padding: 0 1rem; color: #2a2119; background: #fbf8f3; }
  h1 { font-size: 1.5rem; } h2 { font-size: 1.125rem; margin-top: 2rem; }
  table { width: 100%; border-collapse: collapse; } td, th { text-align: left; padding: .375rem .5rem; border-bottom: 1px solid #e0d6c5; }
  td.n { text-align: right; } .mute { color: #6b5f51; } button { font: inherit; cursor: pointer; }
</style></head><body>
<h1>Likes</h1>
<p class="mute">${results.length} likes · ${[...readers.keys()].filter((n) => n !== ANONYMOUS).length} lezers met naam · ${readers.get(ANONYMOUS) ?? 0} zonder naam</p>
<h2>Lezers</h2>
<table><tr><th>Naam</th><th class="n">Berichten geliket</th></tr>
${[...readers].sort((a, b) => b[1] - a[1]).map(([name, n]) => `<tr><td>${escape(name)}</td><td class="n">${n}</td></tr>`).join('\n')}
</table>
${[...byPost]
  .map(
    ([post, rows]) => `<h2>${escape(post)}</h2>
<table>
${rows
  .map(
    (row) => `<tr><td>${row.name ? escape(row.name) : '<span class="mute">(zonder naam)</span>'}</td><td class="mute">${escape(date(row.created_at))}</td><td class="n">
<form method="post" action="/admin/delete"><input type="hidden" name="key" value="${escape(key ?? '')}"><input type="hidden" name="post" value="${escape(row.post)}"><input type="hidden" name="visitor" value="${escape(row.visitor)}"><button>Verwijder</button></form></td></tr>`,
  )
  .join('\n')}
</table>`,
  )
  .join('\n')}
</body></html>`;
  return new Response(html, { headers: htmlHeaders });
}

async function adminDelete(request: Request, env: Env): Promise<Response> {
  const form = await request.formData().catch(() => undefined);
  const key = form?.get('key');
  if (!(await isAdmin(env, key))) return new Response('Niet gevonden.', { status: 404 });
  const post = form?.get('post');
  const visitor = form?.get('visitor');
  if (isPostId(post) && isVisitorId(visitor)) await env.DB.prepare('DELETE FROM likes WHERE post = ? AND visitor = ?').bind(post, visitor).run();
  const back = new URL('/admin', request.url);
  back.searchParams.set('key', String(key));
  return new Response(null, { status: 303, headers: { Location: back.href, 'Referrer-Policy': 'no-referrer' } });
}
