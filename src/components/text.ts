// Sentences about the receipt that more than one place needs.
import { formatPercent, type Deal } from '../engine';
import { t } from '../i18n';
import { money } from './format';

export function dealName(deal: Deal, currency: string, locale: string): string {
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
  return t('deals.part', { buy, get, percent: formatPercent(percent, locale) });
}
