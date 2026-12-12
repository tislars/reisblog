import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type FillLayerSpecification, type GeoJSONSource, type LngLatLike, type MapLayerMouseEvent } from 'maplibre-gl';
// MapLibre looks for its worker next to its own module, which no longer exists once bundled.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { distanceKm } from '../lib/geo';
import { currentTheme, type Theme } from './theme';
import { MAP_THEMES, type MapColors, globeOutlineRadius, graticule, minZoomFor, northCap, paintFor, zoomForGlobeRadius } from '../lib/mapstyle';
import { type CameraView, fitView, indicesNear } from '../lib/tripview';

interface GlobePost {
  url: string;
  title: string;
  place: string;
  placeName: string;
  day: number;
  lat: number;
  lng: number;
}

interface GlobeData {
  posts: GlobePost[];
  home: { name: string; lat: number; lng: number };
  /** Where we are now, filled in by hand while there is no post from there yet. */
  live?: { placeName: string; lat: number; lng: number };
}

interface View {
  center: [number, number];
  zoom: number;
}

type PaintName = Parameters<MapLibreMap['setPaintProperty']>[1];

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const MIN_ZOOM = 1;
// Share of the map's shorter side the globe's radius takes on arrival, as in the design.
const GLOBE_FIT = 0.43;
// Close enough that neighbouring posts come apart from their cluster.
const POST_ZOOM = 6;
// City level: closer than this the line-drawn style has little left to show.
const MAX_ZOOM = 12;
const VIEW_KEY = 'globe-view';
// Room around the trip in the opening view, as a share of the map's shorter side.
const TRIP_PADDING = 0.18;
// Posts this close to the marker of where we are now stay out of the clusters, which would hide behind it.
const NOW_SPOT_KM = 10;
// About 70° of arc from the centre of view: beyond this a point sits close to or behind the globe's edge.
const FAR_SIDE_KM = 7800;


const lngLat = (p: { lat: number; lng: number }): LngLatLike => [p.lng, p.lat];

function readView(): View | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}

function writeView(map: MapLibreMap) {
  const { lng, lat } = map.getCenter();
  try {
    sessionStorage.setItem(VIEW_KEY, JSON.stringify({ center: [lng, lat], zoom: map.getZoom() }));
  } catch {
    /* storage unavailable: the globe just starts at the latest post */
  }
}

/** Hides base-map detail until zoomed in, and adds the graticule and coastline. Colours come from recolor(). */
function restyle(map: MapLibreMap) {
  for (const layer of map.getStyle().layers) {
    const minzoom = minZoomFor(layer as Parameters<typeof minZoomFor>[0]);
    if (minzoom !== undefined) map.setLayerZoomRange(layer.id, minzoom, layer.maxzoom ?? 24);
  }

  // Graticule and coastline above all area fills, below roads and labels. OpenFreeMap has no
  // coastline layer, so outline the water polygons instead. (The land is the background, so the grid can't stop at the coast.)
  const layers = map.getStyle().layers;
  const water = layers.find((l) => l.id === 'water') as FillLayerSpecification | undefined;
  const lastFill = layers.findLastIndex((l) => l.type === 'fill' && l['source-layer'] !== 'building');
  const above = layers[lastFill + 1]?.id;
  map.addSource('graticule', { type: 'geojson', data: graticule() });
  map.addLayer({ id: 'graticule', type: 'line', source: 'graticule', paint: { 'line-width': 0.6 } }, above);
  map.addLayer({ id: 'coast', type: 'line', source: water?.source ?? 'openmaptiles', 'source-layer': 'water', filter: water?.filter, paint: { 'line-width': 0.7 } }, above);
  map.addSource('north-cap', { type: 'geojson', data: northCap() });
  map.addLayer({ id: 'north-cap', type: 'fill', source: 'north-cap' }, above);
}

