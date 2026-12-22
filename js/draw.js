// Рисунки в масштабе: одна единица SVG равна сантиметру.
// Косая проекция: глубина уходит вправо и вверх.
const KX = 0.32, KY = 0.24;
const at = (x, y, z) => [x + z * KX, -(y + z * KY)];
const r2 = n => Math.round(n * 100) / 100;
const poly = (pts, fill) => `<path d="M${pts.map(p => p.map(r2).join(' ')).join('L')}Z" fill="var(--${fill})"/>`;

const D = {
  box(x, y, z, w, h, d, c) {
    return poly([at(x, y + h, z), at(x + w, y + h, z), at(x + w, y + h, z + d), at(x, y + h, z + d)], c + '-t')
      + poly([at(x + w, y, z), at(x + w, y, z + d), at(x + w, y + h, z + d), at(x + w, y + h, z)], c + '-s')
      + poly([at(x, y, z), at(x + w, y, z), at(x + w, y + h, z), at(x, y + h, z)], c);
  },
  face(x, y, z, w, h, c, rx = 0) {
    const [a, b] = at(x, y + h, z);
    return `<rect x="${r2(a)}" y="${r2(b)}" width="${r2(w)}" height="${r2(h)}" rx="${rx}" fill="var(--${c})"/>`;
  },
  jar(x, y, z, w, h, c, cap) {
    const [a, b] = at(x, y, z), ry = w * 0.16, m = a + w / 2;
    const body = (y0, y1, k) => `<path d="M${r2(a)} ${r2(y1)}V${r2(y0)}A${w / 2} ${r2(ry)} 0 0 0 ${r2(a + w)} ${r2(y0)}V${r2(y1)}Z" fill="var(--${k})"/>`
      + `<path d="M${r2(a + w * .68)} ${r2(y1)}V${r2(y0 + ry * .9)}Q${r2(a + w * .9)} ${r2(y0 + ry * .8)} ${r2(a + w)} ${r2(y0)}V${r2(y1)}Z" fill="var(--${k}-s)"/>`
      + `<ellipse cx="${r2(m)}" cy="${r2(y1)}" rx="${w / 2}" ry="${r2(ry)}" fill="var(--${k}-t)"/>`;
    return body(b, b - h, c) + (cap ? body(b - h, b - h - h * .22, cap) : '');
  },
  // открытый лоток: сначала внутренность, потом содержимое, потом передняя стенка
  tray(x, y, z, w, h, d, c, inside = '') {
    return poly([at(x, y, z), at(x + w, y, z), at(x + w, y, z + d), at(x, y, z + d)], c + '-s')
      + poly([at(x, y, z + d), at(x + w, y, z + d), at(x + w, y + h, z + d), at(x, y + h, z + d)], c + '-s')
      + poly([at(x, y, z), at(x, y, z + d), at(x, y + h, z + d), at(x, y + h, z)], c + '-t')
      + inside
      + poly([at(x + w, y, z), at(x + w, y, z + d), at(x + w, y + h, z + d), at(x + w, y + h, z)], c + '-s')
      + D.face(x, y, z, w, h, c) + D.face(x, y + h - .9, z, w, .9, c + '-t');
  },
  // ниша с открытой передней стороной
  cubby(x, y, z, w, h, d, c) {
    const [a, b] = at(x, y, z), dx = Math.min(d * KX, w), dy = Math.min(d * KY, h);
    return D.face(x, y, z, w, h, c)
      + poly([[a, b], [a + dx, b - dy], [a + dx, b - h], [a, b - h]], c + '-s')
      + poly([[a, b], [a + dx, b - dy], [a + w, b - dy], [a + w, b]], c + '-t');
  },
  wheel(x, y, z, r) {
    const [a, b] = at(x, y + r, z);
    return `<circle cx="${r2(a)}" cy="${r2(b)}" r="${r}" fill="var(--b)"/><circle cx="${r2(a)}" cy="${r2(b)}" r="${r * .4}" fill="var(--p-t)"/>`;
  },
  roll(x, y, z, w, h, c) {
    return D.face(x, y, z, w, h, c, Math.min(w, h) * .45) + D.face(x + w * .12, y + h * .62, z, w * .76, h * .16, c + '-t', h * .08);
  },
};

