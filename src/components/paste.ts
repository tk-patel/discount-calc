// Pasted text goes into the line being edited. It reads numbers as many ways as they are written,
// so it arrives with the sheets (Sheets.svelte) rather than with the page.
import { amountLimits, typedFromValue } from '../engine';
import { parseAmount, parsePercent } from '../engine/parse';
import { Calculator, COUNT_LIMITS } from '../state/calculator.svelte';
import { zheParse } from '../zhe/parse';

export function pasteInto(calc: Calculator, text: string): void {
  calc.dismiss();
  const id = calc.active;
  if (calc.discounts.some((d) => `d${d.id}` === id && d.unit === 'zhe')) {
    const raw = zheParse(text);
    if (!raw) calc.badPaste = true;
    else {
      calc.change(id, calc.line({ kind: 'percent', value: calc.zhe!.off(raw) }));
      calc.entry = 'typing';
    }
    return;
  }
  const { decimals, max } = calc.limits(id);
  const context = { locale: calc.locale, currency: calc.currency };
  let value: bigint | null;
  if (max === COUNT_LIMITS.max) {
    value = /^\s*\d{1,3}\s*$/.test(text) ? BigInt(text.trim()) : null;
  } else if (decimals === calc.decimals && max === amountLimits(calc.currency).max) {
    value = parseAmount(text, context);
  } else value = parsePercent(text, context);

  if (value === null) {
    calc.badPaste = true;
    return;
  }
  calc.write(id, typedFromValue(value, decimals));
  calc.entry = 'typing';
}
