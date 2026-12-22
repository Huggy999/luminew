{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const rub = n => n.toLocaleString('ru-RU') + '\u00a0₽';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Каталог берётся из разметки: цену и название достаточно поменять в index.html
const goods = Object.fromEntries($$('.item').map(a => [a.dataset.id, {
  id: a.dataset.id, name: $('h3', a).textContent, price: +a.dataset.price, img: $('img', a).getAttribute('src')
}]));

/* ---------- вечер на первом экране ---------- */
const HOURS = [19, 20, 21, 22, 23];
const NOTES = ['Солнце уходит со стены', 'За окном синеет, горит лампа', 'Горит свеча, тлеют благовония', 'Лампа погасла, осталась свеча', 'Темно. Спокойной ночи'];
const SPOTS = {hero: {lamp: [78.67, 38.97], tea: [56.22, 72.35], candle: [34.21, 76.71], incense: [22.19, 78.09], journal: [70.04, 83.17], mask: [47.34, 88.34]}, mob: {lamp: [79.47, 54.46], tea: [45.3, 71.66], candle: [11.81, 73.98], journal: [64.83, 77.75], mask: [29.86, 80.65]}};
const stage = $('#stage'), range = $('#hour'), clock = $('#clock'), note = $('#clock-note');
const layers = [$('picture', stage)];
for (const h of HOURS.slice(1)) {
  const p = el('picture', {}, el('source', { media: '(max-aspect-ratio: 1/1)', srcset: `img/hero-${h}-m.webp` }), el('img', { src: `img/hero-${h}.webp`, alt: '' }));
  layers.at(-1).after(p); layers.push(p);
}
const showHour = v => {
  layers.forEach((p, i) => { if (i) p.style.opacity = Math.min(1, Math.max(0, v - HOURS[i - 1])); });
  const m = Math.round((v - 19) * 12) * 5, t = `${19 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  clock.textContent = t; note.textContent = NOTES[Math.round(v - 19)];
  range.style.setProperty('--p', (v - 19) * 25 + '%'); range.setAttribute('aria-valuetext', `${t}. ${note.textContent}`);
};
let touched = false;
range.addEventListener('input', () => { touched = true; showHour(+range.value); });
showHour(+range.value);

const portrait = matchMedia('(max-aspect-ratio: 1/1)');
const placeDots = () => {
  const dots = $('#dots'), right = $('#hero').getBoundingClientRect().right, dial = $('.dial').getBoundingClientRect().top;
  dots.replaceChildren(...Object.entries(SPOTS[portrait.matches ? 'mob' : 'hero']).map(([id, [x, y]]) => {
    const a = el('a', { href: '#' + id }, el('span', { textContent: goods[id].name }));
    a.style.cssText = `left:${x}%;top:${y}%`; return a;
  }));
  // Точки за краем экрана или под ползунком не показываем
  for (const a of $$('a', dots)) { const r = a.getBoundingClientRect(); a.hidden = r.left < 0 || r.right > right || r.bottom - 12 > dial; }
};
placeDots(); addEventListener('resize', placeDots); document.fonts?.ready.then(placeDots);

// Один раз при загрузке вечер сам доходит до девяти
Promise.all(layers.slice(0, 3).map(p => $('img', p).decode().catch(() => {}))).then(() => {
  const to = 21; let t0;
  if (touched) return;
  if (calm) { range.value = to; showHour(to); return; }
  const step = t => {
    if (touched) return;
    t0 ??= t + 500; const k = Math.min(1, Math.max(0, (t - t0) / 2800)), v = 19 + (to - 19) * (k * k * (3 - 2 * k));
    range.value = v; showHour(v); if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});

const onScroll = () => $('#top').classList.toggle('solid', scrollY > innerHeight - 80);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- корзина ---------- */
const KEY = 'evening-ritual-cart';
let cart = {};
try { cart = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
for (const id in cart) if (!goods[id] || !(cart[id] > 0)) delete cart[id];
const dlg = $('#cart'), list = $('#cart-list'), done = $('#order-done'), form = $('#order');
const sum = () => Object.entries(cart).reduce((s, [id, q]) => s + goods[id].price * q, 0);
const drawCart = () => {
  try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch {}
  const n = Object.values(cart).reduce((a, b) => a + b, 0);
  $('#cart-count').textContent = n; $('#cart-open').classList.toggle('has', n > 0);
  $('#cart-empty').hidden = n > 0 || !done.hidden; form.hidden = !n;
  $('#cart-total').textContent = rub(sum());
  list.replaceChildren(...Object.entries(cart).map(([id, q]) => {
    const g = goods[id], btn = (d, s, l) => { const b = el('button', { type: 'button', textContent: s }); b.setAttribute('aria-label', `${l}: ${g.name}`); b.dataset.qty = d; b.dataset.id = id; return b; };
    return el('li', {}, el('img', { src: g.img, alt: '' }), el('b', { textContent: g.name }), el('span', { textContent: rub(g.price * q) }),
      el('div', { className: 'qty' }, btn(-1, '−', 'Убрать одну'), el('span', { textContent: q }), btn(1, '+', 'Добавить одну')));
  }));
};
const add = ids => { ids.forEach(id => cart[id] = (cart[id] || 0) + 1); done.hidden = true; drawCart(); };
const openCart = () => { dlg.showModal(); document.documentElement.style.overflow = 'hidden'; };
dlg.addEventListener('close', () => { document.documentElement.style.overflow = ''; done.hidden = true; drawCart(); });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
$('#cart-open').addEventListener('click', openCart);
$('#cart-close').addEventListener('click', () => dlg.close());
$('#cart-go').addEventListener('click', () => { dlg.close(); $('#items').scrollIntoView(); });
list.addEventListener('click', e => {
  const b = e.target.closest('[data-qty]'); if (!b) return;
  const { id, qty } = b.dataset; cart[id] += +qty; if (cart[id] < 1) delete cart[id];
  drawCart(); ($(`[data-id="${id}"][data-qty="${qty}"]`, list) || $('#cart-close')).focus();
});
$$('[data-add]').forEach(b => {
  let timer;
  b.addEventListener('click', () => { add([b.dataset.add]); b.textContent = 'Добавлено'; clearTimeout(timer); timer = setTimeout(() => b.textContent = 'В корзину', 1600); });
});
form.addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(form), text = ['Заказ Evening Ritual', '', ...Object.entries(cart).map(([id, q]) => `${goods[id].name} × ${q} — ${rub(goods[id].price * q)}`), '', `Итого: ${rub(sum())}`, `Имя: ${f.get('name')}`, `Контакт: ${f.get('contact')}`].join('\n');
  const mail = window.SHOP?.orderEmail;
  if (mail) location.href = `mailto:${mail}?subject=${encodeURIComponent('Заказ Evening Ritual')}&body=${encodeURIComponent(text)}`;
  done.replaceChildren(el('p', { textContent: mail ? 'Мы собрали заказ в письмо. Отправьте его из своей почты, и мы ответим.' : 'Это демо: заказ собран, но никуда не отправлен.' }), el('pre', { textContent: text }));
  done.hidden = false;
  if (!mail) cart = {};
  drawCart();
});
drawCart();

/* ---------- план вечера ---------- */
const STEPS = [['lamp', 'Приглушить свет', 5], ['tea', 'Заварить и выпить чай', 25], ['incense', 'Зажечь благовония и убрать со стола', 20], ['candle', 'Ванна или книга при свече', 30], ['journal', 'Три строки в дневник', 15], ['mask', 'Маска и сон', 5]];
let picked = new Set(STEPS.map(s => s[0]));
const hm = m => { m = (m + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const dur = m => [m >= 60 && `${Math.floor(m / 60)} ч`, m % 60 && `${m % 60} мин`].filter(Boolean).join(' ');
const rows = STEPS.map(([id, name, min]) => {
  const box = el('input', { type: 'checkbox', id: 'step-' + id }), time = el('time'), bar = el('i');
  const label = el('label', {}, box, time, el('span', { textContent: name }), el('span', { className: 'min', textContent: `${min} мин` }), el('span', { className: 'track' }, bar));
  box.addEventListener('change', () => { picked[box.checked ? 'add' : 'delete'](id); drawPlan(); });
  $('#steps').append(el('li', {}, label));
  return { id, min, box, time, bar, label };
});
const drawPlan = () => {
  const on = rows.filter(r => picked.has(r.id)), total = on.reduce((s, r) => s + r.min, 0), price = on.reduce((s, r) => s + goods[r.id].price, 0);
  const [h, m] = $('#bed').value.split(':').map(Number), from = h * 60 + m - total;
  let at = 0;
  for (const r of rows) {
    const yes = picked.has(r.id); r.box.checked = yes; r.label.className = yes ? '' : 'off';
    if (yes) { r.time.textContent = hm(from + at); r.bar.style.left = at / total * 100 + '%'; r.bar.style.width = r.min / total * 100 + '%'; at += r.min; }
  }
  $('#start').textContent = hm(from);
  $('#plan-total').textContent = total ? `${dur(total)}, вещи на ${rub(price)}` : 'Отметьте хотя бы один шаг';
  $('#plan-add').disabled = !total;
  $$('[data-preset]').forEach(b => { const p = b.dataset.preset.split(','); b.setAttribute('aria-pressed', p.length === picked.size && p.every(x => picked.has(x))); });
};
$('#bed').addEventListener('change', drawPlan);
$$('[data-preset]').forEach(b => b.addEventListener('click', () => { picked = new Set(b.dataset.preset.split(',')); drawPlan(); }));
$('#plan-add').addEventListener('click', () => { add(rows.filter(r => picked.has(r.id)).map(r => r.id)); openCart(); });
drawPlan();
}
