/** The country of a place: `Cartagena, Colombia` → `Colombia`. Undefined without a comma. */
export function countryOf(place: string): string | undefined {
  const i = place.lastIndexOf(',');
  return i < 0 ? undefined : place.slice(i + 1).trim() || undefined;
}

export interface Border {
  from: string;
  to: string;
}

/**
 * For places in chronological order: the border crossed to get to each one, or undefined when the country
 * stays the same. The first place is reached from `home`. A place without a country does not count as a
 * crossing and does not change the country the next place is compared with.
 */
export function bordersBefore(places: string[], home: string): (Border | undefined)[] {
  let country = home;
  return places.map((place) => {
    const next = countryOf(place);
    if (!next || next === country) return undefined;
    const border = { from: country, to: next };
    country = next;
    return border;
  });
}
