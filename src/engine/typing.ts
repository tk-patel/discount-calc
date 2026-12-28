// What the keypad builds: a plain string of the digits typed, with "." as the decimal point.
// Digits are literal ("79.99" is 79.99), and a key that would break a limit does nothing.

import {
  currencyDecimals,
  decimalSeparator,
  HUNDRED_PERCENT,
  maxAmount,
  numberFormat,
  toDecimalString,
} from './money';

export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '00' | '.' | 'backspace';

export interface TypedLimits {
  decimals: number;
  max: bigint;
}

export function amountLimits(currency: string): TypedLimits {
  const decimals = currencyDecimals(currency);
  return { decimals, max: maxAmount(decimals) };
}

/** Discounts and tax rates: thousandths of a percent, up to 100. */
export const PERCENT_LIMITS: TypedLimits = { decimals: 3, max: HUNDRED_PERCENT };

/** The value of a typed string: minor units, or thousandths of a percent. Empty is zero. */
export function typedValue(raw: string, decimals: number): bigint {
  const [whole = '', fraction = ''] = raw.split('.');
  return BigInt(whole + fraction.padEnd(decimals, '0').slice(0, decimals));
}

/** The string that would have typed this value, for a value that was pasted or worked out. */
export function typedFromValue(value: bigint, decimals: number): string {
  const text = toDecimalString(value, decimals);
  return decimals ? text.replace(/\.?0+$/, '') : text;
}

export function pressKey(raw: string, key: Key, limits: TypedLimits): string {
  if (key === 'backspace') return raw.slice(0, -1);
  if (key === '00') return pressKey(pressKey(raw, '0', limits), '0', limits);
  if (key === '.') return limits.decimals === 0 || raw.includes('.') ? raw : `${raw || '0'}.`;

  const next = raw === '0' ? key : raw + key;
  const fraction = next.split('.')[1] ?? '';
  const fits = fraction.length <= limits.decimals && typedValue(next, limits.decimals) <= limits.max;
  return fits ? next : raw;
}

/** The typed string as the shopper's locale writes it, keeping a trailing point and zeros. */
export function formatTyped(raw: string, locale: string): string {
  if (raw === '') return '';
  const [whole = '', fraction] = raw.split('.');
  const format = numberFormat(locale);
  const grouped = format.format(BigInt(whole));
  if (fraction === undefined) return grouped;
  const digits = [...fraction].map((digit) => format.format(BigInt(digit))).join('');
  return grouped + decimalSeparator(locale) + digits;
}
