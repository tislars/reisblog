import { createHash } from 'node:crypto';

/**
 * Concept preview: a draft (`draft: true`) is also built at `/concept/<token>/`, so it can be read in the real layout
 * before it goes public. The token only makes the address impossible to guess or stumble upon; it is no secret
 * (the salt is in this public repo, and so are the drafts themselves). Changing the salt changes every address.
 */
export const CONCEPT_SALT = 'reisblog-concept-1';

/** 12 hex characters, the same for a slug on every build: `naar-minca` → `3f9c…`. */
export const conceptToken = (slug: string): string =>
  createHash('sha256').update(`${CONCEPT_SALT}:${slug}`).digest('hex').slice(0, 12);

/** Path within the site, without base: `concept/<token>/`. */
export const conceptPath = (slug: string): string => `concept/${conceptToken(slug)}/`;

/** The slug of a post file name: `2026-12-16-naar-minca(.md)` → `naar-minca`. */
export const slugOf = (id: string): string => id.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');

/**
 * Where a draft dated `date` would fall among the published posts (sorted oldest first): the posts before it
 * (the route the globe draws up to it, the last one is "Vorige") and the first one after it ("Volgende").
 * A published post on the same date counts as before, like a later file on the same day.
 */
export function placeAmong<T extends { date: Date }>(published: T[], date: Date): { before: T[]; next?: T } {
  const i = published.findIndex((p) => p.date.getTime() > date.getTime());
  return i === -1 ? { before: published } : { before: published.slice(0, i), next: published[i] };
}