/** Paints the base map and the route layers in the palette of the current theme; runs again when the theme changes. */
function recolor(map: MapLibreMap, c: MapColors) {
  const custom: Record<string, Record<string, string>> = {
    graticule: { 'line-color': c.graticule },
    coast: { 'line-color': c.coast },
    'north-cap': { 'fill-color': c.sea },
    route: { 'line-color': c.route },
    'route-live': { 'line-color': c.route },
    clusters: { 'circle-color': c.sea, 'circle-stroke-color': c.route },
    'cluster-count': { 'text-color': c.label },
    points: { 'circle-color': c.sea, 'circle-stroke-color': c.route },
    focus: { 'circle-color': c.route, 'circle-stroke-color': c.sea },
  };
  for (const layer of map.getStyle().layers) {
    const paint = custom[layer.id] ?? paintFor(layer as Parameters<typeof paintFor>[0], c);
    for (const [property, value] of Object.entries(paint ?? {})) map.setPaintProperty(layer.id, property as PaintName, value);
  }
}

/** The edge of the globe as an ink circle; MapLibre has no layer for it, so it is an element sized to match. */
function addRim(map: MapLibreMap) {
  const rim = document.createElement('div');
  rim.className = 'globe-rim';
  rim.setAttribute('aria-hidden', 'true');
  map.getCanvasContainer().after(rim);
  const update = () => {
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    const r = globeOutlineRadius(map.getZoom(), map.getCenter().lat, height);
    // Once zoomed in past the screen corners the edge is out of view; skip giant elements.
    rim.hidden = r > Math.hypot(width, height);
    rim.style.width = rim.style.height = `${2 * r}px`;
  };
  map.on('move', update);
  map.on('resize', update);
  update();
}

// Invisible hit areas per post source, so small markers are tappable on phones.
const HIT_LAYERS = [
  ['points-hit', 'posts'],
  ['points-now-hit', 'posts-now'],
] as const;

/** Where we are now: the live location if filled in, else the latest post. */
const nowOf = ({ posts, live }: GlobeData) => live ?? posts.at(-1);

/**
 * The opening view: all posts and the live location (not home), padded and clear of the legend. No closer than a
 * selected post and no further out than the whole globe. Undefined before the first post.
 */
function tripView(container: HTMLElement, data: GlobeData): CameraView | undefined {
  const points = [...data.posts, ...(data.live ? [data.live] : [])];
  const { clientWidth: width, clientHeight: height } = container;
  const pad = Math.max(40, Math.round(TRIP_PADDING * Math.min(width, height)));
  const legend = container.closest('.map')?.querySelector('.legend')?.getBoundingClientRect();
  const legendRoom = legend?.height ? container.getBoundingClientRect().bottom - legend.top + 8 : 0;
  const lat = points.length ? points.reduce((sum, p) => sum + p.lat, 0) / points.length : 0;
  const minZoom = Math.max(MIN_ZOOM, zoomForGlobeRadius(GLOBE_FIT * Math.min(width, height), lat, height));
  return fitView(points, { width, height, padding: { top: pad, right: pad, bottom: Math.max(pad, legendRoom), left: pad }, minZoom, maxZoom: POST_ZOOM });
}

