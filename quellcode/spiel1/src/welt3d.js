/* ===================== 3D-Modelle & Szenen ===================== */
const Modelle = {
  // Band/Balken zwischen zwei Punkten (Draufsicht-Welt: x, h, z)
  streifenOben(b, x0, z0, h0, x1, z1, h1, breit, dick, farbe) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * breit / 2, nz = dx / l * breit / 2;
    const o = [[x0 + nx, h0, z0 + nz], [x1 + nx, h1, z1 + nz], [x1 - nx, h1, z1 - nz], [x0 - nx, h0, z0 - nz]];
    const u = o.map(p => [p[0], p[1] - dick, p[2]]);
    b.flaeche(o[0], o[1], o[2], o[3], farbe, [0, 1, 0]); b.flaeche(u[3], u[2], u[1], u[0], farbe, [0, -1, 0]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.flaeche(o[i], o[j], u[j], u[i], D3.hell2(farbe, .8)); }
    return b;
  },
  // Seitenansicht: Band zwischen zwei Punkten (x,y) mit Tiefe z0..z1
  streifenSeite(b, x0, y0, x1, y1, z0, z1, dick, farbe) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * dick / 2, ny = dx / l * dick / 2;
    return b.prisma([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], z0, z1, farbe);
  },
  /* SKW in Seitenansicht. Rückgabe: {wurzel, mulde, raeder[], ladung}. Ursprung = Heck unten (Boden). */
  skwSeite(voll = true) {
    const K = P.kat, KD = P.katD, w = new D3.Knoten();
    const r = new D3.Bau('seite');
    r.quader(6, -20, 2, 78, -14, 26, '#3a3d42');
    r.quader(62, -32, 4, 80, -16, 24, K, { vorne: K }); r.quader(65, -30, 3.5, 74, -23, 24.5, P.glas);
    r.quader(70, -17, 2, 84, -12, 26, KD);
    w.dazu(D3.knoten(r));
    const mulde = new D3.Knoten(); mulde.pos = [4, -17, 0];
    const m = new D3.Bau('seite');
    m.prisma([[0, 0], [56, 0], [62, -16], [-2, -18]], 1, 27, KD, 'xy', { vorne: K });
    m.quader(54, -22, 1, 66, -18, 27, KD);
    mulde.dazu(D3.knoten(m));
    const ladung = D3.knoten(new D3.Bau('seite').prisma([[0, -16], [59, -15], [50, -22], [26, -25], [8, -21]], 3, 25, '#e6e1d3'));
    ladung.sichtbar = voll; mulde.dazu(ladung);
    w.dazu(mulde);
    const raeder = [];
    for (const [rx, rz] of [[16, 0], [66, 0], [16, 22], [66, 22]]) {
      const rn = new D3.Knoten(D3.knoten(new D3.Bau('seite').zylinder(0, 0, 0, 9, 6, 'z', P.reifen, 10).zylinder(0, 0, -.2, 4, 6.4, 'z', '#6b6f75', 6)).mesh);
      rn.pos = [rx, -9, rz - 1]; raeder.push(rn); w.dazu(rn);
    }
    return { wurzel: w, mulde, raeder, ladung };
  },
  /* Silo-Lkw in Seitenansicht, Ursprung Heck/Boden */
  siloSeite() {
    const w = new D3.Knoten(), b = new D3.Bau('seite');
    b.quader(4, -14, 3, 96, -10, 21, '#3a3d42');
    b.zylinder(6, -27, 12, 11, 82, 'x', '#e6e1d3', 12).quader(30, -41, 10, 36, -37, 14, '#7d8a93').quader(54, -41, 10, 60, -37, 14, '#7d8a93');
    b.quader(96, -12, 3, 122, -8, 21, '#3a3d42');
    b.quader(104, -36, 2, 124, -12, 22, '#f4f2ec', { vorne: '#f4f2ec' }).quader(112, -33, 1.5, 123, -24, 22.5, P.glas).quader(104, -14, 1.5, 124, -11, 22.5, P.blau);
    w.dazu(D3.knoten(b));
    const raeder = [];
    for (const rx of [14, 24, 34, 100, 116]) for (const rz of [2, 18]) { const rn = new D3.Knoten(D3.knoten(new D3.Bau('seite').zylinder(0, 0, 0, 6, 4, 'z', P.reifen, 8)).mesh); rn.pos = [rx, -6, rz]; raeder.push(rn); w.dazu(rn); }
    return { wurzel: w, raeder };
  }
};

