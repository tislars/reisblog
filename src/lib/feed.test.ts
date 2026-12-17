import { describe, expect, it } from 'vitest';
import { absolutizeUrls, clipText, countryOf, feedTeaserHtml, htmlToText, imageType, mediaContentXml } from './feed';

describe('htmlToText', () => {
  it('strips tags, decodes entities and collapses whitespace', () => {
    expect(htmlToText('Rum &#x26; <em>cola</em>,\n&quot;I&#39;m all in&quot; &amp; zo &hellip;')).toBe(
      'Rum & cola , "I\'m all in" & zo &hellip;',
    );
  });
});

describe('absolutizeUrls', () => {
  it('makes root-relative links absolute and leaves others alone', () => {
    const html = '<a href="/2026/12/minca/">x</a> <a href="https://a.b/c">y</a> <img src="//cdn/x.jpg"> <a href="#top">z</a>';
    expect(absolutizeUrls(html, 'https://tislars.github.io')).toBe(
      '<a href="https://tislars.github.io/2026/12/minca/">x</a> <a href="https://a.b/c">y</a> <img src="//cdn/x.jpg"> <a href="#top">z</a>',
    );
  });
});

describe('countryOf', () => {
  it('takes the part after the last comma', () => {
    expect(countryOf('Minca, Colombia')).toBe('Colombia');
    expect(countryOf('San Blas-eilanden, Guna Yala, Panama')).toBe('Panama');
    expect(countryOf('Ergens')).toBeUndefined();
  });
});

const cover = { src: 'https://live.staticflickr.com/1/2_abc_c.jpg', width: 800, height: 600, alt: 'Bus "kapot" & warm' };

describe('feedTeaserHtml', () => {
  it('shows cover, day line, lead and a link to the site', () => {
    expect(
      feedTeaserHtml({ url: 'https://x.nl/2026/12/a/?b=1&c=2', meta: 'Dag 1 · Panama-Stad, Panama', leadHtml: 'We zijn <em>er</em>.', cover }),
    ).toBe(
      [
        '<p><a href="https://x.nl/2026/12/a/?b=1&amp;c=2"><img src="https://live.staticflickr.com/1/2_abc_c.jpg" width="800" height="600" alt="Bus &quot;kapot&quot; &amp; warm" style="max-width:100%;height:auto"></a></p>',
        '<p><small>Dag 1 · Panama-Stad, Panama</small></p>',
        '<p>We zijn <em>er</em>.</p>',
        '<p><a href="https://x.nl/2026/12/a/?b=1&amp;c=2">Lees verder op de site →</a></p>',
      ].join('\n'),
    );
  });

  it('leaves out a missing cover and lead', () => {
    expect(feedTeaserHtml({ url: 'https://x.nl/a/', meta: 'Dag 2', leadHtml: '' })).toBe(
      '<p><small>Dag 2</small></p>\n<p><a href="https://x.nl/a/">Lees verder op de site →</a></p>',
    );
  });
});

describe('mediaContentXml', () => {
  it('describes the image with escaped alt text', () => {
    expect(mediaContentXml(cover)).toBe(
      '<media:content url="https://live.staticflickr.com/1/2_abc_c.jpg" medium="image" type="image/jpeg" width="800" height="600"><media:description type="plain">Bus &quot;kapot&quot; &amp; warm</media:description></media:content>',
    );
  });
});

describe('imageType', () => {
  it('guesses from the extension, JPEG by default', () => {
    expect(imageType('https://a.b/x.PNG')).toBe('image/png');
    expect(imageType('https://a.b/x.jpg?zz=1')).toBe('image/jpeg');
    expect(imageType('https://a.b/x')).toBe('image/jpeg');
  });
});

describe('clipText', () => {
  it('leaves short text alone', () => {
    expect(clipText('Kort en goed.', 155)).toBe('Kort en goed.');
  });
  it('cuts at a word boundary and adds an ellipsis', () => {
    expect(clipText('Een lange zin, met heel veel woorden erin', 20)).toBe('Een lange zin, met…');
  });
  it('stays within the limit', () => {
    expect(clipText('woord '.repeat(60), 155).length).toBeLessThanOrEqual(155);
  });
});
