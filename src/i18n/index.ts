// Every visible string. Whole sentences with {placeholders}; never built from pieces.
import en from './en.json';

export type Key = keyof typeof en;
const strings: Record<string, string> = { ...en };

/** The sheets' own strings, which arrive with them (scripts/split-strings.mjs). */
export function addStrings(more: Record<string, string>): void {
  Object.assign(strings, more);
}
type Params = Record<string, string | number>;

export function t(key: Key, params: Params = {}): string {
  return strings[key]!.replace(/\{(\w+)\}/g, (all, name: string) =>
    name in params ? String(params[name]) : all,
  );
}

/** The text before and after one placeholder, for putting an element where it stands. */
export function around(key: Key, name = 'value', params: Params = {}): [string, string] {
  const [before = '', after = ''] = t(key, params).split(`{${name}}`);
  return [before, after];
}
