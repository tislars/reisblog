import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori, { type Font } from 'satori';
import sharp from 'sharp';
import { CARD_HEIGHT, CARD_WIDTH, fitTitle } from './ogtext';

/**
 * Share cards (Open Graph images) drawn at build time: a tree of boxes laid out by satori into an SVG
 * (text as outlines, so no fonts are needed after that), turned into a JPEG by sharp. JPEG rather than
 * PNG: a photo card as PNG is over 1 MB, and WhatsApp skips previews of images that large.
 */

// The light "Zand" palette from global.css.
const ZAND = {
  bg: '#f3eee5',
  surface: '#fbf8f3',
  ink: '#2a2119',
  mute: '#6b5f51',
  line: '#e0d6c5',
  accent: '#b5491f',
  lead: '#3a3027',
};
// The night accent (--accent in the dark theme): readable on the dark scrim over a photo.
const GLOW = '#ffb547';

type Style = Record<string, string | number>;
interface El {
  type: string;
  props: { style?: Style; children?: Child | Child[]; [key: string]: unknown };
}
type Child = El | string | null | false;

const box = (style: Style, ...children: Child[]): El => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const text = (style: Style, content: string): El => ({ type: 'div', props: { style, children: content } });
const img = (src: string, width: number, height: number, style: Style = {}): El => ({ type: 'img', props: { src, width, height, style } });

const require = createRequire(import.meta.url);
const fontFile = (pkg: string, file: string) => readFile(require.resolve(`@fontsource/${pkg}/files/${file}.woff`));

async function loadFonts(): Promise<Font[]> {
  const archivo = (weight: 600 | 800) =>
    ['latin', 'latin-ext'].map(async (subset) => ({
      name: 'Archivo',
      weight,
      style: 'normal' as const,
      data: await fontFile('archivo', `archivo-${subset}-${weight}-normal`),
    }));
  const serif = (style: 'normal' | 'italic') =>
    ['latin', 'latin-ext'].map(async (subset) => ({
      name: 'Source Serif 4',
      weight: 400 as const,
      style,
      data: await fontFile('source-serif-4', `source-serif-4-${subset}-400-${style}`),
    }));
  return Promise.all([...archivo(600), ...archivo(800), ...serif('normal'), ...serif('italic')]);
}

// Read once per build: every card uses the same fonts.
let fonts: Promise<Font[]> | undefined;

