// The one list of languages (languages.json) and what follows from it: every page, link, redirect,
// sitemap entry and offline list is made from this.
import list from './languages.json';

export interface Language {
  code: string;
  /** In the language itself. */
  name: string;
  dir: 'ltr' | 'rtl';
  /** The calculator's address. Other pages of the language sit under it. */
  path: string;
}

export const LANGUAGES: Language[] = list.map((entry) => ({
  code: entry.code,
  name: entry.name,
  dir: entry.dir === 'rtl' ? 'rtl' : 'ltr',
  path: entry.code === 'en' ? '/' : `/${entry.code.toLowerCase()}/`,
}));

export const language = (code: string): Language => {
  const found = LANGUAGES.find((entry) => entry.code === code);
  if (!found) throw new Error(`No such language: ${code}`);
  return found;
};
