// PLAN.md section 5: subtotal, deal, discount lines top to bottom, tax. Every line is rounded half
// up before the next one, so the receipt on screen always adds up.

import { clamp, divRound, HUNDRED_PERCENT, MAX_QUANTITY } from './money';

export type Discount =
  | { kind: 'percent'; value: bigint /* thousandths of a percent */ }
  | { kind: 'amount'; value: bigint /* minor units */ };

export type Deal =
  /** Buy `buy`, get `get` more at `percent` off. "3 for 2" is buy 2, get 1, 100%. */
  | { kind: 'buyGet'; buy: number; get: number; percent: bigint }
  /** `count` items for `amount`. */
  | { kind: 'setPrice'; count: number; amount: bigint };

export interface Tax {
  mode: 'added' | 'included' | 'off';
  /** Thousandths of a percent. Ignored when the mode is "off". */
  rate: bigint;
}

export interface CalcInput {
  /** Price of one item in minor units. */
  price: bigint;
  quantity: number;
  deal: Deal | null;
  discounts: readonly Discount[];
  tax: Tax;
}

export interface Line {
  saving: bigint;
  remaining: bigint;
  /** Label it "Extra …": it is not the first reduction. */
  extra: boolean;
  /** The line to swap with, when "Other way round" would change the total. Otherwise null. */
  swapWith: number | null;
}

export interface Result {
  subtotal: bigint;
  dealSaving: bigint;
  dealHasNoSaving: boolean;
  lines: Line[];
  /** The total without tax. */
  net: bigint;
  tax: bigint;
  pay: bigint;
  /** Subtotal minus the total after discounts, both before added tax. */
  saved: bigint;
  /** The exact ratio saved / subtotal, and that percentage rounded to one decimal. */
  truePercent: { numerator: bigint; denominator: bigint; rounded: bigint };
  /** `pay` divided by the quantity, to the nearest minor unit. */
  perItem: bigint;
}

/** A whole number of at least 1, at most MAX_QUANTITY. */
export function toCount(value: number): number {
  return Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(value) || 1));
}

function dealSavingOf(price: bigint, quantity: number, deal: Deal): bigint {
  if (deal.kind === 'buyGet') {
    const get = toCount(deal.get);
    const groups = BigInt(Math.floor(quantity / (toCount(deal.buy) + get)));
    const each = divRound(price * clamp(deal.percent, HUNDRED_PERCENT), HUNDRED_PERCENT);
    return groups * BigInt(get) * each;
  }
  const count = toCount(deal.count);
  const groups = BigInt(Math.floor(quantity / count));
  return groups * clamp(BigInt(count) * price - clamp(deal.amount));
}

function savingOf(remaining: bigint, discount: Discount): bigint {
  return discount.kind === 'percent'
    ? divRound(remaining * clamp(discount.value, HUNDRED_PERCENT), HUNDRED_PERCENT)
    : clamp(discount.value, remaining);
}

/** The money part of a calculation, without the per-line helpers. */
export function totals({ price, quantity, deal, discounts, tax }: CalcInput) {
  const unit = clamp(price);
  const count = toCount(quantity);
  const subtotal = unit * BigInt(count);
  const dealSaving = deal ? dealSavingOf(unit, count, deal) : 0n;
  let discounted = subtotal - dealSaving;
  const lines = discounts.map((discount) => {
    const saving = savingOf(discounted, discount);
    discounted -= saving;
    return { saving, remaining: discounted };
  });
  const rate = tax.mode === 'off' ? 0n : clamp(tax.rate, HUNDRED_PERCENT);
  const base = tax.mode === 'included' ? HUNDRED_PERCENT + rate : HUNDRED_PERCENT;
  const taxAmount = divRound(discounted * rate, base);
  const net = tax.mode === 'included' ? discounted - taxAmount : discounted;
  const pay = tax.mode === 'added' ? discounted + taxAmount : discounted;
  return { count, subtotal, dealSaving, lines, discounted, net, tax: taxAmount, pay };
}

/** Whether exchanging discount lines i and j changes what there is to pay. */
export function swapChangesTotal(input: CalcInput, i: number, j: number): boolean {
  const first = input.discounts[i];
  const second = input.discounts[j];
  if (!first || !second) return false;
  const swapped = [...input.discounts];
  swapped[i] = second;
  swapped[j] = first;
  return totals(input).pay !== totals({ ...input, discounts: swapped }).pay;
}

export function calculate(input: CalcInput): Result {
  const { count, subtotal, dealSaving, lines, discounted, net, tax, pay } = totals(input);
  const saved = subtotal - discounted;
  return {
    subtotal,
    dealSaving,
    dealHasNoSaving: input.deal !== null && dealSaving === 0n,
    lines: lines.map((line, i) => {
      const partner = i === 0 ? 1 : i - 1;
      return {
        ...line,
        extra: i > 0 || input.deal !== null,
        swapWith: swapChangesTotal(input, i, partner) ? partner : null,
      };
    }),
    net,
    tax,
    pay,
    saved,
    truePercent: {
      numerator: saved,
      denominator: subtotal,
      rounded: subtotal === 0n ? 0n : divRound(saved * 1000n, subtotal) * 100n,
    },
    perItem: divRound(pay, BigInt(count)),
  };
}
