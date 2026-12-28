// Draws one calculator into an article. Not server-drawn: Svelte 5 can't hydrate the receipt's
// empty pieces of text, and phones would download markup they never show.
import { mount } from 'svelte';
import Calculator from './Calculator.svelte';

export function start(target: HTMLElement): void {
  mount(Calculator, { target, props: { feedback: null, embed: target.dataset.embed! } });
}
