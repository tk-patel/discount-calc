<script lang="ts">
  import { t } from '../i18n';
  import type { Calculator } from '../state/calculator.svelte';
  import { symbol } from './format';
  import Sheet from './Sheet.svelte';
  import SheetRow from './SheetRow.svelte';

  interface Props {
    calc: Calculator;
    onclose: () => void;
    /** null once it is already on the Home Screen. */
    install: (() => void) | null;
    feedback: string | null;
  }
  const { calc, onclose, install, feedback }: Props = $props();
</script>

<Sheet title={t('menu.title')} {onclose}>
  <SheetRow label={t('menu.share')} onclick={() => (calc.sheet = 'share')} />
  <SheetRow
    label={t('menu.country')}
    value={`${calc.country} ${symbol(calc.currency, calc.locale)}`}
    onclick={() => (calc.sheet = 'country')}
  />
  {#if install}<SheetRow label={t('menu.install')} onclick={install} />{/if}
  <SheetRow label={t('menu.help')} href="/help/" />
  <SheetRow label={t('menu.privacy')} href="/privacy/" />
  {#if feedback}<SheetRow label={t('menu.feedback')} href={`mailto:${feedback}`} />{/if}
  <p class="about">{t('menu.about')}</p>
</Sheet>
