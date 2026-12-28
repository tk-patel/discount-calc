// Build time only (index.astro's frontmatter). Packs the data the screen needs into the page,
// leaving out sources, dates and reduced rates, which the client never shows.
import canada from '../data/canada.json';
import countries from '../data/countries.json';
import timezones from '../data/timezones.json';
import type { PackedPlaces } from './places';

interface Country {
  country: string;
  currency: string;
  taxMode: string;
  standardRate: string | null;
  scheduled?: { from: string; standardRate: string | null }[];
}

/** Zones listed by area, as "Abidjan CI,Accra GH": a third of the size of the JSON object. */
export function packZones(zones: Record<string, string>): Record<string, string> {
  const areas: Record<string, string[]> = {};
  for (const [zone, country] of Object.entries(zones)) {
    const slash = zone.indexOf('/');
    const area = slash < 0 ? '' : zone.slice(0, slash);
    (areas[area] ??= []).push(`${zone.slice(slash + 1)} ${country}`);
  }
  return Object.fromEntries(Object.entries(areas).map(([area, list]) => [area, list.join()]));
}

export function packPlaces(): string {
  const packed: PackedPlaces = {
    c: Object.fromEntries(
      (countries as Country[]).map((c) => [
        c.country,
        [
          c.currency,
          c.taxMode[0] as 'a' | 'i' | 'o',
          c.standardRate ?? '',
          ...(c.scheduled ?? []).map((s): [string, string] => [s.from, s.standardRate ?? '']),
        ],
      ]),
    ),
    p: canada.map((p) => [p.province, p.name, p.rate]),
    z: packZones(timezones),
  };
  return JSON.stringify(packed).replaceAll('<', '\\u003c');
}
