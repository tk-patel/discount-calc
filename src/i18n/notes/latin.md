# Latin-script translations: es, pt-BR, fr, de

**Machine-drafted. No native speaker has checked any of this.** Retail wording comes from general knowledge of shop language. Only the "Add to Home Screen" wording was checked against official pages (2026-12-28). Lengths were counted by script; the screens were not rendered in these languages.

## Forms of address

| Language | Form | Why |
|---|---|---|
| es | tú | The usual app voice in Spain and Latin America. No vosotros, no voseo |
| pt-BR | você | Standard in Brazilian apps and shops |
| fr | vous | Expected from a shop or a tool, in France and Quebec |
| de | Sie | What price tags and receipts say ("Sie sparen"), safe in DE, AT and CH, and already in the design |

Command buttons use each language's usual short form (es "Copiar", de "Link kopieren").

## Add to Home Screen

| Language | Used | Apple iPhone User Guide | Chrome for Android Help |
|---|---|---|---|
| es | Añadir a pantalla de inicio | es-ES the same; es-MX "Agregar a Inicio" | "Instalar y crear acceso directo" |
| pt-BR | Adicionar à Tela de Início | the same | "Instalar e criar atalho" |
| fr | Ajouter à l’écran d’accueil | fr-FR and fr-CA "Sur l’écran d’accueil" | "Installer et créer un raccourci" |
| de | Zu Home-Bildschirm hinzufügen | the same | "Installieren und Verknüpfung erstellen" |

Sources: `support.apple.com/<locale>/guide/iphone/iphea86e5236/ios` and `support.google.com/chrome/answer/9658361?hl=<lang>&co=GENIE.Platform%3DAndroid`.

- fr: Apple's label is not a sentence that works as a menu row, so the verb phrase is used.
- es: one file serves all regions. An es-419 override should say "Agregar a Inicio".
- Install instructions written later should quote the labels in the last two columns for each platform.

## Glossary: es

| Term | Choice | Reason | Rejected |
|---|---|---|---|
| discount | Descuento | Universal | Dto. (kept in reserve for width), Rebaja |
| tax | IVA | Receipt word in Spain, Mexico, Argentina, Colombia, Chile | Impuesto: better for US Spanish speakers and Peru, but not what a till says |
| total to pay | A pagar | Short enough for the total's label column | Total a pagar |
| deal | Oferta | Understood everywhere | Promo, Promoción |
| receipt | Recibo | Neutral | Ticket (common in Spain and Mexico), Boleta, Factura |
| BOGO | 2×1 | The shop sign itself | Compra 1, llévate 1 gratis |
| second half price | 2.ª unidad al 50 % | Standard shelf label | Segundo a mitad de precio |
| 3 for 2 | 3×2: paga 2, lleva 3 | Standard sign | |
| amount | Importe | Receipt word | Monto (Latin America only), Cantidad (also means quantity) |
| each | c/u | Price-tag abbreviation | cada uno (too long). A screen reader may spell "c/u" |
| off (in lists) | −{percent} | Price-tag style | "de descuento" |

## Glossary: pt-BR

| Term | Choice | Reason | Rejected |
|---|---|---|---|
| discount | Desconto | Universal | OFF (tag slang) |
| tax | Imposto | Brazil has no single VAT on receipts | IVA, ICMS, Tributos |
| total to pay | A pagar | Fits the label column | Total a pagar |
| deal | Oferta | Neutral | Promoção (long) |
| receipt | Recibo; nota fiscal in the tax hint | "Cupom" also means coupon | Cupom, Nota |
| BOGO, 3 for 2 | Leve 2, pague 1; Leve 3, pague 2 | The shop sign itself | Compre 1, ganhe 1 |
| second half price | 2ª unidade pela metade | Natural | 2ª unidade com 50% OFF (also good, longer) |
| tax rate | Taxa | Plain | Alíquota (correct but technical) |

## Glossary: fr

