<script lang="ts">
  interface Props {
    label: string;
    value?: string;
    at?: boolean;
    href?: string;
    onclick?: () => void;
    /** The language of the label, and of the page a link leads to, where not the page's own. */
    lang?: string;
    hreflang?: string;
  }
  const { label, value = '', at = false, href, onclick, lang, hreflang }: Props = $props();
</script>

{#snippet line()}
  <span><span {lang}>{label}</span></span>{#if value}<i aria-hidden="true"></i><span dir="auto">{value}</span>{/if}
{/snippet}

{#if href}
  <a class="row" {href} {hreflang}>{@render line()}</a>
{:else}
  <button type="button" class={['row', { at }]} aria-current={at || undefined} {onclick}>{@render line()}</button>
{/if}
