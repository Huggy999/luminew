// Быстрая проверка сайта без зависимостей.
//   node check.mjs           ошибки в коде и config.js
//   node check.mjs --launch  плюс то, что мешает запуску
//   node check.mjs --hook    для хуков Claude Code: ошибки в stderr, код 2
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const hook = process.argv.includes('--hook'), launch = process.argv.includes('--launch');
const errors = [], blockers = [];
const need = (ok, msg) => { if (!ok) errors.push(msg); };

// Stop-хук уже вернул Claude к работе один раз: второй раз не держим
if (hook) {
  try { if (JSON.parse(readFileSync(0, 'utf8')).stop_hook_active) process.exit(0); } catch {}
}

const read = f => { try { return readFileSync(join(root, f), 'utf8'); } catch { errors.push(`${f}: file is missing`); return ''; } };
const html = read('index.html'), css = read('css/style.css');
const js = Object.fromEntries(['js/config.js', 'js/box.js', 'js/main.js'].map(f => [f, read(f)]));

for (const [f, src] of Object.entries(js)) {
  try { new vm.Script(src, { filename: f }); }
  catch (e) { errors.push(`${(e.stack || '').split('\n')[0]}: ${e.message}`); }
}

/* ---------- разметка и файлы ---------- */
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
for (const id of new Set(ids.filter((v, i) => ids.indexOf(v) !== i))) errors.push(`index.html: duplicate id "${id}"`);
for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) need(ids.includes(id), `index.html: link to missing #${id}`);
for (const [, id] of html.matchAll(/\s(?:for|aria-labelledby)="([^"]+)"/g)) need(ids.includes(id), `index.html: reference to missing id "${id}"`);
for (const id of new Set([...js['js/main.js'].matchAll(/\$\('([\w-]+)'\)/g)].map(m => m[1]))) need(ids.includes(id), `js/main.js: $('${id}') has no element in index.html`);
const local = u => u && !/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(u);
for (const [, u] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) if (local(u)) need(existsSync(join(root, u)), `index.html: missing file ${u}`);
for (const [, u] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (local(u)) need(existsSync(join(root, 'css', u)), `css/style.css: missing file ${u}`);

/* ---------- config.js ---------- */
let C;
try { C = vm.runInNewContext(js['js/config.js'] + '\n;CONFIG', {}, { timeout: 1000 }); }
catch (e) { if (!errors.length) errors.push(`js/config.js: ${e.message}`); }
if (C) try {
  const bad = (ok, msg) => need(ok, `js/config.js: ${msg}`);
  const has = (set, k) => Object.hasOwn(C[set], k);
  const hex = v => /^#[\da-f]{6}$/i.test(v), price = v => Number.isFinite(v) && v >= 0;
  for (const [k, c] of Object.entries(C.colors)) {
    for (const p of ['box', 'wall', 'ink', 'deep', 'pale']) bad(hex(c[p]), `colors.${k}.${p} must be #rrggbb, got ${c[p]}`);
    bad(!c.shade || hex(c.shade), `colors.${k}.shade must be #rrggbb`);
    bad(has('ribbons', c.ribbon), `colors.${k}: unknown ribbon "${c.ribbon}"`);
    bad(has('foils', c.foil), `colors.${k}: unknown foil "${c.foil}"`);
  }
  for (const [k, r] of Object.entries(C.ribbons)) bad(hex(r.color), `ribbons.${k}.color must be #rrggbb`);
  for (const [k, z] of Object.entries(C.sizes)) {
    bad(price(z.price), `sizes.${k}.price must be a number`);
    for (const p of ['cap', 'w', 'd', 'h']) bad(z[p] > 0, `sizes.${k}.${p} must be a positive number`);
  }
  for (const [k, i] of Object.entries(C.items)) bad(price(i.price), `items.${k}.price must be a number`);
  C.collection.forEach((b, n) => {
    const at = `collection[${n}] «${b.title}»`;
    for (const [p, set] of [['color', 'colors'], ['ribbon', 'ribbons'], ['foil', 'foils'], ['font', 'fonts'], ['size', 'sizes']]) bad(has(set, b[p]), `${at}: unknown ${p} "${b[p]}"`);
    for (const i of b.items) bad(has('items', i), `${at}: unknown item "${i}"`);
    if (has('sizes', b.size)) bad(b.items.length <= C.sizes[b.size].cap, `${at}: ${b.items.length} items, size "${b.size}" holds ${C.sizes[b.size].cap}`);
    bad(b.name.length <= 14, `${at}: name is over 14 characters`);
    bad(b.sub.length <= 22, `${at}: sub is over 22 characters`);
  });
  bad(C.tiers[0]?.[0] === 1, 'tiers must start from 1 box');
  C.tiers.forEach(([q, p], n) => bad(p >= 0 && p < 100 && (!n || q > C.tiers[n - 1][0]), `tiers[${n}]: quantity must grow, discount must be 0-99`));
  const days = C.steps.slice(0, -1).reduce((a, x) => a + x.days, 0);   // последний шаг — доставка
  bad(C.leadDays === days, `leadDays is ${C.leadDays}, but steps before delivery add up to ${days}`);
  bad(!C.endpoint || C.privacyUrl, 'endpoint is set without privacyUrl: personal data would be sent without consent');

  if (C.demo) blockers.push('demo is true: prices, lead times and contents are still placeholders');
  if (!C.endpoint) blockers.push('endpoint is empty: orders are not sent anywhere');
  if (!C.phone && !C.email && !C.telegram) blockers.push('no phone, email or telegram: a customer cannot reach you');
  if (!C.privacyUrl) blockers.push('privacyUrl is empty: no consent checkbox on the order form');
} catch (e) { errors.push(`js/config.js: broken structure, ${e.message}`); }
const og = html.match(/property="og:image" content="([^"]*)"/)?.[1];
if (!/^https?:/.test(og || '')) blockers.push('og:image is not an absolute URL: link previews may show no picture');

/* ---------- итог ---------- */
if (errors.length) {
  console.error(`Site check: ${errors.length} problem(s)\n` + errors.map(e => '- ' + e).join('\n'));
  process.exit(hook ? 2 : 1);
}
if (!hook) console.log('Site check: OK');
if (launch) {
  console.log(blockers.length ? 'Before launch:\n' + blockers.map(b => '- ' + b).join('\n') : 'Nothing blocks launch');
  if (blockers.length) process.exit(1);
}
