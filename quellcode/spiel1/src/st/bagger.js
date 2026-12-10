ST_IMPL.bagger = api => {
  const BODEN = 190, PIV = { x: 176, y: 150 }, MULDE = { x0: 230, x1: 328, rand: 150 }, KABINE = { x0: 332, x1: 364 };
  const s = {
    t: 0, vx: 0, vy: 0, squat: 0, squatV: 0, bx: 150, by: 120, fuell: 0, graebt: false, knaepper: false, kippT: -1, menge: 1,
    felder: [0, 0, 0, 0, 0], loeffel: 0, tonnen: 0, ueberKabine: false, zuVollGesagt: false, gruben: 0, knaepperGelegt: [],
    fahrtX: 0, faehrt: false, anzeige: false, einmalHoch: false, letzteY: 120, stoss: 0, knaepperInMulde: false
  };
  const halde = x => x > 135 ? BODEN : BODEN - 66 * s.menge * Math.max(0, 1 - ((x - 58) / 78) ** 2);
  const motor = Snd.motor();
  const fehler = t => api.fehler(t);
  const ueberMulde = () => s.bx > MULDE.x0 + 2 && s.bx < MULDE.x1 - 2;
  const feld = () => clamp(Math.floor((s.bx - MULDE.x0) / ((MULDE.x1 - MULDE.x0) / 5)), 0, 4);
  function arm() {
    // Zwei-Segment-IK von PIV zum Löffel
    const l1 = 78, l2 = 74, dx = s.bx - PIV.x, dy = s.by - PIV.y, d = clamp(Math.hypot(dx, dy), 8, l1 + l2 - 1);
    const a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const w = a - b * (dx < 0 ? -1 : 1);
    return { ex: PIV.x + Math.cos(w) * l1, ey: PIV.y + Math.sin(w) * l1 };
  }
  function kippen() {
    if (s.fuell < .15 && !s.knaepper) { api.kurz('Der Löffel ist ja noch leer. Erst graben, dann kippen.'); return; }
    if (!ueberMulde()) {
      if (s.knaepper) {
        if (s.bx > KABINE.x0 - 4) { api.kurz('Nicht hier. Leg ihn links neben dem Bagger oder zwischen Bagger und Mulde ab.'); return; }
        s.knaepperGelegt.push({ x: s.bx, y: Math.min(BODEN, halde(s.bx)) - 5 }); if (D3.laeuft) { const w0 = winkel(s.bx); Teile3D.staub(Math.cos(w0) * 66, 4, -Math.sin(w0) * 66, 10, '#d9d0c0', 5); } s.knaepper = false; s.fuell = 0; s.kippT = s.t; Snd.rumpeln(.4); Teilchen.staub(s.bx, BODEN - 4, 10);
        api.kurz('Genau so. Der bleibt hier liegen, später zerkleinern wir ihn.');
        return;
      }
      fehler('Auskippen geht nur, solange der Löffel über der Mulde steht.'); return;
    }
    if (s.knaepper) { s.knaepperInMulde = true; fehler('Jetzt liegt ein Knäpper in der Mulde. Den muss nachher jemand am Brecher wieder rausholen.'); }
    if (s.by < MULDE.rand - 30) { s.stoss = .6; fehler('Der Stoß geht durch die ganze Mulde und durch den Fahrer gleich mit. Halt den Löffel tief, bevor Du ihn aufmachst.'); }
    const f = feld(), last = Math.min(1.1, s.fuell);
    if (s.felder[f] >= 1.1 && s.loeffel > 0) api.kurz('Da liegt schon genug. Kipp den nächsten Löffel dorthin, wo die Ladeanzeige noch ein leeres Feld zeigt.');
    s.felder[f] += last * (s.knaepper ? 1.2 : 1); s.tonnen += last * 13 + (s.knaepper ? 4 : 0);
    s.loeffel++; s.kippT = s.t; s.knaepper = false; s.squatV -= 7 + last * 4;
    if (D3.laeuft) { const w0 = winkel(s.bx); for (let i = 0; i < 26; i++) Teile3D.brocken(Math.cos(w0) * 64 + rnd(-6, 6), hoehe(s.by) + rnd(0, 6), -Math.sin(w0) * 64 + rnd(-6, 6), rnd(-6, 6), rnd(-4, 2), rnd(-6, 6), 22 + rnd(0, 6), ['#e6e1d3', '#d2ccbc', '#c8c2b0'][i % 3]); Teile3D.staub(Math.cos(w0) * 64, 26, -Math.sin(w0) * 64, 8, '#e8e2d6', 6); }
    s.fuell = 0; s.zuVollGesagt = false;
    Snd.rumpeln(.7); Snd.krach(.5, .25, 600, .1);
    for (let i = 0; i < 24; i++) Teilchen.neu(s.bx + rnd(-6, 6), s.by + 6, rnd(-15, 15), rnd(0, 30), i % 3 ? '#e6e1d3' : '#b9b2a0', 1.2, { gr: ri(2, 3), schwer: 260, boden: MULDE.rand - 4 });
    api.fortschritt(.15 + s.loeffel * .15);
  }
  function zeichneBagger() {
    // Ketten
    R(120, BODEN - 12, 80, 12, '#2a2c30'); for (let x = 122; x < 198; x += 6) R(x + (s.t * 0 | 0), BODEN - 11, 3, 2, '#55595e');
    kreis(126, BODEN - 6, 5, '#3a3d42'); kreis(194, BODEN - 6, 5, '#3a3d42');
    // Oberwagen
    R(118, BODEN - 40, 66, 26, P.kat); R(118, BODEN - 40, 66, 3, '#ffd77a'); R(108, BODEN - 36, 14, 22, P.katD);
    R(150, BODEN - 64, 26, 26, P.kat); R(154, BODEN - 60, 18, 14, P.glas); R(150, BODEN - 64, 26, 3, '#ffd77a');
    figur(164, BODEN - 44, { helm: '#ffffff' });
    T('SK', 132, BODEN - 32, P.schwarz, 1);
    // Arm
    const e = arm();
    linie(PIV.x, PIV.y, e.ex, e.ey, P.katD, 9); linie(PIV.x, PIV.y, e.ex, e.ey, P.kat, 6);
    linie(e.ex, e.ey, s.bx, s.by - 6, P.katD, 6); linie(e.ex, e.ey, s.bx, s.by - 6, P.kat, 4);
    linie(PIV.x - 4, PIV.y + 8, (PIV.x + e.ex) / 2, (PIV.y + e.ey) / 2 + 4, P.stahlH, 2);
    kreis(PIV.x, PIV.y, 4, '#3a3d42'); kreis(e.ex, e.ey, 3, '#3a3d42');
    // Löffel
    const offen = s.kippT >= 0 && s.t - s.kippT < .6;
    g.save(); g.translate(s.bx, s.by); g.rotate(offen ? 1.9 : 0);
    poly([[-10, -8], [10, -8], [10, 6], [-6, 8], [-12, 2]], '#3a3d42'); poly([[-9, -7], [9, -7], [9, 5], [-6, 7], [-11, 2]], '#55595e');
    for (let i = -8; i <= 6; i += 4) R(i, 7, 2, 3, '#c9cdd1');
    if (s.fuell > 0 && !offen) { const h = Math.min(14, s.fuell * 10); poly([[-9, -7], [9, -7], [7, -7 - h * .5], [0, -7 - h], [-7, -7 - h * .6]], '#e6e1d3'); dither(-8, -7 - h, 16, h, '#c8c2b0', .3); }
    if (s.knaepper && !offen) { R(-8, -20, 16, 13, '#a39d8b'); R(-6, -18, 10, 4, '#c8c2b0'); }
    g.restore();
  }
  function zeichneSkw() {
    const x = 226 + s.fahrtX;
    R(x, BODEN - 20, 140, 6, '#3a3d42');
    // Mulde
    R(x + 2, MULDE.rand, 102, BODEN - 22 - MULDE.rand, P.katD); R(x + 4, MULDE.rand, 98, 2, '#ffd77a');
    R(x + 2, MULDE.rand - 16, 4, 16, P.katD); // Rückwand-Kante
    // Ladung pro Feld
    const fb = (MULDE.x1 - MULDE.x0) / 5;
    s.felder.forEach((m, i) => { const h = clamp(m * 10, 0, 22); if (h > 0) { R(x + 4 + i * fb, MULDE.rand - h + 2, fb, h, '#e6e1d3'); dither(x + 4 + i * fb, MULDE.rand - h + 2, fb, h, '#c8c2b0', .25); } });
    if (s.knaepperInMulde) R(x + 40, MULDE.rand - 14, 14, 12, '#a39d8b');
    R(x + 2, MULDE.rand - 2, 4, 30, P.kat);
    // Schutzdach + Kabine
    R(x + 100, MULDE.rand - 20, 40, 5, P.katD);
    R(x + 106, MULDE.rand - 14, 30, 28, P.kat); R(x + 112, MULDE.rand - 10, 20, 12, P.glas);
    figur(x + 122, MULDE.rand + 2, { helm: '#ffffff' });
    for (const rx of [x + 24, x + 118]) { kreis(rx, BODEN - 10, 10, P.reifen); kreis(rx, BODEN - 10, 4, '#6b6f75'); }
  }
  function uiBagger() {
    // Füllanzeige am Löffel
    if (s.graebt || (s.fuell > 0 && s.fuell < 1.4 && !ueberMulde())) {
      const f = s.fuell / 1.2;
      R(s.bx - 16, s.by - 30, 32, 6, '#000'); R(s.bx - 15, s.by - 29, 30, 4, P.nacht2); R(s.bx - 15 + 30 * .7, s.by - 29, 30 * .2, 4, '#2f6a42');
      R(s.bx - 15, s.by - 29, 30 * clamp(f, 0, 1), 4, s.fuell >= .85 && s.fuell <= 1.1 ? '#5fd35a' : s.fuell > 1.1 ? P.rot : P.gelb);
    }
    // Ladeanzeige
    if (!s.faehrt) {
      const ax = 262, ay = 28;
      R(ax - 2, ay - 2, 96, 46, '#000'); R(ax, ay, 92, 42, P.nacht);
      T('LADUNG', ax + 4, ay + 4, P.cyan); T(Math.round(s.tonnen) + ' T', ax + 88, ay + 4, s.tonnen >= 60 && s.tonnen <= 68 ? P.gruenH : s.tonnen > 68 ? '#ff7a6c' : P.kalk, 1, 'r');
      balken(ax + 4, ay + 13, 84, 5, s.tonnen / 80, P.kalk, 60 / 80, 68 / 80);
      R(ax + 4 + 84 * 64 / 80, ay + 11, 1, 9, '#fff');
      for (let i = 0; i < 5; i++) { const fx = ax + 6 + i * 17; R(fx - 1, ay + 23, 15, 12, '#000'); R(fx, ay + 24, 13, 10, '#474b4f'); const h = clamp(s.felder[i] / 1.2, 0, 1) * 8; R(fx + 1, ay + 33 - h, 11, h, s.felder[i] > 1.25 ? P.gelb : '#e6e1d3'); if (ueberMulde() && feld() === i && !s.faehrt) rahmen(fx - 2, ay + 22, 17, 14, P.cyan); }
      T('FUHRE 8', ax + 46, ay + 37, P.gelb, 1, 'c');
    }
    if (s.anzeige) { R(250, 60, 110, 40, '#000'); R(252, 62, 106, 36, P.nacht); T('FUHRE', 280, 72, P.kalk, 2, 'c'); T('8', 335, 68, P.gelb, 4, 'c'); }
    if (s.loeffel === 0 && s.fuell >= .85 && !ueberMulde()) pfeilRunter(MULDE.x0 + 12, MULDE.rand - 26, s.t);
  }
  /* ---------- 3D (Draufsicht mit Perspektive, Schwenk um den Bagger) ---------- */
  let S3 = null, haldeMenge = -1;
  const winkel = x => 2.25 - (x - 12) / 380 * 2.75;
  const pol = (x, r = 64) => { const w = winkel(x); return [Math.cos(w) * r, -Math.sin(w) * r]; };
  const hoehe = y => (BODEN - y) * .58;
  function bau3d() {
    const w = new D3.Knoten(), b = new D3.Bau('oben');
    b.quader(-260, -10, -260, 260, 0, 200, '#b09a82', { oben: '#bba58c' });
    for (let i = 0; i < 300; i++) { const x = (i * 97) % 500 - 250, z = (i * 389) % 440 - 240; b.quader(x, 0, z, x + 4, .3, z + 3, ['#9a8873', '#c4b49e', '#a89076'][i % 3]); }
    // Steinbruchwand hinten
    for (let i = 0; i < 4; i++) b.quader(-260, 0, -260 + i * 14, 260, 70 - i * 16, -246 + i * 14, '#c9c2b4', { oben: '#d9d4c4' });
    const bodenK = D3.knoten(b); bodenK.schatten = false; w.dazu(bodenK);
    const halde = new D3.Knoten(); w.dazu(halde);
    const steine = new D3.Knoten(); w.dazu(steine);
    // Unterwagen
    const unter = new D3.Bau('oben');
    for (const sz of [-12, 12]) unter.quader(-20, 0, sz - 5, 20, 9, sz + 5, '#2a2c30', { oben: '#3a3d42' });
    for (let x = -18; x < 20; x += 5) for (const sz of [-12, 12]) unter.quader(x, 8.8, sz - 5.2, x + 2.5, 9.4, sz + 5.2, '#55595e');
    unter.zylinder(0, 9, 0, 9, 3, 'y', '#3a3d42', 10);
    w.dazu(D3.knoten(unter));
    // Oberwagen (dreht)
    const ober = new D3.Knoten(), ob = new D3.Bau('oben');
    ob.quader(-24, 12, -13, 8, 26, 13, '#d9541e', { oben: '#e8672e' }).quader(-28, 12, -12, -22, 24, 12, '#b8461a');
    for (let i = 0; i < 5; i++) ob.quader(-20 + i * 4, 26, -8, -18 + i * 4, 26.6, 8, '#3a3d42');
    ob.quader(0, 26, -12, 12, 40, -1, '#2c3140', { oben: '#3a3d42' }).quader(2, 28, -12.4, 11, 37, -1.6, '#6ea8c8').quader(11.6, 28, -11, 12.2, 37, -2, '#6ea8c8');
    ob.zylinder(-10, 26, 6, 2, 4, 'y', '#3a3d42', 6);
    for (const [x0, z0, x1, z1] of [[-24, -13, 8, -13], [-24, 13, 8, 13], [-24, -13, -24, 13]]) { ob.quader(Math.min(x0, x1) - .4, 26, Math.min(z0, z1) - .4, Math.max(x0, x1) + .4, 33, Math.max(z0, z1) + .4, '#c9a020'); }
    ober.dazu(D3.knoten(ob));
    const arm1 = D3.knoten(new D3.Bau('oben').quader(0, -4, -4, 46, 4, 4, '#d9541e', { oben: '#e8672e' }));
    const arm2 = D3.knoten(new D3.Bau('oben').quader(0, -3, -3, 34, 3, 3, '#d9541e', { oben: '#e8672e' }));
    ober.dazu(arm1, arm2);
    const loeffel = new D3.Knoten();
    loeffel.dazu(D3.knoten(new D3.Bau('oben').quader(-6, -6, -7, 6, 4, 7, '#c4461a', { oben: '#5a2a10' })));
    const zaehne = new D3.Bau('oben'); for (let i = -6; i <= 5; i += 3) zaehne.quader(5, -7, i, 8, -5, i + 1.5, '#c9cdd1'); loeffel.dazu(D3.knoten(zaehne));
    const inhalt = D3.knoten(new D3.Bau('oben').kugel(0, 4, -2, 4, '#e6e1d3', 3).kugel(1, 4, 3, 3.5, '#d2ccbc', 3).kugel(-2, 5, 0, 3, '#e6e1d3', 3)); loeffel.dazu(inhalt);
    const knap = D3.knoten(new D3.Bau('oben').kugel(0, 6, 0, 8, '#a39d8b', 3)); loeffel.dazu(knap);
    ober.dazu(loeffel);
    w.dazu(ober);
    // SKW tangential an der Mulde
    const [rx0, rz0] = pol(MULDE.x0 - 4, 70), [rx1, rz1] = pol(KABINE.x1 + 6, 70);
    const lkw = new D3.Knoten(); lkw.pos = [rx0, 0, rz0]; lkw.rot = [0, -Math.atan2(rz1 - rz0, rx1 - rx0), 0];
    const laenge = Math.hypot(rx1 - rx0, rz1 - rz0);
    S3 && 0;
    const lb = new D3.Bau('oben');
    for (const x of [laenge * .2, laenge * .82]) for (const z of [-15, 15]) lb.zylinder(x, 7, z, 7, 5, 'z', P.reifen, 10);
    lb.quader(0, 6, -11, laenge, 10, 11, '#3a3d42');
    lb.quader(0, 10, -14, laenge * .74, 24, 14, '#9aa0a6', { oben: '#7d8389' }).quader(1, 23, -13, laenge * .73, 24.2, 13, '#5a5f66');
    lb.quader(0, 10, -14.4, laenge * .74, 24, -14, P.katD).quader(0, 10, 14, laenge * .74, 24, 14.4, P.katD);
    lb.quader(laenge * .7, 24, -15, laenge + 4, 28, 15, P.kat, { oben: '#ffd24a' });
    lb.quader(laenge * .76, 10, -12, laenge + 2, 24, 12, P.kat).quader(laenge * .8, 16, -12.4, laenge * .95, 22, -3, P.glas);
    lkw.dazu(D3.knoten(lb));
    const ladung = [];
    for (let i = 0; i < 5; i++) { const n = D3.knoten(new D3.Bau('oben').kugel(0, 0, -6, 6, '#e6e1d3', 3).kugel(1, 0, 5, 5.5, '#d2ccbc', 3).kugel(-1, 1, 0, 6, '#e6e1d3', 3)); n.pos = [laenge * .74 * (i + .5) / 5, 22, 0]; ladung.push(n); lkw.dazu(n); }
    const kInM = D3.knoten(new D3.Bau('oben').kugel(laenge * .3, 28, 0, 7, '#a39d8b', 3)); lkw.dazu(kInM);
    w.dazu(lkw);
    S3 = { w, halde, steine, ober, arm1, arm2, loeffel, inhalt, knap, lkw, ladung, kInM, kam: D3.kamera('persp', { fov: 36, muster: 2, nebel: .0008, nebelF: [.82, .86, .88], amb: .55, licht: [.5, -1, -.45], radius: 160, auge: [-40, 175, 150], ziel: [18, 12, -42] }) };
  }
  function haufen(bau, cx, cz, rad, menge, saat) {
    const n = Math.round(70 * menge);
    for (let i = 0; i < n; i++) {
      const a = (i * 2.399) + saat, d = Math.sqrt(i / 70) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      const h = (1 - (d / rad) ** 2) * 36 * menge, r = 4 + ((i * 7) % 5) * .7;
      bau.kugel(x, h, z, r, ['#e6e1d3', '#d2ccbc', '#c8c2b0'][i % 3], 3);
    }
  }
  function draw3d() {
    if (!S3) bau3d();
    if (Math.abs(s.menge - haldeMenge) > .04) { haldeMenge = s.menge; const hb = new D3.Bau('oben'); const [hx, hz] = pol(55, 70); haufen(hb, hx, hz, 34, s.menge, 1); S3.halde.mesh = hb.bauen(); }
    const anz = s.knaepperGelegt.length;
    if (S3.steinAnz !== anz) { S3.steinAnz = anz; const sb = new D3.Bau('oben'); for (const k of s.knaepperGelegt) { const [x, z] = pol(k.x, 66); sb.kugel(x, 6, z, 8, '#a39d8b', 3); } S3.steine.mesh = sb.leer() ? null : sb.bauen(); }
    const w = winkel(s.bx); S3.ober.rot = [0, w, 0];
    // Arm im Oberwagen-System: x = Ausladung, y = Höhe
    const reich = 64, h = hoehe(s.by) + 4, px = 10, py = 28;
    const dx = reich - px, dy = h - py, l1 = 46, l2 = 34, d = clamp(Math.hypot(dx, dy), 10, l1 + l2 - 1);
    const a0 = Math.atan2(dy, dx), bw = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), w1 = a0 + bw;
    const ex = px + Math.cos(w1) * l1, ey = py + Math.sin(w1) * l1;
    S3.arm1.pos = [px, py, 0]; S3.arm1.rot = [0, 0, w1];
    S3.arm2.pos = [ex, ey, 0]; S3.arm2.rot = [0, 0, Math.atan2(h + 6 - ey, reich - ex)];
    const offen = s.kippT >= 0 && s.t - s.kippT < .6;
    S3.loeffel.pos = [reich, h, 0]; S3.loeffel.rot = [0, 0, offen ? -1.8 : 0];
    S3.inhalt.sichtbar = s.fuell > 0 && !offen && !s.knaepper; S3.inhalt.skal = [1, clamp(s.fuell, .3, 1.3), 1];
    S3.knap.sichtbar = s.knaepper && !offen;
    S3.lkw.pos[1] = s.squat * .12; S3.lkw.rot[2] = s.squat * .004; S3.lkw.pos[0] = pol(MULDE.x0 - 4, 70)[0] + s.fahrtX * Math.cos(S3.lkw.rot[1]); S3.lkw.pos[2] = pol(MULDE.x0 - 4, 70)[1] - s.fahrtX * Math.sin(S3.lkw.rot[1]);
    s.felder.forEach((m, i) => { const n = S3.ladung[i]; n.sichtbar = m > 0; n.skal = [1, clamp(m, .2, 1.4), 1]; });
    S3.kInM.sichtbar = s.knaepperInMulde;
    const k = S3.kam;
    zeichne3D(S3.w, k, () => himmel(60, s.t), () => {
      Teile3D.draw(k);
      // Löffel-Anzeige an der Welt
      const lw = w, lx = Math.cos(lw) * reich, lz = -Math.sin(lw) * reich;
      const [sx, sy, sv] = D3.projiziere(k, lx, h + 18, lz);
      if (sv && (s.graebt || s.fuell > 0 || s.knaepper) && !s.faehrt) {
        R(sx - 24, sy - 16, 48, 22, '#000'); R(sx - 23, sy - 15, 46, 20, P.nacht);
        T(s.knaepper ? 'KNÄPPER' : 'LÖFFEL ' + Math.round(s.fuell / 1.0 * 100) + '%', sx, sy - 12, s.knaepper ? P.gelb : P.kalk, 1, 'c');
        R(sx - 18, sy - 4, 36, 4, P.nacht2); R(sx - 18 + 36 * .85 / 1.35, sy - 5, 36 * .25 / 1.35, 6, '#2f6a42'); R(sx - 18, sy - 4, 36 * clamp(s.fuell / 1.35, 0, 1), 4, s.fuell >= .85 && s.fuell <= 1.1 ? '#5fd35a' : s.fuell > 1.1 ? P.rot : P.gelb);
        if (ueberMulde() && !IST_TOUCH) T('E: KIPPEN', sx, sy + 8, P.cyan, 1, 'c');
      }
      // Mulden-Anzeige
      if (!s.faehrt) {
        const [mx, my] = D3.projiziere(k, S3.lkw.pos[0] + 30, 40, S3.lkw.pos[2] - 40);
        const ax = clamp(mx + 10, 4, W - 100), ay = clamp(my - 20, 4, H - 60);
        R(ax - 2, ay - 2, 96, 50, '#000'); R(ax, ay, 92, 46, P.nacht);
        T('H', ax + 8, ay + 3, P.kalk); T('V', ax + 8, ay + 39, P.kalk);
        for (let i = 0; i < 5; i++) { const fy = ay + 9 + i * 6; R(ax + 3, fy, 14, 5, '#474b4f'); const f = clamp(s.felder[i] / 1.2, 0, 1); R(ax + 4, fy + 1, 12 * f, 3, s.felder[i] > 1.25 ? P.gelb : '#e6e1d3'); if (ueberMulde() && feld() === i) rahmen(ax + 2, fy - 1, 16, 7, P.cyan); }
        T('MULDE', ax + 30, ay + 3, P.cyan); T('LÖFFEL ' + Math.min(5, s.loeffel + 1) + '/5', ax + 88, ay + 3, P.kalk, 1, 'r');
        T(s.tonnen.toFixed(1).replace('.', ',') + ' T', ax + 22, ay + 13, s.tonnen >= 60 && s.tonnen <= 68 ? P.gruenH : s.tonnen > 68 ? '#ff7a6c' : P.kalk, 2);
        balken(ax + 22, ay + 28, 66, 4, s.tonnen / 80, P.kalk, 60 / 80, 68 / 80);
        T('ZIEL 64 T', ax + 88, ay + 37, P.gruenH, 1, 'r');
      }
      if (s.anzeige) { R(140, 60, 120, 40, '#000'); R(142, 62, 116, 36, P.nacht); T('FUHRE', 178, 72, P.kalk, 2, 'c'); T('8', 236, 68, P.gelb, 4, 'c'); }
      if (!IST_TOUCH) { const x = 4, y = H - 50; R(x, y, 70, 46, '#000'); R(x + 1, y + 1, 68, 44, P.nacht); [['W', 'HEBEN'], ['S', 'SENKEN'], ['A D', 'SCHWENKEN'], ['E', 'KIPPEN']].forEach(([k2, t2], i) => { R(x + 4, y + 4 + i * 10, textBreite(k2) + 4, 8, P.kalk); T(k2, x + 6, y + 5 + i * 10, P.nacht); T(t2, x + 12 + textBreite(k2), y + 5 + i * 10, P.kalk); }); }
    });
  }
  return {
    _s: s,
    eigeneTeilchen: true,
    uebernahmeText: 'Lass gut sein, den Rest lade ich. Schau mal, wie ich es mache.',
    async uebernahme() { while (s.loeffel < 5) { s.felder[s.loeffel] += 1; s.tonnen += 13; s.loeffel++; Snd.rumpeln(.5); await new Promise(r => setTimeout(r, 350)); } },
    aufraeumen() { motor.stop(); },
    async ablauf() {
      await api.sag('Bernd hier! Belade den SKW mit fünf vollen Löffeln.', { mehr: 'Hier Bernd von der Förderung. Der SKW neben Dir wartet auf Stein aus dem Haufwerk. Mit fünf vollen Löffeln ist er beladen.' });
      await api.sag('Ziel: der grüne Bereich um 64 Tonnen.', { mehr: 'Die Ladeanzeige an der Mulde zählt mit, wie viele Tonnen schon drin sind. Dein Ziel ist der grüne Bereich um 64 Tonnen.' });
      api.joystick(true);
      api.knoepfe([{ key: 'e', label: 'Kippen', taste: 'E', cls: 'gelb' }]);
      api.aufgabe('Schwenk den Löffel mit A zum Haufwerk und senk ihn mit S hinein. Halt S gedrückt, bis die Anzeige am Löffel grün ist.',
        'Zieh den Joystick nach links zum Haufwerk und dann nach unten und halt ihn dort. Der Löffel füllt sich, bis die Anzeige grün ist.', 'Das Haufwerk ist der helle Steinhaufen links hinter dem Bagger.');
      await api.bis(() => s.fuell >= .85 && !s.graebt);
      api.aufgabe('Heb den Löffel mit W an und schwenk ihn mit D zum SKW, bis er über dem hinteren Ende der Mulde steht.',
        'Schieb den Joystick nach oben, damit der Löffel hochkommt, und dann nach rechts, bis er über dem hinteren Ende der Mulde steht.', 'Die Mulde steht rechts neben dem Bagger. Der gelbe Pfeil zeigt Dir die Stelle.');
      await api.bis(() => ueberMulde());
      api.aufgabe('Senk den Löffel mit S knapp über den Rand und drück dann E. Der Löffel klappt auf, und der Stein fällt in die Mulde.',
        'Senk den Löffel knapp über den Rand und tipp dann auf Kippen. Der Löffel klappt auf, und der Stein fällt in die Mulde.', 'Auskippen geht nur, solange der Löffel über der Mulde steht.');
      await api.bis(() => s.loeffel >= 1);
      await api.sag('Gut! Verteil die Löffel von hinten nach vorn.', { mehr: 'Gut so. Die nächsten Löffel verteilst Du von hinten nach vorn, dann liegt die Last gleichmäßig. Die fünf Felder an der Ladeanzeige zeigen Dir, wo noch Platz ist.' });
      await api.sag('Nie übers Fahrerhaus schwenken, da sitzt jemand drin!', { mehr: 'Eins ist wichtig: Den Löffel schwenkst Du nie über das Fahrerhaus, denn da sitzt der Fahrer drin.' });
      await api.sag('Riesenbrocken? Mit E zur Seite legen, nicht in die Mulde.', { mehr: 'Und große Brocken passen nicht in den Brecher. Wenn Du so einen erwischst, legst Du ihn mit E zur Seite, nicht in die Mulde.' });
      const rest = () => { const n = 5 - s.loeffel; api.aufgabe(`Grab, schwenk und kipp. Noch ${n} ${n === 1 ? 'Löffel' : 'Löffel'}, von hinten nach vorn verteilt.`, `Grab, schwenk und kipp. Noch ${n} Löffel, von hinten nach vorn verteilt.`, 'Die Ladeanzeige zeigt mit fünf Feldern, wo noch Platz in der Mulde ist.'); };
      rest(); let zuletzt = s.loeffel;
      await api.bis(() => {
        if (s.knaepper && !s.knaepperGesagt) { s.knaepperGesagt = true; api.aufgabe('Da liegt ein Knäpper im Löffel, ein Brocken, der zu groß für den Brecher ist. Leg ihn neben dem Bagger ab: Löffel neben die Mulde, dann E.', 'Da liegt ein Knäpper im Löffel. Leg ihn neben dem Bagger ab: Löffel neben die Mulde, dann auf Kippen tippen.'); }
        if (!s.knaepper && s.knaepperGesagt && !s.knaepperWeg) { s.knaepperWeg = true; rest(); }
        if (s.loeffel !== zuletzt) { zuletzt = s.loeffel; if (s.loeffel < 5) rest(); }
        return s.loeffel >= 5;
      });
      api.joystick(false);
      const t = s.tonnen;
      api.knoepfe([{ key: 'e', label: 'Funk', taste: 'E', cls: 'gelb' }]);
      api.aufgabe(t >= 60 && t <= 68 ? 'Die Mulde ist voll. Gib dem Fahrer über Funk Bescheid, dass er losfahren kann: E.' : t < 60 ? 'Fünf Löffel sind drin, die Mulde liegt aber unter dem Ziel. Gib dem Fahrer trotzdem über Funk Bescheid: E.' : 'Fünf Löffel sind drin, die Mulde ist aber etwas zu voll. Gib dem Fahrer trotzdem über Funk Bescheid: E.',
        t >= 60 && t <= 68 ? 'Die Mulde ist voll. Tipp auf Funk, dann fährt der SKW los.' : 'Fünf Löffel sind drin. Tipp auf Funk, dann fährt der SKW los.');
      await api.bis(() => In.press('e'));
      api.knoepfe([]); UI.aufgabe(null); Snd.zisch(.2);
      s.faehrt = true; Snd.hupe(.3);
      await api.warte(2.2);
      s.anzeige = true; Snd.stempel();
      await api.sag('Fuhre 8! Die 8 ist Dein Code-Teil.', { mehr: 'Die Ladeanzeige am SKW zeigt jetzt Fuhre 8. Die 8 ist Dein Code-Teil. Gleich fährst Du die Fuhre selbst hoch zum Brecher.' });
      // Qualität
      let q = 1 - api.rt.fehler * .1;
      if (t < 60 || t > 68) q -= .15 * Math.min(2, Math.abs(t - 64) / 6);
      const mittel = s.felder.reduce((a, b) => a + b, 0) / 5, streu = Math.sqrt(s.felder.reduce((a, b) => a + (b - mittel) ** 2, 0) / 5);
      q -= clamp(streu - .25, 0, .5) * .4;
      if (s.knaepperInMulde) q -= .15;
      api.fertig({ geschafft: true, qualitaet: clamp(q, .15, 1) });
    },
    update(dt, tot) {
      s.t += dt;
      Teile3D.update(dt); s.squatV += (-s.squat * 90 - s.squatV * 7) * dt; s.squat += s.squatV * dt;
      if (s.faehrt) { s.fahrtX += dt * 60 * Math.min(1, s.fahrtX / 20 + .2); motor.setze(.9, .06); if (Math.random() < .5) Teilchen.neu(226 + s.fahrtX + 10, BODEN - 2, rnd(-20, 0), rnd(-8, -2), '#d9d4c4', 1, { gr: 2, schwer: -4, wachs: 3 }); return; }
      if (tot) { motor.setze(0, .02); return; }
      const a = In.achse(), v = 90;
      const altX = s.bx, altY = s.by;
      s.graebt = false;
      s.vx += (a.x * v - s.vx) * (1 - Math.exp(-dt * 5)); s.vy += (a.y * v - s.vy) * (1 - Math.exp(-dt * 7));
      let nx = s.bx + s.vx * dt, ny = s.by + s.vy * dt;
      // Reichweite
      const dx = nx - PIV.x, dy = ny - PIV.y, d = Math.hypot(dx, dy);
      if (d > 150) { nx = PIV.x + dx / d * 150; ny = PIV.y + dy / d * 150; }
      if (d < 34) { nx = PIV.x + dx / d * 34; ny = PIV.y + dy / d * 34; }
      nx = clamp(nx, 12, 392); ny = clamp(ny, 30, BODEN - 8);
      // Mulde/Kabine als Hindernis
      for (const [a0, a1, top] of [[MULDE.x0 - 6, MULDE.x1 + 2, MULDE.rand - 8], [KABINE.x0 - 4, KABINE.x1 + 6, MULDE.rand - 30]]) {
        if (nx > a0 && nx < a1 && ny > top) {
          if (altY <= top + .5) { ny = top; if (a.y > .5 && !s.stossT && top === MULDE.rand - 8) { s.stossT = s.t; api.kurz('Heb den Löffel an, sonst stößt er gegen die Mulde.'); } }
          else { nx = altX; if (nx > a0 && nx < a1) ny = Math.min(ny, top); }
        }
      }
      if (s.stossT && s.t - s.stossT > 3) s.stossT = 0;
      // Haufwerk
      const top = halde(nx) - 7;
      if (ny > top) {
        ny = top;
        if (a.y > .3 && nx < 136 && !s.knaepper) {
          s.graebt = true;
          if (s.fuell === 0 && !s.grubGezaehlt) { s.grubGezaehlt = true; s.gruben++; }
          if (s.gruben === 2 && s.loeffel >= 1 && !s.knaepperVergeben) { s.knaepperVergeben = true; s.knaepper = true; s.fuell = .6; Snd.krach(.3, .3, 400); }
          else { s.fuell = Math.min(1.35, s.fuell + dt * .62); s.menge = Math.max(.55, s.menge - dt * .012); }
          if (Math.random() < .4) Teilchen.neu(nx + rnd(-6, 6), ny + 4, rnd(-10, 10), rnd(-20, -5), '#d9d4c4', .6, { gr: 2, schwer: 80 }); if (D3.laeuft && Math.random() < .3) { const w0 = winkel(nx); Teile3D.staub(Math.cos(w0) * 64, hoehe(ny), -Math.sin(w0) * 64, 1, '#e0d9cb', 3); }
        }
      }
      if (!s.graebt) s.grubGezaehlt = false;
      // zu voll und hochgezogen → verschütten
      if (s.fuell > 1.12 && ny < top - 20 && !s.graebt) {
        const weg = s.fuell - 1; s.fuell = 1;
        for (let i = 0; i < 16; i++) Teilchen.neu(nx + rnd(-8, 8), ny - 6, rnd(-20, 20), rnd(-10, 10), '#e6e1d3', 1.5, { gr: 2, schwer: 220, boden: BODEN - 2 });
        if (!s.zuVollGesagt) { s.zuVollGesagt = true; fehler('Zu voll gegraben. Beim Schwenken ist ein Teil wieder runtergefallen.'); }
      }
      // über der Kabine
      const ueberK = nx > KABINE.x0 - 6 && nx < KABINE.x1 + 6 && ny < MULDE.rand;
      if (ueberK && !s.ueberKabine) fehler('Nicht über das Fahrerhaus schwenken. Da sitzt jemand, der heute noch Feierabend machen will.');
      s.ueberKabine = ueberK;
      s.bx = nx; s.by = ny;
      if (In.press('e') && s.loeffel < 5) kippen();
      const bewegt = Math.hypot(s.bx - altX, s.by - altY) / dt;
      motor.setze(clamp(bewegt / 80 + (s.graebt ? .6 : 0), 0, 1), .05);
    },
    draw() {
      if (D3.laeuft) { draw3d(); return; }
      himmel(110, s.t);
      R(0, 60, W, 130, '#d9d4c4'); dither(0, 60, W, 130, '#c8c2b0', .3); R(0, 140, W, 2, '#bdb6a2'); R(0, 92, W, 3, '#bdb6a2');
      R(0, BODEN, W, H - BODEN, '#b9b2a0'); dither(0, BODEN, W, H - BODEN, '#a39d8b', .35);
      // Haufwerk
      for (let x = 0; x < 140; x++) { const y = halde(x); if (y < BODEN) { R(x, y, 1, BODEN - y, '#e6e1d3'); if ((x * 7) % 5 === 0) R(x, y + 3 + (x % 9), 2, 2, '#b9b2a0'); } }
      if (s.gruben < 2) { R(70, halde(70) - 8, 14, 10, '#a39d8b'); R(72, halde(70) - 7, 8, 3, '#c8c2b0'); }
      for (const k of s.knaepperGelegt) { R(k.x - 8, k.y - 6, 16, 12, '#a39d8b'); R(k.x - 6, k.y - 5, 9, 3, '#c8c2b0'); }
      g.save(); if (s.stoss > 0) { g.translate(0, Math.round(rnd(-2, 2))); s.stoss -= 1 / 60; }
      zeichneSkw(); g.restore();
      zeichneBagger();
      Teilchen.draw(); uiBagger();
    }
  };
};
