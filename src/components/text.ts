// Sentences about the receipt that more than one place needs.
import { formatPercent, type Deal } from '../engine';
import { t } from '../i18n';
import type { Result } from '../engine';
import type { Calculator } from '../state/calculator.svelte';
import { money } from './format';

/** The whole saving, as a percentage off, or as the 折 it comes to. */
export function savedShare(calc: Calculator, { subtotal, saved, truePercent }: Result): string {
  if (calc.folded) return calc.zhe!.saving(subtotal, saved);
  const percent = formatPercent(truePercent.rounded, calc.locale);
  return calc.zhe ? calc.zhe.minus(percent) : percent;
}

export function dealName(
  deal: Deal,
  currency: string,
  locale: string,
  /** 折 names a deal by what is paid: "8折" where others say "20%". */
  folded?: (off: bigint) => string,
): string {
  if (deal.kind === 'setPrice') {
    return t('deals.for', { count: deal.count, amount: money(deal.amount, currency, locale) });
  }
  const { buy, get, percent } = deal;
  if (percent === 100_000n) {
    if (buy === 1 && get === 1) return t('deals.bogo');
    if (buy === 2 && get === 1) return t('deals.three');
    return t('deals.free', { buy, get });
  }
  if (buy === 1 && get === 1 && percent === 50_000n) return t('deals.half');
  return t('deals.part', { buy, get, percent: folded ? folded(percent) : formatPercent(percent, locale) });
}
