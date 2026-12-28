// The calculator's state and what each action does. No DOM, no formatting, no money maths of its
// own: values are the strings the keypad builds, and every sum comes from the engine.

import {
  amountLimits,
  calculate,
  findOriginalPrice,
  findPercentOff,
  locate,
  MAX_DISCOUNTS,
  MAX_QUANTITY,
  PERCENT_LIMITS,
  pressKey,
  typedFromValue,
  typedValue,
  type CalcInput,
  type Deal,
  type Discount,
  type Key,
  type ReverseInput,
  type TypedLimits,
} from '../engine';
// From its own module: the barrel would not let it be shaken free.
import { canFindPercentOff } from '../engine/reverse';
import {
  countryFor,
  currencyOf,
  defaultTax,
  locateData,
  modeToAdd,
  provinces,
  superseded,
  type TaxMode,
} from '../components/places';
import { decimals } from '../components/format';
import { decodeShare } from './share';
import type { Zhe } from '../zhe/zhe';
import { clearCalculation, loadCalculation, loadPreferences, saveCalculation, savePreferences } from './storage';
import type { Preferences, Snapshot } from './types';

export type DealField = 'buy' | 'get' | 'percent' | 'count' | 'amount' | 'qty';
/** The value being edited. Discounts are "d" and their id. */
export type FieldId = 'price' | 'tax' | 'pay' | DealField | `d${number}`;

export interface DiscountLine {
  id: number;
  /** "zhe" is a percentage typed and shown as 折. */
  unit: 'percent' | 'amount' | 'zhe';
  raw: string;
}

export interface DealDraft {
  /** "none" is several items with no deal. */
  kind: 'buyGet' | 'setPrice' | 'none';
  buy: string;
  get: string;
  percent: string;
  count: string;
  amount: string;
}

export type Preset = 'bogo' | 'half' | 'three' | 'set' | 'other' | 'quantity';
export type SheetName = 'country' | 'province' | 'deals' | 'menu' | 'share' | 'language';
export type Find = 'percent' | 'price';

/** What working backwards produced, for the receipt and the line under the total. */
export type Found =
  | { kind: 'price'; price: bigint; pay: bigint; exact: boolean }
  | { kind: 'percent'; percent: bigint; amountOff: bigint; pay: bigint; exact: boolean }
  | { kind: 'tooHigh' }
  | { kind: 'impossible'; reason: 'any-price' | 'unreachable' | 'free' };

export const COUNT_LIMITS: TypedLimits = { decimals: 0, max: BigInt(MAX_QUANTITY) };
const UNDO_MS = 5000;
const NO_DEAL: DealDraft = { kind: 'none', buy: '1', get: '1', percent: '100', count: '2', amount: '' };

interface Receipt {
  price: string;
  qty: string;
  draft: DealDraft;
  discounts: DiscountLine[];
}

const emptyReceipt = (): Receipt => ({ price: '', qty: '1', draft: { ...NO_DEAL }, discounts: [] });

export class Calculator {
  ready = $state.raw(false);
  /** Counts restores, so a restored receipt is drawn as new paper and nothing seems to move. */
  generation = $state.raw(0);
  locale = $state.raw('en');
  country = $state.raw('US');
  currency = $state.raw('USD');
  province = $state.raw<string | null>(null);

  price = $state.raw('');
  qty = $state.raw('1');
  draft = $state.raw<DealDraft>({ ...NO_DEAL });
  discounts = $state.raw<DiscountLine[]>([]);
  taxMode = $state.raw<TaxMode>('off');
  taxRate = $state.raw('');

  active = $state.raw<FieldId>('price');
  /** "selected": the next digit replaces. "typing": it is added to the end. */
  entry = $state.raw<'selected' | 'typing'>('typing');
  /** A selected value shows in full ($80.00) unless it was selected by a chip ($80). */
  full = $state.raw(false);
  /** The total being typed over "You pay". null until it is touched. */
  payTyped = $state.raw<string | null>(null);
  findChoice = $state.raw<Find | null>(null);

  sheet = $state.raw<SheetName | null>(null);
  cleared = $state.raw(false);
  badPaste = $state.raw(false);
  /** A sheet was asked for and couldn't be fetched. */
  sheetFailed = $state.raw(false);

