// The engine's public API. Money is a bigint of minor units; percentages are a bigint of
// thousandths of a percent (30% is 30000n).

/** Limits, currency decimals and locale formatting that never goes through a float. */
export {
  currencyDecimals,
  currencySymbol,
  decimalSeparator,
  divRound,
  formatMoney,
  formatMoneyParts,
  formatPercent,
  formatRate,
  HUNDRED_PERCENT,
  MAX_DISCOUNTS,
  MAX_QUANTITY,
  maxAmount,
  MINUS,
  toDecimalString,
  type MoneyFormat,
} from './money';

/** The receipt: every line, tax, totals, true percent and price per item. */
export {
  calculate,
  swapChangesTotal,
  type CalcInput,
  type Deal,
  type Discount,
  type Line,
  type Result,
  type Tax,
} from './calculate';

/** Working backwards from a typed total. */
export {
  canFindPercentOff,
  findOriginalPrice,
  findPercentOff,
  type OriginalPrice,
  type PercentOff,
  type ReverseInput,
} from './reverse';

/** Pasted or hardware-typed text to a value; null when it can't be read safely. */
export { parseAmount, parsePercent, type AmountContext } from './parse';

/** Keypad entry of literal digits. */
export {
  amountLimits,
  formatTyped,
  PERCENT_LIMITS,
  pressKey,
  typedFromValue,
  typedValue,
  type Key,
  type TypedLimits,
} from './typing';

/** The tax rates in force on a given day. */
export { ratesOn, type RatedEntry, type Rates } from './rates';

/** First guess at country and currency. */
export { locate, type LocateData, type Located, type Place } from './locate';