| Term | Choice | Reason | Rejected |
|---|---|---|---|
| discount | Réduction | Natural in France and Quebec | Rabais (mostly Quebec), Remise (in Quebec often a mail-in rebate) |
| tax | Taxes | Quebec has TPS and TVQ; "taxes incluses" also works in France | TVA (France only; in Quebec it is a TV network) |
| total to pay | À payer | Fits, natural | Total à payer |
| deal | Offre | Neutral | Promo, Spécial (Quebec) |
| receipt | Reçu | Both | Ticket de caisse (France), Facture |
| BOGO | 1 acheté, 1 gratuit | Both | 1 acheté, 1 offert (more France) |
| added at checkout | À la caisse | Both, short | En caisse, En sus |
| 3 for 2 | 3 pour le prix de 2 | Both | 3 pour 2 |
| buy X, Y free | Achetez {buy}, {get} en cadeau | "en cadeau" never changes with number | gratuit(s), offert(s) |

## Glossary: de

| Term | Choice | Reason | Rejected |
|---|---|---|---|
| discount | Rabatt | Universal | Nachlass |
| extra discount | Extra {value} Rabatt | Retail wording, 8 characters shorter than the design's | Zusätzlich {value} Rabatt |
| tax | MwSt. | Receipts in DE and CH, understood in AT | USt., Steuer (better for tax added abroad) |
| total to pay | Zu zahlen | Till wording | Summe, Gesamtbetrag |
| deal | Angebot | Universal | Aktion (also good) |
| receipt | Beleg | Neutral across DE, AT, CH | Kassenbon (DE), Quittung, Kassenzettel |
| BOGO | 1 kaufen, 1 gratis | Shop wording | 2 für 1 |
| second half price | 2. zum halben Preis | Natural | 2. Artikel 50 % |
| each | je {amount} | Price-tag wording | pro Stück |
| Close | Schließen | No equally natural word without ß | Swiss spelling "Schliessen" |

## For a native speaker: check these first

Lowest confidence first.

| Confidence | Keys | Question |
|---|---|---|
| Low | es `field.buy`, `field.get`, `field.percent`, `field.count`; same keys in pt-BR, fr, de | Deal editor rows are read as "Buy 2 / Get 1 / Discount on those 100%". Do they read as one rule? |
| Low | es, de `line.tax*`, `add.tax`, `tax.*` | Is IVA / MwSt. acceptable when the shop is in a country with sales tax? |
| Low | fr `line.tax`, `add.tax`, `line.taxIncludes`, `tax.name` | Does "Taxes" read naturally in France? |
| Low | fr `line.extraOff`, `share.extra` | "Autre réduction" / "En plus": what would a shop print? |
| Low | es `tax.added` "Se suma"; de "Kommt dazu" | Clear on a button that short? |
| Low | es, pt-BR `keys.next` "Seguir" / "Próximo"; es `hint.rate` "tasa" | Would a Spanish speaker expect "Sig." and "tipo"? |
| Low | de `hint.nearest` | "Nächstliegender Preis" is stiff |
| Medium | es, pt-BR, fr, de `line.swap` | It swaps the order of two discounts. Is that clear? |
| Medium | pt-BR `deals.half`, `deals.part`, `deals.free` | Natural shelf wording? |
| Medium | fr `field.percent` "Leur réduction"; `country.title` | France and Quebec both |
| Medium | es `total.each`, `deals.half` | "c/u" and "2.ª unidad" in Latin America |
| Higher | totals, discount lines, sheet and menu buttons | Standard wording |

## Width

- Within every stated limit except some long `hint.*` explanations (`anyPrice`, `freeAll`, `unreachable`, `sheetFailed`). They are in a paragraph that wraps; the English `anyPrice` and `freeAll` are over 38 too.
- `menu.install` in de is 29 characters. Check it at 320px.
- `country.title` in pt-BR is 22 characters in the larger title size. Check it at 320px.


## Second review

Reviewed by the translator of the non-Latin files. Still machine work, not native-checked. Where this section differs from the glossaries, lengths or questions above, this section is current: the tax word is now generic in es and de.