async function render(tree: El): Promise<Buffer> {
  fonts ??= loadFonts();
  const svg = await satori(tree as Parameters<typeof satori>[0], { width: CARD_WIDTH, height: CARD_HEIGHT, fonts: await fonts });
  return sharp(Buffer.from(svg)).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

const svgUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** A photo cropped to fill the card, as a data URI; sharp picks the crop around the most interesting part. */
async function photoUri(bytes: Buffer): Promise<string> {
  const jpeg = await sharp(bytes).rotate().resize(CARD_WIDTH, CARD_HEIGHT, { fit: 'cover', position: 'attention' }).jpeg({ quality: 90 }).toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
}

const wordmark = (color: string, dot: string) =>
  box(
    { alignItems: 'center', gap: 12 },
    box({ width: 14, height: 14, borderRadius: 7, backgroundColor: dot }),
    text({ fontFamily: 'Archivo', fontWeight: 800, fontSize: 30, letterSpacing: -0.5, color }, 'Reisblog'),
  );

const titleText = (title: string, color: string, extra: Style = {}) => {
  const { text: t, fontSize } = fitTitle(title);
  return text(
    { fontFamily: 'Archivo', fontWeight: 800, fontSize, lineHeight: 1.04, letterSpacing: -fontSize * 0.02, color, lineClamp: 3, ...extra },
    t,
  );
};

export interface PostCard {
  title: string;
  /** `Dag 14 · Cartagena, Colombia`. */
  subtitle: string;
  /** The small route globe (SVG), centred on the post. */
  globeSvg: string;
  /** The cover photo's bytes (JPEG or PNG); without it the card is drawn in the house style. */
  photo?: Buffer;
}

export async function postCard({ title, subtitle, globeSvg, photo }: PostCard): Promise<Buffer> {
  if (photo) {
    const globeSize = 148;
    return render(
      box(
        { width: '100%', height: '100%', position: 'relative', backgroundColor: ZAND.ink },
        img(await photoUri(photo), CARD_WIDTH, CARD_HEIGHT, { position: 'absolute', top: 0, left: 0 }),
        // Scrims: a soft one at the top for the wordmark, a deep one at the bottom for the title.
        box({
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: 200,
          backgroundImage: 'linear-gradient(180deg, rgba(20,14,9,0.55) 0%, rgba(20,14,9,0) 100%)',
        }),
        box({
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: 430,
          backgroundImage: 'linear-gradient(180deg, rgba(20,14,9,0) 0%, rgba(20,14,9,0.6) 45%, rgba(20,14,9,0.9) 100%)',
        }),
        box({ position: 'absolute', top: 44, left: 64 }, wordmark('#ffffff', GLOW)),
        box(
          { position: 'absolute', left: 64, right: 64, bottom: 56, alignItems: 'flex-end', gap: 40 },
          box(
            { flexDirection: 'column', flex: 1, gap: 18 },
            text(
              { fontFamily: 'Archivo', fontWeight: 600, fontSize: 30, color: GLOW, textShadow: '0 1px 8px rgba(0,0,0,0.5)' },
              subtitle,
            ),
            titleText(title, '#ffffff', { textShadow: '0 2px 16px rgba(0,0,0,0.45)' }),
          ),
          box(
            { width: globeSize + 12, height: globeSize + 12, borderRadius: 999, backgroundColor: 'rgba(251,248,243,0.9)', alignItems: 'center', justifyContent: 'center' },
            img(svgUri(globeSvg), globeSize, globeSize),
          ),
        ),
      ),
    );
  }

  // No photo: the paper look of the site, with the route globe large on the right.
  const globeSize = 520;
  return render(
    box(
      { width: '100%', height: '100%', position: 'relative', backgroundColor: ZAND.bg },
      img(svgUri(globeSvg), globeSize, globeSize, { position: 'absolute', top: (CARD_HEIGHT - globeSize) / 2, right: -110 }),
      box(
        { position: 'absolute', top: 0, left: 0, bottom: 0, width: 760, padding: '52px 0 60px 64px', flexDirection: 'column', justifyContent: 'space-between' },
        wordmark(ZAND.ink, ZAND.accent),
        box(
          { flexDirection: 'column', gap: 20 },
          text({ fontFamily: 'Archivo', fontWeight: 600, fontSize: 30, color: ZAND.accent }, subtitle),
          titleText(title, ZAND.ink),
        ),
      ),
    ),
  );
}

export interface HomeCard {
  title: string;
  tagline: string;
  /** E.g. `13 berichten · 1.234 km`. */
  stats: string;
  /** E.g. `Laatste bericht uit Cartagena (dag 14)`. */
  latest?: string;
  globeSvg: string;
}

export async function homeCard({ title, tagline, stats, latest, globeSvg }: HomeCard): Promise<Buffer> {
  const globeSize = 600;
  return render(
    box(
      { width: '100%', height: '100%', position: 'relative', backgroundColor: ZAND.bg },
      img(svgUri(globeSvg), globeSize, globeSize, { position: 'absolute', top: (CARD_HEIGHT - globeSize) / 2, right: -90 }),
      box(
        { position: 'absolute', top: 0, left: 0, bottom: 0, width: 640, padding: '0 0 0 72px', flexDirection: 'column', justifyContent: 'center', gap: 18 },
        box({ width: 64, height: 8, borderRadius: 4, backgroundColor: ZAND.accent, marginBottom: 14 }),
        text({ fontFamily: 'Archivo', fontWeight: 800, fontSize: 112, lineHeight: 1, letterSpacing: -3, color: ZAND.ink }, title),
        text({ fontFamily: 'Source Serif 4', fontStyle: 'italic', fontSize: 44, lineHeight: 1.2, color: ZAND.lead }, tagline),
        box(
          { flexDirection: 'column', gap: 8, marginTop: 30, paddingTop: 26, borderTop: `2px solid ${ZAND.line}` },
          text({ fontFamily: 'Archivo', fontWeight: 600, fontSize: 30, color: ZAND.accent }, stats),
          latest ? text({ fontFamily: 'Source Serif 4', fontSize: 28, color: ZAND.mute }, latest) : null,
        ),
      ),
    ),
  );
}