function addLayers(map: MapLibreMap, data: GlobeData) {
  const { posts, home, live } = data;
  map.addSource('route', {
    type: 'geojson',
    data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [home, ...posts].map((p) => [p.lng, p.lat]) } },
  });
  // From the latest post to where we are now: dashed, as no post covers that stretch yet.
  if (live) {
    const from = posts.at(-1) ?? home;
    map.addSource('route-live', {
      type: 'geojson',
      data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [from, live].map((p) => [p.lng, p.lat]) } },
    });
    map.addLayer({ id: 'route-live', type: 'line', source: 'route-live', layout: { 'line-cap': 'round' }, paint: { 'line-width': 1.8, 'line-dasharray': [1, 2.2] } });
  }
  // The posts under the "now" marker get their own unclustered source: a cluster there would hide its count behind the marker.
  const atNow = indicesNear(posts, nowOf(data), NOW_SPOT_KM);
  const features = (keep: (i: number) => boolean): GeoJSON.FeatureCollection => ({
    type: 'FeatureCollection',
    features: posts.flatMap((p, i) => (keep(i) ? [{ type: 'Feature' as const, properties: { i }, geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] } }] : [])),
  });
  map.addSource('posts', { type: 'geojson', cluster: true, clusterRadius: 28, clusterMaxZoom: 7, data: features((i) => !atNow.has(i)) });
  map.addSource('posts-now', { type: 'geojson', data: features((i) => atNow.has(i)) });

  map.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': 1.8 } });
  map.addLayer({
    id: 'clusters',
    type: 'circle',
    source: 'posts',
    filter: ['has', 'point_count'],
    paint: { 'circle-radius': 14, 'circle-stroke-width': 1.6 },
  });
  map.addLayer({
    id: 'cluster-count',
    type: 'symbol',
    source: 'posts',
    filter: ['has', 'point_count'],
    layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Regular'], 'text-size': 13 },
      });
  map.addLayer({
    id: 'points',
    type: 'circle',
    source: 'posts',
    filter: ['!', ['has', 'point_count']],
    paint: { 'circle-radius': 5, 'circle-stroke-width': 1.8 },
  });
  // The post under the pointer or keyboard focus in the list; unclustered so it shows at any zoom.
  map.addSource('focus', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({
    id: 'focus',
    type: 'circle',
    source: 'focus',
    paint: { 'circle-radius': 7, 'circle-stroke-width': 2 },
  });
  // Invisible, finger-sized hit areas so small markers are tappable on phones; the "now" marker itself lets taps through.
  for (const [id, source] of HIT_LAYERS) {
    map.addLayer({
      id,
      type: 'circle',
      source,
      filter: ['!', ['has', 'point_count']],
      paint: { 'circle-radius': 20, 'circle-opacity': 0 },
    });
  }
}


/**
 * The list of days: a tap opens a day in place (photo and a "read" button) instead of leaving the page,
 * and the globe turns to it. Works before the map has loaded; the map subscribes through `onSelect`.
 */
function createList(posts: GlobePost[]) {
  const items = new Map<string, HTMLElement>();
  document.querySelectorAll<HTMLElement>('.day[data-post]').forEach((li) => items.set(li.dataset.post!, li));
  const listeners: ((post: GlobePost | undefined) => void)[] = [];
  let current: string | undefined;

  const setOpen = (li: HTMLElement, open: boolean) => {
    li.classList.toggle('is-open', open);
    li.querySelector('.row')?.setAttribute('aria-expanded', String(open));
    const panel = li.querySelector<HTMLElement>('.open');
    if (!panel) return;
    panel.hidden = !open;
    // Load the larger photo only once a day is opened.
    const img = panel.querySelector<HTMLImageElement>('img[data-src]');
    if (open && img) {
      img.srcset = img.dataset.srcset ?? '';
      img.src = img.dataset.src!;
      img.removeAttribute('data-src');
    }
  };

  const select = (url: string | undefined, { reveal = false } = {}) => {
    if (url === current) url = undefined;
    if (current) setOpen(items.get(current)!, false);
    current = url;
    const li = url ? items.get(url) : undefined;
    if (li) {
      setOpen(li, true);
      // Only as far as needed to show the opened day below the globe; never a jump to the top.
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => li.scrollIntoView({ block: reveal ? 'start' : 'nearest', behavior: smooth ? 'smooth' : 'auto' }));
    }
    const post = posts.find((p) => p.url === current);
    listeners.forEach((fn) => fn(post));
  };

  document.querySelectorAll<HTMLAnchorElement>('.row[data-post]').forEach((row) => {
    row.addEventListener('click', (e) => {
      // Modified clicks keep their new-tab/window behaviour.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      select(row.dataset.post);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && current) {
      const row = items.get(current)?.querySelector<HTMLElement>('.row');
      select(undefined);
      row?.focus({ preventScroll: true });
    }
  });

  return {
    select,
    /** Select from the globe: open the day and scroll the list to it. */
    reveal: (url: string) => (url === current ? undefined : select(url, { reveal: true })),
    onSelect: (fn: (post: GlobePost | undefined) => void) => listeners.push(fn),
    get current() {
      return posts.find((p) => p.url === current);
    },
    byIndex: (i: number) => posts[i],
  };
}

