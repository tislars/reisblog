/**
 * "Nieuw" dots in the list: which posts appeared since this browser's previous visit and have not been opened yet.
 * Posts are identified by their URL (stable, the site is static). Kept in localStorage by `scripts/newposts.ts`.
 */
export interface SeenState {
  /** Every post this browser has been shown in the list (or has opened). */
  known: string[];
  /** Posts that turned up since an earlier visit and have not been opened yet. */
  fresh: string[];
}

export const STORE_KEY = 'seen-posts';

const strings = (v: unknown): string[] | undefined =>
  Array.isArray(v) && v.every((s) => typeof s === 'string') ? v : undefined;

/** Reads a stored state; anything unreadable counts as nothing stored (a first visit). */
export function parseState(raw: string | null | undefined): SeenState | undefined {
  try {
    const data: unknown = JSON.parse(raw ?? '');
    if (!data || typeof data !== 'object') return undefined;
    const known = strings((data as Record<string, unknown>).known);
    if (!known) return undefined;
    return { known, fresh: strings((data as Record<string, unknown>).fresh) ?? [] };
  } catch {
    return undefined;
  }
}

/**
 * A visit to the list. A first visit (nothing stored) only remembers what exists, so it shows no dots.
 * After that, posts not known before become new; earlier new posts stay new until opened.
 * Posts that no longer exist are dropped from both lists.
 */
export function visitList(stored: SeenState | undefined, current: string[]): SeenState {
  if (!stored) return { known: [...current], fresh: [] };
  const known = new Set(stored.known);
  const fresh = new Set(stored.fresh);
  return {
    known: [...current],
    fresh: current.filter((url) => fresh.has(url) || !known.has(url)),
  };
}

/** A post was opened: it is no longer new, and stays known even if the list has not been visited since. */
export function markSeen(stored: SeenState, url: string): SeenState {
  return {
    known: stored.known.includes(url) ? stored.known : [...stored.known, url],
    fresh: stored.fresh.filter((u) => u !== url),
  };
}
