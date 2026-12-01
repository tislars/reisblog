import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { REPO_URL } from '../config';

const CACHE_FILE = resolve('data/geocode-cache.json');
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_INTERVAL_MS = 1100;
// Two decimals ≈ 1 km: enough for the globe, vague enough not to pinpoint where I sleep.
const PRECISION = 100;

export interface Coords {
  lat: number;
  lng: number;
}

type Lookup = (place: string) => Promise<Coords | undefined>;

export const roundCoords = ({ lat, lng }: Coords): Coords => ({
  lat: Math.round(lat * PRECISION) / PRECISION,
  lng: Math.round(lng * PRECISION) / PRECISION,
});

const cacheKey = (place: string) => place.trim().toLowerCase();

let cachePromise: Promise<Record<string, Coords>> | undefined;
let queue: Promise<unknown> = Promise.resolve();

const loadCache = () =>
  (cachePromise ??= readFile(CACHE_FILE, 'utf8').then(JSON.parse, () => ({})));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Waits before each new try when the lookup service is briefly unreachable, busy (429) or failing (5xx).
export const RETRY_DELAYS_MS = [2_000, 5_000, 15_000];

/** A lookup failure worth trying again: the service was unreachable or answered with a temporary error. */
export class TemporaryLookupError extends Error {}

/**
 * Runs `fn`, trying again after each of `delays` when it fails with a TemporaryLookupError.
 * Other errors, and "no such place", fail at once: trying again would not change the answer.
 */
export async function withRetry<T>(fn: () => Promise<T>, delays = RETRY_DELAYS_MS, wait = sleep): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (!(error instanceof TemporaryLookupError) || attempt >= delays.length) throw error;
      await wait(delays[attempt]);
    }
  }
}

const nominatim: Lookup = async (place) => {
  const params = new URLSearchParams({ q: place, format: 'jsonv2', limit: '1' });
  let response: Response;
  try {
    response = await fetch(`${NOMINATIM_URL}?${params}`, {
      headers: { 'User-Agent': `reisblog-build (${REPO_URL})`, 'Accept-Language': 'nl' },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    throw new TemporaryLookupError(`Nominatim unreachable for "${place}": ${(error as Error).message}`);
  }
  if (response.status === 429 || response.status >= 500) {
    throw new TemporaryLookupError(`Nominatim returned ${response.status} for "${place}"`);
  }
  if (!response.ok) throw new Error(`Nominatim returned ${response.status} for "${place}"`);
  const [hit] = (await response.json()) as { lat: string; lon: string }[];
  return hit && { lat: Number(hit.lat), lng: Number(hit.lon) };
};

export async function coordsFor(
  post: { place: string; lat?: number | null; lng?: number | null },
  lookup: Lookup = nominatim,
): Promise<Coords> {
  if (post.lat != null && post.lng != null) return roundCoords({ lat: post.lat, lng: post.lng });

  const cache = await loadCache();
  const key = cacheKey(post.place);
  if (!cache[key]) {
    const task = queue.then(async () => {
      if (cache[key]) return;
      let found: Coords | undefined;
      try {
        found = await withRetry(() => lookup(post.place));
      } catch (error) {
        throw new Error(`Could not look up "${post.place}" (${(error as Error).message}); try the deploy again later, or set lat/lng on the post`);
      }
      if (!found) throw new Error(`No location found for "${post.place}"; set lat/lng on the post`);
      cache[key] = roundCoords(found);
      await writeFile(CACHE_FILE, JSON.stringify(cache, null, 2) + '\n');
      await sleep(NOMINATIM_INTERVAL_MS);
    });
    queue = task.catch(() => undefined);
    await task;
  }
  return cache[key];
}
