<!-- The languages, each in its own words. Choosing one goes to its page with the receipt. -->
<script lang="ts">
  import { t } from '../i18n';
  import { LANGUAGES, type Language } from '../i18n/languages';
  import { LANGUAGE_KEY } from '../i18n/redirect';
  import type { Calculator } from '../state/calculator.svelte';
  import { encodeShare } from '../state/share';
  import Sheet from './Sheet.svelte';
  import SheetRow from './SheetRow.svelte';

  const { calc, onclose }: { calc: Calculator; onclose: () => void } = $props();
  const current = t('lang');
  let failed = $state.raw(false);

  /** The receipt as a share link, with where it is; so it arrives even with storage blocked. */
  function carried() {
    // Keeps what was worked out from a typed total.
    if (calc.active === 'pay') calc.activate('price');
    const { country, province, currency, input } = calc;
    const discounts = input.discounts.filter((d) => d.value);
    const link = encodeShare({ country, province, currency, input: { ...input, discounts } });
    return `${link}&at=${country}${province ? `.${province}` : ''}`;
  }

  async function choose({ code, path }: Language) {
    if (code === current) return onclose();
    failed = false;
    try {
      // Offline, only a language that has been open before can be shown.
      await fetch(path);
    } catch {
      failed = true;
      return;
    }
    let saved = false;
    try {
      localStorage.setItem(LANGUAGE_KEY, code);
      saved = true;
    } catch {
      // Blocked: the address alone has to hold the choice.
    }
    // "?lang=en" stops "/" moving on a visitor whose choice of English couldn't be saved.
    location.replace(path + (code === 'en' && !saved ? '?lang=en' : '') + carried());
  }
</script>

<Sheet title={t('menu.language')} {onclose}>
  {#each LANGUAGES as entry (entry.code)}
    <SheetRow label={entry.name} lang={entry.code} at={entry.code === current} onclick={() => choose(entry)} />
  {/each}
  <p class="about" role="status">{failed ? t('hint.sheetFailed') : ''}</p>
</Sheet>
