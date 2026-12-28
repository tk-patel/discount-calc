import { describe, expect, it } from 'vitest';
import { calculate, swapChangesTotal, toCount, type CalcInput } from './calculate';

const base: CalcInput = {
  price: 8000n,
  quantity: 1,
  deal: null,
  discounts: [],
  tax: { mode: 'off', rate: 8250n },
};
const tenOff = { kind: 'amount', value: 1000n } as const;
const twenty = { kind: 'percent', value: 20_000n } as const;

describe('calculate', () => {
  it('says when the other order gives another total', () => {
    const input = { ...base, discounts: [tenOff, twenty] };
    expect(swapChangesTotal(input, 0, 1)).toBe(true);
    expect(calculate(input).lines.map((line) => line.swapWith)).toEqual([1, 0]);
    expect(calculate({ ...base, discounts: [twenty, twenty] }).lines.map((l) => l.swapWith)).toEqual(
      [null, null],
    );
    expect(swapChangesTotal(input, 0, 2)).toBe(false);
    expect(swapChangesTotal(input, -1, 0)).toBe(false);
  });

  it('labels lines after the first, or after a deal, as extra', () => {
    const discounts = [twenty, twenty];
    expect(calculate({ ...base, discounts }).lines.map((l) => l.extra)).toEqual([false, true]);
    const deal = { kind: 'buyGet', buy: 1, get: 1, percent: 50_000n } as const;
    expect(calculate({ ...base, deal, discounts: [twenty] }).lines[0]?.extra).toBe(true);
  });

  it('keeps out-of-range input harmless', () => {
    expect(
      calculate({
        price: -5n,
        quantity: 0,
        deal: null,
        discounts: [{ kind: 'percent', value: 200_000n }],
        tax: { mode: 'added', rate: -1n },
      }),
    ).toMatchObject({ subtotal: 0n, pay: 0n, perItem: 0n });
    expect(calculate({ ...base, discounts: [{ kind: 'percent', value: 200_000n }] }).pay).toBe(0n);
    expect(calculate({ ...base, discounts: [{ kind: 'amount', value: -100n }] }).pay).toBe(8000n);
    expect([toCount(Number.NaN), toCount(2.9), toCount(5000)]).toEqual([1, 2, 999]);
  });
});
