ST_IMPL.skw = api => {
  const WELT_H = 960, BREIT = 22, PX_M = 4; // 4 Pixel = 1 Meter
  const PFAD = [[200, 935], [200, 820], [140, 720], [140, 620], [210, 540], [262, 450], [262, 330], [190, 240], [190, 152]];
  const BUCHT = { x0: 278, x1: 318, y0: 360, y1: 420 };
  const ANSCHLAG_Y = 44, END = { x: 265, y: 104 };
  const KURVE = [[190, 152], [190, 80], [265, 34], [265, 104]];
  const welt = document.createElement('canvas'); welt.width = W; welt.height = WELT_H;
  (function bauen() {
    const c = welt.getContext('2d'); c.imageSmoothingEnabled = false;
    c.fillStyle = '#b9b2a0'; c.fillRect(0, 0, W, WELT_H);
    for (let i = 0; i < 2200; i++) { c.fillStyle = ['#c8c2b0', '#a39d8b', '#d9d4c4'][i % 3]; c.fillRect((i * 97) % W, (i * 389) % WELT_H, 2 + i % 3, 2); }
    for (let y = 0; y < WELT_H; y += 70) { c.fillStyle = '#a39d8b'; c.fillRect(0, y, W, 3); }
    const weg = (w, f) => { c.strokeStyle = f; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); PFAD.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.beginPath(); c.moveTo(...KURVE[0]); c.bezierCurveTo(...KURVE[1], ...KURVE[2], ...KURVE[3]); c.stroke(); };
    weg(BREIT * 2 + 14, '#8a7a5c'); weg(BREIT * 2 + 8, '#9b8b6c');
    c.fillStyle = '#8a7a5c'; c.fillRect(BUCHT.x0 - 30, BUCHT.y0 - 7, BUCHT.x1 - BUCHT.x0 + 37, BUCHT.y1 - BUCHT.y0 + 14);
    weg(BREIT * 2, '#d9d4c4');
    c.fillStyle = '#d9d4c4'; c.fillRect(BUCHT.x0 - 30, BUCHT.y0, BUCHT.x1 - BUCHT.x0 + 30, BUCHT.y1 - BUCHT.y0);
    c.fillStyle = '#ffd21f'; for (let y = BUCHT.y0 + 4; y < BUCHT.y1; y += 10) c.fillRect(BUCHT.x1 - 3, y, 3, 5);
    // Kippstelle
    c.fillStyle = '#d9d4c4'; c.fillRect(200, 30, 120, 110);
    c.fillStyle = '#6b6f75'; c.fillRect(226, 0, 78, ANSCHLAG_Y - 6);
    c.fillStyle = '#2b2b2b'; c.fillRect(236, 6, 58, ANSCHLAG_Y - 18);
    c.fillStyle = '#bdb6a2'; c.fillRect(224, ANSCHLAG_Y - 8, 82, 8);
    c.fillStyle = '#ffd21f'; for (let x = 226; x < 304; x += 12) c.fillRect(x, ANSCHLAG_Y - 8, 6, 3);
    // Reifenspuren
    c.strokeStyle = '#c8c2b0'; c.lineWidth = 2; c.setLineDash([3, 4]);
    for (const o of [-9, 9]) { c.beginPath(); PFAD.forEach(([x, y], i) => i ? c.lineTo(x + o, y) : c.moveTo(x + o, y)); c.stroke(); }
    c.setLineDash([]);
  })();
  const bez = (t) => { const [a, b, c2, d] = KURVE, u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c2[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c2[1] + t * t * t * d[1]]; };
  function abstandPfad(x, y) {
    let best = 1e9, seg = 0, proj = 0, laenge = 0, ges = 0;
    for (let i = 0; i < PFAD.length - 1; i++) {
      const [ax, ay] = PFAD[i], [bx, by] = PFAD[i + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, l = Math.sqrt(l2);
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1), px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py);
      if (d < best) { best = d; seg = i; proj = ges + l * t; }
      ges += l;
    }
    for (let i = 0; i <= 20; i++) { const [px, py] = bez(i / 20); const d = Math.hypot(x - px, y - py); if (d < best) { best = d; proj = ges + i * 8; } }
    return { d: best, fort: proj };
  }
  const inBucht = (x, y) => x > BUCHT.x0 - 30 && x < BUCHT.x1 - 4 && y > BUCHT.y0 + 2 && y < BUCHT.y1 - 2;
  const sicher = (x, y) => x > BUCHT.x0 + 2 && y > BUCHT.y0 + 6 && y < BUCHT.y1 - 6;
  const PFEILE = [];
  (function pfeile() { let ges = 0; for (let i = 0; i < PFAD.length - 1; i++) { const [ax, ay] = PFAD[i], [bx, by] = PFAD[i + 1], l = Math.hypot(bx - ax, by - ay); for (let d = 50 - (ges % 70); d < l; d += 70) { const t = d / l; PFEILE.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, w: Math.atan2(by - ay, bx - ax), weg: false }); } ges += l; } })();

  const s = {
    t: 0, lenk: 0, nick: 0, roll: 0, ruck: 0, radW: 0, x: PFAD[0][0], y: PFAD[0][1] - 70, h: 0, v: 0, gurt: false, phase: 'start', kamY: 0,
    gegen: null, wallT: -10, tempoT: 0, tempoWarnT: -10, auto: null, kurveT: 0, rueck: false, abstand: 99, ampel: 'rot', ampelT: 0,
    kipp: 0, kippen: false, leer: false, runter: false, anzeige: false, falschT: 0, letzterFort: 0, rad: 0, gestartetY: 0, gelenkt: false, gebremst: false
  };
  const motor = Snd.motor();
  const kmh = () => Math.abs(s.v) * .6, LIMIT = 15;
  function tacho() {
    const x = 6, y = H - 34; R(x - 2, y - 2, 92, 32, '#000'); R(x, y, 88, 28, P.nacht);
    T(Math.round(kmh()) + ' KM/H', x + 4, y + 4, kmh() > LIMIT ? '#ff7a6c' : P.kalk, 2);
    kreis(x + 76, y + 9, 7, '#fff'); kreis(x + 76, y + 9, 5, P.rot); kreis(x + 76, y + 9, 4, '#fff'); T('15', x + 77, y + 7, '#000', 1, 'c');
    const rest = Math.max(0, Math.round((WELT_H - 80 - s.letzterFort) / PX_M / 2));
    T(s.phase === 'rueck' || s.phase === 'kippen' ? 'ANSCHLAG ' + Math.max(0, s.abstand).toFixed(1).replace('.', ',') + ' M' : 'KIPPSTELLE ' + rest + ' M', x + 4, y + 18, P.cyan);
  }
  function lkw(x, y, h, farbe, voll, kipp = 0) {
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(h);
    g.fillStyle = '#00000044'; g.fillRect(-7, -12, 16, 28);
    g.fillStyle = P.reifen; for (const [rx, ry] of [[-8, -10], [6, -10], [-8, 7], [6, 7]]) g.fillRect(rx, ry, 3, 6);
    g.fillStyle = hell(farbe, .8); g.fillRect(-7, -4 - kipp * 3, 14, 18 + kipp * 3);
    g.fillStyle = farbe; g.fillRect(-6, -3 - kipp * 3, 12, 16 + kipp * 3);
    if (voll && !s.leer) { g.fillStyle = '#e6e1d3'; g.fillRect(-5, -1, 10, 12); g.fillStyle = '#c8c2b0'; g.fillRect(-3, 3, 4, 3); }
    g.fillStyle = hell(farbe, .8); g.fillRect(-7, -13, 14, 9); g.fillStyle = P.glas; g.fillRect(-5, -12, 6, 3); g.fillStyle = farbe; g.fillRect(-7, -6, 14, 2);
    g.restore();
  }
  function rueckkamera() {
    const x = W - 124, y = H - 76; R(x - 2, y - 2, 120, 72, '#000'); R(x, y, 116, 68, '#1c2a24');
    T('RÜCKFAHRKAMERA', x + 58, y + 3, P.cyan, 1, 'c');
    const a = clamp(s.abstand / 10, 0, 1);
    const wy = y + 12 + a * 30;
    R(x + 18, wy, 80, 8, '#6b6f75'); for (let i = 0; i < 6; i++) R(x + 20 + i * 13, wy, 6, 2, P.gelb);
    // Hilfslinien
    linie(x + 10, y + 66, x + 30, y + 14, a < .1 ? P.rot : a < .3 ? P.gelb : '#5fd35a'); linie(x + 106, y + 66, x + 86, y + 14, a < .1 ? P.rot : a < .3 ? P.gelb : '#5fd35a');
    T(Math.max(0, s.abstand).toFixed(1).replace('.', ',') + ' M', x + 58, y + 56, s.abstand < 1 ? '#5fd35a' : P.kalk, 2, 'c');
  }
  function ampelZeichnen(x, y) {
    R(x - 1, y - 1, 12, 26, '#000'); R(x, y, 10, 24, '#20242a');
    kreis(x + 5, y + 6, 3, s.ampel === 'rot' ? '#ff3a2a' : '#5a1a16'); kreis(x + 5, y + 17, 3, s.ampel === 'gruen' ? '#5fff5a' : '#164a1a');
    R(x + 4, y + 24, 2, 20, '#3a3d42');
  }
  /* ---------- 3D ---------- */
  let S3 = null;
  function lkw3d(leer) {
    // Muldenkipper: Vorderachse vorn (-z), Mulde hinten. Ursprung = Mitte zwischen den Achsen, Boden.
    const n = new D3.Knoten(), koerper = new D3.Knoten(); n.dazu(koerper);
    const b = new D3.Bau('oben');
    b.quader(-4.5, 3, -14, 4.5, 6, 11, '#2f3236');                                   // Rahmen
    b.quader(-7.5, 6, -15.5, 7.5, 7.5, -8, P.katD, { oben: P.kat });                // Plattform vorn
    b.quader(-7, 7.5, -15, -1, 13.5, -9, P.kat, { oben: '#ffd24a' });               // Kabine links
    b.quader(-6.7, 9.5, -15.2, -1.3, 12.8, -12, P.glas, { oben: P.kat });           // Frontscheibe
    b.quader(-7.2, 9.5, -14.5, -6.8, 12.8, -9.5, P.glas);                            // Seitenscheibe
    b.quader(0, 7.5, -15, 6.5, 11, -10, '#d9a41c', { oben: '#3a3d42' });            // Motorhaube
    b.quader(-7.8, 7.5, -16, 7.8, 8.2, -15.5, '#2b2b2b');                            // Stoßfänger
    for (const x of [-5.5, 5.5]) b.quader(x - .9, 8, -16.1, x + .9, 9.2, -15.9, '#fff7c0'); // Scheinwerfer
    b.quader(-8, 4, 11.2, -5.5, 6, 11.6, '#ff2a2a').quader(5.5, 4, 11.2, 8, 6, 11.6, '#ff2a2a'); // Rücklichter
    b.quader(-8.2, 3.5, -13.2, -7.8, 9, -12.8, '#3a3d42');                           // Leiter
    koerper.dazu(D3.knoten(b));
    const mulde = new D3.Knoten(); mulde.pos = [0, 7, 11];
    const mb = new D3.Bau('oben');
    mb.quader(-8, 0, -19, 8, 1.2, 0, P.katD);                                         // Boden
    mb.quader(-8.4, 1.2, -19, -7.2, 8, 0, P.katD, { oben: P.kat }).quader(7.2, 1.2, -19, 8.4, 8, 0, P.katD, { oben: P.kat });
    mb.quader(-8.4, 1.2, -20, 8.4, 10.5, -18.6, P.katD, { oben: P.kat });            // Stirnwand
    mb.quader(-8.4, 10.5, -24, 8.4, 11.3, -18.6, P.kat, { oben: '#ffd24a' });         // Schutzdach über Kabine
    for (const z of [-15, -10, -5]) for (const x of [-8.7, 8.4]) mb.quader(x, 1.5, z, x + .3, 7.6, z + 1, '#b8860e');
    mulde.dazu(D3.knoten(mb));
    const ladung = D3.knoten(new D3.Bau('oben').kugel(-3, 8, -13, 4.5, '#e6e1d3', 3).kugel(3, 8.5, -9, 5, '#d2ccbc', 3).kugel(-2, 8, -5, 4, '#e6e1d3', 3).kugel(2, 7.6, -15, 3.6, '#c8c2b0', 3).kugel(0, 9.5, -10, 4, '#ece8de', 3));
    ladung.sichtbar = !leer; mulde.dazu(ladung); koerper.dazu(mulde);
    const raeder = [];
    for (const [x, z, dop] of [[-6.5, -11, 0], [6.5, -11, 0], [-6.5, 7, 1], [6.5, 7, 1]]) {
      const rb = new D3.Bau('oben').zylinder(0, 0, 0, 3.6, dop ? 4 : 2.6, 'x', '#25272b', 10).zylinder(dop ? 1 : .2, 0, 0, 1.6, dop ? 2.2 : 2.4, 'x', '#6b6f75', 6);
      const r = D3.knoten(rb); r.pos = [x < 0 ? x - (dop ? 2 : 1) : x - (dop ? 2 : 1.6), 3.6, z]; raeder.push(r); n.dazu(r);
    }
    return { n, koerper, mulde, ladung, raeder };
  }
  function bau3d() {
    const w = new D3.Knoten(), b = new D3.Bau('oben');
    b.quader(-300, -20, -300, 700, 0, WELT_H + 300, '#a8957f', { oben: '#b9a68f' });
    const strasse = '#cdbfac';
    for (let i = 0; i < PFAD.length - 1; i++) { const [x0, z0] = PFAD[i], [x1, z1] = PFAD[i + 1]; Modelle.streifenOben(b, x0, z0, .4, x1, z1, .4, BREIT * 2, .4, strasse); b.zylinder(x0, 0, z0, BREIT, .4, 'y', strasse, 12); }
    for (let i = 0; i < 20; i++) { const [x0, z0] = bez(i / 20), [x1, z1] = bez((i + 1) / 20); Modelle.streifenOben(b, x0, z0, .4, x1, z1, .4, BREIT * 2 + 2, .4, strasse); }
    b.quader(BUCHT.x0 - 30, 0, BUCHT.y0, BUCHT.x1, .4, BUCHT.y1, strasse);
    for (let z = BUCHT.y0 + 4; z < BUCHT.y1; z += 10) b.quader(BUCHT.x1 - 3, .4, z, BUCHT.x1, .7, z + 5, P.gelb);
    b.quader(180, 0, 20, 340, .4, 150, strasse);
    for (let i = 0; i < 400; i++) { const x = (i * 97) % 700 - 150, z = (i * 389) % (WELT_H + 200) - 100; b.quader(x, .45, z, x + 3, .6, z + 2, ['#d9d4c4', '#9a8873', '#c4b49e'][i % 3]); }
    const bodenK = D3.knoten(b); bodenK.schatten = false; w.dazu(bodenK);
    const b2 = new D3.Bau('oben');
    const frei = (x, z, r) => abstandPfad(x, z).d > r && !inBucht(x, z) && !(x > 170 && x < 350 && z < 160);
    const pts = []; for (let i = 0; i < PFAD.length - 1; i++) { const [x0, z0] = PFAD[i], [x1, z1] = PFAD[i + 1], l = Math.hypot(x1 - x0, z1 - z0); for (let d = 0; d < l; d += 6) pts.push([x0 + (x1 - x0) * d / l, z0 + (z1 - z0) * d / l, Math.atan2(z1 - z0, x1 - x0)]); }
    for (let i = 0; i < 40; i++) { const [x0, z0] = bez(i / 40), [x1, z1] = bez((i + 1) / 40); pts.push([x0, z0, Math.atan2(z1 - z0, x1 - x0)]); }
    let n = 0;
    for (const [x, z, a] of pts) for (const sg of [-1, 1]) {
      const nx = Math.cos(a + Math.PI / 2) * sg, nz = Math.sin(a + Math.PI / 2) * sg; n++;
      // Wall aus kantigen Brocken
      const bx = x + nx * (BREIT + 6), bz = z + nz * (BREIT + 6);
      if (frei(bx, bz, BREIT + 3)) { const r = 4 + (n * 7 % 5) * .5; b2.kugel(bx, r * .5, bz, r, n % 3 ? '#e6e1d3' : '#d2ccbc', 3); }
      // Steinbruchwände (Terrassen)
      for (const [o, h, c] of [[44, 16, '#c9c2b4'], [70, 32, '#bdb6a8'], [98, 50, '#b3ab9c'], [128, 70, '#aaa293']]) {
        const wx = x + nx * o, wz = z + nz * o;
        if (frei(wx, wz, o - 8)) b2.quader(wx - 9, 0, wz - 9, wx + 9, h, wz + 9, c, { oben: D3.hell2(c, 1.08) });
      }
    }
    for (let z = BUCHT.y0 - 4; z <= BUCHT.y1 + 4; z += 6) b2.kugel(BUCHT.x1 + 5, 2, z, 4.5, '#e6e1d3', 3);
    // Kippstelle
    b2.quader(226, 0, 0, 304, 18, ANSCHLAG_Y - 6, '#9aa0a6', { oben: '#b5bbc0' }).quader(236, 18, 6, 294, 18.4, ANSCHLAG_Y - 12, '#2b2b2b');
    b2.quader(180, 0, -40, 350, 46, 0, '#c9cdd1', { oben: '#dfe3e6' });
    for (const x of [200, 330]) b2.quader(x - 3, 0, 4, x + 3, 60, 10, '#e6e9eb');
    b2.quader(190, 60, -10, 340, 64, 12, '#e6e9eb');
    b2.quader(224, 0, ANSCHLAG_Y - 8, 306, 6, ANSCHLAG_Y, '#c9c4b6');
    for (let x = 226; x < 304; x += 12) b2.quader(x, 6, ANSCHLAG_Y - 8, x + 6, 6.3, ANSCHLAG_Y - 5, x % 24 ? '#2b2b2b' : P.gelb);
    b2.quader(314, 0, 42, 316, 22, 44, '#3a3d42').quader(310, 20, 40, 320, 34, 45, '#20242a');
    b2.quader(206, 24, 26, 244, 44, 30, '#1b3f73').quader(222, 0, 27, 226, 24, 29, '#3a3d42');
    w.dazu(D3.knoten(b2));
    const rot = D3.knoten(new D3.Bau('oben').quader(312, 28, 45, 318, 32, 45.6, '#ff3a2a')), gruen = D3.knoten(new D3.Bau('oben').quader(312, 22, 45, 318, 26, 45.6, '#5fff5a'));
    w.dazu(rot, gruen);
    const ich = lkw3d(false), gegen = lkw3d(true); w.dazu(ich.n, gegen.n);
    for (const t of [ich, gegen]) t.n.skal = [1.15, 1.15, 1.15];
    S3 = { w, ich, gegen, rot, gruen, kam: D3.kamera('persp', { fov: 40, muster: 2.2, nebel: .0011, nebelF: [.8, .86, .9], amb: .55, licht: [.45, -1, -.35], radius: 180 }), auge: null, ziel: null };
  }
  function draw3d() {
    if (!S3) bau3d();
    s.radW += s.v * (1 / 60) / 3.6; s.ruck = Math.max(0, s.ruck - 1 / 60);
    S3.ich.n.pos = [s.x, 0, s.y]; S3.ich.n.rot = [0, -s.h, 0]; S3.ich.mulde.rot = [s.kipp * .75, 0, 0]; S3.ich.ladung.sichtbar = !s.leer;
    S3.ich.koerper.rot = [s.nick + Math.sin(s.t * 40) * s.ruck * .05, 0, s.roll]; S3.ich.koerper.pos = [0, Math.sin(s.t * 13) * Math.min(1, Math.abs(s.v) / 30) * .25, 0];
    S3.ich.raeder.forEach((r, i) => { r.rot = [-s.radW, i < 2 ? -s.lenk : 0, 0]; });
    const G = s.gegen; S3.gegen.n.sichtbar = !!(G && G.pfadIdx > 0); if (G) { S3.gegen.n.pos = [G.x, 0, G.y]; S3.gegen.n.rot = [0, -G.h, 0]; S3.gegen.raeder.forEach(r => r.rot = [-G.y / 3.6, 0, 0]); if (G.pfadIdx > 0 && Math.random() < .4) Teile3D.staub(G.x, 1, G.y - 10, 1, '#d6ccb8', 2.5); }
    const gr = s.ampel === 'gruen'; S3.rot.tint = gr ? [.25, .15, .15] : [1, 1, 1]; S3.gruen.tint = gr ? [1, 1, 1] : [.15, .3, .15];
    // Verfolgerkamera
    const fx = Math.sin(s.h), fz = -Math.cos(s.h);
    const rueck = s.phase === 'rueck' || s.phase === 'kippen';
    const sollA = rueck ? [s.x + fx * 95, 90, s.y + fz * 95] : [s.x - fx * 92, 92, s.y - fz * 92];
    const sollZ = rueck ? [s.x - fx * 18, 4, s.y - fz * 18] : [s.x + fx * 46, 0, s.y + fz * 46];
    if (!S3.auge) { S3.auge = sollA.slice(); S3.ziel = sollZ.slice(); }
    const sprung = Math.hypot(S3.ziel[0] - sollZ[0], S3.ziel[2] - sollZ[2]) > 120; for (let i = 0; i < 3; i++) { S3.auge[i] = sprung ? sollA[i] : lerp(S3.auge[i], sollA[i], .06); S3.ziel[i] = sprung ? sollZ[i] : lerp(S3.ziel[i], sollZ[i], .1); }
    const k = S3.kam; k.auge = S3.auge; k.ziel = S3.ziel; k.mitte = [s.x, 0, s.y];
    zeichne3D(S3.w, k, () => himmel(70, s.t), () => {
      Teile3D.draw(k);
      for (const p of PFEILE) if (!p.weg) {
        const [x, y, sicht] = D3.projiziere(k, p.x, 14 + Math.sin(s.t * 4) * 1.5, p.y);
        if (!sicht || x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
        R(x - 5, y - 4, 11, 9, '#000'); R(x - 4, y - 3, 9, 7, P.cyan); R(x - 1, y - 6, 3, 3, '#000'); PX(x, y - 5, P.cyan); R(x - 2, y - 1, 5, 1, P.blau);
      }
      const [dx, dy, ds] = D3.projiziere(k, 225, 34, 25);
      if (ds && dy > 0) { R(dx - 9, dy - 7, 18, 14, '#000'); R(dx - 8, dy - 6, 16, 12, '#1b3f73'); if (s.anzeige) T('6', dx, dy - 4, '#ffffff', 2, 'c'); else T('-', dx, dy - 2, '#5f87b8', 1, 'c'); }
      if (G && G.pfadIdx > 0 && !sicher(s.x, s.y) && G.y < s.y) { const [bx, by, bs] = D3.projiziere(k, BUCHT.x0 + 14, 12, (BUCHT.y0 + BUCHT.y1) / 2); if (bs) schild('AUSWEICHE', bx, by - 10, Math.floor(s.t * 3) % 2 ? P.gelb : P.nacht, Math.floor(s.t * 3) % 2 ? '#000' : P.gelb); }
      tacho();
      if (s.phase === 'rueck' || (s.phase === 'kippen' && !s.leer)) rueckkamera();
      if (s.phase === 'kippen') { R(W - 64, 6, 58, 16, '#000'); R(W - 62, 8, 54, 12, P.nacht); T('AMPEL', W - 58, 12, P.kalk); kreis(W - 14, 14, 4, s.ampel === 'rot' ? '#ff3a2a' : '#5fff5a'); balken(W - 62, 26, 54, 5, s.kipp, s.leer ? '#5fd35a' : P.gelb); }
    });
  }
  return {
    _s: s,
    eigeneTeilchen: true,
    uebernahmeText: 'Lass mich mal ran, den Rest fahre ich. Schau zu, wie es geht.',
    async uebernahme() { s.x = END.x; s.y = ANSCHLAG_Y + 15; s.h = Math.PI; s.v = 0; s.leer = true; s.anzeige = true; s.phase = 'kippen'; s.abstand = 0; s.kamY = 0; },
    aufraeumen() { motor.stop(); },
    async ablauf() {
      if (api.def.frei) {
        s.gurt = true; s.phase = 'fahren'; api.joystick(true);
        api.knoepfe([{ key: 'q', label: 'Zum Werksplan', taste: 'Q' }]);
        api.aufgabe('Freie Fahrt: W gibt Gas, S bremst und fährt rückwärts, A und D lenken. Mit Q geht es zurück zum Werksplan.', 'Freie Fahrt: Zieh links für Gas und Lenkung. „Zum Werksplan“ bringt Dich zurück.');
        api.kurz('Freie Fahrt! Keine Aufgabe, keine Uhr. Fahr einfach mal eine Runde durch den Laybruch.', 'bernd');
        await api.bis(() => In.press('q'));
        Plan.starten(); return;
      }
      await api.sag('Das ist der SKW: 110 Tonnen, voll beladen. Ab ans Steuer!', { mehr: 'Das ist unser SKW, ein Muldenkipper. Voll beladen wiegt er rund 110 Tonnen. Im echten Werk fährt ihn nur, wer 18 ist und eingewiesen wurde. Hier im Spiel darfst Du ans Steuer, und ich sitze neben Dir.',  npc: 'bernd' });
      await api.sag('Rampe hoch, rückwärts an die Kippstelle, abkippen.', { mehr: 'Du fährst ihn die Rampe hoch bis zur Kippstelle. Dort setzt Du rückwärts an und kippst die Ladung in den Brecher.' });
      api.knoepfe([{ key: 'e', label: 'Gurt', taste: 'E', cls: 'gelb' }]);
      api.aufgabe('Leg zuerst den Gurt an. Drück dafür die Taste E.', 'Leg zuerst den Gurt an. Tipp dafür unten rechts auf Gurt.', 'Ohne Gurt geht es nicht los.');
      await api.bis(() => s.gurt);
      api.knoepfe([]); api.joystick(true); s.phase = 'fahren';
      api.aufgabe('Halte die Taste W gedrückt, dann fährt der SKW los.', 'Leg den Daumen links auf den Bildschirm und schieb ihn nach oben. Dann fährt der SKW los.', 'Halte W gedrückt und tipp nicht nur kurz. Der SKW ist schwer und kommt langsam in Fahrt.');
      s.gestartetY = s.y;
      await api.bis(() => s.gestartetY - s.y > 30);
      api.aufgabe('Mit A und D lenkst Du. Folge damit den blauen Pfeilen über der Strecke.', 'Schieb den Daumen nach links oder rechts, dann lenkst Du. Folge damit den blauen Pfeilen über der Strecke.', 'Jeder blaue Pfeil verschwindet, sobald Du an ihm bist.');
      await api.bis(() => s.gelenkt && PFEILE.filter(p => p.weg).length >= 2);
      api.aufgabe('Mit S bremst Du. Bremse jetzt einmal, bis der SKW steht.', 'Zieh den Daumen nach unten, dann bremst Du. Bremse jetzt einmal, bis der SKW steht.', 'Halte S gedrückt, bis der SKW steht.');
      const pfeileVorher = PFEILE.filter(p => p.weg).length;
      await api.bis(() => (s.gebremst && Math.abs(s.v) < .5) || PFEILE.filter(p => p.weg).length >= pfeileVorher + 4);
      api.aufgabe('Bleib unter dem Tempolimit von 15 km/h, denn mit 110 Tonnen wird der Bremsweg lang. Folge den blauen Pfeilen nach oben.', 'Bleib unter dem Tempolimit von 15 km/h. Folge den blauen Pfeilen nach oben.');
      api.fortschritt(.2);
      await api.bis(() => s.y < BUCHT.y1 + 150);
      s.gegen = { fort: 0, x: 190, y: 160, h: Math.PI, pfadIdx: PFAD.length - 1, wartet: false };
      Snd.hupe(.5);
      api.kurz('Achtung, ein Leerer kommt Dir entgegen. Fahr in die markierte Ausweiche und warte dort, bis er vorbei ist.');
      api.aufgabe('Fahr in die gelb markierte Ausweiche rechts und warte dort, bis der leere SKW vorbei ist.', null, 'Die Ausweiche ist die Bucht rechts neben der Strecke mit der gelben Markierung.');
      await api.bis(() => s.gegen && s.gegen.y > BUCHT.y1 + 40);
      api.fortschritt(.45);
      await api.sag('Strecke frei! Gib Gas, ich lenke Dich raus.', { mehr: 'Gut gewartet, jetzt ist die Strecke frei. Aus der engen Bucht lenke ich Dich raus, Du gibst nur Gas.' });
      s.auto = 'raus'; api.aufgabe('Gib Gas mit W, ich lenke Dich zurück auf die Strecke.', 'Schieb den Daumen nach oben, ich lenke Dich zurück auf die Strecke.');
      await api.bis(() => s.auto !== 'raus');
      api.aufgabe('Folge den blauen Pfeilen bis zur Kippstelle. Bleib unter 15 km/h.', null);
      await api.bis(() => s.y < KURVE[0][1] + 8);
      s.phase = 'kurve'; s.auto = 'kurve'; s.kurveT = 0;
      await api.sag('Kippstelle voraus! Du gibst Gas und bremst.', { mehr: 'Da vorn ist die Kippstelle. Bis vor den Anschlag lenke ich, Du gibst nur Gas und bremst.' });
      api.aufgabe('Halte W gedrückt. Ich lenke Dich in die Kurve vor dem Anschlag.', 'Schieb den Daumen nach oben. Ich lenke Dich in die Kurve vor dem Anschlag.', 'Halte W gedrückt, bis der SKW in der Kurve anhält.');
      await api.bis(() => s.kurveT >= 1);
      api.fortschritt(.7);
      s.phase = 'rueck'; s.v = 0;
      await api.sag('Rückwärts an den Anschlag. Die Kamera unten rechts hilft.', { mehr: 'Jetzt geht es rückwärts an den Anschlag. Dabei hilft Dir die Rückfahrkamera unten rechts. Ihr Bild zeigt, wie weit es noch ist.' });
      api.aufgabe('Halte S gedrückt, dann rollst Du rückwärts. Unter einem Meter lässt Du los.', 'Zieh den Daumen nach unten, dann rollst Du rückwärts. Unter einem Meter lässt Du los.', 'Fahr ruhig ein Stück weiter zurück. Erst unter einem Meter bist Du nah genug am Anschlag.');
      await api.bis(() => s.abstand < 1 && Math.abs(s.v) < .3);
      api.joystick(false); s.phase = 'kippen'; s.ampelT = s.t;
      api.knoepfe([{ key: 'e', label: 'Kippen', taste: 'E (halten)', cls: 'gelb' }]);
      await api.sag('Bei Rot warten, bei Grün kippen.', { mehr: 'Die Ampel am Brecher zeigt Dir, wann Du kippen darfst. Bei Rot wartest Du, erst bei Grün geht es los.' });
      s.ampelT = s.t;
      api.aufgabe('Sobald die Ampel grün zeigt, hältst Du die Taste E gedrückt. Dann hebt sich die Mulde, und die Ladung rutscht hinaus.', 'Sobald die Ampel grün zeigt, hältst Du den Knopf Kippen gedrückt. Dann hebt sich die Mulde, und die Ladung rutscht hinaus.');
      await api.bis(() => s.leer);
      api.aufgabe('Die Mulde ist leer. Lass E los, dann geht sie wieder runter.', 'Die Mulde ist leer. Lass Kippen los, dann geht sie wieder runter.');
      await api.bis(() => s.kipp <= 0.01);
      api.knoepfe([]); UI.aufgabe(null); s.anzeige = true; Snd.stempel(); api.fortschritt(1);
      await api.sag('Die 6 leuchtet! Dein Code-Teil.', { mehr: 'Auf der Anzeige an der Kippstelle leuchtet Dein Code-Teil: die 6. Sauber gefahren!' });
      api.fertig({ geschafft: true, qualitaet: clamp(1 - api.rt.fehler * .1, .15, 1) });
    },
    update(dt, tot) {
      s.t += dt;
      if (s.gegen) { // Gegenverkehr fährt den Pfad herunter
        const G = s.gegen; if (G.pfadIdx > 0) {
          const [tx, ty] = PFAD[G.pfadIdx - 1], dx = tx - G.x, dy = ty - G.y, d = Math.hypot(dx, dy);
          const nah = Math.hypot(G.x - s.x, G.y - s.y), blockiert = nah < 46 && !sicher(s.x, s.y);
          if (blockiert && !G.gemeldet) { G.gemeldet = true; api.fehler('Hier ist es eng, und gegen 110 Tonnen gewinnt keiner. Ich setze Dich zurück in die Ausweiche.'); s.x = (BUCHT.x0 + BUCHT.x1) / 2 - 6; s.y = (BUCHT.y0 + BUCHT.y1) / 2; s.h = 0; s.v = 0; }
          const sp = blockiert ? 0 : 20;
          if (d < 2) G.pfadIdx--; else { G.x += dx / d * sp * dt; G.y += dy / d * sp * dt; G.h = Math.atan2(dy, dx) + Math.PI / 2; }
        }
      }
      if (tot) { motor.setze(0, .02); return; }
      if (s.phase === 'start') { if (In.press('e')) { s.gurt = true; Snd.ton(500, .05); Snd.ton(800, .06, 'square', .05, null, .06); } return; }
      const a = In.achse();
      if (s.phase === 'fahren') {
        if (In.press('e') && !s.gurt) s.gurt = true;
        if (a.x !== 0) s.gelenkt = true;
        let gas = a.y < -.2 ? -a.y : 0, bremse = a.y > .2 ? a.y : 0;
        if (s.auto === 'raus') { // zurück auf Strecke, geskriptet
          if (!s.raus) s.raus = { k: [[s.x, s.y], [s.x, s.y - 26], [262, s.y - 22], [262, BUCHT.y0 - 34]], t: 0 };
          if (gas > 0) s.raus.t = Math.min(1, s.raus.t + gas * dt * .35);
          const [p0, p1, p2, p3] = s.raus.k, u = 1 - s.raus.t, tt = s.raus.t, bx = (i) => u * u * u * p0[i] + 3 * u * u * tt * p1[i] + 3 * u * tt * tt * p2[i] + tt * tt * tt * p3[i];
          const nx2 = bx(0), ny2 = bx(1); if (Math.hypot(nx2 - s.x, ny2 - s.y) > .01) s.h = Math.atan2(nx2 - s.x, -(ny2 - s.y));
          s.x = nx2; s.y = ny2; s.v = gas * 12;
          if (s.raus.t >= 1) { s.auto = null; s.h = 0; }
          s.kamY = clamp(s.y - H * .62, 0, WELT_H - H); motor.setze(gas * .5, .06);
          return;
        }
        // Einspurmodell mit Lenkträgheit und Masse
        const lenkSoll = a.x * .5 * (1 - clamp(Math.abs(s.v) / 70, 0, .45));
        s.lenk += (lenkSoll - s.lenk) * (1 - Math.exp(-dt * 3.2));
        let acc = 0;
        if (gas > 0) acc = gas * 13 * (1 - clamp(s.v / 38, 0, 1));
        else if (bremse > 0) { if (s.v > .4) { acc = -bremse * 24; s.gebremst = true; } else acc = s.v > -8 ? -bremse * 6 : 0; }
        acc -= s.v * .16 + (Math.abs(s.v) > .2 && gas === 0 ? Math.sign(s.v) * .8 : 0);
        const vAlt = s.v; s.v += acc * dt;
        if (bremse > 0 && vAlt > 0 && s.v < 0 && vAlt > .4) s.v = 0;
        if (gas === 0 && bremse === 0 && Math.abs(s.v) < .25) s.v = 0;
        const gier = s.v / 17 * Math.tan(s.lenk);
        s.h += gier * dt;
        s.nick += (clamp(-acc * .011, -.07, .07) - s.nick) * (1 - Math.exp(-dt * 6));
        s.roll += (clamp(gier * s.v * .006, -.08, .08) - s.roll) * (1 - Math.exp(-dt * 5));
        let nx = s.x + Math.sin(s.h) * s.v * dt, ny = s.y - Math.cos(s.h) * s.v * dt;
        const ab = abstandPfad(nx, ny);
        const befahrbar = (x, y) => abstandPfad(x, y).d <= BREIT - 7 || inBucht(x, y);
        if (!befahrbar(nx, ny)) {
          if (s.t - s.wallT > 4 && Math.abs(s.v) > 6) { s.wallT = s.t; api.fehler(Math.abs(s.v) > 22 ? 'Da sind Steine runtergefallen. Die liegen jetzt auf der Rampe, und der Nächste fährt sich daran die Reifen kaputt.' : 'Der Wall ist da, damit Du nicht abstürzt. Zum Anlehnen ist er nicht gedacht.'); Snd.rumpeln(.4); s.ruck = .35; }
          // am Wall entlang rutschen statt hängen bleiben
          const gx = abstandPfad(nx + 1, ny).d - abstandPfad(nx - 1, ny).d, gy = abstandPfad(nx, ny + 1).d - abstandPfad(nx, ny - 1).d, gl2 = Math.hypot(gx, gy) || 1;
          let mx = nx - s.x, my = ny - s.y; const d0 = (mx * gx + my * gy) / gl2; if (d0 > 0) { mx -= gx / gl2 * d0; my -= gy / gl2 * d0; }
          if (befahrbar(s.x + mx, s.y + my)) { nx = s.x + mx; ny = s.y + my; s.v *= Math.pow(.25, dt); for (let i = 0; i < 2; i++) Teile3D.staub(nx, 2, ny, 1, '#cbbfa8', 3); }
          else { nx = s.x; ny = s.y; s.v *= -.12; }
          if (Math.abs(s.v) < 1 && s.t - (s.festT || 0) > 6) { s.festT = s.t; api.kurz(IST_TOUCH ? 'Du hängst am Wall. Zieh den Daumen nach unten, dann setzt Du zurück.' : 'Du hängst am Wall. Halte S gedrückt, dann setzt Du zurück.'); }
        }
        // Staub hinter den Hinterrädern
        if (Math.abs(s.v) > 4 && Math.random() < Math.abs(s.v) / 40 + (bremse > 0 ? .4 : 0)) { const bx2 = nx - Math.sin(s.h) * 10, bz2 = ny + Math.cos(s.h) * 10; for (const q of [-7, 7]) Teile3D.staub(bx2 + Math.cos(s.h) * q, 1, bz2 + Math.sin(s.h) * q, 1, '#d6ccb8', 2.5); }
        s.x = nx; s.y = ny;
        if (ab.fort < s.letzterFort - 40 && s.v > 3) { s.falschT += dt; if (s.falschT > 1.5) { s.falschT = -6; api.kurz('Du fährst in die falsche Richtung. Die Kippstelle liegt oben am Werk.'); } } else s.falschT = Math.max(0, s.falschT);
        s.letzterFort = Math.max(s.letzterFort, ab.fort);
        if (kmh() > LIMIT + 1) { s.tempoT += dt; if (s.tempoT > 1.2 && s.t - s.tempoWarnT > 7) { s.tempoWarnT = s.t; api.fehler('Etwas langsamer. Mit 110 Tonnen wird der Bremsweg richtig lang.'); } } else s.tempoT = 0;
        for (const p of PFEILE) if (!p.weg && Math.hypot(p.x - s.x, p.y - s.y) < 26) { p.weg = true; Snd.tick(); }
      }
      if (s.phase === 'kurve') {
        const gas = a.y < -.2 ? -a.y : 0;
        if (gas > 0) s.kurveT = Math.min(1, s.kurveT + gas * dt * .28);
        const [x1, y1] = bez(s.kurveT), [x2, y2] = bez(Math.min(1, s.kurveT + .01));
        if (s.kurveT < .995) { const neu = Math.atan2(x2 - x1, -(y2 - y1)); s.h = neu; }
        else s.h = Math.PI;
        s.v = gas * 14; s.x = x1; s.y = y1;
      }
      if (s.phase === 'rueck') {
        if (a.y > .2) s.v = Math.max(-14, s.v - a.y * 10 * dt); else s.v = Math.min(0, s.v + 22 * dt);
        if (a.y < -.2) s.v = 0;
        s.y += s.v * dt; s.h = Math.PI;
        const heck = s.y - 14; s.abstand = (heck - ANSCHLAG_Y) / PX_M;
        if (s.abstand <= 0) { s.y = ANSCHLAG_Y + 14; if (s.v < -6) { api.fehler('Sanft an den Anschlag, nicht dagegen. Der Wall soll Dich halten und nicht umfallen.'); Snd.rumpeln(.5); s.schuett = .5; } s.v = 0; s.abstand = 0; }
        if (s.abstand < 1 && s.v < -.3 && !s.piepT) { s.piepT = 1; Snd.piep(3); } else if (s.abstand > 1) s.piepT = 0;
      }
      if (s.phase === 'kippen') {
        if (s.ampel === 'rot' && s.t - s.ampelT > 3.5) { s.ampel = 'gruen'; Snd.piep(1); }
        if (In.down('e')) {
          if (s.ampel === 'rot') { if (!s.rotGesagt) { s.rotGesagt = true; api.fehler('Stopp, die Ampel zeigt noch Rot. Gekippt wird erst bei Grün.'); } }
          else if (!s.leer) { s.kipp = Math.min(1, s.kipp + dt * .45); if (s.kipp > .45) { if (Math.random() < .9) Teile3D.brocken(s.x + rnd(-6, 6), 10 + rnd(0, 4), s.y - 16, rnd(-4, 4), rnd(0, 6), -rnd(10, 22), -16, ['#e6e1d3', '#d2ccbc', '#c8c2b0'][ri(0, 2)]); if (Math.random() < .3) Teile3D.staub(s.x, 4, s.y - 22, 2, '#e4ddd0', 4); if (Math.random() < .2) Snd.rumpeln(.3); } if (s.kipp >= 1) { s.leer = true; Snd.ok(); } }
        } else if (s.leer || s.kipp > 0) { if (!s.leer && s.kipp > 0 && !s.halbGesagt) { s.halbGesagt = true; api.kurz('Halt die Taste gedrückt, bis die Mulde ganz leer ist.'); } if (s.leer) s.kipp = Math.max(0, s.kipp - dt * .6); }
      }
      Teile3D.update(dt);
      s.rad += s.v * dt * .3;
      motor.setze(clamp(Math.abs(s.v) / 30 + (s.kipp > 0 && s.kipp < 1 ? .5 : 0), 0, 1), .06);
      s.kamY = clamp(s.y - H * .62, 0, WELT_H - H);
    },
    draw() {
      if (D3.laeuft) { draw3d(); return; }
      const ky = Math.round(s.kamY);
      g.drawImage(welt, 0, ky, W, H, 0, 0, W, H);
      g.save(); g.translate(0, -ky);
      if (s.schuett > 0) { g.translate(rnd(-2, 2), 0); s.schuett -= 1 / 60; }
      for (const p of PFEILE) if (!p.weg) { g.save(); g.translate(p.x, p.y - 30 + Math.sin(s.t * 4) * 2); g.rotate(p.w + Math.PI); g.fillStyle = '#000'; g.fillRect(-1, -6, 8, 13); g.fillStyle = P.cyan; g.beginPath(); g.moveTo(-6, 0); g.lineTo(3, -6); g.lineTo(3, 6); g.fill(); g.fillRect(3, -2, 5, 4); g.restore(); }
      ampelZeichnen(310, 20);
      R(210, 6, 30, 22, '#000'); R(212, 8, 26, 18, '#0b1a12'); if (s.anzeige) T('6', 225, 10, '#5fd35a', 3, 'c'); else T('--', 225, 14, '#2f5a2f', 1, 'c');
      if (s.gegen && s.gegen.pfadIdx > 0) lkw(s.gegen.x, s.gegen.y, s.gegen.h, P.kat, false);
      lkw(s.x, s.y, s.h, P.kat, true, s.kipp);
      if (s.gegen && s.gegen.pfadIdx > 0 && !sicher(s.x, s.y) && s.gegen.y < s.y) { rahmen(BUCHT.x0 - 28, BUCHT.y0, BUCHT.x1 - BUCHT.x0 + 26, BUCHT.y1 - BUCHT.y0, Math.floor(s.t * 3) % 2 ? P.gelb : '#000'); }
      Teilchen.draw();
      g.restore();
      tacho();
      if (s.phase === 'rueck' || (s.phase === 'kippen' && !s.leer)) rueckkamera();
      if (s.phase === 'kippen') { R(W - 64, 6, 58, 16, '#000'); R(W - 62, 8, 54, 12, P.nacht); T('AMPEL', W - 58, 12, P.kalk); kreis(W - 14, 14, 4, s.ampel === 'rot' ? '#ff3a2a' : '#5fff5a'); balken(W - 62, 26, 54, 5, s.kipp, s.leer ? '#5fd35a' : P.gelb); }
    }
  };
};
