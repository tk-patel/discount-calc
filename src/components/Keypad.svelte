<script lang="ts">
  import { decimalSeparator, type Key } from '../engine';
  import { t } from '../i18n';
  import type { Calculator } from '../state/calculator.svelte';
  import { symbol } from './format';
  import { press } from './press';

  interface Props {
    calc: Calculator;
    /** Runs an action, then keeps focus with the value being edited. */
    run: (action: () => void) => void;
  }
  const { calc, run }: Props = $props();

  const line = $derived(calc.discounts.find((d) => `d${d.id}` === calc.active));
  /** The side of "% / $" in use. */
  const unit = $derived(line?.unit ?? (calc.active === 'percent' ? 'percent' : null));
  const dot = $derived(calc.limits(calc.active).decimals > 0);
  const DELETE = {
    digit: 'keys.delete',
    clear: 'keys.clear',
    discount: 'keys.removeDiscount',
    deal: 'keys.removeDeal',
    tax: 'keys.removeTax',
  } as const;
  const tap = (act: () => void) => press(() => run(act), !calc.embedded);
  const type = (key: Key) => tap(() => calc.key(key));
</script>

{#snippet digit(key: Key)}
  <button type="button" {@attach type(key)}>{key}</button>
{/snippet}

<div class="keys" role="group" aria-label={t('keys.name')}>
  {@render digit('1')}{@render digit('2')}{@render digit('3')}
  <button type="button" class="fn" aria-label={t(DELETE[calc.deletes])} {@attach tap(() => calc.delete())}>
    <svg width="26" height="22" aria-hidden="true"><path d="M9 4h14v14H9l-7-7zM13 8.5l5 5M18 8.5l-5 5" /></svg>
  </button>
  {@render digit('4')}{@render digit('5')}{@render digit('6')}
  <button
    type="button"
    class="fn"
    aria-label={t('keys.unit')}
    aria-disabled={!line}
    {@attach tap(() => calc.toggleUnit())}
  >
    {#if calc.zhe}<span class={{ on: unit === 'zhe' }}>{t('zhe.unit')}</span> /{/if}
    <span class={{ on: unit === 'percent' }}>%</span> /
    <span class={{ on: unit === 'amount', unready: !calc.ready }}>{symbol(calc.currency, calc.locale)}</span>
  </button>
  {@render digit('7')}{@render digit('8')}{@render digit('9')}
  <button type="button" class="fn" {@attach tap(() => calc.next())}>{t('keys.next')}</button>
  <button
    type="button"
    class={{ none: !dot }}
    aria-label={t('keys.decimal')}
    disabled={!dot}
    {@attach type('.')}
    ><span class={{ unready: !calc.ready }}>{decimalSeparator(calc.locale)}</span></button
  >
  {@render digit('0')}{@render digit('00')}
  <button type="button" class="fn" {@attach tap(() => calc.newReceipt())}>{t('keys.new')}</button>
</div>
