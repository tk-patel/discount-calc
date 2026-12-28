// Countries, provinces and time zones, read from the data block index.astro puts in the page.
import { ratesOn } from '../engine';

export interface PackedPlaces {
  c: Record<string, [string, 'a' | 'i' | 'o', string, ...[string, string][]]>;
  p: string[][];
  z: Record<string, string>;
}

export type TaxMode = 'added' | 'included' | 'off';

export interface Province {
  code: string;
  name: string;
  rate: string;
}

let packed: PackedPlaces = { c: {}, p: [], z: {} };
let zones: Record<string, string> = {};
let currencies: Record<string, string> = {};

/** Undoes packZones: each entry is a name, a space and a two-letter country. */
export function unpackZones(packedZones: Record<string, string>): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [area, list] of Object.entries(packedZones)) {
    for (const entry of list.split(',')) {
      found[(area && `${area}/`) + entry.slice(0, -3)] = entry.slice(-2);
    }
  }
  return found;
}

export function readPlaces(): void {
  const block = document.getElementById('places');
  if (!block?.textContent) return;
  packed = JSON.parse(block.textContent) as PackedPlaces;
  zones = unpackZones(packed.z);
  currencies = Object.fromEntries(Object.entries(packed.c).map(([code, row]) => [code, row[0]]));
}

export const locateData = () => ({ timezones: zones, currencies });
export const countryCodes = () => Object.keys(packed.c);
export const currencyOf = (country: string) => packed.c[country]?.[0];
export const provinces = (): Province[] =>
  packed.p
    .map(([code = '', name = '', rate = '']) => ({ code, name, rate }))
    .sort((a, b) => a.name.localeCompare(b.name));

/** The device's own date, for rates that change on a known day. */
function today(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

const rates = (standard: string) => ({
  standardRate: standard || null,
  reducedRates: [],
  sourceUrl: null,
  checkedOn: null,
});

/** The country's standard rate on `date`. */
function standardOn(row: PackedPlaces['c'][string], date: string): string {
  const [, , standard, ...changes] = row;
  const scheduled = changes.map(([from, rate]) => ({ from, ...rates(rate) }));
  return ratesOn({ ...rates(standard), scheduled }, date).standardRate ?? '';
}

/** How tax starts in a country before the shopper has chosen anything. */
export function defaultTax(country: string): { mode: TaxMode; rate: string } {
  const row = packed.c[country];
  // Where tax is added at the till (US, Canada) it waits for "+ Tax".
  if (row?.[1] !== 'i') return { mode: 'off', rate: '' };
  return { mode: 'included', rate: standardOn(row, today()) };
}

/** A rate the data had for this country and has since replaced. */
export function superseded(country: string, rate: string): boolean {
  const row = packed.c[country];
  if (!row) return false;
  const [, , standard, ...changes] = row;
  const past = [standard, ...changes.filter(([from]) => from <= today()).map(([, r]) => r)];
  const same = (other: string) => other !== '' && Number(other) === Number(rate);
  return past.some(same) && !same(standardOn(row, today()));
}

/** The mode "+ Tax" turns on. */
export function modeToAdd(country: string): TaxMode {
  return packed.c[country]?.[1] === 'i' ? 'included' : 'added';
}

/** A country to show for a currency that came from a shared link. */
export function countryFor(currency: string, own: string): string {
  if (currencyOf(own) === currency) return own;
  if (currency === 'EUR') return 'DE';
  const prefix = currency.slice(0, 2);
  if (currencyOf(prefix) === currency) return prefix;
  return countryCodes().find((code) => currencyOf(code) === currency) ?? own;
}
