import * as fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearCalculation,
  loadCalculation,
  loadPreferences,
  saveCalculation,
  savePreferences,
} from './storage';
import type { Preferences, Snapshot } from './types';

const PREFERENCES = 'dc.prefs.v1';
const CALCULATION = 'dc.calc.v1';
const HOUR = 3_600_000;
const NOW = 1_800_000_000_000;

const empty: Preferences = {
  country: null,
  province: null,
  taxByCountry: {},
  visits: 0,
  installHintShown: false,
};

const snapshot: Snapshot = {
  country: 'CA',
  province: 'QC',
  currency: 'CAD',
  input: {
    price: 99_999_999_999n,
    quantity: 3,
    deal: { kind: 'setPrice', count: 2, amount: 3000n },
    discounts: [{ kind: 'percent', value: 33_333n }],
    tax: { mode: 'added', rate: 14_975n },
  },
};

let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('preferences', () => {
  it('start empty and round-trip', () => {
    expect(loadPreferences()).toStrictEqual(empty);
    const saved: Preferences = {
      country: 'US',
      province: null,
      taxByCountry: { US: { mode: 'added', rate: '8.25' }, GB: { mode: 'included', rate: '20' } },
      visits: 3,
      installHintShown: true,
    };
    savePreferences(saved);
    expect(loadPreferences()).toStrictEqual(saved);
  });

  it('keeps the good fields and drops the bad ones', () => {
    store.set(
      PREFERENCES,
      `{"country":"usa","province":"ON","visits":-4,"installHintShown":"yes","taxByCountry":{
        "__proto__":{"mode":"added","rate":"1"},"constructor":{"mode":"added","rate":"1"},
        "US":{"mode":"added","rate":"101"},"GB":{"mode":"most","rate":"20"},
        "DE":{"mode":"included","rate":19},"FR":null,"JP":{"mode":"included","rate":"10","x":1}}}`,
    );
    expect(loadPreferences()).toStrictEqual({
      ...empty,
      province: 'ON',
      taxByCountry: { JP: { mode: 'included', rate: '10' } },
    });
    expect(({} as Record<string, unknown>).mode).toBeUndefined();
  });
});

describe('calculation', () => {
  it('round-trips for an hour', () => {
    saveCalculation(snapshot, NOW);
    expect(loadCalculation(NOW)).toStrictEqual(snapshot);
    expect(loadCalculation(NOW + HOUR)).toStrictEqual(snapshot);
    expect(loadCalculation(NOW + HOUR + 1)).toBeNull();
    expect(loadCalculation(NOW - 1)).toBeNull();
  });

  it('uses the current time by default', () => {
    saveCalculation(snapshot);
    expect(loadCalculation()).toStrictEqual(snapshot);
  });

  it('can be cleared', () => {
    saveCalculation(snapshot, NOW);
    clearCalculation();
    expect(loadCalculation(NOW)).toBeNull();
  });

  it.each([
    { country: 'CA', province: null, link: '#v=1&c=CAD&p=1' },
    { time: String(NOW), country: 'CA', link: '#v=1&c=CAD&p=1' },
    { time: NOW, country: 'Canada', link: '#v=1&c=CAD&p=1' },
    { time: NOW, country: 'CA', link: 12 },
    { time: NOW, country: 'CA', link: '#v=1&c=CAD&p=-1' },
  ])('rejects %j', (value) => {
    store.set(CALCULATION, JSON.stringify(value));
    expect(loadCalculation(NOW)).toBeNull();
  });
});

describe('broken storage', () => {
  it('never throws on corrupted contents', () => {
    const contents = fc.oneof(
      fc.string(),
      fc.json(),
      fc
        .record(
          {
            time: fc.anything(),
            country: fc.anything(),
            province: fc.anything(),
            link: fc.anything(),
            taxByCountry: fc.anything(),
            visits: fc.anything(),
          },
          { requiredKeys: [] },
        )
        .map((value) => JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? `${v}` : v))),
    );
    fc.assert(
      fc.property(contents, (text) => {
        store.set(PREFERENCES, text);
        store.set(CALCULATION, text);
        expect(Number.isSafeInteger(loadPreferences().visits)).toBe(true);
        expect(() => loadCalculation(NOW)).not.toThrow();
      }),
      { numRuns: 500 },
    );
  });

  const fail = () => {
    throw new DOMException('no', 'SecurityError');
  };

  it.each([
    ['every call fails', () => vi.stubGlobal('localStorage', { getItem: fail, setItem: fail })],
    ['there is none', () => vi.stubGlobal('localStorage', undefined)],
    [
      'reading the property fails',
      () => Object.defineProperty(globalThis, 'localStorage', { get: fail, configurable: true }),
    ],
  ])('carries on when %s', (_, breakIt) => {
    breakIt();
    expect(() => savePreferences(empty)).not.toThrow();
    expect(() => saveCalculation(snapshot, NOW)).not.toThrow();
    expect(() => clearCalculation()).not.toThrow();
    expect(loadPreferences()).toStrictEqual(empty);
    expect(loadCalculation(NOW)).toBeNull();
  });
});
