// Build time only: the strings one page carries.
import { hasPage, pagePath } from '../content/pages';
import type { Strings } from './index';
import { TABLES } from './tables';

export function pageStrings(lang: string): Strings {
  const table = { ...TABLES[lang]! };
  // Only the head and the manifest show these.
  delete table['app.description'];
  delete table['app.shortName'];
  for (const page of ['help', 'privacy'] as const) {
    table[`path.${page}`] = pagePath(page, lang);
    // A page not yet written in this language is marked as the English one.
    table[`path.${page}In`] = lang === 'en' || hasPage(page, lang) ? '' : 'English';
  }
  table.lang = lang;
  return table;
}
