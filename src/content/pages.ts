// The text pages, one file of words per page and language (README.md). A language's page exists only
// when its file and that language's common.json do; until then links go to the English page.
import { language, LANGUAGES } from '../i18n/languages';

export const PAGE_NAMES = ['help', 'stacked-discounts', 'sales-tax', 'bogo', 'privacy', '404'] as const;
export type PageName = (typeof PAGE_NAMES)[number];

const files = import.meta.glob<Record<string, unknown>>('./*/*.json', { eager: true, import: 'default' });

export const hasPage = (page: PageName, lang: string): boolean =>
  `./${page}/${lang}.json` in files && `./common/${lang}.json` in files;

/** The language a link to this page leads to: the one asked for, or English. */
export const linkLang = (page: PageName, lang: string): string => (hasPage(page, lang) ? lang : 'en');

export const pagePath = (page: PageName, lang: string): string =>
  `${language(linkLang(page, lang)).path}${page}/`;

/** The languages a page is written in, for hreflang and the sitemap. */
export const pageLangs = (page: PageName): string[] =>
  LANGUAGES.map((entry) => entry.code).filter((code) => hasPage(page, code));

export function words<T>(file: PageName | 'common', lang: string): T {
  const found = files[`./${file}/${lang}.json`];
  if (!found) throw new Error(`Missing src/content/${file}/${lang}.json`);
  return found as T;
}
