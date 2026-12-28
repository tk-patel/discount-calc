// PLAN.md section 6: saved choice, then device time zone, then browser language region, then
// US dollars. No permission prompt and no IP lookup.

export interface LocateData {
  /** IANA time zone to country code, e.g. "Europe/London": "GB". */
  timezones: Readonly<Record<string, string>>;
  /** Country code to currency code, for every country the app knows. */
  currencies: Readonly<Record<string, string>>;
}

export interface Place {
  country: string;
  currency: string;
}

export interface Located extends Place {
  source: 'saved' | 'timezone' | 'language' | 'default';
}

/** `saved` comes from storage, so it is checked rather than trusted. */
export function locate(
  saved: { country?: unknown; currency?: unknown } | null | undefined,
  timeZone: string | undefined,
  languages: readonly string[],
  { timezones, currencies }: LocateData,
): Located {
  const lookup = (table: Readonly<Record<string, string>>, key: string) =>
    Object.hasOwn(table, key) ? table[key] : undefined;
  const place = (country: string | undefined, source: Located['source'], chosen?: unknown) => {
    if (!country || !/^[A-Z]{2}$/.test(country)) return undefined;
    const valid = typeof chosen === 'string' && /^[A-Z]{3}$/.test(chosen);
    const currency = valid ? chosen : lookup(currencies, country);
    return currency ? { country, currency, source } : undefined;
  };

  const fromSaved =
    typeof saved?.country === 'string'
      ? place(saved.country, 'saved', saved.currency)
      : undefined;
  if (fromSaved) return fromSaved;

  const fromZone = timeZone ? place(lookup(timezones, timeZone), 'timezone') : undefined;
  if (fromZone) return fromZone;

  for (const language of languages) {
    const fromLanguage = place(regionOf(language), 'language');
    if (fromLanguage) return fromLanguage;
  }
  return { country: 'US', currency: 'USD', source: 'default' };
}

/** "en-GB" is in "GB". A language with no region says nothing about where the shop is. */
function regionOf(language: string): string | undefined {
  try {
    return new Intl.Locale(language).region;
  } catch {
    return undefined;
  }
}
