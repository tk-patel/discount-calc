// @ts-check
// PLAN.md section 6: every listed tax rate needs a source and a check date. The build fails
// without them, and warns when a check is over 180 days old.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MAX_AGE_DAYS = 180;
const DAY = 86_400_000;

/** @typedef {Record<string, unknown>} Entry */

/** @param {unknown} rate A string of 0 to 100 with at most three decimals. */
function isRate(rate) {
  return typeof rate === 'string' && /^\d{1,3}(\.\d{1,3})?$/.test(rate) && Number(rate) <= 100;
}

/** @param {unknown} url */
function isHttps(url) {
  return typeof url === 'string' && URL.canParse(url) && new URL(url).protocol === 'https:';
}

/** Days from a YYYY-MM-DD date to `now`, or null if it isn't a real date.
 * @param {unknown} date @param {Date} now */
function ageOf(date, now) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const time = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(time) || !new Date(time).toISOString().startsWith(date)) return null;
  return Math.floor((now.getTime() - time) / DAY);
}

/**
 * @param {{ countries: unknown, canada: unknown }} data The parsed data files.
 * @param {Date} now
 */
export function checkData({ countries, canada }, now) {
  /** @type {string[]} */
  const errors = [];
  /** @type {string[]} */
  const warnings = [];
  let rates = 0;

  /** @param {string} name @param {Entry} entry */
  function source(name, entry) {
    if (!isHttps(entry.sourceUrl)) errors.push(`${name}: no https source`);
    const age = ageOf(entry.checkedOn, now);
    // A day of grace for checks dated in a time zone ahead of this machine.
    if (age === null || age < -1) errors.push(`${name}: no valid check date`);
    else if (age > MAX_AGE_DAYS) warnings.push(`${name}: checked ${age} days ago`);
  }

  /** @param {string} name @param {unknown} rate @param {Entry} entry */
  function check(name, rate, entry) {
    rates++;
    if (!isRate(rate)) errors.push(`${name}: malformed rate ${JSON.stringify(rate)}`);
    source(name, entry);
  }

  /** @param {string} name @param {Entry} entry The standard and reduced rates of one period. */
  function period(name, entry) {
    if (entry.standardRate != null) check(name, entry.standardRate, entry);
    const reduced = entry.reducedRates ?? [];
    if (!Array.isArray(reduced)) errors.push(`${name}: reducedRates is not a list`);
    else for (const rate of reduced) check(`${name} reduced`, rate, entry);
  }

  /** Changes already enacted. Each replaces the entry's rates from its date on.
   * @param {string} name @param {unknown} scheduled */
  function changes(name, scheduled) {
    if (scheduled === undefined) return;
    let previous = '';
    for (const item of entries(`${name} scheduled`, scheduled)) {
      const from = String(item.from);
      const label = `${name} from ${from}`;
      const age = ageOf(item.from, now);
      if (age === null) errors.push(`${label}: not a valid date`);
      else if (from <= previous) errors.push(`${label}: out of order`);
      else if (age >= 0) warnings.push(`${label}: now in force, fold it into the entry`);
      previous = from;
      // Even a change to "no rate" needs to say where it was read.
      if (item.standardRate === null) source(label, item);
      period(label, item);
    }
  }

  /** @param {string} file @param {unknown} list @returns {Entry[]} */
  function entries(file, list) {
    if (Array.isArray(list) && list.length && list.every((e) => e && typeof e === 'object')) {
      return list;
    }
    errors.push(`${file}: expected a list of entries`);
    return [];
  }

  for (const entry of entries('countries.json', countries)) {
    const name = String(entry.country);
    period(name, entry);
    changes(name, entry.scheduled);
  }
  for (const entry of entries('canada.json', canada)) {
    check(`CA-${entry.province}`, entry.rate, entry);
  }
  return { errors, warnings, rates };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const read = (/** @type {string} */ name) =>
    JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));
  const { errors, warnings, rates } = checkData(
    { countries: read('countries.json'), canada: read('canada.json') },
    new Date(),
  );
  for (const warning of warnings) console.warn(`warning  ${warning}`);
  for (const error of errors) console.error(`error    ${error}`);
  console.log(`Tax data: ${rates} rates, ${errors.length} errors, ${warnings.length} warnings`);
  if (errors.length) process.exitCode = 1;
}
