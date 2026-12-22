{
  const $ = (id) => document.getElementById(id);
  const json = (id) => JSON.parse($(id)?.textContent || 'null');
  const kits = json('kits'), cycle = json('cycle');
  const rub = (n) => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₽';
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('luminew-order')) || {}; } catch { return {}; } },
    set(v) { try { localStorage.setItem('luminew-order', JSON.stringify({ ...store.get(), ...v })); } catch {} },
  };
  const picked = (name, root = document) => root.querySelector(`input[name="${name}"]:checked`)?.value;
  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a > 1 && a < 5 && (b < 12 || b > 14) ? few : many;
  };

  // Кассета по дням
  const range = $('dayRange');
  if (range) {
    const tray = $('tray'), cells = [...tray.children], start = new Date();
    const date = (d) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + d - 1).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    let filled = null;
    const text = (day, skip, price) => {
      const second = day > cycle.length, d = second ? day - cycle.length : day, left = cycle.length - d + 1;
      const rest = left > 1 ? `${plural(left, 'Осталась', 'Осталось', 'Осталось')} ${left} ${plural(left, 'порция', 'порции', 'порций')}.` : 'Последняя колба.';
      if (second && skip) {
        if (d < cycle.remind) return `Кассета пустая, у вас перерыв. Списаний не было. Следующая приедет к ${date(57)}.`;
        if (d <= cycle.lastChange) return `Напоминание: ${date(28 + cycle.charge)} спишем ${price}. Ещё можно передумать.`;
        return `Списали ${price}. Кассета приедет к началу следующего цикла, ${date(57)}.`;
      }
      if (second && d === 1) return 'Новая кассета в кейсе. В ней снова 28 порций.';
      if (d < cycle.remind) return `${rest} Делать ничего не нужно.`;
      if (!second && skip) return `${rest} Следующую кассету вы пропустили: списания и доставки не будет.`;
      const base = second ? 28 : 0;
      if (d <= cycle.lastChange) return `${rest} Напоминание: ${date(base + cycle.charge)} спишем ${price}. Сегодня ещё можно сдвинуть, пропустить или отказаться.`;
      if (d < cycle.arrive) return `${rest} Списали ${price}, кассета в пути.`;
      return `${rest} Новая кассета уже у вас.`;
    };
    const draw = () => {
      const day = +range.value, tone = picked('tone'), skip = picked('skip') === 'yes';
      const second = day > cycle.length, used = second ? (skip ? 28 : day - 29) : day - 1;
      const price = rub(kits.find((k) => k.tone === tone).price.refill);
      tray.dataset.tone = tone;
      cells.forEach((c, i) => c.classList.toggle('off', i < used));
      const full = second && !skip;
      if (full && filled === false) { tray.classList.remove('fill'); void tray.offsetWidth; tray.classList.add('fill'); }
      if (!full) tray.classList.remove('fill');
      filled = full;
      range.style.setProperty('--v', `${((day - 1) / 55) * 100}%`);
      $('simDay').textContent = `День ${day}`;
      $('simDate').textContent = `Если начать сегодня, это ${date(day)}`;
      const msg = text(day, skip, price);
      $('simText').textContent = msg;
      range.setAttribute('aria-valuetext', `День ${day}. ${msg}`);
      tray.setAttribute('aria-label', `Кассета: полных колб ${28 - used} из 28`);
    };
    range.addEventListener('input', draw);
    document.querySelectorAll('input[name="tone"],input[name="skip"]').forEach((e) => e.addEventListener('change', draw));
    document.querySelectorAll('.marks button').forEach((b) => b.addEventListener('click', () => { range.value = b.dataset.day; draw(); range.focus(); }));
    cells.forEach((c, i) => c.addEventListener('click', () => { range.value = i + 1 + (+range.value > 28 && picked('skip') === 'no' ? 28 : 0); draw(); }));
    draw();
  }

  // Проверка ограничений
  const check = $('checkForm');
  if (check) {
    const words = { ok: 'Ограничений из списка нет', ask: 'Сначала спросите врача', no: 'Не подходит' };
    const max = (a, b) => (a === 'no' || b === 'no' ? 'no' : a === 'ask' || b === 'ask' ? 'ask' : 'ok');
    const run = () => {
      const r = { day: 'ok', eve: 'ok' };
      check.querySelectorAll(':checked').forEach((e) => { r.day = max(r.day, e.dataset.day); r.eve = max(r.eve, e.dataset.eve); });
      r.both = max(r.day, r.eve);
      $('verdict').querySelectorAll('p').forEach((p) => { p.dataset.v = r[p.dataset.kit]; p.querySelector('span').textContent = words[r[p.dataset.kit]]; });
    };
    check.addEventListener('change', run);
    run();
  }

  // Страница набора
  const buy = $('buyForm');
  if (buy) buy.addEventListener('submit', (e) => {
    e.preventDefault();
    store.set({ kit: buy.dataset.kit, plan: picked('plan', buy) });
    location.href = './zakaz.html';
  });

  // Заявка
  const order = $('orderForm');
  if (order) {
    const saved = store.get(), open = $('sNow').dataset.open === 'true';
    const pre = (name, v) => { const el = [...order.elements].find((x) => x.name === name && x.value === v); if (el) el.checked = true; };
    if (saved.kit) pre('kit', saved.kit);
    if (saved.plan) pre('plan', saved.plan);
    const draw = () => {
      const k = kits.find((x) => x.slug === picked('kit', order)), plan = picked('plan', order), once = plan === 'once';
      order.querySelectorAll('[data-p]').forEach((e) => { e.textContent = rub(k.price[e.dataset.p]); });
      $('sKit').textContent = k.name;
      $('sFirst').textContent = rub(once ? k.price.once : k.price.first);
      $('sRefill').textContent = rub(k.price.refill);
      $('sEvery').textContent = plan === '56' ? 'раз в 56 дней' : 'каждые 28 дней';
      $('sNextRow').hidden = $('sEveryRow').hidden = once;
      $('sNow').textContent = open ? $('sFirst').textContent : rub(0);
      if ($('autoWrap')) $('autoWrap').hidden = once;
      store.set({ kit: k.slug, plan });
    };
    order.addEventListener('change', draw);
    draw();
    const email = $('email');
    const okMail = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
    const okAgree = () => $('adult').checked && $('pd').checked && (!$('auto') || $('autoWrap').hidden || $('auto').checked);
    const mark = () => { const ok = okMail(); $('emailErr').hidden = ok; email.setAttribute('aria-invalid', String(!ok)); return ok; };
    email.addEventListener('input', () => { if (!$('emailErr').hidden) mark(); });
    order.addEventListener('change', () => { if (okAgree()) $('agreeErr').hidden = true; });
    order.addEventListener('submit', async (e) => {
      e.preventDefault();
      const m = mark(), a = okAgree();
      $('agreeErr').hidden = a;
      if (!m) return email.focus();
      if (!a) return $('adult').focus();
      const btn = order.querySelector('[type=submit]'), url = order.dataset.endpoint, k = kits.find((x) => x.slug === picked('kit', order));
      const finish = (t, p) => { order.hidden = true; $('done').hidden = false; $('doneTitle').textContent = t; $('doneText').textContent = p; $('done').focus(); };
      if (!url) return finish('Форма работает, но пока никуда не подключена', `Выбор «${k.name}» сохранён в этом браузере. Адрес почты никуда не отправлен: приём заявок ещё не включён.`);
      btn.disabled = true;
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kit: k.slug, plan: picked('plan', order), email: email.value.trim(), adult: true, consentData: true, consentCharge: !!$('auto')?.checked && !$('autoWrap').hidden }) });
        if (!r.ok) throw new Error(r.status);
        finish(open ? 'Заказ принят' : 'Вы в списке', open ? 'Подробности отправили на почту.' : 'Напишем один раз, когда откроются продажи.');
      } catch {
        btn.disabled = false;
        $('agreeErr').textContent = 'Не получилось отправить. Проверьте связь и попробуйте ещё раз.';
        $('agreeErr').hidden = false;
      }
    });
  }
}
