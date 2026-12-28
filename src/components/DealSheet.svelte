<script lang="ts">
  import { calculate, formatPercent, type Deal } from '../engine';
  import { t } from '../i18n';
  import type { Calculator, Preset } from '../state/calculator.svelte';
  import Sheet from './Sheet.svelte';
  import SheetRow from './SheetRow.svelte';

  const { calc, onclose }: { calc: Calculator; onclose: () => void } = $props();

  /** The engine's own true percentage for buying one full group. */
  function saving(buy: number, get: number, off: bigint) {
    const deal: Deal = { kind: 'buyGet', buy, get, percent: off };
    const sample = calculate({ price: 100_000n, quantity: buy + get, deal, discounts: [], tax: { mode: 'off', rate: 0n } });
    const percent = calc.zhe
      ? calc.zhe.saving(sample.subtotal, sample.saved)
      : formatPercent(sample.truePercent.rounded, calc.locale);
    return t('deals.percentOff', { percent });
  }
  const choose = (preset: Preset) => () => calc.choose(preset);
</script>

<Sheet title={t('deals.title')} {onclose}>
  <SheetRow label={t('deals.bogo')} value={saving(1, 1, 100_000n)} onclick={choose('bogo')} />
  <SheetRow label={t('deals.half')} value={saving(1, 1, 50_000n)} onclick={choose('half')} />
  <SheetRow label={t('deals.three')} value={saving(2, 1, 100_000n)} onclick={choose('three')} />
  <SheetRow label={t('deals.set')} onclick={choose('set')} />
  <SheetRow label={t('deals.other')} onclick={choose('other')} />
  <SheetRow label={t('deals.quantity')} onclick={choose('quantity')} />
  <p class="about">{t('deals.about')}</p>
</Sheet>
