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

/** A number with its currency sign after it, as a translator writes an amount. */
const AMOUNT = /([+−-]?)(\d(?:[\d.,]*\d)?)([ \u00a0\u202f]?)(US\$|CA\$|R\$|E£|[$£€])/g;

/**
 * Right-to-left pages: each amount is marked as the calculator's are, so it reads the same in a
 * sentence and in an example, and "US$" keeps its order. Translators type the amount and no marks.
 */
function marked(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(AMOUNT, '\u2067\u200f\u200e$1$2$3\u2066$4\u2069\u2069');
  }
  if (Array.isArray(value)) return value.map(marked);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, marked(inner)]));
  }
  return value;
}

export function words<T>(file: PageName | 'common', lang: string): T {
  const found = files[`./${file}/${lang}.json`];
  if (!found) throw new Error(`Missing src/content/${file}/${lang}.json`);
  return (language(lang).dir === 'rtl' ? marked(found) : found) as T;
}
