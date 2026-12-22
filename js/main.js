{
const $ = id => document.getElementById(id);
const all = (sel, root = document) => [...root.querySelectorAll(sel)];
const rub = n => n.toLocaleString('ru-RU') + '\u00a0₽';
const store = {
  get(area, key, fallback) { try { return JSON.parse(area().getItem(key)) ?? fallback; } catch { return fallback; } },
  set(area, key, value) { try { area().setItem(key, JSON.stringify(value)); } catch { /* хранилище недоступно */ } },
};
const local = () => localStorage, session = () => sessionStorage;

/* Товары читаются из разметки: название из h3, цена из <data value> */
const goods = {};
for (const el of all('.item')) {
  const data = el.querySelector('data');
  goods[el.dataset.id] = { name: el.querySelector('h3').textContent, price: Number(data.value) };
  data.textContent = rub(Number(data.value));
}
const parts = Object.keys(goods).filter(id => id !== 'set');
const partsSum = parts.reduce((s, id) => s + goods[id].price, 0);
if (partsSum > goods.set.price) $('set-old').textContent = rub(partsSum);

/* Корзина */
let cart = {};
for (const [id, n] of Object.entries(store.get(local, 'mr-cart', {}))) if (goods[id] && n > 0) cart[id] = Math.min(99, Math.floor(n));
const total = () => Object.entries(cart).reduce((s, [id, n]) => s + goods[id].price * n, 0);

function drawCart() {
  const ids = Object.keys(cart), count = ids.reduce((s, id) => s + cart[id], 0);
  $('cart-count').textContent = count;
  $('cart-empty').hidden = count > 0;
  $('cart-full').hidden = count === 0;
  $('lines').innerHTML = ids.map(id => `<li><span>${goods[id].name}</span>
    <span class="qty"><button type="button" data-line="${id}" data-d="-1" aria-label="${goods[id].name}: убрать одну">−</button><b>${cart[id]}</b><button type="button" data-line="${id}" data-d="1" aria-label="${goods[id].name}: добавить одну">+</button></span>
    <span>${rub(goods[id].price * cart[id])}</span></li>`).join('');
  $('total').textContent = rub(total());
  store.set(local, 'mr-cart', cart);
}
function change(id, d) {
  const n = Math.min(99, (cart[id] || 0) + d);
  if (n > 0) cart[id] = n; else delete cart[id];
  $('cart-result').hidden = true;
  drawCart();
}
function openCart() { if (!$('cart').open) $('cart').showModal(); }

all('.item .add').forEach(b => {
  const label = b.textContent; let timer;
  b.addEventListener('click', () => {
    change(b.closest('.item').dataset.id, 1);
    b.textContent = 'Добавлено'; clearTimeout(timer);
    timer = setTimeout(() => { b.textContent = label; }, 1400);
  });
});
all('[data-add]').forEach(b => b.addEventListener('click', () => { change(b.dataset.add, 1); openCart(); }));
$('lines').addEventListener('click', e => {
  const b = e.target.closest('[data-line]'); if (!b) return;
  const { line, d } = b.dataset; change(line, Number(d));
  (document.querySelector(`[data-line="${line}"][data-d="${d}"]`) || $('cart-close')).focus();
});
$('cart-open').addEventListener('click', openCart);
$('cart-close').addEventListener('click', () => $('cart').close());
$('cart').addEventListener('click', e => { if (e.target === $('cart')) $('cart').close(); });
$('cart').addEventListener('close', () => { if (!$('cart-result').hidden) { $('cart-result').hidden = true; drawCart(); } });

/* Заказ */
const fields = ['o-name', 'o-contact', 'o-note'];
const draft = store.get(session, 'mr-draft', {});
fields.forEach(id => {
  if (draft[id]) $(id).value = draft[id];
  $(id).addEventListener('input', () => store.set(session, 'mr-draft', Object.fromEntries(fields.map(f => [f, $(f).value]))));
});
function result(title, text, order) {
  $('cart-full').hidden = $('cart-empty').hidden = true;
  $('result-title').textContent = title; $('result-text').textContent = text; $('result-order').textContent = order;
  $('copy').textContent = 'Скопировать заказ';
  $('cart-result').hidden = false; $('cart-result').focus();
}
$('order').addEventListener('submit', async e => {
  e.preventDefault();
  $('order-error').textContent = '';
  const [name, contact, note] = fields.map(id => $(id).value.trim());
  if (!name || !contact) { $('order-error').textContent = 'Заполните имя и контакт, чтобы мы могли ответить.'; return; }
  const items = Object.entries(cart).map(([id, qty]) => ({ id, name: goods[id].name, qty, sum: goods[id].price * qty }));
  const text = [...items.map(i => `${i.name} × ${i.qty}: ${rub(i.sum)}`), `Итого: ${rub(total())}`, '', name, contact, note].join('\n').trim();
  if (!window.SHOP?.orderUrl) {
    result('Заказ собран, но не отправлен', 'Приём заказов на сайте ещё не подключён. Скопируйте текст, чтобы его не потерять.', text);
    return;
  }
  const button = $('order').querySelector('[type=submit]'); button.disabled = true;
  try {
    const res = await fetch(window.SHOP.orderUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name, contact, note, items, total: total() }),
    });
    if (!res.ok) throw new Error(res.status);
    cart = {}; drawCart(); $('order').reset(); store.set(session, 'mr-draft', {});
    result('Заказ отправлен', 'Мы напишем вам, чтобы подтвердить наличие и доставку.', text);
  } catch {
    $('order-error').textContent = 'Не получилось отправить заказ. Проверьте интернет и попробуйте ещё раз: корзина сохранена.';
  } finally { button.disabled = false; }
});
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('result-order').textContent); $('copy').textContent = 'Скопировано'; }
  catch { getSelection().selectAllChildren($('result-order')); $('copy').textContent = 'Текст выделен, скопируйте его'; }
});

