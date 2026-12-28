// Which tax rates hold today, when countries.json already knows about a change.

export interface Rates {
  /** A percentage as written in the data, e.g. "8.875". Read it with parsePercent in "en". */
  standardRate: string | null;
  reducedRates: readonly string[];
  sourceUrl: string | null;
  checkedOn: string | null;
}

export interface RatedEntry extends Rates {
  /** Ascending by `from`. Each item replaces the rates from that date on. */
  scheduled?: readonly (Rates & { from: string })[];
}

/** The rates in force on `localDate` ("YYYY-MM-DD", the device's own date). */
export function ratesOn(entry: RatedEntry, localDate: string): Rates {
  const changed = entry.scheduled?.findLast((item) => item.from <= localDate);
  const { standardRate, reducedRates, sourceUrl, checkedOn } = changed ?? entry;
  return { standardRate, reducedRates, sourceUrl, checkedOn };
}
