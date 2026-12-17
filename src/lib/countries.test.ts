import { describe, expect, it } from 'vitest';
import { countryProgress } from './countries';

const COUNTRIES = ['Panama', 'Colombia', 'Ecuador', 'Peru'];

describe('countryProgress', () => {
  it('gives the position of the country after the comma', () => {
    expect(countryProgress('Panama-Stad, Panama', COUNTRIES)).toEqual({ country: 'Panama', index: 1, total: 4 });
    expect(countryProgress('Minca, Colombia', COUNTRIES)).toEqual({ country: 'Colombia', index: 2, total: 4 });
    expect(countryProgress('Cusco, Peru', COUNTRIES)).toEqual({ country: 'Peru', index: 4, total: 4 });
  });

  it('ignores case and accents', () => {
    expect(countryProgress('Lima, Perú', COUNTRIES)?.index).toBe(4);
    expect(countryProgress('Quito, ecuador ', COUNTRIES)?.index).toBe(3);
  });

  it('is undefined for a country that is not on the list', () => {
    expect(countryProgress('La Paz, Bolivia', COUNTRIES)).toBeUndefined();
    expect(countryProgress('Amsterdam, Nederland', COUNTRIES)).toBeUndefined();
  });

  it('is undefined without a country', () => {
    expect(countryProgress('Cartagena', COUNTRIES)).toBeUndefined();
    expect(countryProgress('', COUNTRIES)).toBeUndefined();
    expect(countryProgress(undefined, COUNTRIES)).toBeUndefined();
  });

  it('is undefined with an empty list', () => {
    expect(countryProgress('Minca, Colombia', [])).toBeUndefined();
  });
});
