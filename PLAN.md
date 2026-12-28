# Discount Calculator: Product and Build Plan

Last updated: 2026-12-28. Status is tracked in [PROGRESS.md](PROGRESS.md).

**Who reads this**
- **Design agent (Opus):** sections 1–6, then the brief in section 10.
- **Coding agent:** all of it. Section 5 (maths) and section 8 (budgets) are contracts, not suggestions.
- If the design and this plan disagree on behaviour, this plan wins. On appearance, the design wins.

---

## 1. The product in one paragraph

A shopper is holding an item with one hand and a phone in the other. The sign says "30% off, extra 20% at the till". They want one number: **what will I actually pay?** They open a web page, type the price, tap 30%, and the answer is already there. No download, account, ad, popup or Calculate button. It works in any currency, with tax added or included, and without signal once it has been opened.

**The bar:** price + common discount in **one tap after typing the price**. "$80, 30% off" is three taps in total: `8` `0` `30%`.

### Rules for every decision
1. The answer is always on screen, and always live.
2. The common case never pays for the rare case. Extra power appears only when asked for.
3. Never ask for something we can work out or remember.
4. Never show a number we can't explain. Every total is broken down line by line.
5. Never guess silently. A guessed tax rate or currency is visible and one tap to change.
6. No ads, tracking, cookies banner or sign-up. This is a feature, and rivals fail on it.

---

## 2. What the research found

