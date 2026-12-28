# Progress

The plan is in [PLAN.md](PLAN.md). This file says where we are.

## Right now

| | |
|---|---|
| **Current phase** | 6, test and polish. Test version live at https://calc.digitalsquare.ca |
| **Next, design (Opus)** | 6.7, reviewing the finished build |
| **Next, coding agent** | Fixes from native-speaker checks (8.3) and from 6.7 |
| **Waiting on you** | Native speakers for the eight languages, an Android phone to test on, five people for 6.5, final name and domain, feedback address |

## Phases

| Phase | Owner | Depends on | Status |
|---|---|---|---|
| 0. Prove the risky parts | Coding agent | none | Works on the owner's iPhone; 0.3 and 0.4 need more checks |
| 1. Design | Opus | none | **Done**, approved 2026-12-28 |
| 2. Engine and data | Coding agent | 0.1 | **Done** |
| 3. Core screen | Coding agent | 0, 1, 2 | **Done** |
| 4. Reverse and deals | Coding agent | 3 | **Done** |
| 5. Offline and sharing | Coding agent | 3 | Built; real-phone checks left |
| 6. Test and polish | Both | 4, 5 | In progress |
| 7. Launch | You + coding agent | 6 | Test version live |
| 8. v1.1 | Both | 7 | 8.3 is live without native checks; 8.4 done. Both brought forward by the owner |

## How to update this file

1. Tick a task only when it is finished **and checked**. Add how it was checked: `(tests pass)`, `(iPhone 15, iOS 26.5)`.
2. Can't check it? Leave it unticked and write what's missing.
3. Update "Right now" and the phase table before you stop.
4. Add one line to the session log, newest first.
5. Changing something in PLAN.md? Record it under Decisions with the reason. Don't change sections 5 or 8 without the owner's approval.

---

## Phase 0: Prove the risky parts
- [x] 0.1 Set up Astro + Svelte 5 + TypeScript strict, Vitest, Playwright, linting, git `(npm run verify passes)`
- [x] 0.2 Throwaway page: `inputmode="none"` fields with an on-screen keypad `(Playwright, Chromium and WebKit; dev only, not in the build)`
- [ ] 0.3 Test 0.2 on a **real iPhone** (Safari and Home Screen): no system keyboard, no toolbar over the keypad, paste works, VoiceOver reads the field **Missing:** the owner reports the keypad works fine on their iPhone (2026-12-28, model not recorded). iPhone 17e simulator, iOS 27, Safari: no system keyboard, three taps give $56.00. Still to check: Home Screen, paste and VoiceOver on a real iPhone
- [ ] 0.4 Test 0.2 on a **real Android phone** (Chrome, TalkBack) **Missing:** a named Android phone, and TalkBack
- [x] 0.5 Decide: custom keypad or fallback. Record it under Decisions `(custom keypad kept)`
- [x] 0.6 CI: tests, type check, size limits (100 KB total, 40 KB JavaScript) `(GitHub Actions; all checks pass at fe23076)`
- [x] 0.7 Deploy a placeholder to a preview address (needs hosting account) `(calc.digitalsquare.ca on Cloudflare)`

## Phase 1: Design (Opus)
- [x] 1.1 Three directions, light and dark, showing test vector 2 `(Chromium and WebKit at 320×568, 375×553, 375×667, 390×844: no page scroll; targets ≥ 44 px; main text contrast ≥ 4.5; long totals fit. Not yet seen on a real phone)`
- [x] 1.2 **Owner picks a direction** `(Till receipt)`
- [x] 1.3 Tokens: colour, type, spacing, motion, both themes, contrast checked `(design/tokens.css; text ≥ 4.5)`
- [x] 1.4 Main screen states: empty, price only, one discount, stacked, five lines, editing `(screens 01–08)`
- [x] 1.5 Tax states, province picker, country picker `(screens 09–13, 25)`
- [x] 1.6 Reverse states, including `≈` and error `(screens 14–18)`
- [x] 1.7 Deal states, including "No saving" `(screens 19–24)`
- [x] 1.8 Menu, share, undo, install hint, offline `(screens 26–30)`
- [x] 1.9 All sizes, long labels, right-to-left check `(screens 31–40; phone screens also measured at 375×553 and 320×568, Chromium and WebKit: no page scroll, no cut labels, targets ≥ 44 px)`
- [x] 1.10 `design/HANDOFF.md` written
- [x] 1.11 **Owner approves the full design** `(2026-12-28)`

## Phase 2: Engine and data
- [x] 2.1 Tests for vectors 1–19 and R1–R5 written first, failing `(unit tests pass)`
- [x] 2.2 `money.ts`: BigInt amounts, percentages, rounding `(unit tests pass)`
- [x] 2.3 `calculate.ts`: deals, discounts, tax `(unit tests pass)`
- [x] 2.4 `reverse.ts`: exact and nearest answers `(unit tests pass)`
- [x] 2.5 `parse.ts`: typed and pasted numbers in local formats, including `1,299.00`, `1.299,00`, `1 299,00`, `1’299.00`, `1,29,999` and Arabic digits `(unit tests pass)`
- [x] 2.6 `countries.json` and `canada.json`: every listed rate checked against its tax authority, with link and date `(61 countries and 13 provinces; weaker sources are listed in src/data/NOTES.md)`
- [x] 2.7 Time zone → country → currency lookup `(unit tests pass)`
- [x] 2.8 Build check for missing sources and rates older than 180 days `(unit tests pass; runs in every build)`
- [x] 2.9 Property tests pass, 100% branch coverage `(100% branches)`

