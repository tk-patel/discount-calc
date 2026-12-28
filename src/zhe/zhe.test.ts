// 折 as in notes/non-latin.md: what is typed is the share you pay, in tenths; the engine keeps
// percent off. 折 = (100 − off) / 10.
import { describe, expect, it } from 'vitest';
import { calculate, type Discount } from '../engine';
import { zheParse } from './parse';
import { zheFigure, zheOff, zhePress, zheRaw, zheShow } from './zhe';

const off = (percent: number) => BigInt(Math.round(percent * 1000));
const type = (keys: string[]) => keys.reduce(zhePress, '');
const pay = (price: bigint, ...discounts: Discount[]) =>
  calculate({ price, quantity: 1, deal: null, discounts, tax: { mode: 'off', rate: 0n } });

describe('typed 折 to percent off', () => {
  it.each([
    ['8', 20],
    ['85', 15],
    ['8.5', 15],
    ['88', 12],
    ['875', 12.5],
    ['0.5', 95],
    ['05', 95],
    ['10', 0],
  ])('%s', (raw, percent) => expect(zheOff(raw)).toBe(off(percent)));

  it('takes nothing off for an unfinished number, and never makes it free', () => {
    for (const raw of ['', '0', '00', '000', '0.', '0.0', '0.00']) expect(zheOff(raw), raw).toBe(0n);
  });

  it('shows the normalised result', () => {
    expect(['8', '85', '8.5', '88', '875', '0.5', '05', '8.', '0', '10'].map(zheShow)).toEqual([
      '8', '8.5', '8.5', '8.8', '8.75', '0.5', '0.5', '8.', '0', null,
    ]);
  });
});

describe('keys', () => {
  it('reads a second digit as the first decimal place', () => {
    expect(type(['8', '5'])).toBe('85');
    expect(type(['8', '7', '5'])).toBe('875');
    expect(type(['8', '.', '5'])).toBe('8.5');
    expect(type(['.', '5'])).toBe('0.5');
  });
  it('stops at two decimals and after 10', () => {
    expect(type(['8', '7', '5', '5'])).toBe('875');
    expect(type(['8', '.', '7', '5', '1'])).toBe('8.75');
    expect(type(['1', '0', '5'])).toBe('10');
    expect(type(['1', '0', '.'])).toBe('10');
    expect(type(['8', '5', '.'])).toBe('85');
    expect(type(['8', '00'])).toBe('800');
    expect(zheOff(type(['00']))).toBe(0n);
  });
});

describe('percent off to typed 折', () => {
  it('converts what 折 can say exactly, and only that', () => {
    expect([20, 15, 12, 12.5, 95, 99.5, 0].map((p) => zheRaw(off(p)))).toEqual([
      '8', '85', '88', '875', '05', '005', '10',
    ]);
    expect(zheRaw(off(33.333))).toBeNull();
    // 100% off is 免费, never 0折.
    expect(zheRaw(off(100))).toBeNull();
  });
  it('round-trips every figure with two decimals', () => {
    for (let h = 1; h <= 1000; h++) {
      const percent = BigInt(1000 - h) * 100n;
      expect(zheOff(zheRaw(percent)!)).toBe(percent);
    }
  });
});

describe('pasted text', () => {
  it.each(['85折', '8.5折', '8折5', ' 85 折 ', '８.５折', '8.5'])('%s is 8.5折', (text) =>
    expect(zheOff(zheParse(text)!)).toBe(off(15)),
  );
  it('refuses what is not one figure', () => {
    for (const text of ['', '折', '20%', '8折5折', '1234', '-8折', '105']) {
      expect(zheParse(text), text).toBeNull();
    }
  });
});

describe('the receipt', () => {
  const line = (raw: string): Discount => ({ kind: 'percent', value: zheOff(raw) });

  it('7折 then 9折 is 37% off, shown as 6.3折', () => {
    const result = pay(10_000n, line('7'), line('9'));
    expect(result.pay).toBe(6_300n);
    expect(result.truePercent.rounded).toBe(off(37));
    expect(zheFigure(result.subtotal, result.saved)).toEqual({ figure: '6.3', about: false });
  });
  it('第二件半价 on two is 7.5折, and 买一送一 is 5折', () => {
    for (const [percent, figure] of [[50_000n, '7.5'], [100_000n, '5']] as const) {
      const result = calculate({
        price: 10_000n,
        quantity: 2,
        deal: { kind: 'buyGet', buy: 1, get: 1, percent },
        discounts: [],
        tax: { mode: 'off', rate: 0n },
      });
      expect(zheFigure(result.subtotal, result.saved)).toEqual({ figure, about: false });
    }
  });
  it('says about when rounded, free when everything is off, and nothing when nothing is', () => {
    expect(zheFigure(30_000n, 10_000n)).toEqual({ figure: '6.67', about: true });
    expect(zheFigure(500n, 500n)).toEqual({ figure: null, about: false });
    expect(zheFigure(500n, 0n)).toBeNull();
    // Never 0折 or 10折 when the saving is not all or nothing.
    expect(zheFigure(1_000_000n, 999_999n)).toEqual({ figure: '0.01', about: true });
    expect(zheFigure(1_000_000n, 1n)).toEqual({ figure: '9.99', about: true });
  });
});