type List = ReturnType<typeof createList>;

/** The selected day as a marker with its name, so the globe shows where the tapped day was. */
function bindSelection(map: MapLibreMap, list: List) {
  const el = document.createElement('div');
  el.className = 'marker-selected';
  const label = document.createElement('span');
  el.append(label);
  const marker = new Marker({ element: el, opacityWhenCovered: 0 });

  const show = (post: GlobePost | undefined) => {
    if (!post) {
      marker.remove();
      return;
    }
    label.textContent = post.placeName;
    marker.setLngLat(lngLat(post)).addTo(map);
    map.flyTo({ center: lngLat(post), zoom: Math.max(map.getZoom(), POST_ZOOM), duration: 1200 }, { fromList: true });
  };
  list.onSelect(show);
  if (list.current) show(list.current);
}

/** Hovering a row on a desktop marks its post on the globe, turning towards it if it is out of view. */
function bindHover(map: MapLibreMap, data: GlobeData, list: List) {
  const source = map.getSource<GeoJSONSource>('focus')!;
  let marked: string | undefined;

  // A post on the far side of the globe or off-screen would light up unseen.
  const inView = (post: GlobePost) => {
    const { lng, lat } = map.getCenter();
    if (distanceKm({ lat, lng }, post) > FAR_SIDE_KM) return false;
    const { x, y } = map.project(lngLat(post));
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    return x >= 0 && y >= 0 && x <= width && y <= height;
  };

  const mark = (url?: string) => {
    if (url === marked) return;
    document.querySelector('.day.is-marked')?.classList.remove('is-marked');
    marked = url;
    const post = data.posts.find((p) => p.url === url);
    // Not while a day is open: the globe stays on the day the reader chose.
    if (post && !list.current && !inView(post)) map.easeTo({ center: lngLat(post), duration: 600 }, { fromList: true });
    source.setData({
      type: 'FeatureCollection',
      features: post ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [post.lng, post.lat] } }] : [],
    });
  };

  const row = (el: EventTarget | null) => (el instanceof Element ? el.closest<HTMLElement>('.row[data-post]') : null);
  // Touch screens fire mouseover on tap; marking there would only flash before the selection takes over.
  const hover = matchMedia('(hover: hover)').matches;
  document.querySelectorAll('.days nav').forEach((nav) => {
    if (hover) {
      nav.addEventListener('mouseover', (e) => mark(row(e.target)?.dataset.post));
      nav.addEventListener('mouseleave', () => mark(row(document.activeElement)?.dataset.post));
    }
    nav.addEventListener('focusin', (e) => mark(row(e.target)?.dataset.post));
    nav.addEventListener('focusout', (e) => mark(row((e as FocusEvent).relatedTarget)?.dataset.post));
  });
}

/** The "now" card above the list turns the globe to the live location and closes an open day. */
function bindLive(map: MapLibreMap, { live }: GlobeData, list: List) {
  if (!live) return;
  document.querySelector('[data-live]')?.addEventListener('click', () => {
    if (list.current) list.select(undefined);
    map.flyTo({ center: lngLat(live), zoom: Math.max(map.getZoom(), POST_ZOOM), duration: 1200 }, { fromList: true });
  });
}

