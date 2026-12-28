// Keys act the moment a finger lands, so two thumbs or a slide can't drop a digit, and they never
// take focus from the value being edited. Keyboards and screen readers still arrive as clicks.
// Without `early`, every press arrives as a click.
import type { Attachment } from 'svelte/attachments';

/**
 * For click-driven controls: a tap or click leaves focus on the value being edited. Only mousedown
 * is cancelled. Cancelling pointerdown as well would stop WebKit sending the click after a touch.
 */
export const keepFocus: Attachment<HTMLElement> = (node) => {
  const hold = (event: Event) => {
    if (!(event.target as Element).matches('input')) event.preventDefault();
  };
  node.addEventListener('mousedown', hold);
  return () => node.removeEventListener('mousedown', hold);
};

export const press = (act: () => void, early = true): Attachment<HTMLButtonElement> => (node) => {
  /** Presses already done on pointerdown whose click is still to come. */
  let done = 0;
  let touched = 0;

  const down = (event: PointerEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    done += 1;
    touched = performance.now();
    node.classList.add('pressed');
    act();
  };
  const up = () => {
    touched = performance.now();
    node.classList.remove('pressed');
  };
  const cancel = () => {
    done = Math.max(0, done - 1);
    node.classList.remove('pressed');
  };
  const click = (event: MouseEvent) => {
    // detail 0 is Enter, Space or a screen reader.
    if (event.detail && done && performance.now() - touched < 800) done -= 1;
    else {
      done = 0;
      act();
    }
  };
  const hold = (event: Event) => event.preventDefault();

  const listeners = {
    // Not inside an article: a swipe that starts on a key must scroll, not type.
    ...(early && { pointerdown: down }),
    pointerup: up,
    pointerleave: () => node.classList.remove('pressed'),
    pointercancel: cancel,
    click,
    mousedown: hold,
    contextmenu: hold,
  };
  for (const [type, listener] of Object.entries(listeners)) {
    node.addEventListener(type, listener as EventListener);
  }
  return () => {
    for (const [type, listener] of Object.entries(listeners)) {
      node.removeEventListener(type, listener as EventListener);
    }
  };
};