## Phase 3: Core screen
- [x] 3.1 Tokens and base styles from the design `(Playwright, Chromium and WebKit)`
- [x] 3.2 Hero total, savings line, true combined % `(Playwright, Chromium and WebKit)`
- [x] 3.3 Editable receipt lines `(Playwright, Chromium and WebKit)`
- [x] 3.4 Keypad and percent chips. `8` `0` `30%` gives $56.00 in three taps `(Playwright, Chromium and WebKit)`
- [x] 3.5 Physical keyboard and paste `(Playwright, Chromium and WebKit)`
- [x] 3.6 Stacked discounts, fixed amounts, order swap `(Playwright, Chromium and WebKit)`
- [x] 3.7 Tax: added, included, off, remembered per country `(Playwright, Chromium and WebKit)`
- [x] 3.8 Country and currency picker, province picker `(Playwright, Chromium and WebKit)`
- [x] 3.9 New + Undo, restore within an hour, works with storage blocked `(Playwright, Chromium and WebKit)`
- [x] 3.10 Light and dark, reduced motion `(Playwright, Chromium and WebKit)`
- [x] 3.11 No page scroll at 375 × 553; works at 320 wide `(Playwright, Chromium and WebKit)`
- [x] 3.12 Playwright tests for the main flows in WebKit and Chromium `(Playwright, Chromium and WebKit)`

## Phase 4: Reverse and deals
- [x] 4.1 Edit "You pay", find % off `(Playwright, Chromium and WebKit)`
- [x] 4.2 Find original price, with and without tax `(Playwright, Chromium and WebKit)`
- [x] 4.3 `≈`, "more than the original price", 100% off handled `(Playwright, Chromium and WebKit)`
- [x] 4.4 Quantity and deal presets `(Playwright, Chromium and WebKit)`
- [x] 4.5 Custom deal, per-item price, "No saving" `(Playwright, Chromium and WebKit)`
- [x] 4.6 Deal + stacked discounts + tax matches vector 17 on screen `(Playwright, Chromium and WebKit)`

## Phase 5: Offline and sharing
- [x] 5.1 Service worker; updates never interrupt a calculation `(Playwright, Chromium and WebKit, two builds)`
- [ ] 5.2 App manifest, icons, Home Screen install on iOS and Android **Missing:** manifest and icons are done; a Home Screen install on real phones is not checked
- [x] 5.3 Quiet install hint, never on first visit `(Playwright, Chromium and WebKit)`
- [x] 5.4 Share link and text receipt, with copy fallback `(Playwright, Chromium and WebKit)`
- [x] 5.5 Malformed and hostile links are harmless (tested) `(fuzzed in unit tests, and Playwright, Chromium and WebKit)`
- [ ] 5.6 Everything works in aeroplane mode **Missing:** passes with the server stopped in Chromium and WebKit; not tried on a real phone

## Phase 6: Test and polish
- [ ] 6.1 All PLAN section 8 budgets measured and met **Missing:** JavaScript is 39.9 KB by gzip -9 but about 44 KB as Cloudflare sends it, headers included. Everything else measured is met: 86 KB in total on the wire, 17–20 ms tap to total at 4x throttle on GitHub, largest paint about 0.5 s or less, no movement
- [ ] 6.2 Accessibility: axe clean, VoiceOver and TalkBack walkthroughs, 200% text **Missing:** VoiceOver and TalkBack walkthroughs; the problems the independent test found are fixed, with tests
- [ ] 6.3 Real devices: small iPhone, large iPhone, mid-range Android, iPad, desktop browsers
- [x] 6.4 Country checks: US, Canada (QC), UK, Germany, India, Japan, Kuwait, Brazil, Switzerland `(independent test, Playwright; Vietnam's 1 January change also checked on the live site)`
- [ ] 6.5 Timed test against rivals with 5+ people
- [ ] 6.6 Fix what 6.5 shows, then retest
- [ ] 6.7 Design review of the finished build

## Phase 7: Launch
- [ ] 7.1 Name and domain (owner) **Missing:** calc.digitalsquare.ca and the working title "Discount Calculator" are in use for now; the final name and domain are open
- [x] 7.2 Three guide pages, help, plain-language privacy page `(Playwright, Chromium and WebKit)`
- [x] 7.3 Titles, descriptions, preview image, sitemap `(checked on the live site)`
- [x] 7.4 Security headers `(checked on the live site)`
- [ ] 7.5 Live, then checked on real phones **Missing:** live; the owner's iPhone works fine; more real phones to check
- [ ] 7.6 Feedback link works **Missing:** a feedback address

