/* ---------- Szene: Canvas, Werkskarten, Fahrzeuge, Effekte ---------- */
const LW = 390, KH = 210, CH = 266, CG = 12, SH = 186, CW = LW - 16;
const cv = $('#welt'), g = cv.getContext('2d');
let DPR = 1, SK = 1, VH = 600, scrollY = 0, vy = 0, TT = 0, SHAKE = 0, BLITZ = 0;
const BG = new Map(), RT = {}, PT = [], FX = [], HIT = [];
function cacheLeeren() { BG.clear(); }
function groesse() { const b = $('#buehne'); DPR = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(b.clientWidth * DPR); cv.height = Math.round(b.clientHeight * DPR); cv.style.width = b.clientWidth + 'px'; cv.style.height = b.clientHeight + 'px'; SK = cv.width / LW; VH = cv.height / SK; cacheLeeren(); }
const kartenY = i => KH + i * (CH + CG);
const gesamtH = () => kartenY(W().n.length) + 70;
const T = () => texturen(WD().R);
const tag = () => window.__tag != null ? window.__tag : (Date.now() / 1000 / 1440) % 1;        // 24 Minuten = ein Tag im Spiel
function nachtWert() { const p = tag(), h = p * 24; if (h > 6.5 && h < 18.5) return 0; if (h >= 18.5 && h < 20) return (h - 18.5) / 1.5; if (h > 5 && h <= 6.5) return 1 - (h - 5) / 1.5; return 1; }
const WINTER = [11, 0].includes(new Date().getMonth());
const ARC = 7;
function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function txt(s, x, y, gr = 12, f = '#fff', al = 'left', fett = true, schatten = true) { g.font = `${fett ? 700 : 500} ${gr}px "Barlow Condensed",system-ui,sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; if (schatten) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(s, x + 1, y + 1.2); } g.fillStyle = f; g.fillText(s, x, y); }

/* ======== Hintergründe (einmal pro Werk gezeichnet und zwischengespeichert) ======== */
function bgGrund(c, R, Tx, hor, seed) {
  himmel(c, CW, hor + 20, R); wolken(c, CW, hor, seed);
  const mix = (a, b, k) => a.map((v, i) => Math.round(v * (1 - k) + b * k));
  huegel(c, CW, hor - 26, 30, `rgb(${mix(R.boden, 190, .55).join(',')})`, seed + 1, .6); huegel(c, CW, hor - 14, 22, `rgb(${mix(R.boden, 150, .3).join(',')})`, seed + 2, .5);
  baeume(c, 0, CW, hor - 2, 30, seed + 3, .9, .8);
  c.fillStyle = `rgb(${R.fels.map(v => v * .78 | 0).join(',')})`; c.fillRect(0, hor, CW, SH - hor); muster(c, Tx.kies, 0, hor, CW, SH - hor, .85);
  const gr = c.createLinearGradient(0, hor, 0, SH); gr.addColorStop(0, 'rgba(225,235,245,.35)'); gr.addColorStop(.25, 'rgba(255,255,255,.05)'); gr.addColorStop(1, 'rgba(40,30,20,.32)'); c.fillStyle = gr; c.fillRect(0, hor, CW, SH - hor);
  c.strokeStyle = 'rgba(60,50,40,.18)'; c.lineWidth = 1; const r = zufall(seed + 5); for (let k = 0; k < 7; k++) { const y = hor + 20 + r() * (SH - hor - 24); c.beginPath(); c.moveTo(-10, y); c.bezierCurveTo(CW * .3, y + (r() - .5) * 10, CW * .6, y + (r() - .5) * 10, CW + 10, y + (r() - .5) * 8); c.stroke(); }
}
function bgBruch(c, R, Tx) {
  himmel(c, CW, 50, R); wolken(c, CW, 34, 5); baeume(c, 0, CW, 34, 40, 7, .85, .9);
  const fw = felswand(Math.round(CW * SK * .6), Math.round(SH * SK * .6), R, 3);
  // Etagen (Sohlen) des Steinbruchs
  const E = [[30, 70], [68, 108], [106, 146]];
  E.forEach(([y0, y1], k) => {
    c.save(); c.beginPath(); c.moveTo(0, y0 + 4); for (let x = 0; x <= CW + 18; x += 18) c.lineTo(x, y0 + Math.sin(x * .07 + k) * 2.5); c.lineTo(CW + 18, y1); c.lineTo(0, y1); c.closePath(); c.clip();
    c.drawImage(fw, 0, k * 30, fw.width, fw.height * .45, 0, y0 - 4, CW, y1 - y0 + 8);
    const sg = c.createLinearGradient(0, y0, 0, y1); sg.addColorStop(0, 'rgba(255,250,235,.18)'); sg.addColorStop(1, 'rgba(0,0,0,.38)'); c.fillStyle = sg; c.fillRect(0, y0 - 4, CW, y1 - y0 + 8); c.restore();
    c.save(); muster(c, Tx.kies, 0, y1 - 6, CW, 7); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, y1 - 6, CW, 2); c.restore();
  });
  muster(c, Tx.kies, 0, 146, CW, SH - 146); const fg = c.createLinearGradient(0, 146, 0, SH); fg.addColorStop(0, 'rgba(0,0,0,.25)'); fg.addColorStop(1, 'rgba(0,0,0,.05)'); c.fillStyle = fg; c.fillRect(0, 146, CW, SH - 146);
  // Pfützen
  c.fillStyle = 'rgba(70,90,100,.45)'; c.beginPath(); c.ellipse(190, 178, 26, 3.5, 0, 0, ARC); c.fill(); c.fillStyle = 'rgba(200,220,235,.25)'; c.beginPath(); c.ellipse(186, 177, 14, 1.4, 0, 0, ARC); c.fill();
  // Serpentinen-Rampe hoch zum Brecher
  for (let k = 1; k < PFAD_BRUCH.length; k++) { const [x0, y0] = PFAD_BRUCH[k - 1], [x1, y1] = PFAD_BRUCH[k]; if (y0 === y1) continue;
    c.save(); c.beginPath(); c.moveTo(x0 - 8, y0 + 2); c.lineTo(x1 + (x1 > x0 ? 8 : -8), y1 + 2); c.lineTo(x1 + (x1 > x0 ? 8 : -8), y1 - 9); c.lineTo(x0 - 8, y0 - 9); c.closePath(); c.clip();
    c.fillStyle = `rgb(${R.fels.map(v => v * .85 | 0).join(',')})`; c.fillRect(0, 0, CW, SH); muster(c, Tx.kies, 0, 0, CW, SH, .7); c.fillStyle = 'rgba(255,245,225,.18)'; c.fillRect(0, 0, CW, SH); c.restore();
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 - 8, y0 + 2.5); c.lineTo(x1 + (x1 > x0 ? 8 : -8), y1 + 2.5); c.stroke();
    c.strokeStyle = 'rgba(120,100,80,.45)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0 - 8, y0 - 9); c.lineTo(x1 + (x1 > x0 ? 8 : -8), y1 - 9); c.stroke(); }
  // Haufwerk nach der Sprengung
  c.save(); c.beginPath(); c.moveTo(-4, 182); c.quadraticCurveTo(14, 118, 64, 182); c.closePath(); c.clip(); c.drawImage(fw, 40, 40, 120, 120, -4, 120, 70, 64); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-4, 120, 70, 64);
  const r = zufall(9); for (let k = 0; k < 26; k++) { const x = r() * 60, y = 140 + r() * 42, s = 2 + r() * 5; c.fillStyle = `rgba(${R.fels.map(v => v * (.7 + r() * .4) | 0).join(',')},1)`; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y - s * .2); c.lineTo(x + s * .6, y + s * .6); c.lineTo(x - s * .7, y + s * .4); c.closePath(); c.fill(); }
  c.restore();
  // Warnschild
  c.fillStyle = '#333'; c.fillRect(300, 150, 2, 22); c.fillStyle = '#ffd21f'; c.beginPath(); c.moveTo(301, 140); c.lineTo(310, 154); c.lineTo(292, 154); c.closePath(); c.fill(); c.fillStyle = '#000'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('!', 301, 152);
}
function stahlgeruest(c, x, y, w, h, farbe = '#5d6670') { c.strokeStyle = farbe; c.lineWidth = 2; c.strokeRect(x, y, w, h); c.lineWidth = 1; const n = Math.max(1, Math.round(h / 22)); for (let k = 0; k < n; k++) { const yy = y + k * h / n; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy + h / n); c.moveTo(x + w, yy); c.lineTo(x, yy + h / n); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); } }
function gelaender(c, x, y, w) { c.strokeStyle = '#ffd21f'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + w, y - 6); c.stroke(); for (let k = 0; k <= w; k += 6) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + k, y - 6); c.stroke(); } }
function bgBrecher(c, R, Tx) {
  bgGrund(c, R, Tx, 96, 21);
  const fw = felswand(Math.round(160 * SK * .6), Math.round(80 * SK * .6), R, 8); c.save(); c.beginPath(); c.moveTo(0, 112); c.lineTo(0, 52); c.quadraticCurveTo(40, 34, 90, 58); c.quadraticCurveTo(130, 76, 160, 112); c.closePath(); c.clip(); c.drawImage(fw, 0, 34, 160, 80); const hg = c.createLinearGradient(0, 40, 0, 112); hg.addColorStop(0, 'rgba(255,250,235,.15)'); hg.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = hg; c.fillRect(0, 34, 160, 80); c.restore(); baeume(c, 0, 90, 52, 8, 22, .85, .8);
  halde(c, 8, 182, 140, 54, Tx); schatten(c, 200, 180, 90, 8, .4);
  stahlgeruest(c, 160, 62, 82, 112); // Gerüst
  // Aufgabetrichter
  c.save(); c.beginPath(); c.moveTo(148, 32); c.lineTo(256, 32); c.lineTo(232, 66); c.lineTo(172, 66); c.closePath(); c.clip(); muster(c, Tx.blech, 140, 30, 120, 40); c.fillStyle = 'rgba(40,60,80,.35)'; c.fillRect(140, 30, 120, 40); muster(c, Tx.rost, 140, 30, 120, 40, .9); c.restore();
  c.strokeStyle = '#2a3138'; c.lineWidth = 2; c.beginPath(); c.moveTo(148, 32); c.lineTo(256, 32); c.stroke();
  // Brechergehäuse
  quader(c, 168, 72, 66, 50, [74, 92, 112], 10); muster(c, Tx.rost, 168, 72, 66, 50, .5);
  c.fillStyle = '#ffd21f'; for (let k = 0; k < 6; k++) { c.fillRect(168 + k * 11, 118, 6, 4); } c.fillStyle = '#222'; for (let k = 0; k < 6; k++) c.fillRect(174 + k * 11, 118, 5, 4);
  for (let k = 0; k < 5; k++) for (let q = 0; q < 3; q++) { c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(174 + k * 13, 78 + q * 15, 1.1, 0, ARC); c.fill(); }
  gelaender(c, 160, 62, 90); // Bühne
  // Schaltwarte
  quader(c, 282, 120, 44, 30, [226, 222, 210], 6); c.fillStyle = '#7fb8da'; c.fillRect(288, 126, 32, 10); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(288, 126, 12, 10); c.fillStyle = '#4a4a4a'; c.fillRect(286, 150, 36, 3);
  // Abzugsband nach unten
  c.strokeStyle = '#3a4048'; c.lineWidth = 6; c.beginPath(); c.moveTo(222, 140); c.lineTo(CW + 4, 182); c.stroke(); c.strokeStyle = '#1b1e22'; c.lineWidth = 2; c.beginPath(); c.moveTo(222, 137); c.lineTo(CW + 4, 179); c.stroke();
  for (let x = 236; x < CW; x += 26) { const y = 140 + (x - 222) / (CW - 218) * 42; c.strokeStyle = '#555'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x - 4, SH); c.moveTo(x, y + 2); c.lineTo(x + 4, SH); c.stroke(); }
}
function bgSieb(c, R, Tx) {
  bgGrund(c, R, Tx, 92, 31);
  const farben = ['rgb(255,246,226)', 'rgb(215,205,190)', 'rgb(160,150,140)'];
  [[18, 120, 40], [134, 110, 34], [256, 112, 38]].forEach(([x, w, h], k) => { schatten(c, x + w / 2, 182, w * .55, 6); halde(c, x, 182, w, h, Tx, farben[k]); });
  stahlgeruest(c, 150, 66, 76, 64);
  // Siebhaus
  c.save(); rrC(c, 140, 22, 96, 48, 3); c.clip(); muster(c, Tx.blech, 140, 22, 96, 48); c.fillStyle = 'rgba(30,90,140,.35)'; c.fillRect(140, 22, 96, 48); c.restore();
  c.fillStyle = '#2e3a46'; c.fillRect(136, 18, 104, 6); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(150, 34, 16, 8); c.fillRect(178, 34, 16, 8); c.fillRect(206, 34, 16, 8);
  // Bänder zu den Halden
  const band = (x0, y0, x1, y1) => { c.strokeStyle = '#3a4048'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = '#191c20'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y0 - 2); c.lineTo(x1, y1 - 2); c.stroke(); };
  band(150, 72, 78, 132); band(188, 74, 188, 70); band(226, 72, 298, 132);
}
function rrC(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function bgBand(c, R, Tx) {
  bgGrund(c, R, Tx, 100, 41);
  // Rundlager (Kuppel)
  const dg = c.createRadialGradient(292, 120, 10, 300, 150, 80); dg.addColorStop(0, '#f2f0ea'); dg.addColorStop(.7, '#bdbab2'); dg.addColorStop(1, '#8a877f'); c.fillStyle = dg; c.beginPath(); c.ellipse(300, 176, 70, 64, 0, Math.PI, 0); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.12)'; for (let k = -3; k <= 3; k++) { c.beginPath(); c.ellipse(300, 176, Math.abs(k) * 20 + 1, 64, 0, Math.PI, 0); c.stroke(); }
  muster(c, Tx.beton, 228, 172, 144, 10); halde(c, 8, 182, 110, 40, Tx);
  // Bandbrücke
  for (let k = 0; k < 7; k++) { const x = 30 + k * 40, y = 168 - k * 20; c.strokeStyle = '#4b535c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 6, 184); c.lineTo(x, y + 4); c.lineTo(x + 6, 184); c.stroke(); c.lineWidth = 1; c.beginPath(); c.moveTo(x - 4, 178); c.lineTo(x + 4, 178); c.stroke(); }
  c.strokeStyle = '#5c646d'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 176); c.lineTo(300, 26); c.stroke(); c.strokeStyle = '#8d959e'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 171); c.lineTo(300, 21); c.stroke();
  c.strokeStyle = '#2f353b'; c.lineWidth = 1; for (let k = 0; k < 30; k++) { const x = k * 10; c.beginPath(); c.moveTo(x, 180 - x * .5); c.lineTo(x + 10, 172 - x * .5); c.stroke(); }
  // Antriebsstation oben
  quader(c, 292, 14, 34, 22, [200, 60, 40], 6); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(298, 19, 8, 5);
}
function kalkofen(c, x, Tx, hoehe) {
  const y0 = SH - 12 - hoehe;
  zylinder(c, x, y0, 44, hoehe, [128, 136, 146]); muster(c, Tx.rost, x, y0, 44, hoehe, .55, 'multiply');
  for (let k = 1; k < 6; k++) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x - 3, y0 + k * hoehe / 6, 50, 2); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x - 3, y0 + k * hoehe / 6 + 2, 50, 1); }
  for (const yy of [y0 + hoehe * .33, y0 + hoehe * .66]) { c.fillStyle = '#3a3f44'; c.fillRect(x - 10, yy, 64, 3); gelaender(c, x - 10, yy, 64); }
  zylinder(c, x + 8, y0 - 24, 28, 26, [110, 116, 124]); zylinder(c, x + 15, y0 - 46, 12, 24, [96, 100, 106]); c.fillStyle = '#2a2a2a'; c.fillRect(x + 14, y0 - 48, 14, 3);
  // Treppe
  c.strokeStyle = '#ffd21f'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 8; k++) { const yy = SH - 12 - k * hoehe / 8; c.moveTo(x + 46, yy); c.lineTo(x + 56, yy - hoehe / 16); c.lineTo(x + 46, yy - hoehe / 8); } c.stroke();
  // Schrägaufzug
  c.strokeStyle = '#4a4f55'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 30, SH - 10); c.lineTo(x + 6, y0 - 10); c.stroke(); c.beginPath(); c.moveTo(x - 24, SH - 10); c.lineTo(x + 12, y0 - 10); c.stroke();
}
function ofenAnzahl(w, i) { return 1 + (w.n[i] >= 25) + (w.n[i] >= 100); }
function bgOfen(c, R, Tx, w, i) {
  bgGrund(c, R, Tx, 90, 51); const n = ofenAnzahl(w, i), H = [138, 126, 132];
  // Filteranlage und Kamin
  quader(c, 296, 92, 58, 80, [188, 186, 180], 8); muster(c, Tx.beton, 296, 92, 58, 80, .6, 'multiply'); zylinder(c, 330, 14, 12, 80, [200, 198, 192]); c.fillStyle = '#c33'; c.fillRect(330, 18, 12, 4); c.fillRect(330, 28, 12, 4);
  for (let k = 0; k < n; k++) kalkofen(c, 50 + k * 86, Tx, H[k]);
  c.strokeStyle = '#6c737a'; c.lineWidth = 4; c.beginPath(); c.moveTo(72, 30); c.lineTo(72, 20); c.lineTo(336, 20); c.stroke();
  muster(c, Tx.beton, 0, SH - 14, CW, 14, .9);
}
function bgLoesch(c, R, Tx) {
  bgGrund(c, R, Tx, 92, 61);
  c.save(); rrC(c, 20, 150, 120, 26, 3); c.clip(); muster(c, Tx.wasser, 20, 150, 120, 26); c.restore(); c.strokeStyle = '#9a9890'; c.lineWidth = 3; c.strokeRect(20, 150, 120, 26);
  zylinder(c, 170, 50, 46, 122, [214, 214, 208]); c.fillStyle = '#2f80c0'; c.fillRect(170, 70, 46, 8); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(193, 50, 23, 4, 0, 0, ARC); c.fill();
  // liegender Hydrator
  c.save(); c.translate(234, 120); const gr = c.createLinearGradient(0, -18, 0, 18); gr.addColorStop(0, '#8c949c'); gr.addColorStop(.3, '#d6dbe0'); gr.addColorStop(1, '#4e555c'); c.fillStyle = gr; c.fillRect(0, -18, 120, 36); c.restore();
  for (const x of [244, 286, 330]) { c.fillStyle = '#3d4247'; c.fillRect(x, 138, 6, 36); }
  c.strokeStyle = '#7d858d'; c.lineWidth = 5; c.beginPath(); c.moveTo(140, 160); c.lineTo(160, 160); c.lineTo(160, 90); c.lineTo(170, 90); c.moveTo(216, 100); c.lineTo(250, 100); c.lineTo(250, 102); c.stroke();
  zylinder(c, 300, 60, 14, 42, [180, 180, 176]);
}
function bgMuehle(c, R, Tx) {
  bgGrund(c, R, Tx, 88, 71);
  zylinder(c, 282, 30, 34, 142, [232, 232, 226]); zylinder(c, 322, 44, 34, 128, [226, 226, 220]); c.fillStyle = 'rgba(0,0,0,.18)'; for (const [x, y] of [[282, 30], [322, 44]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 17, y - 10); c.lineTo(x + 34, y); c.fill(); }
  // Halle
  c.save(); rrC(c, 14, 64, 254, 110, 2); c.clip(); muster(c, Tx.blech, 14, 64, 254, 110); c.fillStyle = 'rgba(30,110,70,.35)'; c.fillRect(14, 64, 254, 110); c.restore();
  c.fillStyle = '#26303a'; c.beginPath(); c.moveTo(8, 66); c.lineTo(141, 40); c.lineTo(274, 66); c.closePath(); c.fill();
  c.fillStyle = '#161a1e'; c.fillRect(36, 92, 170, 80); // offenes Tor
  const ig = c.createLinearGradient(0, 92, 0, 172); ig.addColorStop(0, 'rgba(255,220,160,.25)'); ig.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = ig; c.fillRect(36, 92, 170, 80);
  c.fillStyle = '#ffd21f'; c.fillRect(36, 92, 170, 3); muster(c, Tx.beton, 36, 168, 170, 6);
  quader(c, 220, 120, 34, 30, [46, 110, 170], 5);
}
function bgLabor(c, R, Tx) {
  bgGrund(c, R, Tx, 86, 81); muster(c, Tx.gras, 0, 150, CW, 36);
  quader(c, 60, 56, 220, 112, [222, 220, 214], 12); muster(c, Tx.beton, 60, 56, 220, 112, .5, 'multiply');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { const x = 70 + k * 30, y = 66 + r * 32, gg = c.createLinearGradient(x, y, x + 22, y + 20); gg.addColorStop(0, '#9fd0ee'); gg.addColorStop(.5, '#4e8db8'); gg.addColorStop(1, '#1d4a6c'); c.fillStyle = gg; c.fillRect(x, y, 22, 20); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x + 8, y); c.lineTo(x + 12, y); c.lineTo(x + 4, y + 20); c.fill(); }
  c.fillStyle = '#2b6aa8'; c.fillRect(150, 150, 40, 18); c.fillStyle = '#fff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('LABOR', 170, 162);
  c.fillStyle = '#777'; c.fillRect(310, 60, 2, 110); baeume(c, 300, 370, 170, 6, 83, 1, 1.4); baeume(c, 4, 50, 172, 4, 84, 1, 1.4);
}
function bgVerladung(c, R, Tx) {
  bgGrund(c, R, Tx, 80, 91);
  muster(c, Tx.asphalt, 0, 148, CW, 38); c.fillStyle = 'rgba(255,255,255,.7)'; for (let x = 0; x < CW; x += 26) c.fillRect(x, 168, 14, 2); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, 148, CW, 2);
  for (let k = 0; k < 3; k++) { const x = 50 + k * 92; c.fillStyle = '#4a5058'; c.fillRect(x + 4, 104, 4, 46); c.fillRect(x + 50, 104, 4, 46); zylinder(c, x, 20, 58, 86, [236, 236, 232]); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(x, 106); c.lineTo(x + 58, 106); c.lineTo(x + 34, 122); c.lineTo(x + 24, 122); c.fill(); c.fillStyle = '#c62f2f'; c.fillRect(x, 30, 58, 6); c.fillStyle = '#555'; c.fillRect(x + 27, 122, 4, 8); }
  quader(c, 0, 110, 36, 38, [200, 196, 186], 5); c.fillStyle = '#7fb8da'; c.fillRect(6, 118, 22, 10);
}
function bgBahn(c, R, Tx) {
  bgGrund(c, R, Tx, 90, 101);
  c.save(); c.beginPath(); c.moveTo(0, 150); c.lineTo(CW, 150); c.lineTo(CW, 178); c.lineTo(0, 178); c.closePath(); c.clip(); muster(c, Tx.kies, 0, 150, CW, 28); c.fillStyle = 'rgba(60,50,40,.25)'; c.fillRect(0, 150, CW, 28); c.restore();
  c.fillStyle = '#5a4630'; for (let x = 0; x < CW; x += 8) c.fillRect(x, 156, 5, 18); c.fillStyle = '#9aa0a6'; c.fillRect(0, 157, CW, 2); c.fillRect(0, 169, CW, 2);
  // Verladeturm über dem Gleis
  stahlgeruest(c, 150, 46, 14, 104); stahlgeruest(c, 226, 46, 14, 104); quader(c, 144, 30, 102, 30, [210, 140, 40], 8); c.fillStyle = '#333'; c.fillRect(188, 60, 14, 12);
}
const BGF = { bruch: bgBruch, brecher: bgBrecher, sieb: bgSieb, band: bgBand, ofen: bgOfen, loesch: bgLoesch, muehle: bgMuehle, labor: bgLabor, verladung: bgVerladung, bahn: bgBahn };
function bgKarte(w, i) {
  const a = anlId(w, i), key = `${w.key}|${i}|${a === 'ofen' ? ofenAnzahl(w, i) : 0}`; if (BG.has(key)) return BG.get(key);
  const c = leinwand(CW * SK, SH * SK), x = c.getContext('2d'); x.scale(SK, SK); BGF[a](x, WD(w).R, texturen(WD(w).R), w, i); licht(x); BG.set(key, c); return c;
}
function licht(c) { // Sonnenlicht von links oben + Vignette wie bei einem Foto
  const l = c.createLinearGradient(0, 0, CW, SH); l.addColorStop(0, 'rgba(255,236,200,.16)'); l.addColorStop(.5, 'rgba(255,236,200,0)'); l.addColorStop(1, 'rgba(10,20,40,.18)'); c.fillStyle = l; c.fillRect(0, 0, CW, SH);
  const v = c.createRadialGradient(CW / 2, SH * .45, SH * .4, CW / 2, SH * .5, CW * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.38)'); c.fillStyle = v; c.fillRect(0, 0, CW, SH);
}
function bgKopf() {
  const key = 'kopf|' + S.aktiv; if (BG.has(key)) return BG.get(key); const R = WD().R, Tx = T();
  const c = leinwand(LW * SK, KH * SK), x = c.getContext('2d'); x.scale(SK, SK);
  const gr = x.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, R.himmel[0]); gr.addColorStop(1, R.himmel[1]); x.fillStyle = gr; x.fillRect(0, 0, LW, KH);
  const mix = (a, b, k) => a.map(v => Math.round(v * (1 - k) + b * k));
  huegel(x, LW, 82, 40, `rgb(${mix(R.boden, 200, .6).join(',')})`, 3, .7); huegel(x, LW, 100, 34, `rgb(${mix(R.boden, 170, .35).join(',')})`, 4, .6);
  // Werkspanorama
  const fw = felswand(Math.round(140 * SK * .5), Math.round(50 * SK * .5), R, 2); x.save(); x.beginPath(); x.moveTo(0, 150); x.lineTo(0, 112); x.lineTo(40, 104); x.lineTo(90, 110); x.lineTo(130, 150); x.closePath(); x.clip(); x.drawImage(fw, 0, 100, 140, 52); x.restore();
  baeume(x, 120, LW, 132, 30, 5, .9, .9);
  for (const [px, h] of [[170, 46], [196, 52], [222, 40]]) zylinder(x, px, 148 - h, 16, h, [140, 146, 154]);
  zylinder(x, 260, 98, 22, 50, [232, 232, 226]); zylinder(x, 286, 104, 22, 44, [228, 228, 222]); zylinder(x, 246, 70, 6, 78, [210, 206, 200]);
  quader(x, 312, 120, 60, 28, [200, 196, 188], 6); x.fillStyle = '#7fb8da'; for (let k = 0; k < 4; k++) x.fillRect(318 + k * 13, 126, 9, 8);
  muster(x, Tx.gras, 0, 146, LW, 20); muster(x, Tx.asphalt, 0, 162, LW, 30); x.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < LW; k += 28) x.fillRect(k, 176, 16, 2); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 162, LW, 2);
  muster(x, Tx.gras, 0, 192, LW, 18);
  BG.set(key, c); return c;
}

/* ======== Fahrzeuge ======== */
function skw(x, y, a, voll, rich = 1, kipp = 0, gold = false) { // Muldenkipper
  g.save(); g.translate(x, y); g.rotate(a); g.scale(rich, 1);
  schattenG(0, 1, 20, 3);
  const k = gold ? ['#fff1a0', '#e8b400', '#9a6c00'] : ['#ffd84a', '#f0a800', '#8a5a00'];
  g.save(); g.translate(-15, -10); g.rotate(-kipp); // Mulde
  const mg = g.createLinearGradient(0, -10, 0, 4); mg.addColorStop(0, k[0]); mg.addColorStop(1, k[2]); g.fillStyle = mg; g.beginPath(); g.moveTo(-6, -9); g.lineTo(24, -9); g.lineTo(26, 3); g.lineTo(0, 3); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .6; for (let q = 2; q < 24; q += 5) { g.beginPath(); g.moveTo(q, -8); g.lineTo(q, 2); g.stroke(); }
  if (voll) { g.fillStyle = '#c9c0ad'; g.beginPath(); g.moveTo(-4, -9); g.quadraticCurveTo(8, -19, 22, -9); g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(4, -11, 2, 0, ARC); g.arc(12, -13, 2.4, 0, ARC); g.fill(); }
  g.restore();
  const bg = g.createLinearGradient(0, -12, 0, -2); bg.addColorStop(0, k[0]); bg.addColorStop(1, k[1]); g.fillStyle = bg; g.fillRect(-18, -8, 34, 6); g.fillRect(9, -18, 10, 12); // Rahmen, Kabine
  g.fillStyle = '#1c2a36'; g.fillRect(11, -16, 7, 6); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(11, -16, 2.5, 6);
  g.fillStyle = '#222'; g.fillRect(18, -6, 3, 2);
  for (const rx of [-11, 10]) { const rg = g.createRadialGradient(rx - 1, -3, 1, rx, -2, 7); rg.addColorStop(0, '#555'); rg.addColorStop(.45, '#2a2a2a'); rg.addColorStop(1, '#0d0d0d'); g.fillStyle = rg; g.beginPath(); g.arc(rx, -2, 6.6, 0, ARC); g.fill(); g.fillStyle = k[1]; g.beginPath(); g.arc(rx, -2, 2.4, 0, ARC); g.fill(); }
  g.restore();
}
function schattenG(x, y, rx, ry, a = .35) { const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x, y); g.scale(1, ry / rx); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, ARC); g.fill(); g.restore(); }
function bagger(x, y, phase, rich = 1) {
  g.save(); g.translate(x, y); g.scale(rich, 1); schattenG(0, 1, 22, 3);
  g.fillStyle = '#2a2a2a'; rr(-16, -7, 32, 7, 3.5); g.fill(); g.fillStyle = '#555'; for (let k = -12; k <= 12; k += 6) { g.beginPath(); g.arc(k, -3.5, 2, 0, ARC); g.fill(); }
  const ob = g.createLinearGradient(0, -20, 0, -7); ob.addColorStop(0, '#ffd84a'); ob.addColorStop(1, '#c98a00'); g.fillStyle = ob; g.fillRect(-14, -17, 22, 10); g.fillStyle = '#9a6a00'; g.fillRect(-18, -15, 6, 8); g.fillRect(0, -24, 9, 9);
  g.fillStyle = '#1c2a36'; g.fillRect(1.5, -22.5, 6, 6); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(1.5, -22.5, 2, 6);
  // Ausleger
  const a1 = -.9 + Math.sin(phase) * .25, a2 = 1.4 + Math.sin(phase + 1) * .45; g.translate(6, -16); g.rotate(a1); g.fillStyle = '#e6a400'; g.fillRect(0, -2.5, 26, 5); g.translate(26, 0); g.rotate(a2); g.fillStyle = '#d99a00'; g.fillRect(0, -2, 18, 4);
  g.translate(18, 0); g.rotate(.6 + Math.sin(phase + 2) * .5); g.fillStyle = '#5a5a5a'; g.beginPath(); g.moveTo(0, -4); g.lineTo(8, -3); g.lineTo(7, 5); g.lineTo(-2, 3); g.closePath(); g.fill();
  g.restore();
}
function radlader(x, y, phase, rich = 1, voll = false) {
  g.save(); g.translate(x, y); g.scale(rich, 1); schattenG(0, 1, 18, 2.6);
  const ob = g.createLinearGradient(0, -18, 0, -4); ob.addColorStop(0, '#ffd84a'); ob.addColorStop(1, '#c98a00'); g.fillStyle = ob; g.fillRect(-14, -12, 22, 7); g.fillRect(-12, -22, 10, 10);
  g.fillStyle = '#1c2a36'; g.fillRect(-11, -20.5, 8, 6);
  const hub = Math.sin(phase) * 3; g.strokeStyle = '#b07800'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(4, -10); g.lineTo(14, -6 - hub); g.stroke(); g.fillStyle = '#4c4c4c'; g.beginPath(); g.moveTo(12, -12 - hub); g.lineTo(21, -10 - hub); g.lineTo(20, -2 - hub); g.lineTo(12, -2 - hub); g.closePath(); g.fill();
  if (voll) { g.fillStyle = '#cfc6b2'; g.beginPath(); g.arc(16, -10 - hub, 4, Math.PI, 0); g.fill(); }
  for (const rx of [-9, 4]) { const rg = g.createRadialGradient(rx, -4, 1, rx, -3, 5); rg.addColorStop(0, '#555'); rg.addColorStop(1, '#111'); g.fillStyle = rg; g.beginPath(); g.arc(rx, -3, 4.6, 0, ARC); g.fill(); }
  g.restore();
}
function silozug(x, y, rich = 1, farbe = [236, 238, 240]) {
  g.save(); g.translate(x, y); g.scale(rich, 1); schattenG(0, 1, 34, 3);
  const tg = g.createLinearGradient(0, -22, 0, -6); tg.addColorStop(0, '#fff'); tg.addColorStop(.4, `rgb(${farbe.join(',')})`); tg.addColorStop(1, '#8e959c'); g.fillStyle = tg; rr(-34, -22, 44, 15, 7); g.fill();
  g.fillStyle = '#c33'; g.fillRect(-30, -12, 36, 2); g.fillStyle = '#3a3f44'; g.fillRect(-36, -8, 60, 3);
  const cg = g.createLinearGradient(0, -24, 0, -6); cg.addColorStop(0, '#3b7fd0'); cg.addColorStop(1, '#1d4a86'); g.fillStyle = cg; rr(12, -24, 14, 18, 2); g.fill(); g.fillStyle = '#bfe2f5'; g.fillRect(19, -22, 6, 6);
  for (const rx of [-28, -18, 18]) { g.fillStyle = '#111'; g.beginPath(); g.arc(rx, -3, 3.6, 0, ARC); g.fill(); g.fillStyle = '#888'; g.beginPath(); g.arc(rx, -3, 1.3, 0, ARC); g.fill(); }
  g.restore();
}
function zug(x, y, wagen, fuell) {
  g.save(); g.translate(x, y);
  for (let k = 0; k < wagen; k++) { const wx = -k * 44 - 52; const wg = g.createLinearGradient(0, -18, 0, -4); wg.addColorStop(0, '#8a4a2a'); wg.addColorStop(1, '#4a2614'); g.fillStyle = wg; g.fillRect(wx, -18, 40, 14); muster(g, T().rost, wx, -18, 40, 14, .6);
    if (fuell[k] > 0) { g.fillStyle = '#e6e2d6'; g.beginPath(); g.moveTo(wx + 2, -18); g.quadraticCurveTo(wx + 20, -18 - fuell[k] * 9, wx + 38, -18); g.fill(); }
    for (const rx of [wx + 7, wx + 33]) { g.fillStyle = '#111'; g.beginPath(); g.arc(rx, -2, 3.4, 0, ARC); g.fill(); } }
  const lg = g.createLinearGradient(0, -26, 0, -4); lg.addColorStop(0, '#e23b2e'); lg.addColorStop(1, '#8a1810'); g.fillStyle = lg; g.fillRect(-48, -22, 46, 18); g.fillRect(-48, -28, 16, 8); g.fillStyle = '#bfe2f5'; g.fillRect(-46, -26, 10, 5); g.fillStyle = '#ffd21f'; g.fillRect(-48, -10, 46, 2);
  for (const rx of [-42, -30, -16, -6]) { g.fillStyle = '#111'; g.beginPath(); g.arc(rx, -2, 3.4, 0, ARC); g.fill(); }
  g.restore();
}

/* ======== Partikel & Effekte ======== */
function partikel(o) { if (PT.length > 420) PT.shift(); PT.push(Object.assign({ vx: 0, vy: 0, l: 0, max: 1, s: 4, gr: 0, typ: 'staub', a: 1, rot: 0, g: 0 }, o)); }
function staubWolke(x, y, n = 8, s = 8, vy = -12) { for (let k = 0; k < n; k++) partikel({ x: x + (Math.random() - .5) * s, y: y + (Math.random() - .5) * 4, vx: (Math.random() - .5) * 18, vy: vy * (.4 + Math.random()), max: 1.2 + Math.random() * 1.5, s: s * (.5 + Math.random() * .6), gr: s * 1.4, a: .7 }); }
function rauch(x, y, s = 10, weiss = true) { partikel({ x, y, vx: 6 + Math.random() * 4, vy: -16 - Math.random() * 8, max: 3 + Math.random() * 2, s, gr: s * 2.2, typ: weiss ? 'rauch' : 'staub', a: .55 }); }
function steine(x, y, n = 6, kraft = 40) { for (let k = 0; k < n; k++) partikel({ x, y, vx: (Math.random() - .5) * kraft * 2, vy: -Math.random() * kraft * 1.4, max: 1.4, s: 1.5 + Math.random() * 2.5, typ: 'stein', g: 140, rot: Math.random() * 6 }); }
function funken(x, y, n = 10) { for (let k = 0; k < n; k++) partikel({ x, y, vx: (Math.random() - .5) * 90, vy: -Math.random() * 80, max: .5 + Math.random() * .5, s: 1.4, typ: 'funke', g: 160 }); }
function konfetti(x, y, n = 40) { for (let k = 0; k < n; k++) partikel({ x, y, vx: (Math.random() - .5) * 200, vy: -Math.random() * 180 - 40, max: 2 + Math.random(), s: 2 + Math.random() * 2, typ: 'konf', g: 160, f: ['#ffd21f', '#70ceec', '#e2453b', '#3cc46a', '#d08cff'][k % 5], rot: Math.random() * 6 }); }
function textFX(x, y, s, f = '#ffe36a', gr = 15) { FX.push({ x, y, s, f, gr, l: 0 }); if (FX.length > 30) FX.shift(); }
function partikelZeichnen(dt, off) {
  const Tx = T();
  for (let k = PT.length - 1; k >= 0; k--) { const p = PT[k]; p.l += dt; if (p.l > p.max) { PT.splice(k, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 5;
    const q = p.l / p.max, y = p.y - off; if (y < -60 || y > VH + 60) continue;
    if (p.typ === 'stein') { g.fillStyle = `rgb(${WD().R.fels.map(v => v * .75 | 0).join(',')})`; g.save(); g.translate(p.x, y); g.rotate(p.rot); g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .8); g.restore(); }
    else if (p.typ === 'funke') { g.fillStyle = `rgba(255,${200 - q * 120 | 0},60,${1 - q})`; g.fillRect(p.x, y, p.s, p.s); }
    else if (p.typ === 'konf') { g.save(); g.translate(p.x, y); g.rotate(p.rot); g.globalAlpha = 1 - q * q; g.fillStyle = p.f; g.fillRect(-p.s, -p.s / 3, p.s * 2, p.s * .7); g.restore(); }
    else { const s = p.s + p.gr * q, im = p.typ === 'rauch' ? Tx.rauch : Tx.staub; g.globalAlpha = p.a * (1 - q) * Math.min(1, q * 6); g.drawImage(im, p.x - s, y - s, s * 2, s * 2); g.globalAlpha = 1; }
  }
  for (let k = FX.length - 1; k >= 0; k--) { const f = FX[k]; f.l += dt; if (f.l > 1.4) { FX.splice(k, 1); continue; } g.globalAlpha = Math.min(1, (1.4 - f.l) * 2); txt(f.s, f.x, f.y - off - f.l * 34, f.gr + (f.l < .15 ? (0.15 - f.l) * 40 : 0), f.f, 'center'); g.globalAlpha = 1; }
}

/* ======== Animierte Ebenen je Anlage ======== */
function rtK(i) { const k = S.aktiv + ':' + i; return RT[k] || (RT[k] = { t: 0, v: [], ph: Math.random() * 6 }); }
const PFAD_BRUCH = [[92, 176], [170, 176], [356, 136], [356, 132], [190, 98], [190, 94], [CW + 10, 56]];
function pfadPunkt(P, s) { let L = 0; for (let k = 1; k < P.length; k++) { const [x0, y0] = P[k - 1], [x1, y1] = P[k], d = Math.hypot(x1 - x0, y1 - y0); if (s <= L + d) { const q = (s - L) / d; return [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, Math.atan2(y1 - y0, x1 - x0)]; } L += d; } const [x, y] = P[P.length - 1]; return [x, y, 0]; }
const pfadLaenge = P => P.slice(1).reduce((a, p, k) => a + Math.hypot(p[0] - P[k][0], p[1] - P[k][1]), 0);
function tempoAnim(w, i) { if (!w.n[i] || w.stoer[i] || (!w.lauf[i] && !w.az[i])) return 0; return Math.min(3, .6 + Math.log10(1 + 1 / Math.max(.05, zyklus(w, i))) * 1.4); }
const DYN = {
  bruch(w, i, y0, dt, r) {
    const v = tempoAnim(w, i), L = pfadLaenge(PFAD_BRUCH), n = Math.min(4, 1 + Math.floor(w.g[i][0] / 4)); r.ph += dt * (1 + v * 2);
    while (r.v.length < n) r.v.push({ s: r.v.length * L / n * 2 % (L * 2), z: 'f', t: 0 });
    bagger(52, y0 + 174, r.ph * 1.3); if (v && Math.random() < dt * 2) staubWolke(80, y0 + 168, 2, 6, -6);
    // Bohrgerät auf der mittleren Sohle
    const bx = 120, by = y0 + 104; g.fillStyle = '#c13a2b'; g.fillRect(bx - 10, by - 6, 20, 6); g.fillStyle = '#222'; g.fillRect(bx - 9, by, 18, 3); g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 6, by - 4); g.lineTo(bx + 8 + (v ? Math.sin(TT * 40) * .6 : 0), by - 32); g.stroke();
    if (v && Math.random() < dt * 4) staubWolke(bx + 8, by, 1, 4, -8);
    for (const k of r.v) { k.s += dt * 34 * (v || 0); if (k.s >= L * 2) k.s -= L * 2; const hin = k.s < L, s = hin ? k.s : 2 * L - k.s, [x, y, a] = pfadPunkt(PFAD_BRUCH, s);
      const kipp = hin && s > L - 30 ? Math.min(.8, (s - (L - 30)) / 12) : 0; if (kipp > .5 && v && Math.random() < dt * 8) { steine(x + 6, y0 + y - 14, 1, 20); staubWolke(x + 8, y0 + y - 10, 1, 6, -4); }
      const dx = Math.cos(a) * (hin ? 1 : -1), dy = Math.sin(a) * (hin ? 1 : -1), ri = dx >= 0 ? 1 : -1; skw(x, y0 + y, ri > 0 ? Math.atan2(dy, dx) : Math.atan2(-dy, -dx), hin, ri, kipp); if (v && s > 120 && Math.random() < dt * 3) staubWolke(x - (hin ? 14 : -14), y0 + y - 2, 1, 6, -4); }
  },
  brecher(w, i, y0, dt, r) {
    const v = tempoAnim(w, i); r.ph += dt * v * 6;
    g.save(); g.translate(258, y0 + 96); g.rotate(r.ph); const fg = g.createRadialGradient(0, 0, 2, 0, 0, 20); fg.addColorStop(0, '#9aa3ab'); fg.addColorStop(1, '#3b4249'); g.fillStyle = fg; g.beginPath(); g.arc(0, 0, 19, 0, ARC); g.fill(); g.strokeStyle = '#22272c'; g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(16, 0); g.stroke(); } g.fillStyle = '#222'; g.beginPath(); g.arc(0, 0, 3, 0, ARC); g.fill(); g.restore();
    if (v) { const j = Math.sin(TT * 50) * .7; g.drawImage(bgKarte(w, i), 168 * SK, 72 * SK, 66 * SK, 50 * SK, 168 + j, y0 + 72, 66, 50); if (Math.random() < dt * 6) staubWolke(200, y0 + 128, 1, 8, -10); if (Math.random() < dt * 3) steine(200, y0 + 40, 1, 10); }
    r.t += dt * v * 30; for (let k = 0; k < 8; k++) { const q = ((r.t / 150 + k / 8) % 1), x = 222 + q * (CW - 218), y = 136 + q * 42; g.fillStyle = '#cfc6b2'; g.beginPath(); g.arc(x, y0 + y - 1, 2.2, 0, ARC); g.fill(); }
  },
  sieb(w, i, y0, dt, r) {
    const v = tempoAnim(w, i), j = v ? Math.sin(TT * 46) * 1.1 : 0; g.drawImage(bgKarte(w, i), 136 * SK, 16 * SK, 104 * SK, 56 * SK, 136 + j, y0 + 16, 104, 56);
    r.t += dt * v * 30; for (const [x0, yy0, x1, yy1] of [[150, 72, 78, 132], [226, 72, 298, 132]]) for (let k = 0; k < 5; k++) { const q = (r.t / 100 + k / 5) % 1; g.fillStyle = '#d8cfbc'; g.beginPath(); g.arc(x0 + (x1 - x0) * q, y0 + yy0 - 3 + (yy1 - yy0) * q, 1.8, 0, ARC); g.fill(); }
    if (v && Math.random() < dt * 5) { steine(78, y0 + 134, 1, 8); steine(298, y0 + 134, 1, 8); steine(188, y0 + 76, 1, 8); }
    r.ph += dt * (v ? 1 : .2); const x = 190 + Math.sin(r.ph * .6) * 70; radlader(x, y0 + 182, r.ph * 3, Math.cos(r.ph * .6) > 0 ? 1 : -1, Math.sin(r.ph * 1.2) > 0);
  },
  band(w, i, y0, dt, r) {
    const v = tempoAnim(w, i); r.t += dt * v * 40; for (let k = 0; k < 22; k++) { const q = (r.t / 330 + k / 22) % 1, x = q * 300, y = 172 - q * 150; g.fillStyle = k % 3 ? '#d7ceba' : '#bfb6a2'; g.beginPath(); g.arc(x, y0 + y - 2, 2.4, 0, ARC); g.fill(); }
    if (v && Math.random() < dt * 4) staubWolke(300, y0 + 30, 1, 6, 8);
    r.ph += dt * (v ? 1 : .2); radlader(70 + Math.sin(r.ph * .5) * 40, y0 + 184, r.ph * 3, Math.cos(r.ph * .5) > 0 ? 1 : -1, true);
  },
  ofen(w, i, y0, dt, r) {
    const v = tempoAnim(w, i), n = ofenAnzahl(w, i), H = [138, 126, 132];
    for (let k = 0; k < n; k++) { const x = 50 + k * 86, yo = SH - 12 - H[k];
      for (let q = 0; q < 3; q++) { const f = v ? .6 + .4 * Math.sin(TT * 9 + q * 2 + k) : .15, yy = y0 + SH - 30 - q * 12, gr = g.createRadialGradient(x + 22, yy, 0, x + 22, yy, 14); gr.addColorStop(0, `rgba(255,200,80,${f})`); gr.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = gr; g.fillRect(x + 4, yy - 14, 36, 28); g.fillStyle = `rgba(255,${150 + f * 80 | 0},40,${.5 + f * .5})`; g.fillRect(x + 18, yy - 2, 8, 4); }
      if (v && Math.random() < dt * 3 * v) rauch(x + 21, y0 + yo - 48, 7 + Math.random() * 5); if (!v && Math.random() < dt * .4) rauch(x + 21, y0 + yo - 48, 5);
      const q = (TT * .15 * (v || .1) + k * .3) % 1, sx = x - 30 + q * 36, sy = SH - 10 - q * (SH - 10 - (yo - 10)); g.fillStyle = '#ffb400'; g.fillRect(sx - 4, y0 + sy - 6, 8, 6); }
    if (v && Math.random() < dt * 2) rauch(336, y0 + 12, 9);
  },
  loesch(w, i, y0, dt, r) {
    const v = tempoAnim(w, i); if (Math.random() < dt * (v ? 5 : .6)) rauch(306, y0 + 58, 7 + Math.random() * 6); if (v && Math.random() < dt * 3) rauch(250, y0 + 100, 5);
    r.ph += dt * v * 3; g.save(); g.translate(352, y0 + 120); g.rotate(r.ph); g.fillStyle = '#444'; g.fillRect(-1.5, -10, 3, 20); g.fillRect(-10, -1.5, 20, 3); g.restore();
    g.save(); rr(28, y0 + 150, 112, 26, 3); g.clip(); g.globalAlpha = .4; const p = g.createPattern(T().wasser, 'repeat'); g.translate((TT * 8) % 128, 0); g.fillStyle = p; g.fillRect(28 - 130, y0 + 150, 260, 26); g.restore();
  },
  muehle(w, i, y0, dt, r) {
    const v = tempoAnim(w, i); r.ph += dt * v * 2;
    g.save(); const gx = 56, gy = y0 + 120, gw = 130, gh = 34, gr = g.createLinearGradient(0, gy, 0, gy + gh); gr.addColorStop(0, '#7f8890'); gr.addColorStop(.35, '#d5dbe0'); gr.addColorStop(1, '#3f464d'); g.fillStyle = gr; g.fillRect(gx, gy, gw, gh);
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 10; k++) { const x = gx + ((k * 14 + r.ph * 20) % gw); g.fillRect(x, gy, 3, gh); }
    g.fillStyle = '#2a2f34'; g.fillRect(gx + 14, gy + gh, 8, 18); g.fillRect(gx + gw - 22, gy + gh, 8, 18); g.fillStyle = '#c33'; g.fillRect(gx + gw + 2, gy + 6, 20, 22); g.restore();
    g.save(); g.translate(237, y0 + 135); g.rotate(r.ph * 4); g.strokeStyle = '#fff'; g.lineWidth = 1.5; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(8, 0); g.stroke(); } g.restore();
    if (v && Math.random() < dt * 3) staubWolke(140, y0 + 100, 1, 8, -6);
  },
  labor(w, i, y0, dt, r) {
    const v = tempoAnim(w, i), k = Math.floor(TT * (v ? 2 : .3)) % 21, rr0 = k % 3, kk = k % 7; g.fillStyle = 'rgba(160,255,200,.35)'; g.fillRect(70 + kk * 30, y0 + 66 + rr0 * 32, 22, 20);
    g.fillStyle = Math.sin(TT * 6) > 0 ? '#3cff6a' : '#164a22'; g.beginPath(); g.arc(311, y0 + 60, 3, 0, ARC); g.fill();
    g.fillStyle = '#e23b2e'; const wf = Math.sin(TT * 3) * 3; g.beginPath(); g.moveTo(312, y0 + 62); g.quadraticCurveTo(324, y0 + 64 + wf, 336, y0 + 62); g.lineTo(336, y0 + 74); g.quadraticCurveTo(324, y0 + 76 + wf, 312, y0 + 74); g.fill();
    if (v) { const a = Math.sin(TT * 3) * .6; g.save(); g.translate(170, y0 + 112); g.strokeStyle = '#ff8a00'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 6); g.lineTo(Math.sin(a) * 8, -2); g.lineTo(Math.sin(a) * 8 + 6, -4); g.stroke(); g.restore(); }
  },
  verladung(w, i, y0, dt, r) {
    const v = tempoAnim(w, i), n = Math.min(3, 1 + Math.floor(w.g[i][0] / 5));
    while (r.v.length < n) r.v.push({ x: -60 - r.v.length * 150, z: 'f', t: 0, ziel: 0 });
    r.v.forEach((k, idx) => { if (k.z === 'f') { k.x += dt * 60 * (v ? 1 + v * .3 : .25); const ziel = 50 + (idx % 3) * 92 + 38; if (!k.halt && k.x >= ziel && k.x < ziel + 4 && v) { k.z = 'laden'; k.t = 0; } if (k.x > CW + 80) { k.x = -60; k.halt = false; } }
      else { k.t += dt; if (Math.random() < dt * 8) staubWolke(k.x - 18, y0 + 128, 1, 7, 4); g.fillStyle = '#555'; g.fillRect(k.x - 20, y0 + 122, 4, 8); if (k.t > 2.2) { k.z = 'f'; k.halt = true; } }
      silozug(k.x, y0 + 164); });
  },
  bahn(w, i, y0, dt, r) {
    const v = tempoAnim(w, i); r.t = (r.t || 0) + dt * 22 * (v ? 1 + v * .3 : .15); const wagen = Math.min(8, 3 + w.g[i][0]), L = wagen * 44 + 60, x = (r.t % (CW + L + 40)) - 20; if (!r.f) r.f = [];
    for (let k = 0; k < wagen; k++) { const wx = x - k * 44 - 52; r.f[k] = wx + 20 < 195 ? Math.min(1, Math.max(r.f[k] || 0, (195 - wx - 20) / 30)) : 0; if (Math.abs(wx + 20 - 195) < 16 && v && Math.random() < dt * 10) staubWolke(195, y0 + 146, 1, 7, 4); }
    zug(x, y0 + 160, wagen, r.f); if (v && Math.random() < dt * 2) rauch(x - 30, y0 + 132, 4);
  }
};
