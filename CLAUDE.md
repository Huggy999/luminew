# Luxury Gift Boxes

Static landing page and gift box configurator. Plain HTML, CSS and JS: no build step, no dependencies, no package.json. Keep it that way.

## Commands

- Run: `python3 -m http.server 8000`
- Check (under a second, also runs from hooks): `node .claude/tools/check.mjs`
- What still blocks launch: `node .claude/tools/check.mjs --launch`
- Browser test, desktop and phone, prints screenshot paths: `node .claude/tools/smoke.mjs` (needs Playwright)

After a visual change, run the browser test and look at the screenshots before calling it done.

## Where things live

- `js/config.js`: everything the owner edits (prices, colors, sizes, items, lead times, contacts, endpoint). Business values go here, never into `main.js`.
- `js/box.js`: `Box.svg(opts)` returns the box as an SVG string. Every box on the page comes from it.
- `js/main.js`: state `s`, controls, corporate quote, order form. `update()` redraws everything; call it after changing `s`.
- `css/style.css`: page colors are variables (`--wall`, `--ink`, `--deep`, `--pale`, `--shade`) that `sync()` sets from the chosen box color. Don't hardcode palette colors.

Scripts are classic, not modules. They share globals and load in this order: config, box, main.

## Rules that are easy to break

- All visible text and code comments are in Russian. Prices go through `money()`, counts through `plural()`.
- User text reaches `innerHTML`, so it must pass through `esc()` or be set with `textContent`.
- Colors in `config.js` must be six-digit hex (`#8a1230`), because `box.js` parses them.
- Limits of 14 characters (name) and 22 (small line) are repeated in `index.html` and `main.js`. Change them together.
- Saved state is in localStorage under `lgb-box-v1`. If the shape of `s` changes, change the key or validate the old data.
- If `endpoint` is set, `privacyUrl` must be set too: it turns on the consent checkbox.
- Prices, lead times and materials are placeholders while `demo: true`. Never invent real ones or turn `demo` off; ask the owner.
