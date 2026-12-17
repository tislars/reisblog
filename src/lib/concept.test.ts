import { describe, expect, it } from 'vitest';
import { conceptPath, conceptToken, placeAmong, slugOf } from './concept';

describe('conceptToken', () => {
  it('is stable for a slug and differs between slugs', () => {
    expect(conceptToken('naar-minca')).toBe(conceptToken('naar-minca'));
    expect(conceptToken('naar-minca')).not.toBe(conceptToken('naar-cartagena'));
  });

  it('is 12 lowercase hex characters, not the slug itself', () => {
    expect(conceptToken('naar-minca')).toMatch(/^[0-9a-f]{12}$/);
  });

  it('builds the path', () => {
    expect(conceptPath('naar-minca')).toBe(`concept/${conceptToken('naar-minca')}/`);
  });
});

describe('slugOf', () => {
  it('drops the date and the extension', () => {
    expect(slugOf('2026-12-16-naar-minca')).toBe('naar-minca');
    expect(slugOf('2026-12-16-naar-minca.md')).toBe('naar-minca');
  });
});

describe('placeAmong', () => {
  const post = (iso: string) => ({ date: new Date(iso) });
  const published = [post('2026-12-01'), post('2026-12-05'), post('2026-12-09')];

  it('splits around the date', () => {
    const { before, next } = placeAmong(published, new Date('2026-12-06'));
    expect(before).toEqual(published.slice(0, 2));
    expect(next).toBe(published[2]);
  });

  it('counts a post on the same date as before', () => {
    expect(placeAmong(published, new Date('2026-12-05')).before).toHaveLength(2);
  });

  it('handles a draft after or before everything', () => {
    expect(placeAmong(published, new Date('2026-12-20'))).toEqual({ before: published });
    expect(placeAmong(published, new Date('2026-11-20'))).toEqual({ before: [], next: published[0] });
  });
});
