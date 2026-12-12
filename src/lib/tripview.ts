/** Where the globe looks when it opens: the stretch of the trip so far, not the whole hemisphere. */

import { distanceKm, type LatLng } from './geo';

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface FitOptions {
  width: number;
  height: number;
  padding: Padding;
  /** Never further out than this, e.g. the whole-globe view. */
  minZoom: number;
  /** Never closer than this, so a trip in one city doesn't open at street level. */
  maxZoom: number;
}

export interface CameraView {
  center: [lng: number, lat: number];
  zoom: number;
}

// MapLibre's world is 512 px wide at zoom 0.
const TILE_SIZE = 512;
const MAX_LATITUDE = 85.051129;

/** Web Mercator x and y in 0..1. */
const mercatorX = (lng: number) => (lng + 180) / 360;
function mercatorY(lat: number) {
  const phi = (Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, lat)) * Math.PI) / 180;
  return (1 - Math.log(Math.tan(Math.PI / 4 + phi / 2)) / Math.PI) / 2;
}
const longitude = (x: number) => x * 360 - 180;
const latitude = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

/**
 * Longitudes as one run without a jump at the antimeridian: if the points sit on both sides of 180°,
 * the western ones get +360 so the bounds go the short way round.
 */
function unwrap(lngs: number[]): number[] {
  const min = Math.min(...lngs);
  const max = Math.max(...lngs);
  if (max - min <= 180) return lngs;
  return lngs.map((lng) => (lng < 0 ? lng + 360 : lng));
}

/**
 * Centre and zoom that fit all points inside the padded map, clamped to [minZoom, maxZoom].
 * Fits in Web Mercator: near the centre of view the globe has the same scale, and away from it the globe
 * only draws things a little smaller, so the points still fit. Undefined without points.
 */
export function fitView(points: LatLng[], { width, height, padding, minZoom, maxZoom }: FitOptions): CameraView | undefined {
  if (!points.length) return undefined;
  const xs = unwrap(points.map((p) => p.lng)).map(mercatorX);
  const ys = points.map((p) => mercatorY(p.lat));
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];

  const room = (size: number, a: number, b: number) => Math.max(1, size - a - b);
  const fit = (span: number, px: number) => (span > 0 ? Math.log2(px / (span * TILE_SIZE)) : Infinity);
  const zoom = Math.max(
    minZoom,
    Math.min(maxZoom, fit(x1 - x0, room(width, padding.left, padding.right)), fit(y1 - y0, room(height, padding.top, padding.bottom))),
  );

  // Shift the centre so the points sit in the middle of the padded area, not of the whole map.
  const world = TILE_SIZE * 2 ** zoom;
  const x = (x0 + x1) / 2 - (padding.left - padding.right) / 2 / world;
  const y = (y0 + y1) / 2 - (padding.top - padding.bottom) / 2 / world;
  let lng = longitude(x);
  if (lng > 180) lng -= 360;
  return { center: [lng, latitude(y)], zoom };
}

/** Indices of the points within `km` of `spot`: the posts under the marker of where we are now. */
export function indicesNear(points: LatLng[], spot: LatLng | undefined, km: number): Set<number> {
  const near = new Set<number>();
  if (!spot) return near;
  points.forEach((p, i) => {
    if (distanceKm(p, spot) <= km) near.add(i);
  });
  return near;
}
