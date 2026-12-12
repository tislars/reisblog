import type { PhotoSize } from './flickr';

/** Size of the share card (Open Graph image): WhatsApp, Facebook and others crop to about 1.91:1. */
export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

/**
 * The photo variant to put on a card: the smallest one that still covers `width` × `height`
 * (so it stays sharp without downloading the 2048px original), else the largest there is.
 */
export function pickCardVariant(variants: PhotoSize[], width = CARD_WIDTH, height = CARD_HEIGHT): PhotoSize | undefined {
  const byArea = variants.toSorted((a, b) => a.width * a.height - b.width * b.height);
  return byArea.find((v) => v.width >= width && v.height >= height) ?? byArea.at(-1);
}

/** `text` cut at a word boundary to at most `max` characters, with an ellipsis when cut. */
export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const atWord = cut.lastIndexOf(' ');
  return `${(atWord > max * 0.6 ? cut.slice(0, atWord) : cut).replace(/[\s.,;:!?–—-]+$/, '')}…`;
}

// Font sizes by title length: short titles big, long ones smaller so they fit in at most three lines.
const TITLE_STEPS = [
  { upTo: 22, size: 88 },
  { upTo: 40, size: 76 },
  { upTo: 64, size: 64 },
] as const;
const LONG_TITLE_SIZE = 54;
export const MAX_TITLE_LENGTH = 72;

/** The title as shown on a card, and its font size in px. */
export function fitTitle(title: string): { text: string; fontSize: number } {
  const text = truncate(title, MAX_TITLE_LENGTH);
  const fontSize = TITLE_STEPS.find((s) => text.length <= s.upTo)?.size ?? LONG_TITLE_SIZE;
  return { text, fontSize };
}

/** `Dag 14 · Cartagena, Colombia`. */
export const cardSubtitle = (days: string, place: string) => `Dag ${days} · ${place}`;
