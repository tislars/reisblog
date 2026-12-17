export const SITE_TITLE = 'Reisblog';
// Shown under the site title on the homepage and used as the meta description.
export const SITE_DESCRIPTION = 'Vier maanden onderweg.';
// Route and markers on the globe; mirrors --accent in global.css.
export const ACCENT = '#ffb547';
// Departure day: day 1 of the trip. Post days and the homepage's "nu · dag N" count from here.
export const TRIP_START = '2026-11-28';
// The trip's time zone for "today" (Panama, Colombia, Ecuador and Peru are all UTC−5, without summer time).
export const TRIP_TIME_ZONE = 'America/Panama';
// The offline notice on the homepage lives in src/data/notice.json (CMS: Instellingen → Offline-melding).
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
