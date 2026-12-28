// Where focus goes: the strip above the keys belongs to the line being edited, so Tab visits it
// right after that line, although it is drawn further down.
import { tick } from 'svelte';

const fieldOf = (app: HTMLElement, id: string) =>
  app.querySelector<HTMLInputElement>(`[data-field="${id}"]`);
const stripStop = (app: HTMLElement) =>
  app.querySelector<HTMLElement>('.till > :is(.chips, .modes) [tabindex="0"]');

export const focusField = (app: HTMLElement, id: string) =>
  fieldOf(app, id)?.focus({ preventScroll: true });

/** After a change, focus that was lost with what held it goes back to the line being edited. */
export async function refocus(app: HTMLElement, id: () => string): Promise<void> {
  await tick();
  const held = document.activeElement;
  if (!held || held === document.body || !held.isConnected) focusField(app, id());
}

/** Moves focus for a Tab or Shift+Tab that involves the strip; false to leave it to the browser. */
export function tabThroughStrip(app: HTMLElement, back: boolean, active: () => string): boolean {
  const strip = stripStop(app);
  const field = fieldOf(app, active());
  const from = document.activeElement as HTMLElement | null;
  if (!strip || !field || !from || !app.contains(from)) return false;
  const inStrip = !!from.closest('.chips, .modes');
  const order = [
    ...app.querySelectorAll<HTMLElement>('button:not([tabindex="-1"]), a[href], input'),
  ].filter((el) => !el.closest('.till > :is(.chips, .modes), [inert], [hidden]') && el.offsetParent);
  order.splice(order.indexOf(field) + 1, 0, strip);
  const at = order.indexOf(inStrip ? strip : from);
  const to = at < 0 ? undefined : order[at + (back ? -1 : 1)];
  if (!to) return false;
  // Going back to an earlier line, its strip comes before the line itself.
  const line = back && to !== field ? to.dataset.field : undefined;
  if (to !== strip && !inStrip && !line) return false;
  to.focus({ preventScroll: true });
  if (line) void tick().then(() => stripStop(app)?.focus({ preventScroll: true }));
  return true;
}
