import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerServiceWorker } from './offline';
import { watchOnline } from './online';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('registerServiceWorker', () => {
  function browser({ prod = true, secure = true, readyState = 'complete' } = {}) {
    const register = vi.fn(() => Promise.reject(new Error('blocked')));
    const addEventListener = vi.fn();
    vi.stubEnv('PROD', prod);
    vi.stubGlobal('isSecureContext', secure);
    vi.stubGlobal('navigator', { serviceWorker: { register } });
    vi.stubGlobal('document', { readyState });
    vi.stubGlobal('addEventListener', addEventListener);
    vi.stubGlobal('requestIdleCallback', undefined);
    vi.useFakeTimers();
    registerServiceWorker();
    vi.runAllTimers();
    vi.useRealTimers();
    return { register, addEventListener };
  }

  it('registers once loaded, and shrugs off a refusal', () => {
    expect(browser().register).toHaveBeenCalledWith('/sw.js', { updateViaCache: 'none' });
  });

  it('waits for the load event', () => {
    const { register, addEventListener } = browser({ readyState: 'loading' });
    expect(register).not.toHaveBeenCalled();
    expect(addEventListener).toHaveBeenCalledWith('load', expect.any(Function), { once: true });
  });

  it.each([{ prod: false }, { secure: false }])('stays out of the way with %j', (options) => {
    expect(browser(options).register).not.toHaveBeenCalled();
  });
});

describe('watchOnline', () => {
  it('reports the state now and on every change, until stopped', () => {
    const target = new EventTarget();
    const state = { onLine: true };
    vi.stubGlobal('window', target);
    vi.stubGlobal('navigator', state);
    vi.stubGlobal('addEventListener', target.addEventListener.bind(target));
    vi.stubGlobal('removeEventListener', target.removeEventListener.bind(target));

    const seen: boolean[] = [];
    const stop = watchOnline((online) => seen.push(online));
    state.onLine = false;
    target.dispatchEvent(new Event('offline'));
    state.onLine = true;
    target.dispatchEvent(new Event('online'));
    stop();
    target.dispatchEvent(new Event('offline'));
    expect(seen).toEqual([true, false, true]);
  });

  it('does nothing on the server', () => {
    expect(() => watchOnline(() => {})()).not.toThrow();
  });
});