// Каждый товар рисуется от левого нижнего переднего угла.
const ITEM = {
  cart(x, y, z) {
    const w = 13, d = 45; let s = '';
    s += D.wheel(x + w - 2, y, z + d - 4, 2.4) + D.wheel(x + 2.4, y, z + 1, 2.4) + D.wheel(x + w - 2.4, y, z + 1, 2.4);
    s += D.box(x, y + 5, z + d - 1.2, 1.2, 75, 1.2, 'r') + D.box(x + w - 1.2, y + 5, z + d - 1.2, 1.2, 75, 1.2, 'r');
    const fill = [
      yy => D.jar(x + 2.5, yy, z + 26, 8, 17, 'w', 'b') + D.jar(x + 2, yy, z + 6, 9, 15, 'p', 'b'),
      yy => D.box(x + 2, yy, z + 24, 8, 16, 12, 'b') + D.box(x + 2, yy, z + 6, 8, 14, 12, 'w'),
      yy => D.jar(x + 3, yy, z + 28, 6, 16, 'b', 'p') + D.jar(x + 2.5, yy, z + 8, 7.5, 12, 'w', 'p')];
    [6, 32, 58].forEach((yy, i) => { s += D.tray(x, y + yy, z, w, 7, d, 'r', fill[i](y + yy + 1)); });
    return s + D.face(x, y + 5, z, 1.2, 75, 'r-t') + D.face(x + w - 1.2, y + 5, z, 1.2, 75, 'r') + D.face(x, y + 78.8, z, w, 1.2, 'r-t');
  },
  tower(x, y, z) {
    let s = D.wheel(x + 3, y, z + 1, 2) + D.wheel(x + 15, y, z + 1, 2) + D.box(x, y + 4, z, 18, 116, 30, 'r');
    for (let i = 0; i < 4; i++) s += D.face(x + 1, y + 5.4 + i * 28.6, z, 16, .7, 'r-s') + D.face(x + 5.5, y + 26 + i * 28.6, z, 7, 2, 'r-s', 1);
    return s;
  },
  underbed(x, y, z) {
    const inside = D.box(x + 3, y + 5, z + 38, 23, 9, 32, 'w') + D.box(x + 28, y + 5, z + 38, 23, 8, 32, 'p')
      + D.box(x + 3, y + 5, z + 4, 23, 8, 30, 'p') + D.box(x + 28, y + 5, z + 4, 23, 9, 30, 'b');
    return D.wheel(x + 6, y, z, 2.2) + D.wheel(x + 49, y, z, 2.2) + D.tray(x, y + 3, z, 55, 13, 75, 'r', inside) + D.face(x + 19, y + 9, z, 17, 3, 'r-s', 1.5);
  },
  shoes(x, y, z) {
    let s = D.box(x, y, z, 60, 105, 17, 'r');
    for (const i of [0, 1, 2]) {
      const yy = y + 4 + i * 33;
      if (i !== 1) { s += D.face(x + 2, yy, z, 56, 31, 'r-s') + D.face(x + 2.6, yy + .6, z, 54.8, 29.8, 'r') + D.face(x + 24, yy + 26, z, 12, 1.8, 'r-s', .9); continue; }
      s += D.face(x + 2, yy, z, 56, 31, 'r-s');
      for (const k of [0, 1, 2, 3]) s += D.face(x + 7 + k * 12.5, yy + 10, z, 9, 17, k < 2 ? 'w' : 'b', 4) + D.face(x + 9 + k * 12.5, yy + 21, z, 5, 5, k < 2 ? 'p-s' : 'p', 2.4);
      s += poly([at(x + 2, yy, z), at(x + 58, yy, z), at(x + 58, yy + 28, z - 16), at(x + 2, yy + 28, z - 16)], 'r-t')
        + poly([at(x + 58, yy, z), at(x + 58, yy + 28, z - 16), at(x + 58, yy + 25, z)], 'r-s');
    }
    return s;
  },
  door(x, y, z) {
    let s = D.face(x + 4, y, z + 11, 2, 150, 'r-s') + D.face(x + 39, y, z + 11, 2, 150, 'r-s');
    const fill = [
      yy => D.jar(x + 5, yy, z + 5, 9, 16, 'w', 'b') + D.jar(x + 17, yy, z + 5, 9, 13, 'p', 'b') + D.jar(x + 30, yy, z + 5, 8, 17, 'b', 'w'),
      yy => D.roll(x + 4, yy, z + 5, 18, 13, 'b') + D.roll(x + 24, yy, z + 5, 17, 12, 'w'),
      yy => D.box(x + 5, yy, z + 4, 14, 14, 6, 'p') + D.box(x + 22, yy, z + 4, 9, 17, 6, 'w') + D.box(x + 33, yy, z + 4, 7, 12, 6, 'b'),
      yy => D.roll(x + 4, yy, z + 5, 36, 14, 'p'),
      yy => D.jar(x + 6, yy, z + 5, 8, 12, 'b', 'p') + D.jar(x + 18, yy, z + 5, 8, 14, 'w', 'p') + D.jar(x + 30, yy, z + 5, 8, 11, 'p', 'w')];
    fill.forEach((f, i) => { s += D.tray(x, y + 2 + i * 29, z, 45, 9, 12, 'r', f(y + 3 + i * 29)); });
    return s;
  },
  rack(x, y, z) {
    let s = D.box(x, y, z + 28, 2, 170, 2, 'r') + D.box(x + 64, y, z + 28, 2, 170, 2, 'r');
    const fill = [
      yy => D.box(x + 6, yy, z + 6, 26, 7, 20, 'w') + D.box(x + 6, yy + 7, z + 6, 26, 7, 20, 'p') + D.jar(x + 38, yy, z + 10, 9, 19, 'b', 'w') + D.jar(x + 50, yy, z + 10, 9, 15, 'w', 'b'),
      yy => D.box(x + 6, yy, z + 6, 28, 16, 20, 'p') + D.roll(x + 38, yy, z + 6, 11, 11, 'w') + D.roll(x + 50, yy, z + 6, 11, 11, 'w')];
    [100, 135].forEach((yy, i) => { s += D.box(x, y + yy, z, 66, 2.4, 30, 'r') + fill[i](y + yy + 2.4); });
    return s + D.box(x, y + 168, z, 66, 2, 30, 'r') + D.face(x, y, z, 2, 170, 'r-t') + D.box(x + 64, y, z, 2, 170, 2, 'r');
  },
  sink(x, y, z) {
    let s = D.face(x, y, z + 27, 1.4, 38, 'r-s') + D.box(x + 38.6, y, z + 26, 1.4, 38, 1.4, 'r');
    s += D.tray(x + 1, y + 2, z - 6, 38, 7, 28, 'r', D.jar(x + 4, y + 3, z + 8, 8, 13, 'w', 'p') + D.jar(x + 15, y + 3, z + 8, 8, 14, 'b', 'w') + D.box(x + 26, y + 3, z + 6, 11, 10, 8, 'p'));
    s += D.face(x, y, z, 1.4, 38, 'r') + D.tray(x, y + 23, z, 40, 6, 28, 'r', D.jar(x + 4, y + 24, z + 10, 7, 14, 'p', 'b') + D.jar(x + 14, y + 24, z + 10, 7, 12, 'w', 'b') + D.roll(x + 24, y + 24, z + 8, 13, 9, 'b'));
    return s + D.face(x, y, z, 1.4, 38, 'r-t') + D.face(x + 38.6, y, z, 1.4, 38, 'r');
  },
  spin(x, y, z) {
    const [cx, cy] = at(x + 14, y, z + 14), a = cx - 14;
    const e = (yy, rx, c) => `<ellipse cx="${r2(cx)}" cy="${r2(cy - yy)}" rx="${rx}" ry="${r2(rx * .3)}" fill="var(--${c})"/>`;
    const J = (dx, dz, w, h, c, k) => { const s = D.jar(0, 0, 0, w, h, c, k); return `<g transform="translate(${r2(a + dx)} ${r2(cy - 3.4 + dz)})">${s}</g>`; };
    return e(0, 9, 'r-s') + `<path d="M${r2(a)} ${r2(cy - 4)}v2.4a14 4.2 0 0 0 28 0v-2.4z" fill="var(--r)"/>` + e(4, 14, 'r-t') + e(3.6, 12.6, 'r-s')
      + J(5, -1.6, 7, 13, 'w', 'b') + J(14, -1.6, 7, 11, 'b', 'p') + J(3, 1.4, 6, 8, 'p', 'b') + J(10.5, 2.4, 6.5, 10, 'w', 'p') + J(18.6, 1.2, 6, 8, 'p', 'b')
      + `<path d="M${r2(a)} ${r2(cy - 4)}v2.4a14 4.2 0 0 0 28 0v-2.4a14 4.2 0 0 1 -28 0z" fill="var(--r)"/>`;
  },
  basket(x, y, z) {
    const wires = [0, 1, 2, 3, 4].map(i => D.face(x + 3 + i * 6, y, z, .7, 8, 'r-s')).join('');
    return D.box(x + 1, y + 8, z + 24, 1, 6, 1, 'r') + D.box(x + 28, y + 8, z + 24, 1, 6, 1, 'r')
      + D.tray(x, y, z, 30, 8, 26, 'r', D.roll(x + 2, y + 1, z + 10, 12, 9, 'w') + D.roll(x + 15, y + 1, z + 10, 13, 8, 'p')) + wires
      + D.box(x, y + 13, z, 1, 1, 26, 'r') + D.box(x + 29, y + 13, z, 1, 1, 26, 'r') + D.face(x, y, z, 1, 14, 'r-t') + D.face(x + 29, y, z, 1, 14, 'r');
  },
  grid(x, y, z) {
    let s = '';
    const col = ['w', 'b', 'p', 'w', 'p', 'b', 'w', 'p', 'b', 'p', 'w', 'b'];
    for (let r = 3; r >= 0; r--) {
      for (let c = 0; c < 3; c++) s += D.roll(x + 1.4 + c * 9.2, y + 1, z + r * 10 + 2, 7, 5.4, col[r * 3 + c]);
      if (r) s += D.box(x, y, z + r * 10 - .4, 28, 4.6, .8, 'r');
    }
    for (const c of [1, 2]) s += poly([at(x + c * 9.33, y + 5, z), at(x + c * 9.33 + .8, y + 5, z), at(x + c * 9.33 + .8, y + 5, z + 40), at(x + c * 9.33, y + 5, z + 40)], 'r-t');
    return D.tray(x, y, z, 28, 6, 40, 'r', s);
  },
  hanging(x, y, z) {
    let s = D.box(x, y, z, 30, 106, 30, 'r') + D.face(x + 5, y + 106, z + 15, 1.6, 4, 'r') + D.face(x + 22, y + 106, z + 15, 1.6, 4, 'r');
    const col = [['b', 'p'], ['w', 'p', 'w'], ['p', 'b'], ['w', 'b', 'p'], ['p']];
    col.forEach((cs, i) => {
      const yy = y + 1.4 + i * 21;
      s += D.cubby(x + 1.4, yy, z, 27.2, 19.6, 30, 'n');
      cs.forEach((c, k) => { s += D.roll(x + 4, yy + .4 + k * 5, z + 2, 21, 5, c); });
    });
    return s;
  },
  crate(x, y, z) {
    return D.box(x, y, z, 30, 22, 35, 'r') + D.box(x - .6, y + 22, z - .6, 31.2, 3, 36, 'r') + D.face(x + 3, y + 3, z, 24, 15.6, 'n', 1.5)
      + D.roll(x + 4, y + 3.4, z, 22, 4.6, 'w') + D.roll(x + 4, y + 8, z, 22, 4.6, 'p') + D.roll(x + 4, y + 12.6, z, 22, 4.6, 'b') + D.face(x + 10, y + 23, z - .6, 10, 1.2, 'r-s', .6);
  },
};

