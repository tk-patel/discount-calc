<script lang="ts">
  import { t } from '../i18n';
  import type { Calculator } from '../state/calculator.svelte';
  import { symbol } from './format';

  const { calc, online }: { calc: Calculator; online: boolean } = $props();
  const sign = $derived(symbol(calc.currency, calc.locale));
  const region = $derived(
    calc.ready ? (new Intl.DisplayNames([calc.locale, 'en'], { type: 'region' }).of(calc.country) ?? calc.country) : '',
  );
  const toggle = (name: 'country' | 'menu') => (calc.sheet = calc.sheet === name ? null : name);
</script>

<!-- Not a <header>: inside the main landmark that reads as a second banner. -->
<div class="bar" inert={calc.sheet !== null}>
  <div>
    <button
      type="button"
      aria-label={calc.ready ? t('bar.countryNow', { code: calc.country, sign, country: region, currency: calc.currency }) : t('bar.country')}
      onclick={() => toggle('country')}
    >
      <span class={{ unready: !calc.ready }}>{calc.country} <bdi>{sign}</bdi></span>
    </button>
    {#if !online}<small role="status">{t('bar.offline')}</small>{/if}
  </div>
  <button type="button" aria-label={t('bar.menu')} onclick={() => toggle('menu')}>
    <svg width="22" height="22" aria-hidden="true"><path d="M4 7h14M4 15h14" /></svg>
  </button>
</div>
