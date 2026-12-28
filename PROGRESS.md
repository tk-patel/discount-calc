# Progress

The plan is in [PLAN.md](PLAN.md). This file says where we are.

## Right now

| | |
|---|---|
| **Current phase** | Design approved. Ready to build. No app code yet. |
| **Next, design (Opus)** | Nothing until 6.7, reviewing the finished build |
| **Next, coding agent** | Task 0.1: project setup, then the phone keypad test (0.2–0.5). Phase 2 can run alongside |
| **Waiting on you** | A real iPhone and Android phone for 0.3 and 0.4, and a hosting account for 0.7 |

## Phases

| Phase | Owner | Depends on | Status |
|---|---|---|---|
| 0. Prove the risky parts | Coding agent | none | Not started |
| 1. Design | Opus | none | **Done**, approved 2026-12-28 |
| 2. Engine and data | Coding agent | 0.1 | Not started |
| 3. Core screen | Coding agent | 0, 1, 2 | Not started |
| 4. Reverse and deals | Coding agent | 3 | Not started |
| 5. Offline and sharing | Coding agent | 3 | Not started |
| 6. Test and polish | Both | 4, 5 | Not started |
| 7. Launch | You + coding agent | 6 | Not started |
| 8. v1.1 | Both | 7 | Not started |

## How to update this file

1. Tick a task only when it is finished **and checked**. Add how it was checked: `(tests pass)`, `(iPhone 15, iOS 26.5)`.
2. Can't check it? Leave it unticked and write what's missing.
3. Update "Right now" and the phase table before you stop.
4. Add one line to the session log, newest first.
5. Changing something in PLAN.md? Record it under Decisions with the reason. Don't change sections 5 or 8 without the owner's approval.

---

## Phase 0: Prove the risky parts
- [ ] 0.1 Set up Astro + Svelte 5 + TypeScript strict, Vitest, Playwright, linting, git
- [ ] 0.2 Throwaway page: `inputmode="none"` fields with an on-screen keypad
- [ ] 0.3 Test 0.2 on a **real iPhone** (Safari and Home Screen): no system keyboard, no toolbar over the keypad, paste works, VoiceOver reads the field
- [ ] 0.4 Test 0.2 on a **real Android phone** (Chrome, TalkBack)
- [ ] 0.5 Decide: custom keypad or fallback. Record it under Decisions
- [ ] 0.6 CI: tests, type check, size limits (100 KB total, 40 KB JavaScript)
- [ ] 0.7 Deploy a placeholder to a preview address (needs hosting account)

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
- [ ] 2.1 Tests for vectors 1–19 and R1–R5 written first, failing
- [ ] 2.2 `money.ts`: BigInt amounts, percentages, rounding
- [ ] 2.3 `calculate.ts`: deals, discounts, tax
- [ ] 2.4 `reverse.ts`: exact and nearest answers
- [ ] 2.5 `parse.ts`: typed and pasted numbers in local formats, including `1,299.00`, `1.299,00`, `1 299,00`, `1’299.00`, `1,29,999` and Arabic digits
- [ ] 2.6 `countries.json` and `canada.json`: every listed rate checked against its tax authority, with link and date
- [ ] 2.7 Time zone → country → currency lookup
- [ ] 2.8 Build check for missing sources and rates older than 180 days
- [ ] 2.9 Property tests pass, 100% branch coverage

## Phase 3: Core screen
- [ ] 3.1 Tokens and base styles from the design
- [ ] 3.2 Hero total, savings line, true combined %
- [ ] 3.3 Editable receipt lines
- [ ] 3.4 Keypad and percent chips. `8` `0` `30%` gives $56.00 in three taps
- [ ] 3.5 Physical keyboard and paste
- [ ] 3.6 Stacked discounts, fixed amounts, order swap
- [ ] 3.7 Tax: added, included, off, remembered per country
- [ ] 3.8 Country and currency picker, province picker
- [ ] 3.9 New + Undo, restore within an hour, works with storage blocked
- [ ] 3.10 Light and dark, reduced motion
- [ ] 3.11 No page scroll at 375 × 553; works at 320 wide
- [ ] 3.12 Playwright tests for the main flows in WebKit and Chromium

## Phase 4: Reverse and deals
- [ ] 4.1 Edit "You pay", find % off
- [ ] 4.2 Find original price, with and without tax
- [ ] 4.3 `≈`, "more than the original price", 100% off handled
- [ ] 4.4 Quantity and deal presets
- [ ] 4.5 Custom deal, per-item price, "No saving"
- [ ] 4.6 Deal + stacked discounts + tax matches vector 17 on screen

## Phase 5: Offline and sharing
- [ ] 5.1 Service worker; updates never interrupt a calculation
- [ ] 5.2 App manifest, icons, Home Screen install on iOS and Android
- [ ] 5.3 Quiet install hint, never on first visit
- [ ] 5.4 Share link and text receipt, with copy fallback
- [ ] 5.5 Malformed and hostile links are harmless (tested)
- [ ] 5.6 Everything works in aeroplane mode

## Phase 6: Test and polish
- [ ] 6.1 All PLAN section 8 budgets measured and met
- [ ] 6.2 Accessibility: axe clean, VoiceOver and TalkBack walkthroughs, 200% text
- [ ] 6.3 Real devices: small iPhone, large iPhone, mid-range Android, iPad, desktop browsers
- [ ] 6.4 Country checks: US, Canada (QC), UK, Germany, India, Japan, Kuwait, Brazil, Switzerland
- [ ] 6.5 Timed test against rivals with 5+ people
- [ ] 6.6 Fix what 6.5 shows, then retest
- [ ] 6.7 Design review of the finished build

## Phase 7: Launch
- [ ] 7.1 Name and domain (owner)
- [ ] 7.2 Three guide pages, help, plain-language privacy page
- [ ] 7.3 Titles, descriptions, preview image, sitemap
- [ ] 7.4 Security headers
- [ ] 7.5 Live, then checked on real phones
- [ ] 7.6 Feedback link works

## Phase 8: v1.1
- [ ] 8.1 Compare A vs B
- [ ] 8.2 Basket with running total
- [ ] 8.3 Eight languages, each checked by a native speaker
- [ ] 8.4 折 input mode (with Chinese)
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

## Open questions

| Question | Needed by |
|---|---|
| Hosting account (Cloudflare Pages suggested) | 0.7 |
| Which real iPhone and Android phone can we test on? | 0.3 |
| Name and domain | 7.1 |
| Tip link, or nothing at all? | 7.2 |

## Known gaps

- The Till receipt font measured 15.4 KB (basic letters, digits, main currency signs) against a 25 KB limit. Accented letters and other scripts are not included.
- Mockups load fonts from Google Fonts. The real app must host its own.
- Seed tax rates come from secondary sources and have not been checked against tax authorities (2.6).
- Research was desk-based. No users have been interviewed or timed yet (6.5).
- Keypad behaviour on iOS is assumed, not tested (0.3).

## Session log

| Date | Who | What |
|---|---|---|
| 2026-12-28 | Owner | Approved the Till receipt design. Building goes to the coding agent. |
| 2026-12-28 | Claude (Opus) | Tasks 1.3–1.10: 40 screens, tokens, shared styles and HANDOFF.md in `design/`. |
| 2026-12-28 | Claude (Opus) | Task 1.1: three visual directions and a comparison page in `design/directions/`. |
| 2026-12-28 | Claude (Opus) | Researched rivals, tax rules and mobile limits. Computed the test vectors. Wrote PLAN.md and PROGRESS.md. No code written. |
