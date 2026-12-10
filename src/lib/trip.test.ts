import { describe, expect, it } from 'vitest';
import { dayLabel, dayOfTrip, formatDates, todayIn, tripDayOn } from './trip';

describe('dayOfTrip', () => {
  const start = new Date('2026-11-06');

  it('counts the start date as day 1', () => {
    expect(dayOfTrip(start, start)).toBe(1);
  });

  it('counts across month boundaries', () => {
    expect(dayOfTrip(new Date('2026-12-01'), start)).toBe(26);
  });
});

describe('todayIn', () => {
  it('gives the date in the trip time zone, not UTC', () => {
    // 03:30 UTC on 1 December is still the evening of 30 November in Panama (UTC−5).
    expect(todayIn('America/Panama', new Date('2026-12-01T03:30:00Z'))).toBe('2026-11-30');
    expect(todayIn('America/Panama', new Date('2026-12-01T05:30:00Z'))).toBe('2026-12-01');
  });
});

describe('tripDayOn', () => {
  it('counts from the departure day, whether or not there is a post', () => {
    expect(tripDayOn('2026-11-28', '2026-11-28')).toBe(1);
    expect(tripDayOn('2026-12-01', '2026-11-28')).toBe(4);
  });
});

describe('dayLabel', () => {
  it('gives one number for a single day and a range for several', () => {
    expect(dayLabel(10)).toBe('10');
    expect(dayLabel(10, 10)).toBe('10');
    expect(dayLabel(10, 11)).toBe('10–11');
  });
});

describe('formatDates', () => {
  const long = { day: 'numeric', month: 'long', year: 'numeric' } as const;
  // Intl puts thin spaces around the dash of a range; compare with plain ones.
  const plain = (s: string) => s.replace(/\s/g, ' ');

  it('formats a single date when there is no later end date', () => {
    expect(formatDates(new Date('2026-12-07'), undefined, long)).toBe('7 december 2026');
    expect(formatDates(new Date('2026-12-07'), new Date('2026-12-07'), long)).toBe('7 december 2026');
  });

  it('formats a range within a month and across months', () => {
    expect(formatDates(new Date('2026-12-07'), new Date('2026-12-08'), long)).toBe('7–8 december 2026');
    expect(plain(formatDates(new Date('2026-11-30'), new Date('2026-12-01'), long))).toBe('30 november – 1 december 2026');
  });

  it('includes weekdays when asked', () => {
    expect(plain(formatDates(new Date('2026-12-07'), new Date('2026-12-08'), { weekday: 'long', ...long }))).toBe(
      'maandag 7 – dinsdag 8 december 2026',
    );
  });
});
