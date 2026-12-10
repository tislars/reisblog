import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { handle, MAX_WRITES, type D1Database, type D1PreparedStatement, type Env } from './index';

/** D1's API on top of Node's built-in SQLite, so the real SQL runs in the tests. */
function d1(db: DatabaseSync): D1Database {
  const statement = (sql: string, args: unknown[] = []): D1PreparedStatement => ({
    bind: (...values) => statement(sql, values),
    all: async <T>() => ({ results: db.prepare(sql).all(...(args as never[])) as T[] }),
    first: async <T>() => (db.prepare(sql).get(...(args as never[])) as T | undefined) ?? null,
    run: async () => db.prepare(sql).run(...(args as never[])),
  });
  return { prepare: (sql) => statement(sql) };
}

const SITE = 'https://tislars.github.io';
const API = 'https://likes.example.workers.dev';
const POST = '2026-12-03-panama-stad';
const ME = '11111111-1111-4111-8111-111111111111';
const OMA = '22222222-2222-4222-8222-222222222222';
const BUREN = '33333333-3333-4333-8333-333333333333';

let env: Env;
beforeEach(() => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/0001_likes.sql', import.meta.url), 'utf8'));
  env = { DB: d1(db), ALLOWED_ORIGINS: `${SITE}, http://localhost:4321`, ADMIN_KEY: 'geheim' };
});

const call = (method: string, path: string, body?: unknown, origin = SITE, ip = '1.2.3.4') =>
  handle(
    new Request(API + path, {
      method,
      headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env,
  );
const like = (visitor: string, name?: string, post = POST) => call('POST', '/likes', { post, visitor, name });
const get = async (visitor = ME, post = POST) => (await call('GET', `/likes?post=${post}&visitor=${visitor}`)).json();

describe('likes', () => {
  it('starts empty', async () => {
    expect(await get()).toEqual({ liked: false, names: [], anonymous: 0 });
  });

  it('stores likes with and without a name, in order, and keeps the reader apart', async () => {
    await like(OMA, 'Oma');
    await like(BUREN);
    const res = await like(ME, 'Lars');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ liked: true, names: ['Oma'], anonymous: 1 });
    expect(await get(BUREN)).toEqual({ liked: true, names: ['Oma', 'Lars'], anonymous: 0 });
  });

  it('counts a browser once per post, and a second like updates the name', async () => {
    await like(OMA, 'Oma');
    await like(OMA, 'Oma Ria');
    expect(await get()).toEqual({ liked: false, names: ['Oma Ria'], anonymous: 0 });
  });

  it('keeps posts apart', async () => {
    await like(OMA, 'Oma', 'other-post');
    expect(await get()).toEqual({ liked: false, names: [], anonymous: 0 });
  });

  it('unlikes', async () => {
    await like(ME, 'Lars');
    const res = await call('DELETE', `/likes?post=${POST}&visitor=${ME}`);
    expect(await res.json()).toEqual({ liked: false, names: [], anonymous: 0 });
  });

  it('renames all likes of a browser', async () => {
    await like(ME, 'Lars');
    await like(ME, 'Lars', 'other-post');
    await call('POST', '/name', { visitor: ME, name: 'Lars H.' });
    expect(await get(OMA)).toEqual({ liked: false, names: ['Lars H.'], anonymous: 0 });
    expect(await get(OMA, 'other-post')).toEqual({ liked: false, names: ['Lars H.'], anonymous: 0 });
    await call('POST', '/name', { visitor: ME, name: '' });
    expect(await get(OMA)).toEqual({ liked: false, names: [], anonymous: 1 });
  });

  it('cleans names', async () => {
    await like(OMA, '  <script>Oma ');
    expect((await get()).names).toEqual(['script Oma']);
  });

  it('rejects bad ids', async () => {
    expect((await call('POST', '/likes', { post: '../x', visitor: ME })).status).toBe(400);
    expect((await call('POST', '/likes', { post: POST, visitor: 'me' })).status).toBe(400);
    expect((await call('POST', '/likes', 'not json')).status).toBe(400);
    expect((await call('GET', '/likes?post=')).status).toBe(400);
  });

  it('only lets the blog write, with CORS headers for it', async () => {
    const res = await call('POST', '/likes', { post: POST, visitor: ME }, 'https://evil.example');
    expect(res.status).toBe(403);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
    const ok = await call('OPTIONS', '/likes', undefined, 'http://localhost:4321');
    expect(ok.status).toBe(204);
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:4321');
  });

  it('limits writes per IP address', async () => {
    for (let i = 0; i < MAX_WRITES; i++) expect((await like(ME, 'Lars')).status).toBe(200);
    expect((await like(ME, 'Lars')).status).toBe(429);
    expect((await call('POST', '/likes', { post: POST, visitor: OMA }, SITE, '5.6.7.8')).status).toBe(200);
  });
});

describe('admin', () => {
  it('is hidden without the right key', async () => {
    expect((await call('GET', '/admin')).status).toBe(404);
    expect((await call('GET', '/admin?key=fout')).status).toBe(404);
    env.ADMIN_KEY = undefined;
    expect((await call('GET', '/admin?key=')).status).toBe(404);
  });

  it('lists readers and likes, escaped', async () => {
    await like(OMA, 'Oma & Opa');
    await like(BUREN);
    const html = await (await call('GET', '/admin?key=geheim')).text();
    expect(html).toContain('Oma &#38; Opa');
    expect(html).toContain('(zonder naam)');
    expect(html).toContain(POST);
  });

  it('deletes a like', async () => {
    await like(OMA, 'Oma');
    const form = new URLSearchParams({ key: 'geheim', post: POST, visitor: OMA });
    const res = await handle(new Request(`${API}/admin/delete`, { method: 'POST', body: form }), env);
    expect(res.status).toBe(303);
    expect(await get()).toEqual({ liked: false, names: [], anonymous: 0 });
  });

  it('does not delete with a wrong key', async () => {
    await like(OMA, 'Oma');
    const form = new URLSearchParams({ key: 'fout', post: POST, visitor: OMA });
    expect((await handle(new Request(`${API}/admin/delete`, { method: 'POST', body: form }), env)).status).toBe(404);
    expect((await get()).names).toEqual(['Oma']);
  });
});
