// Apart from offline.ts, which every page's script carries: this is the calculator's alone, and a
// module both used would be one more file to fetch.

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
