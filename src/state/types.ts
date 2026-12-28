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
  /** `rate` is a decimal string such as "8.25". */
  taxByCountry: Record<string, { mode: 'added' | 'included' | 'off'; rate: string }>;
  visits: number;
  installHintShown: boolean;
}
