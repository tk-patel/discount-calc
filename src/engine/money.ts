// Money is a bigint of the currency's minor units. Percentages are a bigint of thousandths of a
// percent (8.875% is 8875n). Nothing here turns either into a floating-point number.

export const HUNDRED_PERCENT = 100_000n;
export const MAX_QUANTITY = 999;
export const MAX_DISCOUNTS = 5;
export const MINUS = '\u2212';

/** n / d rounded half up. n must not be negative and d must be positive. */
export function divRound(n: bigint, d: bigint): bigint {
  return (2n * n + d) / (2n * d);
}

/** Keeps a value within 0..max. */
export function clamp(value: bigint, max?: bigint): bigint {
  if (value < 0n) return 0n;
  return max !== undefined && value > max ? max : value;
}

/** The price limit, 999,999,999.99, in minor units of a currency with this many decimals. */
export function maxAmount(decimals: number): bigint {
  return (99_999_999_999n * 10n ** BigInt(decimals)) / 100n;
}

/** How many decimals a currency has: 0, 2 or 3. Throws on a code that is not three letters. */
export function currencyDecimals(currency: string): number {
  const format = new Intl.NumberFormat('en', { style: 'currency', currency });
  return format.resolvedOptions().maximumFractionDigits as number;
}

/** 1234n at scale 2 is "12.34". Exact, so Intl can format it without going through a float. */
export function toDecimalString(value: bigint, scale: number): `${number}` {
  const sign = value < 0n ? '-' : '';
  const digits = String(value < 0n ? -value : value).padStart(scale + 1, '0');
  const point = digits.length - scale;
  const fraction = scale ? `.${digits.slice(point)}` : '';
  return `${sign}${digits.slice(0, point)}${fraction}` as `${number}`;
}

export interface MoneyFormat {
  /** Also show "+" on amounts above zero. */
  signed?: boolean;
  /** Defaults to "narrowSymbol": the sign a local would expect, as the country is on screen. */
  currencyDisplay?: 'narrowSymbol' | 'symbol' | 'code';
}

/** The pieces of a formatted amount, for styling them apart. Minus is U+2212. */
export function formatMoneyParts(
  value: bigint,
  currency: string,
  locale: string,
  { signed = false, currencyDisplay = 'narrowSymbol' }: MoneyFormat = {},
): Intl.NumberFormatPart[] {
  const decimals = currencyDecimals(currency);
  const format = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    signDisplay: signed ? 'exceptZero' : 'auto',
  });
  return format
    .formatToParts(toDecimalString(value, decimals))
    .map((part) => (part.type === 'minusSign' ? { ...part, value: MINUS } : part));
}

export function formatMoney(
  value: bigint,
  currency: string,
  locale: string,
  options?: MoneyFormat,
): string {
  return formatMoneyParts(value, currency, locale, options)
    .map((part) => part.value)
    .join('');
}

export function currencySymbol(
  currency: string,
  locale: string,
  currencyDisplay: MoneyFormat['currencyDisplay'] = 'narrowSymbol',
): string {
  const parts = formatMoneyParts(0n, currency, locale, { currencyDisplay });
  return parts.find((part) => part.type === 'currency')!.value;
}

export function decimalSeparator(locale: string): string {
  const parts = new Intl.NumberFormat(locale).formatToParts(1.5);
  return parts.find((part) => part.type === 'decimal')!.value;
}

/** A percentage with at most `maxDecimals` decimals: 32500n is "32.5%". */
export function formatPercent(value: bigint, locale: string, maxDecimals = 1): string {
  const format = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: maxDecimals,
  });
  // Intl multiplies by 100, so thousandths of a percent are five places down.
  return format.format(toDecimalString(value, 5)).replace('-', MINUS);
}

/** A tax or discount rate in full: 14975n is "14.975%". */
export function formatRate(value: bigint, locale: string): string {
  return formatPercent(value, locale, 3);
}