const cm = n => String(r2(n)).replace('.', ',');

// Рисунок товара с размерными линиями.
function productSvg(p) {
  const bw = p.w + p.d * KX, extra = p.draw === 'spin' ? 9 : 0, bh = p.h + p.d * KY + extra;
  const span = Math.max(bw * 1.3, bh * 1.22) * 1.06, f = span * .062, g = span * .035;
  const x0 = (bw - span) / 2 - f * .5, y0 = -(bh + span) / 2 + f * .7;
  const line = (a, b, c, d) => `<path d="M${r2(a)} ${r2(b)}L${r2(c)} ${r2(d)}" stroke="var(--ink)" stroke-width="${r2(span * .004)}" fill="none"/>`;
  const text = (x, y, t, a) => `<text x="${r2(x)}" y="${r2(y)}" style="--f:${r2(f)}px" text-anchor="${a}" fill="var(--ink)">${t}</text>`;
  const [ex, ey] = at(p.w, 0, p.d), bottom = p.draw === 'spin' ? 2 : 0;
  return `<svg viewBox="${[x0, y0, span, span].map(r2).join(' ')}" role="img" aria-label="${p.name}: ${p.w} на ${p.d} на ${p.h} см">`
    + `<ellipse cx="${r2(bw / 2)}" cy="${r2(-p.d * KY * .3)}" rx="${r2(bw * .56)}" ry="${r2(Math.max(p.d * KY * .55, 1.5))}" fill="var(--shade)"/>`
    + ITEM[p.draw](0, 0, 0)
    + line(0, g + bottom, p.w, g + bottom) + text(p.w / 2, g + bottom + f * 1.05, cm(p.w), 'middle')
    + line(-g, 0, -g, -p.h) + text(-g * 1.5, -p.h / 2 + f * .35, cm(p.h), 'end')
    + line(p.w + g, g * .6 + bottom, ex + g, ey + g * .6 + bottom) + text((p.w + ex) / 2 + g * 1.7, ey / 2 + g * 1.4 + bottom + f * .2, cm(p.d), 'start')
    + '</svg>';
}

