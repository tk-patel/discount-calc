// The test vectors of PLAN.md section 5, every column.
import { describe, expect, it } from 'vitest';
import { calculate, type CalcInput, type Deal, type Discount, type Tax } from './calculate';
import { findOriginalPrice, findPercentOff } from './reverse';

const pct = (value: bigint): Discount => ({ kind: 'percent', value });
const amt = (value: bigint): Discount => ({ kind: 'amount', value });
const off: Tax = { mode: 'off', rate: 0n };
const added = (rate: bigint): Tax => ({ mode: 'added', rate });
const included = (rate: bigint): Tax => ({ mode: 'included', rate });
const bogo50: Deal = { kind: 'buyGet', buy: 1, get: 1, percent: 50_000n };
const threeForTwo: Deal = { kind: 'buyGet', buy: 2, get: 1, percent: 100_000n };
const twoFor30: Deal = { kind: 'setPrice', count: 2, amount: 3000n };

interface Vector {
  id: number;
  price: bigint;
  discounts?: Discount[];
  tax?: Tax;
  quantity?: number;
  deal?: Deal;
  lines: bigint[];
  taxAmount: bigint;
  net: bigint;
  pay: bigint;
  save: bigint;
  percent: bigint;
  each?: bigint;
  noSaving?: boolean;
}

// prettier-ignore
const vectors: Vector[] = [
  { id: 1, price: 8000n, discounts: [pct(30_000n)], lines: [2400n], taxAmount: 0n, net: 5600n, pay: 5600n, save: 2400n, percent: 30_000n },
  { id: 2, price: 8000n, discounts: [pct(30_000n), pct(20_000n)], tax: added(8250n), lines: [2400n, 1120n], taxAmount: 370n, net: 4480n, pay: 4850n, save: 3520n, percent: 44_000n },
  { id: 3, price: 8000n, discounts: [pct(30_000n), pct(20_000n)], tax: included(20_000n), lines: [2400n, 1120n], taxAmount: 747n, net: 3733n, pay: 4480n, save: 3520n, percent: 44_000n },
  { id: 4, price: 7999n, discounts: [pct(30_000n)], tax: added(8875n), lines: [2400n], taxAmount: 497n, net: 5599n, pay: 6096n, save: 2400n, percent: 30_000n },
  { id: 5, price: 8000n, discounts: [pct(20_000n), amt(1000n)], lines: [1600n, 1000n], taxAmount: 0n, net: 5400n, pay: 5400n, save: 2600n, percent: 32_500n },
  { id: 6, price: 8000n, discounts: [amt(1000n), pct(20_000n)], lines: [1000n, 1400n], taxAmount: 0n, net: 5600n, pay: 5600n, save: 2400n, percent: 30_000n },
  { id: 7, price: 1500n, discounts: [amt(2000n)], tax: added(13_000n), lines: [1500n], taxAmount: 0n, net: 0n, pay: 0n, save: 1500n, percent: 100_000n },
  { id: 8, price: 1980n, discounts: [pct(20_000n)], tax: included(10_000n), lines: [396n], taxAmount: 144n, net: 1440n, pay: 1584n, save: 396n, percent: 20_000n },
  { id: 9, price: 12_750n, discounts: [pct(15_000n)], lines: [1913n], taxAmount: 0n, net: 10_837n, pay: 10_837n, save: 1913n, percent: 15_000n },
  { id: 10, price: 12_999_900n, discounts: [pct(12_000n)], tax: included(18_000n), lines: [1_559_988n], taxAmount: 1_745_071n, net: 9_694_841n, pay: 11_439_912n, save: 1_559_988n, percent: 12_000n },
  { id: 11, price: 10_000n, discounts: [pct(25_000n)], tax: added(14_975n), lines: [2500n], taxAmount: 1123n, net: 7500n, pay: 8623n, save: 2500n, percent: 25_000n },
  { id: 12, price: 4000n, quantity: 2, deal: bogo50, lines: [2000n], taxAmount: 0n, net: 6000n, pay: 6000n, save: 2000n, percent: 25_000n, each: 3000n },
  { id: 13, price: 1500n, quantity: 3, deal: threeForTwo, lines: [1500n], taxAmount: 0n, net: 3000n, pay: 3000n, save: 1500n, percent: 33_300n, each: 1000n },
  { id: 14, price: 1800n, quantity: 2, deal: twoFor30, lines: [600n], taxAmount: 0n, net: 3000n, pay: 3000n, save: 600n, percent: 16_700n, each: 1500n },
  { id: 15, price: 1800n, quantity: 3, deal: twoFor30, lines: [600n], taxAmount: 0n, net: 4800n, pay: 4800n, save: 600n, percent: 11_100n, each: 1600n },
  { id: 16, price: 1400n, quantity: 2, deal: twoFor30, lines: [0n], taxAmount: 0n, net: 2800n, pay: 2800n, save: 0n, percent: 0n, each: 1400n, noSaving: true },
  { id: 17, price: 4000n, quantity: 2, deal: bogo50, discounts: [pct(10_000n)], tax: added(8250n), lines: [2000n, 600n], taxAmount: 446n, net: 5400n, pay: 5846n, save: 2600n, percent: 32_500n, each: 2923n },
  { id: 18, price: 0n, discounts: [pct(30_000n)], tax: added(8250n), lines: [0n], taxAmount: 0n, net: 0n, pay: 0n, save: 0n, percent: 0n },
  { id: 19, price: 99_999_999_999n, discounts: [pct(33_333n)], tax: added(9975n), lines: [33_333_000_000n], taxAmount: 6_650_033_250n, net: 66_666_999_999n, pay: 73_317_033_249n, save: 33_333_000_000n, percent: 33_300n },
];