/* ---------- Werksplan in 3D (Draufsicht) ---------- */
let PLAN3D = null;
function planSzene() {
  if (PLAN3D) return PLAN3D;
  const w = new D3.Knoten(), b = new D3.Bau('oben');
  const gras = '#7fa24a', erde = '#8a7a5c';
  // Boden um den Steinbruch herum
  const QB = [6, 8, 156, 126];
  for (const [x0, z0, x1, z1] of [[0, 0, 400, QB[1]], [0, QB[1], QB[0], QB[3]], [QB[2], QB[1], 400, QB[3]], [0, QB[3], 400, 240]]) b.quader(x0, -40, z0, x1, 0, z1, erde, { oben: gras });
  // Steinbruch: Terrassen
  const ringe = [[6, 8, 156, 126, -7], [14, 18, 148, 118, -14], [22, 30, 140, 110, -21], [30, 44, 130, 102, -28]];
  const fels = ['#e6e1d3', '#d9d4c4', '#c8c2b0', '#bdb6a2'];
  ringe.forEach(([x0, z0, x1, z1, h], i) => {
    const inn = ringe[i + 1];
    if (!inn) { b.quader(x0, -40, z0, x1, h, z1, fels[i]); return; }
    const [a0, c0, a1, c1] = inn;
    for (const [p0, q0, p1, q1] of [[x0, z0, x1, c0], [x0, c1, x1, z1], [x0, c0, a0, c1], [a1, c0, x1, c1]]) b.quader(p0, -40, q0, p1, h, q1, fels[i], { seite: D3.hell2(fels[i], .85), vorne: D3.hell2(fels[i], .9) });
  });
  b.quader(70, -28, 70, 110, -27.5, 88, '#7fb3d0'); // Tümpel
  // Rampe
  b.prisma([[132, 92], [150, 96], [170, 62], [160, 58]], -16, -.5, '#bdb6a2', 'xz');
  // Straßen
  const str = '#5d5a55';
  for (const [x0, z0, x1, z1] of [[150, 120, 156, 230], [150, 222, 390, 228], [150, 140, 350, 145], [250, 60, 255, 225], [320, 100, 325, 225]]) b.quader(x0, 0, z0, x1, .6, z1, str);
  for (let x = 152; x < 390; x += 10) b.quader(x, .6, 224.5, x + 5, .8, 225.5, '#d8d3c6');
  // Gebäude: (x, z vorne, breite, tiefe, höhe, wand, dach)
  const haus = (x, z, bw, t, h, wand, dach, fenster = true) => {
    b.quader(x, 0, z - t, x + bw, h, z, wand, { oben: dach, seite: D3.hell2(wand, .85) });
    if (fenster) for (let i = x + 4; i < x + bw - 4; i += 7) b.quader(i, h * .45, z + .1, i + 3, h * .45 + 3, z + .4, '#9fd3ea');
  };
  haus(166, 70, 26, 16, 20, '#d8d0b8', '#8a7a5c');           // Brecherhaus
  haus(218, 90, 16, 10, 12, '#c9cdd1', '#4f5a62', false);    // Sieb
  haus(262, 116, 56, 16, 18, '#f4f2ec', '#0460ad');          // Leitstand/Werk
  haus(128, 184, 46, 18, 22, '#d9d4c4', '#33475b');          // Werkstatt
  haus(206, 190, 40, 18, 20, '#f4f2ec', '#0460ad');          // Labor
  haus(326, 158, 44, 12, 12, '#c9cdd1', '#4f5a62');          // Verladung
  haus(354, 214, 12, 8, 10, '#f4f2ec', '#0460ad');           // Waagehaus
  b.quader(352, 0, 216, 382, .8, 224, '#7d8a93');            // Waage
  // Öfen & Silos
  for (let i = 0; i < 3; i++) { b.zylinder(275 + i * 14, 0, 96, 5.5, 58, 'y', '#e6e1d3', 10); b.zylinder(275 + i * 14, 58, 96, 6.5, 3, 'y', '#b9b2a0', 10); }
  for (let i = 0; i < 3; i++) { b.zylinder(335 + i * 12, 0, 140, 5, 38, 'y', '#e6e1d3', 10); b.zylinder(335 + i * 12, 38, 140, 5, 4, 'y', '#c9c4b6', 10, 1); }
  // Bänder
  Modelle.streifenOben(b, 190, 62, 16, 226, 86, 10, 3, 1.5, '#2a2c30');
  Modelle.streifenOben(b, 232, 84, 10, 270, 74, 18, 3, 1.5, '#2a2c30');
  for (const [x, z, h] of [[200, 69, 15], [213, 78, 12], [245, 81, 12], [258, 78, 15]]) b.quader(x - .7, 0, z - .7, x + .7, h, z + .7, '#4f5a62');
  // Schranke
  b.quader(384, 0, 228, 386, 10, 230, '#e2453b');
  // Bäume
  let n = 0;
  for (let i = 0; i < 140; i++) {
    const x = (i * 97) % 410 - 5, z = (i * 53 + (i >> 2) * 17) % 250;
    const inQB = x > QB[0] - 6 && x < QB[2] + 4 && z > QB[1] - 6 && z < QB[3] + 6;
    const frei = (x > 120 && x < 395 && z > 40 && z < 235) || inQB;
    if (!frei && n < 70) { Bauteile.baumOben(b, x, z, .8 + (i % 3) * .15); n++; }
  }
  for (const [x, z] of [[190, 120], [205, 128], [300, 132], [100, 150], [80, 200], [60, 170], [110, 220]]) Bauteile.baumOben(b, x, z, .9);
  w.dazu(D3.knoten(b));
  PLAN3D = { wurzel: w, kam: D3.kamera('oben', { kx: .1, ky: .9, radius: 300, amb: .52 }) };
  return PLAN3D;
}

