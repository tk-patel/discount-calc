<!-- The whole screen: bar, paper, slot, the strip for the line being edited, keys and sheets. -->
<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { focusField, refocus, tabThroughStrip } from './focus';
  import { t, useStrings, type Strings } from '../i18n';
  import type { Zhe } from '../zhe/zhe';
  import { Calculator } from '../state/calculator.svelte';
  import { watchOnline } from '../state/online';
  import Adds from './Adds.svelte';
  import Chips from './Chips.svelte';
  import InstallHint from './InstallHint.svelte';
  import Keypad from './Keypad.svelte';
  import Modes from './Modes.svelte';
  import { readPlaces } from './places';
  import { keepFocus } from './press';
  import Receipt from './Receipt.svelte';
  import TopBar from './TopBar.svelte';
  import Total from './Total.svelte';

  interface Props {
    feedback: string | null;
    /** The page's language (layouts/Strings.astro). */
    text: Strings;
    /** 折, on a zh-Hans page. */
    zhe?: Zhe;
    /** Share-link data, for the calculator embedded in an article. */
    embed?: string;
  }
  const { feedback, text, zhe, embed }: Props = $props();
  untrack(() => useStrings(text));
  const calc = new Calculator(
    untrack(() => embed),
    untrack(() => text.lang),
    untrack(() => zhe),
  );

  // Sheets and paste reading are fetched at the first touch or key, so they cost nothing on
  // arrival. The service worker keeps a copy, so they are there offline too.
  let Sheets = $state.raw<typeof import('./Sheets.svelte').default | null>(null);
  let request: Promise<typeof import('./Sheets.svelte') | null> | null = null;
  let failures = 0;
  const fetchSheets = () => import('./Sheets.svelte');
  function loadSheets() {
    if (request) return request;
    // Browsers remember a failed import for that address, so a retry asks under a new one, read
    // from the built form of the import above.
    const file = failures ? /["'`]\.\/(Sheets[^"'`]*\.js)/.exec(String(fetchSheets))?.[1] : null;
    const here = import.meta.url;
    const asked: ReturnType<typeof fetchSheets> = file
      ? // Kept apart from import.meta.url, or the bundler takes this for a list of asset files.
        import(/* @vite-ignore */ new URL(file + '?retry=' + failures, here).href)
      : fetchSheets();
    return (request = asked.then(
      (module) => {
        Sheets = module.default;
        calc.sheetFailed = false;
        return module;
      },
      () => {
        // Without them the calculator stays as it is, rather than making way for nothing.
        request = null;
        failures += 1;
        if (calc.sheet) calc.sheetFailed = true;
        calc.sheet = null;
        return null;
      },
    ));
  }
  /** A sheet takes the screen only once there is something to show. */
  const sheetUp = $derived(calc.sheet !== null && Sheets !== null);
  $effect(() => {
    if (calc.sheet) void loadSheets();
  });
  let app: HTMLElement;
  let online = $state.raw(true);
  let installed = $state.raw(false);
  let hint = $state.raw(false);
  /** Chrome's own install prompt, when it offers one. */
  let offer: (Event & { prompt: () => unknown }) | null = null;

  const focusedField = () => (document.activeElement as HTMLElement | null)?.dataset?.field;

  /** Keys and buttons never take focus away from the value being edited. */
  function run(action: () => void, follow = !!focusedField()) {
    // A choice in the strip may replace the strip.
    const inStrip = !!document.activeElement?.closest('.chips, .modes');
    action();
    if (inStrip) void refocus(app, () => calc.active);
    if (!follow) return;
    void tick().then(() => {
      if (focusedField() !== calc.active) focusField(app, calc.active);
    });
  }

  // Closing the sheets, however many followed each other, gives focus back.
  let opener: HTMLElement | null = null;
  let lineThen = '';
  let wasOpen = false;
  $effect.pre(() => {
    const open = calc.sheet !== null;
    if (open === wasOpen) return;
    wasOpen = open;
    untrack(() => {
      if (open) {
        opener = document.activeElement as HTMLElement | null;
        lineThen = calc.active;
        return;
      }
      const from = opener;
      const line = lineThen;
      // Touch leaves focus on nothing, and there it stays.
      if (!from || from === document.body || !app.contains(from)) return;
      void tick().then(() => {
        // A choice that moved to another line goes there; otherwise back to what opened the sheet.
        if (calc.active === line && from.isConnected) from.focus({ preventScroll: true });
        else focusField(app, calc.active);
      });
    });
  });

  function install() {
    if (offer) void offer.prompt();
    else location.assign(`${t('path.help')}#install`);
    offer = null;
  }
  function dismissHint() {
    calc.hintSeen();
    hint = false;
  }

  /** In an article, keys, paste and taps elsewhere on the page are not ours. */
  const elsewhere = (event: Event) => calc.embedded && !app.contains(event.target as Node);

  function keydown(event: KeyboardEvent) {
    if (elsewhere(event)) return;
    if (event.key === 'Tab') app.dataset.kb = '';
    void loadSheets();
    if (event.key === 'Tab' && !calc.sheet) {
      if (tabThroughStrip(app, event.shiftKey, () => calc.active)) event.preventDefault();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || calc.sheet) return;
    const target = event.target as HTMLElement;
    const onControl = !!target.closest?.('button, a, textarea, input:not(.value)');
    const key = event.key;
    let action: (() => void) | null = null;
    if (/^\p{Nd}$/u.test(key)) {
      let zero = key.codePointAt(0)!;
      while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
      action = () => calc.key(String((key.codePointAt(0)! - zero) % 10) as '0');
    } else if (key === '.' || key === ',' || key === 'Decimal') action = () => calc.key('.');
    else if (key === '%') action = () => calc.toggleUnit();
    else if (key === 'Backspace' || key === 'Delete') action = () => calc.delete();
    else if (key === 'Enter' && !onControl) action = () => calc.next();
    else if (key === 'Escape') {
      if (calc.editingDeal) action = () => calc.done();
      else if (calc.active === 'pay') action = () => calc.activate('price');
    }
    if (!action) return;
    event.preventDefault();
    run(action);
  }

  function paste(event: ClipboardEvent) {
    const target = event.target as HTMLElement;
    if (elsewhere(event) || calc.sheet || target.closest?.('textarea, input:not(.value)')) return;
    event.preventDefault();
    // The clipboard can only be read now; the reader may still be on its way.
    const text = event.clipboardData?.getData('text') ?? '';
    void loadSheets().then((module) => {
      if (module) module.pasteInto(calc, text);
      else calc.badPaste = true;
    });
  }

  /** What any copy of the calculator needs once it is in the browser. */
  function ready() {
    app.dataset.ready = '';
  }

  onMount(() => {
    if (calc.embedded) return ready();
    readPlaces();
    // Applied links leave the address, so reloading doesn't undo later edits.
    const clearHash = () => {
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    };
    const openLink = () => {
      calc.openLink(location.hash);
      clearHash();
    };
    calc.start(location.hash, navigator.languages, Intl.DateTimeFormat().resolvedOptions().timeZone);
    clearHash();

    installed = matchMedia('(display-mode: standalone)').matches || 'standalone' in navigator && navigator.standalone === true;
    if (!installed && calc.mayHint && !calc.input.price && app.clientHeight > 600) {
      hint = true;
    }
    const offered = (event: Event) => {
      event.preventDefault();
      offer = event as typeof offer & Event;
    };
    addEventListener('hashchange', openLink);
    addEventListener('beforeinstallprompt', offered);
    const stop = watchOnline((now) => (online = now));
    ready();
    return () => {
      removeEventListener('hashchange', openLink);
      removeEventListener('beforeinstallprompt', offered);
      stop();
    };
  });

  // The hint shows once, and leaves as soon as there is a receipt.
  $effect(() => {
    if (hint) calc.hintSeen();
    if (calc.input.price) hint = false;
  });

  // Keep the receipt for an hour.
  $effect(() => {
    if (calc.ready) calc.save();
  });
</script>

<svelte:window
  onkeydown={keydown}
  onpaste={paste}
  onpointerdown={(event) => {
    if (elsewhere(event)) return;
    delete app.dataset.kb;
    void loadSheets();
    // Its keys take no focus of their own, and without it typing would go to the page.
    if (calc.embedded && !app.contains(document.activeElement)) app.focus({ preventScroll: true });
  }}
/>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- In an article it is a labelled group: the page has its own main and h1. -->
<div
  class="app"
  role={calc.embedded ? 'group' : 'main'}
  aria-label={calc.embedded ? t('embed.name') : undefined}
  tabindex={calc.embedded ? -1 : undefined}
  bind:this={app}
>
  {#if !calc.embedded}<h1 class="hidden">{t('app.name')}</h1>{/if}
  <div class="till">
    {#if !calc.embedded}<TopBar {calc} {online} />{/if}
    <div class="feed" hidden={sheetUp}>
      {#if hint}<InstallHint onshow={install} ondismiss={dismissHint} />{/if}
      {#key calc.generation}
        <div class="paper" {@attach keepFocus}>
          <Receipt {calc} />
          <Adds {calc} {run} />
          <Total {calc} />
        </div>
      {/key}
    </div>
    {#if !sheetUp}
      <div class="slot"></div>
      {#if calc.active === 'tax'}
        <Modes
          label={t('tax.name')}
          options={[
            { value: 'added', label: t('tax.added') },
            { value: 'included', label: t('tax.included') },
            { value: 'off', label: t('tax.off') },
          ]}
          value={calc.taxMode}
          onpick={(mode) => run(() => calc.setTaxMode(mode))}
        />
      {:else if calc.active === 'pay'}
        <Modes
          label={t('find.name')}
          options={[
            ...(calc.canFindPercent
              ? [{ value: 'percent' as const, label: t(calc.folded ? 'zhe.find' : 'find.percent') }]
              : []),
            { value: 'price' as const, label: t('find.price'), disabled: !calc.canFindPrice },
          ]}
          value={calc.find}
          onpick={(find) => run(() => calc.setFind(find))}
        />
      {:else if calc.editingDeal}
        {#if calc.draft.kind !== 'none'}
          <Modes
            label={t('deal.kindName')}
            options={[
              { value: 'buyGet', label: t('deal.buyGet') },
              { value: 'setPrice', label: t('deal.setPrice') },
            ]}
            value={calc.draft.kind}
            onpick={(kind) => run(() => calc.setDealKind(kind))}
          />
        {:else}
          <div class="modes"></div>
        {/if}
      {:else}
        <Chips {calc} {run} />
      {/if}
      <Keypad {calc} {run} />
    {:else if Sheets}
      <Sheets {calc} {feedback} install={installed ? null : install} />
    {/if}
  </div>
</div>
