import { describe, expect, it } from 'vitest';
import type { Discount } from './calculate';
import { maxAmount } from './money';
import { canFindPercentOff, findOriginalPrice, findPercentOff, type ReverseInput } from './reverse';

const off = { mode: 'off', rate: 0n } as const;
const plain: ReverseInput = { quantity: 1, deal: null, discounts: [], tax: off };
const percent = (value: bigint): Discount => ({ kind: 'percent', value });
const amount = (value: bigint): Discount => ({ kind: 'amount', value });
const twoFor30 = { kind: 'setPrice', count: 2, amount: 3000n } as const;

describe('findOriginalPrice', () => {
  const find = (pay: bigint, input: Partial<ReverseInput>) =>
    findOriginalPrice(pay, { ...plain, ...input }, 2);

  it('picks the roundest of the prices that fit', () => {
    expect(find(1000n, { discounts: [percent(90_000n)] })).toMatchObject({ price: 10_000n });
    expect(find(0n, { discounts: [amount(500n)] })).toMatchObject({ price: 0n, exact: true });
    expect(find(0n, {})).toMatchObject({ price: 0n });
    expect(find(-1n, {})).toMatchObject({ price: 0n });
  });

  it('cannot work from a total that says nothing about the price', () => {
    const anyPrice = { kind: 'impossible', reason: 'any-price' };
    expect(find(0n, { discounts: [percent(100_000n)] })).toEqual(anyPrice);
    expect(find(500n, { discounts: [percent(100_000n)] })).toEqual(anyPrice);
    expect(find(0n, { discounts: [amount(maxAmount(2))] })).toEqual(anyPrice);
    expect(find(3000n, { quantity: 2, deal: twoFor30 })).toEqual(anyPrice);
  });

  it('still answers below a set price, and when an odd item keeps the price in the total', () => {
    expect(find(2000n, { quantity: 2, deal: twoFor30 })).toMatchObject({ price: 1000n });
    expect(find(4800n, { quantity: 3, deal: twoFor30 })).toMatchObject({ price: 1800n });
  });

  it('gives up past the price limit', () => {
    const unreachable = { kind: 'impossible', reason: 'unreachable' };
    expect(find(maxAmount(2) + 1n, {})).toEqual(unreachable);
    expect(find(3001n, { quantity: 2, deal: twoFor30 })).toEqual(unreachable);
    expect(find(maxAmount(2), {})).toMatchObject({ price: maxAmount(2), exact: true });
    expect(findOriginalPrice(1_000_000_000n, plain, 0)).toEqual(unreachable);
  });

  it('copes with a set price above the limit', () => {
    const deal = { kind: 'setPrice', count: 2, amount: maxAmount(2) * 3n } as const;
    expect(find(100n, { quantity: 2, deal })).toMatchObject({ price: 50n, exact: true });
  });
});

describe('findPercentOff', () => {
  it('rejects a total above the full price', () => {
    const tax = { mode: 'added', rate: 8250n } as const;
    expect(findPercentOff(8000n, 8661n, tax)).toEqual({ kind: 'tooHigh', fullPrice: 8660n });
  });

  it('takes the nearest lower total, and shows one decimal of an exact amount', () => {
    const tax = { mode: 'added', rate: 8250n } as const;
    expect(findPercentOff(20_000n, 10_005n, tax)).toMatchObject({
      discounted: 9242n,
      amountOff: 10_758n,
      percent: 53_800n,
      pay: 10_004n,
      exact: false,
    });
  });

  it('is safe with a price of zero', () => {
    expect(findPercentOff(0n, 0n, off)).toMatchObject({ percent: 0n, amountOff: 0n });
    expect(findPercentOff(0n, 1n, off)).toEqual({ kind: 'tooHigh', fullPrice: 0n });
    expect(findPercentOff(-1n, -1n, off)).toMatchObject({ percent: 0n });
  });

  it('is offered only for a single discount and no deal', () => {
    expect(canFindPercentOff(plain)).toBe(true);
    expect(canFindPercentOff({ ...plain, discounts: [percent(1n), percent(1n)] })).toBe(false);
    expect(canFindPercentOff({ ...plain, deal: twoFor30 })).toBe(false);
  });
});
