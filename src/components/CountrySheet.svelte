<script lang="ts">
  import { t } from '../i18n';
  import type { Calculator } from '../state/calculator.svelte';
  import { symbol } from './format';
  import { countryCodes, currencyOf } from './places';
  import Sheet from './Sheet.svelte';
  import SheetRow from './SheetRow.svelte';

  const { calc, onclose }: { calc: Calculator; onclose: () => void } = $props();

  const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const names = (type: 'region' | 'currency') => {
    const list = new Intl.DisplayNames([calc.locale, 'en'], { type });
    return (code: string) => list.of(code) ?? code;
  };

  const all = $derived.by(() => {
    const region = names('region');
    const money = names('currency');
    const order = new Intl.Collator(calc.locale);
    return countryCodes()
      .map((code) => {
        const currency = currencyOf(code)!;
        const name = region(code);
        const sign = symbol(currency, calc.locale);
        return {
          code,
          name,
          value: sign === currency ? currency : `${currency} ${sign}`,
          find: plain(`${name}\n${currency}\n${code}\n${money(currency)}`),
        };
      })
      .sort((a, b) => order.compare(a.name, b.name));
  });

  let search = $state.raw('');
  const wanted = $derived(plain(search.trim()));
  const list = $derived(wanted ? all.filter((c) => c.find.includes(wanted)) : all);
  const now = $derived(all.find((c) => c.code === calc.country));
</script>

<Sheet title={t('country.title')} {onclose}>
  {#snippet top()}
    <input
      class="search"
      type="search"
      aria-label={t('country.search')}
      placeholder={t('country.placeholder')}
      autocomplete="off"
      spellcheck="false"
      bind:value={search}
    />
  {/snippet}
  {#if !wanted && now}
    <p class="group">{t('country.now')}</p>
    <SheetRow label={now.name} value={now.value} at onclick={() => calc.setCountry(now.code)} />
    <p class="group">{t('country.all')}</p>
  {/if}
  <div class="countries">
    {#each list as country (country.code)}
      {#if wanted || country.code !== calc.country}
        <SheetRow label={country.name} value={country.value} onclick={() => calc.setCountry(country.code)} />
      {/if}
    {/each}
  </div>
  {#if !list.length}<p class="about" role="status">{t('country.none')}</p>{/if}
</Sheet>
