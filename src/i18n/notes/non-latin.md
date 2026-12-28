# Hindi, Japanese, Simplified Chinese, Arabic: notes

**Machine-drafted. No native speaker has checked any of these strings.** Source: `en.json` at HEAD, drafted 2026-12-28.

## Politeness (one level per language)

| Language | Level |
|---|---|
| ja | です・ます for sentences; bare nouns for labels and buttons; 「〜してください」 only where an instruction needs it. No 尊敬語. |
| zh-Hans | Plain, neutral. 您 wherever the shopper is addressed; no 请 except in recovery instructions. |
| hi | आप, with -एँ / -ें imperatives (लिखें, चुनें). |
| ar | MSA. Verbal nouns on buttons (نسخ, إرسال); masculine singular imperative in instructions and deal names (اكتب, اشترِ), the usual app and shop default. |

Punctuation: ja and zh use 、。： and full-width ？（）; Hindi ends full sentences with । (short labels and hints with none); Arabic uses ، and ؟.

## Glossary

### Japanese
| Term | Choice | Reason | Rejected |
|---|---|---|---|
| X off | {value}引き | Price-tag and till wording; works for percent and yen | {value}オフ on lines (kept only for deal and savings figures, where signs use it); 割 (cannot take an already formatted %) |
| discount | 割引 | Standard | 値引き (usually a fixed amount), ディスカウント |
| tax added / included | 税抜 / 税込 in the mode switch; 外税 / 内税 on lines | Tag words for the switch, receipt words for the lines | 消費税 (the app is used outside Japan), レジで加算 (too long) |
| You pay | お支払い(額) | Payment screens and receipts | 合計, あなたが払う |
| item counter | 点 | Retail counter | 個, つ |
| multi-buy | まとめ買い / まとめ割引 | Common shop signage | ディール, セール |
| New / Clear | 新規 / 消去 | Short | ニュー, クリア |

### Simplified Chinese
| Term | Choice | Reason | Rejected |
|---|---|---|---|
| X off | 减{value} | Cannot be read as "pay X%" | {value}折扣, 打{value}, 优惠{value} on lines (less clearly a subtraction) |
| You pay | 应付 (screen), 实付 (shared receipt) | Till and order-screen words | 您支付 |
| tax | 税; 价内含税 / 结账加税 | Country-neutral | 增值税, 消费税 (country-specific) |
| items | 件 | Retail counter | 个 |
| deal | 活动 / 优惠活动 | What shops call promotions | 交易, 套餐 |
| BOGO, 2nd half price | 买一送一, 第二件半价 | Fixed retail phrases | literal versions |

### Hindi
| Term | Choice | Reason | Rejected |
|---|---|---|---|
| discount | छूट | On Indian sale signs, understood by everyone, and about half the width of डिस्काउंट | डिस्काउंट (also natural in speech; ask the reviewer), रियायत (formal) |
| tax | टैक्स | Everyday word; the app serves every country | GST (wrong outside GST countries or for a typed rate), कर (bookish) |
| price | दाम | Spoken shop word | मूल्य (formal), क़ीमत, प्राइस |
| You pay | आप देंगे; देय रकम on the shared receipt | Spoken on screen, bill-like on the slip | भुगतान राशि (formal) |
| free / offer / share / copy | मुफ़्त / ऑफ़र / शेयर / कॉपी | Normal phone and shop loanwords | साझा करें, प्रतिलिपि |

### Arabic
| Term | Choice | Reason | Rejected |
|---|---|---|---|
| X off | خصم {value} | Understood Morocco to Gulf | تخفيض (equally good, mainly Maghreb signage), حسم (Levant) |
| tax | ضريبة | Neutral | ضريبة القيمة المضافة (long, not every country) |
| receipt | إيصال | Standard | فاتورة (invoice), وصل (regional) |
| piece | قطعة | Retail counter | حبة (Gulf colloquial), وحدة |
| You pay | تدفع | Short, clear | المبلغ المستحق (bill/debt tone) |
| tap | انقر | Apple's Arabic wording | اضغط (Android; also fine) |

Counts are number-neutral: {count}, {buy} and {get} never stand before a noun that would need one of the six plural forms (الكمية: {count}; اشترِ {buy} واحصل على {get}).

### Add to Home Screen
Apple's iPhone User Guide, "Open as web app" page (`support.apple.com/<locale>/guide/iphone/iphea86e5236/ios`): ja ホーム画面に追加, zh-CN 添加到主屏幕, ar-AE إضافة إلى الشاشة الرئيسية, hi-IN होम स्क्रीन पर जोड़ें.
Google's current Chrome help (answer 9658361, Android) calls the menu item "Install and create shortcut": hi इंस्टॉल करें और शॉर्टकट बनाएं, ar التثبيت وإنشاء اختصار (ja and zh not checked). `menu.install` keeps the Apple wording; any Android step-by-step should quote Chrome's.

## Proposal: 折 input mode (zh)

8折 means pay 80%. Internally keep storing percent off; 折 is only a way to type and show it: `折 = (100 − off) / 10`.

**Switching.** In Chinese, a discount line has three units: 折 (default), 减% and ¥. The unit key cycles 折 → % → ¥.

