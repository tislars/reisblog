import type { APIRoute, GetStaticPaths } from 'astro';
import { HOME } from '../../config';
import { miniGlobeSvg } from '../../lib/miniglobe';
import { getPosts, type Post } from '../../lib/posts';

/** A small globe per post and theme, centred on that post: `<id>.svg` (light) and `<id>-dark.svg`. */
export const getStaticPaths = (async () => {
  const posts = await getPosts();
  // The route up to and including this stop: the globe shows how the reader got there, not what comes after.
  return posts.flatMap((post, i) =>
    (['light', 'dark'] as const).map((theme) => ({
      params: { slug: theme === 'dark' ? `${post.entry.id}-dark` : post.entry.id },
      props: { post, theme, route: [HOME, ...posts.slice(0, i + 1)] },
    })),
  );
}) satisfies GetStaticPaths;

type Props = { post: Post; theme: 'light' | 'dark'; route: { lat: number; lng: number }[] };

export const GET: APIRoute<Props> = ({ props: { post, theme, route } }) =>
  new Response(miniGlobeSvg({ route: route.map(({ lat, lng }) => ({ lat, lng })), stop: post, day: post.day, theme }), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
