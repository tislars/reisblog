import { describe, expect, it } from 'vitest';
import { activeNotice, noticeShowsOn } from './notice';

const posts = ['2026-12-05', '2026-12-06'];
const amazon = { text: 'In de Amazone, zonder bereik.', from: '2026-12-10', until: '2026-12-14' };

describe('activeNotice', () => {
  it('is off while the text is empty or missing', () => {
    expect(activeNotice({ text: '', from: '2026-12-10', until: '2026-12-14' }, posts)).toBeUndefined();
    expect(activeNotice({ text: '   ', from: '2026-12-10', until: '2026-12-14' }, posts)).toBeUndefined();
    expect(activeNotice({ text: null, from: null, until: null }, posts)).toBeUndefined();
    expect(activeNotice({}, posts)).toBeUndefined();
    expect(activeNotice(undefined, posts)).toBeUndefined();
    expect(activeNotice('nonsense', posts)).toBeUndefined();
  });

  it('is off without both dates, so it can never linger', () => {
    expect(activeNotice({ ...amazon, from: '' }, posts)).toBeUndefined();
    expect(activeNotice({ ...amazon, until: null }, posts)).toBeUndefined();
    expect(activeNotice({ text: amazon.text }, posts)).toBeUndefined();
  });

  it('is off, without throwing, on a malformed date or a period that ends before it starts', () => {
    expect(activeNotice({ ...amazon, from: '10-12-2026' }, posts)).toBeUndefined();
    expect(activeNotice({ ...amazon, until: 20261214 }, posts)).toBeUndefined();
    expect(activeNotice({ ...amazon, from: '2026-12-15' }, posts)).toBeUndefined();
  });

  it('shows, trimmed, while every post is older than the start', () => {
    expect(activeNotice({ ...amazon, text: ` ${amazon.text} ` }, posts)).toEqual(amazon);
  });

  it('accepts a one-day period and dates parsed as a Date', () => {
    expect(activeNotice({ ...amazon, until: amazon.from }, posts)).toBeDefined();
    expect(activeNotice({ ...amazon, from: new Date('2026-12-10'), until: new Date('2026-12-14') }, posts)).toEqual(amazon);
  });

  it('stays when a post catches up on an earlier day', () => {
    expect(activeNotice(amazon, [...posts, '2026-12-09'])).toBeDefined();
  });

  it('goes once a post is dated on or after the start', () => {
    expect(activeNotice(amazon, [...posts, '2026-12-10'])).toBeUndefined();
    expect(activeNotice(amazon, [...posts, '2026-12-16'])).toBeUndefined();
  });
});

describe('noticeShowsOn', () => {
  it('shows from the start up to and including the end', () => {
    expect(noticeShowsOn(amazon, '2026-12-09')).toBe(false);
    expect(noticeShowsOn(amazon, '2026-12-10')).toBe(true);
    expect(noticeShowsOn(amazon, '2026-12-14')).toBe(true);
    expect(noticeShowsOn(amazon, '2026-12-15')).toBe(false);
  });
});
