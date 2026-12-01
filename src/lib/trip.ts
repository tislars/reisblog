const DAY_MS = 24 * 60 * 60 * 1000;

/** 1-based day of the trip, counting `start` as day 1. */
export const dayOfTrip = (date: Date, start: Date) => Math.floor((date.getTime() - start.getTime()) / DAY_MS) + 1;

/** Today's date as YYYY-MM-DD in `timeZone`. */
export const todayIn = (timeZone: string, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

/** Day of the trip on `isoDate` (YYYY-MM-DD), counting `startIso` as day 1. */
export const tripDayOn = (isoDate: string, startIso: string) => dayOfTrip(new Date(isoDate), new Date(startIso));
