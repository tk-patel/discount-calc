// Pasted 折. It arrives with the other paste readers (components/Sheets.svelte), and like zhe.ts it
// imports nothing, so neither splits the other.

/** "85折", "8.5折" or "8折5", as the keys would have typed it. */
export function zheParse(text: string): string | null {
  const clean = text.normalize('NFKC').trim();
  // One 折 at most, and no shorthand that starts like 原价.
  if (clean.indexOf('折') !== clean.lastIndexOf('折') || /^10\d/.test(clean)) return null;
  const raw = clean
    .replace(/\s*折$/, '')
    .replace('折', '.')
    .replace(/^10(\.0{1,2})?$/, '10');
  return raw === '10' || /^\d(\.?\d{1,2})?$/.test(raw) ? raw : null;
}

