import type { APIRoute, GetStaticPaths } from 'astro';
import { HOME } from '../../../config';
import { conceptToken, placeAmong } from '../../../lib/concept';
import { miniGlobeSvg } from '../../../lib/miniglobe';
import { getDrafts, getPosts, type Post } from '../../../lib/posts';

/** The small globes of a concept, `globe.svg` and `globe-dark.svg` next to it: the route up to the draft. */
export const getStaticPaths = (async () => {
  const published = (await getPosts()).filter((p) => !p.entry.data.draft);
  return (await getDrafts()).flatMap((post) => {
    const { before } = placeAmong(published.map((p) => ({ ...p, date: p.entry.data.date })), post.entry.data.date);
    return (['light', 'dark'] as const).map((theme) => ({
      params: { token: conceptToken(post.slug), globe: theme === 'dark' ? 'globe-dark' : 'globe' },
      props: { post, theme, route: [HOME, ...before, post] },
    }));
  });
}) satisfies GetStaticPaths;

type Props = { post: Post; theme: 'light' | 'dark'; route: { lat: number; lng: number }[] };

export const GET: APIRoute<Props> = ({ props: { post, theme, route } }) =>
  new Response(miniGlobeSvg({ route: route.map(({ lat, lng }) => ({ lat, lng })), stop: post, day: post.day, theme }), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