describe('PLAN section 5 vectors', () => {
  it.each(vectors)('vector $id', (v) => {
    const input: CalcInput = {
      price: v.price,
      quantity: v.quantity ?? 1,
      deal: v.deal ?? null,
      discounts: v.discounts ?? [],
      tax: v.tax ?? off,
    };
    const result = calculate(input);
    const lines = [...(v.deal ? [result.dealSaving] : []), ...result.lines.map((l) => l.saving)];
    expect({
      lines,
      tax: result.tax,
      net: result.net,
      pay: result.pay,
      save: result.saved,
      percent: result.truePercent.rounded,
      each: result.perItem,
      noSaving: result.dealHasNoSaving,
    }).toEqual({
      lines: v.lines,
      tax: v.taxAmount,
      net: v.net,
      pay: v.pay,
      save: v.save,
      percent: v.percent,
      each: v.each ?? v.pay,
      noSaving: v.noSaving ?? false,
    });
  });
});

describe('PLAN section 5 reverse vectors', () => {
  const without = (discounts: Discount[], tax: Tax) => ({
    quantity: 1,
    deal: null,
    discounts,
    tax,
  });

  it('R1: $80, pay $52 is 35% off', () => {
    expect(findPercentOff(8000n, 5200n, off)).toEqual({
      kind: 'found',
      percent: 35_000n,
      amountOff: 2800n,
      discounted: 5200n,
      pay: 5200n,
      exact: true,
    });
  });

  it('R2: pay $52 after 35% off was $80.00', () => {
    expect(findOriginalPrice(5200n, without([pct(35_000n)], off), 2)).toEqual({
      kind: 'found',
      price: 8000n,
      pay: 5200n,
      exact: true,
    });
  });

  it('R3: pay $100 at 30% off with 8.25% added', () => {
    expect(findOriginalPrice(10_000n, without([pct(30_000n)], added(8250n)), 2)).toEqual({
      kind: 'found',
      price: 13_197n,
      pay: 10_000n,
      exact: true,
    });
  });

  it('R4: $80, pay $56.29 with 8.25% added is net $52.00, 35% off', () => {
    expect(findPercentOff(8000n, 5629n, added(8250n))).toEqual({
      kind: 'found',
      percent: 35_000n,
      amountOff: 2800n,
      discounted: 5200n,
      pay: 5629n,
      exact: true,
    });
  });

  it('R5: $100.05 is impossible at 8.25%, so the nearest (lower) is marked', () => {
    expect(findOriginalPrice(10_005n, without([], added(8250n)), 2)).toEqual({
      kind: 'found',
      price: 9242n,
      pay: 10_004n,
      exact: false,
    });
  });
});
