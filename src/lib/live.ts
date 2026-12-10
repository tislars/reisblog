import { z } from 'astro/zod';

export const MAX_NOTE = 80;

// The CMS writes an emptied field as '' or null; both mean "not filled in".
const optionalText = z
  .string()
  .nullish()
  .transform((v) => v?.trim() || undefined);

// An emptied number field in the CMS may come back as ''.
const coord = (schema: z.ZodNumber) => z.preprocess((v) => (v === '' ? null : v), schema.nullish());

/**
 * Where we are now, filled in by hand in the CMS (`src/data/live.json`) before there is a post from there.
 * Empty `place` = switched off.
 */
export const liveSchema = z.object({
  place: optionalText,
  since: z
    .union([z.string(), z.date()])
    .nullish()
    .transform((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v?.trim() || undefined))
    .refine((v) => v === undefined || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Live-locatie: "sinds" moet een datum zijn (JJJJ-MM-DD).'),
  note: optionalText.refine((v) => (v?.length ?? 0) <= MAX_NOTE, `Live-locatie: de notitie mag maximaal ${MAX_NOTE} tekens zijn.`),
  lat: coord(z.number().min(-90).max(90)),
  lng: coord(z.number().min(-180).max(180)),
});

export type LiveInput = z.input<typeof liveSchema>;

export interface Live {
  place: string;
  since: string;
  note?: string;
  lat?: number | null;
  lng?: number | null;
}

/**
 * The live location if it should be on the site: filled in, with a date, and not yet overtaken by a post.
 * A post dated (or, over several days, ending) on or after `since` covers it, so it goes by itself once that post is published;
 * a post catching up on an earlier day leaves it in place. `postDates` are each post's last date, YYYY-MM-DD.
 */
export function activeLive(input: unknown, postDates: string[]): Live | undefined {
  const { place, since, note, lat, lng } = liveSchema.parse(input ?? {});
  if (!place || !since) return undefined;
  if (postDates.some((date) => date >= since)) return undefined;
  return { place, since, note, lat, lng };
}
