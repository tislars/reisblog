import { describe, expect, it } from 'vitest';
import { fitView, indicesNear } from './tripview';

const PANAMA = { lat: 8.98, lng: -79.52 };
const CARTAGENA = { lat: 10.39, lng: -75.51 };
const LIMA = { lat: -12.05, lng: -77.04 };
const none = { top: 0, right: 0, bottom: 0, left: 0 };
const opts = { width: 1000, height: 800, padding: none, minZoom: 1, maxZoom: 6 };

describe('fitView', () => {
  it('has nothing to fit without points', () => {
    expect(fitView([], opts)).toBeUndefined();
  });

  it('centres between the points', () => {
    const { center } = fitView([PANAMA, CARTAGENA], { ...opts, maxZoom: 20 })!;
    expect(center[0]).toBeCloseTo(-77.515, 3);
    expect(center[1]).toBeGreaterThan(8.98);
    expect(center[1]).toBeLessThan(10.39);
  });

  it('zooms so the wider side just fits', () => {
    // 4.01° of longitude in 1000 px: 1000 / (4.01 / 360 × 512) = 2^7.45.
    expect(fitView([PANAMA, CARTAGENA], { ...opts, maxZoom: 20 })!.zoom).toBeCloseTo(7.45, 2);
  });

  it('zooms out further with more padding', () => {
    const tight = fitView([PANAMA, CARTAGENA], { ...opts, maxZoom: 20 })!.zoom;
    const padded = fitView([PANAMA, CARTAGENA], { ...opts, maxZoom: 20, padding: { top: 100, right: 250, bottom: 100, left: 250 } })!.zoom;
    expect(padded).toBeCloseTo(tight - 1, 5);
  });

  it('caps the zoom so one city does not open at street level', () => {
    expect(fitView([CARTAGENA], opts)).toEqual({ center: [expect.closeTo(CARTAGENA.lng, 6), expect.closeTo(CARTAGENA.lat, 6)], zoom: 6 });
    expect(fitView([PANAMA, CARTAGENA], opts)!.zoom).toBe(6);
  });

  it('still fits a trip from Panama to Peru on a small phone map', () => {
    const view = fitView([PANAMA, CARTAGENA, LIMA], { width: 375, height: 337, padding: { top: 40, right: 40, bottom: 60, left: 40 }, minZoom: 1, maxZoom: 6 })!;
    expect(view.zoom).toBeGreaterThan(2);
    expect(view.zoom).toBeLessThan(3);
  });

  it('never zooms out past the minimum', () => {
    expect(fitView([{ lat: 60, lng: -150 }, { lat: -50, lng: 20 }], { ...opts, minZoom: 3 })!.zoom).toBe(3);
  });

  it('moves the centre away from the larger padding', () => {
    const even = fitView([CARTAGENA], opts)!;
    const legend = fitView([CARTAGENA], { ...opts, padding: { top: 0, right: 0, bottom: 100, left: 0 } })!;
    // More room taken at the bottom: the camera looks further south, so the point rises on screen.
    expect(legend.center[1]).toBeLessThan(even.center[1]);
    expect(legend.center[0]).toBeCloseTo(even.center[0], 6);
  });

  it('goes the short way across the antimeridian', () => {
    const { center, zoom } = fitView([{ lat: -17, lng: 178 }, { lat: -14, lng: -172 }], { ...opts, maxZoom: 20 })!;
    expect(Math.abs(center[0])).toBeGreaterThan(170);
    expect(zoom).toBeGreaterThan(5);
  });
});

describe('indicesNear', () => {
  it('finds the posts at the spot', () => {
    expect([...indicesNear([PANAMA, CARTAGENA, { lat: 10.4, lng: -75.52 }], CARTAGENA, 10)]).toEqual([1, 2]);
  });

  it('finds nothing without a spot', () => {
    expect(indicesNear([PANAMA], undefined, 10).size).toBe(0);
  });
});