| Lang | Key | Old | New | Why |
|---|---|---|---|---|
| es | `line.tax` | IVA {value} | Impuesto {value} | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `line.taxIncludes` | Incluye {value} de IVA | Incluye {value} de impuesto | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `line.taxIncluded` | IVA incluido | Impuesto incluido | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `line.withoutTax` | Sin IVA | Sin impuesto | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `add.tax` | + IVA | + Impuesto | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `field.tax` | Tasa de IVA, en porcentaje | Tasa del impuesto, en porcentaje | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `tax.name` | Cómo se aplica el IVA | Cómo se aplica el impuesto | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `tax.off` | Sin IVA | Sin impuesto | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `keys.removeTax` | Quitar IVA | Quitar impuesto | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `share.tax` | IVA {value} | Impuesto {value} | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `share.taxIncluded` | IVA incl. {value} | Impuesto incl. {value} | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| es | `tax.added` | Se suma | Más impuesto | "Se suma" does not say what or when; "más impuesto(s)" is how shops say the tax is on top |
| es | `field.percent` | Descuento en esos | Con descuento de | Number-neutral ("those" was wrong for 1 item) and reads straight on from the row above: buy 2, get 1, with a discount of 100 % |
| es | `field.qty` | Cuántos compras | Cuántos llevas | "Cuántos compras" can exclude the free ones; the field is the total taken home |
| es | `hint.rate` | La tasa aparece en cualquier recibo | Mira la tasa en un recibo reciente | "recent" was lost: an old receipt can show an old rate |
| es | `total.spokenNote` | (missing) | {total}. {note} | New key in en.json |
| pt-BR | `field.get` | E leve | E mais | "Compre 2 / E leve 1": in Brazil "leve" is the total taken home ("leve 3, pague 2"), so it reads as taking 1 in all |
| pt-BR | `field.percent` | Desconto nesses | Com desconto de | Number-neutral ("those" was wrong for 1 item) and reads straight on from the row above: buy 2, get 1, with a discount of 100 % |
| pt-BR | `hint.rate` | A taxa aparece na sua nota fiscal | Veja a taxa em uma nota fiscal recente | "recent" was lost |
| pt-BR | `total.spokenNote` | (missing) | {total}. {note} | New key in en.json |
| fr | `field.percent` | Leur réduction | Avec réduction de | Number-neutral ("those" was wrong for 1 item) and reads straight on from the row above: buy 2, get 1, with a discount of 100 % |
| fr | `share.extra` | En plus {value} | Extra {value} | "En plus 20 %" reads like packaging for 20 % more product free, not money off |
| fr | `deals.quantity` | Sans offre, plusieurs | Plusieurs, sans offre | Old order "Without offer, several" read as two fragments |
| fr | `total.spokenNote` | (missing) | {total}. {note} | New key in en.json |
| de | `line.tax` | MwSt. {value} | Steuer {value} | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `line.taxIncludes` | Inkl. {value} MwSt. | Inkl. {value} Steuer | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `line.taxIncluded` | Inkl. MwSt. | Inkl. Steuer | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `line.withoutTax` | Ohne MwSt. | Ohne Steuer | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `add.tax` | + MwSt. | + Steuer | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `field.tax` | Mehrwertsteuersatz in Prozent | Steuersatz in Prozent | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `tax.name` | So wird die MwSt. berechnet | So wird die Steuer berechnet | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `tax.off` | Ohne MwSt. | Ohne Steuer | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `keys.removeTax` | MwSt. entfernen | Steuer entfernen | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `share.tax` | MwSt. {value} | Steuer {value} | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `share.taxIncluded` | Inkl. MwSt. {value} | Inkl. Steuer {value} | Generic tax word: IVA / MwSt. is wrong where the shop has sales or consumption tax |
| de | `tax.added` | Kommt dazu | Zzgl. Steuer | "Kommt dazu" does not say what; "zzgl." is the German price-tag word for tax on top |
| de | `hint.rate` | Der Satz steht auf jedem Beleg | Der Steuersatz steht auf neuen Belegen | "Der Satz" alone also means "the sentence"; "recent" was lost |
| de | `hint.nearest` | Nächstliegender Preis. Ergibt {amount} | Ungefährer Preis. Ergibt {amount} | "Nächstliegender" is stiff; matches the ≈ sign |
| de | `hint.anyPrice` | Jeder Preis ergibt diese Summe, es gibt also keinen zu finden | Jeder Preis ergibt diese Summe, daher ist keiner bestimmbar | "es gibt also keinen zu finden" is a literal calque |
| de | `field.percent` | Rabatt darauf | Mit Rabatt von | Number-neutral ("those" was wrong for 1 item) and reads straight on from the row above: buy 2, get 1, with a discount of 100 % |
| de | `deal.buyGet` | X kaufen, Y dazu | Mengenrabatt | "X kaufen, Y dazu" reads as algebra |
| de | `line.swap` | Andersherum | Reihenfolge tauschen | "Andersherum" does not say what is turned round |
| de | `find.percent` | Rabatt in % | Rabatt in % | Non-breaking space, so % cannot wrap alone |
| de | `total.spokenNote` | (missing) | {total}. {note} | New key in en.json |

