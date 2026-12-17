export const SITE_TITLE = 'Reisblog';
// Shown under the site title on the homepage and used as the meta description.
export const SITE_DESCRIPTION = 'Vier maanden onderweg.';
// Route and markers on the globe; mirrors --accent in global.css.
export const ACCENT = '#ffb547';
// Departure day: day 1 of the trip. Post days and the homepage's "nu · dag N" count from here.
export const TRIP_START = '2026-11-28';
// The trip's time zone for "today" (Panama, Colombia, Ecuador and Peru are all UTC−5, without summer time).
export const TRIP_TIME_ZONE = 'America/Panama';
// A short notice on the homepage while no new posts can come, e.g. offline at sea. Shown from `from` up to and
// including `until` (dates in the trip's time zone), and gone as soon as there is a post dated on or after `from`.
// Set to null to switch it off.
export const NOTICE: { text: string; from: string; until: string } | null = {
  text: 'Op zee langs de San Blas-eilanden, op weg naar Colombia. Rond dag 11 zijn we weer online.',
  from: '2026-12-03',
  until: '2026-12-08',
};
// Rough length of the trip in days, shown as 'dag 6 van ±120' on posts.
export const TRIP_DAYS = 120;
// The countries of the trip in travel order, shown as 'land 2 van 4' on the homepage. A place in another country shows nothing.
export const TRIP_COUNTRIES = ['Panama', 'Colombia', 'Ecuador', 'Peru'];
export const HOME = { name: 'Nederland', lat: 52.37, lng: 4.9 };
export const REPO_URL = 'https://github.com/tislars/reisblog';

// Fill in to enable: '<code>' for <code>.goatcounter.com, and the signup page of the RSS-to-email service.
export const GOATCOUNTER_CODE = 'tislars';
export const SUBSCRIBE_URL = '';

// Likes under posts: the address of the Cloudflare Worker in worker/ (see worker/README.md), e.g.
// 'https://reisblog-likes.<account>.workers.dev'. Empty = no like button.
export const LIKES_API = 'https://reisblog-likes.larsh1991.workers.dev';

// Comments and reactions via Giscus (GitHub Discussions). Fill in all four from https://giscus.app to enable.
export const GISCUS = {
  repo: '', // e.g. 'tislars/tislars.github.io' (public, with Discussions on and the giscus app installed)
  repoId: '',
  category: '', // e.g. 'Reacties'
  categoryId: '',
};
