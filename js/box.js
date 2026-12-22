/* Рисует коробку в аксонометрии. Каждая грань — плоская группа с матрицей,
   поэтому надпись, лента и тени ложатся на неё без искажений.
   Box.svg(opts) возвращает строку SVG; крышку поднимает класс .open на <svg>. */
const Box = (() => {
  const A = (-23 * Math.PI) / 180, P = (43 * Math.PI) / 180;
  const X = [Math.cos(A), Math.sin(A) * Math.sin(P)];
  const Z = [-Math.sin(A), Math.cos(A) * Math.sin(P)];
  const Y = [0, -Math.cos(P)];
  const pt = (x, y, z) => [x * X[0] + z * Z[0], x * X[1] + z * Z[1] + y * Y[1]];
  const n = v => +v.toFixed(2);
  const poly = ps => 'M' + ps.map(p => n(p[0]) + ' ' + n(p[1])).join('L') + 'Z';
  const face = (o, u, v, body) =>
    `<g transform="matrix(${[u[0], u[1], v[0], v[1], o[0], o[1]].map(n4).join(' ')})">${body}</g>`;
  const n4 = v => +v.toFixed(4);
  const DOWN = [0, -Y[1]];
  const rect = (x, y, w, h, fill, extra = '') =>
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const p = hex(a), q = hex(b);
    return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  const lum = c => { const [r, g, b] = hex(c); return (r * .3 + g * .59 + b * .11) / 255; };

  const FOIL = {
    gold:   { on: ['#fff3c4', '#e2b84e', '#fbe39a', '#b98420'], off: ['#c08a22', '#8a5a08', '#d3a23c', '#7a4d04'] },
    silver: { on: ['#ffffff', '#b9c0c9', '#f2f5f8', '#8f98a4'], off: ['#8d95a0', '#5d6570', '#a7afb9', '#4c545f'] },
    copper: { on: ['#ffdcc6', '#dd8a62', '#ffc9ab', '#a9532e'], off: ['#c0683f', '#8a3d1c', '#d6845c', '#77310f'] },
  };
  const FONT = {
    serif:  { family: 'Oranienbaum, Georgia, serif', size: 1, ls: 0 },
    script: { family: '"Great Vibes", cursive', size: 1.12, ls: 0 },
    sans:   { family: '"Golos Text", Arial, sans-serif', size: .7, ls: 3, upper: true },
  };

  const cv = document.createElement('canvas').getContext('2d');
  const measure = (t, f) => {
    cv.font = `400 100px ${f.family}`;
    return Math.max(1, cv.measureText(t).width / 100);
  };

  let uid = 0;

  /* Бант: четыре куска атласа с заломами, рисуется в экранных координатах */
  function bow(c, id, s, x, y) {
    const D = mix(c, '#000000', .42), M = mix(c, '#000000', .2), L = mix(c, '#ffffff', .4);
    const g = (k, x1, y1, x2, y2, a, b, d) =>
      `<linearGradient id="${id}${k}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></linearGradient>`;
    return `<g class="bow" transform="translate(${n(x)} ${n(y)}) scale(${s})"><defs>
      ${g('l', -100, -60, -10, 10, L, c, D)}${g('r', 20, -80, 96, 0, L, c, M)}
      ${g('t', -10, 10, -60, 84, M, c, L)}${g('k', -14, -14, 14, 16, L, c, D)}</defs>
      <path d="M-86 6C-60 22 50 40 104 14C96 34 20 52-40 40C-66 34-84 20-86 6Z" fill="#000" opacity=".2"/>
      <path d="M-4 4C-14 20-34 26-52 58L-33 57L-27 74C-16 48-1 30 8 10Z" fill="url(#${id}t)"/>
      <path d="M2 6C16 24 40 26 78 58L56 62L58 82C30 58 8 36-4 12Z" fill="url(#${id}t)"/>
      <path d="M2 6C18 26 42 32 66 60L58 82C30 58 8 36-4 12Z" fill="${D}" opacity=".22"/>
      <path d="M-2-2C-22-46-84-78-108-52C-126-30-98 2-62 10C-38 14-14 10-2 6Z" fill="url(#${id}l)"/>
      <path d="M-4 0C-26-30-72-54-92-42C-104-30-84-10-58-4C-38 0-18 2-4 0Z" fill="${D}"/>
      <path d="M-4 0C-30-20-62-36-88-34C-96-24-76-10-58-4C-38 0-18 2-4 0Z" fill="${M}"/>
      <path d="M2-2C14-50 72-92 102-72C126-54 104-14 66 2C40 12 14 12 2 6Z" fill="url(#${id}r)"/>
      <path d="M4 0C20-34 66-68 88-60C102-48 82-20 54-8C36 0 16 2 4 0Z" fill="${D}"/>
      <path d="M4 0C28-24 60-50 86-50C94-40 78-20 54-8C36 0 16 2 4 0Z" fill="${M}"/>
      <path d="M-12-6C-34-34-74-60-98-52M10-8C28-46 66-78 92-68" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-16-8C-14-18 12-20 17-10C21 0 19 14 12 18C2 23-12 20-17 13C-21 6-19-2-16-8Z" fill="url(#${id}k)"/>
      <path d="M-7-12C-10-2-10 8-6 17M6-14C10-4 10 8 5 18" fill="none" stroke="${D}" stroke-opacity=".5" stroke-width="1.8" stroke-linecap="round"/></g>`;
  }

  /* Наполнение: стоит на дне, 0,0 — точка опоры */
  const cyl = (r, h, side, top, extra = '') => {
    const e = r * .62;
    return `<path d="M${-r} ${-h}V${-e * .2}A${r} ${e} 0 0 0 ${r} ${-e * .2}V${-h}Z" fill="${side}"/>${extra}<ellipse cy="${-h}" rx="${r}" ry="${e}" fill="${top}"/>`;
  };
  const ITEM = {
    candle: id => `<defs><linearGradient id="${id}cn"><stop stop-color="#fffaf0"/><stop offset=".55" stop-color="#e9dcc6"/><stop offset="1" stop-color="#b9a58a"/></linearGradient></defs>
      ${cyl(30, 74, `url(#${id}cn)`, '#fff8ea', '<path d="M-22-44C-10-34 12-34 23-44V-16C12-6-10-6-22-16Z" fill="#fff"/><path d="M-12-26C-4-21 6-21 13-25" stroke="#7d6a50" stroke-width="2" fill="none"/>')}
      <ellipse cy="-74" rx="24" ry="14" fill="#f3e3c3"/><path d="M0-74V-88" stroke="#3a2c1c" stroke-width="2.4"/>`,
    tea: id => `<defs><linearGradient id="${id}tn"><stop stop-color="#5f86c9"/><stop offset=".5" stop-color="#2f56a0"/><stop offset="1" stop-color="#17305f"/></linearGradient></defs>
      ${cyl(27, 92, `url(#${id}tn)`, '#7fa2dc', '<path d="M-27-74A27 16.7 0 0 0 27-74" stroke="#132a55" stroke-width="2" fill="none"/><path d="M-19-50C-8-41 10-41 20-50V-18C10-9-8-9-19-18Z" fill="#f5ecd8"/>')}
      <ellipse cy="-94" rx="20" ry="12" fill="#a4bfe9"/>`,
    choc: () => `<path d="M-30-86L22-104L34-98L36-6L-18 12L-29 6Z" fill="#3a1a10"/><path d="M-30-86L22-104L24-12L-29 6Z" fill="#7a3d22"/><path d="M-30-60L23-78L24-34L-29-16Z" fill="#f4d9b8"/><path d="M-20-44L12-55" stroke="#7a3d22" stroke-width="4"/><path d="M22-104L34-98L36-6L24-12Z" fill="#4f2414"/>`,
    cup: id => `<defs><linearGradient id="${id}cp"><stop stop-color="#ffffff"/><stop offset=".6" stop-color="#f0c4c0"/><stop offset="1" stop-color="#c98682"/></linearGradient></defs>
      <path d="M28-44C52-52 54-16 24-18" fill="none" stroke="#d9a09b" stroke-width="7"/><path d="M-32-54C-32-20-22 6 0 6C22 6 32-20 32-54Z" fill="url(#${id}cp)"/><ellipse cy="-54" rx="32" ry="18" fill="#fff4f2"/><ellipse cy="-52" rx="26" ry="13" fill="#d79b95"/>`,
    own: () => `<path d="M-30-62L6-76L36-62L36-10L0 6L-30-8Z" fill="#c9a37a"/><path d="M-30-62L0-48L0 6L-30-8Z" fill="#dcb98f"/><path d="M-30-62L6-76L36-62L0-48Z" fill="#edd3b0"/><path d="M-14-69L18-55V-2" stroke="#a87f53" stroke-width="4" fill="none"/>`,
    card: () => `<path d="M-34-78L26-98L34-20L-27 0Z" fill="#d9cdb8"/><path d="M-36-80L24-100L32-22L-29-2Z" fill="#fffdf7"/><path d="M-22-62L14-74M-20-46L18-59M-18-32L6-40" stroke="#8b7f70" stroke-width="2.4" stroke-linecap="round"/>`,
  };

  /* Бумага тишью: мятая поверхность из треугольников, свет слева сзади.
     Возвращает ряды от дальнего к ближнему, чтобы вставить между ними предметы. */
  function tissue(W, D, y, c) {
    const nx = Math.max(5, Math.round(W / 15)), nz = Math.max(4, Math.round(D / 15));
    const rnd = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
    const P3 = (i, j) => {
      const ex = i === 0 || i === nx, ez = j === 0 || j === nz, edge = ex || ez;
      const jx = ex ? 0 : (rnd(i, j, 1) - .5) * .8, jz = ez ? 0 : (rnd(i, j, 2) - .5) * .8;
      return [-W + 2 * W * (i + jx) / nx, y + (edge ? 2 + 15 * rnd(i, j, 3) : -13 + 22 * rnd(i, j, 3)), -D + 2 * D * (j + jz) / nz];
    };
    const tri = (a, b, q) => {
      const u = b.map((v, i) => v - a[i]), v = q.map((t, i) => t - a[i]);
      let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...m) || 1; if (m[1] < 0) m = m.map(t => -t);
      const k = (m[0] * -.5 + m[1] * .78 + m[2] * -.38) / l;
      const f = k > .72 ? mix(c, '#ffffff', Math.min(1, (k - .72) * 2.6)) : mix(c, '#000000', Math.min(.34, (.72 - k) * .42));
      return `<path d="${poly([pt(...a), pt(...b), pt(...q)])}" fill="${f}" stroke="${f}" stroke-width=".7"/>`;
    };
    return Array.from({ length: nz }, (_, j) => [-D + 2 * D * (j + 1) / nz, Array.from({ length: nx }, (_, i) => {
      const [a, b, q, r] = [P3(i, j), P3(i + 1, j), P3(i + 1, j + 1), P3(i, j + 1)];
      return rnd(i, j, 5) > .5 ? tri(a, b, q) + tri(a, q, r) : tri(a, b, r) + tri(b, q, r);
    }).join('')]);
  }

  function hull(ps) {
    ps = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = s => s.reduce((h, p) => {
      while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p); return h;
    }, []);
    return half(ps).slice(0, -1).concat(half(ps.reverse()).slice(0, -1));
  }

  /* o: w,d,h — размер в px; box, ribbon — цвета; foil, font, text, sub;
     items — массив ключей ITEM; part — рисовать только 'lid' | 'base' | 'tissue' | 'items' */
  function svg(o) {
    const { w, d, h, box, ribbon, foil = 'gold', font = 'serif', text = '', sub = '', items = [], tint = '#ffffff', part } = o;
    const id = 'b' + ++uid, light = lum(box) > .55;
    const W = w / 2, D = d / 2, lh = Math.min(38, h * .36), e = 3;
    const sh = light ? '#6b5a72' : '#000000';
    const c = { top: mix(box, '#ffffff', light ? .35 : .1), top2: mix(box, sh, .1), left: mix(box, sh, light ? .1 : .16), left2: mix(box, sh, light ? .2 : .3), front: mix(box, sh, light ? .22 : .36), front2: mix(box, sh, light ? .36 : .55) };
    const rl = mix(ribbon, '#ffffff', .3), rd = mix(ribbon, '#000000', .3), rdd = mix(ribbon, '#000000', .48);
    const rw = o.rw || Math.max(24, Math.min(34, w * .1)), rx = o.rx ?? w * .27;      // ширина ленты и её место
    const lg = (k, a, b, dir = 'x2="1" y2="0"') => `<linearGradient id="${id}${k}" x1="0" y1="0" ${dir}><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    const satin = (k, a, b, z) => `<linearGradient id="${id}${k}"><stop stop-color="${b}"/><stop offset=".22" stop-color="${a}"/><stop offset=".5" stop-color="${z}"/><stop offset=".8" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    const dn = 'x2="0" y2="1"';

    let defs = lg('T', c.top, c.top2, 'x2="1" y2="1"') + lg('L', c.left, c.left2, dn) + lg('F', c.front, c.front2, 'x2=".6" y2="1"') +
      satin('R', ribbon, rd, rl) + satin('Q', rd, rdd, ribbon) + lg('S', '#000', '#000', dn).replace('<stop ', '<stop stop-opacity=".42" ').replace('offset="1" ', 'offset="1" stop-opacity="0" ');
    const F = FOIL[foil];
    if (F) { const s = light ? F.off : F.on; defs += `<linearGradient id="${id}G" x1="0" y1="0" x2="1" y2=".5">${s.concat(s).map((q, i) => `<stop offset="${n(i / 7)}" stop-color="${q}"/>`).join('')}</linearGradient>`; }

    // тень на столе
    const foot = (dx, dz) => [[-W, -D], [W, -D], [W, D], [-W, D]].map(([x, z]) => pt(x + dx, 0, z + dz));
    const shadow = part && part !== 'base' ? '' :
      `<path d="${poly(hull(foot(0, 0).concat(foot(h * .95, h * .5))))}" fill="url(#${id}H)"/>`;
    const s0 = pt(0, 0, 0), s1 = pt(W + h * .95, 0, D + h * .5);
    defs += `<linearGradient id="${id}H" gradientUnits="userSpaceOnUse" x1="${n(s0[0])}" y1="${n(s0[1])}" x2="${n(s1[0])}" y2="${n(s1[1])}"><stop offset=".3" stop-color="var(--shade,#000)" stop-opacity=".5"/><stop offset="1" stop-color="var(--shade,#000)" stop-opacity=".12"/></linearGradient>`;

    // короб
    const bh = h - 6;
    const leftFace = (y, H, ex, body) => face(pt(-W - ex, y + H, -D - ex), Z, DOWN, rect(0, 0, d + 2 * ex, H, `url(#${id}L)`) + body);
    const frontFace = (y, H, ex, body) => face(pt(-W - ex, y + H, D + ex), X, DOWN, rect(0, 0, w + 2 * ex, H, `url(#${id}F)`) + body);
    const inner = face(pt(-W, bh, -D), X, DOWN, rect(0, 0, w, bh, mix(box, sh, .5))) +
      `<path d="${poly([pt(W, bh, -D), pt(W, bh, D), pt(W, 0, D), pt(W, 0, -D)])}" fill="${mix(box, sh, .3)}"/>` +
      `<path d="${poly([pt(-W, 6, -D), pt(W, 6, -D), pt(W, 6, D), pt(-W, 6, D)])}" fill="${mix(box, sh, .6)}"/>`;
    const lidShade = `<g class="lidshade">${rect(0, lh - 6, w, 22, `url(#${id}S)`)}</g>`;
    const base = leftFace(0, bh, 0, `<g class="lidshade">${rect(0, lh - 6, d, 16, `url(#${id}S)`)}</g>`) +
      frontFace(0, bh, 0, `<g class="tied">${rect(W + rx - rw / 2, 0, rw, bh, `url(#${id}Q)`)}</g>` + lidShade) +
      `<path d="M${pt(-W, bh, -D).map(n)}L${pt(-W, bh, D).map(n)}L${pt(W, bh, D).map(n)}" fill="none" stroke="${mix(box, '#ffffff', .4)}" stroke-opacity=".7" stroke-width="1.6"/>`;

    // наполнение
    const y0 = bh - 6;
    const iw = w - 60, cnt = items.length, sc = Math.min(1.05, w / 300, iw / Math.max(cnt, 1) / 62);
    const goods = items.map((k, i) => {
      const x = cnt > 1 ? -iw / 2 + 18 + (iw - 36) * i / (cnt - 1) : 0, z = (i % 2 ? .14 : -.14) * d;
      const [px, py] = pt(x, y0 - 22 * sc, z);
      return [z, `<g transform="translate(${n(px)} ${n(py)}) scale(${n(sc)})">${ITEM[k] ? ITEM[k](id) : ''}</g>`];
    });
    const rows = tissue(W - 3, D - 3, y0, tint);
    const layers = (withGoods, withPaper) => (withPaper ? rows : []).concat(withGoods ? goods : [])
      .sort((a, b) => a[0] - b[0]).map(a => a[1]).join('');

    // крышка
    const lw = w + 2 * e, ld = d + 2 * e, ly = h - lh;
    const f = FONT[font] || FONT.serif, tx = f.upper ? text.toUpperCase() : text;
    const left = 0, room = W + e + rx - rw / 2;                                        // поле слева от ленты
    const fs = tx ? Math.min(ld * (font === 'script' ? .46 : .4), (room * .74) / (measure(tx, f) + f.ls / 100 * tx.length)) * (f.size < 1 ? .92 : 1) : 0;
    const cx = left + room * .455, cy = ld * .63 + fs * .32 - (sub ? ld * .04 : 0);
    const tAttr = (dx, dy, fill, op = 1) => `<text x="${n(cx + dx)}" y="${n(cy + dy)}" text-anchor="middle" font-size="${n(fs)}" style='font-family:${f.family};letter-spacing:${n(f.ls * fs / 100)}px' fill="${fill}" fill-opacity="${op}">${esc(tx)}</text>`;
    const sAttr = (dy, fill, op = 1) => sub ? `<text x="${n(cx)}" y="${n(ld * .88 + dy)}" text-anchor="middle" font-size="${n(Math.max(11, ld * .062))}" style='font-family:"Golos Text",Arial,sans-serif;letter-spacing:.08em' fill="${fill}" fill-opacity="${op}">${esc(sub)}</text>` : '';
    const stamp = !tx && !sub ? '' : F
      ? tAttr(-.7, -.9, '#000', .32) + sAttr(-.6, '#000', .3) + tAttr(0, 0, `url(#${id}G)`) + sAttr(0, `url(#${id}G)`)
      : tAttr(1, 1.3, '#fff', light ? .9 : .3) + sAttr(.9, '#fff', light ? .9 : .3) + tAttr(0, 0, mix(box, sh, light ? .46 : .55)) + sAttr(0, mix(box, sh, light ? .46 : .55));
    const bandX = W + e + rx - rw / 2;
    const top = face(pt(-W - e, h, -D - e), X, Z,
      rect(0, 0, lw, ld, `url(#${id}T)`) + rect(7, 7, lw - 14, ld - 14, 'none', `stroke="${mix(box, light ? sh : '#ffffff', .16)}" stroke-width="1"`) +
      rect(bandX + 3, 0, rw + 3, ld, '#000', 'opacity=".22"') + rect(bandX, 0, rw, ld, `url(#${id}R)`) +
      rect(bandX + 2.5, 0, 1, ld, rl, 'opacity=".8"') + rect(bandX + rw - 3.5, 0, 1, ld, rl, 'opacity=".5"') + stamp);
    const knot = pt(rx, h, -D * .3);
    const bs = o.bow ?? Math.min(.92, Math.max(.46, ld / 270));
    const lid = `<g class="lid">` + leftFace(ly, lh, e, '') + frontFace(ly, lh, e, rect(bandX, 0, rw, lh, `url(#${id}Q)`)) + top +
      `<path d="M${pt(-W - e, h, -D - e).map(n)}L${pt(-W - e, h, D + e).map(n)}L${pt(W + e, h, D + e).map(n)}" fill="none" stroke="${mix(box, '#ffffff', light ? .9 : .38)}" stroke-width="1.7" stroke-linejoin="round"/>` +
      bow(ribbon, id + 'w', bs, knot[0], knot[1] - 6) + `</g>`;

    // кадр
    const all = [pt(-W, 0, D), pt(W + h * .95, 0, D + h * .5), pt(W, h, -D), pt(-W, h, -D), pt(-W, 0, -D), pt(W, 0, D)];
    const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    let vb = o.view || [Math.min(...xs) - 14, Math.min(...ys, knot[1] - 92 * bs) - 10, 0, 0];
    if (!o.view) { vb[2] = Math.max(...xs) + 14 - vb[0]; vb[3] = Math.max(...ys) + 14 - vb[1]; }
    const open = (part === 'items' || part === 'tissue' || part === 'base') ? ' open' : o.open ? ' open' : '';
    const body = part === 'lid' ? lid : part === 'base' ? shadow + inner + base : part === 'tissue' ? layers(false, true) : part === 'items' ? layers(true, false)
      : shadow + inner + '<g class="guts">' + layers(true, true) + '</g>' + base + lid;
    return `<svg class="box${open}" viewBox="${vb.map(n).join(' ')}" role="img" aria-label="${esc(o.label || 'Подарочная коробка' + (text ? ' с надписью «' + text + '»' : ''))}"><defs>${defs}</defs>${body}</svg>`;
  }
  return { svg, mix, lum };
})();
