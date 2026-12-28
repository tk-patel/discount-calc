// The one place for facts about the site. Anything the owner has not decided is null,
// and every user of it must leave the matching tag or link out.
import tokens from './styles/tokens.css?raw';

/** Working title: the owner has not chosen a name. */
export const SITE_NAME = 'Discount Calculator';

export const SITE_DESCRIPTION =
  'See what you will actually pay after discounts and tax. No ads, no account, no sign-up.';

/** Set PUBLIC_SITE_URL at build time (astro.config.mjs passes it to `site`). Undecided: null. */
export const SITE_URL: URL | null = import.meta.env.SITE ? new URL(import.meta.env.SITE) : null;

/** Feedback email address. Undecided: null, and no feedback link is shown. */
export const FEEDBACK_EMAIL: string | null = null;

/** Pages that search engines may list. /dev/ and the 404 page stay out. */
export const PUBLIC_PATHS = [
  '/',
  '/help/',
  '/stacked-discounts/',
  '/sales-tax/',
  '/bogo/',
  '/privacy/',
];

export function absoluteUrl(path: string): string | null {
  return SITE_URL ? new URL(path, SITE_URL).href : null;
}

// --till is the colour behind the browser chrome. tokens.css lists light first, then dark.
const till = [...tokens.matchAll(/--till:\s*(#[0-9a-f]{6})/gi)].map((match) => match[1]);
export const THEME_COLOR = { light: till[0], dark: till[1] };
