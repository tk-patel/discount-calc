// Working backwards. The forward calculation never goes down when the price goes up (each line
// takes away at most as much as was added), so both searches are binary searches on it.

import { toCount, totals, type CalcInput, type Tax } from './calculate';
import { clamp, divRound, maxAmount } from './money';

export type ReverseInput = Omit<CalcInput, 'price'>;

export type OriginalPrice =
  /** `pay` is what `price` really comes to; it differs from the typed total when not `exact`. */
  | { kind: 'found'; price: bigint; pay: bigint; exact: boolean }
  /** "any-price": the total doesn't tell the price. "unreachable": no price within the limit. */
  | { kind: 'impossible'; reason: 'any-price' | 'unreachable' };

export type PercentOff =
  | {
      kind: 'found';
      /** Rounded to one decimal, for display. `amountOff` is the exact figure. */
      percent: bigint;
      amountOff: bigint;
      /** The price after the discount, before added tax. */
      discounted: bigint;
      pay: bigint;
      exact: boolean;
    }
  /** The typed total is more than the full price comes to. */
  | { kind: 'tooHigh'; fullPrice: bigint };

type Forward = (value: bigint) => bigint;

/** The smallest value in 0..max whose total is at least `target`. total(max) must reach it. */
function firstAtLeast(target: bigint, total: Forward, max: bigint): bigint {
  let low = 0n;
  let high = max;
  while (low < high) {
    const middle = (low + high) / 2n;
    if (total(middle) < target) low = middle + 1n;
    else high = middle;
  }
  return low;
}

/** The smallest value whose total is nearest to `pay`; between two totals, the lower one. */
function nearest(pay: bigint, total: Forward, max: bigint): bigint {
  const above = firstAtLeast(pay, total, max);
  if (total(above) === pay) return above;
  // total(0) is 0, so a total that overshoots has one below it.
  const below = total(above - 1n);
  return pay - below <= total(above) - pay ? firstAtLeast(below, total, max) : above;
}

/** The number in low..high with the most trailing zeros, then the lowest. */
function roundest(low: bigint, high: bigint): bigint {
  if (low === 0n) return 0n;
  let step = 10n ** BigInt(String(high).length - 1);
  for (;;) {
    const candidate = ((low + step - 1n) / step) * step;
    if (candidate <= high) return candidate;
    step /= 10n;
  }
}

/**
 * The price of one item that comes to `pay`. When several do, the roundest wins: $10 at 90% off
 * says $100.00, not $99.96. `decimals` is the currency's, and sets the price limit.
 */
export function findOriginalPrice(
  pay: bigint,
  input: ReverseInput,
  decimals: number,
): OriginalPrice {
  const target = clamp(pay);
  const max = maxAmount(decimals);
  const total: Forward = (price) => totals({ ...input, price }).pay;
  const ceiling = total(max);
  if (ceiling === 0n) return { kind: 'impossible', reason: 'any-price' };

  // "2 for $30" bought in pairs costs the same however high the ticket price is.
  const { deal } = input;
  if (deal?.kind === 'setPrice' && toCount(input.quantity) % toCount(deal.count) === 0) {
    const plateau = total(max > deal.amount ? max : deal.amount);
    if (target === plateau) return { kind: 'impossible', reason: 'any-price' };
  }
  if (target > ceiling) return { kind: 'impossible', reason: 'unreachable' };

  let price = nearest(target, total, max);
  const exact = total(price) === target;
  if (exact) {
    const last = target < ceiling ? firstAtLeast(target + 1n, total, max) - 1n : max;
    price = roundest(price, last);
  }
  return { kind: 'found', price, pay: total(price), exact };
}

/**
 * The discount that turns `price` into a total of `pay`. With more than one item, pass the
 * subtotal as `price`.
 */
export function findPercentOff(price: bigint, pay: bigint, tax: Tax): PercentOff {
  const full = clamp(price);
  const total: Forward = (value) =>
    totals({ price: value, quantity: 1, deal: null, discounts: [], tax }).pay;
  const target = clamp(pay);
  if (target > total(full)) return { kind: 'tooHigh', fullPrice: total(full) };

  const discounted = nearest(target, total, full);
  const amountOff = full - discounted;
  return {
    kind: 'found',
    percent: full === 0n ? 0n : divRound(amountOff * 1000n, full) * 100n,
    amountOff,
    discounted,
    pay: total(discounted),
    exact: total(discounted) === target,
  };
}

/** "Find % off" is offered only with no deal and at most one discount line. */
export function canFindPercentOff(input: ReverseInput): boolean {
  return input.deal === null && input.discounts.length <= 1;
}