// Ниша с товаром внутри, в том же масштабе.
function nicheSvg(n, p, fits, count) {
  const m = Math.max(n.w, n.h * .8, 26) * .24, f = Math.max(n.w * .8, n.h) * .075 + .8;
  const vw = n.w + m * 2 + f * 2, vh = n.h + m * 2 + f;
  let s = D.face(-4000, -4000, 0, 8000, 8000, 'p') + D.cubby(0, 0, 0, n.w, n.h, n.d, 'n');
  if (p) {
    const y = p.hang ? Math.max(n.h - p.h, 0) : 0, gap = fits ? (n.w - p.w * count) / (count + 1) : (n.w - p.w) / 2;
    let g = '';
    for (let i = 0; i < count; i++) g += ITEM[p.draw](gap + i * (p.w + gap), y, 0);
    s += fits ? `<svg x="0" y="${-n.h}" width="${n.w + 0}" height="${n.h + 8}" viewBox="0 ${-n.h} ${n.w} ${n.h + 8}" overflow="hidden">${g}</svg>` : `<g opacity=".45">${g}</g>`;
  }
  const st = `stroke="var(--ink)" stroke-width="${r2(f * .07)}"`;
  s += `<path d="M0 ${r2(f * .5)}H${n.w}M${r2(-f * .5)} 0V${-n.h}" ${st}/>`
    + `<text x="${n.w / 2}" y="${r2(f * 1.6)}" text-anchor="middle" font-size="${r2(f)}" fill="var(--ink)">${n.w} см</text>`
    + `<text x="${r2(-f * .8)}" y="${r2(-n.h / 2 + f * .35)}" text-anchor="end" font-size="${r2(f)}" fill="var(--ink)">${n.h}</text>`;
  return `<svg viewBox="${[-m - f * 1.4, -n.h - m, vw, vh].map(r2).join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Ниша ${n.w} на ${n.d} на ${n.h} см${p && fits ? ', внутри ' + p.name : ''}">${s}</svg>`;
}

