{
  const D = window.DESK, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const money = n => n.toLocaleString("ru-RU") + " " + D.currency;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const order = D.kits.map(k => k.id);
  const inKit = (item, kit) => order.indexOf(item.from) <= order.indexOf(kit);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;

  /* Состояние живёт до закрытия вкладки, чтобы перезагрузка не стирала форму. */
  const fields = ["dw", "dd", "name", "contact", "city", "comment"];
  let S = { kit: "m", color: D.colors[0].id, qty: 1, f: {} };
  try {
    const saved = JSON.parse(sessionStorage.getItem("desk-reset") || "{}");
    if (order.includes(saved.kit)) S.kit = saved.kit;
    if (D.colors.some(c => c.id === saved.color)) S.color = saved.color;
    if (saved.qty >= 1 && saved.qty <= 20) S.qty = saved.qty | 0;
    if (saved.f) S.f = saved.f;
  } catch { }
  fields.forEach(id => { if (typeof S.f[id] === "string") $("#" + id).value = S.f[id]; });
  const save = () => { try { sessionStorage.setItem("desk-reset", JSON.stringify(S)); } catch { } };

  /* ---------- стол на первом экране ---------- */
  const desk = $("#desk");
  let tidy = calm;
  const kitIds = ["mat", "papertray", "cablebox", "pentray", "cup", "clipbox", "stand", "clip", "catchall", "coaster", "planner"];
  const place = () => {
    kitIds.forEach(id => {
      const g = desk.querySelector(`[data-id=${id}]`), [x, y] = LAYOUT.l[id];
      g.style.setProperty("--x", x); g.style.setProperty("--y", tidy ? y : y - 36);
      g.classList.toggle("off", !tidy);
    });
    Object.entries(MINE).forEach(([id, p]) => {
      const g = desk.querySelector(`[data-id=${id}]`), [x, y, r] = p[tidy ? 1 : 0];
      g.style.setProperty("--x", x); g.style.setProperty("--y", y); g.querySelectorAll(".rt").forEach(e => e.style.setProperty("--r", r));
      g.classList.toggle("off", id === "lines" ? !tidy : id === "tangle" ? tidy : false);
    });
    $("#reset span").textContent = tidy ? "Беспорядок" : "Reset";
  };
  desk.innerHTML = kitIds.map((id, i) => shape(id, 0, 0, 0, "", i)).join("") +
    Object.keys(MINE).map((id, i) => shape(id, 0, 0, 0, "", i + 3)).join("");
  place();
  let auto = calm ? 0 : setTimeout(() => { tidy = true; place(); }, 1300);
  $("#reset").addEventListener("click", () => { clearTimeout(auto); tidy = !tidy; place(); });

  // Мышью вещи можно перекладывать; на тач-экранах палец прокручивает страницу.
  let held = null;
  desk.addEventListener("pointerdown", e => {
    const g = e.target.closest(".it");
    if (!g || e.pointerType === "touch" || e.button) return;
    clearTimeout(auto); e.preventDefault();
    const k = desk.getScreenCTM().a;
    held = { g, k, x: e.clientX, y: e.clientY, x0: +g.style.getPropertyValue("--x"), y0: +g.style.getPropertyValue("--y") };
    g.classList.add("grab"); desk.setPointerCapture(e.pointerId);
  });
  desk.addEventListener("pointermove", e => {
    if (!held) return;
    held.g.style.setProperty("--x", held.x0 + (e.clientX - held.x) / held.k);
    held.g.style.setProperty("--y", held.y0 + (e.clientY - held.y) / held.k);
  });
  const drop = () => {
    if (!held) return;
    const moved = +held.g.style.getPropertyValue("--x") !== held.x0 || +held.g.style.getPropertyValue("--y") !== held.y0;
    held.g.classList.remove("grab"); held = null;
    if (moved && tidy) { tidy = false; $("#reset span").textContent = "Reset"; }
  };
  desk.addEventListener("pointerup", drop); desk.addEventListener("pointercancel", drop);

  /* ---------- списки ---------- */
  const count = kit => D.items.filter(i => inKit(i, kit)).length;
  $("#kitlist").innerHTML = D.kits.map(k => { const n = count(k.id); return `<label><input type="radio" name="kit" value="${k.id}"><b>${esc(k.name)}</b><i>${money(k.price)}</i><span>${n} ${plural(n, "предмет", "предмета", "предметов")}. ${esc(k.about)}</span></label>`; }).join("");
  $("#okits").innerHTML = D.kits.map(k => `<label><input type="radio" name="okit" value="${k.id}">${esc(k.name)}</label>`).join("");
  $$("[data-colors]").forEach(b => b.innerHTML = D.colors.map(c => `<label><input type="radio" name="color-${b.dataset.colors}" value="${c.id}">${esc(c.name)}</label>`).join(""));
  $$(".colors input").forEach(i => { // образец берёт цвета из палитры в CSS
    const was = document.documentElement.dataset.color;
    document.documentElement.dataset.color = i.value;
    const st = getComputedStyle(document.documentElement);
    i.style.setProperty("--a", st.getPropertyValue("--k1")); i.style.setProperty("--b", st.getPropertyValue("--k2"));
    document.documentElement.dataset.color = was;
  });
  const PX = .48; // экранных пикселей на единицу рисунка
  $("#groups").innerHTML = D.kits.map((k, n) => {
    const own = D.items.filter(i => i.from === k.id);
    const head = n ? `В «${esc(k.name)}» ещё ${own.length}` : `«${esc(k.name)}», ${own.length} ${plural(own.length, "предмет", "предмета", "предметов")}`;
    return `<div class="group"><h3>${head}</h3><ul>${own.map(i => {
      const { w, h } = ITEMS[i.id];
      return `<li class="${w > 400 ? "wide" : ""}"><svg width="${w * PX}" height="${h * PX}" viewBox="${-w / 2} ${-h / 2} ${w} ${h}" aria-hidden="true">${shape(i.id, 0, 0, 0)}</svg><b>${esc(i.name)}</b><span>${esc(i.size)}, ${esc(i.made)}</span></li>`;
    }).join("")}</ul></div>`;
  }).join("");
  $("#mins").innerHTML = "<i></i>".repeat(20);
  $("#faqlist").innerHTML = D.faq.map(([q, a], i) => `<details${i ? "" : " open"}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  $$("[data-mail]").forEach(a => a.href = "mailto:" + D.email);

  /* ---------- примерка ---------- */
  const kitArt = (kit, ox, oy) => Object.entries(LAYOUT[kit]).map(([id, [x, y]]) => shape(id, x + ox, y + oy, 0)).join("");
  const mine = list => list.map(([id, x, y]) => shape(id, x, y, 0)).join("");
  const drawPlan = kit => {
    const w = +$("#dw").value, d = +$("#dd").value, W = w * 10, H = d * 10, [nw, nd] = kit.need;
    $("#dwo").textContent = w + " см"; $("#ddo").textContent = d + " см";
    let ox, oy, own;
    if (kit.id === "s") {
      ox = W - 285; oy = 15; // дальний правый угол
      const y = H - 150, x = Math.min(W / 2, W - 475);
      own = mine([["laptop", x, y]]);
    } else {
      ox = (W - nw * 10) / 2 + (kit.id === "m" ? 15 : 0); oy = (H - nd * 10) / 2 + (kit.id === "m" ? 15 : 0);
      const [mx, my] = LAYOUT[kit.id].mat, [cx, cy] = LAYOUT[kit.id].coaster;
      own = mine([["laptop", ox + mx - 150, oy + my], ["mouse", ox + mx + 95, oy + my + 15], ["mug", ox + cx, oy + cy]]);
    }
    const sx = (1600 - W) / 2;
    $("#plan").innerHTML = `<g transform="translate(${sx} 0)"><rect x="14" y="20" width="${W}" height="${H}" rx="14" fill="var(--sh)" opacity=".28"/><rect width="${W}" height="${H}" rx="14" fill="var(--desk)"/>${kitArt(kit.id, ox, oy)}${own}<text class="dim" x="${W / 2}" y="${H + 72}" text-anchor="middle">${w} × ${d} см</text></g>`;
    const okW = w >= nw, okD = d >= nd;
    let t;
    if (okW && okD) {
      const left = Math.round(100 * (1 - nw * nd / (w * d)));
      t = left > 8 ? `«${kit.name}» помещается. Свободными останутся около ${left}% стола.` : `«${kit.name}» помещается и займёт стол целиком.`;
    } else {
      const other = [...D.kits].reverse().find(k => w >= k.need[0] && d >= k.need[1]);
      t = `«${kit.name}» не поместится: нужно от ${nw} × ${nd} см.` + (other ? ` На такой стол подойдёт «${other.name}».` : "");
    }
    $("#verdict").textContent = t;
  };

  /* ---------- общий вывод ---------- */
  const out = (k, v) => $$(`[data-out=${k}]`).forEach(e => e.textContent = v);
  const render = () => {
    const kit = D.kits.find(k => k.id === S.kit), color = D.colors.find(c => c.id === S.color);
    document.documentElement.dataset.color = S.color;
    $("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue("--desk").trim();
    $$("[name=kit],[name=okit]").forEach(i => i.checked = i.value === S.kit);
    $$(".colors input").forEach(i => i.checked = i.value === S.color);
    out("kit", `«${kit.name}»`); out("color", color.name.toLowerCase()); out("total", money(kit.price * S.qty));
    out("note", D.sampleNote); out("email", D.email);
    $("#qty").textContent = S.qty; $("#minus").disabled = S.qty <= 1; $("#plus").disabled = S.qty >= 20;
    $("#sliplist").innerHTML = D.items.filter(i => inKit(i, S.kit)).map(i => `<li>${esc(i.name)}</li>`).join("");
    $("#slipart").setAttribute("viewBox", `0 0 ${kit.need[0] * 10} ${kit.need[1] * 10}`);
    $("#slipart").innerHTML = kitArt(kit.id, 0, 0);
    drawPlan(kit); save();
  };
  const stale = () => { $("#done").hidden = true; };
  document.addEventListener("change", e => {
    const n = e.target.name || "";
    if (n === "kit" || n === "okit") S.kit = e.target.value;
    else if (n.startsWith("color-")) S.color = e.target.value;
    else return;
    stale(); render();
  });
  const step = d => () => { S.qty = Math.min(20, Math.max(1, S.qty + d)); stale(); render(); };
  $("#minus").addEventListener("click", step(-1)); $("#plus").addEventListener("click", step(1));
  document.addEventListener("input", e => {
    if (!fields.includes(e.target.id)) return;
    S.f[e.target.id] = e.target.value;
    if (e.target.type === "range") drawPlan(D.kits.find(k => k.id === S.kit));
    else { stale(); if (e.target.value.trim()) mark(e.target, ""); }
    save();
  });

  /* ---------- заказ: собираем письмо, ничего не отправляем сами ---------- */
  function mark(el, msg) { el.setAttribute("aria-invalid", !!msg); const s = $("#e-" + el.id); if (s) s.textContent = msg; }
  $("#form").addEventListener("submit", e => {
    e.preventDefault();
    const v = id => $("#" + id).value.trim();
    mark($("#name"), v("name") ? "" : "Напишите, как к вам обращаться");
    mark($("#contact"), v("contact") ? "" : "Укажите, куда вам ответить");
    const bad = $("#form [aria-invalid=true]");
    if (bad) return bad.focus();
    const kit = D.kits.find(k => k.id === S.kit), color = D.colors.find(c => c.id === S.color);
    const text = [`Здравствуйте! Хочу заказать комплект «${kit.name}», цвет «${color.name}», ${S.qty} шт.`, `Сумма без доставки: ${money(kit.price * S.qty)}`, "", `Имя: ${v("name")}`, `Контакт: ${v("contact")}`, v("city") && `Город: ${v("city")}`, v("comment") && `Комментарий: ${v("comment")}`].filter((x, i) => x || i === 2).join("\n");
    $("#letter").textContent = text;
    $("#mail").href = `mailto:${D.email}?subject=${encodeURIComponent(`Заказ Desk Reset: ${kit.name}`)}&body=${encodeURIComponent(text.replace(/\n/g, "\r\n"))}`;
    $("#copy").textContent = "Скопировать текст";
    $("#done").hidden = false; $("#done").focus();
  });
  $("#copy").addEventListener("click", async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText($("#letter").textContent); b.textContent = "Скопировано"; }
    catch { getSelection().selectAllChildren($("#letter")); b.textContent = "Выделено, скопируйте вручную"; }
  });

  render();
}
