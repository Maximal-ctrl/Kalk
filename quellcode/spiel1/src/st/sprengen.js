/* ===================== Figur (klein) ===================== */
function figur(x, y, { helm = '#ffffff', weste = P.orange, hose = '#33475b', haut = '#e9bb98', schritt = 0, arm = 0 } = {}) {
  x = Math.round(x); y = Math.round(y);
  const s = Math.sin(schritt) > 0 ? 1 : 0;
  R(x - 2, y - 5, 2, 5 - s, hose); R(x + 1, y - 5, 2, 4 + s, hose);
  R(x - 3, y - 11, 6, 6, weste); R(x - 3, y - 9, 6, 1, '#e6e6e6');
  R(x - 4 - arm, y - 11, 1, 4, weste); R(x + 3 + arm, y - 11, 1, 4, weste);
  R(x - 2, y - 15, 4, 4, haut); R(x - 3, y - 16, 6, 2, helm); R(x - 2, y - 17, 4, 1, helm);
}

ST_IMPL.sprengen = api => {
  const s = {
    phase: 'plan', t: 0,
    plan: { v: 5.5, a: 6.5, ok: false }, bohr: { tiefe: 0, halt: false, ziel: [14.6, 15.4], bewertet: false },
    loecher: [110, 160, 210, 260].map(x => ({ x, inhalt: [] })), wahl: 0,
    reihenfolge: ['zuender', 'patrone', 'besatz'],
    // Sperrbereich
    mitte: { x: 205, y: 118 }, radius: 78,
    leute: [
      { name: 'Radlader', x: 170, y: 100, art: 'radlader', weg: null },
      { name: 'Kollege', x: 245, y: 140, art: 'mensch', weg: null },
      { name: 'Pick-up', x: 210, y: 80, art: 'auto', weg: null }
    ],
    baken: [{ x: 128, y: 162, da: false }, { x: 268, y: 58, da: false }],
    wanderer: null, sirene: 0, sireneFertig: false,
    schluessel: false, laden: 0, gezuendet: false, boomT: 0, entwarnung: false, protokoll: false, schuetteln: 0
  };
  const ROT = '#d8322a';
  const fehler = (t) => api.fehler(t);
  const zeichneLoch = (l, i, aktiv) => {
    const top = 70, tief = 100;
    R(l.x - 3, top, 6, tief, '#2b2b2b'); R(l.x - 3, top, 1, tief, '#555');
    let y = top + tief;
    for (const it of l.inhalt) {
      const h = it === 'zuender' ? 22 : it === 'patrone' ? 40 : 28;
      y -= h;
      if (it === 'besatz') { R(l.x - 3, y, 6, h, '#9a948a'); dither(l.x - 3, y, 6, h, '#6f6a62', .4); }
      else { R(l.x - 3, y, 6, h, ROT); R(l.x - 3, y, 6, 2, '#a8302a'); if (it === 'zuender') R(l.x - 1, y + 8, 3, 4, P.gelb); }
    }
    // Zünderdraht
    if (l.inhalt.length) { linie(l.x, top + tief - 20, l.x, top - 6, '#ffd21f'); R(l.x - 1, top - 8, 3, 3, '#ffd21f'); }
    if (aktiv && s.phase === 'laden') { rahmen(l.x - 6, top - 3, 12, tief + 6, P.gelb); pfeilRunter(l.x, top - 12, s.t); }
    if (l.inhalt.length === 3) T('OK', l.x, top + tief + 6, P.gruenH, 1, 'c');
  };
  const drawWand = () => {
    himmel(80, s.t);
    for (let x = 0; x < W; x++) R(x, 52 + Math.sin(x * .03) * 6, 1, 30, '#6f9a3c');
    R(300, 78, 100, 130, '#c8c2b0'); dither(300, 78, 100, 130, '#b9b2a0', .4); for (let i = 0; i < 4; i++) R(300, 100 + i * 26, 100, 2, '#a39d8b');
    // Fels
    poly([[0, 70], [312, 70], [338, 200], [400, 200], [400, 240], [0, 240]], '#e6e1d3');
    dither(0, 74, 330, 166, '#d9d4c4', .3);
    R(0, 70, 312, 3, '#f4f2ec');
    for (let i = 0; i < 6; i++) linie(312 + i * 4, 70 + i * 22, 318 + i * 4, 92 + i * 22, '#c8c2b0', 2);
    R(338, 200, 62, 40, '#b9b2a0'); dither(338, 200, 62, 40, '#a39d8b', .4);
    if (s.gezuendet) { poly([[300, 200], [400, 140], [400, 200]], '#c8c2b0'); for (let i = 0; i < 30; i++) R(310 + (i * 37) % 90, 160 + (i * 23) % 40, 5, 4, i % 2 ? '#d9d4c4' : '#a39d8b'); }
    s.loecher.forEach((l, i) => { if (!s.gezuendet) zeichneLoch(l, i, i === s.wahl); });
    // Bohrgerät links
    R(18, 52, 40, 12, P.orange); R(22, 64, 32, 6, '#3a3d42'); R(48, 20, 4, 40, '#4f5a62'); R(30, 44, 14, 8, P.glas);
    figur(76, 70, { helm: '#ffffff', weste: P.orange, arm: 1 });
    figur(90, 70, { helm: '#ffd21f', schritt: s.t * 2 });
  };
  const drawSperr = () => {
    R(0, 0, W, H, '#cfc9b7'); dither(0, 0, W, H, '#bdb6a2', .25);
    for (let i = 0; i < 5; i++) { R(0, 20 + i * 48, W, 2, '#a39d8b'); }
    // Straßen
    R(0, 156, 210, 12, '#8a8579'); R(200, 0, 12, 160, '#8a8579'); linie(206, 40, 330, 0, '#8a8579', 12);
    // Sprengstelle
    R(180, 108, 50, 18, '#e6e1d3'); T('SPRENGSTELLE', 205, 128, P.nacht, 1, 'c');
    for (const l of [190, 200, 210, 220]) R(l, 114, 3, 3, '#2b2b2b');
    // Kreis
    const m = s.mitte;
    for (let a = 0; a < 64; a++) { if (a % 2) continue; const w = a / 64 * Math.PI * 2, w2 = (a + 1) / 64 * Math.PI * 2; linie(m.x + Math.cos(w) * s.radius, m.y + Math.sin(w) * s.radius * .8, m.x + Math.cos(w2) * s.radius, m.y + Math.sin(w2) * s.radius * .8, ROT, 2); }
    T('SPERRBEREICH', m.x, m.y - s.radius * .8 - 9, ROT, 1, 'c');
    // Baken
    for (const b of s.baken) {
      if (b.da) { R(b.x - 2, b.y - 10, 5, 12, '#fff'); R(b.x - 2, b.y - 8, 5, 2, ROT); R(b.x - 2, b.y - 4, 5, 2, ROT); if (Math.floor(s.t * 3) % 2) R(b.x - 1, b.y - 13, 3, 2, P.gelb); }
      else { rahmen(b.x - 6, b.y - 12, 13, 15, P.gelb); if (Math.floor(s.t * 2) % 2) T('?', b.x + 1, b.y - 8, P.gelb, 1, 'c'); }
    }
    for (const p of [...s.leute, ...(s.wanderer ? [s.wanderer] : [])]) {
      if (p.art === 'radlader') { R(p.x - 9, p.y - 6, 18, 8, P.kat); R(p.x - 13, p.y - 4, 4, 6, '#4f5a62'); R(p.x + 1, p.y - 10, 6, 5, P.glas); kreis(p.x - 5, p.y + 3, 3, P.reifen); kreis(p.x + 6, p.y + 3, 3, P.reifen); }
      else if (p.art === 'auto') { R(p.x - 8, p.y - 5, 16, 7, '#fff'); R(p.x - 2, p.y - 9, 7, 4, P.glas); R(p.x - 8, p.y - 2, 16, 1, P.orange); kreis(p.x - 5, p.y + 2, 2, P.reifen); kreis(p.x + 5, p.y + 2, 2, P.reifen); }
      else figur(p.x, p.y + 4, { helm: p.art === 'wanderer' ? '#3c7a3c' : '#ffd21f', weste: p.art === 'wanderer' ? '#3c7a3c' : P.orange, schritt: p.weg || p.art === 'wanderer' ? s.t * 8 : 0 });
      const drin = Math.hypot((p.x - m.x), (p.y - m.y) / .8) < s.radius;
      if (drin && !p.weg) { rahmen(p.x - 12, p.y - 16, 24, 22, Math.floor(s.t * 3) % 2 ? P.gelb : '#000'); }
    }
  };
  const drawZuend = () => { drawWand(); zuendUI(); };
  const zuendUI = () => {
    if (!s.gezuendet) {
      // Zündmaschine groß rechts unten
      const x = 250, y = 130;
      R(x - 2, y - 2, 124, 84, '#000'); R(x, y, 120, 80, P.orange); R(x, y, 120, 4, '#ffb04a'); R(x + 4, y + 8, 112, 68, '#3a3d42');
      T('ZÜNDMASCHINE', x + 60, y + 12, P.kalk, 1, 'c');
      // Schlüssel
      kreis(x + 26, y + 42, 10, '#20242a'); kreis(x + 26, y + 42, 8, '#5a6168');
      g.save(); g.translate(x + 26, y + 42); g.rotate(s.schluessel ? Math.PI / 2 : 0); R(-1, -8, 3, 16, P.gelb); R(-3, -10, 7, 4, P.gelb); g.restore();
      T(s.schluessel ? 'AN' : 'AUS', x + 26, y + 56, s.schluessel ? P.gruenH : P.grau, 1, 'c');
      // Ladeanzeige
      balken(x + 50, y + 30, 58, 8, s.laden, s.laden >= 1 ? '#5fd35a' : P.gelb);
      T('LADEN', x + 79, y + 42, P.kalk, 1, 'c');
      // Zündknopf
      kreis(x + 79, y + 60, 7, s.laden >= 1 ? (Math.floor(s.t * 4) % 2 ? '#ff5a4a' : ROT) : '#6b2420'); T('ZÜNDEN', x + 79, y + 70, P.kalk, 1, 'c');
      // Sirene
      R(20, 120, 50, 40, '#000'); R(22, 122, 46, 36, '#2a3440'); T('SIGNAL', 45, 126, P.kalk, 1, 'c');
      balken(28, 136, 34, 6, s.sirene / 3, s.sireneFertig ? '#5fd35a' : P.gelb);
      if (s.sirene > 0 && !s.sireneFertig && Math.floor(s.t * 6) % 2) kreis(45, 150, 4, P.gelb);
    }
  };
  const boom = () => {
    s.gezuendet = true; s.boomT = s.t; s.schuetteln = 1.2; Snd.boom();
    for (const l of s.loecher) {
      for (let i = 0; i < 30; i++) Teilchen.neu(l.x + rnd(-4, 4), rnd(70, 160), rnd(20, 140), rnd(-140, -20), ['#e6e1d3', '#c8c2b0', '#a39d8b', '#8a8579'][ri(0, 3)], rnd(1.5, 3), { gr: ri(2, 5), schwer: 240, boden: rnd(195, 225) });
      for (let i = 0; i < 18; i++) Teilchen.neu(l.x + rnd(-10, 10), rnd(60, 90), rnd(-20, 40), rnd(-50, -10), '#efeae0', rnd(2, 4), { gr: ri(4, 8), schwer: -4, wachs: 7 });
      for (let i = 0; i < 6; i++) Teilchen.neu(l.x, 70, rnd(-30, 30), rnd(-90, -40), '#ffb04a', .3, { gr: 4, schwer: 0 });
    }
  };
  /* ---------- 3D ---------- */
  let S3 = null;
  function bau3d() {
    const w = new D3.Knoten(), b = new D3.Bau('seite');
    b.prisma([[-60, 70], [60, 48], [180, 56], [300, 44], [460, 52], [460, 120], [-60, 120]], 160, 200, '#6f9a3c');
    b.quader(250, 150, 150, 470, 260, 210, '#c8c2b0', { oben: '#d9d4c4' });
    b.prisma([[-60, 70], [312, 70], [338, 200], [470, 200], [470, 260], [-60, 260]], 0, 150, '#e6e1d3', 'xy', { vorne: '#ece7da', mantel: '#d9d4c4' });
    for (let i = 0; i < 26; i++) { const x = (i * 53) % 300, y = 80 + (i * 37) % 150; b.quader(x, y, -.4, x + 3, y + 2, 0, '#d2ccbc'); }
    for (let i = 0; i < 18; i++) { const x = (i * 41) % 300, z = 10 + (i * 29) % 130; b.quader(x, 69.5, z, x + 3, 70, z + 2, '#c8c2b0'); }
    // Bohrgerät
    b.quader(20, 64, 22, 56, 70, 52, '#3a3d42').quader(18, 50, 24, 58, 64, 50, P.orange, { oben: '#ffb04a' }).quader(28, 40, 26, 42, 52, 42, P.orange).quader(29, 42, 25.6, 41, 49, 42.4, P.glas);
    b.quader(48, 6, 34, 52, 52, 38, '#4f5a62').quader(46, 20, 32, 54, 24, 40, '#7d8a93');
    Bauteile.figurSeite(b, 76, 70, 20, { helm: '#ffffff' }); Bauteile.figurSeite(b, 92, 70, 34, { helm: '#ffd21f' });
    // Bohrlöcher oben als dunkle Öffnungen
    for (const l of s.loecher) b.quader(l.x - 3, 69.6, 0, l.x + 3, 70, 6, '#2b2b2b');
    w.dazu(D3.knoten(b));
    const haufen = D3.knoten(new D3.Bau('seite').prisma([[290, 200], [330, 160], [372, 150], [420, 170], [470, 168], [470, 202], [290, 202]], -20, 120, '#c8c2b0', 'xy', { mantel: '#d9d4c4' }));
    haufen.sichtbar = false; w.dazu(haufen);
    // Draufsicht Sperrbereich
    const o = new D3.Knoten(), ob = new D3.Bau('oben');
    ob.quader(-20, -20, -20, 420, 0, 260, '#bdb6a2', { oben: '#cfc9b7' });
    for (let i = 0; i < 5; i++) ob.quader(-20, 0, 20 + i * 48, 420, 1.2, 22 + i * 48, '#a39d8b');
    for (const [x0, z0, x1, z1] of [[-20, 156, 210, 168], [200, -20, 212, 160]]) ob.quader(x0, 0, z0, x1, .5, z1, '#8a8579');
    Modelle.streifenOben(ob, 206, 40, .5, 340, -20, .5, 12, .5, '#8a8579');
    ob.quader(180, 0, 108, 230, 4, 126, '#e6e1d3'); for (const l of [190, 200, 210, 220]) ob.quader(l, 4, 114, l + 3, 4.3, 117, '#2b2b2b');
    for (let i = 0; i < 30; i++) { const x = (i * 67) % 400, z = (i * 43) % 240; ob.quader(x, 0, z, x + 3, 1, z + 2, '#a39d8b'); }
    o.dazu(D3.knoten(ob));
    const modelle = {
      radlader: () => D3.knoten(new D3.Bau('oben').quader(-9, 2, -4, 9, 9, 4, P.kat).quader(1, 9, -3, 7, 15, 3, P.kat).quader(1.5, 10, -3.2, 6.5, 14, 3.2, P.glas).quader(-14, 1, -4, -9, 6, 4, '#4f5a62').zylinder(-5, 3, -4.5, 3.4, 9, 'z', P.reifen, 8).zylinder(6, 3, -4.5, 3.4, 9, 'z', P.reifen, 8)),
      auto: () => D3.knoten(new D3.Bau('oben').quader(-8, 2, -4, 8, 6, 4, '#ffffff').quader(-2, 6, -3.5, 6, 10, 3.5, '#ffffff').quader(-1.5, 6.5, -3.7, 5.5, 9.5, 3.7, P.glas).quader(-8, 4, -4.1, 8, 4.8, 4.1, P.orange).zylinder(-5, 2, -4.4, 2.2, 8.8, 'z', P.reifen, 8).zylinder(5, 2, -4.4, 2.2, 8.8, 'z', P.reifen, 8)),
      mensch: () => D3.knoten(Bauteile.figurOben(new D3.Bau('oben'), 0, 0)),
      wanderer: () => D3.knoten(Bauteile.figurOben(new D3.Bau('oben'), 0, 0, { helm: '#3c7a3c', weste: '#3c7a3c' }))
    };
    const einheiten = new Map();
    for (const p of s.leute) { const n = modelle[p.art](); einheiten.set(p, n); o.dazu(n); }
    const baken = s.baken.map(bk => { const n = D3.knoten(new D3.Bau('oben').quader(-2, 0, -1.5, 2, 12, 1.5, '#ffffff').quader(-2.1, 7, -1.6, 2.1, 9, 1.6, ROT).quader(-2.1, 3, -1.6, 2.1, 5, 1.6, ROT).quader(-3, 0, -2.5, 3, 1, 2.5, '#2a2c30')); n.pos = [bk.x, 0, bk.y]; o.dazu(n); return n; });
    S3 = { w, haufen, o, einheiten, baken, modelle, kamS: D3.kamera('seite', { radius: 270, mitte: [200, 140, 60] }), kamO: D3.kamera('oben', { kx: .08, ky: .8, radius: 260 }) };
  }
  /* ---------- Schritt 1: Bohrplan ---------- */
  const DICHTE = 2.65, WANDH = 14;
  const gestein = () => Math.round(s.plan.v * s.plan.a * WANDH * DICHTE);
  const planBewertung = () => {
    const { v, a } = s.plan, t = gestein();
    if (v < 3.5) return 'nah'; if (v > 4.5) return 'weit';
    if (a > v * 1.45) return 'breit'; if (a < v) return 'eng';
    if (t > 720) return 'viel'; if (t < 580) return 'wenig';
    return 'gut';
  };
  const PANEL = { x: 128, y: 128, w: 144, h: 92 };
  const planKnoepfe = [
    { id: 'v-', x: 214, y: 143, w: 12, h: 11 }, { id: 'v+', x: 256, y: 143, w: 12, h: 11 },
    { id: 'a-', x: 214, y: 160, w: 12, h: 11 }, { id: 'a+', x: 256, y: 160, w: 12, h: 11 },
    { id: 'ok', x: 140, y: 203, w: 120, h: 13 }
  ];
  function planAendern(id) {
    if (s.phase !== 'plan') return;
    if (id === 'ok') { s.planFertig = true; return; }
    const k = id[0], d = id[1] === '+' ? .5 : -.5;
    s.plan[k] = clamp(Math.round((s.plan[k] + d) * 2) / 2, 2, 9); Snd.tick();
  }
  function planUI() {
    const { v, a } = s.plan, t = gestein(), gutV = v >= 3.5 && v <= 4.5, gutA = a >= v && a <= v * 1.45, gutT = t >= 580 && t <= 720;
    // Draufsicht-Skizze: Kante, Lochreihe mit Fähnchen
    const kx = 330, sk = 5;
    R(kx, 60, 2, 12, '#fff');
    for (let i = 0; i < 5; i++) { const fx = kx - v * sk, fy = 30 + i * a * 1.6; if (fy > 66) break; linie(fx, fy, fx, fy - 9, '#2a2c30', 1); R(fx + 1, fy - 9, 5, 3, ROT); R(fx - 1, fy, 3, 2, '#1d1d1b'); }
    const P0 = PANEL; R(P0.x - 2, P0.y - 2, P0.w + 4, P0.h + 4, '#000'); R(P0.x, P0.y, P0.w, P0.h, P.nacht); R(P0.x, P0.y, P0.w, 2, P.cyan);
    T('BOHRPLAN', P0.x + P0.w / 2, P0.y + 4, P.cyan, 1, 'c');
    const zeile = (lab, y, wert, gut, einheit) => { T(lab, P0.x + 6, y + 3, P.kalk); T(String(wert).replace('.', ',') + ' ' + einheit, 241, y + 3, gut ? P.gruenH : P.rot, 1, 'c'); };
    zeile('VORGABE', 143, v.toFixed(1), gutV, 'M'); zeile('LOCHABSTAND', 160, a.toFixed(1), gutA, 'M');
    T('GESTEIN JE LOCH', P0.x + 6, 180, P.kalk); T(String(t).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' T', 266, 180, gutT ? P.gruenH : P.rot, 1, 'r');
    T('ZIEL RUND 650 T', P0.x + P0.w / 2, 191, '#b9cde0', 1, 'c');
    for (const b of planKnoepfe) {
      const ok = b.id === 'ok';
      R(b.x - 1, b.y - 1, b.w + 2, b.h + 2, '#000'); R(b.x, b.y, b.w, b.h, ok ? P.gelb : P.blau);
      T(ok ? 'BOHRPLAN FERTIG' + (IST_TOUCH ? '' : ' - E') : b.id[1] === '+' ? '+' : '-', b.x + b.w / 2, b.y + (b.h - 5) / 2, ok ? '#1d1d1b' : '#fff', 1, 'c');
      if (!ok && !IST_TOUCH) T({ 'v-': 'S', 'v+': 'W', 'a-': 'A', 'a+': 'D' }[b.id], b.x + b.w / 2, b.y + b.h + 2, '#5d7a96', 1, 'c');
    }
    pfeilRunter(200, P0.y - 8, s.t);
  }
  /* ---------- Schritt 2: Bohren ---------- */
  function bohrUI() {
    const l = s.loecher[0], top = 70, mpx = 100 / 16;
    // Bohrgerät auf der Wand
    R(l.x - 10, top - 26, 20, 8, P.orange); R(l.x - 12, top - 18, 24, 5, '#3a3d42'); R(l.x - 1, top - 60, 3, 36, '#7d8a93');
    if (s.bohr.halt) for (let k = 0; k < 3; k++) R(l.x + rnd(-6, 6), top - 2 - rnd(4), 1, 1, '#f4f2ec');
    const tiefe = s.bohr.tiefe; R(l.x - 2, top, 4, Math.round(tiefe * mpx), '#2b2b2b');
    R(l.x, top, 1, Math.round(tiefe * mpx), '#9aa0a6');
    // Tiefenanzeige
    const gx = l.x + 26, gy = top, gh = 16 * mpx;
    R(gx - 1, gy - 1, 12, gh + 2, '#000'); R(gx, gy, 10, gh, P.nacht);
    R(gx, gy + s.bohr.ziel[0] * mpx, 10, (s.bohr.ziel[1] - s.bohr.ziel[0]) * mpx, '#2f7a30');
    R(gx, gy + 14 * mpx, 10, 1, P.cyan);
    R(gx - 3, gy + Math.round(tiefe * mpx), 16, 2, P.gelb);
    T(tiefe.toFixed(1).replace('.', ',') + ' M', gx + 14, gy + Math.round(tiefe * mpx) - 2, P.gelb, 1, 'l', '#000');
    T('WAND 14 M', gx + 14, gy + 14 * mpx - 6, P.cyan, 1, 'l', '#000');
  }
  function draw3d() {
    if (!S3) bau3d();
    if (s.phase === 'sperr') {
      if (s.wanderer && !S3.einheiten.has(s.wanderer)) { const n = S3.modelle.wanderer(); S3.einheiten.set(s.wanderer, n); S3.o.dazu(n); }
      for (const [p, n] of S3.einheiten) { n.pos = [p.x, 0, p.y + 3]; n.rot = [0, p.weg ? Math.atan2(-p.weg.y, p.weg.x) : p.laeuft ? Math.PI * .85 : 0, 0]; if (p.art === 'mensch' || p.art === 'wanderer') n.rot = [0, 0, 0]; }
      s.baken.forEach((bk, i) => S3.baken[i].sichtbar = bk.da);
      zeichne3D(S3.o, S3.kamO, null, () => {
        const m = s.mitte;
        T('SPRENGSTELLE', 205, 128, P.nacht, 1, 'c');
        for (let a = 0; a < 64; a += 2) { const w = a / 64 * Math.PI * 2, w2 = (a + 1) / 64 * Math.PI * 2; linie(m.x + Math.cos(w) * s.radius, m.y + Math.sin(w) * s.radius * .8, m.x + Math.cos(w2) * s.radius, m.y + Math.sin(w2) * s.radius * .8, ROT, 2); }
        T('SPERRBEREICH', m.x, m.y - s.radius * .8 - 9, ROT, 1, 'c', '#000');
        for (const b of s.baken) if (!b.da) { rahmen(b.x - 6, b.y - 12, 13, 15, P.gelb); if (Math.floor(s.t * 2) % 2) T('?', b.x + 1, b.y - 8, P.gelb, 1, 'c'); } else if (Math.floor(s.t * 3) % 2) R(b.x - 1, b.y - 16, 3, 2, P.gelb);
        for (const p of [...s.leute, ...(s.wanderer ? [s.wanderer] : [])]) { const drin = Math.hypot(p.x - m.x, (p.y - m.y) / .8) < s.radius; if (drin && !p.weg) rahmen(p.x - 12, p.y - 16, 24, 22, Math.floor(s.t * 3) % 2 ? P.gelb : '#000'); }
      });
      return;
    }
    S3.haufen.sichtbar = s.gezuendet;
    zeichne3D(S3.w, S3.kamS, () => himmel(90, s.t), () => {
      if (s.phase === 'plan') planUI();
      else if (s.phase === 'bohren') bohrUI();
      else if (!s.gezuendet) s.loecher.forEach((l, i) => zeichneLoch(l, i, i === s.wahl));
      if (s.phase === 'zuend') zuendUI();
    });
  }
  return {
    _s: s,
    uebernahmeText: 'Die Zeit ist knapp. Lass mich mal ran, den Rest erledige ich. Schau zu, wie es geht.',
    async uebernahme() { if (!s.gezuendet) { s.phase = 'zuend'; boom(); await new Promise(r => setTimeout(r, 2200)); } },
    async ablauf() {
      api.fortschritt(0);
      await api.sag('Hi, ich bin Anke! Heute sprengen wir diese 14-Meter-Wand.', { mehr: 'Hi, ich bin Anke, die Sprengberechtigte. Heute lösen wir ein Stück aus dieser Wand. Sie ist 14 Meter hoch.' });
      await api.sag('Ich hab den Sprengschein, Du hilfst mir.', { mehr: 'Sprengen darf nur, wer mindestens 21 ist und einen Befähigungsschein hat. Du arbeitest heute unter meiner Aufsicht mit, die Verantwortung trage ich.' });
      // Schritt 1: Bohrplan
      await api.sag('Erst der Bohrplan: Wie weit weg von der Kante bohren wir?', { mehr: 'Erst planen wir die Bohrlöcher. Der Abstand von der Wandkante bis zur Lochreihe heißt Vorgabe. Zu nah an der Kante fliegen Steine weit, zu weit weg bleibt unten ein Fuß stehen.' });
      await api.sag('Ziel: rund 650 Tonnen Stein pro Loch.', { mehr: 'Dazu kommt der Abstand der Löcher untereinander. Beides zusammen bestimmt, wie viel Gestein ein Loch löst. Gut sind rund 650 Tonnen pro Loch.' });
      api.knoepfe(IST_TOUCH ? [{ key: 's', label: 'Vorgabe −' }, { key: 'w', label: 'Vorgabe +' }, { key: 'a', label: 'Abstand −' }, { key: 'd', label: 'Abstand +' }, { key: 'e', label: 'Fertig', cls: 'gelb' }] : []);
      api.aufgabe('Stell Vorgabe (S/W) und Lochabstand (A/D) auf der Tafel ein. Sind alle drei Werte grün, drück E für „Bohrplan fertig“.',
        'Stell Vorgabe und Lochabstand mit Minus und Plus ein. Sind alle drei Werte grün, tippst Du auf „Fertig“.', 'Probier eine Vorgabe um 4 Meter und einen Lochabstand, der etwas größer ist als die Vorgabe.');
      for (;;) {
        s.planFertig = false; await api.bis(() => s.planFertig);
        const b = planBewertung();
        if (b === 'gut') break;
        api.fehler({ nah: 'So nah an der Kante fliegen die Steine viel zu weit. Nimm mehr Vorgabe.', weit: 'Bei so viel Vorgabe bleibt unten ein Fuß stehen. Geh näher an die Kante.', breit: 'Zwischen den Löchern bleibt zu viel Stein stehen, das gibt dicke Brocken. Rück die Löcher zusammen.', eng: 'Die Löcher stehen zu dicht. Der Stein wird zu fein, und das bringt im Ofen nichts.', viel: 'So müsste jedes Loch zu viel Stein lösen. Mach Vorgabe oder Abstand etwas kleiner.', wenig: 'Das ist zu wenig Gestein pro Loch, da bohren wir uns arm. Ein bisschen mehr Abstand.' }[b]);
      }
      api.knoepfe([]); api.aufgabe(null); api.fortschritt(.12); Snd.ok();
      await api.sag('Top, so wird gebohrt!', { mehr: 'Sieht gut aus, so lasse ich bohren.' });
      // Schritt 2: Bohren
      s.phase = 'bohren';
      await api.sag('Bohr 15 Meter tief, etwas tiefer als die Wand.', { mehr: 'Das Bohrgerät steht am ersten Loch. Wir bohren 15 Meter tief, also etwas tiefer, als die Wand hoch ist. So bricht sie unten sauber ab.' });
      api.knoepfe([{ key: 'space', label: 'Bohren', taste: 'Leertaste', cls: 'gelb', halten: true }]);
      api.aufgabe('Halt die Leertaste gedrückt. Kurz vor dem Ziel bohrt das Gerät langsamer. Lass los, sobald die Tiefe im grünen Feld steht.', 'Halt „Bohren“ gedrückt. Lass los, sobald die Tiefe im grünen Feld steht.', 'Die Anzeige rechts neben dem Loch zeigt die Tiefe. Grün ist zwischen 14,6 und 15,4 Metern.');
      for (;;) {
        s.bohr.losgelassen = false; await api.bis(() => s.bohr.losgelassen);
        const t = s.bohr.tiefe;
        if (t < s.bohr.ziel[0]) { api.fehler('Noch zu flach, unten bliebe ein Fuß aus Stein stehen. Bohr weiter bis ins grüne Feld.'); continue; }
        if (t > s.bohr.ziel[1]) { api.fehler('Zu tief, damit zerschießt Du die Sohle darunter. Das kostet uns etwas Güte.'); s.zuTief = true; }
        break;
      }
      api.knoepfe([]); api.aufgabe(null); api.fortschritt(.25); Snd.ok();
      await api.sag(s.zuTief ? 'Passt schon. Die anderen neun Löcher bohrt das Gerät jetzt nach Deinem Plan, genau auf Tiefe.' : 'Genau richtig. Die anderen neun Löcher bohrt das Gerät jetzt nach Deinem Plan.');
      s.phase = 'laden';
      await api.sag('Jetzt laden: Zünder, Patrone, Besatz.', { mehr: 'Jetzt laden wir. Jedes Loch wird von unten nach oben gefüllt: zuerst die Patrone mit dem Zünder, dann die Hauptladung, oben drauf der Besatz.' });
      await api.sag('Der Besatz hält die Kraft im Fels.', { mehr: 'Der Besatz ist Steinsplitt. Er verschließt das Loch, damit die Kraft in den Fels geht und nicht oben raus.' });
      api.knoepfe([{ key: '1', label: 'Zünder', taste: '1', cls: 'rot' }, { key: '2', label: 'Patrone', taste: '2', cls: 'rot' }, { key: '3', label: 'Besatz', taste: '3' }]);
      api.aufgabe('Lade alle vier Löcher. Das gelbe Loch ist dran: 1 für die Patrone mit Zünder, 2 für die Patrone, 3 für den Besatz. Mit A und D wechselst Du das Loch.',
        'Lade alle vier Löcher. Das gelbe Loch ist dran. Tipp unten auf Zünder, Patrone und Besatz, in genau dieser Reihenfolge.', 'Die Reihenfolge ist immer gleich: Zünder, Patrone, Besatz. Du kannst ein Loch auch antippen.');
      await api.bis(() => s.loecher.every(l => l.inhalt.length === 3));
      api.knoepfe([]); api.fortschritt(.35); Snd.ok();
      await api.sag('Geladen! Jetzt den Sperrbereich räumen.', { mehr: 'Alle Löcher geladen, sauber. Jetzt muss der Sperrbereich leer sein. Im roten Kreis darf bei der Sprengung niemand sein.' });
      s.phase = 'sperr';
      await api.sag('Alle raus aus dem roten Kreis, Baken an die Zufahrten.', { mehr: 'Schick alle aus dem Kreis und stell an beiden Zufahrten eine Absperrbake auf. Die gelben Rahmen zeigen Dir, wo noch etwas zu tun ist.' });
      api.aufgabe('Klick auf alles, was im roten Kreis steht, und auf die zwei gelben Plätze für die Baken. Danach meldest Du mit E: Sperrbereich frei.',
        'Tipp auf alles, was im roten Kreis steht, und auf die zwei gelben Plätze für die Baken. Dann tippst Du auf „Frei melden“.', 'Gelb blinkende Rahmen zeigen, was noch im Kreis ist oder wo eine Bake fehlt.');
      api.knoepfe([{ key: 'e', label: 'Frei melden', taste: 'E', cls: 'gelb' }]);
      let wandererKam = false;
      await api.bis(() => {
        if (!wandererKam && s.baken.filter(b => b.da).length + s.leute.filter(p => p.weg).length >= 3) { wandererKam = true; s.wanderer = { name: 'Wanderer', x: 400, y: 70, art: 'wanderer', weg: null, laeuft: true }; api.kurz('Da drüben läuft jemand auf den Kreis zu. Der muss auch raus, bevor wir zünden.'); }
        return false || s.sperrOk;
      });
      api.knoepfe([]); api.fortschritt(.65); Snd.ok();
      await api.sag('Alles frei. Zeit fürs Warnsignal!', { mehr: 'Sperrbereich frei, beide Zufahrten zu. Jetzt geben wir das Warnsignal, damit jeder im Steinbruch weiß, dass es gleich knallt.' });
      s.phase = 'zuend';
      api.knoepfe([{ key: 'space', label: 'Signal', taste: 'Leertaste', cls: 'gelb' }]);
      api.aufgabe('Halt die Leertaste gedrückt, bis das lange Warnsignal einmal ganz durchgelaufen ist.', 'Halt den Knopf „Signal“ gedrückt, bis das lange Warnsignal einmal ganz durchgelaufen ist.');
      await api.bis(() => s.sireneFertig);
      api.knoepfe([{ key: 'e', label: 'Schlüssel', taste: 'E' }]);
      api.aufgabe('Dreh den Schlüssel an der Zündmaschine mit E.', 'Tipp auf „Schlüssel“, dann ist die Zündmaschine scharf.');
      await api.bis(() => s.schluessel);
      api.knoepfe([{ key: 'space', label: 'Laden', taste: 'Leertaste', cls: 'gelb' }]);
      api.aufgabe('Halt die Leertaste, bis die Ladeanzeige grün ist. Loslassen bricht das Laden ab.', 'Halt „Laden“ gedrückt, bis die Ladeanzeige grün ist.');
      await api.bis(() => s.laden >= 1);
      api.knoepfe([{ key: 'e', label: 'Zünden', taste: 'E', cls: 'rot' }]);
      api.aufgabe('Drei, zwei, eins: Zünde mit E.', 'Drei, zwei, eins: Tipp auf „Zünden“.');
      await api.bis(() => s.gezuendet);
      api.knoepfe([]); UI.aufgabe(null); api.fortschritt(.95);
      await api.warte(3.2);
      Snd.hupe(.6); setTimeout(() => Snd.hupe(.6), 800);
      await api.sag('BUMM! Schau, wie schön die Wand gekommen ist.', { mehr: 'Bumm! Und gleich das Entwarnungssignal hinterher. Schau mal, wie schön die Wand gekommen ist. Das Haufwerk holt gleich der Bagger.' });
      s.protokoll = true;
      await api.sag('Die 1 ist Dein Code-Teil!', { mehr: 'Auf dem Sprengprotokoll steht jetzt „Sprengung 1, Wand frei“. Die 1 ist Dein Code-Teil.' });
      api.fertig({ geschafft: true, qualitaet: clamp(1 - api.rt.fehler * .12, .2, 1) });
    },
    taste(k) {
      if (s.phase === 'laden') {
        if (k === 'a') { s.wahl = (s.wahl + 3) % 4; Snd.tick(); }
        if (k === 'd') { s.wahl = (s.wahl + 1) % 4; Snd.tick(); }
      }
      if (s.phase === 'sperr' && k === 'e') this.freiMelden();
    },
    freiMelden() {
      const m = s.mitte, alle = [...s.leute, ...(s.wanderer ? [s.wanderer] : [])];
      const drin = alle.filter(p => !p.weg && Math.hypot(p.x - m.x, (p.y - m.y) / .8) < s.radius + 6);
      const bakeFehlt = s.baken.some(b => !b.da);
      if (drin.length) fehler(`Halt, im Kreis ist noch ${drin[0].name === 'Radlader' ? 'der Radlader' : drin[0].name === 'Pick-up' ? 'der Pick-up' : drin[0].name === 'Wanderer' ? 'ein Wanderer' : 'ein Kollege'}. So wird nicht gezündet.`);
      else if (bakeFehlt) fehler('Eine Zufahrt ist noch offen. Da könnte gleich jemand reinfahren.');
      else if (!s.wanderer) fehler('Warte mal, schau Dich noch mal um. Ist wirklich niemand unterwegs zum Kreis?');
      else s.sperrOk = true;
    },
    lade(it) {
      const l = s.loecher[s.wahl];
      if (l.inhalt.length >= 3) { Snd.tick(); return; }
      const soll = s.reihenfolge[l.inhalt.length];
      if (it !== soll) {
        if (l.inhalt.length === 0) fehler('Zuerst kommt ganz unten die Patrone mit dem Zünder rein. Sonst zündet nachher nichts.');
        else if (soll === 'patrone') fehler('Erst noch eine Patrone drauf. Der Besatz kommt ganz zum Schluss.');
        else fehler('Das Loch ist geladen. Jetzt fehlt nur noch der Besatz oben drauf.');
        return;
      }
      l.inhalt.push(it); Snd.ton(it === 'besatz' ? 300 : 520, .08, 'square', .06); Teilchen.staub(l.x, 70, 4, '#c8c2b0', 10);
      if (l.inhalt.length === 3) { Snd.ok(); const n = s.loecher.findIndex(x => x.inhalt.length < 3); if (n >= 0) s.wahl = n; }
    },
    zeiger(art, x, y) {
      if (art !== 'runter') return;
      if (s.phase === 'plan' && art === 'runter') for (const b of planKnoepfe) if (x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 2) planAendern(b.id);
      if (s.phase === 'laden') s.loecher.forEach((l, i) => { if (Math.abs(x - l.x) < 12 && y > 55 && y < 180) { s.wahl = i; Snd.tick(); } });
      if (s.phase === 'sperr') {
        const m = s.mitte;
        for (const p of [...s.leute, ...(s.wanderer ? [s.wanderer] : [])]) if (!p.weg && Math.abs(x - p.x) < 13 && Math.abs(y - p.y) < 13) {
          const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1; p.weg = { x: dx / d, y: dy / d }; p.laeuft = false; Snd.ok();
          api.kurz(p.art === 'wanderer' ? 'Entschuldigung, hier wird gleich gesprengt. Bitte gehen Sie zurück auf den Weg.' : p.art === 'mensch' ? 'Danke, ich geh schon in Deckung!' : 'Alles klar, ich fahr raus.', p.art === 'wanderer' ? 'anke' : 'bernd');
          return;
        }
        for (const b of s.baken) if (!b.da && Math.abs(x - b.x) < 12 && Math.abs(y - b.y + 4) < 12) { b.da = true; Snd.stempel(); return; }
      }
      if (s.phase === 'zuend' && !s.gezuendet) {
        if (Math.hypot(x - 276, y - 172) < 14) { In.hit.add('e'); }
        if (Math.hypot(x - 329, y - 190) < 10 && s.laden >= 1) { In.hit.add('e'); }
      }
    },
    update(dt, tot) {
      s.t += dt; s.schuetteln = Math.max(0, s.schuetteln - dt);
      if (tot) return;
      if (s.phase === 'plan') { for (const k of ['s', 'w', 'a', 'd']) if (In.press(k)) planAendern({ s: 'v-', w: 'v+', a: 'a-', d: 'a+' }[k]); if (In.press('e')) planAendern('ok'); }
      if (s.phase === 'bohren') { const h = In.down('space'); if (h) { const t = s.bohr.tiefe; s.bohr.tiefe = Math.min(18, t + dt * (t < 12.5 ? 4 : t < 14.4 ? 1.2 : .7)); if (Math.random() < .3) Snd.ton(90 + Math.random() * 30, .05, 'sawtooth', .04); } if (s.bohr.halt && !h && s.bohr.tiefe > .5) s.bohr.losgelassen = true; s.bohr.halt = h; }
      if (s.phase === 'laden') { if (In.press('1')) this.lade('zuender'); if (In.press('2')) this.lade('patrone'); if (In.press('3')) this.lade('besatz'); }
      if (s.phase === 'sperr') {
        for (const p of [...s.leute, ...(s.wanderer ? [s.wanderer] : [])]) {
          if (p.weg) { p.x += p.weg.x * 40 * dt; p.y += p.weg.y * 40 * dt; }
          else if (p.laeuft) { p.x -= 22 * dt; p.y += 9 * dt; if (Math.hypot(p.x - s.mitte.x, (p.y - s.mitte.y) / .8) < 30) { p.laeuft = false; } }
        }
        if (In.press('e') && In.virt.has('e')) this.freiMelden();
      }
      if (s.phase === 'zuend' && !s.gezuendet) {
        if (!s.sireneFertig) {
          if (In.down('space')) { if (s.sirene === 0 || !s.sireneTon || s.t - s.sireneTon > .9) { Snd.hupe(1); s.sireneTon = s.t; } s.sirene += dt; if (s.sirene >= 3) { s.sireneFertig = true; Snd.ok(); } }
          else if (s.sirene > 0 && s.sirene < 3) { s.sirene = 0; api.kurz('Das Signal muss einmal ganz durchlaufen. Halt die Taste länger.'); }
        } else if (!s.schluessel) { if (In.press('e')) { s.schluessel = true; Snd.ton(700, .05); Snd.ton(900, .05, 'square', .05, null, .05); } }
        else if (s.laden < 1) {
          if (In.down('space')) { s.laden = Math.min(1, s.laden + dt / 2.2); if (Math.random() < .3) Snd.ton(400 + s.laden * 900, .04, 'sine', .03); if (s.laden >= 1) Snd.piep(2); }
          else s.laden = Math.max(0, s.laden - dt);
        } else if (In.press('e')) boom();
      }
    },
    draw() {
      g.save();
      if (s.schuetteln > 0) g.translate(Math.round(rnd(-3, 3) * s.schuetteln), Math.round(rnd(-3, 3) * s.schuetteln));
      if (D3.laeuft) draw3d();
      else if (s.phase === 'laden') drawWand();
      else if (s.phase === 'plan' || s.phase === 'bohren') { drawWand(); if (s.phase === 'plan') planUI(); else bohrUI(); }
      else if (s.phase === 'sperr') drawSperr();
      else drawZuend();
      g.restore();
      if (s.phase === 'laden') {
        const l = s.loecher[s.wahl], naechst = s.reihenfolge[l.inhalt.length];
        schild('LOCH ' + (s.wahl + 1) + ': ' + (naechst ? { zuender: 'ZÜNDER', patrone: 'PATRONE', besatz: 'BESATZ' }[naechst] + ' REIN' : 'FERTIG'), 200, 214, P.nacht, P.gelb);
      }
      if (s.gezuendet && s.t - s.boomT < .25) R(0, 0, W, H, '#fffbe8');
      if (s.protokoll) {
        R(118, 40, 164, 110, '#000'); R(120, 42, 160, 106, '#f7f3e6');
        T('SPRENGPROTOKOLL', 200, 50, '#2c3140', 1, 'c');
        T('BOHRLÖCHER: 4', 130, 66, '#2c3140'); T('SPERRBEREICH: FREI', 130, 76, '#2c3140'); T('WARNSIGNAL: JA', 130, 86, '#2c3140');
        T('SPRENGUNG', 130, 104, '#2c3140', 2); T('1', 250, 100, '#c0392b', 4, 'c');
        rahmen(236, 94, 28, 30, '#c0392b');
      }
    }
  };
};
