<!-- A longer piece of paper over the keys. Keeps focus inside, closes with Escape. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n';

  interface Props {
    title: string;
    onclose: () => void;
    children: Snippet;
    /** Stays above the scrolling part. */
    top?: Snippet;
  }
  const { title, onclose, children, top }: Props = $props();

  let sheet: HTMLElement;

  $effect(() => {
    const from = document.activeElement as HTMLElement | null;
    // Never back into a value: focusing one would change the line being edited.
    const opener = from?.dataset.field ? null : from;
    sheet.focus({ preventScroll: true });
    return () => {
      // After the screen underneath is shown again.
      queueMicrotask(() => opener?.isConnected && opener.focus({ preventScroll: true }));
    };
  });

  /** Goes back down the way it came up. */
  function leave() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onclose();
    void sheet.animate([{}, { transform: 'translateY(30%)', opacity: 0 }], 140).finished.then(onclose);
  }

  function keys(event: KeyboardEvent) {
    // In an article the sheet only has the keys while focus is in that calculator.
    const app = sheet.closest('.app[role="group"]');
    if (app && !app.contains(event.target as Node)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      leave();
    } else if (event.key === 'Tab') {
      // Moved by hand: Safari leaves links out of the Tab order, and the trap would leak.
      event.preventDefault();
      const all = [...sheet.querySelectorAll<HTMLElement>('button, a[href], input, textarea')];
      const at = all.indexOf(document.activeElement as HTMLElement);
      const step = event.shiftKey ? -1 : 1;
      const next = at < 0 ? (event.shiftKey ? all.length - 1 : 0) : (at + step + all.length) % all.length;
      all[next]?.focus();
    }
  }
</script>

<svelte:window onkeydown={keys} />

<div class="sheet" role="dialog" aria-modal="true" aria-label={title} tabindex="-1" bind:this={sheet}>
  <header>
    <h2>{title}</h2>
    <button type="button" aria-label={t('sheet.close')} onclick={leave}>
      <svg width="22" height="22" aria-hidden="true"><path d="M5 5l12 12M17 5L5 17" /></svg>
    </button>
  </header>
  {@render top?.()}
  <div class="scroll">{@render children()}</div>
</div>