/* Утро по минутам */
const STEPS = [
  { id: 'air', name: 'Проветрить комнату', color: '#9dbbf3', items: [] },
  { id: 'brew', name: 'Сварить кофе или чай', color: '#e23a22', items: ['mug'] },
  { id: 'sit', name: 'Посидеть в тишине', color: '#c3a8dd', items: ['hourglass', 'candle'] },
  { id: 'plan', name: 'Записать три дела', color: '#2c1437', items: ['planner', 'pen'] },
  { id: 'thanks', name: 'Вспомнить, за что спасибо', color: '#f6afbc', items: ['planner', 'pen'] },
  { id: 'slow', name: 'Позавтракать без телефона', color: '#ffffff', items: ['mug', 'tray'] },
];
const PRESETS = {
  short: { brew: 6, plan: 4 },
  calm: { air: 3, brew: 6, sit: 5, plan: 4, thanks: 2 },
  long: { air: 5, brew: 8, sit: 10, plan: 5, thanks: 5, slow: 25 },
};
const DEFAULT = { air: 3, brew: 6, sit: 5, plan: 4, thanks: 2, slow: 15 };
const saved = store.get(local, 'mr-ritual', null);
const min = { ...DEFAULT, ...saved?.min };
let on = new Set(saved?.on ?? Object.keys(PRESETS.calm));
if (saved?.wake) $('wake').value = saved.wake;
const clock = m => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
const lower = s => s[0].toLowerCase() + s.slice(1);

$('steps').innerHTML = STEPS.map(s => `<li id="row-${s.id}">
  <time></time>
  <label><input type="checkbox" id="step-${s.id}" value="${s.id}"><span>${s.name}<small>${s.items.map(i => goods[i].name).join(', ') || 'Ничего не нужно'}</small></span></label>
  <span class="qty"><button type="button" data-step="${s.id}" data-d="-1" aria-label="${s.name}: на минуту меньше">−</button><b></b><button type="button" data-step="${s.id}" data-d="1" aria-label="${s.name}: на минуту больше">+</button></span></li>`).join('');

let needed = [];
function drawRitual() {
  const [h, m] = ($('wake').value || '06:40').split(':').map(Number);
  let t = h * 60 + m; const need = new Set(), bar = [];
  for (const s of STEPS) {
    const row = $('row-' + s.id), active = on.has(s.id);
    row.classList.toggle('off', !active);
    row.querySelector('input').checked = active;
    row.querySelector('time').textContent = active ? clock(t) : '';
    row.querySelector('b').textContent = min[s.id] + ' мин';
    if (active) { bar.push(`<i style="flex-grow:${min[s.id]};background:${s.color}"></i>`); t += min[s.id]; s.items.forEach(i => need.add(i)); }
  }
  needed = [...need];
  const sum = needed.reduce((a, i) => a + goods[i].price, 0);
  $('bar').innerHTML = bar.join('');
  $('done').textContent = clock(t);
  $('need').textContent = !on.size ? 'Отметьте хотя бы одно дело слева.' : needed.length
    ? `Пригодятся: ${needed.map(i => lower(goods[i].name)).join(', ')}. Вместе ${rub(sum)}.` : 'Для такого утра ничего покупать не нужно.';
  $('add-ritual').disabled = !needed.length;
  all('[data-preset]').forEach(b => {
    const p = PRESETS[b.dataset.preset], keys = Object.keys(p);
    b.setAttribute('aria-pressed', String(keys.length === on.size && keys.every(k => on.has(k) && min[k] === p[k])));
  });
  store.set(local, 'mr-ritual', { wake: $('wake').value, on: [...on], min });
}
$('steps').addEventListener('change', e => { const id = e.target.value; if (e.target.checked) on.add(id); else on.delete(id); drawRitual(); });
$('steps').addEventListener('click', e => {
  const b = e.target.closest('[data-step]'); if (!b) return;
  const id = b.dataset.step; min[id] = Math.max(1, Math.min(90, min[id] + Number(b.dataset.d))); on.add(id); drawRitual();
});
all('[data-preset]').forEach(b => b.addEventListener('click', () => { const p = PRESETS[b.dataset.preset]; Object.assign(min, p); on = new Set(Object.keys(p)); drawRitual(); }));
$('wake').addEventListener('input', drawRitual);
$('add-ritual').addEventListener('click', () => { needed.forEach(id => { if (!cart[id]) change(id, 1); }); openCart(); });

/* Контакты из config.js */
const { email, phone } = window.SHOP || {};
if (email || phone) {
  const link = (href, text) => Object.assign(document.createElement('a'), { href, textContent: text });
  if (phone) $('contacts').append(link('tel:' + phone.replace(/[^+\d]/g, ''), phone));
  if (email) $('contacts').append(link('mailto:' + email, email));
  $('contacts').hidden = false;
}

drawCart();
drawRitual();
}