/* ---------- Titelszene (Seitenansicht) ---------- */
let TITEL3D = null;
function titelSzene() {
  if (TITEL3D) return TITEL3D;
  const w = new D3.Knoten(), b = new D3.Bau('seite');
  // Hügel hinten
  b.prisma([[0, 92], [60, 70], [140, 62], [230, 74], [320, 64], [400, 72], [400, 120], [0, 120]], 140, 160, '#6f9a3c');
  // Steinbruchwand mit Stufen
  for (let i = 0; i < 5; i++) b.quader(0, 96 + i * 22, 60 - i * 16, 236 - i * 10, 240, 120, i % 2 ? '#e6e1d3' : '#d9d4c4', { oben: '#f4f2ec', vorne: i % 2 ? '#d9d4c4' : '#e6e1d3' });
  // Werk rechts
  for (let i = 0; i < 3; i++) { b.zylinder(277 + i * 26, 40, 70, 9, 140, 'y', '#f4f2ec', 10); b.zylinder(277 + i * 26, 34, 70, 11, 6, 'y', '#b9b2a0', 10); }
  b.quader(240, 120, 30, 400, 196, 60, '#d9d4c4', { oben: P.blau });
  for (let x = 246; x < 396; x += 12) b.quader(x, 132, 29.6, x + 6, 138, 30, '#9fd3ea');
  // Boden
  b.quader(-20, 196, -60, 420, 240, 140, '#8a8579', { oben: '#9a948a' });
  for (let i = 0; i < 40; i++) b.quader((i * 53) % 400, 195, -50 + (i * 31) % 100, (i * 53) % 400 + 3, 196, -48 + (i * 31) % 100, '#b9b2a0');
  w.dazu(D3.knoten(b));
  const skw = Modelle.skwSeite(true); skw.wurzel.pos = [0, 196, -20]; w.dazu(skw.wurzel);
  TITEL3D = { wurzel: w, skw, kam: D3.kamera('seite', { radius: 300 }) };
  return TITEL3D;
}

/* Station-Hilfe: Hintergrund (Himmel) + 3D + UI zusammensetzen */
function zeichne3D(szene, kam, vor, nach) {
  g.clearRect(0, 0, W, H);
  if (vor) vor();
  if (D3.render(szene, kam)) g.drawImage(D3.canvas, 0, 0);
  if (nach) nach();
}

/* ---------- 3D-Partikel (Staub, Brocken), werden projiziert und gerastert gezeichnet ---------- */
const Teile3D = {
  l: [],
  neu(x, y, z, vx, vy, vz, farbe, leben = 1.5, o = {}) { if (this.l.length > 700) this.l.shift(); this.l.push({ x, y, z, vx, vy, vz, farbe, leben, max: leben, gr: o.gr ?? 2, wachs: o.wachs ?? 0, schwer: o.schwer ?? 0, boden: o.boden ?? -1e9, zaeh: o.zaeh ?? 0, prallen: o.prallen ?? .3, staub: !!o.staub }); },
  staub(x, y, z, n, farbe = '#d9d0c0', kraft = 4) { for (let i = 0; i < n; i++) this.neu(x + rnd(-2, 2), y + rnd(0, 2), z + rnd(-2, 2), rnd(-kraft, kraft), rnd(1, kraft), rnd(-kraft, kraft), farbe, rnd(1, 2.2), { gr: rnd(2, 4), wachs: 4, zaeh: 1.5, staub: true }); },
  brocken(x, y, z, vx, vy, vz, boden, farbe = '#e6e1d3') { this.neu(x, y, z, vx, vy, vz, farbe, rnd(2.5, 4), { gr: rnd(1.6, 3.2), schwer: 60, boden, prallen: .25, zaeh: .2 }); },
  update(dt) {
    for (const p of this.l) {
      p.leben -= dt; p.vy -= p.schwer * dt; const z = Math.exp(-p.zaeh * dt); p.vx *= z; p.vz *= z; if (p.staub) p.vy *= z;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.gr += p.wachs * dt;
      if (p.y < p.boden) { p.y = p.boden; p.vy = -p.vy * p.prallen; p.vx *= .55; p.vz *= .55; if (Math.abs(p.vy) < 2) p.vy = 0; }
    }
    this.l = this.l.filter(p => p.leben > 0);
  },
  draw(k) {
    for (const p of this.l) {
      const [sx, sy, ok] = D3.projiziere(k, p.x, p.y, p.z); if (!ok) continue;
      const [, sy2] = D3.projiziere(k, p.x, p.y + p.gr, p.z); const gr = Math.max(1, Math.round(Math.abs(sy - sy2)));
      const a = p.leben / p.max;
      if (p.staub && BAYER[(Math.round(sx) & 3) + ((Math.round(sy) & 3) << 2)] > a * .9) continue;
      R(sx - gr / 2, sy - gr / 2, gr, gr, p.farbe);
      if (!p.staub && gr > 2) R(sx - gr / 2, sy - gr / 2, gr, 1, '#f4f2ec');
    }
  },
  leeren() { this.l = []; }
};
