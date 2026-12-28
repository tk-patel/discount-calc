<!-- The lines of the receipt. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { calculate, formatRate, formatTyped } from '../engine';
  import { around, t, type Key } from '../i18n';
  import type { Calculator, DealField, FieldId } from '../state/calculator.svelte';
  import Field from './Field.svelte';
  import { money, percentAffix, symbol, typedMoney } from './format';
  import { dealName } from './text';

  const { calc }: { calc: Calculator } = $props();

  const cash = (value: bigint, signed = false) => money(value, calc.currency, calc.locale, signed);
  const rate = (value: bigint) => formatRate(value, calc.locale);
  const typing = (id: FieldId) => calc.active === id && calc.entry === 'typing';
  const look = (id: FieldId) => (calc.active === id ? (calc.entry === 'typing' ? 'typing' : 'sel') : '');
  /** A selected value shows as typed ($80) or in full ($80.00). */
  const short = (id: FieldId) => calc.active === id && (calc.entry === 'typing' || !calc.full);

  function amountText(id: FieldId, value: bigint) {
    return short(id) ? typedMoney(calc.raw(id), calc.currency, calc.locale) : cash(value);
  }
  /** Typing shows the bare number, with the % sign outside the box. */
  function percentText(id: FieldId, value: bigint) {
    return typing(id) ? formatTyped(calc.raw(id), calc.locale) : rate(value);
  }
  const sign = $derived(percentAffix(calc.locale));

  const price = $derived(calc.found?.kind === 'price' ? calc.found : null);
  const priceText = $derived(
    price
      ? t(price.exact ? 'line.equals' : 'line.about', { value: cash(price.price) })
      : amountText('price', calc.input.price),
  );
  const many = $derived(calc.quantity > 1 || calc.hasDeal);

  /** The 折 form of a worked-out percentage, where the receipt speaks in 折. */
  const foundZhe = $derived(
    calc.folded && calc.found?.kind === 'percent' ? calc.zhe!.raw(calc.found.percent) : null,
  );
  /** "8折", "折上8折"; 原价 is the whole line. */
  const zheWords = (raw: string, extra: boolean): [string, string] =>
    raw === '10' ? ['', ''] : around(extra ? 'line.zheExtra' : 'line.zhe');

  const swap = $derived.by(() => {
    const i = calc.discounts.findIndex((d) => `d${d.id}` === calc.active);
    const j = i < 0 ? null : calc.result.lines[i]?.swapWith;
    if (j === null || j === undefined) return null;
    const discounts = calc.input.discounts.with(i, calc.input.discounts[j]!).with(j, calc.input.discounts[i]!);
    return { i, j, pay: calculate({ ...calc.input, discounts }).pay };
  });

  /** The button can move or go with the swap: focus stays with it, or returns to the line. */
  async function swapLines(event: MouseEvent, i: number, j: number) {
    const held = document.activeElement === event.currentTarget;
    calc.swap(i, j);
    await tick();
    if (!held) return;
    (lines.querySelector<HTMLElement>('.swap') ?? lines.querySelector<HTMLElement>('[data-active] input'))?.focus({ preventScroll: true });
  }

  const DEAL_LABELS: Record<DealField, Key> = {
    buy: 'field.buy',
    get: 'field.get',
    percent: 'field.percent',
    count: 'field.count',
    amount: 'field.amount',
    qty: 'field.qty',
  };
  const editorRows = $derived<DealField[]>(
    calc.draft.kind === 'buyGet'
      ? ['buy', 'get', 'percent', 'qty']
      : calc.draft.kind === 'setPrice'
        ? ['count', 'amount', 'qty']
        : ['qty'],
  );
  function editorText(id: DealField) {
    const raw = calc.raw(id);
    if (id === 'amount') {
      return typing(id) || raw !== '' ? typedMoney(raw, calc.currency, calc.locale) : symbol(calc.currency, calc.locale);
    }
    if (id === 'percent') return percentText(id, calc.deal?.kind === 'buyGet' ? calc.deal.percent : 0n);
    return raw;
  }

  /** The whole line is the target: the input only needs focus. */
  function tap(event: MouseEvent, id: FieldId) {
    const row = event.currentTarget as HTMLElement;
    calc.activate(id);
    row.querySelector<HTMLInputElement>(`[data-field="${id}"]`)?.focus({ preventScroll: true });
  }

  // ---- scrolling: keep the edited line in view, and fade the top only while lines hide there
  let lines: HTMLElement;
  let more = $state.raw(false);
  // A scroll event can still arrive as the receipt is taken away.
  const fade = () => (more = (lines?.scrollTop ?? 0) > 1);

  /** The newest lines sit by the total; scroll up only as far as the edited one needs. */
  function reveal() {
    lines.scrollTop = lines.scrollHeight;
    const row = lines.querySelector('[data-active]');
    if (row) {
      const above = lines.getBoundingClientRect().top - row.getBoundingClientRect().top;
      // Clear of the fade, unless it is the first line.
      if (above > 0) lines.scrollTop -= above + (row.previousElementSibling ? 34 : 0);
    }
    fade();
  }

  $effect(() => {
    void [calc.active, calc.discounts.length, calc.taxMode, calc.generation, swap?.i];
    reveal();
  });
  $effect(() => {
    const watch = new ResizeObserver(reveal);
    watch.observe(lines);
    return () => watch.disconnect();
  });

  // ---- a removed line: the paper draws back instead of jumping
  let height = 0;
  $effect.pre(() => {
    void [calc.discounts.length, calc.taxMode, calc.hasDeal, calc.editingDeal, swap === null];
    height = lines?.offsetHeight ?? 0;
  });
  $effect(() => {
    void [calc.discounts.length, calc.taxMode, calc.hasDeal, calc.editingDeal, swap === null];
    const now = lines.offsetHeight;
    if (calc.ready && height > now && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      lines.animate([{ height: `${height}px` }, { height: `${now}px` }], 140);
    }
  });
  /** Lines added by the shopper grow in; lines there from the start don't. */
  function grow(node: HTMLElement) {
    if (calc.ready && performance.now() - born > 200) node.classList.add('new');
  }
  // A restore draws a new receipt (see Calculator.svelte), so this is when its lines arrived.
  const born = performance.now();
