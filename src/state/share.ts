// A calculation as the part of a link after "#", so prices never reach a server.
// Link contents are untrusted: only known keys, strict numbers, everything clamped.

import {
  currencyDecimals,
  HUNDRED_PERCENT,
  MAX_DISCOUNTS,
  MAX_QUANTITY,
  maxAmount,
  typedFromValue,
  typedValue,
  type CalcInput,
  type Deal,
  type Discount,
  type Tax,
} from '../engine';
import type { Snapshot } from './types';

export interface SharedCalculation {
  currency: string;
  input: CalcInput;
}

/** The longest link this writes is under 200 characters. Anything far longer isn't ours. */
const MAX_LENGTH = 512;
const NUMBER = /^\d{1,20}(\.\d{1,20})?$/;
const CURRENCY = /^[A-Z]{3}$/;

/** A plain decimal as minor units or thousandths, at most `max`; null if it isn't one. */
function units(text: string, decimals: number, max: bigint): bigint | null {
  if (!NUMBER.test(text)) return null;
  const [, fraction = ''] = text.split('.');
  // More precision than the currency has is not rounded away: the number is not understood.
  if (/[1-9]/.test(fraction.slice(decimals))) return null;
  const value = typedValue(text, decimals);
  return value > max ? max : value;
}

/** A whole number from 1 to MAX_QUANTITY; null if it isn't a whole number. */
function count(text: string): number | null {
  return /^\d{1,20}$/.test(text) ? Math.min(MAX_QUANTITY, Math.max(1, Number(text))) : null;
}

export function encodeShare({ currency, input }: Snapshot): string {
  const decimals = CURRENCY.test(currency) ? currencyDecimals(currency) : 2;
  const within = (value: bigint, max: bigint) => (value < 0n ? 0n : value > max ? max : value);
  const money = (value: bigint) => typedFromValue(within(value, maxAmount(decimals)), decimals);
  const percent = (value: bigint) => typedFromValue(within(value, HUNDRED_PERCENT), 3);
  const whole = (value: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(value) || 1));
  const { price, quantity, deal, discounts, tax } = input;

  const parts = ['v=1', `c=${currency}`, `p=${money(price)}`];
  const lines = discounts
    .slice(0, MAX_DISCOUNTS)
    .map((d) => (d.kind === 'percent' ? `${percent(d.value)}p` : `${money(d.value)}a`));
  if (lines.length) parts.push(`d=${lines.join()}`);
  if (tax.mode !== 'off') parts.push(`t=${percent(tax.rate)}${tax.mode === 'added' ? 'a' : 'i'}`);
  if (whole(quantity) > 1) parts.push(`q=${whole(quantity)}`);
  if (deal?.kind === 'buyGet') {
    parts.push(`g=${whole(deal.buy)}x${whole(deal.get)}x${percent(deal.percent)}`);
  } else if (deal) {
    parts.push(`s=${whole(deal.count)}x${money(deal.amount)}`);
  }
  return `#${parts.join('&')}`;
}

export function decodeShare(hash: string): SharedCalculation | null {
  if (typeof hash !== 'string' || hash.length > MAX_LENGTH) return null;
  // A Map, so no key in a link can reach an object's prototype. The first of a repeated key wins.
  const fields = new Map<string, string>();
  for (const pair of hash.replace(/^#/, '').split('&')) {
    const at = pair.indexOf('=');
    const key = pair.slice(0, at);
    if (at < 1 || fields.has(key)) continue;
    let value = pair.slice(at + 1);
    try {
      value = decodeURIComponent(value); // some apps escape the commas
    } catch {
      // Left as it is; the grammar below rejects what it can't read.
    }
    fields.set(key, value);
  }

  const currency = fields.get('c') ?? '';
  if (fields.get('v') !== '1' || !CURRENCY.test(currency)) return null;
  const decimals = currencyDecimals(currency);
  const money = (text: string) => units(text, decimals, maxAmount(decimals));
  const percent = (text: string) => units(text, 3, HUNDRED_PERCENT);

  const price = money(fields.get('p') ?? '');

  const discounts: Discount[] = [];
  for (const item of (fields.get('d') ?? '').split(',')) {
    if (discounts.length === MAX_DISCOUNTS) break;
    const kind = item.endsWith('p') ? 'percent' : item.endsWith('a') ? 'amount' : null;
    if (!kind) continue;
    const value = (kind === 'percent' ? percent : money)(item.slice(0, -1));
    if (value !== null) discounts.push({ kind, value });
  }

  const t = fields.get('t') ?? '';
  const mode = t.endsWith('a') ? 'added' : t.endsWith('i') ? 'included' : null;
  const rate = mode ? percent(t.slice(0, -1)) : null;
  const tax: Tax = mode && rate !== null ? { mode, rate } : { mode: 'off', rate: 0n };

  let deal: Deal | null = null;
  const g = (fields.get('g') ?? '').split('x');
  if (g.length === 3) {
    const [buy, get, off] = [count(g[0]!), count(g[1]!), percent(g[2]!)];
    if (buy !== null && get !== null && off !== null) {
      deal = { kind: 'buyGet', buy, get, percent: off };
    }
  }
  const s = (fields.get('s') ?? '').split('x');
  if (!deal && s.length === 2) {
    const [size, amount] = [count(s[0]!), money(s[1]!)];
    if (size !== null && amount !== null) deal = { kind: 'setPrice', count: size, amount };
  }

  if (price === null && !discounts.length && tax.mode === 'off' && !deal) return null;
  const quantity = count(fields.get('q') ?? '') ?? 1;
  return { currency, input: { price: price ?? 0n, quantity, deal, discounts, tax } };
}
