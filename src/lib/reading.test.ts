import { describe, expect, it } from 'vitest';
import { readingLabel, readingStats, wordCount } from './reading';

const words = (n: number) => Array.from({ length: n }, (_, i) => `woord${i}`).join(' ');
const photo = (id: number) => `<p>https://www.flickr.com/photos/tislars/${id}/</p>`;

describe('wordCount', () => {
  it('counts the words of the text, not the markup', () => {
    expect(wordCount('<p>Vandaag naar <a href="https://example.com/a-b-c">het kanaal</a>.</p>')).toBe(4);
    expect(wordCount('<h2>San Blas</h2><ul><li>Zonnebrand</li><li>Snorkel</li></ul>')).toBe(4);
  });

  it('keeps contractions and hyphenated words together', () => {
    expect(wordCount("<p>Foto's van Panama-Stad, 's avonds.</p>")).toBe(5);
  });

  it('ignores photo links and embedded photos', () => {
    const html = `<p>Twee woorden</p>${photo(1)}<p>https://flic.kr/p/2qX7abc\nflickr:123</p><figure class="photo"><a href="x"><img alt="Een lange beschrijving van de foto"></a></figure>`;
    expect(wordCount(html)).toBe(2);
  });

  it('reads entities as the characters they stand for', () => {
    expect(wordCount('<p>Rijst&nbsp;&amp;&nbsp;bonen &#8211; weer</p>')).toBe(3);
  });

  it('is 0 for an empty post', () => {
    expect(wordCount('')).toBe(0);
  });
});

describe('readingStats', () => {
  it('reads about 200 words a minute, at least 1', () => {
    expect(readingStats('').minutes).toBe(1);
    expect(readingStats(`<p>${words(50)}</p>`).minutes).toBe(1);
    expect(readingStats(`<p>${words(1000)}</p>`).minutes).toBe(5);
    expect(readingStats(`<p>${words(1099)}</p>`).minutes).toBe(5);
    expect(readingStats(`<p>${words(1100)}</p>`).minutes).toBe(6);
  });

  it('counts photos alone and in rows', () => {
    const html = `<p>${words(10)}</p>${photo(1)}<p>https://www.flickr.com/photos/tislars/2/\nhttps://flic.kr/p/2qX7abc</p>`;
    expect(readingStats(html)).toEqual({ minutes: 1, photos: 3 });
  });

  it('does not count a photo link inside a sentence', () => {
    expect(readingStats('<p>Kijk hier: https://www.flickr.com/photos/tislars/1/ mooi he</p>').photos).toBe(0);
  });
});

describe('readingLabel', () => {
  it('names the reading time and the photos', () => {
    expect(readingLabel({ minutes: 5, photos: 12 })).toBe("5 min lezen · 12 foto's");
    expect(readingLabel({ minutes: 1, photos: 1 })).toBe('1 min lezen · 1 foto');
  });

  it('leaves out the photos when there are none', () => {
    expect(readingLabel({ minutes: 3, photos: 0 })).toBe('3 min lezen');
  });
});
