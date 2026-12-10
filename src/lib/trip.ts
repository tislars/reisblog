const DAY_MS = 24 * 60 * 60 * 1000;

/** 1-based day of the trip, counting `start` as day 1. */
export const dayOfTrip = (date: Date, start: Date) => Math.floor((date.getTime() - start.getTime()) / DAY_MS) + 1;

/** Today's date as YYYY-MM-DD in `timeZone`. */
export const todayIn = (timeZone: string, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

/** Day of the trip on `isoDate` (YYYY-MM-DD), counting `startIso` as day 1. */
export const tripDayOn = (isoDate: string, startIso: string) => dayOfTrip(new Date(isoDate), new Date(startIso));

/** The day number of a post: `10`, or `10–11` for a post that covers several days. */
export const dayLabel = (first: number, last = first) => (last > first ? `${first}–${last}` : String(first));

/**
 * A date, or a range when `end` is a later day, in Dutch: `7 december 2026`, `7–8 december 2026`,
 * `30 november – 1 december 2026`. Front matter dates are midnight UTC, so they are read in UTC.
 */
export const formatDates = (start: Date, end: Date | null | undefined, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('nl-NL', { ...options, timeZone: 'UTC' }).formatRange(start, end && end > start ? end : start);
