import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { calculate, totals, type CalcInput, type Deal, type Discount, type Tax } from './calculate';
import { currencyDecimals, formatMoney, maxAmount } from './money';
import { parseAmount } from './parse';
import { findOriginalPrice, findPercentOff, type ReverseInput } from './reverse';

const percent = fc.oneof(
  fc.bigInt(0n, 100_000n),
  fc.constantFrom(0n, 50_000n, 90_000n, 99_000n, 100_000n),
);
const discount: fc.Arbitrary<Discount> = fc.oneof(
  fc.record({ kind: fc.constant('percent' as const), value: percent }),
  fc.record({ kind: fc.constant('amount' as const), value: fc.bigInt(0n, 3000n) }),
);
const deal: fc.Arbitrary<Deal | null> = fc.oneof(
  fc.constant(null),
  fc.record({
    kind: fc.constant('buyGet' as const),
    buy: fc.integer({ min: 1, max: 3 }),
    get: fc.integer({ min: 1, max: 2 }),
    percent,
  }),
  fc.record({
    kind: fc.constant('setPrice' as const),
    count: fc.integer({ min: 1, max: 3 }),
    amount: fc.bigInt(0n, 3000n),
  }),
);
const tax: fc.Arbitrary<Tax> = fc.record({
  mode: fc.constantFrom('added' as const, 'included' as const, 'off' as const),
  rate: fc.oneof(fc.bigInt(0n, 100_000n), fc.constantFrom(8250n, 20_000n, 14_975n)),
});
const rest: fc.Arbitrary<ReverseInput> = fc.record({
  quantity: fc.integer({ min: 1, max: 6 }),
  deal,
  discounts: fc.array(discount, { maxLength: 3 }),
  tax,
});
const input = (price: fc.Arbitrary<bigint>): fc.Arbitrary<CalcInput> =>
  fc.tuple(price, rest).map(([p, r]) => ({ ...r, price: p }));
const anyPrice = fc.bigInt(0n, maxAmount(2));

