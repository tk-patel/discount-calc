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
| You pay | 应付 | Till and order-screen word | 您支付, 实付 (means already paid) |
| tax | 税; 价格含税 / 结账加税 | Country-neutral | 增值税, 消费税 (country-specific) |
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
| 10 | 原价, no discount (never 1折); no further digit is accepted | 100% |
| 0 (alone) | unfinished: treat as no discount, never as free | 100% |

So 85折 and 8.5折 are the same thing, always displayed as 8.5折. A second digit is read as the first decimal place; `10` is the one exception. Allow at most two decimals (875). `00` alone counts as `0`. Changing unit between 折 and % converts the value, so the discount stays the same (8折 ↔ 减20%). Pasted "85折", "8.5折" and "8折5" give 8.5折.

**Lines.** `8折` … `−¥24.00`. Later discounts: `折上9折`. Fixed amounts stay `减¥10`. These need their own keys (for example `line.zhe` "{value}折", `line.zheExtra` "折上{value}折"): putting a 折 number into `line.off` or `line.extraOff` would print "减8折", which is wrong. The same applies to `share.off`, `share.extra`, `deals.percentOff` and `deals.part`.

**Chips** (shallow to deep): 9.5折 9折 8.8折 8.5折 8折 7.5折 7折 6折 5折 3折.

**Stacking.** 8折 then 折上9折 = 7.2折, never "减30%".

**Savings line.** `省¥35.20，相当于5.6折`. At most two decimals, with 约 when rounded. Work it out from the exact amounts before added tax, not from the rounded percent. Nothing off: show no 折 figure. Everything off: 免费, not 0折.

**Find % off** becomes `算几折`; the answer reads `= 6.5折` or `≈ 6.5折`.

**Deals** (percent suffixes become 折 too):
- 买一送一: existing buy 1, get 1 free. Two items (or any even number) come to 5折; an odd number does not, so always show the figure worked out from the receipt.
- 买二送一: buy 2, get 1 free; three items come to about 6.67折.
- 第二件半价: buy 1, get 1 at 50% off. Two items come to 7.5折 (25% off the pair). A third item is full price (three come to about 8.33折).
- Other "Nth item" deals: 第二件8折 means buy 1, get 1 at 20% off; two items come to 9折.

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
- **Decided:** Arabic amounts use Western digits 0–9, matching the keypad. Format Arabic with `-u-nu-latn` for amounts, percentages and typed values.
- **Hindi** countries: Western digits in prices; Devanagari digits are not expected. Marathi and Nepali default to Devanagari digits, which matters only if those are added.

## total.spokenNote

Added after `total.spoken` in all four files. It is in the working `en.json`, not yet in HEAD.

## Width

Over the limit (`hint.*` over 38; the English is also over): `hint.anyPrice` in ja, hi, ar; `hint.sheetFailed` in ar (by 2). These should wrap to two lines; check at 320 px. Arabic tax labels total exactly 32. Widths are estimates by character count, not measured; Devanagari and Arabic need a look on a real phone.

## For a native speaker (after second review)

Deal editor rows are shown one per line with a number at the right, then the next row. Example: buy 2, get 1, 100% off, 3 items.

**Hindi**
1. `field.buy` "कितने खरीदें", `field.get` "छूट वाले पीस", `field.percent` "उन पर छूट": do the three rows read as one rule?
2. `field.count` "कितने पीस" with `field.amount` "कुल दाम": means "2 pieces for ₹100".
3. `total.pay` "आप देंगे" (heads the big total) and `share.pay` "देय रकम".
4. `find.percent` "कितनी छूट?", `find.price` "असली दाम?": two buttons choosing what to work out.
5. `find.price`, `hint.tooHigh`: does "असली दाम" mean the price before discount, or could it read as "real cost"?
6. `deals.for` "{amount} में {count}": "3 for ₹100".
7. `tax.added` "बिल में जुड़ेगा": button meaning tax is added at the till.
8. `hint.nearest`: the total typed cannot be reached exactly; this is the closest.
9. छूट versus डिस्काउंट throughout (`app.name` uses डिस्काउंट).

**Japanese**
1. `field.buy` "買う点数", `field.get` "割引になる点数", `field.percent` "その分の割引".
2. `field.count` "点数" with `field.amount` "まとめ価格": "2 items for ¥500".
3. `deal.buyGet` "買うと割引" versus `deal.setPrice` "セット価格": two buttons.
4. `deals.three` "3点で2点分の価格", `deals.set` "2点でセット価格": rows in the deal list.
5. `tax.added` "税抜": button meaning the tag price has no tax and it is added at the till.
6. `line.tax` "外税", `line.taxIncludes` "内税", `line.taxOn` "対象額": receipt lines.
7. `province.title` "現在地の州": sheet for choosing a Canadian province.

