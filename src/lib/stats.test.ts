import { describe, expect, it } from 'vitest';
import { formatCount, tripStats, unit } from './stats';

const HOME = { lat: 52.37, lng: 4.9 };

describe('tripStats', () => {
  it('counts posts, countries, photos and the route', () => {
    const stats = tripStats(
      [
        { place: 'Panama-Stad, Panama', lat: 8.98, lng: -79.52, photoIds: ['1', '2'] },
        { place: 'San Blas-eilanden, Panama', lat: 9.55, lng: -78.85, photoIds: ['3'] },
        { place: 'Cartagena, Colombia', lat: 10.39, lng: -75.51, photoIds: ['4', '5', '6'] },
      ],
      HOME,
    );
    expect(stats).toMatchObject({ posts: 3, countries: 2, photos: 6 });
    // Amsterdam → Panama-Stad alone is about 8.900 km.
    expect(stats.km).toBeGreaterThan(9000);
    expect(stats.km).toBeLessThan(10000);
  });

  it('counts a photo used in two posts once', () => {
    const stats = tripStats(
      [
        { place: 'A, Panama', lat: 9, lng: -79, photoIds: ['1', '2'] },
        { place: 'B, Panama', lat: 9, lng: -79, photoIds: ['2', '3'] },
      ],
      HOME,
    );
    expect(stats.photos).toBe(3);
  });

  it('skips places without a country', () => {
    expect(tripStats([{ place: 'Ergens', lat: 0, lng: 0, photoIds: [] }], HOME).countries).toBe(0);
  });

  it('is all zero without posts', () => {
    expect(tripStats([], HOME)).toEqual({ posts: 0, countries: 0, km: 0, photos: 0 });
  });
});

describe('formatCount', () => {
  it('uses a dot between thousands', () => {
    expect(formatCount(1234)).toBe('1.234');
    expect(formatCount(9709.6)).toBe('9.710');
    expect(formatCount(19)).toBe('19');
  });
});

describe('unit', () => {
  it('is singular only for 1', () => {
    expect(unit(1, 'land', 'landen')).toBe('land');
    expect(unit(0, 'land', 'landen')).toBe('landen');
    expect(unit(2, 'land', 'landen')).toBe('landen');
  });
});
