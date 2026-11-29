import { describe, expect, it } from 'vitest';
import { CITY_LABEL_MIN_ZOOM, LABEL_MIN_ZOOM, MAP_THEMES, ROAD_MIN_ZOOM, STATE_LABEL_MIN_ZOOM, globeOutlineRadius, graticule, minZoomFor, northCap, paintFor, zoomForGlobeRadius } from './mapstyle';

describe('minZoomFor', () => {
  it('hides roads and railways until zoomed in to region level', () => {
    expect(minZoomFor({ id: 'highway_motorway_subtle', type: 'line', 'source-layer': 'transportation' })).toBe(ROAD_MIN_ZOOM);
    expect(minZoomFor({ id: 'highway_major_subtle', type: 'line', 'source-layer': 'transportation', minzoom: 6 })).toBe(ROAD_MIN_ZOOM);
  });

  it('keeps a later minzoom the style already sets', () => {
    expect(minZoomFor({ id: 'railway', type: 'line', 'source-layer': 'transportation', minzoom: 13 })).toBe(13);
  });

  it('hides labels on the whole-globe view', () => {
    expect(minZoomFor({ id: 'label_country_1', type: 'symbol', 'source-layer': 'place' })).toBe(LABEL_MIN_ZOOM);
    expect(minZoomFor({ id: 'water_name_point_label', type: 'symbol', 'source-layer': 'water_name' })).toBe(LABEL_MIN_ZOOM);
  });

  it('keeps city and region labels back until zoomed in past a selected post', () => {
    expect(minZoomFor({ id: 'label_city', type: 'symbol', 'source-layer': 'place', minzoom: 3 })).toBe(CITY_LABEL_MIN_ZOOM);
    expect(minZoomFor({ id: 'label_city_capital', type: 'symbol', 'source-layer': 'place', minzoom: 3 })).toBe(CITY_LABEL_MIN_ZOOM);
    expect(minZoomFor({ id: 'label_town', type: 'symbol', 'source-layer': 'place', minzoom: 6 })).toBe(CITY_LABEL_MIN_ZOOM);
    expect(minZoomFor({ id: 'label_village', type: 'symbol', 'source-layer': 'place', minzoom: 9 })).toBe(9);
    expect(minZoomFor({ id: 'label_state', type: 'symbol', 'source-layer': 'place', minzoom: 5 })).toBe(STATE_LABEL_MIN_ZOOM);
  });

  it('leaves other layers alone', () => {
    expect(minZoomFor({ id: 'water', type: 'fill' })).toBeUndefined();
    expect(minZoomFor({ id: 'boundary_country_z0-4', type: 'line', 'source-layer': 'boundary' })).toBeUndefined();
  });
});

