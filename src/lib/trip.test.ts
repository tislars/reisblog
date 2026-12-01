import { describe, expect, it } from 'vitest';
import { dayOfTrip, todayIn, tripDayOn } from './trip';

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
