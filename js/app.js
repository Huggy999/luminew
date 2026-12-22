{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const rub = n => n.toLocaleString('ru-RU') + ' ₽';
  const plural = (n, a, b, c) => { const t = n % 10, h = n % 100; return t === 1 && h !== 11 ? a : t > 1 && t < 5 && (h < 12 || h > 14) ? b : c; };
  const byId = id => PRODUCTS.find(p => p.id === id);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* хранилище недоступно */ } };

  $('#flat').innerHTML = flatSvg();

  // ---------- корзина ----------
  let cart = Object.fromEntries(Object.entries(load('sa-cart', {})).filter(([id, n]) => byId(id) && n > 0));
  const lines = () => Object.entries(cart).map(([id, n]) => ({ p: byId(id), n }));
  const total = () => lines().reduce((s, l) => s + l.p.price * l.n, 0);

  function setQty(id, n) {
    if (n > 0) cart[id] = Math.min(n, 99); else delete cart[id];
    save('sa-cart', cart);
    $('#done').hidden = true;
    drawCart();
  }
  function drawCart() {
    const n = lines().reduce((s, l) => s + l.n, 0);
    $('#count').textContent = n;
    $('#cart-open').setAttribute('aria-label', `Корзина, ${n} ${plural(n, 'товар', 'товара', 'товаров')}`);
    $('#lines').innerHTML = lines().map(({ p, n }) => `<li><div class="thumb">${productSvg(p)}</div><div><b>${p.name}</b><span>${rub(p.price * n)}</span>
      <div class="qty"><button type="button" data-q="${p.id}" data-n="${n - 1}" aria-label="Убрать одну штуку: ${p.name}">−</button><output>${n}</output><button type="button" data-q="${p.id}" data-n="${n + 1}" aria-label="Добавить одну штуку: ${p.name}">+</button></div></div></li>`).join('');
    $('#total').textContent = rub(total());
    $('#empty').hidden = n > 0;
    $('#order').hidden = n === 0 || !$('#done').hidden;
    $$('[data-add]').forEach(b => { const q = cart[b.dataset.add]; b.textContent = q ? `В корзине: ${q}` : 'В корзину'; b.classList.toggle('in', !!q); });
  }

  // ---------- каталог ----------
  let room = 'all';
  $('#rooms').innerHTML = Object.entries(ROOMS).map(([k, v]) => `<button type="button" data-room="${k}" aria-pressed="${k === room}">${v}</button>`).join('');
  function drawCatalog() {
    const by = { default: () => 0, cheap: (a, b) => a.price - b.price, dear: (a, b) => b.price - a.price, thin: (a, b) => Math.min(a.w, a.d, a.h) - Math.min(b.w, b.d, b.h) }[$('#sort').value];
    const list = PRODUCTS.filter(p => room === 'all' || p.rooms.includes(room)).sort(by);
    $('#grid').innerHTML = list.map(p => `<li><a href="#${p.id}">${productSvg(p)}<h3>${p.name}</h3></a><p>${p.text}</p><div class="buy"><b>${rub(p.price)}</b><button type="button" class="btn" data-add="${p.id}"></button></div></li>`).join('');
    drawCart();
  }
  $('#sort').addEventListener('change', drawCatalog);

  // ---------- подбор по размеру ----------
  const fit = Object.assign({ place: 'slot', w: 20, d: 60, h: 150, pick: null }, load('sa-fit', {}));
  if (!PLACES[fit.place]) fit.place = 'slot';
  const DIM = { w: 'по ширине', d: 'в глубину', h: 'по высоте' };
  $('#places').innerHTML = Object.entries(PLACES).map(([k, v]) => `<button type="button" data-place="${k}">${v.name}</button>`).join('');

  const size = p => p.w * p.d * p.h;
  function check(p) {
    const short = Object.keys(DIM).filter(k => p[k] > fit[k]);
    return { p, short, ok: !short.length, count: Math.floor(fit.w / p.w) };
  }
  function drawFit() {
    const res = PRODUCTS.filter(p => p.places.includes(fit.place)).map(check).sort((a, b) => b.ok - a.ok || size(b.p) - size(a.p));
    const cur = res.find(r => r.p.id === fit.pick) || res[0];
    $$('[data-place]').forEach(b => b.setAttribute('aria-pressed', b.dataset.place === fit.place));
    for (const k of 'wdh') { if (document.activeElement !== $('#n' + k)) $('#n' + k).value = fit[k]; $('#r' + k).value = fit[k]; }
    $('#niche').innerHTML = nicheSvg(fit, cur.p, cur.ok, cur.ok ? Math.min(cur.count, 6) : 1);
    $('#say').textContent = cur.ok
      ? `${cur.p.name}: ${cur.count > 1 ? `${cur.count} ${plural(cur.count, 'штука', 'штуки', 'штук')} в ряд` : 'входит'}. Останется ${cm(fit.w - cur.p.w * cur.count)} см ${DIM.w}, ${cm(fit.d - cur.p.d)} ${DIM.d}, ${cm(fit.h - cur.p.h)} ${DIM.h}.`
      : `${cur.p.name} не входит: не хватает ${cur.short.map(k => `${cm(cur.p[k] - fit[k])} см ${DIM[k]}`).join(', ')}.`;
    $('#matches').innerHTML = res.map(r => `<li class="${r.ok ? 'ok' : 'no'}"><button type="button" class="pick" data-pick="${r.p.id}" aria-pressed="${r === cur}"><b>${r.p.name}</b><span>${r.ok ? `Входит, ${rub(r.p.price)}` : `Не хватает ${cm(Math.max(...r.short.map(k => r.p[k] - fit[k])))} см`}</span></button>${r.ok ? `<button type="button" class="btn" data-add="${r.p.id}"></button>` : ''}</li>`).join('');
    save('sa-fit', fit);
    drawCart();
  }
  function setPlace(k) { const { w, d, h } = PLACES[k]; Object.assign(fit, { place: k, w, d, h, pick: null }); drawFit(); }
  for (const k of 'wdh') {
    const set = v => { const i = $('#r' + k); if (v >= +i.min && v <= +i.max) { fit[k] = Math.round(v); drawFit(); } };
    $('#r' + k).addEventListener('input', e => set(+e.target.value));
    $('#n' + k).addEventListener('input', e => set(+e.target.value));
    $('#n' + k).addEventListener('blur', e => { e.target.value = fit[k]; });
  }

  // ---------- пустоты ----------
  const vol = v => v.w * v.d * v.h / 1000, max = Math.max(...VOIDS.map(vol));
  $('#voids').innerHTML = VOIDS.map(v => `<li><a href="#podbor" data-go="${v.place}"><span>${v.name}</span><small>${v.w} × ${v.d} × ${v.h} см</small><i style="width:${vol(v) / max * 100}%"></i><b>${Math.round(vol(v))} л</b></a></li>`).join('');

  // ---------- карточка товара ----------
  const item = $('#item'), bag = $('#bag');
  function route() {
    const p = byId(location.hash.slice(1));
    if (!p) { if (item.open) item.close(); return; }
    $('#item-body').innerHTML = `<div class="pic">${productSvg(p)}</div><div class="info"><h2 id="item-name">${p.name}</h2><p>${p.text}</p>
      <dl><div><dt>Ширина, глубина, высота</dt><dd>${p.w} × ${p.d} × ${p.h} см</dd></div>${Object.entries(p.specs).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="buy"><b>${rub(p.price)}</b><button type="button" class="btn" data-add="${p.id}"></button></div>
      <button type="button" class="link" data-try="${p.id}">Проверить, войдёт ли к вам</button></div>`;
    drawCart();
    if (!item.open) item.showModal();
  }
  const dropHash = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch { /* адрес недоступен */ } };
  item.addEventListener('close', () => { if (byId(location.hash.slice(1))) dropHash(); });
  addEventListener('hashchange', route);

  // ---------- заказ ----------
  const form = $('#order'), FIELDS = ['fio', 'tel', 'addr', 'note'];
  try { const d = JSON.parse(sessionStorage.getItem('sa-form')) || {}; FIELDS.forEach(k => { if (d[k]) $('#' + k).value = d[k]; }); } catch { /* черновика нет */ }
  form.addEventListener('input', () => { try { sessionStorage.setItem('sa-form', JSON.stringify(Object.fromEntries(FIELDS.map(k => [k, $('#' + k).value])))); } catch { /* без черновика */ } });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = ['Заказ Small Apartment', '', ...lines().map(({ p, n }) => `${p.name}, ${n} шт. — ${rub(p.price * n)}`), `Итого: ${rub(total())}`, '',
      `Имя: ${$('#fio').value.trim()}`, `Телефон: ${$('#tel').value.trim()}`, `Доставка: ${form.elements.way.value}`, `Адрес: ${$('#addr').value.trim()}`, $('#note').value.trim() && `Комментарий: ${$('#note').value.trim()}`].filter(s => s !== undefined && s !== false).join('\n').trim();
    $('#order-text').value = text;
    const q = encodeURIComponent(text), links = [];
    if (CONFIG.telegram) links.push(`<a class="btn" href="https://t.me/${CONFIG.telegram}?text=${q}">Отправить в Telegram</a>`);
    if (CONFIG.email) links.push(`<a class="btn" href="mailto:${CONFIG.email}?subject=${encodeURIComponent('Заказ Small Apartment')}&body=${q}">Отправить на ${CONFIG.email}</a>`);
    $('#send').innerHTML = links.join('');
    $('#done-text').textContent = links.length ? 'Проверьте заказ и отправьте его нам. Стоимость доставки назовём в ответе.' : 'Заказ собран, но никуда не отправлен: в этой версии сайта ещё не указаны контакты магазина.';
    form.hidden = true; $('#done').hidden = false; $('#done h3').focus();
  });
  $('#back').addEventListener('click', () => { $('#done').hidden = true; form.hidden = false; });
  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget, t = $('#order-text');
    try { await navigator.clipboard.writeText(t.value); b.textContent = 'Скопировано'; } catch { t.select(); b.textContent = 'Выделено, скопируйте вручную'; }
    setTimeout(() => { b.textContent = 'Скопировать текст'; }, 2500);
  });

  // ---------- клики ----------
  $('#cart-open').addEventListener('click', () => bag.showModal());
  document.addEventListener('click', e => {
    if (e.target === item || e.target === bag) return e.target.close();
    const b = e.target.closest('[data-add],[data-q],[data-room],[data-place],[data-pick],[data-go],[data-try],[data-close]');
    if (!b) return;
    const d = b.dataset;
    if (d.add) { if (cart[d.add]) { if (item.open) item.close(); if (!bag.open) bag.showModal(); } else setQty(d.add, 1); }
    else if (d.q) { const f = b.getAttribute('aria-label'); setQty(d.q, +d.n); ($$('#lines button').find(x => x.getAttribute('aria-label') === f) || $('#bag [data-close]')).focus(); }
    else if (d.room) { room = d.room; $$('[data-room]').forEach(x => x.setAttribute('aria-pressed', x === b)); drawCatalog(); }
    else if (d.place) setPlace(d.place);
    else if (d.pick) { fit.pick = d.pick; drawFit(); $(`[data-pick="${d.pick}"]`).focus(); }
    else if (d.go) setPlace(d.go);
    else if (d.try) { const p = byId(d.try); setPlace(p.places[0]); fit.pick = p.id; drawFit(); item.close(); $('#podbor').scrollIntoView(); }
    else b.closest('dialog').close();
  });

  if (CONFIG.telegram || CONFIG.email) {
    $('#contacts').innerHTML = [CONFIG.telegram && `<a href="https://t.me/${CONFIG.telegram}">Telegram: @${CONFIG.telegram}</a>`, CONFIG.email && `<a href="mailto:${CONFIG.email}">${CONFIG.email}</a>`].filter(Boolean).join('');
  }
  drawCatalog(); drawFit(); route();
}
