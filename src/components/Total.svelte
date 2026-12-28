<!-- "You pay" and the line under it: savings, a hint, a plain explanation or Undo. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { t } from '../i18n';
  import type { Calculator } from '../state/calculator.svelte';
  import Field from './Field.svelte';
  import { money, typedMoney } from './format';
  import { savedShare } from './text';

  const { calc }: { calc: Calculator } = $props();

  const cash = (value: bigint) => money(value, calc.currency, calc.locale);
  const active = $derived(calc.active === 'pay');
  // In full, as the design draws it; as typed once there are decimals to see go in.
  const literal = $derived(
    active && calc.entry === 'typing' && (!calc.payTyped || calc.payTyped.includes('.')),
  );
  const text = $derived(
    literal ? typedMoney(calc.payTyped ?? '', calc.currency, calc.locale) : cash(calc.pay),
  );
  const zero = $derived(!active && calc.pay === 0n && calc.input.price === 0n);
  const look = $derived(active ? 'sel' : zero ? 'zero' : '');
  const each = $derived(
    calc.quantity > 1 ? t('total.each', { amount: cash(calc.result.perItem) }) : '',
  );
  const percent = $derived(savedShare(calc, calc.result));
  /** Roughly how many columns it takes: direction marks none, Japanese and Chinese ones two. */
  const seen = (value: string) =>
    value.replace(/\p{Cf}/gu, '').replace(/[\u3000-\u9fff\uff00-\uffe6]/g, '..').length;
  // Other scripts draw wider than Latin, so their two amounts part sooner.
  const room = t('lang') === 'en' ? 30 : 24;

  type Under = { save: string } | { note: string; strong?: boolean } | { cleared: true } | null;
  const under = $derived.by((): Under => {
    const { found, result, input } = calc;
    if (calc.cleared) return { cleared: true };
    if (calc.sheetFailed) return { note: t('hint.sheetFailed'), strong: true };
    if (calc.badPaste) return { note: t('hint.paste'), strong: true };
    if (found?.kind === 'tooHigh') return { note: t('hint.tooHigh'), strong: true };
    if (found?.kind === 'impossible') {
      const key =
        found.reason === 'free' ? 'hint.freeAll' : found.reason === 'any-price' ? 'hint.anyPrice' : 'hint.unreachable';
      return { note: t(key), strong: true };
    }
    if (found && !found.exact) return { note: t('hint.nearest', { amount: cash(found.pay) }) };
    if (active && !calc.canFindPrice && !calc.canFindPercent) {
      return { note: t('hint.freeAll'), strong: true };
    }
    if (calc.active === 'tax' && !calc.taxRate && calc.taxMode === 'added') return { note: t('hint.rate') };
    if (result.dealHasNoSaving && input.price > 0n) return { note: t('hint.noSaving'), strong: true };
    if (result.saved > 0n) {
      return { save: t('hint.save', { amount: cash(result.saved), percent }) };
    }
    if (calc.editingDeal) return null;
    if (input.price === 0n) return found ? null : { note: t('hint.empty') };
    return calc.discounts.length || calc.hasDeal ? null : { note: t('hint.priceOnly') };
  });

  // The total rises into place. Typing never waits for it.
  let big: HTMLElement;
  let shown: string | undefined;
  $effect(() => {
    const next = cash(calc.pay);
    if (calc.ready && shown !== undefined && next !== shown && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      big.animate([{ transform: 'translateY(.18em)', opacity: 0.35 }, {}], {
        duration: 120,
        easing: 'cubic-bezier(.2,.8,.3,1)',
      });
    }
    shown = next;
  });

  // Screen readers hear the result once typing stops, not every digit.
  let spoken = $state.raw('');
  // An example in an article says nothing until it has been changed.
  let quiet = untrack(() => (calc.embedded ? cash(calc.pay) : null));
  $effect(() => {
    const pay = cash(calc.pay);
    const saved = calc.result.saved > 0n && !calc.found;
    const total = saved
      ? t('total.spokenSaved', { pay, amount: cash(calc.result.saved), percent })
      : t('total.spoken', { pay });
    // Whatever stands in the savings' place is said too, and with the total, so it is said once.
    // "Receipt cleared" speaks for itself, and the first hint is not news.
    const note = under && 'note' in under && under.note !== t('hint.empty') ? under.note : '';
    const shown = calc.input.price || calc.pay ? total : '';
    const sentence = note && shown ? t('total.spokenNote', { total: shown, note }) : note || shown;
    if (!calc.ready || (pay === quiet && !note)) return;
    quiet = null;
    const timer = setTimeout(() => (spoken = sentence), 600);
    return () => clearTimeout(timer);
  });

  function tap(event: MouseEvent) {
    calc.activate('pay');
    (event.currentTarget as HTMLElement).querySelector('input')?.focus({ preventScroll: true });
  }
</script>

<!-- With very many very dear items the two amounts take a line each. -->
<div class={['total', { each, long: seen(each) + seen(text) > room }]}>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="pay" onclick={tap}>
    <span>{t('total.pay')}{#if each}<small>{each}</small>{/if}</span>
    <b class={look} style:--n={seen(text)} bind:this={big}
      ><Field {calc} id="pay" {text} label={t('field.pay')} /></b
    >
  </div>
  <div class="under">
    {#if under && 'save' in under}
      <span class="save">{under.save}</span>
    {:else if under && 'note' in under}
      <p class={['note', { strong: under.strong }]}>{under.note}</p>
    {:else if under && 'cleared' in under}
      <p class="note">
        <span role="status">{t('hint.cleared')}</span>
        <button type="button" class="undo" onclick={() => calc.undo()}>{t('hint.undo')}</button>
      </p>
    {/if}
  </div>
  <p class="hidden" aria-live="polite">{spoken}</p>
</div>
