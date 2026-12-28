<script lang="ts">
  import { t } from '../i18n';

  const { onshow, ondismiss }: { onshow: () => void; ondismiss: () => void } = $props();
</script>

<div class="hint">
  <p>{t('install.text')}</p>
  <div>
    <button type="button" onclick={onshow}>{t('install.show')}</button>
    <button type="button" onclick={ondismiss}>{t('install.no')}</button>
  </div>
</div>