**Typing.** The line shows the normalised result on every key.

| Typed | Means | Pay |
|---|---|---|
| 8 | 8折 | 80% |
| 85 | 8.5折 (shop shorthand 85折) | 85% |
| 8.5 | 8.5折 | 85% |
| 88 | 8.8折 | 88% |
| 875 | 8.75折 | 87.5% |
| 0.5 | 0.5折 | 5% |
| 10 | 原价, no discount (never 1折) | 100% |

So 85折 and 8.5折 are the same thing, always displayed as 8.5折. A first digit followed by another is read as the decimal place. Pasted "85折", "8.5折" and "8折5" give 8.5折.

**Lines.** `8折` … `−¥24.00`. Later discounts: `折上9折`. Fixed amounts stay `减¥10`.

**Chips** (shallow to deep): 9.5折 9折 8.8折 8.5折 8折 7.5折 7折 6折 5折 3折.

**Stacking.** 8折 then 折上9折 = 7.2折, never "减30%".

**Savings line.** `省¥35.20，相当于5.6折`. At most two decimals, with 约 when rounded. Nothing off: show no 折 figure.

**Find % off** becomes `算几折`; the answer reads `= 6.5折` or `≈ 6.5折`.

**Deals** (percent suffixes become 折 too):
- 买一送一: existing buy 1, get 1 free. Note "相当于两件5折" only when exactly two are bought.
- 第二件半价: buy 1, get 1 at half. Note "两件相当于7.5折". A third item is full price.
- Other "Nth item" deals: 第二件8折.
- 满300减50: **a new deal kind the engine lacks.** Fields 满 [300] 减 [50]. Separate presets 满300减50 (once) and 每满300减50 (repeats: floor(amount ÷ 300) × 50). When short, hint `再买¥20可减¥50`. Default order: item discounts first, then the threshold on what remains, with swap available; real promotions differ (some test the threshold on the original price), so the shopper must be able to change it.

## Digits in prices

Check of `Intl.NumberFormat` defaults (Node on the dev Mac; phones may differ by OS version):

| Locale | Digits | Note |
|---|---|---|
| ar, ar-AE | Western 123 | 1,234.50 |
| ar-MA, ar-DZ | Western 123 | 1.234,50 |
| ar-SA, ar-EG | Arabic-Indic ١٢٣ | ٫ decimal, ٬ grouping |
| hi, hi-IN | Western 123 | lakh grouping 12,34,567 |

- **Maghreb** shoppers expect Western digits.
- **Egypt** tags and receipts commonly use ١٢٣, though Western digits are widely read. **Gulf** retail tags and card receipts mostly use Western digits, including many in Saudi Arabia. These two points are general knowledge, not checked for this draft; a reviewer should confirm.
- Recommendation: follow the browser locale, but make sure amounts, chips, keypad digits and typed values all use the same system. The keypad currently prints Western digits, so in ar-SA and ar-EG either localise the key faces or format with `-u-nu-latn`. The latter is simpler and safe across the region.
- **Hindi** countries: Western digits in prices; Devanagari digits are not expected. Marathi and Nepali default to Devanagari digits, which matters only if those are added.
- The `100%` typed into `hint.freeAll` is Western in every file; in an Arabic-Indic locale it would not match the formatted amounts.

## One string not yet in these files

The working copy of `en.json` (another change, not yet in HEAD) adds `total.spokenNote` = "{total}. {note}", placed after `total.spokenSaved`. Suggested values: ja and zh `{total}。{note}`, hi `{total}। {note}`, ar `{total}. {note}`.

## Width

Over the limit (`hint.*` over 38; the English is also over): `hint.anyPrice` in ja, hi, ar; `hint.sheetFailed` in ar (by 2). These should wrap to two lines; check at 320 px. Arabic tax labels total exactly 32. Widths are estimates by character count, not measured; Devanagari and Arabic need a look on a real phone.

## For a native speaker, lowest confidence first

**Hindi**
1. `field.buy`, `field.get`, `field.count`, `field.amount` (imperatives as row labels; "buy" and "get" read differently in Hindi word order)
2. `deals.for`, `deals.set`, `deals.part`, `deals.three`
3. `total.pay`, `share.pay`, `hint.nearest`
4. छूट versus डिस्काउंट throughout

**Arabic**
1. `field.buy`, `field.get`, `field.amount`, `field.percent` (row labels before a bare number)
2. `deals.for`, `deals.part`, `deal.buyGet`, `deals.quantity`
3. `total.pay` / `field.pay` (تدفع), `total.spoken*` read aloud
4. `line.off` and `line.taxIncludes` with the value being edited, in right-to-left layout

**Japanese**
1. `field.get`, `field.percent`, `field.amount`, `deal.buyGet`
2. `deals.set`, `deals.three`, `share.deal`
3. `line.taxOn` (対象), `line.tax` / `line.taxIncludes` (外税 / 内税)

**Chinese**
1. `field.percent` (优惠件减), `find.percent`, `deal.buyGet`
2. `deals.part`, `deals.for`, `line.taxOn`
3. `line.equals` / `line.about` inside `line.off`: reads "减= 35%", which is awkward until 折 mode or a separate found-percent string exists
