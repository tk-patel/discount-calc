// What is remembered on the device. Storage may be blocked, full or hand-edited, so every access
// is wrapped and everything read back is checked.

import { decodeShare, encodeShare } from './share';
import type { Preferences, Snapshot } from './types';

const PREFERENCES = 'dc.prefs.v1';
const CALCULATION = 'dc.calc.v1';
const HOUR = 3_600_000;

type Fields = Record<string, unknown>;

function read(key: string): Fields {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '');
    return typeof value === 'object' && value !== null ? (value as Fields) : {};
  } catch {
    return {};
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Nothing to do: the app works without it.
  }
}

/** A two-letter country or province code, or null. */
const code = (value: unknown) =>
  typeof value === 'string' && /^[A-Z]{2}$/.test(value) ? value : null;

export function loadPreferences(): Preferences {
  const saved = read(PREFERENCES);
  const taxByCountry: Preferences['taxByCountry'] = {};
  const taxes = saved.taxByCountry;
  if (typeof taxes === 'object' && taxes !== null) {
    for (const [country, entry] of Object.entries(taxes as Fields)) {
      const { mode, rate, typed } = (entry ?? {}) as Fields;
      if (
        code(country) &&
        (mode === 'added' || mode === 'included' || mode === 'off') &&
        typeof rate === 'string' &&
        /^(\d{1,3}(\.\d{0,3})?)?$/.test(rate) &&
        Number(rate) <= 100
      ) {
        taxByCountry[country] = typed === true ? { mode, rate, typed } : { mode, rate };
      }
    }
  }
  const { visits } = saved;
  return {
    country: code(saved.country),
    province: code(saved.province),
    taxByCountry,
    visits: Number.isSafeInteger(visits) && (visits as number) > 0 ? (visits as number) : 0,
    installHintShown: saved.installHintShown === true,
  };
}

export function savePreferences(preferences: Preferences): void {
  write(PREFERENCES, preferences);
}

/** The last calculation, if it was saved within the past hour. */
export function loadCalculation(now = Date.now()): Snapshot | null {
  const { time, country, province, link } = read(CALCULATION);
  const age = typeof time === 'number' ? now - time : NaN;
  if (!(age >= 0 && age <= HOUR) || !code(country) || typeof link !== 'string') return null;
  const shared = decodeShare(link);
  return shared && { country: code(country)!, province: code(province), ...shared };
}

/** Kept in the share-link form, so it is checked on the way back exactly as a link is. */
export function saveCalculation(snapshot: Snapshot, now = Date.now()): void {
  try {
    const { country, province } = snapshot;
    write(CALCULATION, { time: now, country, province, link: encodeShare(snapshot) });
  } catch {
    // A snapshot that can't be written down is not saved.
  }
}

export function clearCalculation(): void {
  try {
    localStorage.removeItem(CALCULATION);
  } catch {
    // Blocked storage holds nothing.
  }
}