// Квартира в разрезе.
function flatSvg() {
  const Z = 72, H = 262, tags = [];
  // [левый край, ширина, стена, сдвиг мебели относительно исходных координат]
  const rooms = [[0, 184, 'n1', -9], [192, 184, 'n2', 8], [384, 250, 'n1', 40], [642, 318, 'n2', 66]];
  const by = id => PRODUCTS.find(p => p.id === id);
  const hot = (id, x, y, z, lx, ly) => {
    const p = by(id), [a, b] = at(lx, ly, z), t = `${p.w < p.h && id !== 'podkrovat' ? p.w : p.h} см`, w = t.length * 4.6 + 9;
    const pill = lx == null ? '' : `<rect x="${r2(a - w / 2)}" y="${r2(b - 11)}" width="${w}" height="16" rx="8" fill="var(--ink)"/><text x="${r2(a)}" y="${r2(b + .6)}" text-anchor="middle" font-size="10.5" fill="var(--bg)">${t}</text>`;
    tags.push(pill);
    return `<a href="#${id}" class="hot" aria-label="${p.name}">${ITEM[p.draw](x, y, z)}</a>`;
  };
  const coat = (x, y, z, c) => { const [a, b] = at(x, y, z); return `<path transform="translate(${r2(a)} ${r2(b)})" d="M10 0Q14 -5 18 0L27 7L31 48L24 49L22 24L23 72H5L6 24L4 49L-3 48L1 7Z" fill="var(--${c})"/>`; };
  const G = [
    // прихожая
    () => D.box(12, 0, Z - 4, 82, 206, 4, 'p') + D.face(16, 4, Z - 4, 74, 198, 'p-t') + D.jar(82, 98, Z - 7, 4, 4, 'b')
      + hot('dver', 30, 34, Z - 16, 53, 192)
      + D.box(100, 172, Z - 3, 66, 5, 3, 'b') + coat(104, 172, Z - 6, 'b') + coat(134, 172, Z - 7, 'w')
      + hot('obuvnica', 98, 0, Z - 17, 128, 120) + D.box(106, 105, Z - 14, 20, 9, 10, 'w')
      + D.face(24, 1, 18, 72, 4, 'b', 2),
    // ванная
    () => { let s = ''; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) s += D.face(178 + i * 18, j * 18, Z, 18, 18, 'n1'); 
      s += D.face(282, 112, Z, 42, 62, 'w-s', 21) + D.face(284, 114, Z, 38, 58, 'glass', 19);
      s += D.box(188, 0, Z - 46, 60, 85, 44, 'w');
      const [a, b] = at(218, 40, Z - 46);
      s += `<circle cx="${r2(a)}" cy="${r2(b)}" r="21" fill="var(--w-s)"/><circle cx="${r2(a)}" cy="${r2(b)}" r="16" fill="var(--b)"/><path d="M${r2(a - 15)} ${r2(b + 4)}q8 -7 15 0t15 0a16 16 0 0 1 -30 0z" fill="var(--p)"/>` + D.face(194, 71, Z - 46, 18, 8, 'p-t', 2) + D.face(236, 72, Z - 46, 6, 6, 'p', 3);
      return s + hot('stellazh', 185, 0, Z - 48, 218, 180) + hot('penal', 258, 0, Z - 36, 268, 134)
        + D.box(284, 0, Z - 38, 42, 74, 36, 'p') + D.face(304.5, 6, Z - 38, .8, 62, 'p-s') + D.box(281, 74, Z - 42, 48, 9, 40, 'w') + D.box(303, 83, Z - 12, 3, 14, 3, 'b') + D.box(303, 95, Z - 24, 3, 3, 14, 'b'); },
    // кухня
    () => D.box(346, 0, Z - 62, 60, 186, 60, 'w') + D.face(346, 124, Z - 62, 60, 1.2, 'w-s') + D.face(399, 132, Z - 62, 2, 26, 'p-s', 1) + D.face(399, 86, Z - 62, 2, 30, 'p-s', 1)
      + D.face(354, 150, Z - 62, 12, 15, 'p') + D.face(369, 142, Z - 62, 14, 11, 'b')
      + hot('telezhka', 409, 0, Z - 62, 417, 92)
      + D.box(424, 142, Z - 34, 136, 58, 32, 'p') + [0, 1, 2].map(i => D.face(426 + i * 45, 144, Z - 34, 42.6, 54, 'p-t')).join('')
      + D.box(430, 0, Z - 60, 136, 84, 58, 'p') + D.cubby(434, 7, Z - 60, 56, 72, 40, 'n') + D.box(456, 52, Z - 40, 5, 27, 4, 'w')
      + hot('moyka', 440, 8, Z - 54)
      + D.face(496, 58, Z - 60, 64, 21, 'p-t') + D.face(496, 32, Z - 60, 64, 23, 'p-t') + D.face(496, 7, Z - 60, 64, 22, 'p-t')
      + [72, 48, 22].map(y => D.face(518, y, Z - 60, 20, 2, 'b', 1)).join('')
      + D.box(428, 84, Z - 63, 140, 4, 61, 'b') + D.box(456, 88, Z - 14, 3, 22, 3, 'w') + D.box(456, 107, Z - 32, 3, 3, 20, 'w')
      + hot('korzina', 446, 128, Z - 33) + hot('podnos', 512, 88, Z - 48),
    // комната
    () => D.face(604, 112, Z, 104, 98, 'w') + D.face(609, 117, Z, 45, 88, 'glass') + D.face(658, 117, Z, 45, 88, 'glass')
      + (() => { const [a, b] = at(678, 178, Z); return `<circle cx="${r2(a)}" cy="${r2(b)}" r="9" fill="var(--sun)"/>`; })()
      + D.box(599, 107, Z - 8, 114, 4, 8, 'w') + D.box(588, 212, Z - 4, 136, 2, 2, 'b') + poly([at(590, 212, Z - 4), at(616, 212, Z - 4), at(608, 92, Z - 4), at(590, 92, Z - 4)], 'p')
      + poly([at(722, 212, Z - 4), at(696, 212, Z - 4), at(704, 92, Z - 4), at(722, 92, Z - 4)], 'p')
      + D.box(576, 0, 4, 5, 78, 66, 'b') + hot('podkrovat', 598, 0, 1, 625, 24) + ITEM.underbed(676, 0, 1)
      + D.box(752, 0, 4, 5, 50, 66, 'b') + D.box(581, 18, 4, 171, 8, 66, 'b') + D.box(581, 26, 5, 171, 17, 64, 'w')
      + D.box(640, 40, 3, 112, 6, 67, 'p') + D.face(640, 24, 3, 112, 20, 'p') + D.box(584, 43, 14, 34, 10, 44, 'w')
      + (() => { const [a, b] = at(694, 46, 34); return `<path transform="translate(${r2(a)} ${r2(b)})" d="M-20 0C-24 -14 -8 -20 6 -16C8 -20 9 -25 10 -27L15 -22H20L25 -27C27 -20 27 -12 22 -9C24 -4 22 0 18 0ZM-20 0C-32 0 -34 -10 -28 -13C-28 -8 -26 -5 -19 -5Z" fill="var(--b)"/>`; })()
      + D.box(780, 0, Z - 58, 76, 212, 56, 'w') + D.cubby(784, 5, Z - 58, 68, 202, 50, 'n') + D.box(784, 186, Z - 34, 68, 2.4, 2.4, 'b')
      + hot('podves', 787, 74, Z - 50, 803, 60) + coat(822, 183, Z - 40, 'b') + coat(832, 183, Z - 46, 'p') + D.box(788, 5, Z - 54, 30, 20, 34, 'p')
      + hot('korob', 784, 212, Z - 54) + hot('korob', 818, 212, Z - 54),
  ];
  let s = '', defs = '';
  rooms.forEach(([x, w, c], i) => {
    defs += `<clipPath id="rm${i}"><rect x="${x}" y="${-H}" width="${w}" height="${H}"/></clipPath>`;
    s += `<g clip-path="url(#rm${i})">` + D.face(x, 0, 0, w, H, c) + poly([[x, 0], [x + Z * KX, -Z * KY], [x + Z * KX, -H], [x, -H]], 'wall-s') + poly([[x, 0], [x + Z * KX, -Z * KY], [x + w, -Z * KY], [x + w, 0]], 'floor') + `<g transform="translate(${rooms[i][3]})">` + G[i]() + `<g class="tags">${tags.splice(0).join('')}</g></g></g>`;
  });
  return `<svg viewBox="-8 ${-H - 10} 976 ${H + 22}" role="group" aria-label="Квартира в разрезе: прихожая, ванная, кухня и спальня"><defs>${defs}</defs>`
    + D.face(-8, -12, 0, 976, H + 22, 'cut') + s + '</svg>';
}
