// Every visible string. Whole sentences with {placeholders}; never built from pieces.
// The page's own language travels in it as a data block (layouts/Strings.astro), not in the script.
import type en from './en.json';

export type Key =
  | keyof typeof en
  // Only in zh-Hans.json, for 折.
  | 'line.zhe'
  | 'line.zheExtra'
  | 'line.zheFound'
  | 'zhe.unit'
  | 'zhe.full'
  | 'zhe.free'
  | 'zhe.about'
  | 'zhe.off'
  | 'zhe.find'
  | 'zhe.field'
  // Added by the build (i18n/page-strings.ts).
  | 'lang'
  | 'path.help'
  | 'path.privacy'
  | 'path.helpIn'
  | 'path.privacyIn';

export type Strings = Record<string, string>;
type Params = Record<string, string | number>;
let strings: Strings = {};

export function useStrings(table: Strings): void {
  strings = table;
}

/** The page's data block, in the browser. */
export const pageStrings = (): Strings =>
  JSON.parse(document.getElementById('strings')!.textContent!) as Strings;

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
