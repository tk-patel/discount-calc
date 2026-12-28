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

// How shops price, which is not always the ISO minor unit. A table, not Intl, so that every
// browser agrees. Anything not listed has 2 (including RSD and MUR, where shelf prices do show them).
const WHOLE_UNITS = new Set(
  (
    'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF ' +
    'IDR HUF COP TWD PKR IRR IQD LAK LBP MMK SYP YER SOS TZS UZS KPW MGA AFN ALL CRC AMD MNT GYD'
  ).split(' '),
);
const THREE_DECIMALS = new Set('BHD JOD KWD LYD OMR TND'.split(' '));

/** How many decimals a price in this currency has: 0, 2 or 3. Throws on a malformed code. */
export function currencyDecimals(currency: string): number {
  if (!/^[a-z]{3}$/i.test(currency)) throw new RangeError(`Invalid currency code: ${currency}`);
  const code = currency.toUpperCase();
  return WHOLE_UNITS.has(code) ? 0 : THREE_DECIMALS.has(code) ? 3 : 2;
}

const formats = new Map<string, Intl.NumberFormat>();
const CACHE_LIMIT = 64;

/** Building an Intl.NumberFormat is slow and a key press needs several, so they are kept. */
export function numberFormat(
  locale: string,
  options: Intl.NumberFormatOptions = {},
): Intl.NumberFormat {
  const key = JSON.stringify([locale, options]);
  let format = formats.get(key);
  if (!format) {
    if (formats.size >= CACHE_LIMIT) formats.delete(formats.keys().next().value!);
    format = new Intl.NumberFormat(locale, options);
    formats.set(key, format);
  }
  return format;
}

/** 1234n at scale 2 is "12.34". Exact, so Intl can format it without going through a float. */
export function toDecimalString(value: bigint, scale: number): `${number}` {
  const sign = value < 0n ? '-' : '';
  const digits = String(value < 0n ? -value : value).padStart(scale + 1, '0');
  const point = digits.length - scale;
  const fraction = scale ? `.${digits.slice(point)}` : '';
  return `${sign}${digits.slice(0, point)}${fraction}` as `${number}`;
}

let exactStrings: boolean | undefined;

/** Older engines turn a decimal string into a float before formatting it. */
function formatsStringsExactly(): boolean {
  exactStrings ??=
    new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(
      '9007199254740993.01' as `${number}`,
    ) === '9,007,199,254,740,993.01';
  return exactStrings;
}

/**
 * The parts of value / 10^digits, shown with `digits` decimals, never by way of a float. With
 * `percent`, the value is in percent and the formatter has the percent style.
 */
function exactParts(
  format: Intl.NumberFormat,
  value: bigint,
  digits: number,
  percent = false,
): Intl.NumberFormatPart[] {
  if (formatsStringsExactly()) {
    return format.formatToParts(toDecimalString(value, percent ? digits + 2 : digits));
  }
  // Intl takes a BigInt exactly. So lay the string out from a stand-in of the same sign, then put
  // in the integer digits formatted as a BigInt, and the fraction digit by digit.
  const [whole = '', fraction = ''] = toDecimalString(value < 0n ? -value : value, digits).split('.');
  const standIn = (value === 0n ? 0 : percent ? 0.01 : 1) * (value < 0n ? -1 : 1);
  const isInteger = (part: Intl.NumberFormatPart) =>
    part.type === 'integer' || part.type === 'group';
  const shell = format.formatToParts(standIn);
  const start = shell.findIndex(isInteger);
  // A percent formatter would multiply by 100, so group and translate the digits without it. A few
  // locales group percentages over 999% differently, which no discount or tax rate reaches.
  const plain = percent ? numberFormat(format.resolvedOptions().locale) : format;
  const integerOf = (digits: string) => plain.formatToParts(BigInt(digits)).filter(isInteger);
  const integer = integerOf(whole);
  const decimalDigits = [...fraction].map((d) => integerOf(d)[0]!.value).join('');
  return [
    ...shell.slice(0, start),
    ...integer,
    ...shell
      .slice(start)
      .filter((part) => !isInteger(part))
      .map((part) =>
        part.type === 'fraction' ? { ...part, value: decimalDigits } : part,
      ),
  ];
}

const withMinus = (part: Intl.NumberFormatPart) =>
  part.type === 'minusSign' ? { ...part, value: MINUS } : part;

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
  const format = numberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    signDisplay: signed ? 'exceptZero' : 'auto',
  });
  return exactParts(format, value, decimals).map(withMinus);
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
  const parts = numberFormat(locale).formatToParts(1.5);
  return parts.find((part) => part.type === 'decimal')!.value;
}

/** A percentage with at most `maxDecimals` (up to 3) decimals: 32500n is "32.5%". */
export function formatPercent(value: bigint, locale: string, maxDecimals = 1): string {
  // Round and drop trailing zeros here, so the formatter is told exactly how many to show.
  let digits = Math.min(maxDecimals, 3);
  let shown = divRound(value < 0n ? -value : value, 10n ** BigInt(3 - digits));
  while (digits > 0 && shown % 10n === 0n) {
    shown /= 10n;
    digits--;
  }
  const format = numberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return exactParts(format, value < 0n ? -shown : shown, digits, true)
    .map((part) => withMinus(part).value)
    .join('');
}

/** A tax or discount rate in full: 14975n is "14.975%". */
export function formatRate(value: bigint, locale: string): string {
  return formatPercent(value, locale, 3);
}