### Remaining doubts for a native speaker

The deal editor is a column of rows, each a label and a number, read top to bottom as one rule: "Buy 2 / Get 1 / Discount 100 % / How many 3". "Tax" must work in any country.

**es** (cover Spain and Latin America)
1. `field.get` "Y llévate" (deal row, number follows): does "Compra 2 / Y llévate 1" mean 1 more, not 1 in all?
2. `field.percent` "Con descuento de": third row, applies to the items just got.
3. `tax.added` "Más impuesto" (button beside "Incluido" / "Sin impuesto"): or "Se suma al pagar", "+ impuesto"; "impuestos" plural?
4. `line.tax`, `line.taxIncludes` (receipt line "Impuesto 8,25 %"): singular acceptable in Spain and Mexico, where a till says IVA?
5. `keys.next` "Seguir" (keypad key, moves to the next field, 7 characters max): or "Sig."?
6. `deals.part` "Compra {buy}, {get} con −{percent}" (list and receipt line): does "con −50 %" read well?
7. `total.each` "{amount} c/u" (under the total): Latin America?
8. `hint.rate` "tasa" or "tipo" (Spain)?

**pt-BR**
1. `field.get` "E mais" (deal row "Compre 2 / E mais 1").
2. `field.percent` "Com desconto de" (third row).
3. `deals.part` "Compre {buy}, {get} com −{percent}": or "com {percent} OFF"?
4. `tax.added` "No caixa" (button beside "No preço" / "Sem imposto"): clear that tax is added there?
5. `line.swap` "Inverter a ordem" (button swapping two stacked discounts).
6. `hint.rate` (shown when asking for a tax rate): do receipts in Brazil show a usable rate at all?

**fr** (France and Quebec)
1. `field.get` "Obtenez" (deal row "Achetez 2 / Obtenez 1"): or "Recevez", "En plus"?
2. `field.percent` "Avec réduction de" (third row).
3. `line.tax`, `add.tax`, `line.taxIncludes` "Taxes": natural in France?
4. `line.extraOff` "Autre réduction {value}" (second stacked discount): what would a shop print?
5. `share.extra` "Extra {value}" (same line on the shared text receipt).
6. `tax.added` "À la caisse" (button beside "Incluses" / "Sans taxes").
7. `country.title` "Où achetez-vous ?" (sheet title).

**de** (DE, AT, CH)
1. `field.get` "Dazu" (deal row "Kaufen 2 / Dazu 1").
2. `field.percent` "Mit Rabatt von" (third row).
3. `tax.added` "Zzgl. Steuer" (button beside "Im Preis" / "Ohne Steuer").
4. `line.tax`, `line.taxIncludes` "Steuer": odd where a receipt says MwSt. or USt.?
5. `deal.buyGet` "Mengenrabatt" (switch beside "Festpreis"; covers buy X get Y).
6. `hint.nearest` "Ungefährer Preis. Ergibt {amount}": shown when no exact price gives the typed total.
7. `menu.install` (29 characters, menu row).

