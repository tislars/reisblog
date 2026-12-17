import { countryOf } from './borders';
import { routeKm, type LatLng } from './geo';

/** What the trip in numbers needs of one published post. */
export interface StatsPost extends LatLng {
  place: string;
  /** Flickr photo ids in the post, the cover included. */
  photoIds: string[];
}

export interface TripStats {
  posts: number;
  /** Different countries the posts are in (home not counted). */
  countries: number;
  /** Along the route from home through every post, as on the globe. */
  km: number;
  /** Different photos over all posts: a photo used twice counts once. */
  photos: number;
}

/** Totals over the posts, oldest first. Leave drafts out before calling. */
export function tripStats(posts: StatsPost[], home: LatLng): TripStats {
  const countries = new Set(posts.map((p) => countryOf(p.place)).filter(Boolean));
  const photos = new Set(posts.flatMap((p) => p.photoIds));
  return {
    posts: posts.length,
    countries: countries.size,
    km: routeKm([home, ...posts]),
    photos: photos.size,
  };
}

/** A whole number the Dutch way: `1.234`. */
export const formatCount = (n: number) => Math.round(n).toLocaleString('nl-NL');

/** The word under a number: singular for exactly 1. */
export const unit = (n: number, one: string, many: string) => (Math.round(n) === 1 ? one : many);
