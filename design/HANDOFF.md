# Till receipt: handoff to the coding agent

**See it:** open [index.html](index.html). It shows all 40 states and has a Dark switch. Each state is also a plain page in `screens/`.

**Use it:** `tokens.css` and `receipt.css` are meant to go into the app as they are. Split `receipt.css` by component if you like, but keep the values. `build.mjs` only draws the mockups; don't ship it or reuse its sums. The real engine follows PLAN.md section 5.

If this file and PLAN.md disagree on behaviour, PLAN.md wins. On appearance, this wins.

---

## The idea to protect

- **The paper is only as long as its contents** and is pinned to the slot above the keys. Adding a line pushes the paper up. The total and the keys never move.
- **Lime means savings. Nothing else is ever lime:** not buttons, links, focus rings or success messages.
- **No red.** Problems are explained in plain words, in the same place as the savings line.
- Nothing ever covers the keys except a sheet the user opened. No toasts, no popups.

## Structure

```
.app                 fills the window; every size rule responds to this box
  .till              the machine
    .bar             country, menu
    .feed            empty space above the paper; install hint goes here
      .paper
        .lines       scrolls when there are too many lines
          .row       one receipt line
          .swap      "Other way round"
        .adds        + Discount, + Deal, + Tax
        .total       You pay, then .under (savings, hint, message or Undo)
    .slot
    .chips or .modes changes with the line being edited
    .keys
```

A `.row` is: label, dotted leader, amount. A second `<span>` inside the label is optional detail, such as "on $44.80". It disappears by itself when there isn't room.

## What's active, and what the strip above the keys shows

| Editing | Strip | "% / $" key |
|---|---|---|
| Price | Percent chips. They act on the **first** discount | Quiet, does nothing |
| A discount | Percent chips. They act on **that** discount | Side in use is underlined |
| Tax | Added at checkout / In the price / No tax | Quiet |
| You pay | Find % off / Find original price | Quiet |
| Deal details | Buy some, get some / Set price | Percent side underlined on "Discount on those", otherwise quiet |

- Chips run 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90. Open scrolled past the 5, so 10 is first.
- With two or more discounts, or a deal, "Find % off" isn't offered. If only one choice is left, show it alone, already selected.

## Three looks for a value

| Class | Means | Next digit |
|---|---|---|
| `.sel` (solid block) | Selected whole, just tapped | Replaces it |
| `.typing` (underline and caret) | Digits being typed | Added to the end |
| `.found` (outline, starts with `=` or `≈`) | We worked this out | Tapping it makes it a normal value |

After a chip is tapped while Price is active, Price becomes `.sel`, ready for the next item (screen 03).

## Keys

- **⌫** on a typing value removes one digit. On a selected value it clears it. On an already empty discount, deal or tax line it removes the line.
- **Next** goes Price → each discount → tax → Price. If there is no discount yet, it adds an empty one.
- **New** clears price, discounts and deal. "Receipt cleared, Undo" replaces the hint for 5 seconds, or until the next key.
- **Decimal key** shows the local separator. For currencies without decimals it is hidden, and the other keys stay put.
- Keys stay left to right in every language, as in screen 34.
- Focus stays on the value being edited. Tapping a key must not move it.

## Rules the pictures can't show

- **Add buttons:** "+ Discount" goes away at five. "+ Deal" goes away once there is a deal. "+ Tax" shows only when tax is off.
- **Labels:** the first discount is "30% off", later ones "Extra 20% off". With a deal, every discount says "Extra".
- **Swap:** shown under the selected discount when swapping it with the one above changes the total. If the first is selected, compare with the one below. Tapping swaps the two.
- **Included tax** is a quiet line (`.quiet`). When tapped it turns normal and "Without tax" appears beneath.
- **Nearest price:** if two prices are equally near, use the **lower** one. Show what it really comes to.
- **Percent found** shows at most one decimal. The money amount is always exact.
- **Total size:** set `--n` to the number of characters in the total. The CSS does the rest.
- **Too many lines:** add `.more` to `.lines` only while something is hidden above, and scroll the edited line into view.
- **Per item:** add `.each` to `.total`. If it doesn't divide evenly, round to the nearest cent.
- **Install hint:** second visit onward, empty receipt only, shown once. Never below 600px tall. It stays in the menu.
- **Offline:** the word sits beside the country. It is hidden below 600px tall. Nothing else changes.

## Sizes

All breakpoints respond to `.app`, not the window.

| When | Change |
|---|---|
| 600px tall or less | Tighter. Add buttons move to the top bar |
| 350px wide or less | Narrower margins, 13px receipt text |
| 740px tall or more | Bigger lines, total and keys |
| 600px wide and 600px tall or more | Till is 430 × up to 820, centred |
| On its side (≤ 480 tall, ≥ 560 wide) | Receipt left, keys right |

## Motion

| What | Time | How |
|---|---|---|
| Key press | 60 ms | Moves down 1px, darkens |
| Total changes | 120 ms | `.roll`: rises slightly into place |
| Line added | 140 ms | `.new`: grows from nothing, pushing the paper up |
| Line removed | 140 ms | The reverse |
| Sheet opens | 140 ms | Rises from the slot. Closes the same way |

Typing never waits for motion: show the new value at once and restart the animation. Everything stops under reduced motion, which the CSS already handles.

## Accessibility

- Editable values become `<input type="text" inputmode="none">` with real labels (PLAN.md section 7). The mockups use plain text. Style the input to look the same.
- Total: `aria-live="polite"`, spoken about 600 ms after typing stops: "You pay $48.50. You save $35.20, 44% off".
- Delete's spoken name says what it will do: "Delete digit", "Clear", "Remove discount".
- `.chips` buttons use `aria-pressed`. `.modes` is a radio group, moved with arrow keys.
- Sheets trap focus, close with Escape, and return focus to what opened them.
- Dotted leaders are decoration. Hide them from screen readers.
- Physical keyboard: digits, `.` or `,`, `%`, Backspace, Tab, Enter as Next, Escape to close.

## Words

Put every string in `i18n/en.json` exactly as shown in the screens.

| Where | Text |
|---|---|
| Empty | Type the price, then tap a discount |
| Price only | Tap a discount |
| Savings | You save {amount}, {percent} off |
| First tax rate | Your rate is on any recent receipt |
| Nearest | Nearest price. It comes to {amount} |
| Too high | That's more than the original price |
| Deal saves nothing | No saving with this deal |
| After New | Receipt cleared · Undo |
| Offline | Offline |

Use whole sentences with placeholders. Never build a sentence from pieces: word order changes between languages.

## Font

Martian Mono, condensed width (75%), weights 400–700. Host it with the app; the mockups load it from Google Fonts. The basic set (letters, digits, main currency signs) measured **15.4 KB** against a 25 KB limit. Arabic, Hindi, Japanese and Chinese use the phone's own font. Check that ₹ ₩ ₺ ₽ ৳ and accented letters look right.

## Browser support

Needs container queries, `dvh` and `:has()`: Safari 16, Chrome 108, Firefox 121 or newer. On older browsers the calculator must still work, even if it looks plainer.

## Not settled

- **Real phones.** Checked in desktop Chromium and WebKit only. Phase 0 decides whether the on-screen keys work with iPhone text fields. If not, the phone's own keyboard replaces `.keys` and the paper sits above it.
- **Bright light.** Look at both themes in a real shop.
- **German and Arabic text** is placeholder, to test space. A native speaker must write the real thing.
- **US tax rate help.** The design says to look at a recent receipt. PLAN.md also allows a link to the state's rate page; it isn't drawn.
