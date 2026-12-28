import { readdirSync, readFileSync } from 'node:fs';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  calculate,
  currencyDecimals,
  HUNDRED_PERCENT,
  MAX_DISCOUNTS,
  MAX_QUANTITY,
  maxAmount,
  type CalcInput,
} from '../engine';
import { decodeShare, encodeShare, type SharedCalculation } from './share';

const snapshot = (currency: string, input: CalcInput) => ({
  country: 'US',
  province: null,
  currency,
  input,
});

const plain: CalcInput = {
  price: 8000n,
  quantity: 1,
  deal: null,
  discounts: [],
  tax: { mode: 'off', rate: 0n },
};

function assertInRange({ currency, input }: SharedCalculation) {
  const max = maxAmount(currencyDecimals(currency));
  const money = (v: bigint) => expect(v >= 0n && v <= max).toBe(true);
  const percent = (v: bigint) => expect(v >= 0n && v <= HUNDRED_PERCENT).toBe(true);
  const count = (v: number) => expect(Number.isInteger(v) && v >= 1 && v <= MAX_QUANTITY).toBe(true);
  expect(currency).toMatch(/^[A-Z]{3}$/);
  money(input.price);
  count(input.quantity);
  percent(input.tax.rate);
  expect(['added', 'included', 'off']).toContain(input.tax.mode);
  expect(input.discounts.length).toBeLessThanOrEqual(MAX_DISCOUNTS);
  for (const d of input.discounts) (d.kind === 'percent' ? percent : money)(d.value);
  if (input.deal?.kind === 'buyGet') {
    count(input.deal.buy);
    count(input.deal.get);
    percent(input.deal.percent);
  } else if (input.deal) {
    count(input.deal.count);
    money(input.deal.amount);
  }
  expect(() => calculate(input)).not.toThrow();
}

// fast-check's records may have no prototype, which strict equality would count as a difference.
const record = <T>(model: { [K in keyof T]: fc.Arbitrary<T[K]> }) =>
  fc.record(model).map((value) => ({ ...value }) as T);

const valid = fc.constantFrom('USD', 'EUR', 'JPY', 'KWD').chain((currency) => {
  const money = fc.bigInt({ min: 0n, max: maxAmount(currencyDecimals(currency)) });
  const percent = fc.bigInt({ min: 0n, max: HUNDRED_PERCENT });
  const count = fc.integer({ min: 1, max: MAX_QUANTITY });
  return record({
    currency: fc.constant(currency),
    input: record<CalcInput>({
      price: money,
      quantity: count,
      discounts: fc.array(
        fc.oneof(
          record({ kind: fc.constant('percent' as const), value: percent }),
          record({ kind: fc.constant('amount' as const), value: money }),
        ),
        { maxLength: MAX_DISCOUNTS },
      ),
      tax: fc.oneof(
        fc.constant({ mode: 'off' as const, rate: 0n }),
        record({ mode: fc.constantFrom('added' as const, 'included' as const), rate: percent }),
      ),
      deal: fc.oneof(
        fc.constant(null),
        record({ kind: fc.constant('buyGet' as const), buy: count, get: count, percent }),
        record({ kind: fc.constant('setPrice' as const), count, amount: money }),
      ),
    }),
  });
});

describe('encodeShare', () => {
  it('writes the documented form', () => {
    const input: CalcInput = {
      price: 8000n,
      quantity: 2,
      deal: { kind: 'buyGet', buy: 1, get: 1, percent: 50_000n },
      discounts: [
        { kind: 'percent', value: 30_000n },
        { kind: 'amount', value: 1050n },
      ],
      tax: { mode: 'added', rate: 8250n },
    };
    expect(encodeShare(snapshot('USD', input))).toBe(
      '#v=1&c=USD&p=80&d=30p,10.5a&t=8.25a&q=2&g=1x1x50',
    );
    const set: CalcInput = { ...plain, deal: { kind: 'setPrice', count: 2, amount: 3000n } };
    expect(encodeShare(snapshot('USD', set))).toBe('#v=1&c=USD&p=80&s=2x30');
  });

  it('clamps rather than writing what it could not read back', () => {
    const wild: CalcInput = {
      price: -5n,
      quantity: NaN,
      deal: null,
      discounts: Array.from({ length: 9 }, () => ({ kind: 'percent', value: 999_999n })),
      tax: { mode: 'included', rate: -1n },
    };
    expect(encodeShare(snapshot('USD', wild))).toBe(
      '#v=1&c=USD&p=0&d=100p,100p,100p,100p,100p&t=0i',
    );
    expect(() => encodeShare(snapshot('not money', plain))).not.toThrow();
  });
});

