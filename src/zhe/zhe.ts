// 折, for Simplified Chinese: 8折 is "pay 80%". Only how a percentage is typed and shown: the engine
// and every link keep percent off, in thousandths. Only the zh-Hans page loads this, and it imports
// nothing, so no other page's script is split or grows for it.

/** Percent off. Nothing for an unfinished number: never free. */
export function zheOff(raw: string): bigint {
  // What is left to pay, in hundredths of a 折: 8折 is 800. Only "10" has no figure.
  const left = Math.round(Number(zheShow(raw) ?? 10) * 100);
  return left ? BigInt(1000 - left) * 100n : 0n;
}

/** The typed form of a percent off, or null if 折 can't say it exactly (or it is everything). */
export function zheRaw(off: bigint): string | null {
  if (off % 100n || off < 0n || off >= 100_000n) return null;
  if (!off) return '10';
  return String(1000 - Number(off / 100n))
    .padStart(3, '0')
    .replace(/(?<=.)0+$/, '');
}

/** "85" reads 8.5. null is 原价, which is a word rather than a number. */
export function zheShow(raw: string): string | null {
  if (raw === '10') return null;
  return raw.includes('.') || raw.length < 2 ? raw : `${raw[0]}.${raw.slice(1)}`;
}

/** A second digit is the first decimal place; at most two decimals; nothing follows 10. */
export function zhePress(raw: string, key: string): string {
  if (key === '00') return zhePress(zhePress(raw, '0'), '0');
  if (raw === '10') return raw;
  if (key === '.') return raw.length > 1 || raw.includes('.') ? raw : `${raw || '0'}.`;
  const next = raw + key;
  return next.replace('.', '').length > 3 ? raw : next;
}

/**
 * The 折 a saving comes to, from the exact amounts: at most two decimals, `about` when rounded.
 * A figure of null is everything off (免费); null alone is nothing off.
 */
export function zheFigure(
  subtotal: bigint,
  saved: bigint,
): { figure: string | null; about: boolean } | null {
  if (saved <= 0n || subtotal <= 0n) return null;
  if (saved >= subtotal) return { figure: null, about: false };
  const left = (subtotal - saved) * 1000n;
  const rounded = (2n * left + subtotal) / (2n * subtotal);
  const h = rounded < 1n ? 1 : rounded > 999n ? 999 : Number(rounded);
  const figure = (h / 100).toFixed(2).replace(/\.?0+$/, '');
  return { figure, about: left % subtotal !== 0n };
}

/** What the calculator asks of it, with the page's own words. */
export function zheAdapter(strings: Record<string, string>) {
  const say = (key: string, value = '') => strings[key]!.replace('{value}', value);
  /** "8.5折", "原价"; a percentage 折 can't say stays "减33.3%". */
  const label = (off: bigint): string => {
    const raw = zheRaw(off);
    if (raw === null) return say('zhe.off', `${Number(off) / 1000}%`);
    const figure = zheShow(raw);
    return figure === null ? say('zhe.full') : say('line.zhe', figure);
  };
  return {
    /** The one-tap choices, shallow to deep, as percent off. */
    chips: [5, 10, 12, 15, 20, 25, 30, 40, 50, 70],
    off: zheOff,
    raw: zheRaw,
    show: (raw: string) => zheShow(raw) ?? say('zhe.full'),
    press: zhePress,
    label,
    /** "减44%", for a zh-Hans receipt switched to %. */
    minus: (percent: string) => say('zhe.off', percent),
    /** "5.6折", "约6.67折" or "免费": what the whole saving comes to. */
    saving(subtotal: bigint, saved: bigint): string {
      const found = zheFigure(subtotal, saved);
      if (!found) return say('zhe.full');
      if (found.figure === null) return say('zhe.free');
      const text = say('line.zhe', found.figure);
      return found.about ? say('zhe.about', text) : text;
    },
  };
}

export type Zhe = ReturnType<typeof zheAdapter>;
