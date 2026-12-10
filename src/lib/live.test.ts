import { describe, expect, it } from 'vitest';
import { activeLive, MAX_NOTE } from './live';

const posts = ['2026-12-05', '2026-12-06'];

describe('activeLive', () => {
  it('is off while the place is empty', () => {
    expect(activeLive({ place: '', since: '2026-12-10' }, posts)).toBeUndefined();
    expect(activeLive({ place: null, since: null }, posts)).toBeUndefined();
    expect(activeLive({}, posts)).toBeUndefined();
    expect(activeLive(undefined, posts)).toBeUndefined();
  });

  it('is off without a date, so it can never linger', () => {
    expect(activeLive({ place: 'Cartagena, Colombia', since: '' }, posts)).toBeUndefined();
  });

  it('shows while every post is older than the date', () => {
    expect(activeLive({ place: ' Cartagena, Colombia ', since: '2026-12-10', note: '' }, posts)).toEqual({
      place: 'Cartagena, Colombia',
      since: '2026-12-10',
      note: undefined,
      lat: undefined,
      lng: undefined,
    });
  });

  it('stays when a post catches up on an earlier day', () => {
    expect(activeLive({ place: 'Cartagena, Colombia', since: '2026-12-10' }, [...posts, '2026-12-07'])).toBeDefined();
  });

  it('goes once a post is dated on or after the date', () => {
    expect(activeLive({ place: 'Cartagena, Colombia', since: '2026-12-10' }, [...posts, '2026-12-10'])).toBeUndefined();
    expect(activeLive({ place: 'Cartagena, Colombia', since: '2026-12-10' }, [...posts, '2026-12-12'])).toBeUndefined();
  });

  it('accepts a date the YAML or CMS parsed as a Date', () => {
    expect(activeLive({ place: 'Cartagena, Colombia', since: new Date('2026-12-10') }, posts)?.since).toBe('2026-12-10');
  });

  it('keeps a note and hand-set coordinates', () => {
    expect(activeLive({ place: 'San Blas, Panama', since: '2026-12-10', note: 'Bericht volgt', lat: 9.5, lng: -78.9 }, posts)).toMatchObject({
      note: 'Bericht volgt',
      lat: 9.5,
      lng: -78.9,
    });
  });

  it('rejects a malformed date or a long note with a clear message', () => {
    expect(() => activeLive({ place: 'Cartagena', since: '10-12-2026' }, posts)).toThrow(/sinds/);
    expect(() => activeLive({ place: 'Cartagena', since: '2026-12-10', note: 'x'.repeat(MAX_NOTE + 1) }, posts)).toThrow(/notitie/);
  });
});
