import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkData } from '../../scripts/check-data.mjs';

const now = new Date('2026-12-28T12:00:00Z');
const source = { sourceUrl: 'https://example.gov/vat', checkedOn: '2026-12-28' };
const country = { country: 'XX', standardRate: '8.875', reducedRates: ['5'], ...source };
const province = { province: 'ON', rate: '13', ...source };
const run = (c: object, p: object = province) => checkData({ countries: [c], canada: [p] }, now);

describe('tax data check', () => {
  it('passes rates that have a source and a date', () => {
    expect(run(country)).toEqual({ errors: [], warnings: [], rates: 3 });
  });

  it('needs no source where there is no rate', () => {
    const none = { country: 'HK', standardRate: null, sourceUrl: null, checkedOn: null };
    expect(run(none)).toEqual({ errors: [], warnings: [], rates: 1 });
  });

  it.each([
    ['no source', { sourceUrl: null }],
    ['an http source', { sourceUrl: 'http://example.gov' }],
    ['a source that is no URL', { sourceUrl: 'ask the shop' }],
    ['no date', { checkedOn: null }],
    ['an impossible date', { checkedOn: '2026-02-30' }],
    ['a date in another shape', { checkedOn: '28/12/2026' }],
    ['a date in the future', { checkedOn: '2027-03-01' }],
    ['a number for a rate', { standardRate: 8.875, reducedRates: [] }],
    ['a rate over 100', { standardRate: '101' }],
    ['four decimals', { reducedRates: ['5.1234'] }],
    ['reduced rates that are no list', { reducedRates: '5' }],
  ])('fails on %s', (_, change) => {
    expect(run({ ...country, ...change }).errors).not.toEqual([]);
  });

  it('fails on a province without a rate or source, and on a file that is no list', () => {
    expect(run(country, { province: 'ON', ...source }).errors).toHaveLength(1);
    expect(run(country, { ...province, sourceUrl: '' }).errors).toHaveLength(1);
    expect(checkData({ countries: {}, canada: [] }, now).errors).toHaveLength(2);
  });

  it('only warns when a check is over 180 days old', () => {
    const at = (checkedOn: string) => run({ ...country, checkedOn, reducedRates: [] });
    expect(at('2026-07-01').warnings).toEqual([]); // 180 days
    expect(at('2026-06-30')).toMatchObject({ errors: [], warnings: ['XX: checked 181 days ago'] });
  });

  const change = { from: '2027-01-01', standardRate: '10', reducedRates: ['5'], ...source };
  const scheduled = (...items: object[]) => run({ ...country, scheduled: items });

  it('accepts scheduled changes in date order', () => {
    const later = { ...change, from: '2027-04-01' };
    expect(scheduled(change, later)).toEqual({ errors: [], warnings: [], rates: 7 });
  });

  it.each([
    ['no source', [{ ...change, sourceUrl: null }]],
    ['no check date', [{ ...change, checkedOn: null }]],
    ['no rate and no source', [{ ...change, standardRate: null, reducedRates: [], sourceUrl: null }]],
    ['a malformed rate', [{ ...change, standardRate: '10%' }]],
    ['no start date', [{ ...change, from: undefined }]],
    ['an impossible start date', [{ ...change, from: '2027-13-01' }]],
    ['dates out of order', [change, { ...change, from: '2026-12-31' }]],
    ['the same date twice', [change, change]],
    ['an empty list', []],
  ])('fails on a scheduled change with %s', (_, items) => {
    expect(scheduled(...items).errors).not.toEqual([]);
  });

  it('warns once a scheduled change is in force', () => {
    const result = scheduled({ ...change, from: '2026-12-28' });
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual(['XX from 2026-12-28: now in force, fold it into the entry']);
  });

  it('passes the data that ships', () => {
    const read = (name: string) => JSON.parse(readFileSync(`src/data/${name}`, 'utf8'));
    const data = { countries: read('countries.json'), canada: read('canada.json') };
    expect(checkData(data, now).errors).toEqual([]);
  });
});
