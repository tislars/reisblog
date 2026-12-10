import { describe, expect, it } from 'vitest';
import { cleanName, isPostId, isVisitorId, likedByText, MAX_NAME } from './likes';

describe('likedByText', () => {
  const text = (liked: boolean, names: string[], anonymous = 0) => likedByText({ liked, names, anonymous });

  it('is empty while nobody liked the post', () => {
    expect(text(false, [])).toBe('');
  });

  it('names the reader first, as "Jij"', () => {
    expect(text(true, [])).toBe('Jij vindt dit leuk');
    expect(text(true, ['Oma'])).toBe('Jij en Oma vinden dit leuk');
    expect(text(true, ['Oma', 'Pieter'], 1)).toBe('Jij, Oma, Pieter en 1 ander vinden dit leuk');
  });

  it('lists names in order and counts readers without a name at the end', () => {
    expect(text(false, ['Oma'])).toBe('Oma vindt dit leuk');
    expect(text(false, ['Oma', 'Pieter'])).toBe('Oma en Pieter vinden dit leuk');
    expect(text(false, ['Oma', 'Pieter'], 2)).toBe('Oma, Pieter en 2 anderen vinden dit leuk');
  });

  it('speaks of readers when nobody gave a name', () => {
    expect(text(false, [], 1)).toBe('1 lezer vindt dit leuk');
    expect(text(false, [], 3)).toBe('3 lezers vinden dit leuk');
    expect(text(true, [], 2)).toBe('Jij en 2 anderen vinden dit leuk');
  });
});

describe('cleanName', () => {
  it('trims and collapses spaces', () => {
    expect(cleanName('  Tante   Ria ')).toBe('Tante Ria');
  });

  it('treats empty or missing as without a name', () => {
    expect(cleanName('')).toBeUndefined();
    expect(cleanName('   ')).toBeUndefined();
    expect(cleanName(undefined)).toBeUndefined();
    expect(cleanName(42)).toBeUndefined();
  });

  it('drops control characters and angle brackets', () => {
    expect(cleanName('Oma\u0000\n<b>')).toBe('Oma b');
    expect(cleanName('Pi‎eter')).toBe('Pi eter');
  });

  it('cuts long names without splitting an emoji', () => {
    expect(cleanName('a'.repeat(100))).toHaveLength(MAX_NAME);
    expect([...cleanName('😀'.repeat(50))!]).toHaveLength(MAX_NAME);
  });
});

describe('ids', () => {
  it('accepts post file names only', () => {
    expect(isPostId('2026-12-03-panama-stad')).toBe(true);
    expect(isPostId('../admin')).toBe(false);
    expect(isPostId('Panama')).toBe(false);
    expect(isPostId('')).toBe(false);
    expect(isPostId(null)).toBe(false);
  });

  it('accepts a random UUID as visitor', () => {
    expect(isVisitorId(crypto.randomUUID())).toBe(true);
    expect(isVisitorId('oma')).toBe(false);
  });
});
