<script lang="ts">
  import { formatRate, typedValue } from '../engine';
  import { t, type Key } from '../i18n';
  import type { Calculator } from '../state/calculator.svelte';
  import { provinces } from './places';
  import Sheet from './Sheet.svelte';
  import SheetRow from './SheetRow.svelte';

  const { calc, onclose }: { calc: Calculator; onclose: () => void } = $props();
  const rate = (text: string) => formatRate(typedValue(text, 3), calc.locale);
  const named = provinces()
    .map((province) => ({ ...province, name: t(`province.${province.code}` as Key) }))
    .sort((a, b) => a.name.localeCompare(b.name, calc.locale));
</script>

<Sheet title={t('province.title')} {onclose}>
  {#each named as province (province.code)}
    <SheetRow
      label={province.name}
      value={rate(province.rate)}
      at={province.code === calc.province}
      onclick={() => calc.setProvince(province.code)}
    />
  {/each}
  <SheetRow label={t('province.own')} onclick={() => calc.setProvince(null)} />
</Sheet>
