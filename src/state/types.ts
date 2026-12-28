import type { CalcInput } from '../engine';

export interface Snapshot {
  country: string;
  province: string | null;
  currency: string;
  input: CalcInput;
}

export interface Preferences {
  country: string | null;
  province: string | null;
  /**
   * `rate` is a decimal string such as "8.25", or "" for the usual one. `typed` marks a rate the
   * shopper entered; earlier versions also stored rates that came from the data.
   */
  taxByCountry: Record<string, { mode: 'added' | 'included' | 'off'; rate: string; typed?: boolean }>;
  visits: number;
  installHintShown: boolean;
}
