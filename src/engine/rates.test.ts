import { describe, expect, it } from 'vitest';
import countries from '../data/countries.json';
import { parsePercent } from './parse';
import { ratesOn, type RatedEntry } from './rates';

const shipped = (code: string): RatedEntry => countries.find((c) => c.country === code)!;

describe('ratesOn', () => {
  it.each([
    ['2026-12-28', ['8']],
    ['2027-03-31', ['8']],
    ['2027-04-01', ['1', '8']],
    ['2029-03-31', ['1', '8']],
    ['2029-04-01', ['8']],
    ['2040-01-01', ['8']],
  ])('Japan on %s', (date, reducedRates) => {
    expect(ratesOn(shipped('JP'), date)).toMatchObject({ standardRate: '10', reducedRates });
  });

  it('changes Vietnam on new year’s day, with the source of the change', () => {
    expect(ratesOn(shipped('VN'), '2026-12-31').standardRate).toBe('8');
    expect(ratesOn(shipped('VN'), '2027-01-01')).toEqual({
      standardRate: '10',
      reducedRates: [],
      sourceUrl: expect.stringMatching(/^https:/),
      checkedOn: '2026-12-28',
    });
  });

  it('leaves an entry with nothing scheduled alone', () => {
    expect(ratesOn(shipped('US'), '2030-01-01')).toEqual({
      standardRate: null,
      reducedRates: [],
      sourceUrl: null,
      checkedOn: null,
    });
  });

  it('can read every shipped rate', () => {
    const all = countries.flatMap((entry: RatedEntry) =>
      [entry, ...(entry.scheduled ?? [])].flatMap((r) => [r.standardRate, ...r.reducedRates]),
    );
    for (const rate of all) {
      if (rate !== null) expect(parsePercent(rate, { locale: 'en' }), rate).not.toBeNull();
    }
  });
});