function bindEvents(map: MapLibreMap, list: List) {
  for (const [layer] of HIT_LAYERS) {
    map.on('click', layer, (e: MapLayerMouseEvent) => {
      list.reveal(list.byIndex(e.features![0].properties.i).url);
    });
  }

  // A cluster zooms in until its posts come apart.
  map.on('click', 'clusters', async (e: MapLayerMouseEvent) => {
    const feature = e.features![0];
    const zoom = await map.getSource<GeoJSONSource>('posts')!.getClusterExpansionZoom(feature.properties.cluster_id);
    map.easeTo({ center: (feature.geometry as GeoJSON.Point).coordinates as [number, number], zoom: Math.min(zoom + 0.5, MAX_ZOOM) });
  });

  for (const layer of ['points-hit', 'points-now-hit', 'clusters']) {
    map.on('mouseenter', layer, () => (map.getCanvas().style.cursor = 'pointer'));
    map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = ''));
  }

  map.on('moveend', (e) => {
    if (!(e as { fromList?: boolean }).fromList) writeView(map);
  });
}

export function initGlobe() {
  const data = JSON.parse(document.getElementById('globe-data')!.textContent!) as GlobeData;
  const list = createList(data.posts);
  // Back from a post (?post=…): open that day in the list again.
  const requested = data.posts.find((p) => p.url === new URLSearchParams(location.search).get('post'));
  if (requested) list.reveal(requested.url);
  if (!document.getElementById('globe')) return;

  setWorkerUrl(workerUrl);
  const focus = requested ?? data.live ?? data.posts.at(-1) ?? data.home;
  const saved = requested ? readView() : undefined;
  // Without a day to show, open on the stretch of the trip so far, flying in from the whole globe.
  const trip = requested ? undefined : tripView(document.getElementById('globe')!, data);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const map = new MapLibreMap({
    container: 'globe',
    style: STYLE_URL,
    center: saved?.center ?? trip?.center ?? lngLat(focus),
    zoom: saved?.zoom ?? (trip && still ? trip.zoom : MIN_ZOOM),
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    maxPitch: 0, // the rim assumes a straight-down view
    attributionControl: { compact: true },
  });
  // Tame the spin after a flick; defaults are maxSpeed 1400, deceleration 2500.
  map.dragPan.enable({ maxSpeed: 500, deceleration: 4000 });
  // Zoom buttons only for a mouse: on touch screens pinching does it, and the buttons crowd the small map.
  if (!matchMedia('(pointer: coarse)').matches) map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');

  map.on('style.load', () => {
    map.setProjection({ type: 'globe' });
    restyle(map);
    recolor(map, MAP_THEMES[currentTheme()]);
  });

  map.on('load', () => {
    // The compact attribution starts expanded and then covers the legend; start it collapsed (the ⓘ stays).
    const attrib = map.getContainer().querySelector('.maplibregl-ctrl-attrib');
    attrib?.classList.remove('maplibregl-compact-show');
    attrib?.removeAttribute('open');
    addLayers(map, data);
    recolor(map, MAP_THEMES[currentTheme()]);
    window.addEventListener('themechange', (e) => recolor(map, MAP_THEMES[(e as CustomEvent<Theme>).detail]));
    addRim(map);
    map.getContainer().closest('.map')?.classList.add('ready');
    bindEvents(map, list);
    bindHover(map, data, list);
    // The pulsing dot marks where we are now: the live location if filled in, else the latest post.
    const now = nowOf(data);
    if (now) {
      const el = document.createElement('div');
      el.className = data.live ? 'marker-latest marker-live' : 'marker-latest';
      el.setAttribute('aria-hidden', 'true');
      if (data.live) {
        const label = document.createElement('span');
        label.textContent = `nu · ${data.live.placeName}`;
        el.append(label);
      }
      new Marker({ element: el, opacityWhenCovered: 0 }).setLngLat(lngLat(now)).addTo(map);
    }
    bindSelection(map, list);
    bindLive(map, data, list);
    // An open day (back from a post) or a remembered view decides where the globe looks; otherwise fly in.
    if (list.current || saved) return;
    if (trip) {
      if (!still) map.flyTo({ ...trip, duration: 3000 }, { fromList: true });
      return;
    }
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    const arrival = Math.max(MIN_ZOOM, zoomForGlobeRadius(GLOBE_FIT * Math.min(width, height), focus.lat, height));
    map.flyTo({ center: lngLat(focus), zoom: arrival, duration: 3000 }, { fromList: true });
  });
}
