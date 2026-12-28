import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clamp,
  currencyDecimals,
  currencySymbol,
  decimalSeparator,
  divRound,
  formatMoney,
  formatMoneyParts,
  formatPercent,
  formatRate,
  maxAmount,
  numberFormat,
  toDecimalString,
} from './money';

describe('money', () => {
  it('rounds half up and clamps', () => {
    expect([divRound(1n, 2n), divRound(149n, 100n), divRound(150n, 100n)]).toEqual([1n, 1n, 2n]);
    expect([clamp(-1n), clamp(5n), clamp(5n, 3n), clamp(2n, 3n)]).toEqual([0n, 5n, 3n, 2n]);
  });

  it('knows the decimals and the limit of each currency', () => {
    expect(['USD', 'JPY', 'KWD', 'idr', 'RSD', 'MUR', 'XXX'].map(currencyDecimals)).toEqual([
      2, 0, 3, 0, 2, 2, 2,
    ]);
    expect(() => currencyDecimals('US')).toThrow(RangeError);
    expect([0, 2, 3].map(maxAmount)).toEqual([999_999_999n, 99_999_999_999n, 999_999_999_990n]);
  });

  it('writes exact decimal strings', () => {
    expect(toDecimalString(5n, 2)).toBe('0.05');
    expect(toDecimalString(-1234n, 2)).toBe('-12.34');
    expect(toDecimalString(1980n, 0)).toBe('1980');
  });

  it('formats money in the locale without losing digits', () => {
    expect(formatMoney(4850n, 'USD', 'en-US')).toBe('$48.50');
    expect(formatMoney(-2400n, 'USD', 'en-US')).toBe('−$24.00');
    expect(formatMoney(370n, 'USD', 'en-US', { signed: true })).toBe('+$3.70');
    expect(formatMoney(0n, 'USD', 'en-US', { signed: true })).toBe('$0.00');
    expect(formatMoney(1584n, 'JPY', 'ja-JP')).toBe('￥1,584');
    expect(formatMoney(11_439_912n, 'INR', 'en-IN')).toBe('₹1,14,399.12');
    expect(formatMoney(10_837n, 'KWD', 'en')).toBe('KWD\u00a010.837');
    expect(formatMoney(900_719_925_474_099_301n, 'USD', 'en-US')).toBe('$9,007,199,254,740,993.01');
    expect(formatMoney(100n, 'CAD', 'en-US', { currencyDisplay: 'symbol' })).toBe('CA$1.00');
  });

  it('gives the parts for display', () => {
    expect(formatMoneyParts(-100n, 'USD', 'en-US').map((part) => part.type)).toEqual([
      'minusSign',
      'currency',
      'integer',
      'decimal',
      'fraction',
    ]);
    expect(currencySymbol('USD', 'en-US')).toBe('$');
    expect(currencySymbol('USD', 'en-US', 'code')).toBe('USD');
    expect([decimalSeparator('en'), decimalSeparator('de')]).toEqual(['.', ',']);
  });

  it('formats percentages to one decimal, and rates in full', () => {
    expect(formatPercent(32_500n, 'en')).toBe('32.5%');
    expect(formatPercent(44_000n, 'en')).toBe('44%');
    expect(formatPercent(33_333n, 'en')).toBe('33.3%');
    expect(formatPercent(-5000n, 'en')).toBe('−5%');
    expect(formatRate(14_975n, 'en')).toBe('14.975%');
  });
});

describe('formatter cache', () => {
  it('reuses a formatter, and drops the oldest when full', () => {
    const first = numberFormat('en', { maximumFractionDigits: 1 });
    expect(numberFormat('en', { maximumFractionDigits: 1 })).toBe(first);
    for (let i = 0; i < 70; i++) numberFormat('en', { minimumIntegerDigits: 1 + (i % 21), maximumFractionDigits: i % 4 });
    for (let i = 0; i < 70; i++) numberFormat(`en-u-ca-gregory-x-n${i}`);
    expect(numberFormat('en', { maximumFractionDigits: 1 })).not.toBe(first);
  });
});

describe('engines that read decimal strings as floats', () => {
  afterEach(() => vi.restoreAllMocks());

  const all = async () => {
    vi.resetModules();
    const money = await import('./money');
    const out: unknown[] = [];
    const values = [0n, 1n, -1n, 5n, -50n, 4850n, -2400n, 100_000n, 11_439_912n, 900_719_925_474_099_301n];
    for (const locale of ['en-US', 'en-IN', 'de-DE', 'es-ES', 'fr-CH', 'ar-EG', 'fa-IR', 'bn-BD', 'tr-TR', 'he-IL']) {
      for (const value of values) {
        for (const currency of ['USD', 'JPY', 'KWD', 'IDR']) {
          for (const signed of [false, true]) {
            out.push(money.formatMoneyParts(value, currency, locale, { signed }));
          }
        }
      }
      // Rates and savings stop at 100%. Past 999% a few locales group percentages differently.
      for (const value of [0n, -4n, -5000n, 5n, 8875n, 14_975n, 33_333n, 99_999n, 100_000n, 999_999n]) {
        for (const decimals of [0, 1, 3, 4]) out.push(money.formatPercent(value, locale, decimals));
      }
    }
    return out;
  };

  it('formats the same, without handing Intl a string', async () => {
    const normal = await all();

    const prototype = Intl.NumberFormat.prototype as unknown as { format: unknown };
    const getter = Object.getOwnPropertyDescriptor(prototype, 'format')!.get!;
    vi.spyOn(prototype, 'format', 'get').mockImplementation(function (this: Intl.NumberFormat) {
      const real = getter.call(this) as (n: number | bigint) => string;
      return (n: unknown) => real(typeof n === 'bigint' ? n : Number(n));
    });
    const parts = vi.spyOn(Intl.NumberFormat.prototype, 'formatToParts');

    expect(await all()).toEqual(normal);
    expect(parts.mock.calls.some(([n]) => typeof n === 'string')).toBe(false);
  });
});
