import { currencyDecimals, currencySymbol, formatMoney, formatTyped } from '../engine';

/** What a locale writes before and after the number itself. */
export interface Affix {
  pre: string;
  post: string;
}

const NUMERIC = new Set(['integer', 'group', 'decimal', 'fraction']);
const cache = new Map<string, unknown>();

function once<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

function split(parts: Intl.NumberFormatPart[]): Affix {
  const first = parts.findIndex((p) => NUMERIC.has(p.type));
  const last = parts.findLastIndex((p) => NUMERIC.has(p.type));
  const join = (some: Intl.NumberFormatPart[]) => some.map((p) => p.value).join('');
  return { pre: join(parts.slice(0, first)), post: join(parts.slice(last + 1)) };
}

export const moneyAffix = (currency: string, locale: string): Affix =>
  once(`m ${locale} ${currency}`, () =>
    split(
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        currencyDisplay: 'narrowSymbol',
      }).formatToParts(0),
    ),
  );

export const percentAffix = (locale: string): Affix =>
  once(`p ${locale}`, () =>
    split(new Intl.NumberFormat(locale, { style: 'percent' }).formatToParts(0)),
  );

export const decimals = (currency: string): number =>
  once(`d ${currency}`, () => currencyDecimals(currency));

/**
 * Keeps an amount with right-to-left letters from reordering the sentence around it. Inside one, a
 * sign such as "US$" or "R$" keeps its own order: the "$" would otherwise jump to the other end.
 */
const isolate = (text: string) =>
  /[\u0590-\u08ff\u200f\ufb1d-\ufefc]/.test(text)
    ? `\u2068${text.replace(/[A-Za-z]+[^A-Za-z\d\s\u200f]/, '\u2066$&\u2069')}\u2069`
    : text;

export const symbol = (currency: string, locale: string): string =>
  once(`s ${locale} ${currency}`, () => {
    const sign = currencySymbol(currency, locale);
    // In Arabic a sign on its own is marked as it is inside an amount, which starts with this mark.
    return isolate(/^ar/.test(locale) ? `\u200f${sign}` : sign);
  });

export const money = (value: bigint, currency: string, locale: string, signed = false): string =>
  isolate(formatMoney(value, currency, locale, { signed }));

/** An amount as it is being typed, with the currency sign where the locale puts it. */
export function typedMoney(raw: string, currency: string, locale: string): string {
  const { pre, post } = moneyAffix(currency, locale);
  return isolate(pre + formatTyped(raw, locale) + post);
}