  /** Inside an article: nothing is read from the device, written to it or put in the address. */
  readonly embedded: boolean;
  /** The tax an embedded example came with, so "+ Tax" can bring the same kind back. */
  #linkTax: TaxMode | null = null;

  #nextId = 1;
  #saved: { receipt: Receipt; active: FieldId } | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #prefs: Preferences = {
    country: null,
    province: null,
    taxByCountry: {},
    visits: 0,
    installHintShown: false,
  };

  /** 折, on the zh-Hans page. */
  readonly zhe: Zhe | null;
  /** The page's language, which numbers follow. */
  readonly #lang: string;

  /** With a link, the embedded form, filled from the start. */
  constructor(link?: string, lang = 'en', zhe: Zhe | null = null) {
    this.zhe = zhe;
    this.#lang = lang;
    this.locale = lang;
    this.embedded = link !== undefined;
    if (link === undefined) return;
    this.openLink(`#${link}`);
    this.#linkTax = this.taxMode === 'off' ? null : this.taxMode;
    this.ready = true;
  }

  /**
   * Makes one change to the preferences, here and on the device. The device's copy is read again
   * first, so what another tab has saved meanwhile is kept.
   */
  #update(change: (prefs: Preferences) => void): void {
    change(this.#prefs);
    if (this.embedded) return;
    const saved = loadPreferences();
    change(saved);
    savePreferences(saved);
  }

  // ---------------------------------------------------------------- derived

  decimals = $derived(decimals(this.currency));
  /** In the deal editor, whose lines replace the receipt. */
  editingDeal = $derived(isDealField(this.active));
  hasDeal = $derived(this.draft.kind !== 'none');
  deal = $derived<Deal | null>(this.#deal());
  quantity = $derived(Math.max(1, Number(this.qty) || 1));

  discountValues = $derived<Discount[]>(
    this.discounts.map((d) =>
      d.unit === 'amount'
        ? { kind: 'amount', value: typedValue(d.raw, this.decimals) }
        : { kind: 'percent', value: d.unit === 'zhe' ? this.zhe!.off(d.raw) : typedValue(d.raw, 3) },
    ),
  );

  /** Whether the receipt speaks in 折: unless its first discount was switched to % or money. */
  folded = $derived.by(() => !!this.zhe && (this.discounts[0]?.unit ?? 'zhe') === 'zhe');

  /** The receipt as typed, before any working backwards. */
  typed = $derived<CalcInput>({
    price: typedValue(this.price, this.decimals),
    quantity: this.quantity,
    deal: this.deal,
    discounts: this.discountValues,
    tax: {
      mode: this.taxMode,
      rate: this.taxMode === 'off' ? 0n : typedValue(this.taxRate, 3),
    },
  });

  /** The engine's rule, not counting the empty "+ Discount" lines; and there has to be a price. */
  canFindPercent = $derived(
    this.typed.price > 0n &&
      canFindPercentOff({
        ...this.typed,
        discounts: this.typed.discounts.filter((_, i) => this.discounts[i]!.raw !== ''),
      }),
  );
  /** With everything free, no price can be worked out. */
  canFindPrice = $derived.by(() => {
    const result = findOriginalPrice(0n, this.#reverseInput(), this.decimals);
    return !(result.kind === 'impossible' && result.reason === 'any-price');
  });
  find = $derived<Find>(
    this.canFindPercent && (this.findChoice !== 'price' || !this.canFindPrice) ? 'percent' : 'price',
  );

  /** The typed total in minor units, once something has been typed. */
  wanted = $derived(
    this.active === 'pay' && this.payTyped ? typedValue(this.payTyped, this.decimals) : null,
  );
  found = $derived<Found | null>(this.#solve());

  /** The receipt on screen, including what was worked out. */
  input = $derived<CalcInput>(this.#apply(this.typed, this.found));
  result = $derived(calculate(this.input));
  pay = $derived(this.wanted ?? this.result.pay);

  // ---------------------------------------------------------------- start

  /** Runs once in the browser, after the server's empty receipt has been matched. */
  start(hash: string, languages: readonly string[], timeZone: string | undefined): void {
    this.locale = numberLocale(this.#lang, languages);
    this.#prefs = loadPreferences();
    this.#update((prefs) => (prefs.visits += 1));

    // Where the receipt was, when it is carried to another language's page (LanguageSheet).
    const at = /&at=([A-Z]{2})(?:\.([A-Z]{2}))?$/.exec(hash);
    if (at?.[2]) this.#prefs.province = at[2];
    const here = this.#here(languages, timeZone, at?.[1]);
    if (!this.openLink(hash, here)) {
      const last = loadCalculation();
      if (last) this.#load(this.#current(last));
      else this.#enter(here.country, here.currency);
    }
    this.ready = true;
  }

  #here(languages: readonly string[], timeZone: string | undefined, carried?: string) {
    const country = carried ?? this.#prefs.country;
    return locate(country ? { country } : null, timeZone, languages, locateData());
  }

  /** A rate that went out of date while the receipt was put away gives way to today's. */
  #current(last: Snapshot): Snapshot {
    const { tax } = last.input;
    if (tax.mode === 'off' || !tax.rate) return last;
    const rate = typedFromValue(tax.rate, 3);
    const saved = this.#prefs.taxByCountry[last.country];
    const chosen = saved?.typed && typedValue(saved.rate, 3) === tax.rate;
    const usual = defaultTax(last.country).rate;
    if (chosen || !usual || !superseded(last.country, rate)) return last;
    return { ...last, input: { ...last.input, tax: { ...tax, rate: typedValue(usual, 3) } } };
  }

  /** The rate to start from: the shopper's own, else the province's or the country's today. */
  #rateFor(country: string, province: string | null): string {
    const saved = this.#prefs.taxByCountry[country];
    if (saved?.rate && (saved.typed || !superseded(country, saved.rate))) return saved.rate;
    const chosen = country === 'CA' && provinces().find((p) => p.code === province)?.rate;
    return chosen || defaultTax(country).rate;
  }

  /** A shared link. Its country and tax are for this receipt only: preferences stay. */
  openLink(hash: string, here?: { country: string }): boolean {
    const shared = hash.length > 1 ? decodeShare(hash) : null;
    if (!shared) return false;
    const country = countryFor(shared.currency, here?.country ?? this.country);
    const province = country === 'CA' ? this.#prefs.province : null;
    this.#load({ country, province, ...shared });
    this.save();
    return true;
  }

  #load({ country, province, currency, input }: Snapshot): void {
    const places = decimals(currency);
    const text = (value: bigint, scale: number) => (value ? typedFromValue(value, scale) : '');
    this.country = country;
    this.currency = currency;
    this.province = province;
    this.price = text(input.price, places);
    this.qty = String(input.quantity);
    const { deal } = input;
    this.draft =
      deal?.kind === 'buyGet'
        ? {
            ...NO_DEAL,
            kind: 'buyGet',
            buy: String(deal.buy),
            get: String(deal.get),
            percent: text(deal.percent, 3),
          }
        : deal
          ? {
              ...NO_DEAL,
              kind: 'setPrice',
              count: String(deal.count),
              // "For 0" is a price; only an empty box means there is none yet.
              amount: typedFromValue(deal.amount, places),
            }
          : { ...NO_DEAL };
    this.discounts = input.discounts.map((d) => ({ id: this.#nextId++, ...this.line(d) }));
    this.taxMode = input.tax.mode;
    this.taxRate =
      input.tax.mode === 'off' ? this.#rateFor(country, province) : text(input.tax.rate, 3);
    this.#reset();
    this.generation += 1;
  }

  /** A discount as a line that can be typed in: a percentage in 折 where that can say it. */
  line({ kind, value }: Discount): Pick<DiscountLine, 'unit' | 'raw'> {
    const zhe = kind === 'percent' ? this.zhe?.raw(value) : null;
    return zhe
      ? { unit: 'zhe', raw: zhe }
      : { unit: kind, raw: typedFromValue(value, kind === 'percent' ? 3 : this.decimals) };
  }

  /** A country with its remembered or usual tax. */
  #enter(country: string, currency: string): void {
    this.country = country;
    this.currency = currency;
    this.province = country === 'CA' ? this.#prefs.province : null;
    this.taxMode = this.#prefs.taxByCountry[country]?.mode ?? defaultTax(country).mode;
    this.taxRate = this.#rateFor(country, this.province);
  }

  #reset(): void {
    this.active = 'price';
    this.entry = this.price ? 'selected' : 'typing';
    this.full = true;
    this.payTyped = null;
    this.findChoice = null;
    this.sheet = null;
    this.dismiss();
  }

  /** Keeps the receipt for an hour, as it reads on screen. */
  save(): void {
    if (this.embedded) return;
    // While a total is typed over "You pay", what leaving that field would keep.
    const input = this.found ? { ...this.typed, ...this.#committed(this.found) } : this.input;
    const nothing = !input.price && !input.deal && !input.discounts.some((d) => d.value);
    if (nothing) {
      clearCalculation();
      return;
    }
    saveCalculation({
      country: this.country,
      province: this.province,
      currency: this.currency,
      input: { ...input, discounts: input.discounts.filter((d) => d.value) },
    });
  }

  // ---------------------------------------------------------------- the field being edited

  raw(id: FieldId): string {
    if (id === 'price') return this.price;
    if (id === 'tax') return this.taxRate;
    if (id === 'pay') return this.payTyped ?? '';
    if (id === 'qty') return this.qty;
    if (isDealField(id)) return this.draft[id];
    return this.#discount(id)?.raw ?? '';
  }

  write(id: FieldId, value: string): void {
    if (id === 'price') this.price = value;
    else if (id === 'tax') {
      this.taxRate = value;
      this.#rememberTax(value);
    } else if (id === 'pay') this.payTyped = value;
    else if (id === 'qty') this.qty = value;
    else if (isDealField(id)) this.draft = { ...this.draft, [id]: value };
    else this.change(id, { raw: value });
  }

  /** Lines are replaced rather than changed, so the state needs no deep tracking. */
  change(id: FieldId, patch: Partial<DiscountLine>): void {
    this.discounts = this.discounts.map((d) => (`d${d.id}` === id ? { ...d, ...patch } : d));
  }

  limits(id: FieldId): TypedLimits {
    if (id === 'price' || id === 'pay' || id === 'amount') return amountLimits(this.currency);
    if (id === 'buy' || id === 'get' || id === 'count' || id === 'qty') return COUNT_LIMITS;
    if (id === 'tax' || id === 'percent') return PERCENT_LIMITS;
    return this.#discount(id)?.unit === 'amount' ? amountLimits(this.currency) : PERCENT_LIMITS;
  }

  #discount(id: FieldId): DiscountLine | undefined {
    return this.discounts.find((d) => `d${d.id}` === id);
  }

  /** The discount the chips act on: the one being edited, or the first while on Price. */
  chipTarget = $derived<DiscountLine | undefined>(
    this.active === 'price' ? this.discounts[0] : this.#discount(this.active),
  );

  /** The percentage the chips show as pressed, or -1. */
  chipOn = $derived.by(() => {
    const at = this.chipTarget ? this.discounts.indexOf(this.chipTarget) : -1;
    const value = this.discountValues[at];
    return value?.kind === 'percent' ? value.value : -1n;
  });

  // ---------------------------------------------------------------- actions

  /** `focused` is a move by keyboard or screen reader, which doesn't end the offer to undo. */
  activate(id: FieldId, focused = false): void {
    if (!focused) this.dismiss();
    if (id !== this.active) {
      this.#leave();
      this.active = id;
    }
    if (id === 'pay') {
      this.payTyped = null;
      this.entry = 'selected';
    } else {
      this.entry = this.raw(id) ? 'selected' : 'typing';
    }
    this.full = true;
  }

  /** Tidies the line being left: keeps what was worked out, drops what was never filled in. */
  #leave(): void {
    const id = this.active;
    if (id === 'pay') this.#commit();
    else if (id === 'tax') {
      if (this.taxMode === 'added' && !this.taxRate) this.taxMode = 'off';
    } else if (id[0] === 'd') {
      const line = this.#discount(id);
      if (line && !line.raw) this.discounts = this.discounts.filter((d) => d !== line);
    }
  }

  /** Puts the cursor on Price without tidying: for when the active line has just gone. */
  #toPrice(): void {
    this.active = 'price';
    this.entry = this.price ? 'selected' : 'typing';
    this.full = true;
    this.payTyped = null;
  }

  key(key: Key): void {
    this.dismiss();
    const id = this.active;
    const selected = this.entry === 'selected';
    const before = selected ? '' : this.raw(id);
    const next =
      this.#discount(id)?.unit === 'zhe'
        ? this.zhe!.press(before, key)
        : pressKey(before, key, this.limits(id));
    // A key that does nothing leaves a selected value alone.
    if (selected && next === '') return;
    this.write(id, next);
    this.entry = 'typing';
  }

  /** What ⌫ will do, for its spoken name. */
  deletes = $derived.by((): 'digit' | 'clear' | 'discount' | 'deal' | 'tax' => {
    const id = this.active;
    if (this.raw(id) === '') {
      if (id[0] === 'd') return 'discount';
      if (id === 'tax') return 'tax';
      if (isDealField(id)) return 'deal';
    }
    return this.entry === 'selected' ? 'clear' : 'digit';
  });

  delete(): void {
    this.dismiss();
    const id = this.active;
    const raw = this.raw(id);
    if (this.entry === 'selected') {
      this.write(id, '');
      this.entry = 'typing';
    } else if (raw !== '') {
      this.write(id, raw.slice(0, -1));
    } else if (id[0] === 'd') {
      const at = this.discounts.findIndex((d) => `d${d.id}` === id);
      this.discounts = this.discounts.toSpliced(at, 1);
      const above = this.discounts[at - 1];
      if (above) {
        this.active = `d${above.id}`;
        this.entry = above.raw ? 'selected' : 'typing';
        this.full = true;
      } else this.#toPrice();
    } else if (id === 'tax') this.setTaxMode('off');
    else if (isDealField(id)) this.removeDeal();
    else if (id === 'pay') this.#toPrice();
  }

  next(): void {
    this.dismiss();
    if (this.editingDeal) {
      const order: DealField[] =
        this.draft.kind === 'setPrice'
          ? ['count', 'amount', 'qty']
          : this.draft.kind === 'buyGet'
            ? ['buy', 'get', 'percent', 'qty']
            : ['qty'];
      this.activate(order[(order.indexOf(this.active as DealField) + 1) % order.length]!);
      return;
    }
    const current = this.active;
    const ids: FieldId[] = this.discounts.map((d) => `d${d.id}` as const);
    if (current === 'price' && !ids.length) return this.addDiscount();
    this.#leave();
    // Where Next goes from here: Price, each discount, tax, Price.
    const order: FieldId[] = ['price', ...ids];
    if (this.taxMode !== 'off') order.push('tax');
    const still = (id: FieldId) => id === 'price' || id === 'tax' || !!this.#discount(id);
    const at = order.indexOf(current);
    const to = (at < 0 ? undefined : order.slice(at + 1).find(still)) ?? 'price';
    this.active = to;
    this.entry = this.raw(to) ? 'selected' : 'typing';
    this.full = true;
    this.payTyped = null;
  }

  /** "% / $": switches the discount being edited between percent and amount (and 折). */
  toggleUnit(): void {
    const line = this.#discount(this.active);
    if (!line) return;
    this.dismiss();
    if (line.unit === 'zhe') {
      // Between 折 and % the value stays: 8折 is 20% off.
      const off = this.zhe!.off(line.raw);
      this.change(this.active, { unit: 'percent', raw: off ? typedFromValue(off, 3) : '' });
    } else if (line.unit === 'amount' && this.zhe) {
      const raw = line.raw ? (this.zhe.raw(typedValue(line.raw, 3)) ?? '') : '';
      this.change(this.active, { unit: 'zhe', raw });
    } else {
      this.change(this.active, { unit: line.unit === 'percent' ? 'amount' : 'percent' });
      const { decimals: places, max } = this.limits(this.active);
      const fraction = line.raw.split('.')[1] ?? '';
      const fits = fraction.length <= places && typedValue(line.raw, places) <= max;
      if (!fits) this.change(this.active, { raw: '' });
    }
    this.entry = this.raw(this.active) ? 'selected' : 'typing';
    this.full = true;
  }

  chip(percent: number): void {
    this.dismiss();
    if (this.active !== 'price' && this.active[0] !== 'd') return;
    const line = this.chipTarget;
    const onPrice = this.active === 'price';
    const value = BigInt(percent) * 1000n;
    // In 折 unless the line was switched to %.
    const set: Pick<DiscountLine, 'unit' | 'raw'> =
      line?.unit !== 'percent' && this.zhe
        ? { unit: 'zhe', raw: this.zhe.raw(value)! }
        : { unit: 'percent', raw: String(percent) };
    if (line && this.chipOn === value) {
      this.discounts = this.discounts.filter((d) => d !== line);
      if (!onPrice) this.#toPrice();
    } else if (line) this.change(`d${line.id}`, set);
    else this.discounts = [{ id: this.#nextId++, ...set }];

    if (this.active === 'price') {
      // Ready for the next item's price.
      if (this.price) {
        if (this.entry === 'typing') this.full = false;
        this.entry = 'selected';
      }
    } else this.entry = 'selected';
  }

  addDiscount(): void {
    this.dismiss();
    this.#leave();
    let line = this.discounts.find((d) => !d.raw);
    if (!line) {
      if (this.discounts.length >= MAX_DISCOUNTS) return this.#toPrice();
      line = { id: this.#nextId++, unit: this.zhe ? 'zhe' : 'percent', raw: '' };
      this.discounts = [...this.discounts, line];
    }
    this.active = `d${line.id}`;
    this.entry = 'typing';
    this.payTyped = null;
  }

  swap(i: number, j: number): void {
    this.dismiss();
    const [first, second] = [this.discounts[i], this.discounts[j]];
    if (!first || !second) return;
    this.discounts = this.discounts.with(i, second).with(j, first);
  }

  newReceipt(): void {
    this.dismiss();
    this.#leave();
    const receipt: Receipt = {
      price: this.price,
      qty: this.qty,
      draft: { ...this.draft },
      discounts: this.discounts.map((d) => ({ ...d })),
    };
    const nothing = !receipt.price && !receipt.discounts.length && receipt.draft.kind === 'none';
    if (nothing && receipt.qty === '1') return this.#toPrice();
    this.#saved = { receipt, active: this.active };
    this.#put(emptyReceipt());
    this.#toPrice();
    this.findChoice = null;
    this.cleared = true;
    this.#timer = setTimeout(() => this.dismiss(), UNDO_MS);
  }

  undo(): void {
    if (!this.#saved) return;
    this.#put(this.#saved.receipt);
    this.#toPrice();
    this.dismiss();
  }

  #put({ price, qty, draft, discounts }: Receipt): void {
    this.price = price;
    this.qty = qty;
    this.draft = draft;
    this.discounts = discounts;
  }

  /** Any key ends the offer to undo, and clears the paste message. */
  dismiss(): void {
    clearTimeout(this.#timer);
    this.cleared = false;
    this.badPaste = false;
    this.sheetFailed = false;
  }

  // ---------------------------------------------------------------- tax

  setTaxMode(mode: TaxMode): void {
    this.dismiss();
    this.taxMode = mode;
    this.#rememberTax();
    if (mode === 'off' && this.active === 'tax') this.#toPrice();
    else if (this.active === 'tax') {
      this.entry = this.taxRate ? 'selected' : 'typing';
      this.full = true;
    }
  }

  addTax(): void {
    this.dismiss();
    this.#leave();
    if (this.country === 'CA' && !this.province && !this.#rateFor('CA', null)) {
      this.sheet = 'province';
      return;
    }
    this.taxRate ||= this.#rateFor(this.country, this.province);
    this.#showTax(this.#linkTax ?? modeToAdd(this.country));
  }

  #showTax(mode: TaxMode): void {
    this.taxMode = mode;
    this.active = 'tax';
    this.entry = this.taxRate ? 'selected' : 'typing';
    this.full = true;
    this.payTyped = null;
    this.#rememberTax();
  }

  /** null is "Type my own rate". */
  setProvince(code: string | null): void {
    this.sheet = null;
    this.#leave();
    const chosen = provinces().find((p) => p.code === code);
    this.province = chosen?.code ?? null;
    this.#update((prefs) => (prefs.province = this.province));
    this.taxRate = chosen?.rate ?? '';
    // A rate typed earlier gives way to the province just chosen.
    this.#rememberTax('');
    this.#showTax('added');
  }

  /** The mode, and the rate only when the shopper has just changed it. */
  #rememberTax(typed?: string): void {
    const { country, taxMode: mode } = this;
    this.#update((prefs) => {
      const before = prefs.taxByCountry[country];
      prefs.taxByCountry[country] =
        typed === undefined
          ? { ...(before ?? { rate: '' }), mode }
          : { mode, rate: typed, ...(typed && { typed: true }) };
    });
  }

  // ---------------------------------------------------------------- country

  setCountry(country: string): void {
    this.dismiss();
    this.#leave();
    const currency = currencyOf(country);
    if (!currency) return;
    const before = this.decimals;
    const changed = country !== this.country;
    this.#update((prefs) => (prefs.country = country));
    if (changed) this.#enter(country, currency);
    else this.currency = currency;
    this.#refit(before, decimals(currency));
    this.#toPrice();
    this.sheet = country === 'CA' && (!this.province || !changed) ? 'province' : null;
  }

  /** Keeps typed amounts typeable in a currency with fewer decimals. */
  #refit(from: number, to: number): void {
    if (to >= from) return;
    const cut = (raw: string) => {
      const [whole = '', fraction = ''] = raw.split('.');
      return to && fraction ? `${whole}.${fraction.slice(0, to)}` : whole;
    };
    this.price = cut(this.price);
    this.draft = { ...this.draft, amount: cut(this.draft.amount) };
    this.discounts = this.discounts.map((d) => (d.unit === 'amount' ? { ...d, raw: cut(d.raw) } : d));
  }

  // ---------------------------------------------------------------- deals

  choose(preset: Preset): void {
    this.sheet = null;
    this.#leave();
    this.dismiss();
    const size = (draft: DealDraft) =>
      draft.kind === 'setPrice' ? Number(draft.count) : Number(draft.buy) + Number(draft.get);
    const items = (draft: DealDraft) => String(Math.max(this.quantity, size(draft)));
    const buyGet = (buy: string, get: string, percent: string): DealDraft => ({
      ...NO_DEAL,
      kind: 'buyGet',
      buy,
      get,
      percent,
    });
    if (preset === 'quantity') {
      this.draft = { ...NO_DEAL };
      this.qty = String(Math.max(2, this.quantity));
      this.#edit('qty');
    } else if (preset === 'set') {
      this.draft = { ...NO_DEAL, kind: 'setPrice' };
      this.qty = items(this.draft);
      this.#edit('amount');
    } else if (preset === 'other') {
      this.draft = buyGet('2', '1', '100');
      this.qty = items(this.draft);
      this.#edit('buy');
    } else {
      this.draft =
        preset === 'bogo'
          ? buyGet('1', '1', '100')
          : preset === 'half'
            ? buyGet('1', '1', '50')
            : buyGet('2', '1', '100');
      this.qty = items(this.draft);
      this.#toPrice();
    }
  }

  #edit(field: DealField): void {
    this.active = field;
    this.entry = this.raw(field) ? 'selected' : 'typing';
    this.full = true;
    this.payTyped = null;
  }

  /** Opens the editor for the deal on the receipt, or for the number of items. */
  editDeal(field?: DealField): void {
    this.dismiss();
    this.#leave();
    this.#edit(field ?? (this.draft.kind === 'setPrice' ? 'amount' : this.hasDeal ? 'buy' : 'qty'));
  }

  setDealKind(kind: 'buyGet' | 'setPrice'): void {
    if (this.draft.kind === kind) return;
    this.draft = { ...this.draft, kind };
    this.#edit(kind === 'setPrice' ? 'amount' : 'buy');
  }

  done(): void {
    this.qty = String(this.quantity);
    this.#toPrice();
  }

  removeDeal(): void {
    this.draft = { ...NO_DEAL };
    this.qty = '1';
    this.#toPrice();
  }

  // ---------------------------------------------------------------- working backwards

  #deal(): Deal | null {
    const { kind, buy, get, percent, count, amount } = this.draft;
    if (kind === 'buyGet') {
      return { kind, buy: Number(buy) || 1, get: Number(get) || 1, percent: typedValue(percent, 3) };
    }
    // Without a price for the set there is no deal yet, rather than free items.
    if (kind === 'setPrice' && amount !== '') {
      return { kind, count: Number(count) || 1, amount: typedValue(amount, this.decimals) };
    }
    return null;
  }

  #reverseInput(): ReverseInput {
    const { quantity, deal, discounts, tax } = this.typed;
    return { quantity, deal, discounts, tax };
  }

  #solve(): Found | null {
    const pay = this.wanted;
    if (pay === null) return null;
    if (this.find === 'percent') {
      const subtotal = this.typed.price * BigInt(this.quantity);
      const off = findPercentOff(subtotal, pay, this.typed.tax);
      if (off.kind === 'tooHigh') return { kind: 'tooHigh' };
      const { percent, amountOff, exact } = off;
      return { kind: 'percent', percent, amountOff, pay: off.pay, exact };
    }
    if (!this.canFindPrice) return { kind: 'impossible', reason: 'free' };
    const original = findOriginalPrice(pay, this.#reverseInput(), this.decimals);
    return original.kind === 'impossible' ? original : { ...original, kind: 'price' };
  }

  #apply(typed: CalcInput, found: Found | null): CalcInput {
    if (found?.kind === 'price') return { ...typed, price: found.price };
    if (found?.kind === 'percent') {
      // The exact money amount; the percentage beside it is rounded.
      return { ...typed, discounts: [{ kind: 'amount', value: found.amountOff }] };
    }
    if (found?.kind === 'tooHigh') return { ...typed, discounts: [] };
    return typed;
  }

  /** What a worked-out value becomes once it is kept: nothing changes if there is none. */
  #committed(found: Found): Partial<CalcInput> {
    if (found.kind === 'price') return { price: found.price };
    if (found.kind !== 'percent') return {};
    if (!found.amountOff) return { discounts: [] };
    // Keep the percentage only if it takes off exactly the same money.
    const percent: Discount = { kind: 'percent', value: found.percent };
    const tried = calculate({ ...this.typed, discounts: [percent] });
    const same = tried.lines[0]?.saving === found.amountOff;
    return { discounts: [same ? percent : { kind: 'amount', value: found.amountOff }] };
  }

  /** Makes what was worked out an ordinary value. */
  #commit(): void {
    const kept = this.found ? this.#committed(this.found) : {};
    this.payTyped = null;
    if (kept.price !== undefined) {
      this.price = kept.price ? typedFromValue(kept.price, this.decimals) : '';
    }
    if (kept.discounts) {
      const id = this.discounts[0]?.id;
      this.discounts = kept.discounts.map((d) => ({ id: id ?? this.#nextId++, ...this.line(d) }));
    }
  }

  setFind(find: Find): void {
    this.dismiss();
    this.findChoice = find;
  }

  /** Makes a worked-out value ordinary and selects it. */
  take(id: 'price' | 'discount'): void {
    this.#commit();
    const first = this.discounts[0];
    this.#toPrice();
    if (id === 'discount' && first) this.activate(`d${first.id}`);
  }

  // ---------------------------------------------------------------- install hint

  /** From the second visit, once, above an empty receipt. */
  get mayHint(): boolean {
    return this.ready && this.#prefs.visits >= 2 && !this.#prefs.installHintShown;
  }

  hintSeen(): void {
    this.#update((prefs) => (prefs.installHintShown = true));
  }
}

function isDealField(id: FieldId): id is DealField {
  return (
    id === 'buy' || id === 'get' || id === 'percent' || id === 'count' || id === 'amount' || id === 'qty'
  );
}

/**
 * The visitor's own tag for the page's language (fr-CA, de-CH, en-IN), else the language's own. On
 * the English page, someone whose first language there is no page for keeps their own formats.
 */
function numberLocale(lang: string, languages: readonly string[]): string {
  const primary = (tag: string) => tag.split('-')[0]!.toLowerCase();
  const own = languages.find(
    (tag) => primary(tag) === primary(lang) && !/-(hant|tw|hk|mo)\b/i.test(lang === 'zh-Hans' ? tag : ''),
  );
  const [first = ''] = languages;
  const other = lang === 'en' && !/^(es|pt|fr|de|hi|ja|zh|ar)\b/i.test(first) ? first : '';
  for (const tag of [own, other, lang]) {
    try {
      // Latin digits, so amounts, typed values and the keys always match.
      if (tag && Intl.NumberFormat.supportedLocalesOf(tag).length) {
        return new Intl.Locale(tag, { numberingSystem: 'latn' }).toString();
      }
    } catch {
      // Not a language tag.
    }
  }
  return lang;
}
