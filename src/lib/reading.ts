import { photoIdsInHtml } from './flickr';

export const WORDS_PER_MINUTE = 200;

export interface ReadingStats {
  /** Minutes to read the text, at least 1. */
  minutes: number;
  /** Flickr photos in the post. */
  photos: number;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Words of the text in rendered post HTML: photos (figures and bare photo links) and markup don't count. */
export function wordCount(html: string): number {
  const text = html
    .replace(/<figure\b[\s\S]*?<\/figure>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (_, name: string) =>
      name.startsWith('#') ? ' ' : (ENTITIES[name.toLowerCase()] ?? ' '),
    )
    .replace(/(?:https?:\/\/|flickr:)\S+/g, ' ');
  return text.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

/** Reading time and photo count of a post, from its rendered HTML as Markdown left it (photos still bare links). */
export function readingStats(html: string): ReadingStats {
  return {
    minutes: Math.max(1, Math.round(wordCount(html) / WORDS_PER_MINUTE)),
    photos: photoIdsInHtml(html).length,
  };
}

/** `5 min lezen · 12 foto's`, `1 min lezen · 1 foto`, or only the reading time without photos. */
export function readingLabel({ minutes, photos }: ReadingStats): string {
  const read = `${minutes} min lezen`;
  if (photos === 0) return read;
  return `${read} · ${photos} ${photos === 1 ? 'foto' : "foto's"}`;
}
