<!-- A radio group above the keys: one tab stop, moved with the arrow keys. -->
<script lang="ts" generics="T extends string">
  interface Props {
    label: string;
    options: { value: T; label: string; disabled?: boolean }[];
    value: T;
    onpick: (value: T) => void;
  }
  const { label, options, value, onpick }: Props = $props();

  function arrows(event: KeyboardEvent) {
    const group = event.currentTarget as HTMLElement;
    const rtl = getComputedStyle(group).direction === 'rtl';
    const step =
      { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const open = options.filter((o) => !o.disabled);
    const next = open[(open.findIndex((o) => o.value === value) + step + open.length) % open.length]!;
    onpick(next.value);
    (group.children[options.indexOf(next)] as HTMLElement).focus();
  }
</script>

<div class="modes" role="radiogroup" aria-label={label} tabindex="-1" onkeydown={arrows}>
  {#each options as option (option.value)}
    <button
      type="button"
      role="radio"
      class={{ on: option.value === value }}
      aria-checked={option.value === value}
      aria-disabled={option.disabled}
      tabindex={option.value === value ? 0 : -1}
      onpointerdown={(e) => e.preventDefault()}
      onmousedown={(e) => e.preventDefault()}
      onclick={() => !option.disabled && onpick(option.value)}>{option.label}</button
    >
  {/each}
</div>
