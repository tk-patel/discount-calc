<script lang="ts">
  import { t } from '../i18n';
  import type { Calculator } from '../state/calculator.svelte';
  import { encodeShare } from '../state/share';
  import { receiptText } from './receipt-text';
  import Sheet from './Sheet.svelte';

  const { calc, onclose }: { calc: Calculator; onclose: () => void } = $props();

  const slip = $derived(receiptText(calc.input, calc.result, calc.currency, calc.locale));
  const link = () =>
    `${location.origin}/${encodeShare({
      country: calc.country,
      province: calc.province,
      currency: calc.currency,
      input: { ...calc.input, discounts: calc.input.discounts.filter((d) => d.value) },
    })}`;
  const canSend = typeof navigator.share === 'function';

  let status = $state.raw('');
  let manual = $state.raw('');

  async function copy(text: string, done: string) {
    manual = '';
    try {
      await navigator.clipboard.writeText(text);
      status = done;
    } catch {
      status = t('share.manual');
      manual = text;
    }
  }

  async function send() {
    const url = link();
    try {
      await navigator.share({ url });
    } catch (error) {
      // Closing the phone's share menu is not a failure.
      if ((error as Error).name !== 'AbortError') await copy(url, t('share.copiedLink'));
    }
  }

  const select = (node: HTMLTextAreaElement) => {
    node.focus();
    node.select();
  };
</script>

<Sheet title={t('share.title')} {onclose}>
  <div class="slip" dir="ltr">{slip}</div>
  {#if canSend}<button type="button" class="do main" onclick={send}>{t('share.send')}</button>{/if}
  <button type="button" class={['do', { main: !canSend }]} onclick={() => copy(link(), t('share.copiedLink'))}>{t('share.copyLink')}</button>
  <button type="button" class="do" onclick={() => copy(slip, t('share.copiedText'))}>{t('share.copyText')}</button>
  <p class="about" role="status">{status}</p>
  {#if manual}
    {#key manual}
      <textarea class="manual" readonly rows="6" aria-label={t('share.manual')} {@attach select} value={manual}></textarea>
    {/key}
  {/if}
  <p class="about">{t('share.about')}</p>
</Sheet>
