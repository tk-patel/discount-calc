# Tax data notes (checked 2026-12-28)

61 countries and all 13 Canadian provinces and territories have a rate. All standard rates match the PLAN section 6 seed table and special cases.

## `scheduled` field

`scheduled: [{from, standardRate, reducedRates, sourceUrl, checkedOn}]`, sorted by date. From local date `from`, the item replaces both `standardRate` and `reducedRates`. The top-level values are those valid on 2026-12-28, so **the app must apply `scheduled`**. Only enacted changes read in an official source are listed.

## Scheduled and upcoming changes

| When | Country | Change |
|---|---|---|
| 2027-01-01 | **VN** | 8% ends; 10% from 1 Jan 2027, no extension ([government portal, 28 Dec 2026](https://xaydungchinhsach.chinhphu.vn/tu-1-1-2027-ket-thuc-chinh-sach-giam-2-thue-gia-tri-gia-tang-119261228121252129.htm)). In `scheduled`. |
| 2027-04-01 to 2029-03-31 | JP | Food rate 8% to **1%**, back to 8% from 1 Apr 2029; standard stays 10% ([NTA Q&A](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/pdf/0026008-127_qa.pdf), Q1-1 and Q1-8; enacted 14 Dec 2026). In `scheduled`. Newspaper subscriptions stay at 8%, so the period lists ["1", "8"]. |
| 2027-01-01 | KZ | Reduced rate on listed medicines and medical goods 5% to 10% ([decree 1204](https://old.adilet.zan.kz/rus/docs/P2500001204)). In `scheduled`, which leaves ["10"]. |
| 2027-09-30 | TH | The temporary 7% rate runs to 30 Sep 2027. Recheck before then. |

## Other items on or after 2027-01-01 (no change to any standard rate found)

- PE: total stays 18%; the split moves to 15% IGV + 3% municipal.
- IS: the 2027 budget bill proposes moving bathing-lagoon admission from 11% to 24%. Seen in search results only; passage not confirmed.
- CH: the increase to 8.5% (from 2028) was rejected on 29 Nov 2026. Search results from admin.ch only.
- IL: 2027 budget proposals concern exemptions; PH: bills to cut 12% to 10% are not law. Search results only.
- BR: the consumption tax reform phases in from 2027. From background knowledge, not checked. No single rate either way.
- Not exhaustive: EU states and most others were not each checked for announced 2027 changes.

## Weaker sources (rate read on the page, but not ideal). Worth a second look

| Country | Issue |
|---|---|
| EU 27 except AT | European Commission "Your Europe" table (page dated 13 Jul 2026), not national authorities. Reduced rates exclude zero and parking rates. It missed Austria's 4.9% rate, so other recent cuts may be missing too. |
| IL | Bank of Israel annual report chapter. gov.il pages returned no readable content. |
| KR | Korea Legislation Research Institute English translation of the VAT Act, not the tax authority. |
| IS | Government Offices page; the tax authority site did not respond. |
| RS | Finance Ministry explanation from 2012 (states 20%). purs.gov.rs did not respond, so the reduced 10% is left out. |
| EG | Tax Authority executive regulations, translation updated Jan 2023. |
| PH | BIR Revenue Regulations 9-2021 (scanned PDF, 2021). |
| PK | Sales Tax Act as amended to 30 Jun 2025 (18%). An older FBR web page still says 16%. |
| AR | Infoleg consolidated VAT law; long page, rate is in the second part. |
| TH | Revenue Department release of 27 Jul 2026 says the Cabinet approved the extension. Royal Decree 807 is listed at rd.go.th/21221.html, but its PDF text could not be decoded. |
| MX | SAT border-incentive FAQ 2026, which states the 16% general rate. The 8% border rate is a regional incentive and is not listed. |
| EC | SRI circular of March 2026 (15%). The SRI web page still shows an outdated 13%. |
| NG | Nigeria Revenue Service circular. Its web page sits behind a bot check, which was not bypassed. |

PDF sources (TR, IL, PK, MX, EC, EG, PH, NG, TH, ID) were read by extracting their text locally.

Austria was rechecked on [oesterreich.gv.at](https://www.oesterreich.gv.at/de/lexicon/M/Seite.991672): 20%, 10%, 13% and 4.9% (selected basic foods, from 1 Jul 2026).

## Deliberately without a rate

- US: varies by state and locality; tax off.
- CA: by province (`canada.json`, from canada.ca; BC, MB, SK and QC totals are GST plus the PST/QST shown on that page).
- BR, IN: no single rate.
- HK, KW, QA: no VAT/GST.
- Every other country: not in the seed table, so not checked. `taxMode`, `taxName` and `currency` for these come from general knowledge and are **not verified**. "Tax" is used where unsure.

No seed country was left without a rate.

## Coverage and currencies

- 249 entries: all ISO 3166-1 codes except AQ (no currency), plus Kosovo as XK (user-assigned code, named by `Intl.DisplayNames`; EUR, VAT included, no rate, not checked). No time zone maps to XK, because tzdata has no Kosovo zone (Europe/Belgrade maps to RS).
- Only Bulgaria's euro adoption (1 Jan 2026) was checked today. CW/SX XCG, SL SLE, HR EUR and the rest are from general knowledge.
- ZW is ZWG (official currency); US dollars are very widely used there.

## Time zones

Generated from the system tzdata 2026c (`zone.tab`, plus links from `tzdata.zi`). Choices made by hand:

- Links that tzdata merges across borders point to the real country: Iceland to IS, Atlantic/Jan_Mayen to SJ, Africa/Asmera to ER, Africa/Timbuktu to ML, America/Coral_Harbour to CA, America/Virgin to VI, Pacific/Johnston to UM, Pacific/Truk, Ponape and Yap to FM.
- Antarctic zones map to the operating country (McMurdo and South_Pole NZ, Casey, Davis and Mawson AU, DumontDUrville TF, Palmer US, Rothera GB, Syowa JP, Troll NO, Vostok RU) because AQ has no entry.
