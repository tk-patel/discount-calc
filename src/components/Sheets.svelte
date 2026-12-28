<!-- Every sheet, and what reads pasted text, in one file fetched on demand. -->
<script module lang="ts">
  export { pasteInto } from './paste';
</script>

<script lang="ts">
  import type { Calculator } from '../state/calculator.svelte';
  import CountrySheet from './CountrySheet.svelte';
  import DealSheet from './DealSheet.svelte';
  import LanguageSheet from './LanguageSheet.svelte';
  import MenuSheet from './MenuSheet.svelte';
  import ProvinceSheet from './ProvinceSheet.svelte';
  import ShareSheet from './ShareSheet.svelte';

  interface Props {
    calc: Calculator;
    feedback: string | null;
    /** null once it is already on the Home Screen. */
    install: (() => void) | null;
  }
  const { calc, feedback, install }: Props = $props();
  const onclose = () => (calc.sheet = null);
</script>

{#if calc.sheet === 'country'}
  <CountrySheet {calc} {onclose} />
{:else if calc.sheet === 'province'}
  <ProvinceSheet {calc} {onclose} />
{:else if calc.sheet === 'deals'}
  <DealSheet {calc} {onclose} />
{:else if calc.sheet === 'menu'}
  <MenuSheet {calc} {onclose} {install} {feedback} />
{:else if calc.sheet === 'language'}
  <LanguageSheet {calc} {onclose} />
{:else if calc.sheet === 'share'}
  <ShareSheet {calc} {onclose} />
{/if}
