<!-- A value on the receipt: its text, with a real input over it (see base.css). The element
     around it carries the look (.sel, .typing, .found). -->
<script lang="ts">
  import type { Calculator, FieldId } from '../state/calculator.svelte';

  interface Props {
    calc: Calculator;
    id: FieldId;
    text: string;
    label: string;
    /** For a worked-out value, which a tap turns into an ordinary one. */
    ontake?: () => void;
  }
  const { calc, id, text, label, ontake }: Props = $props();

  /** Soft keyboards that send no key events still send the text they meant to insert. */
  function type(data: string) {
    for (const char of data) {
      if (/\p{Nd}/u.test(char)) calc.key(western(char));
      else if (char === '.' || char === ',') calc.key('.');
      else if (char === '%') calc.toggleUnit();
    }
  }

  function western(char: string) {
    let code = char.codePointAt(0)!;
    let zero = code;
    while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
    code = (code - zero) % 10;
    return String(code) as '0';
  }

  function beforeinput(event: InputEvent) {
    if (!event.cancelable) return;
    if (event.inputType === 'insertFromPaste' || event.inputType === 'insertFromDrop') return;
    event.preventDefault();
    if (event.inputType.startsWith('delete')) calc.delete();
    else if (event.inputType === 'insertLineBreak') calc.next();
    else if (event.data) type(event.data);
  }

  /** Composing keyboards can't be stopped beforehand: read what changed, then put it right. */
  function input(event: Event) {
    const field = event.currentTarget as HTMLInputElement;
    const after = field.value;
    let start = 0;
    while (start < text.length && text[start] === after[start]) start++;
    let end = 0;
    const room = Math.min(text.length, after.length) - start;
    while (end < room && text[text.length - 1 - end] === after[after.length - 1 - end]) end++;
    const added = after.slice(start, after.length - end);
    if (added) type(added);
    else if (after.length < text.length) calc.delete();
    field.value = text;
  }
</script>

<span class="box">
  <span class="sizer" aria-hidden="true">{text || '\u200b'}</span><input
    type="text"
    inputmode="none"
    class="value"
    data-field={id}
    aria-label={label}
    autocomplete="off"
    autocorrect="off"
    spellcheck="false"
    enterkeyhint="next"
    size="1"
    value={text}
    onfocus={() => !ontake && calc.active !== id && calc.activate(id, true)}
    onclick={(event) => {
      event.stopPropagation();
      if (ontake) ontake();
      else calc.activate(id);
    }}
    onbeforeinput={beforeinput}
    oninput={input}
  />
</span>
