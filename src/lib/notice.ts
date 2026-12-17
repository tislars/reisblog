/**
 * A short notice on the homepage while no new posts can come, e.g. offline at sea or deep in the Amazon.
 * Filled in by hand in the CMS (`src/data/notice.json`): `text`, `from` and `until` (YYYY-MM-DD, in the trip's time zone).
 * Empty `text` = switched off.
 */
export interface Notice {
  text: string;
  from: string;
  until: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// The CMS writes an emptied field as '' or null, and YAML/JSON tooling may hand a date over as a Date.
function text(value: unknown): string | undefined {
  return typeof value === 'string' ? value.trim() || undefined : undefined;
}

function date(value: unknown): string | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value.toISOString().slice(0, 10);
  const v = text(value);
  return v && ISO_DATE.test(v) ? v : undefined;
}

/**
 * The notice if it may be on the site: complete, with `from` not after `until`, and not yet overtaken by a post.
 * Anything missing, empty or malformed switches it off rather than breaking the build: it is a convenience, set from a phone.
 * A post dated (or, over several days, ending) on or after `from` covers the period, so it goes by itself.
 * `postDates` are each post's last date, YYYY-MM-DD. Whether today falls between `from` and `until` is up to the page
 * (see `noticeShowsOn`), because the built page may be days old.
 */
export function activeNotice(input: unknown, postDates: string[]): Notice | undefined {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const notice = { text: text(raw.text), from: date(raw.from), until: date(raw.until) };
  if (!notice.text || !notice.from || !notice.until || notice.from > notice.until) return undefined;
  if (postDates.some((d) => d >= notice.from!)) return undefined;
  return notice as Notice;
}

/** Whether the notice shows on `today` (YYYY-MM-DD): from `from` up to and including `until`. */
export function noticeShowsOn(notice: Pick<Notice, 'from' | 'until'>, today: string): boolean {
  return today >= notice.from && today <= notice.until;
}
