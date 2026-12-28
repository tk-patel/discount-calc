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
