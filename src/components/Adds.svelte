<!-- "+ Discount", "+ Deal", "+ Tax"; or the way out of the deal editor. -->
<script lang="ts">
  import { MAX_DISCOUNTS } from '../engine';
  import { t } from '../i18n';
  import type { Calculator } from '../state/calculator.svelte';

  interface Props {
    calc: Calculator;
    run: (action: () => void, follow?: boolean) => void;
  }
  const { calc, run }: Props = $props();

  /** Taps leave focus where it was; a keyboard's press moves it to the new line. */
  const hold = (event: Event) => event.preventDefault();
  const go = (event: MouseEvent, action: () => void) => run(action, event.detail ? undefined : true);
</script>

<div class="adds">
  {#if calc.editingDeal}
    <button type="button" onmousedown={hold} onclick={(e) => go(e, () => calc.done())}>{t('add.done')}</button>
    <button type="button" onmousedown={hold} onclick={(e) => go(e, () => calc.removeDeal())}
      >{t(calc.hasDeal ? 'add.removeDeal' : 'add.justOne')}</button
    >
  {:else}
    {#if calc.discounts.length < MAX_DISCOUNTS}
      <button type="button" onmousedown={hold} onclick={(e) => go(e, () => calc.addDiscount())}>{t('add.discount')}</button>
    {/if}
    {#if !calc.hasDeal}
      <button type="button" onclick={() => (calc.sheet = 'deals')}>{t('add.deal')}</button>
    {/if}
    {#if calc.taxMode === 'off'}
      <button type="button" onmousedown={hold} onclick={(e) => go(e, () => calc.addTax())}>{t('add.tax')}</button>
    {/if}
  {/if}
</div>
