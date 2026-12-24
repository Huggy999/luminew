# Luxury Gift Boxes

Static Russian-language landing page with a gift box configurator. Plain HTML, CSS and JS: no build, no dependencies, no test suite. Launch checklist and the order payload are in `README.md`.

## Commands

```bash
python3 -m http.server 8000                          # then open http://localhost:8000
for f in js/*.js; do node --check "$f" || break; done  # syntax only
```

A syntax pass proves little here. For any change to JS, CSS or HTML, load the page in a browser, use the part you changed, and check that the console is clean. For layout changes also check below 600, 700 and 900 px, where the breakpoints are.

## Code map

- `js/config.js`: global `CONFIG` with prices, timings, palette, contacts, ready-made boxes. Owner-editable, so business values belong here.
- `js/box.js`: global `Box`. `Box.svg(opts)` returns an SVG string. The `.open` class on the `<svg>` lifts the lid; the motion is in `css/style.css`.
- `js/main.js`: state `s`, rendering, order form. After changing `s`, call `update()`.
- Classic scripts, not modules. Load order in `index.html` matters: config, box, main.

## Traps

Most of these fail silently, with no console error.

- **New key in `CONFIG` often needs code too:**
  - `items`: a drawing in `ITEM` (`box.js`), or the item is invisible.
  - `foils`: a gradient in `FOIL` (`box.js`), or it renders as no foil.
  - `fonts`: an entry in `FONT` (`box.js`) and `SAMPLE` (`main.js`), plus `@font-face` and the `document.fonts.load` list. Otherwise it falls back to the serif.
  - `sizes`: a width in the `--bw` map in `main.js`, if the size is used in `collection`.
- **Colors** used by `Box` must be six-digit hex. `#812` produces `NaN` in the SVG.
- **`leadDays`** is not calculated. Keep it equal to the sum of `steps` days without delivery.
- **Text limits** (14 for the name, 22 for the small line) are repeated in `index.html` (`maxlength` and FAQ) and `main.js` (`slice`). Change them all together.
- **Saved state** in `localStorage` (`lgb-box-v1`) overrides the defaults from `collection[0]`. Clear it before judging a change to defaults.
- **Escaping:** `CONFIG` text goes into `innerHTML` mostly unescaped. Anything a visitor types must go through `esc()` or `textContent`.
- **`₽`** is only in the Golos Text font files. In serif prices use `big()`, which wraps it in `.rub`.

## Content

- Visitor-facing text and code comments are in Russian. Keep it that way.
- Prices, timings and materials are placeholders while `demo: true`. Never invent real ones or switch `demo` off; the owner supplies them.
- Do not set `endpoint` without `privacyUrl`: the consent checkbox appears only when `privacyUrl` is set.

## How to work with me

### Talk
- Answer first, reason second. No praise, no apologies, no recap.
- Bad code is bad code. Quote the line, say what breaks, show the fix.
- If my plan is wrong, say so before you write anything. One paragraph, then wait.
- "I don't know" is a valid answer. A made-up API, flag or file is not.

### Work
- Read before you edit. Tell me which files you read.
- Fix the cause with the smallest change. No side refactors. No new packages without my yes.
- Noticed an unrelated problem? Report it, don't fix it.
- Two failed attempts at the same fix means stop. Tell me what you tried and what you are missing.
- Never hide a failure: no empty catch, no skipped check, no hardcoded result.

### Proof
- Run it. Paste the command and the real output, trimmed to the lines that matter.
- "Should work" does not count as done.
- After any change, end with one line: what you did not test.

### Ask first
- Deleting files or data, force push, migrations, deploys, anything that costs money.
