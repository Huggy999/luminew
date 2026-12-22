{
  const C = CONFIG, $ = id => document.getElementById(id);
  const KEY = 'lgb-box-v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const money = v => Math.round(v).toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0' + C.currency;
  const big = v => money(v).replace(C.currency, `<span class="rub">${C.currency}</span>`);   // для крупных цифр антиквой
  const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
  const boxes = n => `${n.toLocaleString('ru-RU')} ${plural(n, 'коробка', 'коробки', 'коробок')}`;

  /* ---------- состояние ---------- */
  const first = C.collection[0];
  const s = { color: first.color, ribbon: first.ribbon, foil: first.foil, font: first.font, size: first.size, name: first.name, sub: '', items: [...first.items] };
  const order = { qty: 1, corp: false };
  const open = { hero: false, stage: false };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const [k, set] of [['color', C.colors], ['ribbon', C.ribbons], ['foil', C.foils], ['font', C.fonts], ['size', C.sizes]]) if (Object.hasOwn(set, saved[k])) s[k] = saved[k];
    if (typeof saved.name === 'string') s.name = saved.name.slice(0, 14);
    if (typeof saved.sub === 'string') s.sub = saved.sub.slice(0, 22);
    if (Array.isArray(saved.items)) s.items = saved.items.filter(k => Object.hasOwn(C.items, k)).slice(0, C.sizes[s.size].cap);
  } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

  const price = b => C.sizes[b.size].price + b.items.reduce((a, k) => a + C.items[k].price, 0);
  const discount = q => C.tiers.reduce((a, [n, p]) => (q >= n ? p : a), 0);
  const each = q => price(s) * (1 - discount(q) / 100);
  const tint = b => Box.mix(C.colors[b.color].pale, '#ffffff', .25);
  const opts = (b, extra) => ({ ...C.sizes[b.size], box: C.colors[b.color].box, ribbon: C.ribbons[b.ribbon].color, foil: b.foil, font: b.font, text: b.name.trim(), sub: b.sub.trim(), items: b.items, tint: tint(b), ...extra });

  /* ---------- рисунки ---------- */
  // Перерисовка сохраняет положение крышки, а смену положения анимирует
  function draw(host, o, isOpen) {
    const was = host.firstElementChild?.classList.contains('open') ?? false;
    host.innerHTML = Box.svg({ ...o, open: was });
    const el = host.firstElementChild;
    if (was !== isOpen) { el.getBoundingClientRect(); el.classList.toggle('open', isOpen); }
  }
  const STAGE = [-322, -425, 720, 595], HERO = [-250, -290, 600, 450];
  const drawHero = () => draw($('hero-box'), opts(s, { ...C.sizes.m, items: s.items.slice(0, 4), view: HERO }), open.hero);
  const drawStage = () => draw($('stage-box'), opts(s, { view: STAGE }), open.stage);

  const LAYERS = [
    ['lid', 'Крышка', 'Надпись тиснём с нажимом: фольга лежит чуть ниже поверхности и не стирается. Лента атласная, бант завязываем вручную.', [-215, -262, 460, 325]],
    ['items', 'Наполнение', 'Свеча, чай, шоколад, фарфор — или ваша вещь. Каждый предмет закрепляем, чтобы ничего не гремело.', [-215, -235, 460, 270]],
    ['tissue', 'Бумага тишью', 'Мятая вручную, в тон коробке. Держит подарок и прячет его до последней секунды.', [-215, -215, 460, 280]],
    ['base', 'Короб', 'Переплётный картон 2 мм, оклеенный дизайнерской бумагой снаружи и внутри. В нём потом живут письма и фотографии.', [-215, -210, 460, 365]],
  ];
  function drawLayers() {
    $('layers').innerHTML = LAYERS.map(([part, h, p, view]) => `<div class="layer"><div>${Box.svg(opts(s, { ...C.sizes.m, items: s.items.length ? s.items.slice(0, 4) : ['own'], part, view, label: h }))}</div><div><h3>${h}</h3><p>${p}</p></div></div>`).join('');
  }

  const names = () => $('co-names').value.split(/[,;\n]+/).map(t => t.trim().slice(0, 14)).filter(Boolean);
  const qty = () => Math.min(5000, Math.max(1, Math.round(+$('co-qty').value) || 1));
  function drawParade() {
    const list = names().slice(0, 12);
    $('parade').innerHTML = (list.length ? list : [s.name]).map(name => Box.svg(opts({ ...s, name, sub: '' }, { items: [] }))).join('');
  }
  function corp() {
    const q = qty(), d = discount(q);
    $('co-each').innerHTML = big(each(q));
    $('co-total').textContent = `за коробку из конструктора. ${boxes(q)} — ${money(each(q) * q)}.`;
    $('co-tiers').innerHTML = C.tiers.slice(1).map(([n, p]) => `<li${p === d ? ' aria-current="true"' : ''}><span>от ${n} коробок</span><span>−${p}%</span></li>`).join('');
  }

  /* ---------- заявка ---------- */
  function lines() {
    const q = order.corp ? qty() : order.qty, z = C.sizes[s.size];
    const out = [
      ['Надпись', [s.name.trim(), s.sub.trim()].filter(Boolean).join(', ') || 'без надписи'],
      ['Тиснение', `${C.foils[s.foil].name.toLowerCase()}, ${C.fonts[s.font].toLowerCase()}`],
      ['Коробка', `${z.name.toLowerCase()}, ${z.cm}, цвет «${C.colors[s.color].name}»`],
      ['Лента', C.ribbons[s.ribbon].name.toLowerCase()],
      ['Внутри', s.items.map(k => C.items[k].name.toLowerCase()).join(', ') || 'пустая'],
    ];
    if (order.corp) {
      out[0] = ['Надписи', names().join(', ') || 'пришлём списком'];
      out.push(['Тираж', `${boxes(q)}, скидка ${discount(q)}%`]);
    }
    out.push(['Итого', money(each(q) * q)]);
    return out;
  }
  function drawOrder() {
    $('order-box').innerHTML = Box.svg(opts(s));
    $('order-lines').innerHTML = lines().map(([a, b]) => `<div><dt>${a}</dt><dd>${a === 'Итого' ? esc(b).replace(C.currency, `<span class="rub">${C.currency}</span>`) : esc(b)}</dd></div>`).join('');
  }

  /* ---------- элементы выбора ---------- */
  const radio = (g, k, checked, body, cls) => `<label class="${cls}" title="${esc(body.t || '')}"><input type="radio" name="${g}" id="${g}-${k}" value="${k}"${checked ? ' checked' : ''} aria-label="${esc(body.t)}">${body.h}</label>`;
  const dots = (g, key, set, css) => Object.entries(set).map(([k, v]) => radio(g, k, s[key] === k, { t: v.name, h: `<i style="background:${css(v)}"></i>` }, 'dot')).join('');
  const SAMPLE = { serif: 'font-family:Oranienbaum', script: 'font-family:"Great Vibes";font-size:30px', sans: 'font-size:15px;letter-spacing:.06em;text-transform:uppercase' };

  function buildControls() {
    $('hero-colors').innerHTML = dots('hc', 'color', C.colors, v => v.box);
    $('o-color').innerHTML = dots('color', 'color', C.colors, v => v.box);
    $('o-ribbon').innerHTML = dots('ribbon', 'ribbon', C.ribbons, v => v.color);
    $('o-foil').innerHTML = dots('foil', 'foil', C.foils, v => v.css);
    $('o-font').innerHTML = Object.entries(C.fonts).map(([k, n]) => radio('font', k, s.font === k, { t: n, h: `<span style='${SAMPLE[k]}'></span>` }, 'pick')).join('');
    $('o-size').innerHTML = Object.entries(C.sizes).map(([k, v]) => radio('size', k, s.size === k, { t: `${v.name}, ${v.cm}`, h: `<i></i><span>${v.name}<small>${v.cm}, до ${v.cap} предметов</small></span><span>${money(v.price)}</span>` }, 'pick')).join('');
    $('o-items').innerHTML = Object.entries(C.items).map(([k, v]) => `<label class="pick"><input type="checkbox" id="it-${k}" value="${k}"><i></i><span>${v.name}<small>${v.note}</small></span><span>${v.price ? money(v.price) : 'бесплатно'}</span></label>`).join('');
  }

  function sync() {
    const c = C.colors[s.color], root = document.documentElement.style, cap = C.sizes[s.size].cap;
    for (const k of ['wall', 'ink', 'deep', 'pale']) root.setProperty('--' + k, c[k]);
    root.setProperty('--shade', c.shade || c.ink);
    document.querySelector('meta[name=theme-color]').content = c.wall;
    for (const [g, k] of [['hc', 'color'], ['color', 'color'], ['ribbon', 'ribbon'], ['foil', 'foil'], ['font', 'font'], ['size', 'size']]) $(`${g}-${s[k]}`).checked = true;
    for (const k in C.items) { const i = $('it-' + k); i.checked = s.items.includes(k); i.disabled = !i.checked && s.items.length >= cap; }
    for (const i of ['hero-name', 'b-name']) if ($(i).value !== s.name) $(i).value = s.name;
    if ($('b-sub').value !== s.sub) $('b-sub').value = s.sub;
    document.querySelectorAll('#o-font span').forEach(e => { e.textContent = (s.name.trim() || 'Имя').slice(0, 9); });
    $('v-color').textContent = c.name;
    $('v-ribbon').textContent = C.ribbons[s.ribbon].name;
    $('v-foil').textContent = C.foils[s.foil].name;
    $('v-cap').textContent = `${s.items.length} из ${cap}`;
    $('price').innerHTML = big(price(s));
    $('price-note').textContent = `${C.sizes[s.size].name}, ${s.items.length ? `${s.items.length} ${plural(s.items.length, 'предмет', 'предмета', 'предметов')} внутри` : 'без наполнения'}`;
    document.querySelectorAll('[data-toggle]').forEach(b => { b.textContent = open[b.dataset.toggle] ? 'Закрыть крышку' : 'Открыть крышку'; });
  }
  let later;
  function update() {
    sync(); drawHero(); drawStage(); save();
    clearTimeout(later);
    later = setTimeout(() => { drawLayers(); drawParade(); corp(); drawOrder(); }, 120);   // то, что ниже экрана, — после ввода
  }

  /* ---------- коллекция ---------- */
  $('tiles').innerHTML = C.collection.map((b, i) => {
    const c = C.colors[b.color];
    return `<article class="tile" style="--w:${c.wall};--i:${c.ink};--sh:${c.shade || c.ink};--bw:${{ s: 380, cube: 400, long: 600, m: 580, l: 640 }[b.size]}px"><div class="pic">${Box.svg(opts(b))}</div>
      <div class="cap"><h3>${b.title}</h3><span class="sum">${big(price(b))}</span><p>${b.text}</p><button class="link" type="button" data-base="${i}" aria-label="Взять за основу: ${b.title}">Взять за основу</button></div></article>`;
  }).join('');

  /* ---------- сроки ---------- */
  const all = C.steps.reduce((a, x) => a + x.days, 0);
  $('h-t').textContent = `${C.leadDays} рабочих ${plural(C.leadDays, 'день', 'дня', 'дней')} от макета до отправки`;
  let at = 0;
  $('gantt').innerHTML = C.steps.map(x => {
    const a = at / all * 100; at += x.days;
    return `<li><div><h3>${x.name}</h3><p>${x.text}</p></div><div class="track"><i style="--a:${a}%;--b:${x.days / all * 100}%">${x.label || `${x.days} ${plural(x.days, 'день', 'дня', 'дней')}`}</i></div></li>`;
  }).join('');
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const ready = () => { const d = new Date(); for (let n = C.leadDays; n;) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; };
  const human = d => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

  /* ---------- события ---------- */
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'hero-name' || t.id === 'b-name') { s.name = t.value; if (t.id === 'b-name') open.stage = false; else open.hero = false; return update(); }
    if (t.id === 'b-sub') { s.sub = t.value; open.stage = false; return update(); }
    if (t.id === 'co-names') { drawParade(); return drawOrder(); }
    if (t.id === 'co-qty') { corp(); return drawOrder(); }
    if (t.id === 'f-date') {
      const r = ready();
      $('date-hint').textContent = !t.value ? '' : t.value < iso(r) ? `Обычный срок — отправка ${human(r)}. Пришлите заявку, проверим, успеем ли раньше.` : `Успеваем: можем отправить уже ${human(r)}.`;
      return;
    }
    if (t.type === 'radio') {
      const key = t.name === 'hc' ? 'color' : t.name;
      s[key] = t.value;
      if (key === 'color') { s.ribbon = C.colors[t.value].ribbon; s.foil = C.colors[t.value].foil; }   // лента и фольга в пару к коробке
      if (key === 'size') s.items = s.items.slice(0, C.sizes[s.size].cap);
      if (['font', 'foil', 'ribbon'].includes(key)) open.stage = false;
      return update();
    }
    if (t.id.startsWith('it-')) {
      s.items = t.checked ? [...s.items, t.value] : s.items.filter(k => k !== t.value);
      open.stage = true;
      return update();
    }
    if (t.getAttribute('aria-invalid')) { t.removeAttribute('aria-invalid'); t.parentElement.querySelector('em').textContent = ''; }
  });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-toggle],[data-base],[data-qty],[data-copy]');
    if (!b) return;
    if (b.dataset.toggle) { open[b.dataset.toggle] = !open[b.dataset.toggle]; sync(); return b.dataset.toggle === 'hero' ? drawHero() : drawStage(); }
    if (b.dataset.base) {
      const { color, ribbon, foil, font, size, name, sub, items } = C.collection[b.dataset.base];
      Object.assign(s, { color, ribbon, foil, font, size, name, sub, items: [...items] });
      open.stage = false; update();
      return $('build').scrollIntoView();
    }
    if (b.dataset.qty) { order.corp = b.dataset.qty === 'corp'; $('done').hidden = true; return drawOrder(); }
    navigator.clipboard?.writeText(b.closest('.done').querySelector('pre').textContent)
      .then(() => { b.textContent = 'Скопировано'; }, () => { b.textContent = 'Выделите текст и скопируйте'; });
  });

  for (const f of ['hero-form', 'build-form']) $(f).addEventListener('submit', e => { e.preventDefault(); $(f === 'hero-form' ? 'build' : 'order').scrollIntoView(); });

  const contacts = () => [
    C.phone && `<a href="tel:${esc(C.phone.replace(/[^+\d]/g, ''))}">${esc(C.phone)}</a>`,
    C.email && `<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>`,
    C.telegram && `<a href="https://t.me/${esc(C.telegram)}">Telegram @${esc(C.telegram)}</a>`,
    C.city && `<span>${esc(C.city)}</span>`,
  ].filter(Boolean).join(' ');

  $('order-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, bad = [];
    for (const [el, msg] of [[f.name, 'Напишите имя'], [f.contact, 'Оставьте контакт, чтобы мы ответили']]) {
      const no = !el.value.trim();
      if (no) { el.setAttribute('aria-invalid', 'true'); bad.push(el); }
      el.parentElement.querySelector('em').textContent = no ? msg : '';
    }
    if (bad.length) return bad[0].focus();
    if (C.privacyUrl && !$('f-agree').checked) return $('f-agree').focus();
    const v = id => $(id).value.trim();
    const day = v('f-date') && human(new Date(v('f-date') + 'T00:00'));
    const text = [`Заявка: ${C.brand}`, ...lines().map(([a, b]) => `${a}: ${b}`), '', `Имя: ${v('f-name')}`, `Контакт: ${v('f-contact')}`, day && `Нужна к: ${day}`, v('f-comment') && `Комментарий: ${v('f-comment')}`].filter((x, i, a) => x || i < a.length - 3).join('\n');
    const done = $('done'), btn = $('submit');
    const manual = intro => {
      done.innerHTML = `<p>${intro}</p><pre></pre><div class="row"><button class="link" type="button" data-copy>Скопировать заявку</button>${contacts()}</div>`;
      done.querySelector('pre').textContent = text;
    };
    if (!C.endpoint) {
      manual(contacts() ? 'Заявка собрана. Скопируйте её и пришлите нам:' : 'Заявка собрана, но пока никуда не ушла: приём заявок ещё не подключён.');
    } else {
      btn.disabled = true; btn.textContent = 'Отправляем…';
      try {
        const r = await fetch(C.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ name: v('f-name'), contact: v('f-contact'), date: v('f-date'), comment: v('f-comment'), text, box: s, qty: order.corp ? qty() : 1 }) });
        if (!r.ok) throw 0;
        done.innerHTML = '<h3>Заявка у нас</h3><p>Свяжемся с вами и пришлём макет крышки.</p>'; f.reset(); $('date-hint').textContent = '';
      } catch { manual('Не получилось отправить. Скопируйте заявку и пришлите нам напрямую или попробуйте ещё раз.'); }
      btn.disabled = false; btn.textContent = 'Отправить заявку';
    }
    done.hidden = false; done.scrollIntoView({ block: 'nearest' });
  });

  /* ---------- старт ---------- */
  $('demo-note').hidden = !C.demo;
  $('contacts').innerHTML = contacts();
  if (C.privacyUrl) { $('agree').hidden = false; $('privacy').href = C.privacyUrl; }
  $('f-date').min = iso(new Date());
  buildControls(); update();
  // размер надписи зависит от шрифта — перерисовать, когда шрифты загрузятся
  Promise.all(['Oranienbaum', '"Great Vibes"', '"Golos Text"'].map(f => document.fonts.load(`40px ${f}`, 'Аа'))).then(() => {
    update();
    document.querySelectorAll('#tiles .pic').forEach((p, i) => { p.innerHTML = Box.svg(opts(C.collection[i])); });
  }, () => {});
}