**Chinese**
1. `field.buy` "购买件数", `field.get` "优惠件数", `field.percent` "优惠件减": is "优惠件减 100%" clear?
2. `add.deal` "+ 活动": does it read as "add a promotion"? Alternative 促销.
3. `deal.buyGet` "买几件享优惠" versus `deal.setPrice` "组合价".
4. `deals.part` "买{buy}件，另{get}件减{percent}".
5. `line.taxOn` "按{amount}计": sits under or beside "税 8%".
6. `line.equals` inside `line.off`: still "减= 35%" until the change below is made.

**Arabic**
1. `field.buy` "تشتري", `field.get` "تحصل على", `field.percent` "الخصم عليها".
2. `field.count` "تشتري" with `field.amount` "بسعر".
3. `deal.buyGet` "اشترِ واحصل": does the bare phrase work as a button?
4. `deals.quantity` "بلا عرض، أكثر من قطعة فقط".
5. `total.pay` "تدفع" and `total.spoken` read aloud.
6. `line.off`, `line.taxIncludes` with a value being edited, in a right-to-left layout.

## Proposal: a found percentage

The working-backwards line puts "= 35%" into `line.off`, giving "减= 35%" in Chinese. Add a key for this case, used in place of `line.off` when the percentage was worked out. Not added to any file yet (it needs `en.json` and code).

| Key | en | zh-Hans | ja | hi | ar |
|---|---|---|---|---|---|
| `line.offFound` | {value} off | 折扣{value} | 割引 {value} | छूट {value} | خصم {value} |

Result in Chinese: "折扣= 35%" or "折扣≈ 35%", with the amount taken off at the right. es, pt-BR, fr and de would copy their `line.off`. No "extra" version is needed, since Find % off isn't offered with a deal or a second discount. In 折 mode: `line.zheFound` "折扣{value}折", giving "折扣= 6.5折".

## Later

**满300减50** is out of scope for now. It is a new deal kind the engine lacks. Fields 满 [300] 减 [50]. Separate presets 满300减50 (once) and 每满300减50 (repeats: floor(amount ÷ 300) × 50). When short, hint `再买¥20可减¥50`. Default order: item discounts first, then the threshold on what remains, with swap available; real promotions differ (some test the threshold on the original price), so the shopper must be able to change it.

## Second review

A second pass by another machine reviewer, reading each string back into English before comparing. Still no native check. Arabic number agreement, Hindi gender and number, and ja/zh counters were checked: no errors found. `total.spokenNote` was also added to all four.

| Lang | Key | Old | New | Why |
|---|---|---|---|---|
| hi | `line.timesName` | कितने: {count}। बदलें | मात्रा: {count}। बदलें | "कितने" reads as a question and leans plural; मात्रा is neutral for 1 or many |
| hi | `field.buy` | खरीदें | कितने खरीदें | Bare "खरीदें 2" reads as a command button, not a row label |
| hi | `field.get` | पाएँ | छूट वाले पीस | "पाएँ 1" suggests a free gift even when the deal is 50% off; now pairs with "उन पर छूट" |
| hi | `field.count` | खरीदें | कितने पीस | "खरीदें 2 / कुल दाम" read as two actions; this is a quantity |
| hi | `country.now` | अभी | मौजूदा | "अभी" means "right now", not "current choice" |
| ja | `line.taxOn` | 対象 {amount} | 対象額 {amount} | "対象" alone does not say it is an amount; receipts use 〜%対象 with the rate, which this line lacks |
| ja | `hint.nearest` | 近い価格です。支払額は{amount} | 最も近い価格です。支払額は{amount} | "近い価格" is "a nearby price", not the nearest |
| ja | `hint.anyPrice` | どの価格でもこの額になり、元値は出せません | どの価格でもこの額になり、元の価格は出せません | 元値 versus 元の価格 elsewhere |
| ja | `hint.sheetFailed` | 開けません。接続を確認して再度タップ | 開けません。接続を確認して再度タップしてください | Instruction was clipped; recovery text uses ください |
| ja | `field.get` | 特典の点数 | 割引になる点数 | "特典" means a perk or freebie; the deal may be only a percentage off |
| ja | `field.percent` | 特典分の割引 | その分の割引 | Matches the new field.get |
| ja | `deal.buyGet` | 買うとおトク | 買うと割引 | "買うとおトク" ("good value if you buy") did not name the deal type; also mixed おトク and お得 |
| ja | `province.title` | お住まいの州 | 現在地の州 | Wrong meaning: お住まいの州 is where you live; the shopper needs where they are shopping |
| ja | `share.about` | リンク自体に価格が含まれます。当方には見えませんが、リンクを知っている人は見られます。 | リンク自体に価格が含まれます。運営側には見えませんが、リンクを知っている人は見られます。 | 当方 is business-letter wording |
| zh-Hans | `line.taxOn` | 计税额 {amount} | 按{amount}计 | Possible wrong meaning: 计税额 can be read as the tax amount; this is the amount taxed |
| zh-Hans | `line.taxIncludes` | 含税 {value} | 含{value}税 | "含税 8%" next to an amount can read as a tax-inclusive price |
| zh-Hans | `line.taxIncluded` | 价内含税 | 价格含税 | 价内含税 doubles "included" and is accounting wording |
| zh-Hans | `add.removeDeal` | 移除活动 | 删除活动 | keys.removeDeal already says 删除; one verb |
| zh-Hans | `hint.nearest` | 最接近的价格，实付{amount} | 最接近的价格，应付{amount} | Nothing has been paid yet; same term as total.pay |
| zh-Hans | `tax.included` | 价内含税 | 价格含税 | Same term as line.taxIncluded |
| zh-Hans | `deal.buyGet` | 买赠/买减 | 买几件享优惠 | "买赠/买减": 买减 is not a phrase and the slash is unnatural |
| zh-Hans | `deals.three` | 3件只付2件 | 买二送一 | The fixed retail phrase for 3 for 2; "3件只付2件" is a literal rendering |
| zh-Hans | `share.taxIncluded` | 含税 {value} | 含{value}税 | Same as line.taxIncludes |
| zh-Hans | `share.pay` | 实付 | 应付 | 实付 means "actually paid", which a calculation cannot claim |
| ar | `deals.about` | النسب تمثل التوفير الفعلي على كل ما تأخذه. | النسب تمثّل التوفير الفعلي على كل ما تأخذه. | Missing shadda on تمثّل |

