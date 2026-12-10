/**
 * Likes under a post: shared by the page script and the Worker that stores them (`worker/`).
 * A reader likes with a name, or without one (counted as "a reader"). No login: a random id per browser
 * stands for the reader, so one browser likes a post once.
 */

export const MAX_NAME = 40;

/** What the Worker answers about one post, seen from one reader: their own like is not in `names`/`anonymous`. */
export interface LikeSummary {
  liked: boolean;
  names: string[];
  anonymous: number;
}

/** A post's id is its file name without `.md`, e.g. `2026-12-03-panama-stad`. */
export const isPostId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,99}$/.test(value);

/** The id a browser makes up for itself (crypto.randomUUID). */
export const isVisitorId = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);

/**
 * A name as typed, cleaned up: control characters and angle brackets out, spaces collapsed, cut to MAX_NAME.
 * Empty (or not a string) means "without a name".
 */
export function cleanName(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const name = value
    .replace(/[\p{Cc}\p{Cf}<>]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return [...name].slice(0, MAX_NAME).join('').trim() || undefined;
}

const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} en ${items.at(-1)}`);

/**
 * The line under the like button, e.g. "Jij, Oma en 2 anderen vinden dit leuk". Empty when nobody liked the post.
 * Names come first, in the order they liked; readers without a name are counted at the end.
 */
export function likedByText({ liked, names, anonymous }: LikeSummary): string {
  const people = [...(liked ? ['Jij'] : []), ...names];
  if (people.length === 0) {
    if (anonymous === 0) return '';
    return anonymous === 1 ? '1 lezer vindt dit leuk' : `${anonymous} lezers vinden dit leuk`;
  }
  if (anonymous > 0) people.push(anonymous === 1 ? '1 ander' : `${anonymous} anderen`);
  const verb = people.length === 1 ? 'vindt' : 'vinden';
  return `${list(people)} ${verb} dit leuk`;
}