</script>

{#snippet priceValue()}
  <span class={price ? 'found' : look('price')}>
    <Field {calc} id="price" text={priceText} label={t('field.price')} ontake={price ? () => calc.take('price') : undefined} />
  </span>
{/snippet}

<!-- A row's tap only repeats what focusing its input does, so keyboards need nothing extra. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['lines', { more }]} bind:this={lines} onscroll={fade}>
  {#if calc.editingDeal}
    {#each editorRows as id (id)}
      {const after = $derived(id === 'percent' && typing(id) ? sign.post : '')}
      <div class="row" data-active={calc.active === id || null} onclick={(e) => tap(e, id)} {@attach grow}>
        <span><span>{t(DEAL_LABELS[id])}</span></span><i aria-hidden="true"></i>
        <span><span class={look(id)}><Field {calc} {id} text={editorText(id)} label={t(DEAL_LABELS[id])} /></span>{after}</span>
      </div>
    {/each}
  {:else}
    <div
      class={['row', { long: many && priceText.length + cash(calc.result.subtotal).length > 26 }]}
      data-active={calc.active === 'price' || null} onclick={(e) => tap(e, 'price')}>
      {#if many}
        <span class="times">
          {@render priceValue()}
          <button
            type="button"
            style:--n={String(calc.quantity).length + 2}
            aria-label={t('line.timesName', { count: calc.quantity })}
            onclick={(e) => {
              e.stopPropagation();
              calc.editDeal('qty');
            }}>{t('line.times', { count: calc.quantity })}</button
          >
        </span>
        <i aria-hidden="true"></i><span>{cash(calc.result.subtotal)}</span>
      {:else}
        <span><span>{t('line.price')}</span></span><i aria-hidden="true"></i>
        <span>{@render priceValue()}</span>
      {/if}
    </div>

    {#if calc.deal}
      <button type="button" class="row" onclick={() => calc.editDeal()} {@attach grow}>
        <span><span>{dealName(calc.deal, calc.currency, calc.locale, calc.zhe?.label)}</span></span><i aria-hidden="true"></i>
        <span>{cash(-calc.result.dealSaving, true)}</span>
      </button>
    {/if}

    {#if calc.found?.kind === 'percent'}
      {const words = $derived(
        foundZhe === null ? around('line.offFound') : foundZhe === '10' ? ['', ''] : around('line.zheFound'),
      )}
      {const value = $derived(foundZhe === null ? rate(calc.found.percent) : calc.zhe!.show(foundZhe))}
      <div class="row" onclick={() => calc.take('discount')} {@attach grow}>
        <span class="with-value"
          ><span
            >{words[0]}<span class="found"
              ><Field
                {calc}
                id={calc.discounts[0] ? `d${calc.discounts[0].id}` : 'd0'}
                text={t(calc.found.exact ? 'line.equals' : 'line.about', { value })}
                label={t('field.discountPercent', { number: 1 })}
                ontake={() => calc.take('discount')}
              /></span
            >{words[1]}</span
          ></span
        ><i aria-hidden="true"></i>
        <span>{cash(-calc.found.amountOff, true)}</span>
      </div>
    {:else if calc.found?.kind === 'tooHigh'}
      <div class="row">
        <span><span>{t('line.discount')}</span></span><i aria-hidden="true"></i>
        <span>{t('line.none')}</span>
      </div>
    {:else}
      {#each calc.discounts as line, i (line.id)}
        {const id = $derived(`d${line.id}` as const)}
        {const value = $derived(calc.discountValues[i]!.value)}
        {const percent = $derived(line.unit === 'percent')}
        {const zhe = $derived(line.unit === 'zhe')}
        {const words = $derived(
          zhe ? zheWords(line.raw, i > 0 || calc.hasDeal) : around(i > 0 || calc.hasDeal ? 'line.extraOff' : 'line.off'),
        )}
        <div class="row" data-active={calc.active === id || null} onclick={(e) => tap(e, id)} {@attach grow}>
          <span class="with-value"
            ><span
              >{words[0]}{percent && typing(id) ? sign.pre : ''}<span class={look(id)}
                ><Field
                  {calc}
                  {id}
                  text={zhe ? (line.raw && calc.zhe!.show(line.raw)) : percent ? percentText(id, value) : amountText(id, value)}
                  label={t(zhe ? 'zhe.field' : percent ? 'field.discountPercent' : 'field.discountAmount', { number: i + 1 })}
                /></span
              >{percent && typing(id) ? sign.post : ''}{words[1]}</span
            ></span
          ><i aria-hidden="true"></i>
          <span>{cash(-(calc.result.lines[i]?.saving ?? 0n), true)}</span>
        </div>
        {#if swap?.i === i}
          <button type="button" class="swap" onclick={(e) => swapLines(e, swap.i, swap.j)}>
            <svg width="18" height="20" aria-hidden="true"><path d="M5 17V3M2 6l3-3 3 3M13 3v14M10 14l3 3 3-3" /></svg>
            <span>{t('line.swap')}</span><b>{cash(swap.pay)}</b>
          </button>
        {/if}
      {/each}
    {/if}

    {#if calc.taxMode !== 'off'}
      {const included = $derived(calc.taxMode === 'included')}
      {const unset = $derived(included && !calc.taxRate && calc.active !== 'tax')}
      {const words = $derived(around(included ? 'line.taxIncludes' : 'line.tax'))}
      {#if unset}
        <button type="button" class="row quiet" onclick={() => calc.activate('tax')} {@attach grow}>
          <span><span>{t('line.taxIncluded')}</span></span>
        </button>
      {:else}
        <div
          class={['row', { quiet: included && calc.active !== 'tax' }]}
          data-active={calc.active === 'tax' || null}
          onclick={(e) => tap(e, 'tax')}
          {@attach grow}
        >
          <span class="with-value"
            ><span
              >{words[0]}{typing('tax') ? sign.pre : ''}<span class={look('tax')}
                ><Field {calc} id="tax" text={percentText('tax', calc.input.tax.rate)} label={t('field.tax')} /></span
              >{typing('tax') ? sign.post : ''}{words[1]}</span
            >{#if !included && calc.taxRate}<span>{t('line.taxOn', { amount: cash(calc.result.net) })}</span>{/if}</span
          ><i aria-hidden="true"></i>
          <span>{included ? cash(calc.result.tax) : calc.result.tax ? cash(calc.result.tax, true) : `+${cash(0n)}`}</span>
        </div>
      {/if}
      {#if included && calc.active === 'tax' && calc.taxRate}
        <div class="row sub">
          <span><span>{t('line.withoutTax')}</span></span><i aria-hidden="true"></i>
          <span>{cash(calc.result.net)}</span>
        </div>
      {/if}
    {/if}
  {/if}
</div>
