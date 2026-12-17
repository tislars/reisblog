import { getCollection, type CollectionEntry } from 'astro:content';
import { coordsFor, type Coords } from './geocode';
import { parseFlickrRef, photoIdsInHtml } from './flickr';
import { TRIP_START } from '../config';
import { dayLabel, dayOfTrip, formatDates } from './trip';
import { conceptPath, slugOf } from './concept';

export type PostEntry = CollectionEntry<'posts'>;

export interface Post extends Coords {
  entry: PostEntry;
  slug: string;
  year: string;
  month: string;
  url: string;
  /** Day of the trip of the post's (first) date. */
  day: number;
  /** `10`, or `10–11` for a post that covers several days (`endDate`). */
  days: string;
  /** Last date the post covers as YYYY-MM-DD: `endDate`, or `date` itself. */
  lastIsoDate: string;
  coverId?: string;
}

export const withBase = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

/** The place without the country: `Medellín, Colombia` → `Medellín`. */
export const placeName = (place: string) => place.split(',')[0].trim();

/** `7 december 2026`, or `7–8 december 2026` with a later `end`. */
export const formatDate = (date: Date, end?: Date | null) => formatDates(date, end, { day: 'numeric', month: 'long', year: 'numeric' });

async function toPost(entry: PostEntry): Promise<Post> {
  const { date, endDate, cover } = entry.data;
  const start = new Date(TRIP_START);
  const day = dayOfTrip(date, start);
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const slug = slugOf(entry.id);
  return {
    entry,
    slug,
    year,
    month,
    url: withBase(`${year}/${month}/${slug}/`),
    day,
    days: dayLabel(day, endDate ? dayOfTrip(endDate, start) : day),
    lastIsoDate: (endDate && endDate > date ? endDate : date).toISOString().slice(0, 10),
    coverId: (cover && parseFlickrRef(cover)) || photoIdsInHtml(entry.rendered?.html ?? '')[0],
    ...(await coordsFor(entry.data)),
  };
}

/** Published posts, oldest first. Drafts are only included in dev. */
export async function getPosts(): Promise<Post[]> {
  const entries = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  entries.sort((a, b) => a.data.date.getTime() - b.data.date.getTime());
  return Promise.all(entries.map((entry) => toPost(entry)));
}

/**
 * Drafts, each at its concept address (`url` is `/concept/<token>/`, see lib/concept.ts), oldest first.
 * Only for the concept pages: nothing else on the site may show or count them.
 */
export async function getDrafts(): Promise<Post[]> {
  const entries = await getCollection('posts', ({ data }) => data.draft);
  entries.sort((a, b) => a.data.date.getTime() - b.data.date.getTime());
  return Promise.all(entries.map(async (entry) => ({ ...(await toPost(entry)), url: withBase(conceptPath(slugOf(entry.id))) })));
}
