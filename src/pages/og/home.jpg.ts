import type { APIRoute } from 'astro';
import { HOME, SITE_DESCRIPTION, SITE_TITLE } from '../../config';
import { formatKm, routeKm } from '../../lib/geo';
import { miniGlobeSvg } from '../../lib/miniglobe';
import { homeCard } from '../../lib/ogcard';
import { getPosts, placeName } from '../../lib/posts';

/**
 * The share card of the homepage. The site is only rebuilt on a push, so it shows what the posts say
 * (how many, how far, the latest place) and nothing that depends on today's date.
 */
export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const latest = posts.at(-1);
  const count = `${posts.length} ${posts.length === 1 ? 'bericht' : 'berichten'}`;
  const card = await homeCard({
    title: SITE_TITLE,
    tagline: SITE_DESCRIPTION,
    stats: posts.length ? `${count} · ${formatKm(routeKm([HOME, ...posts]))} km` : 'Binnenkort het eerste bericht',
    latest: latest && `Laatste bericht uit ${placeName(latest.entry.data.place)} (dag ${latest.days})`,
    globeSvg: miniGlobeSvg({
      route: [HOME, ...posts].map(({ lat, lng }) => ({ lat, lng })),
      stop: latest ?? HOME,
      day: latest?.day ?? 0,
    }),
  });
  return new Response(new Uint8Array(card), { headers: { 'Content-Type': 'image/jpeg' } });
};
