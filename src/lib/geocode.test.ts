import { describe, expect, it, vi } from 'vitest';

vi.mock('node:fs/promises', () => ({
  readFile: vi.fn(async () => '{"hanoi": {"lat": 21.03, "lng": 105.85}}'),
  writeFile: vi.fn(async () => undefined),
}));

const { TemporaryLookupError, coordsFor, roundCoords, withRetry } = await import('./geocode');

describe('coordsFor', () => {
  it('uses manual lat/lng over lookup, rounded to ~1 km', async () => {
    const lookup = vi.fn();
    expect(await coordsFor({ place: 'X', lat: 15.87654, lng: 108.33521 }, lookup)).toEqual({ lat: 15.88, lng: 108.34 });
    expect(lookup).not.toHaveBeenCalled();
  });

  it('treats null lat/lng from the CMS as empty', async () => {
    expect(await coordsFor({ place: 'Hanoi', lat: null, lng: null }, vi.fn())).toEqual({ lat: 21.03, lng: 105.85 });
  });

  it('serves cached places case-insensitively without a lookup', async () => {
    const lookup = vi.fn();
    expect(await coordsFor({ place: ' Hanoi ' }, lookup)).toEqual({ lat: 21.03, lng: 105.85 });
    expect(lookup).not.toHaveBeenCalled();
  });

  it('looks up and rounds unknown places', async () => {
    const lookup = vi.fn(async () => ({ lat: 10.776889, lng: 106.700806 }));
    expect(await coordsFor({ place: 'Ho Chi Minh City' }, lookup)).toEqual({ lat: 10.78, lng: 106.7 });
  });

  it('fails the build with a clear message when a place is not found', async () => {
    await expect(coordsFor({ place: 'Nergenshuizen' }, async () => undefined)).rejects.toThrow(/set lat\/lng/);
  });
});

describe('withRetry', () => {
  const noWait = async () => undefined;

  it('tries again after a temporary failure', async () => {
    const fn = vi.fn().mockRejectedValueOnce(new TemporaryLookupError('busy')).mockResolvedValueOnce({ lat: 1, lng: 2 });
    expect(await withRetry(fn, [10, 20], noWait)).toEqual({ lat: 1, lng: 2 });
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('gives up after the last delay', async () => {
    const fn = vi.fn().mockRejectedValue(new TemporaryLookupError('down'));
    await expect(withRetry(fn, [10, 20], noWait)).rejects.toThrow('down');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('does not retry other errors', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('bad request'));
    await expect(withRetry(fn, [10, 20], noWait)).rejects.toThrow('bad request');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('coordsFor with a flaky lookup', () => {
  it('fails with advice when the service stays unreachable', async () => {
    vi.useFakeTimers();
    const lookup = vi.fn().mockRejectedValue(new TemporaryLookupError('down'));
    const result = expect(coordsFor({ place: 'Onbereikbaar' }, lookup)).rejects.toThrow(/try the deploy again later, or set lat\/lng/);
    await vi.runAllTimersAsync();
    await result;
    expect(lookup).toHaveBeenCalledTimes(4);
    vi.useRealTimers();
  });
});

describe('roundCoords', () => {
  it('rounds negative coordinates too', () => {
    expect(roundCoords({ lat: -33.86785, lng: -151.20732 })).toEqual({ lat: -33.87, lng: -151.21 });
  });
});
