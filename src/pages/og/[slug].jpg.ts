import type { APIRoute, GetStaticPaths } from 'astro';
import { HOME } from '../../config';
import { getPhoto } from '../../lib/flickr';
import { miniGlobeSvg } from '../../lib/miniglobe';
import { postCard } from '../../lib/ogcard';
import { cardSubtitle, pickCardVariant } from '../../lib/ogtext';
import { getPosts, type Post } from '../../lib/posts';

/** The share card of each post, `og/<id>.jpg`: what WhatsApp and others show with a link to the post. */
export const getStaticPaths = (async () => {
  const posts = await getPosts();
  return posts.map((post, i) => ({
    params: { slug: post.entry.id },
    props: { post, route: [HOME, ...posts.slice(0, i + 1)] },
  }));
}) satisfies GetStaticPaths;

type Props = { post: Post; route: { lat: number; lng: number }[] };

/** The cover photo's bytes, or nothing when there is no cover or it can't be fetched: the card is then drawn without photo. */
async function coverBytes(post: Post): Promise<Buffer | undefined> {
  if (!post.coverId) return undefined;
  try {
    const variant = pickCardVariant((await getPhoto(post.coverId)).variants);
    if (!variant) return undefined;
    const response = await fetch(variant.src);
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${variant.src}`);
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    console.warn(`[og] Cover ${post.coverId} of ${post.entry.id} not available, card without photo: ${(error as Error).message}`);
    return undefined;
  }
}

export const GET: APIRoute<Props> = async ({ props: { post, route } }) => {
  const { title, place } = post.entry.data;
  const globeSvg = miniGlobeSvg({ route: route.map(({ lat, lng }) => ({ lat, lng })), stop: post, day: post.day });
  const card = await postCard({ title, subtitle: cardSubtitle(post.days, place), globeSvg, photo: await coverBytes(post) }).catch(
    // A photo sharp can't read: still a card, just without it.
    (error: Error) => {
      console.warn(`[og] Card with photo failed for ${post.entry.id}, card without photo: ${error.message}`);
      return postCard({ title, subtitle: cardSubtitle(post.days, place), globeSvg });
    },
  );
  return new Response(new Uint8Array(card), { headers: { 'Content-Type': 'image/jpeg' } });
};