## Phase 8: v1.1
- [ ] 8.1 Compare A vs B
- [ ] 8.2 Basket with running total
- [ ] 8.3 Eight languages, each checked by a native speaker **Missing:** native-speaker checks. App, guides, help and privacy pages are live in all eight, machine-translated; the phrases to check first are in src/i18n/notes
- [x] 8.4 折 input mode (with Chinese) `(Playwright, Chromium and WebKit; 80 at 7折 gives ¥56.00 on the live site)`
- [ ] 8.5 Cash rounding line
- [ ] 8.6 US manufacturer coupon tax switch

---

## Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-28 | The screen is an editable receipt | Inputs and breakdown become one thing |
| 2026-12-28 | Custom keypad, pending the Phase 0 device test | Keeps the total visible; avoids the reported iOS decimal bug |
| 2026-12-28 | Percent chips work while Price is active | Common case is one tap after the price |
| 2026-12-28 | Static site: Astro + one Svelte component tree, no backend | Fast, offline, private, nearly free to run |
| 2026-12-28 | Round after every line | The visible receipt always adds up |
| 2026-12-28 | Never pre-fill a US tax rate | Local rates vary too much for a state average to be right |
| 2026-12-28 | No ads, accounts or tracking | Ads are the main complaint about rivals |
| 2026-12-28 | Visual direction: Till receipt | Owner's choice |
| 2026-12-28 | The strip above the keys changes with the line being edited | Tax, reverse and deal choices need no extra screens |
| 2026-12-28 | The tax line shows the amount before tax ("on $44.80") | Shows all three figures without adding a line |
| 2026-12-28 | If two prices are equally near in reverse, use the lower | It never sends someone over their budget. PLAN section 5 didn't cover this |
| 2026-12-28 | Lime is for savings only, and errors aren't red | Keeps the one accent meaningful |
| 2026-12-28 | Custom keypad confirmed | Works on the owner's iPhone and in the iPhone simulator |
| 2026-12-28 | Reverse price: of several exact answers, show the roundest | $10.00 at 90% off reads $100.00, not $99.96 |
| 2026-12-28 | IDR, HUF, COP, TWD, PKR and similar show no decimals | That is how shops price them |
| 2026-12-28 | Tax rates can carry a future start date | Vietnam and Kazakhstan change on 1 January 2027, Japan's food rate in April 2027 |
| 2026-12-28 | Hosted as static files on Cloudflare Workers at calc.digitalsquare.ca | Owner's choice of subdomain for now |
| 2026-12-28 | HTML is sent with no-transform | Stops Cloudflare adding analytics and bot scripts, at the cost of HTML compression |
| 2026-12-28 | Guide pages embed the calculator from 600px up | Phones get a static example and a link |

## Open questions

| Question | Needed by |
|---|---|
| Which Android phone can we test on? | 0.4 |
| Name and domain | 7.1 |
| Tip link, or nothing at all? | 7.2 |

## Known gaps

- The font has no ₹ ₩ ₺ ৳ signs. They come from fonts on the device and may look different on Android or Windows.
- A few tax rates rest on older or indirect sources, and currency and tax type for unlisted countries are unchecked. See src/data/NOTES.md.
- Research was desk-based. No users have been interviewed or timed yet (6.5).
- JavaScript is 39.5 to 40.0 KB of the 40 KB limit by gzip -9 (Chinese is the largest, with about 10 bytes left), and about 44 KB on the wire with Cloudflare's lighter compression.
- Cloudflare adds its own rules to robots.txt for the whole domain. They block Baidu's crawler, which matters now that Chinese is live.
- No native speaker has checked any translation yet.

## Session log

| Date | Who | What |
|---|---|---|
| 2026-12-28 | Claude (Opus, with Sonnet agents) | Eight languages and the 折 mode live (fe23076), every GitHub check passing. All pages, language redirects and share links checked live in Chromium and WebKit; offline in Chromium only. |
| 2026-12-28 | Owner | Asked for the eight languages next. |
| 2026-12-28 | Claude (Opus, with Sonnet agents) | Independent test: no maths errors, 17 findings. Fixed and live (7939960), every GitHub check passing. |
| 2026-12-28 | Owner | Tried the live site on their iPhone: the keypad works fine. |
| 2026-12-28 | Claude (Opus, with Sonnet agents) | Phases 0 and 2–5 built, tested and put live at calc.digitalsquare.ca. |
| 2026-12-28 | Owner | Approved the Till receipt design. Building goes to the coding agent. |
| 2026-12-28 | Claude (Opus) | Tasks 1.3–1.10: 40 screens, tokens, shared styles and HANDOFF.md in `design/`. |
| 2026-12-28 | Claude (Opus) | Task 1.1: three visual directions and a comparison page in `design/directions/`. |
| 2026-12-28 | Claude (Opus) | Researched rivals, tax rules and mobile limits. Computed the test vectors. Wrote PLAN.md and PROGRESS.md. No code written. |
