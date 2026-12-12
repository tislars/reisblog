import { describe, expect, it } from 'vitest';
import { bordersBefore, countryOf } from './borders';

describe('countryOf', () => {
  it('takes the text after the comma', () => {
    expect(countryOf('Cartagena, Colombia')).toBe('Colombia');
    expect(countryOf('San Blas-eilanden, Panama')).toBe('Panama');
  });

  it('takes the last part when there are more commas', () => {
    expect(countryOf('Isla Grande, Bolívar, Colombia')).toBe('Colombia');
  });

  it('is undefined without a country', () => {
    expect(countryOf('Cartagena')).toBeUndefined();
    expect(countryOf('Cartagena, ')).toBeUndefined();
  });
});

describe('bordersBefore', () => {
  it('marks the first country and every change', () => {
    expect(
      bordersBefore(['Panama-Stad, Panama', 'San Blas-eilanden, Panama', 'Capurganá, Colombia', 'Cartagena, Colombia', 'Quito, Ecuador'], 'Nederland'),
    ).toEqual([{ from: 'Nederland', to: 'Panama' }, undefined, { from: 'Panama', to: 'Colombia' }, undefined, { from: 'Colombia', to: 'Ecuador' }]);
  });

  it('marks a return to an earlier country', () => {
    expect(bordersBefore(['A, Panama', 'B, Colombia', 'C, Panama'], 'Nederland')).toEqual([
      { from: 'Nederland', to: 'Panama' },
      { from: 'Panama', to: 'Colombia' },
      { from: 'Colombia', to: 'Panama' },
    ]);
  });

  it('skips a place without a country', () => {
    expect(bordersBefore(['A, Panama', 'Op zee', 'B, Panama', 'C, Colombia'], 'Nederland')).toEqual([
      { from: 'Nederland', to: 'Panama' },
      undefined,
      undefined,
      { from: 'Panama', to: 'Colombia' },
    ]);
  });

  it('is empty without places', () => {
    expect(bordersBefore([], 'Nederland')).toEqual([]);
  });
});
