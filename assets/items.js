// Рисунки предметов. Масштаб единый: 10 единиц = 1 см, начало координат в центре предмета.
// kit: true — предмет из комплекта (красится в цвет комплекта), иначе — личная вещь.
{
  const R = (w, h, r, fill, x = 0, y = 0, more = "") =>
    `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const C = (r, fill, x = 0, y = 0, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const L = (d, stroke, w, more = "") =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

  // Металлический лоток: светлый борт сверху-слева, тень борта внутри, дно.
  const tray = (w, h, r) =>
    R(w, h, r, "var(--k1)") +
    L(`M${-w / 2 + 2} ${h / 2 - r}V${-h / 2 + r}Q${-w / 2 + 2} ${-h / 2 + 2} ${-w / 2 + r} ${-h / 2 + 2}H${w / 2 - r}`, "var(--k1l)", 3) +
    R(w - 16, h - 16, r - 4, "var(--k1d)") +
    R(w - 24, h - 24, r - 6, "var(--k1)", 4, 4);

  const keys = () => {
    let s = "";
    [[14, 0], [13, 6], [12, 12], [11, 18]].forEach(([n, off], row) => {
      const kw = (286 - off) / n;
      for (let i = 0; i < n; i++) s += R(kw - 4, 17, 3, "#3a3b40", -143 + off / 2 + kw * (i + .5), -66 + row * 21);
    });
    [-129, -103, -77].forEach(x => s += R(22, 17, 3, "#3a3b40", x, 18));
    s += R(124, 17, 3, "#3a3b40", 0, 18);
    [77, 103, 129].forEach(x => s += R(22, 17, 3, "#3a3b40", x, 18));
    return s;
  };

  const pen = (body, tip, cap) => {
    const sil = `<path d="M-90 -5H72L90 0L72 5H-90Z"/>`;
    return { w: 180, h: 12, z: 4, sil, art:
      `<path d="M-90 -5H72V5H-90Z" fill="${body}"/><path d="M-90 -5H72V-2H-90Z" fill="#fff" opacity=".35"/><path d="M72 -5L90 0L72 5Z" fill="${tip}"/>${R(18, 10, 2, cap, -81)}` };
  };
  const sheet = lines => ({ w: 210, h: 297, z: 3, sil: R(210, 297, 1), art: R(210, 297, 1, "#fff") +
    L("M-80 -118H10", "#8d8f98", 5) + lines.map((l, i) => L(`M-80 ${-86 + i * 20}H${l}`, "#d3d5db", 3)).join("") });
  const sticky = c => ({ w: 56, h: 56, z: 3, sil: R(56, 56, 1), art: R(56, 56, 1, c) + R(56, 13, 1, "rgba(0,0,0,.07)", 0, -21.5) + L("M-18 0H16M-18 11H6", "rgba(0,0,0,.35)", 2.5) });
  const paperclip = { w: 14, h: 38, z: 2, sil: "", art: L("M-5 10V-12a5 5 0 0 1 10 0V13a7 7 0 0 1-7 6 7 7 0 0 1-7-7", "#8b8f99", 2.6) };

  window.ITEMS = {
    /* ---- комплект ---- */
    mat: { kit: 1, w: 700, h: 330, z: 3, sil: R(700, 330, 16), art: R(700, 330, 16, "var(--mat)") + R(684, 314, 10, "none", 0, 0, `stroke="var(--matl)" stroke-width="2" stroke-dasharray="7 6"`) },
    papertray: { kit: 1, w: 250, h: 330, z: 12, sil: R(250, 330, 14), art: tray(250, 330, 14) + `<path d="M-36 165a36 30 0 0 1 72 0Z" fill="var(--k1d)"/>` },
    cablebox: { kit: 1, w: 320, h: 120, z: 18, sil: R(320, 120, 16), art: R(320, 120, 16, "var(--k1)") + L("M-157 40V-44Q-157 -57 -144 -57H144", "var(--k1l)", 3) + R(300, 100, 10, "none", 0, 0, `stroke="var(--k1d)" stroke-width="2.5"`) + R(70, 14, 7, "var(--k1d)") + R(66, 8, 4, "#17171a", 0, 2) },
    pentray: { kit: 1, w: 260, h: 90, z: 9, sil: R(260, 90, 14), art: tray(260, 90, 14) },
    cup: { kit: 1, w: 90, h: 90, z: 26, sil: C(45, ""), art: C(45, "var(--k1)") + L("M-41 14A43 43 0 0 1 14 -41", "var(--k1l)", 3) + C(37, "var(--k1d)") + `<path d="M-37 0A37 37 0 0 1 37 0A46 46 0 0 0 -37 0Z" fill="#000" opacity=".25"/>` +
      C(6, "#f0b43c", -12, -8) + C(2, "#33302c", -12, -8) + C(6, "#fff", 10, -14) + C(5, "#26272b", 14, 8) + C(6, "var(--k2)", -8, 14) + C(2, "#33302c", -8, 14) },
    clipbox: { kit: 1, w: 110, h: 90, z: 9, sil: R(110, 90, 12), art: tray(110, 90, 12) + L("M22 -34V36", "var(--k1d)", 5) },
    planner: { kit: 1, w: 150, h: 210, z: 5, sil: R(150, 210, 4), art: R(150, 210, 4, "var(--k2)") + R(150, 20, 4, "var(--k2d)", 0, -95) +
      [0, 1, 2, 3, 4, 5].map(i => L(`M-60 ${-50 + i * 26}H60`, "var(--k2i)", 1.6, `opacity=".45"`)).join("") +
      `<g fill="var(--k2i)" font-size="13" font-weight="600">${["пн", "вт", "ср", "чт", "пт", "сб"].map((d, i) => `<text x="-60" y="${-56 + i * 26}">${d}</text>`).join("")}</g>` + L("M-32 -60H24M-32 -8H44M-32 18H6", "var(--k2i)", 2.6) },
    coaster: { kit: 1, w: 104, h: 104, z: 3, sil: C(52, ""), art: C(52, "var(--k2)") + C(45, "none", 0, 0, `stroke="var(--k2d)" stroke-width="2.5"`) },
    catchall: { kit: 1, w: 140, h: 140, z: 9, sil: C(70, ""), art: C(70, "var(--k1)") + L("M-64 22A67.500 67.500 0 0 1 22 -64", "var(--k1l)", 3) + C(60, "var(--k1d)") + C(56, "var(--k1)", 3, 3) },
    stand: { kit: 1, w: 90, h: 110, z: 9, sil: R(90, 110, 12), art: R(90, 110, 12, "var(--k1)") + L("M-43 40V-42Q-43 -53 -32 -53H32", "var(--k1l)", 3) + R(70, 12, 6, "var(--k1d)", 0, 38) + C(17, "none", 0, -8, `stroke="var(--k1d)" stroke-width="5"`) },
    clip: { kit: 1, w: 130, h: 30, z: 7, sil: R(130, 30, 10), art: R(130, 30, 10, "var(--k1)") + L("M-54 -13H54", "var(--k1l)", 3) + [-46, -23, 0, 23, 46].map(x => R(8, 30, 3, "var(--k1d)", x)).join("") },

    /* ---- личные вещи ---- */
    laptop: { w: 330, h: 250, z: 9, sil: R(330, 250, 12), art: R(330, 26, 8, "#1d1e22", 0, -112) + L("M-150 -120H60", "#4a4c55", 3) + R(290, 8, 3, "#9a9ca4", 0, -98) + R(330, 222, 12, "#dfe0e4", 0, 14) + L("M-163 110V-82Q-163 -95 -150 -95H150", "#fff", 3) + R(294, 92, 6, "#c3c5cb", 0, -33) + keys() + R(120, 72, 7, "#d0d2d8", 0, 78) + R(116, 68, 6, "#e6e7ea", 1, 79) },
    mouse: { w: 62, h: 106, z: 11, sil: R(62, 106, 31), art: R(62, 106, 31, "#fff") + `<path d="M31 22V-22a31 31 0 0 0-14-26C24-20 22 20 0 53A31 31 0 0 0 31 22Z" fill="#dfe0e5"/>` + L("M0 -38V-20", "#a7a9b2", 5) },
    mug: { w: 110, h: 84, z: 20, sil: C(41, "") + R(34, 20, 8, "", 48), art: R(34, 20, 8, "#e4e5e9", 48) + C(41, "#fff") + C(34, "#d9dade") + C(33, "#4b2a1c", 1, 1) + `<path d="M-28 8A30 30 0 0 1 4 -29A38 38 0 0 0 -28 8Z" fill="#8a5a3f"/>` },
    phone: { w: 74, h: 150, z: 6, sil: R(74, 150, 13), art: R(74, 150, 13, "#c9cbd1") + R(69, 145, 11, "#1a1b1f") + `<path d="M-34 -62Q-34 -72 -24 -72H24L-34 30Z" fill="#2e3037"/>` + R(18, 5, 2.500, "#000", 0, -64) + `<text y="-22" text-anchor="middle" font-size="19" font-weight="500" fill="#fff">9:41</text>` },
    paper1: sheet([78, 70, 80, 30, 76, 62, 80, 74, 20]),
    paper2: sheet([80, 60, 74, 80, 12]),
    pen1: pen("#f0b43c", "#e9cfa3", "#d9727a"),
    pen2: pen("#26272b", "#b9bcc4", "#26272b"),
    pen3: pen("#ffffff", "#8d8f98", "#c9cbd1"),
    glasses: { w: 136, h: 60, z: 5, sil: "", art: `<g fill="#fff" fill-opacity=".35" stroke="#26272b" stroke-width="5"><rect x="-64" y="-24" width="56" height="44" rx="19"/><rect x="8" y="-24" width="56" height="44" rx="19"/></g>` + L("M-8 -8Q0 -15 8 -8M-64 -12L-58 30H40M64 -12L58 24H-40", "#26272b", 4.500) },
    keyring: { w: 60, h: 60, z: 3, sil: "", art: C(13, "none", -12, -12, `stroke="#8d8f98" stroke-width="3.500"`) + `<g transform="rotate(38 -12 -12)">` + C(9, "#d8b04a", 10, -12) + R(34, 6, 1, "#d8b04a", 32, -12) + R(5, 8, 0, "#d8b04a", 40, -7) + `</g><g transform="rotate(82 -12 -12)">` + C(9, "#b9bcc4", 10, -12) + R(28, 6, 1, "#b9bcc4", 29, -12) + R(5, 8, 0, "#b9bcc4", 36, -7) + `</g>` },
    buds: { w: 58, h: 46, z: 8, sil: R(58, 46, 19), art: R(58, 46, 19, "#fff") + L("M-28 -4H28", "#cfd1d7", 2) + C(2.500, "#7dbb83", 0, 7) },
    note1: sticky("#ffe27a"), note2: sticky("#ffb8a8"), note3: sticky("#bcd9ff"),
    pc1: paperclip, pc2: paperclip, pc3: paperclip,
    tangle: { w: 300, h: 200, z: 5, sil: "", art: L("M-150 -160C-120 -40 60 -70 40 10S-110 60 -90 -20 90 -80 110 20 -40 110 -10 40 130 -10 150 90", "#fff", 7) + L("M-60 -170C-60 -60 110 -40 60 40S-70 90 -60 10 40 -60 90 -30", "#33343a", 6) + R(22, 34, 5, "#fff", 152, 104) + R(20, 32, 5, "#33343a", 100, -22, `transform="rotate(70 100 -22)"`) },
    lines: { w: 1, h: 1, z: 4, sil: "", art: L("M-46 14V-28Q-46 -58 -16 -58H1200", "#fff", 7) + L("M-23 14V-20Q-23 -42 -1 -42H1200", "#33343a", 6) + L("M0 14V-10Q0 -26 16 -26H1200", "#fff", 7) + [["#fff", -46], ["#33343a", -23], ["#fff", 0]].map(([c, x]) => R(14, 24, 4, c, x, 30)).join("") }
  };

  // Раскладки комплектов: [x, y] центра предмета внутри габарита комплекта.
  window.LAYOUT = {
    s: { pentray: [135, 50], stand: [215, 170], catchall: [75, 185], clip: [190, 265] },
    m: { mat: [520, 305], pentray: [300, 60], stand: [815, 62], clip: [530, 60], planner: [775, 305], coaster: [82, 200], catchall: [82, 370] },
    l: { mat: [640, 375], papertray: [135, 180], cablebox: [450, 75], pentray: [760, 75], cup: [945, 75], clipbox: [1070, 75], planner: [895, 375], coaster: [205, 420], catchall: [90, 500], stand: [1110, 265], clip: [1110, 440] }
  };

  // Личные вещи на главном экране: [x, y, поворот] до и после.
  window.MINE = {
    lines: [[1110, 440, 0], [1110, 440, 0]],
    tangle: [[1090, 170, 0], [1090, 170, 0]],
    paper1: [[190, 330, -19], [135, 183, 0]],
    paper2: [[935, 400, 16], [139, 179, 0]],
    laptop: [[545, 385, -8], [490, 375, 0]],
    mouse: [[790, 300, 34], [735, 390, 0]],
    mug: [[300, 130, 40], [205, 420, 0]],
    phone: [[985, 330, -38], [1110, 252, 0]],
    pen1: [[640, 180, 24], [764, 57, 0]],
    pen2: [[215, 455, -52], [758, 77, 0]],
    pen3: [[860, 545, 12], [766, 97, 0]],
    glasses: [[640, 85, -14], [1110, 545, 0]],
    keyring: [[80, 170, 70], [76, 488, 10]],
    buds: [[450, 165, -30], [106, 528, 0]],
    note1: [[1130, 440, 11], [1050, 77, 0]],
    note2: [[1050, 520, -16], [1050, 77, 0]],
    note3: [[60, 430, 22], [1050, 77, 0]],
    pc1: [[420, 70, 50], [1101, 66, 8]],
    pc2: [[880, 130, -70], [1108, 84, -12]],
    pc3: [[330, 545, 110], [1103, 92, 30]]
  };

  const shape = (id, x, y, r, cls = "", i = 0) => {
    const it = ITEMS[id];
    return `<g class="it ${it.kit ? "kit" : "my"} ${cls}" data-id="${id}" style="--x:${x};--y:${y};--r:${r};--i:${i}">` +
      `<g class="sh" transform="translate(${it.z * .7} ${it.z})"><g class="rt">${it.sil}</g></g><g class="rt">${it.art}</g></g>`;
  };
  window.shape = shape;
}
