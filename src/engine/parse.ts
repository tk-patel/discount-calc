// Typed and pasted numbers. Anything that could be read two ways without the locale or the
// currency settling it, or that isn't exactly one number, is null. Nothing is ever guessed.

import {
  currencyDecimals,
  decimalSeparator,
  formatMoneyParts,
  HUNDRED_PERCENT,
  maxAmount,
} from './money';

export interface AmountContext {
  locale: string;
  currency: string;
}

/** A price or fixed amount in minor units. */
export function parseAmount(text: string, { locale, currency }: AmountContext): bigint | null {
  const decimals = currencyDecimals(currency);
  const number = stripCurrency(normalise(text), locale, currency);
  return toUnits(number, { decimals, max: maxAmount(decimals), locale, grouping: true });
}

/** A discount or tax rate from 0 to 100, in thousandths of a percent. */
export function parsePercent(text: string, { locale }: { locale: string }): bigint | null {
  const number = normalise(text).replace(/^[%٪％]\s*|\s*[%٪％]$/g, '');
  return toUnits(number, { decimals: 3, max: HUNDRED_PERCENT, locale, grouping: false });
}

/** Every Unicode digit system is a run of ten from zero, so the value is the distance along it. */
function westernDigit(digit: string): string {
  const code = digit.codePointAt(0)!;
  let zero = code;
  while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
  return String((code - zero) % 10);
}

/** Western digits, one kind of space and apostrophe, no direction marks. */
function normalise(text: string): string {
  return text
    .slice(0, 64)
    .replace(/\p{Nd}/gu, westernDigit)
    .replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[\u00a0\u2009\u202f]/g, ' ')
    .replace(/[\u2019\u066c]/g, "'")
    .trim();
}

/** Takes one currency sign or code off each end. */
function stripCurrency(text: string, locale: string, currency: string): string {
  const known = new Set([currency, 'Rs.', 'Rs', ...Intl.supportedValuesOf('currency')]);
  for (const language of [locale, 'en']) {
    for (const currencyDisplay of ['symbol', 'narrowSymbol'] as const) {
      const parts = formatMoneyParts(0n, currency, language, { currencyDisplay });
      known.add(normalise(parts.find((part) => part.type === 'currency')!.value));
    }
  }
  // Longest first, so "Rs." wins over "Rs" and "HK$" over "$".
  const tokens = [...known].sort((a, b) => b.length - a.length);
  const anySign = /^[A-Z]{0,3}\p{Sc}|\p{Sc}$/u;

  const start = tokens.find((token) => text.startsWith(token)) ?? /^[A-Z]{0,3}\p{Sc}/u.exec(text)?.[0];
  let rest = text.slice(start?.length ?? 0).trim();
  const end = tokens.find((token) => rest.endsWith(token)) ?? anySign.exec(rest)?.[0];
  if (end) rest = rest.slice(0, -end.length).trim();
  return rest;
}

interface NumberRules {
  decimals: number;
  max: bigint;
  locale: string;
  /** Whether thousands separators can appear. Never in a percentage. */
  grouping: boolean;
}

function toUnits(text: string, rules: NumberRules): bigint | null {
  if (!/^[0-9.,' ٫]*$/.test(text) || !/[0-9]/.test(text)) return null;

  const separator = decimalIn(text, rules);
  const [whole = '', fraction = '', extra] = separator ? text.split(separator) : [text];
  if (extra !== undefined || !/^\d*$/.test(fraction)) return null;

  const digits = ungroup(whole, rules.grouping);
  // Zeros past the currency's decimals change nothing: ¥1,980.00 is ¥1980.
  const kept = fraction.slice(0, rules.decimals);
  if (digits === null || /[1-9]/.test(fraction.slice(rules.decimals))) return null;

  const value = BigInt(digits + kept.padEnd(rules.decimals, '0'));
  return value <= rules.max ? value : null;
}

/** Which character, if any, is the decimal separator in this number. */
function decimalIn(text: string, { decimals, locale, grouping }: NumberRules): string | null {
  if (text.includes('٫')) return '٫';
  const marks = text.match(/[.,]/g);
  if (!marks) return null;
  const last = marks[marks.length - 1]!;
  if (!grouping) return last;
  // Both kinds: the last one is the decimal separator. One kind repeated: it groups thousands.
  if (marks.some((mark) => mark !== last)) return last;
  if (marks.length > 1) return null;

  const [before = '', after = ''] = text.split(last);
  const couldGroup = after.length === 3 && /^[1-9]\d{0,2}$/.test(before);
  if (!couldGroup) return last;
  if (decimals === 0) return null;
  // "1,299" or "1.299": the locale decides, except that dinars do have three decimals.
  return last === decimalSeparator(locale) || (decimals === 3 && last === '.') ? last : null;
}

/** The digits of a whole number, or null if its thousands separators are in the wrong places. */
function ungroup(whole: string, grouping: boolean): string | null {
  if (/^\d*$/.test(whole)) return whole;
  const marks = whole.match(/\D/g)!;
  if (!grouping || marks.some((mark) => mark !== marks[0])) return null;

  const groups = whole.split(marks[0]!);
  const [first = '', ...rest] = groups;
  const western = /^[1-9]\d{0,2}$/.test(first) && rest.every((group) => /^\d{3}$/.test(group));
  // South Asian: 1,29,99,999.
  const indian =
    /^[1-9]\d?$/.test(first) &&
    rest.slice(0, -1).every((group) => /^\d{2}$/.test(group)) &&
    /^\d{3}$/.test(rest[rest.length - 1]!);
  return western || indian ? groups.join('') : null;
}