## Added when the languages were wired up

Written the same way as the rest, and not seen by a native speaker: `app.shortName`, `app.description`, `menu.language`, `line.offFound`, the thirteen `province.*` names, and in zh-Hans `line.zhe`, `line.zheExtra`, `line.zheFound` and the `zhe.*` strings. zh-Hans `hint.save`, `total.spokenSaved`, `deals.percentOff`, `deals.part` and `keys.unit` changed as the 折 section above sets out.

## Changed for space

No wording was shortened. Where a line was too wide the layout changed instead: Hindi and Arabic put the price per item above a large total.

## Text pages (src/content)

Machine-drafted, not native-checked. Same politeness levels and glossary as the app. Example lines are written as the calculator shows them (zh-Hans in 折: `7折`, `折上8折`, `相当于5.6折`; captions and prose carry the 减30% reading). In zh-Hans and in idioms ("第二件半价", "2点目半額") the digits therefore differ from English; the amounts do not. Arabic prose says دولار / يورو, example amounts use the calculator's `US$` / `€`, and the price × quantity label uses a bare `$` because `US$ × 2` reorders in right-to-left text without isolation.

Android install wording is from Google's Chrome help (answer 9658361): ja インストールしてショートカットを作成, zh-Hans 安装并创建快捷方式, hi इंस्टॉल करें और शॉर्टकट बनाएं, ar التثبيت وإنشاء اختصار. The older "Install app" labels are from general knowledge. "Share" is Apple's: ja 共有, zh-Hans 共享, hi शेयर करें, ar مشاركة.

### Lowest confidence, per language

**hi**
1. `stacked-discounts` `title`, `heading` (छूट पर छूट): is that what people search and say?
2. `help` `roundingTitle`, `roundingText` (राउंडिंग, मुद्रा की सबसे छोटी इकाई)
3. `sales-tax` `includedText` (the divide-by-100-plus-rate sentence)
4. `bogo` `intro`, `setText`
5. `sales-tax` `title` (सेल्स टैक्स और VAT कैलकुलेशन) as a search phrase

**ja**
1. `sales-tax` `intro`, `title` (explaining tax added at the till; 外税 / 内税)
2. `bogo` `title`, `heading` (1点買うと1点無料 as a search phrase; まとめ買い割引 may be searched more)
3. `bogo` `setText`
4. `stacked-discounts` `title` (割引の重ねがけ)
5. `help` `backwardsChoices` (bold label run straight into the sentence)

**zh-Hans**
1. `stacked-discounts` `whyText`, `example` (percent off and 折 side by side)
2. `bogo` savings lines with 约…折
3. `sales-tax` `title` (含税价计算) as a search phrase
4. `privacy` `hostTitle`, `hostText` (网站托管方)
5. `help` `buttons.0` (折 / % / ¥ explanation)

**ar**
1. `sales-tax` and `bogo` example lines in right-to-left layout (amounts, %, ×)
2. `help` `keyboard` (key names and the pasted-price example mixed with Arabic)
3. `bogo` `title`, `heading`, `halfTitle` (اشترِ 1 واحصل على 1)
4. `stacked-discounts` `title` (الخصم فوق الخصم) as a search phrase
5. `help` `roundingText`
