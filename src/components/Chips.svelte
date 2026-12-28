<script lang="ts">
  import { untrack } from 'svelte';
  import { formatPercent } from '../engine';
  import { t } from '../i18n';
  import { keepFocus } from './press';
  import type { Calculator } from '../state/calculator.svelte';

  const { calc, run }: { calc: Calculator; run: (action: () => void) => void } = $props();

  const CHIPS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90];
  const on = $derived(calc.chipOn);
  /** 折, unless the line in question was switched to %. */
  const folded = $derived(calc.zhe && calc.chipTarget?.unit !== 'percent' ? calc.zhe : null);
  const choices = $derived(folded ? folded.chips : CHIPS);

  // One Tab stop, on the pressed chip or the first, moved along with the arrow keys.
  let moved = $state.raw<number | null>(null);
  const stop = $derived(
    moved ?? choices.find((percent) => on === BigInt(percent) * 1000n) ?? 10,
  );
  function arrows(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const chips = [...strip.querySelectorAll('button')];
    const rtl = getComputedStyle(strip).direction === 'rtl';
    const at = chips.indexOf(event.target as HTMLButtonElement);
    const to = (at + (rtl ? -step : step) + chips.length) % chips.length;
    moved = choices[to]!;
    chips[to]!.focus();
  }

  // The server draws the strip from 10. The 5 joins it once the strip can be scrolled past it,
  // so nothing is seen to move.
  let strip: HTMLElement;
  let mounted = $state.raw(false);
  $effect(() => {
    if (!mounted) {
      mounted = true;
      return;
    }
    // The 折 strip starts at its first.
    if (calc.zhe) return;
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

<div
  class="chips"
  role="toolbar"
  aria-label={t('chips.name')}
  tabindex="-1"
  bind:this={strip}
  onkeydown={arrows}
  onfocusout={(e) => !strip.contains(e.relatedTarget as Node) && (moved = null)}
  {@attach keepFocus}
>
  {#each mounted || folded ? choices : CHIPS.slice(1) as percent (percent)}
    {const chosen = $derived(on === BigInt(percent) * 1000n)}
    <button
      type="button"
      class={{ on: chosen }}
      aria-pressed={chosen}
      tabindex={percent === stop ? 0 : -1}
      onclick={() => run(() => calc.chip(percent))}
      >{folded
        ? folded.label(BigInt(percent) * 1000n)
        : t('chips.chip', { value: formatPercent(BigInt(percent) * 1000n, calc.locale) })}</button
    >
  {/each}
</div>