describe('properties', () => {
  it('the lines always add up to the total', () => {
    fc.assert(
      fc.property(input(anyPrice), (i) => {
        const r = calculate(i);
        const after = r.lines.reduce((sum, l) => sum - l.saving, r.subtotal - r.dealSaving);
        expect(r.subtotal - r.saved).toBe(after);
        expect(r.net + r.tax).toBe(r.pay);
        expect(i.tax.mode === 'included' ? r.pay : r.net).toBe(after);
        expect(after >= 0n).toBe(true);
      }),
      { numRuns: 300 },
    );
  });

  it('more discount never raises the total', () => {
    fc.assert(
      fc.property(
        input(anyPrice),
        fc.nat(2),
        fc.bigInt(0n, 5000n),
        discount,
        (i, at, more, extra) => {
          const before = totals(i).pay;
          expect(totals({ ...i, discounts: [...i.discounts, extra] }).pay <= before).toBe(true);
          const bigger = i.discounts.map((d, n) =>
            n === at ? { ...d, value: d.value + more } : d,
          );
          expect(totals({ ...i, discounts: bigger }).pay <= before).toBe(true);
        },
      ),
      { numRuns: 300 },
    );
  });

  // Every price up to TOP, tried one by one, is the judge of the binary search.
  const TOP = 1500n;
  const table = (r: ReverseInput) => {
    const all: bigint[] = [];
    for (let price = 0n; price <= TOP; price++) all.push(totals({ ...r, price }).pay);
    return all;
  };
  const zeros = (n: bigint) => (n === 0n ? 99 : String(n).length - String(n).replace(/0+$/, '').length);
  const gap = (a: bigint, b: bigint) => (a > b ? a - b : b - a);

  it('finds the exact price whenever there is one, the roundest, and it goes forward again', () => {
    fc.assert(
      fc.property(rest, fc.bigInt(0n, TOP), (r, price) => {
        const all = table(r);
        const pay = all[Number(price)]!;
        const answer = findOriginalPrice(pay, r, 2);
        if (answer.kind === 'impossible') return;
        expect(answer.exact).toBe(true);
        expect(totals({ ...r, price: answer.price }).pay).toBe(pay);
        // The roundest price in range can't beat the answer.
        all.forEach((total, p) => {
          if (total !== pay) return;
          const other = BigInt(p);
          expect(
            zeros(answer.price) > zeros(other) ||
              (zeros(answer.price) === zeros(other) && answer.price <= other),
          ).toBe(true);
        });
      }),
      { numRuns: 150 },
    );
  });

  it('otherwise finds the nearest total, at the lowest price that gives it', () => {
    fc.assert(
      fc.property(rest, fc.bigInt(0n, 4000n), (r, pay) => {
        const all = table(r);
        // Only totals that the scan fully brackets can be judged.
        fc.pre(all[all.length - 1]! > pay);
        const answer = findOriginalPrice(pay, r, 2);
        if (answer.kind === 'impossible') return;
        let best = 0;
        all.forEach((total, p) => {
          const closer = gap(total, pay) - gap(all[best]!, pay);
          if (closer < 0n || (closer === 0n && total < all[best]!)) best = p;
        });
        expect(answer.exact).toBe(all.includes(pay));
        expect(answer.pay).toBe(all[best]);
        if (!answer.exact) expect(answer.price).toBe(BigInt(all.indexOf(all[best]!)));
      }),
      { numRuns: 150 },
    );
  });

  it('finds the percent off nearest to the typed total', () => {
    fc.assert(
      fc.property(fc.bigInt(0n, TOP), fc.bigInt(0n, 3200n), tax, (price, pay, t) => {
        const all = table({ quantity: 1, deal: null, discounts: [], tax: t }).slice(
          0,
          Number(price) + 1,
        );
        const answer = findPercentOff(price, pay, t);
        if (answer.kind === 'tooHigh') {
          expect(pay > all[all.length - 1]!).toBe(true);
          return;
        }
        const least = all.reduce((m, total) => (gap(total, pay) < m ? gap(total, pay) : m), 10_000n);
        const first = all.findIndex((total) => gap(total, pay) === least);
        expect(answer.discounted).toBe(BigInt(first));
        expect(answer.amountOff).toBe(price - answer.discounted);
        expect(answer.exact).toBe(least === 0n);
      }),
      { numRuns: 100 },
    );
  });

  it('reads back what it formats, in any locale and currency', () => {
    const locale = fc.constantFrom(
      'en-US', 'en-GB', 'en-IN', 'de-DE', 'de-CH', 'fr-FR', 'es-ES', 'pt-BR', 'ja-JP', 'zh-CN',
      'ar-EG', 'ar-SA', 'ar-KW', 'fa-IR', 'he-IL', 'hi-IN', 'bn-BD', 'sv-SE', 'nb-NO', 'pl-PL',
      'ru-RU', 'tr-TR', 'id-ID', 'vi-VN', 'th-TH', 'ko-KR', 'de-AT', 'it-CH',
    );
    const currency = fc.constantFrom(
      'USD', 'EUR', 'GBP', 'INR', 'JPY', 'KWD', 'CHF', 'BRL', 'SEK', 'NOK', 'DKK', 'PLN', 'RUB',
      'TRY', 'IDR', 'VND', 'THB', 'KRW', 'CNY', 'CAD', 'AUD', 'HKD', 'SAR', 'AED', 'EGP', 'ZAR',
      'IRR', 'BDT', 'PKR', 'ILS', 'BHD', 'CZK', 'HUF', 'PEN', 'MYR', 'SGD', 'CLP', 'QAR',
    );
    const value = fc.tuple(fc.nat(12), fc.bigInt(0n, 10n ** 13n)).map(([n, v]) => v % 10n ** BigInt(n));
    fc.assert(
      fc.property(locale, currency, value, fc.boolean(), (l, c, v, code) => {
        const amount = v > maxAmount(currencyDecimals(c)) ? v % maxAmount(currencyDecimals(c)) : v;
        const text = formatMoney(amount, c, l, { currencyDisplay: code ? 'code' : 'narrowSymbol' });
        expect(parseAmount(text, { locale: l, currency: c }), text).toBe(amount);
      }),
      { numRuns: 500 },
    );
  });
});