describe('decodeShare', () => {
  it('reads back exactly what was written', () => {
    fc.assert(
      fc.property(valid, ({ currency, input }) => {
        const link = encodeShare(snapshot(currency, input));
        expect(link.length).toBeLessThan(200);
        expect(decodeShare(link)).toStrictEqual({ currency, input });
      }),
      { numRuns: 1000 },
    );
  });

  it('decodes every link on the guide pages', () => {
    const pages = new URL('../layouts/pages/', import.meta.url);
    const links = readdirSync(pages)
      .filter((file) => file.endsWith('.astro'))
      .flatMap((file) => readFileSync(new URL(file, pages), 'utf8').match(/v=1&[^'"`\s)]*/g) ?? []);
    expect(links.length).toBeGreaterThanOrEqual(7);
    for (const link of links) {
      const shared = decodeShare(link);
      expect(shared, link).not.toBeNull();
      assertInRange(shared!);
      // Nothing was dropped on the way.
      expect(encodeShare(snapshot(shared!.currency, shared!.input))).toBe(`#${link}`);
    }
  });

  it('accepts escaped commas and a missing "#"', () => {
    expect(decodeShare('v=1&c=USD&p=80&d=30p%2C20p')?.input.discounts).toHaveLength(2);
  });

  it.each([
    '',
    '#',
    '#help',
    '#v=2&c=USD&p=80',
    '#c=USD&p=80',
    '#v=1&p=80',
    '#v=1&c=usd&p=80',
    '#v=1&c=USDD&p=80',
    '#v=1&c=USD',
    '#v=1&c=USD&q=3',
    '#v=1&c=USD&p=-80',
    '#v=1&c=USD&p=1e9',
    '#v=1&c=USD&p=0x10',
    '#v=1&c=USD&p=Infinity',
    '#v=1&c=USD&p=80.001',
    '#v=1&c=JPY&p=80.5',
    '#v=1&c=USD&p=%E0%A4%A',
    '#v=1&c=USD&p=<script>alert(1)</script>',
    `#v=1&c=USD&p=80&x=${'9'.repeat(600)}`,
    `#v=1&c=USD&p=${'9'.repeat(100_000)}`,
  ])('has nothing usable in %j', (link) => {
    expect(decodeShare(link.slice(0, 2000))).toBeNull();
  });

  it('clamps to the limits, keeps five discounts and skips what it cannot read', () => {
    const shared = decodeShare(
      '#v=1&c=USD&p=99999999999999999999&q=100000&t=500a&d=zz,200p,5x,1a,2a,3a,4a,5a&g=0x5000x900',
    )!;
    assertInRange(shared);
    expect(shared.input).toStrictEqual({
      price: maxAmount(2),
      quantity: MAX_QUANTITY,
      deal: { kind: 'buyGet', buy: 1, get: MAX_QUANTITY, percent: HUNDRED_PERCENT },
      discounts: [
        { kind: 'percent', value: HUNDRED_PERCENT },
        ...[100n, 200n, 300n, 400n].map((value) => ({ kind: 'amount', value })),
      ],
      tax: { mode: 'added', rate: HUNDRED_PERCENT },
    });
  });

  it('cannot reach a prototype', () => {
    const shared = decodeShare('#v=1&c=USD&p=1&__proto__=x&constructor=y&toString=z&v=2')!;
    expect(shared.input).toStrictEqual({ ...plain, price: 100n });
    expect(({} as Record<string, unknown>).x).toBeUndefined();
    expect(Object.getPrototypeOf(shared)).toBe(Object.prototype);
  });

  it('never throws and never returns a value out of range', () => {
    const piece = fc.constantFrom(
      ...['#', '&', '=', ',', '.', 'x', 'p', 'a', 'i', '-', '%', '%2C', 'e', ' ', '__proto__'],
      ...['v', 'c', 'd', 't', 'q', 'g', 's', 'v=1', 'c=USD', 'c=JPY', '0', '1', '9', '999999999999'],
    );
    const link = fc.oneof(
      fc.string({ unit: 'binary', maxLength: 600 }),
      fc.array(piece, { maxLength: 80 }).map((parts) => parts.join('')),
      fc.array(piece, { maxLength: 60 }).map((parts) => `#v=1&c=USD&p=${parts.join('')}`),
    );
    fc.assert(
      fc.property(link, (hash) => {
        const shared = decodeShare(hash);
        if (shared) assertInRange(shared);
      }),
      { numRuns: 5000 },
    );
  });
});
