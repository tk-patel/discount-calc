<script lang="ts">
  import { formatPercent, typedValue } from '../engine';
  import { t } from '../i18n';
  import type { Calculator } from '../state/calculator.svelte';

  const { calc, run }: { calc: Calculator; run: (action: () => void) => void } = $props();

  const CHIPS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90];
  const on = $derived(
    calc.chipTarget?.unit === 'percent' ? typedValue(calc.chipTarget.raw, 3) : -1n,
  );

  // The server draws the strip from 10. The 5 joins it once the strip can be scrolled past it,
  // so nothing is seen to move.
  let strip: HTMLElement;
  let mounted = $state.raw(false);
  $effect(() => {
    if (!mounted) {
      mounted = true;
      return;
    }
    const chip = strip.querySelector('button')!;
    strip.scrollLeft = getComputedStyle(strip).direction === 'rtl' ? -chip.offsetWidth : chip.offsetWidth;
  });
</script>

<div class="chips" role="group" aria-label={t('chips.name')} bind:this={strip}>
  {#each mounted ? CHIPS : CHIPS.slice(1) as percent (percent)}
    {const chosen = $derived(on === BigInt(percent) * 1000n)}
    <button
      type="button"
      class={{ on: chosen }}
      aria-pressed={chosen}
      onpointerdown={(e) => e.preventDefault()}
      onmousedown={(e) => e.preventDefault()}
      onclick={() => run(() => calc.chip(percent))}
      >{t('chips.chip', { value: formatPercent(BigInt(percent) * 1000n, calc.locale) })}</button
    >
  {/each}
</div>
