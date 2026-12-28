<script lang="ts">
  import { untrack } from 'svelte';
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

  // The pressed chip is brought into the strip when a line is selected or a chip becomes pressed,
  // but not while its number is being typed.
  let line: string | undefined;
  $effect(() => {
    const percent = on;
    const active = calc.active;
    if (!mounted) return;
    const selected = active !== line;
    line = active;
    if (percent < 0n || (!selected && untrack(() => calc.entry) === 'typing')) return;
    const chip = strip.querySelector('.on');
    if (!chip) return;
    const box = chip.getBoundingClientRect();
    const view = strip.getBoundingClientRect();
    const by = Math.min(0, box.left - view.left) || Math.max(0, box.right - view.right);
    // Only the strip moves: scrollIntoView could move the page too.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (by) strip.scrollBy({ left: by, behavior: still ? 'instant' : 'smooth' });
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
