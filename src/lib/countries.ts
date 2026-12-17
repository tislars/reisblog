import { countryOf } from './borders';

export interface CountryProgress {
  country: string;
  /** 1-based position in the trip's countries. */
  index: number;
  total: number;
}

/**
 * Where a place's country falls in the trip's countries: `Minca, Colombia` with Panama, Colombia, Ecuador, Peru
 * → Colombia, 2 of 4. Undefined for a place without a country or in a country that is not on the list.
 * Matching ignores case and accents, so `Panamá` still counts as Panama.
 */
export function countryProgress(place: string | undefined, countries: readonly string[]): CountryProgress | undefined {
  const country = place && countryOf(place);
  if (!country) return undefined;
  const key = fold(country);
  const i = countries.findIndex((c) => fold(c) === key);
  return i < 0 ? undefined : { country: countries[i], index: i + 1, total: countries.length };
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();
