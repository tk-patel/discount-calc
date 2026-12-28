/**
 * Starts the service worker once the page has loaded and is idle, so it never delays first paint.
 * Does nothing in development or where service workers aren't allowed. There is no update prompt
 * and no reload: a new version takes over the next time the app is opened.
 */
export function registerServiceWorker(): void {
  // Secure contexts are https and localhost.
  if (!import.meta.env.PROD || !globalThis.isSecureContext || !navigator.serviceWorker) return;
  const register = () =>
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  const whenIdle = () => (globalThis.requestIdleCallback ?? setTimeout)(register);
  if (document.readyState === 'complete') whenIdle();
  else addEventListener('load', whenIdle, { once: true });
}

/** Calls back with the current state at once, then on each change. Returns a function to stop. */
export function watchOnline(cb: (online: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const tell = () => cb(navigator.onLine);
  addEventListener('online', tell);
  addEventListener('offline', tell);
  tell();
  return () => {
    removeEventListener('online', tell);
    removeEventListener('offline', tell);
  };
}
