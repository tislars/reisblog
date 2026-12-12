import { describe, expect, it } from 'vitest';
import { cardSubtitle, fitTitle, MAX_TITLE_LENGTH, pickCardVariant, truncate } from './ogtext';

const size = (width: number, height: number) => ({ src: `${width}x${height}.jpg`, width, height });

describe('pickCardVariant', () => {
  it('picks the smallest variant that covers the card', () => {
    const variants = [size(320, 213), size(800, 533), size(1024, 683), size(1600, 1067), size(2048, 1365)];
    expect(pickCardVariant(variants)?.src).toBe('1600x1067.jpg');
  });

  it('takes a portrait variant that is wide enough', () => {
    const variants = [size(533, 800), size(683, 1024), size(1067, 1600), size(1365, 2048)];
    expect(pickCardVariant(variants)?.src).toBe('1365x2048.jpg');
  });

  it('falls back to the largest variant when none covers the card', () => {
    expect(pickCardVariant([size(1024, 683), size(640, 427)])?.src).toBe('1024x683.jpg');
  });

  it('returns nothing without variants', () => {
    expect(pickCardVariant([])).toBeUndefined();
  });
});

describe('truncate', () => {
  it('leaves short text alone, apart from whitespace', () => {
    expect(truncate('  Aapjes  in het park ', 40)).toBe('Aapjes in het park');
  });

  it('cuts at a word boundary with an ellipsis', () => {
    expect(truncate('Van Capurganá met de boot en de bus helemaal naar Cartagena', 30)).toBe('Van Capurganá met de boot en…');
  });

  it('drops trailing punctuation before the ellipsis', () => {
    expect(truncate('Eerst koffie, daarna de rest van de dag', 14)).toBe('Eerst koffie…');
  });

  it('cuts inside a very long word', () => {
    expect(truncate('Supercalifragilisticexpialidocious', 10)).toBe('Supercali…');
  });
});

describe('fitTitle', () => {
  it('shows short titles big', () => {
    expect(fitTitle('Panama-Stad')).toEqual({ text: 'Panama-Stad', fontSize: 88 });
  });

  it('makes longer titles smaller', () => {
    expect(fitTitle('Een hele dag op de bus naar Cartagena').fontSize).toBe(76);
    expect(fitTitle('Van Capurganá met de boot naar Necoclí en de bus naar Cartagena').fontSize).toBe(64);
  });

  it('truncates very long titles', () => {
    const { text, fontSize } = fitTitle('Heel lang '.repeat(20));
    expect(text.length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
    expect(text.endsWith('…')).toBe(true);
    expect(fontSize).toBe(54);
  });
});

describe('cardSubtitle', () => {
  it('joins day and place', () => {
    expect(cardSubtitle('14', 'Cartagena, Colombia')).toBe('Dag 14 · Cartagena, Colombia');
    expect(cardSubtitle('10–11', 'Capurganá, Colombia')).toBe('Dag 10–11 · Capurganá, Colombia');
  });
});