### Where a country-specific tax word would be better

A per-country label (not per language) could replace the generic word: **IVA** in Spain, Mexico, Argentina, Colombia, Chile and most of Latin America (es), and Portugal (pt); **TVA** in France, Belgium, Switzerland, Luxembourg (fr); **MwSt.** in Germany and Switzerland, **USt./MwSt.** in Austria (de); **IGV** in Peru. The US, Canada, Brazil and Japan keep the generic word ("TPS/TVQ" is two taxes, so Quebec stays "Taxes").

## Added when the languages were wired up

Written the same way as the rest, and not seen by a native speaker: `app.shortName` and `app.description` (the home-screen name and the search description), `menu.language`, `line.offFound` (a discount whose percentage was worked out, as proposed above) and the thirteen `province.*` names.

## Changed for space

| key | was | now | why |
|---|---|---|---|
| pt-BR `deals.half` | 2ª unidade pela metade | 2ª unidade com 50% | cut off on the receipt at 320 px |
| fr `hint.save` | Vous économisez {amount}, {percent} | Économie : {amount}, {percent} | ran to two lines with the phone on its side |

## Text pages (`src/content/`)

Machine-drafted, not native-checked. Button and line names are copied from the app strings. Amounts use the language's default format, as the example calculator does; a visitor with a regional locale (es-MX, de-CH) will see the calculator format differently from the fixed example text.

**Deliberate differences from the English**

- Deal names follow the app, so digits differ: 2×1, 3×2, "Leve 2, pague 1", "Le 2e à moitié prix", "2. zum halben Preis".
- fr iPhone step quotes Apple's «Sur l’écran d’accueil», not the app's `menu.install`.
- Android step quotes Chrome Help's "install and create shortcut" label, plus Add to Home screen.
- `$1,299.00 or 1.299,00 €` (paste example) is left as written: it shows that both styles work.
- Keyboard keys are given as printed: es Intro, Retroceso; fr Entrée, Retour arrière, Échap; de Rücktaste.

### Check these first

**es**
1. `sales-tax.intro` and heading: "Impuesto sobre las ventas" with «sales tax».
2. `help.roundingTitle`, `roundingText`: "céntimo" and "caja" for Latin America (centavo).
3. `help.install`: menu labels differ by region and Chrome version.
4. `stacked-discounts.title` "Descuentos acumulados": is this what people search?
5. `privacy.hostText`, `shareText`: "servidor web" for "web host"; meaning must stay exact.

**pt-BR**
1. `stacked-discounts.title` "Desconto em cima de desconto": search wording.
2. `sales-tax` pages: amounts show "$ 80,00" and "€ 80,00", as the calculator does.
3. `bogo` pages: "Leve 2, pague 1" for "buy one, get one".
4. `privacy.hostText`: "servidor do site".
5. `help.install`: Android menu labels.

**fr**
1. `sales-tax`: "Taxe de vente" and "TVA" beside the app's "Taxes", for both France and Quebec.
2. `help.roundingText`: "cent" (France says centime, Quebec cent or sou).
3. `stacked-discounts.intro`: "20 % de plus en caisse".
4. `bogo.halfText`, `description`: "sur les deux" for "off the pair".
5. `privacy.hostText`: "hébergeur web".

**de**
1. `sales-tax`: "Sales Tax" / "Verkaufssteuer" and the app's "Steuer" beside "MwSt.".
2. `common.stacked-discounts`, title: "Rabatt auf Rabatt".
3. `help.backwardsChoices[1]`: "einen Artikel mit einem Preisschild von …" for "a price tag of …".
4. `help.install`: Android menu labels.
5. `privacy.hostText`: "Webhoster".
