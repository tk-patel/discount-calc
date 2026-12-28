<script lang="ts">
  interface Props {
    label: string;
    value?: string;
    at?: boolean;
    href?: string;
    onclick?: () => void;
  }
  const { label, value = '', at = false, href, onclick }: Props = $props();
</script>

{#snippet line()}
  <span><span>{label}</span></span>{#if value}<i aria-hidden="true"></i><span>{value}</span>{/if}
{/snippet}

{#if href}
  <a class="row" {href}>{@render line()}</a>
{:else}
  <button type="button" class={['row', { at }]} {onclick}>{@render line()}</button>
{/if}
