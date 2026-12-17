import { escapeHtml } from './html';

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Plain text of an HTML fragment: tags stripped, entities decoded, whitespace collapsed. */
export function htmlToText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (entity, hex: string, dec: string, name: string) => {
      if (hex) return String.fromCodePoint(parseInt(hex, 16));
      if (dec) return String.fromCodePoint(parseInt(dec, 10));
      return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/** Makes root-relative `href` and `src` attributes absolute, for HTML that is read outside the site (feed, mail). */
export function absolutizeUrls(html: string, site: string | URL): string {
  return html.replace(/\b(href|src)="(\/(?!\/)[^"]*)"/g, (_, attr: string, path: string) => `${attr}="${new URL(path, site).href}"`);
}

/** The country of a `Stad, Land` place, or undefined without a comma. */
export function countryOf(place: string): string | undefined {
  const parts = place.split(',');
  return parts.length > 1 ? parts.at(-1)!.trim() || undefined : undefined;
}

export interface FeedCover {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface FeedTeaser {
  /** Absolute URL of the post. */
  url: string;
  /** Short line above the lead, e.g. `Dag 19 · Minca, Colombia · 16 december 2026`. */
  meta: string;
  /** The lead as HTML (absolute URLs), or empty. */
  leadHtml: string;
  cover?: FeedCover;
}

/**
 * The `content:encoded` of a feed item: a teaser that lures to the site (cover, day line, lead, link), not the
 * whole post. Plain inline HTML, so mail services that turn the feed into a newsletter render it as-is.
 */
export function feedTeaserHtml({ url, meta, leadHtml, cover }: FeedTeaser): string {
  const href = escapeHtml(url);
  const parts: string[] = [];
  if (cover) {
    parts.push(
      `<p><a href="${href}"><img src="${escapeHtml(cover.src)}" width="${cover.width}" height="${cover.height}" alt="${escapeHtml(cover.alt)}" style="max-width:100%;height:auto"></a></p>`,
    );
  }
  parts.push(`<p><small>${escapeHtml(meta)}</small></p>`);
  if (leadHtml) parts.push(`<p>${leadHtml}</p>`);
  parts.push(`<p><a href="${href}">Lees verder op de site →</a></p>`);
  return parts.join('\n');
}

/** `<media:content>` for an image (namespace http://search.yahoo.com/mrss/), as `customData` for an item. */
export function mediaContentXml(cover: FeedCover): string {
  return `<media:content url="${escapeHtml(cover.src)}" medium="image" type="${imageType(cover.src)}" width="${cover.width}" height="${cover.height}"><media:description type="plain">${escapeHtml(cover.alt)}</media:description></media:content>`;
}

/** MIME type of an image from its file extension; Flickr serves JPEG. */
export function imageType(src: string): string {
  const ext = new URL(src).pathname.match(/\.(\w+)$/)?.[1]?.toLowerCase();
  return ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
}

/** Shortens plain text to at most `max` characters at a word boundary, with an ellipsis when cut. */
export function clipText(text: string, max = 155): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.–-]+$/, '')}…`;
}
