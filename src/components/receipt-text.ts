// The receipt as plain text, for sharing and copying.
import { formatRate } from '../engine';
import type { Calculator } from '../state/calculator.svelte';
import { savedShare } from './text';
import { t } from '../i18n';
import { money } from './format';

/** The slip's rows, and the savings line under them. */
export function receiptRows(calc: Calculator): { rows: [string, string][]; saving: string } {
  const { input, result, currency, locale } = calc;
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
    const extra = i > 0 || input.deal !== null;
    const zhe = calc.folded && discount.kind === 'percent' ? calc.zhe!.raw(discount.value) : null;
    const label =
      zhe && zhe !== '10'
        ? t(extra ? 'line.zheExtra' : 'line.zhe', { value: calc.zhe!.show(zhe) })
        : t(extra ? 'share.extra' : 'share.off', {
            value: discount.kind === 'percent' ? formatRate(discount.value, locale) : cash(discount.value),
          });
    rows.push([label, cash(-result.lines[i]!.saving, true)]);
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

  const saving =
    result.saved > 0n
      ? t('hint.save', { amount: cash(result.saved), percent: savedShare(calc, result) })
      : '';
  return { rows, saving };
}

/** Columns in a monospaced font: Chinese and Japanese take two, marks and controls none. */
const width = (text: string) =>
  text.replace(/[\p{Mn}\p{Cf}]/gu, '').replace(/[\u2e80-\u9fff\uff00-\uff60]/g, '  ').length;
const pad = (text: string, to: number) => ' '.repeat(Math.max(0, to - width(text)));

export function receiptText(calc: Calculator): string {
  const { rows, saving } = receiptRows(calc);
  const left = Math.max(...rows.map(([label]) => width(label)));
  const right = Math.max(...rows.map(([, amount]) => width(amount)));
  const lines = rows.map(
    ([label, amount]) => `${label}${pad(label, left + 3)}${pad(amount, right)}${amount}`,
  );
  if (saving) lines.push(saving);
  return lines.join('\n');
}
