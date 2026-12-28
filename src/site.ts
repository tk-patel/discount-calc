// The one place for facts about the site. Anything the owner has not decided is null,
// and every user of it must leave the matching tag or link out.
import en from './i18n/en.json';
import { language } from './i18n/languages';
import tokens from './styles/tokens.css?raw';

/** Working title: the owner has not chosen a name. */
export const SITE_NAME = 'Discount Calculator';

export const SITE_DESCRIPTION = en['app.description'];

/**
 * The site's name in another language: that language's words for "discount calculator", with the
 * name in front once it is something other than those words.
 */
export function localName(words: string): string {
  return SITE_NAME.toLowerCase() === en['app.name'].toLowerCase() ? words : `${SITE_NAME} · ${words}`;
}

/** Set PUBLIC_SITE_URL at build time (astro.config.mjs passes it to `site`). Undecided: null. */
export const SITE_URL: URL | null = import.meta.env.SITE ? new URL(import.meta.env.SITE) : null;

/** Feedback email address. Undecided: null, and no feedback link is shown. */
export const FEEDBACK_EMAIL: string | null = null;

/** hreflang for a page that exists in these languages; x-default is the English one. */
export function alternates(codes: string[], page = ''): [string, string][] {
  if (codes.length < 2) return [];
  const list = codes.map((code): [string, string] => [code, `${language(code).path}${page}`]);
  return [...list, ['x-default', `/${page}`]];
}

export function absoluteUrl(path: string): string | null {
  return SITE_URL ? new URL(path, SITE_URL).href : null;
}

// --till is the colour behind the browser chrome. tokens.css lists light first, then dark.
const till = [...tokens.matchAll(/--till:\s*(#[0-9a-f]{6})/gi)].map((match) => match[1]);
export const THEME_COLOR = { light: till[0], dark: till[1] };
