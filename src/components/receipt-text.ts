// The receipt as plain text, for sharing and copying.
import { formatRate, type CalcInput, type Result } from '../engine';
import { formatPercent } from '../engine';
import { t } from '../i18n';
import { money } from './format';

export function receiptText(input: CalcInput, result: Result, currency: string, locale: string): string {
  const cash = (value: bigint, signed = false) => money(value, currency, locale, signed);
  const many = input.quantity > 1 || input.deal !== null;
  const rows: [string, string][] = [
    many
      ? [t('share.priceTimes', { count: input.quantity }), cash(result.subtotal)]
      : [t('share.price'), cash(input.price)],
  ];
  if (input.deal) rows.push([t('share.deal'), cash(-result.dealSaving, true)]);
  input.discounts.forEach((discount, i) => {
    if (!discount.value) return;
    const value = discount.kind === 'percent' ? formatRate(discount.value, locale) : cash(discount.value);
    const extra = i > 0 || input.deal !== null;
    rows.push([t(extra ? 'share.extra' : 'share.off', { value }), cash(-result.lines[i]!.saving, true)]);
  });
  if (input.tax.mode !== 'off' && input.tax.rate) {
    const value = formatRate(input.tax.rate, locale);
    rows.push(
      input.tax.mode === 'added'
        ? [t('share.tax', { value }), cash(result.tax, true)]
        : [t('share.taxIncluded', { value }), cash(result.tax)],
    );
  }
  rows.push([t('share.pay'), cash(result.pay)]);

  const left = Math.max(...rows.map(([label]) => label.length));
  const right = Math.max(...rows.map(([, amount]) => amount.length));
  const lines = rows.map(([label, amount]) => `${label.padEnd(left + 3)}${amount.padStart(right)}`);
  if (result.saved > 0n) {
    const percent = formatPercent(result.truePercent.rounded, locale);
    lines.push(t('hint.save', { amount: cash(result.saved), percent }));
  }
  return lines.join('\n');
}
