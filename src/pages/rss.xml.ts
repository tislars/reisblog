import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE_DESCRIPTION, SITE_TITLE } from '../config';
import { absolutizeUrls, countryOf, feedTeaserHtml, htmlToText, imageType, mediaContentXml, type FeedCover } from '../lib/feed';
import { getPhoto } from '../lib/flickr';
import { escapeHtml, splitLead } from '../lib/html';
import { formatDate, getPosts, withBase, type Post } from '../lib/posts';

// Each item is a teaser for the site (cover, day line, lead and a link), ready for an RSS-to-email service.
export async function GET(context: APIContext) {
  const site = new URL(import.meta.env.BASE_URL, context.site);
  const abs = (path: string) => new URL(path, site).href;
  // getPosts() returns a fresh array, oldest first; copy anyway so nothing shared is reversed in place.
  const posts = [...(await getPosts())].reverse();

  const items = await Promise.all(posts.map(async (post) => item(post, abs)));
  const feedUrl = abs(withBase('rss.xml'));

  return rss({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    site,
    xmlns: { atom: 'http://www.w3.org/2005/Atom', media: 'http://search.yahoo.com/mrss/' },
    customData: [
      '<language>nl</language>',
      `<atom:link href="${escapeHtml(feedUrl)}" rel="self" type="application/rss+xml"/>`,
      `<image><url>${escapeHtml(abs(withBase('apple-touch-icon.png')))}</url><title>${escapeHtml(SITE_TITLE)}</title><link>${escapeHtml(site.href)}</link></image>`,
    ].join(''),
    items,
  });
}

async function item(post: Post, abs: (path: string) => string) {
  const { title, date, endDate, place } = post.entry.data;
  const url = abs(post.url);
  const { lead } = splitLead(post.entry.rendered?.html ?? '');
  const meta = `Dag ${post.days} · ${place} · ${formatDate(date, endDate)}`;
  const photo = post.coverId ? await getPhoto(post.coverId) : undefined;
  // The 800px size: sharp enough for a mail column, light enough to load.
  const cover: FeedCover | undefined = photo && { src: photo.thumb.src, width: photo.thumb.width, height: photo.thumb.height, alt: photo.alt };
  const country = countryOf(place);
  return {
    title,
    link: url,
    pubDate: date,
    description: htmlToText(lead) || meta,
    content: feedTeaserHtml({ url, meta, leadHtml: absolutizeUrls(lead, abs('/')), cover }),
    categories: country ? [country] : undefined,
    // Length unknown without downloading the photo; 0 is the RSS Advisory Board's advice for that case.
    enclosure: cover && { url: cover.src, length: 0, type: imageType(cover.src) },
    customData: cover && mediaContentXml(cover),
  };
}