describe('paintFor', () => {
  const MAP_COLORS = MAP_THEMES.light;
  it('draws the sea and the land in the land colour', () => {
    expect(paintFor({ id: 'water', type: 'fill', 'source-layer': 'water' }, MAP_COLORS)).toEqual({ 'fill-color': MAP_COLORS.sea });
    expect(paintFor({ id: 'background', type: 'background' }, MAP_COLORS)).toEqual({ 'background-color': MAP_COLORS.land });
    expect(paintFor({ id: 'park', type: 'fill', 'source-layer': 'park' }, MAP_COLORS)).toEqual({ 'fill-color': MAP_COLORS.land });
    expect(paintFor({ id: 'landcover_wood', type: 'fill', 'source-layer': 'landcover' }, MAP_COLORS)).toEqual({ 'fill-color': MAP_COLORS.land });
  });

  it('draws rivers like the sea', () => {
    expect(paintFor({ id: 'waterway', type: 'line', 'source-layer': 'waterway' }, MAP_COLORS)).toEqual({ 'line-color': MAP_COLORS.sea });
  });

  it('draws roads as faint lines with a darker casing', () => {
    expect(paintFor({ id: 'highway_major_inner', type: 'line', 'source-layer': 'transportation' }, MAP_COLORS)).toEqual({ 'line-color': MAP_COLORS.road });
    expect(paintFor({ id: 'highway_major_casing', type: 'line', 'source-layer': 'transportation' }, MAP_COLORS)).toEqual({ 'line-color': MAP_COLORS.roadCasing });
  });

  it('sets labels light on a dark halo, water names muted', () => {
    expect(paintFor({ id: 'label_city', type: 'symbol', 'source-layer': 'place' }, MAP_COLORS)).toEqual({ 'text-color': MAP_COLORS.label, 'text-halo-color': MAP_COLORS.halo });
    expect(paintFor({ id: 'water_name_point_label', type: 'symbol', 'source-layer': 'water_name' }, MAP_COLORS)).toMatchObject({ 'text-color': MAP_COLORS.labelMute });
  });

  it('keeps country borders faint', () => {
    expect(paintFor({ id: 'boundary_2', type: 'line', 'source-layer': 'boundary' }, MAP_COLORS)).toEqual({ 'line-color': MAP_COLORS.boundary, 'line-opacity': 0.6 });
  });

  it('leaves unknown layers alone', () => {
    expect(paintFor({ id: 'hillshade', type: 'hillshade' }, MAP_COLORS)).toBeUndefined();
  });
});

describe('graticule', () => {
  const lines = graticule(10).geometry.coordinates;

  it('has a meridian every 10° and a parallel every 10° between 80°S and 80°N', () => {
    const meridians = lines.filter((l) => l[0][0] === l[1][0]);
    const parallels = lines.filter((l) => l[0][1] === l[1][1]);
    expect(meridians.map((l) => l[0][0])).toEqual([-180, -170, -160, -150, -140, -130, -120, -110, -100, -90, -80, -70, -60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170]);
    expect(parallels.map((l) => l[0][1])).toEqual([-80, -70, -60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60, 70, 80]);
  });

  it('samples every degree so lines follow the curve of the globe', () => {
    const equator = lines.find((l) => l[0][1] === 0 && l[1][1] === 0)!;
    expect(equator).toHaveLength(361);
    expect(equator.at(-1)).toEqual([180, 0]);
  });
});

describe('globeOutlineRadius', () => {
  it('is a bit smaller than the sphere radius because of perspective', () => {
    // Zoom 1 at the equator: sphere radius 1024 / 2π ≈ 163px; the camera is 1.5 × 800px from the surface.
    expect(globeOutlineRadius(1, 0, 800)).toBeCloseTo(144.5, 0);
  });

  it('doubles roughly with each zoom level', () => {
    const ratio = globeOutlineRadius(2, 0, 800) / globeOutlineRadius(1, 0, 800);
    expect(ratio).toBeGreaterThan(1.8);
    expect(ratio).toBeLessThan(2);
  });

  it('grows away from the equator, as MapLibre keeps the scale at the centre', () => {
    expect(globeOutlineRadius(1, 60, 800)).toBeGreaterThan(globeOutlineRadius(1, 0, 800) * 1.8);
  });
});

describe('zoomForGlobeRadius', () => {
  it('finds the zoom that gives the globe the wanted size', () => {
    const zoom = zoomForGlobeRadius(300, 10, 700);
    expect(globeOutlineRadius(zoom, 10, 700)).toBeCloseTo(300, 3);
  });

  it('zooms out for a smaller globe', () => {
    expect(zoomForGlobeRadius(120, 10, 300)).toBeLessThan(zoomForGlobeRadius(300, 10, 700));
  });
});

describe('northCap', () => {
  it('is a closed band from 84°N to just past the edge of the tiles', () => {
    const [ring] = northCap().geometry.coordinates;
    expect(ring[0]).toEqual(ring.at(-1));
    const lats = ring.map(([, lat]) => lat);
    expect(Math.min(...lats)).toBe(84);
    expect(Math.max(...lats)).toBeGreaterThan(85.0511);
  });
});