| Finding | What we do about it |
|---|---|
| **Ads are the main complaint about existing apps.** Reviews of a 4.7★ app with 3K ratings describe an ad on every open, and again after switching away for seconds. [App Store](https://apps.apple.com/us/app/discount-calculator-sale-amt/id1143972266), [Saver Calc reviews](https://justuseapp.com/en/app/473404571/discount-calculator-off-app/reviews) | No ads, ever. Reopening restores your calculation instantly. |
| **Web calculators are slow to use.** [Calculator.net](https://www.calculator.net/discount-calculator.html) needs a Calculate button and has small form fields. [Omni](https://www.omnicalculator.com/finance/discount) puts 10 discount types behind a dropdown. | Live result, big keypad, one-tap percentages, no "type" question up front. |
| **People add stacked discounts together.** Shoppers often read a double discount as 45% off when it is really 40%. [Chen & Rao 2007, summary](https://phys.org/news/2007-09-discounts-consumers.html) | Always show the true combined percentage: "30% + 20% = **44% off**, not 50%". |
| **Multi-buy deals sound bigger than they are.** "Buy one, get one 50% off" is really 25% off the pair. Retailers say shoppers love them ([RetailWire comment](https://retailwire.com/discussion/are-consumers-stumped-by-percent-off-promos/)). We found no study measuring how often people misjudge them. | Deals show the true % off and the price per item. |
| **Tax works in two opposite ways.** EU law defines the selling price as including VAT ([98/6/EC](https://eur-lex.europa.eu/eli/dir/1998/0006)). Japan requires tax-inclusive totals ([Time Out](https://timeout.com/tokyo/news/price-tags-in-japan-must-state-final-price-including-sales-tax-starting-april-1-032921)). US prices normally exclude tax. | Tax has three states: **added**, **included**, **off**. The default depends on country. |
| **US tax can't be guessed from the state.** Local rates vary widely: Colorado's state rate is 2.9%, with local rates up to 9.1% on top. [Tax Foundation, mid-2026](https://taxfoundation.org/data/all/state/2026-sales-tax-rates-midyear/) | Don't pre-fill a US rate. Ask once, then remember it. |
| **Tax rates change constantly.** Russia moved to 22% in January 2026 ([tracker](https://vatinfo.org/vat-rate-changes)). Japan's food rate is set to fall from 8% to 1% in April 2027 ([Nation](https://www.nationthailand.com/news/40074636)). | Rates live in one data file with a source and a checked-on date. Users can always override. |
| **"8折" means pay 80%, not 80% off.** [Du Chinese](https://duchinese.net/blog/2019/12/15/79-discounts-in-chinese/) | Chinese locales get a 折 input mode (v1.1). |
| **Apple's decimal key is unreliable.** A developer reports that since iOS 26.2, `type="number"` inserts "." for German users who press ",". [Apple forum](https://developer.apple.com/forums/thread/818268) | Our own keypad. Never `type="number"`. |
| **Safari deletes saved site data** after 7 days without interaction. Home Screen web apps are exempt. [WebKit](https://webkit.org/tracking-prevention/) | Saved settings are a convenience, never a requirement. Offer "Add to Home Screen" quietly. |
| **Cash totals get rounded** in many countries, e.g. to 0.05 in Canada and Australia, 1.00 in Sweden and Norway. [Shopify](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/cash-rounding-on-pos) | Optional "Cash" line (v1.1). |

**Where we win:** no single feature here is unique. Rivals already have stacking, tax, reverse maths or multi-buy. What we did not find is all of it on one screen, with live results, no ads, no install, and correct behaviour in every country. That combination is the product.

*Limits of this research:* desk research plus a hands-on look at two web calculators, not user interviews. Phase 6 includes testing with real people.

---

## 3. The core idea: a receipt you can edit

Most calculators have a form and, separately, a result. We merge them. The screen **is** a receipt, and every line can be tapped and changed.

```
┌─────────────────────────────┐
│ US $                      ⋯ │  country/currency · menu
│                             │
│ You pay                     │
│ $48.50                      │  the hero, always visible
│ You save $35.20 · 44% off   │
├─────────────────────────────┤
│ Price                $80.00 │  ← tap any line to edit it
│ 30% off             −$24.00 │
│ Extra 20% off       −$11.20 │
│ Tax 8.25%            +$3.70 │
│ + Discount    + Deal        │
├─────────────────────────────┤
│ 10% 20% 25% 30% 40% 50% 70% │  one-tap discounts, scrolls sideways
│   1      2      3      ⌫    │
│   4      5      6     % / $ │
│   7      8      9     Next  │
│   .      0      00    New   │
└─────────────────────────────┘
```

Inputs, breakdown and explanation become one thing, so there is less to learn and less to draw. The layout above shows structure only; the visual design is open.

### How it behaves
- **Opens ready to type.** Price is active and the keypad is showing. No tap needed to begin.
- **Percent chips always work, even while Price is active.** This is what removes a step. A chip sets the first discount, replaces the discount line being edited, or toggles off when tapped again. It never adds a second discount; only `+ Discount` does.
- **Custom percentages:** tap the discount line (or `Next`) and type. `% / $` switches that line between percent and a fixed amount.
- **Tapping a filled line selects it whole.** The next digit replaces the value.
- **Checking several items in one sale:** tap Price and type the next price. Discounts and tax stay.
- **`New`** clears price, discounts and deal. It keeps country and tax. An Undo appears for 5 seconds.
- **Digits are literal.** `7 9 . 9 9` is 79.99. We don't shift digits in from the cents side.
- **Decimal key** shows the local separator, and disappears for currencies with no decimals (¥, ₩).
- **Returning within an hour** restores the calculation. After that it starts clean, with country and tax remembered.
- **Desktop:** same single column, centred. Full physical keyboard support, including `%`, `Enter`, `Tab`, `Backspace` and paste ("$1,299.00" and "1.299,00 €" both parse).

### Working backwards
Tap **You pay** and type a number. A small switch says what to find:

| Switch | Question answered | Example |
|---|---|---|
| **Find % off** (default when a price exists) | "Was 80, now 52. How good is that?" | 35% off |
| **Find original price** | "It's 52 after 35% off. What was it?" | $80.00 |
| **Find original price**, with tax on | "I have $100. What tag price can I afford at 30% off?" | $131.97 |

The computed line is marked with `=`. If more than one discount exists, only "Find original price" is offered.

---

## 4. Features

### v1.0: launch
| # | Feature | Detail |
|---|---|---|
| F1 | Price → live result | Updates on every key |
| F2 | Percent or fixed-amount discount | Chips: 5 10 15 20 25 30 40 50 60 70 75 80 90, opening scrolled so 10–50 are in view |
| F3 | Stacked discounts | Up to 5 lines, applied top to bottom. Shows true combined % |
| F4 | Change discount order | Shown only when there are 2+ lines and swapping changes the total, e.g. $10 off and 20% off |
| F5 | Tax: added / included / off | Shows price with tax, without tax, and the tax itself. Rate remembered per country |
| F6 | Reverse calculation | Section 3 |
| F7 | Deals and quantity | Buy X get Y at Z% off, and N for a fixed price. Presets: BOGO free, BOGO 50%, 3 for 2, 2 for $__ . Shows price per item and true % off |
| F8 | Every country and currency | Correct symbol, separators, grouping (1,23,456) and decimals (0, 2 or 3) |
| F9 | Canada by province | One combined rate per province |
| F10 | Share | Link that reopens the same calculation, or copies a text receipt |
| F11 | Offline and installable | Works fully without signal after first visit |
| F12 | Light and dark | Follows the system |

### v1.1: soon after
- **Compare A vs B:** two offers side by side, clear winner. "30% off or $25 off?"
- **Basket:** keep items as you shop, with a running total.
- **Languages:** Spanish, Portuguese (BR), French, German, Hindi, Japanese, Simplified Chinese, Arabic. Each checked by a native speaker.
- **折 mode** for Chinese locales. Ships with Chinese.
- **Cash rounding line** for countries that use it.
- **Manufacturer coupons (US):** some states tax the full price before the coupon ([New York](https://www.tax.ny.gov/pubs_and_bulls/tg_bulletins/st/coupons_and_food_stamps.htm)). A per-line "taxed before coupon" switch.

### Later, only if people ask
"What's that in my currency?" for travellers (needs daily rates), scanning a price tag by camera.

### Never
Accounts, ads, popups, price tracking, coupon feeds, location permission, tips and bill splitting, "rate us" prompts. Each one makes the main job slower.

---

## 5. Calculation rules (contract)

### Numbers
- **No floating-point money.** Store amounts as whole minor units (cents) using `BigInt`. Store percentages as whole thousandths of a percent: 8.875% → `8875n`. Quebec's 14.975% is why three decimals are needed.
- Rounding is **half up, to the currency's smallest unit, after every line**. This guarantees the visible receipt always adds up. Shops may round differently, so a real till can differ by a cent. Say so in the help page.
- Limits: price up to 999,999,999.99; percent 0–100; tax 0–100.

### Order of operations
1. Subtotal = price × quantity
2. Deal saving
3. Discount lines, top to bottom, each on what remains
4. Tax

### Formulas
- Percent line: `round(remaining × p / 100)`
- Fixed line: `min(amount, remaining)`. The total never goes below zero
- Buy X get Y at Z% off: `floor(qty / (X+Y)) × Y × round(price × Z / 100)`
- N for amount P: `floor(qty / N) × max(0, N × price − P)`. If the "deal" costs more than normal price, say "No saving with this deal"
- Tax **added**: `tax = round(net × r / 100)`, `pay = net + tax`
- Tax **included**: `tax = round(pay × r / (100 + r))`, `without tax = pay − tax`
- **You save** = subtotal before discounts − total after discounts, **both before added tax**. True % off = that saving ÷ subtotal

### Reverse
- Search for the whole-cent answer whose forward calculation gives exactly the typed total.
- Some totals are impossible: no whole-cent price gives $100.05 at 8.25% tax. Then use the nearest answer and show `≈`.
- "Find % off" keeps the exact money amount and shows the percent to at most 1 decimal.
- If the typed total is above the price, say "That's more than the original price". Never show a negative discount.
- With 100% off, the original price can't be found. Disable that option.

### Test vectors
All computed with exact fractions. Every one must pass.

| # | Input | Lines | Tax | You pay | Save | True % |
|---|---|---|---|---|---|---|
| 1 | $80.00, 30% | −24.00 | n/a | **56.00** | 24.00 | 30 |
| 2 | $80.00, 30% + 20%, 8.25% added | −24.00, −11.20 | 3.70 | **48.50** | 35.20 | 44 |
| 3 | €80.00, 30% + 20%, 20% included | −24.00, −11.20 | 7.47 (net 37.33) | **44.80** | 35.20 | 44 |
| 4 | $79.99, 30%, 8.875% added | −24.00 | 4.97 | **60.96** | 24.00 | 30 |
| 5 | $80.00, 20% then $10 | −16.00, −10.00 | n/a | **54.00** | 26.00 | 32.5 |
| 6 | $80.00, $10 then 20% | −10.00, −14.00 | n/a | **56.00** | 24.00 | 30 |
| 7 | $15.00, $20 off, 13% added | −15.00 | 0.00 | **0.00** | 15.00 | 100 |
| 8 | ¥1,980, 20%, 10% included | −396 | 144 (net 1,440) | **1,584** | 396 | 20 |
| 9 | KWD 12.750, 15% | −1.913 | n/a | **10.837** | 1.913 | 15 |
| 10 | ₹1,29,999.00, 12%, 18% included | −15,599.88 | 17,450.71 (net 96,948.41) | **1,14,399.12** | 15,599.88 | 12 |
| 11 | $100.00, 25%, 14.975% added | −25.00 | 11.23 | **86.23** | 25.00 | 25 |
| 12 | $40.00 × 2, BOGO 50% | −20.00 | n/a | **60.00** (30.00 each) | 20.00 | 25 |
| 13 | $15.00 × 3, 3 for 2 | −15.00 | n/a | **30.00** (10.00 each) | 15.00 | 33.3 |
| 14 | $18.00 × 2, 2 for $30 | −6.00 | n/a | **30.00** (15.00 each) | 6.00 | 16.7 |
| 15 | $18.00 × 3, 2 for $30 | −6.00 | n/a | **48.00** (16.00 each) | 6.00 | 11.1 |
| 16 | $14.00 × 2, 2 for $30 | 0 | n/a | **28.00**, "No saving" | 0 | 0 |
| 17 | $40.00 × 2, BOGO 50%, 10%, 8.25% added | −20.00, −6.00 | 4.46 | **58.46** (29.23 each) | 26.00 | 32.5 |
| 18 | $0, 30%, 8.25% added | 0 | 0 | **0.00** (no divide-by-zero) | 0 | 0 |
| 19 | $999,999,999.99, 33.333%, 9.975% added | −333,330,000.00 | 66,500,332.50 | **733,170,332.49** | 333,330,000.00 | 33.3 |

| Reverse | Input | Answer |
|---|---|---|
| R1 | Price $80, pay $52 | 35% off |
| R2 | Pay $52, 35% off | $80.00 |
| R3 | Pay $100, 30% off, 8.25% added | $131.97 |
| R4 | Price $80, pay $56.29, 8.25% added | net $52.00, 35% off |
| R5 | Pay $100.05, no discount, 8.25% added | nearest, marked ≈ |

Also add property tests: lines always sum to the total; more discount never raises the total; forward(reverse(x)) = x whenever an exact answer exists.

---

## 6. Country and tax defaults

**Working out the country, with no permission prompt or IP lookup:** saved choice → device time zone → browser language region → USD. The time zone comes first because many people outside the US use browsers set to US English, and because a traveller wants the local shop's rules. Language always comes from the browser, never from the country.

| Country type | First-visit tax state |
|---|---|
| Included in price (most VAT/GST countries) | "Tax included". Tapping shows price without tax |
| United States | Off, showing `+ Tax`. Asks for a rate once, remembers it. May link to the state's official rate page. Never pre-fills an average |
| Canada | `+ Tax`. Choose province once |
| No single rate (Brazil, India) | "Tax included", with no rate until the user enters one |
| No VAT/GST (Hong Kong, Kuwait, Qatar) | Off |

### Data file: `src/data/countries.json`
Each entry: `country, currency, taxName, taxMode, standardRate, reducedRates[], sourceUrl, checkedOn`. The build **fails** if a listed rate lacks a source or date, and **warns** if it is over 180 days old.

**Seed values.** Collected 2026-12-28 from [this official-source roundup](https://invoicedataextraction.com/blog/vat-gst-rates-by-country) and [TaxTips.ca](https://www.taxtips.ca/salestaxes/sales-tax-rates-2026.htm). These are secondary sources: check each against the national tax authority before launch (task 2.6).

| Rate | Countries |
|---|---|
| 27 | Hungary |
| 25.5 | Finland |
| 25 | Denmark, Sweden, Norway, Croatia |
| 24 | Estonia, Greece, Iceland |
| 23 | Ireland, Poland, Portugal, Slovakia |
| 22 | Italy, Slovenia, Russia, Uruguay |
| 21 | Belgium, Czechia, Latvia, Lithuania, Netherlands, Romania, Spain, Argentina |
| 20 | UK, France, Austria, Bulgaria, Türkiye, Serbia |
| 19 | Germany, Cyprus, Chile, Colombia |
| 18 | Malta, Israel, Peru, Pakistan |
| 17 | Luxembourg |
| 16 | Mexico, Kenya, Kazakhstan |
| 15 | New Zealand, South Africa, Saudi Arabia, Ecuador |
| 14 | Egypt |
| 13 | China |
| 12 | Philippines |
| 10 | Australia, South Korea, Japan |
| 9 | Singapore |
| 8.1 | Switzerland |
| 7.5 | Nigeria |
| 7 | Thailand |
| 5 | UAE, Taiwan |

Special cases: **Indonesia** 11% effective on most goods. **Vietnam** 8% on most goods until 31 Dec 2026, then 10% unless extended. **Japan** food 8%, set to become 1% in April 2027.

**Canada (combined):** AB, NT, NU, YT 5 · SK 11 · BC, MB 12 · ON 13 · NS 14 · QC 14.975 · NB, NL, PE 15.

For countries not listed, currency formatting still works and the user types their own rate. That is how we cover every country without publishing rates we haven't checked.

---

## 7. Technology

| Choice | Decision | Why |
|---|---|---|
| Site | **Astro**, static output | The page is ready-made HTML, so it appears before any script runs |
| Calculator | **One Svelte 5 component tree** | Small runtime, simple live updates |
| Language | TypeScript, strict | Money code needs it |
| Maths | Plain TypeScript in `src/engine/`, no dependencies | Testable alone, no UI imports |
| Styling | Plain CSS with design tokens as variables | Nothing to download beyond what's used |
| Formatting | Built-in `Intl.NumberFormat` | Already in browsers, covers all currencies |
| Offline | Service worker (Workbox via a PWA plugin, or hand-written if smaller) | |
| Tests | Vitest, fast-check, Playwright (WebKit + Chromium), axe | |
| Hosting | Any static host. Suggested: Cloudflare Pages | No server to run or pay for |

No backend, database, or runtime API calls. Laravel/PHP isn't needed, though the project can stay in the Herd folder; run it with the Vite dev server.

```
src/
  engine/       money.ts  calculate.ts  reverse.ts  parse.ts  + tests
  data/         countries.json  canada.json  timezones.json
  i18n/         en.json  index.ts
  state/        calculator.svelte.ts  storage.ts  share.ts
  components/   Receipt  Line  Hero  Keypad  Chips  DealSheet  TaxSheet  CountrySheet
  styles/       tokens.css  base.css
  pages/        index.astro  stacked-discounts.astro  sales-tax.astro  bogo.astro  privacy.astro
```

### Technical rules
- Value fields are real `<input type="text" inputmode="none">` elements with labels, so paste, hardware keyboards and screen readers work while the phone keyboard stays hidden. **Prove this on a real iPhone and Android phone in Phase 0.** Fallback: `inputmode="decimal"` with the phone's own keyboard, and the result pinned above it.
- Input text is at least 16px so iOS doesn't zoom.
- No user-visible text in components; everything goes through `i18n/`. Use logical CSS (`inline-start`) so Arabic works later.
- Use `100dvh` and safe-area insets.
- **Share links** keep data after `#`, so prices never reach a server: `/#v=1&c=USD&p=80&d=30p,20p&t=8.25a`. Treat link contents as untrusted: validate, clamp, ignore anything unknown.
- Wrap all storage access. The app must work when storage is blocked or wiped.
- Strict Content-Security-Policy, no third-party scripts.

---

## 8. Quality bars (contract)

| Area | Must hit | Reference |
|---|---|---|
| First load, compressed | ≤ 100 KB total, ≤ 40 KB JavaScript | Checked in CI |
| Largest paint, mid-range phone on 4G | ≤ 1.5 s | Google's "good" is [2.5 s](https://web.dev/articles/defining-core-web-vitals-thresholds) |
| Tap to updated total | ≤ 50 ms | Google's "good" is 200 ms |
| Layout shift | 0 while typing, < 0.02 on load | Google's "good" is 0.1 |
| Offline | Everything except first visit | |
| Touch targets | ≥ 44 × 44 px; keypad keys ≥ 48 px tall | WCAG AA minimum is [24 px](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |
| Accessibility | WCAG 2.2 AA, usable by VoiceOver and TalkBack, 200% text | |
| Small phones | No page scroll at **375 × 553** with price + 1 discount + tax. Works at 320 wide | |
| Engine tests | 100% branch coverage, all vectors pass | |

**Speed test against rivals:** time 5+ people doing "$79.99, 30% off, extra 20%, 8.25% tax" on ours, Calculator.net, Omni and one leading app. We ship when ours is the fastest with the fewest mistakes. That is how we measure "best".

---

## 9. Build phases

Task-level checklists are in [PROGRESS.md](PROGRESS.md). Phases 1 and 2 can run at the same time.

| Phase | Owner | Done when |
|---|---|---|
| **0. Prove the risky parts** | Coding agent | Keypad inputs work on a real iPhone and Android phone; project builds and deploys |
| **1. Design** | Opus | You approve one direction, and every state in section 10 is drawn |
| **2. Engine and data** | Coding agent | All vectors and property tests pass; rates checked against official sources |
| **3. Core screen** | Coding agent | F1–F5, F8, F9, F12 match the design on small phones |
| **4. Reverse and deals** | Coding agent | F6 and F7 work, including impossible and "no saving" cases |
| **5. Offline and sharing** | Coding agent | F10 and F11 work in aeroplane mode; bad links are harmless |
| **6. Test and polish** | Both | All section 8 bars met, speed test won |
| **7. Launch** | You + coding agent | Live on your domain, checked on real phones |
| **8. v1.1** | Both | Section 4 list, ordered by what users ask for |

---

## 10. Design brief (for Opus)

**Feeling:** calm, exact, a little delightful. Closer to a beautifully made instrument than a finance app or a coupon site.

**Must be true**
- The total is the loudest thing on screen, readable at arm's length in bright shop light.
- One accent colour, reserved for **savings**. Nothing else competes with it.
- Digits use equal-width figures so numbers don't jump.
- Long totals shrink to fit instead of wrapping. Test with `Rp 12.499.000` and `$999,999,999.99`.
- Movement explains change: a new line slides in, the total rolls over. Under 150 ms, never delays input, off under reduced-motion settings.
- Light and dark are both designed, not inverted.
- System fonts, or one custom font subset of at most 25 KB.

**Avoid:** purple gradients, glass effects, card-inside-card layouts, confetti, emoji as icons, currency-sign illustrations, stock "sale" red and yellow.

**Step 1: three distinct directions,** each showing the vector 2 example (below) at 375 × 667 in light and dark. Starting points to push against:
1. *Paper receipt:* the receipt idea made tactile, with fine rules and print-like type.
2. *Swing tag:* bold and graphic, one confident colour, oversized numerals.
3. *Quiet instrument:* near-monochrome, precise, everything in the spacing and type.

**Step 2: after one is chosen, draw every state**
- Empty first visit · price only · one discount · vector 2 · five discounts (list scrolls, total and keypad stay put)
- Editing a line · percent vs amount · custom percent · order-swap hint
- Tax: added, included, off, first-time rate entry, province picker
- Reverse: both switches, `=` line, `≈`, "more than the original price"
- Deal: presets, custom, per-item price, "No saving with this deal"
- Country/currency picker with search · menu · share · Undo after New · install hint · offline
- Sizes: 320 × 568, 375 × 553, 390 × 844, tablet, desktop 1280, landscape phone
- Long German-style labels and a right-to-left mirror check

**Hand over in `design/`:** HTML/CSS mockups of each state, `tokens.css` (colour, type, spacing, radius, motion, both themes), and `HANDOFF.md` with component sizes, states, motion timings and copy.

### Prompt: design agent
```
Read PLAN.md sections 1–6 and 10, then PROGRESS.md. You own Phase 1.
Do step 1 only: three distinct visual directions as standalone HTML files in design/directions/,
each showing test vector 2 at 375×667 in light and dark. They must differ in type, colour and
composition, not just palette. Check each at 375×553 with no page scroll. Recommend one and say why.
Stop there for my choice. Update PROGRESS.md.
```

### Prompt: coding agent
```
Read PLAN.md and PROGRESS.md in full. Take the first unfinished phase that you own and whose
dependencies are done. Complete only that phase. Sections 5 and 8 are contracts: if one looks wrong,
stop and tell me, don't work around it. Write engine tests from the section 5 vectors before the code.
Don't add features, dependencies or text that aren't in the plan or design/HANDOFF.md.
Show me test output before you call anything done. Update PROGRESS.md as you finish each task.
```

---

## 11. Launch and growth

- **The home page is the calculator.** Search visitors land on the working tool, not an article.
- Three short, useful pages, each with the calculator pre-filled: stacked discounts, sales tax and VAT, buy-one-get-one. No mass-produced keyword pages.
- Share links are the natural way this spreads. Shared pages need a clean preview image and title. The preview is generic because the server never sees the prices.
- **Privacy page in plain words:** "Your prices never leave your phone."
- **Measuring use:** start with the host's basic request counts only. Learn from the timed tests and a feedback email link in the menu.

---

## 12. Risks

| Risk | Plan |
|---|---|
| iOS shows its keyboard or a toolbar over our keypad | Phase 0 test on a real device, with a fallback ready |
| A tax rate is wrong or out of date | Source and date on every rate, 180-day warning, always editable, note that rates are a starting point |
| Our total differs from the till by a cent | Clear rounding rule, explained in help |
| Features crowd the main screen | Anything new must leave the three-tap case untouched |
| Country guess is wrong (VPN, travel) | Country always visible at the top, one tap to change |
| Crowded search results | Don't depend on search alone; win on speed and sharing |

## 13. Decisions for you

None of these block Phases 0–2.

1. **Name and domain.** Needed before Phase 7. Short and easy to say aloud beats keyword-heavy.
2. **How it pays for itself.** The plan assumes free with no ads. A quiet tip link would be the only option that doesn't break the promise.
3. **Hosting account.** Cloudflare Pages suggested; needed for the end of Phase 0.
4. **Launch language.** The plan says English first with every currency, then eight languages in v1.1.
