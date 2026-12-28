# Words for the text pages

The guides, help, privacy and "not found" pages keep their words here: one folder per page, one file
per language. No file needs any change to code or markup.

    src/content/common/en.json           the words every page shares (links, "You pay")
    src/content/help/en.json
    src/content/privacy/en.json
    src/content/404/en.json
    src/content/stacked-discounts/en.json
    src/content/sales-tax/en.json
    src/content/bogo/en.json

## Translating a page

1. Copy `en.json` in the page's folder to the language's code, next to it:
   `es.json`, `pt-BR.json`, `fr.json`, `de.json`, `hi.json`, `ja.json`, `zh-Hans.json`, `ar.json`.
2. Do the same once for `common/`. No page of a language is built without its `common` file.
3. Translate the text **between the quotes on the right of each `:`** and inside the lists. Leave the
   names on the left exactly as they are, and keep every list the same length.
4. Build. The page appears at `/<code in lower case>/<page>/` (the "not found" page at the same
   pattern with `404`), links to it appear by themselves, and the sitemap and hreflang tags include it.
   Until a page has a file, links from that language go to the English page and say so.

## Inside the text

| Write | Shows |
|---|---|
| `**+ Discount**` | **+ Discount** in bold |
| `` `Tab` `` | a keyboard key (help page) |

Nothing else is special: no HTML. A straight quote mark inside the text must be written `\"`; curly
quotes (“ ” « » „) need nothing.

- Names of buttons and lines must be the ones the calculator itself shows in that language:
  take them from `src/i18n/<code>.json` (`add.discount`, `add.deal`, `keys.new`, `total.pay`, …).
- For "Add to Home Screen", see the notes in `src/i18n/notes/`.
- Worked examples: `lines` is a list of `[label, amount]` pairs. Write amounts as the language writes
  them (`80,00 $`), but **never change a number**: they are checked sums. The calculator that opens
  from an example holds the same numbers.
- In Arabic write an amount as the number and then its sign (`40.00 US$`, `80.00 €`), with no
  direction marks: the build adds them, so it reads as the calculator's own amounts do.
- `title` is the browser tab's title (the site's name is added). `heading`, where a page has one, is
  the large heading; without it the title is used. `description` is what search engines show.
