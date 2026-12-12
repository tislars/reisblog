import { describe, expect, it } from 'vitest';
import { markSeen, parseState, visitList } from './newposts';

const a = '/2026/11/panama-stad/';
const b = '/2026/12/capurgana/';
const c = '/2026/12/cartagena-dag-1/';
const d = '/2026/12/cartagena-dag-2/';

describe('visitList', () => {
  it('shows nothing new on a first visit, but remembers what exists', () => {
    expect(visitList(undefined, [a, b])).toEqual({ known: [a, b], fresh: [] });
  });

  it('marks posts that appeared since the previous visit', () => {
    expect(visitList({ known: [a, b], fresh: [] }, [a, b, c, d])).toEqual({ known: [a, b, c, d], fresh: [c, d] });
  });

  it('keeps earlier new posts new until they are opened', () => {
    const second = visitList({ known: [a, b], fresh: [] }, [a, b, c]);
    const third = visitList(second, [a, b, c, d]);
    expect(third.fresh).toEqual([c, d]);
    expect(visitList(third, [a, b, c, d]).fresh).toEqual([c, d]);
  });

  it('shows nothing new when nothing changed', () => {
    expect(visitList({ known: [a, b], fresh: [] }, [a, b]).fresh).toEqual([]);
  });

  it('drops posts that no longer exist', () => {
    expect(visitList({ known: [a, b, c], fresh: [c] }, [a, b, d])).toEqual({ known: [a, b, d], fresh: [d] });
  });
});

describe('markSeen', () => {
  it('takes an opened post off the new list', () => {
    expect(markSeen({ known: [a, b, c], fresh: [b, c] }, c)).toEqual({ known: [a, b, c], fresh: [b] });
  });

  it('remembers a post opened before the list showed it, so it never turns up as new', () => {
    const opened = markSeen({ known: [a, b], fresh: [] }, c);
    expect(opened.known).toContain(c);
    expect(visitList(opened, [a, b, c]).fresh).toEqual([]);
  });

  it('is harmless for a post that was not new', () => {
    expect(markSeen({ known: [a], fresh: [] }, a)).toEqual({ known: [a], fresh: [] });
  });
});

describe('parseState', () => {
  it('reads a stored state', () => {
    expect(parseState(JSON.stringify({ known: [a], fresh: [] }))).toEqual({ known: [a], fresh: [] });
  });

  it('fills in a missing new list', () => {
    expect(parseState(JSON.stringify({ known: [a] }))).toEqual({ known: [a], fresh: [] });
  });

  it('treats nothing or rubbish as a first visit', () => {
    expect(parseState(null)).toBeUndefined();
    expect(parseState('')).toBeUndefined();
    expect(parseState('{')).toBeUndefined();
    expect(parseState('[]')).toBeUndefined();
    expect(parseState(JSON.stringify({ known: [1, 2] }))).toBeUndefined();
  });
});
