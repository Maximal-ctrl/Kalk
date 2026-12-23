
/* =====================================================================
   GRAFIK: Querschnitt durch den Steinbruch (wie Idle Miner Tycoon)
   ===================================================================== */
const cv = $('#mine'), g = cv.getContext('2d');
let CW = 390, CH = 600, SK = 1, DPR = 1, scrollY = 0, scrollV = 0;
const BODEN = OBEN - 40;
function groesse() { const r = cv.parentElement.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); CW = r.width; CH = r.height; cv.width = CW * DPR; cv.height = CH * DPR; cv.style.width = CW + 'px'; cv.style.height = CH + 'px'; SK = CW / LW; }
addEventListener('resize', groesse);
const weltHoehe = () => sohleY(S.sohlen.length) + 260;
const maxScroll = () => Math.max(0, weltHoehe() - CH / SK);
const hit = []; function knopf(x, y, w, h, fn) { hit.push({ x, y, w, h, fn }); }
const pseudo = (a, b) => hashZ(a * 7919 + b * 104729);
// Farbe der Gesteinsschicht je Tiefe
const ERZ = ['#efe9da', '#e8e0c8', '#f0e6c0', '#d8dce0', '#f2d8d0', '#d0e4d8', '#e8d0f0', '#c8e0f8'];
const erzFarbe = i => ERZ[Math.floor((i + STANDORTE[S.mine || 0].schicht) / 4) % ERZ.length];
const SCHICHT = [[214, 204, 180], [196, 186, 160], [176, 168, 150], [150, 148, 140], [128, 122, 130], [112, 96, 92], [96, 84, 110], [80, 92, 112]];
function schichtFarbe(i, hell = 0) { const t = (i + STANDORTE[S.mine || 0].schicht) / 5, a = SCHICHT[Math.min(SCHICHT.length - 1, Math.floor(t))], b = SCHICHT[Math.min(SCHICHT.length - 1, Math.floor(t) + 1)], f = t % 1; return `rgb(${(a[0] + (b[0] - a[0]) * f + hell) | 0},${(a[1] + (b[1] - a[1]) * f + hell) | 0},${(a[2] + (b[2] - a[2]) * f + hell) | 0})`; }
function rr(x, y, w, h, r, farbe) { g.fillStyle = farbe; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function text(t, x, y, gr, farbe = '#fff', ausr = 'left', schatten = true) { g.font = `${gr}px "Press Start 2P", monospace`; g.textAlign = ausr; if (schatten) { g.fillStyle = '#000'; g.fillText(t, x + 1, y + 1); } g.fillStyle = farbe; g.fillText(t, x, y); g.textAlign = 'left'; }
/* ---------- Porträts (pixelig, aus der Manager-ID erzeugt) ---------- */
const PORTRAITS = new Map();
function portrait(m) {
  if (PORTRAITS.has(m.id)) return PORTRAITS.get(m.id); const c = document.createElement('canvas'); c.width = c.height = 16; const q = c.getContext('2d'), h = k => hashZ(m.id * 31 + k);
  const haut = ['#f2c9a0', '#e0ac80', '#c68a5c', '#9a6440', '#f5d6b8'][h(1) * 5 | 0], haar = ['#3a2a1a', '#7a4a20', '#d8b060', '#1a1a1a', '#a04020', '#d0d0d0'][h(2) * 6 | 0], helm = ['#ffd21f', '#f4f2ec', '#ff7a1a', '#3a9ad8'][m.s === 2 ? 3 : m.s === 1 ? 1 : h(3) * 3 | 0]; const helm2 = m.s === 3 ? '#ffd21f' : helm;
  q.fillStyle = RANG[m.s].f; q.fillRect(0, 0, 16, 16); if (m.s === 3) { q.fillStyle = '#ff9a1a'; for (let k = 0; k < 16; k += 4) q.fillRect(k, 0, 2, 2); } q.fillStyle = '#2a4a6a'; q.fillRect(3, 12, 10, 4); q.fillStyle = '#ff7a1a'; q.fillRect(4, 12, 8, 4); q.fillStyle = '#ffe680'; q.fillRect(4, 13, 8, 1);
  q.fillStyle = haut; q.fillRect(4, 5, 8, 7); q.fillStyle = haar; q.fillRect(4, 5, 8, 2); if (h(4) < .5) { q.fillRect(3, 5, 1, 5); q.fillRect(12, 5, 1, 5); }
  q.fillStyle = helm2; q.fillRect(3, 2, 10, 4); if (m.s === 3) { q.fillStyle = '#e2453b'; q.fillRect(7, 1, 2, 2); } if (m.winter) { q.fillStyle = '#d42020'; q.fillRect(3, 1, 10, 5); q.fillRect(11, 0, 3, 2); q.fillStyle = '#fff'; q.fillRect(3, 5, 10, 1); q.fillRect(13, 0, 2, 2); q.fillRect(5, 10, 6, 2); } q.fillRect(2, 5, 12, 1); q.fillStyle = '#000'; q.fillRect(6, 8, 1, 1); q.fillRect(9, 8, 1, 1); q.fillStyle = '#a05040'; q.fillRect(7, 10, 2, 1);
  if (h(5) < .3) { q.fillStyle = haar; q.fillRect(5, 10, 6, 2); q.fillStyle = '#a05040'; q.fillRect(7, 10, 2, 1); }
  PORTRAITS.set(m.id, c); return c;
}
function managerSlot(x, y, r, m, bereich, idx) {
  g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fill();
  if (m) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.imageSmoothingEnabled = false; g.drawImage(portrait(m), x - r, y - r, r * 2, r * 2); g.restore();
    const now = jetzt(), R = RANG[m.s];
    if (now < m.bis) { const f = (m.bis - now) / (R.dauer * 1000); g.strokeStyle = '#ffd21f'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r + 4, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); g.stroke(); text(FAEHIG_IC[m.typ], x + r - 4, y - r + 6, 9); }
    else if (now >= m.cd) { const p = .5 + Math.sin(now / 200) * .5; g.strokeStyle = `rgba(255,210,31,${p})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.stroke(); rr(x - 16, y + r - 2, 32, 11, 3, '#ffd21f'); text('⚡', x - 4, y + r + 7, 7, '#1d1d1b', 'left', false); }
    else { const f = 1 - (m.cd - now) / (R.cd * 1000); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 4, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); g.stroke(); }
  } else { g.fillStyle = '#2b4d6e'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); text('+', x, y + 6, 14, '#ffd21f', 'center'); const p = preisManager(bereich); if (S.geld >= p && Math.sin(jetzt() / 250) > 0) { g.strokeStyle = '#3cc46a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.stroke(); } text('MANAGER', x, y + r + 12, 5, '#fff', 'center'); }
  knopf(x - r - 6, y - r - 6, r * 2 + 12, r * 2 + 20, () => managerPanel(bereich, idx));
}
function stufeKnopf(x, y, b, i) {
  const lv = stufe(b, i), info = kaufInfo(b, i, 1), kann = S.geld >= info.k && info.n > 0;
  rr(x, y, 58, 24, 5, '#000'); rr(x + 1, y + 1, 56, 22, 4, kann ? '#ffd21f' : '#8a96a2'); text(kann ? '▲' : '•', x + 6, y + 17, 9, kann ? '#1d6a2a' : '#3a4048', 'left', false); text(String(lv), x + 34, y + 17, lv >= 100 ? 8 : 9, '#1d1d1b', 'center', false);
  if (kann && Math.sin(jetzt() / 180) > .3) { g.fillStyle = '#3cc46a'; g.beginPath(); g.moveTo(x + 50, y - 2); g.lineTo(x + 56, y - 9); g.lineTo(x + 62, y - 2); g.fill(); }
  knopf(x - 4, y - 6, 66, 34, () => upgradePanel(b, i));
}
/* ---------- Figuren ---------- */
function bergmann(x, y, zust, t, last, k) {
  const lauf = zust === 'hin' || zust === 'zurueck', b = lauf ? Math.sin(t * 16 + k) * 2 : 0, dir = zust === 'zurueck' ? -1 : 1;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 6, y, 12, 2);
  g.fillStyle = '#2a3a4a'; g.fillRect(x - 4, y - 8 + Math.max(0, b), 3, 8 - Math.max(0, b)); g.fillRect(x + 1, y - 8 + Math.max(0, -b), 3, 8 - Math.max(0, -b));
  g.fillStyle = '#ff7a1a'; g.fillRect(x - 5, y - 17, 10, 10); g.fillStyle = '#ffe680'; g.fillRect(x - 5, y - 13, 10, 2);
  g.fillStyle = '#e8b894'; g.fillRect(x - 4, y - 24, 8, 7); g.fillStyle = '#000'; g.fillRect(x + dir * 2 - 1, y - 22, 1, 2);
  g.fillStyle = '#ffd21f'; g.fillRect(x - 5, y - 27, 10, 4); g.fillRect(x - 6, y - 24, 12, 1); g.fillStyle = '#fff8c0'; g.fillRect(x + dir * 4 - 1, y - 26, 2, 2);
  if (zust === 'abbau') { const a = Math.sin(t * 14 + k) * .9; g.save(); g.translate(x + 4, y - 16); g.rotate(-1 + a); g.fillStyle = '#7a4a20'; g.fillRect(0, -1, 12, 2); g.fillStyle = '#9aa0a6'; g.fillRect(10, -4, 3, 8); g.restore(); }
  else if (zust === 'zurueck') { g.fillStyle = '#000'; g.fillRect(x - 12, y - 19, 9, 9); g.fillStyle = last > 0 ? '#efe9da' : '#888'; g.fillRect(x - 11, y - 18, 7, 7); g.fillStyle = '#c8c0a8'; g.fillRect(x - 11, y - 18, 3, 3); }
  else { g.fillStyle = '#7a4a20'; g.fillRect(x + 4, y - 20, 2, 12); g.fillStyle = '#9aa0a6'; g.fillRect(x + 2, y - 21, 6, 2); }
}
function kipper(x, y, dir, last) {
  g.save(); g.translate(x, y); g.scale(dir < 0 ? -1 : 1, 1);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-18, 10, 38, 3);
  g.fillStyle = '#000'; g.fillRect(-19, -13, 40, 21); g.fillStyle = '#ffd21f'; g.fillRect(-18, -12, 25, 14); g.fillStyle = '#e0b81a'; g.fillRect(-18, -4, 25, 2);
  g.fillStyle = '#ffd21f'; g.fillRect(8, -8, 12, 10); g.fillStyle = '#7fd4ff'; g.fillRect(11, -6, 7, 4); g.fillStyle = '#e2453b'; g.fillRect(19, 0, 2, 2);
  if (last > 0) { g.fillStyle = '#efe9da'; g.beginPath(); g.moveTo(-17, -12); g.lineTo(-11, -19); g.lineTo(-2, -20); g.lineTo(6, -12); g.fill(); g.fillStyle = '#c8c0a8'; g.fillRect(-10, -17, 4, 3); }
  g.fillStyle = '#1d1d1b'; for (const wx of [-12, 1, 14]) { g.beginPath(); g.arc(wx, 8, 4, 0, 7); g.fill(); } g.fillStyle = '#888'; for (const wx of [-12, 1, 14]) g.fillRect(wx - 1, 7, 2, 2);
  g.restore();
}
/* ---------- Oberfläche ---------- */
function oberflaeche(t) {
  const H = STANDORTE[S.mine || 0].himmel, sky = g.createLinearGradient(0, -200, 0, BODEN); sky.addColorStop(0, H[0]); sky.addColorStop(1, H[1]); g.fillStyle = sky; g.fillRect(0, -400, LW, BODEN + 400);
  g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) { const x = ((t * 6 + i * 130) % (LW + 120)) - 60, y = 30 + i * 22; g.beginPath(); g.arc(x, y, 14, 0, 7); g.arc(x + 16, y - 6, 16, 0, 7); g.arc(x + 34, y, 13, 0, 7); g.fill(); }
  g.fillStyle = '#7aa860'; g.beginPath(); g.moveTo(0, BODEN - 30); for (let x = 0; x <= LW; x += 15) g.lineTo(x, BODEN - 40 + Math.sin(x * .025) * 12); g.lineTo(LW, BODEN); g.lineTo(0, BODEN); g.fill();
  g.fillStyle = '#5c8a4a'; for (let x = 6; x < LW; x += 38) { g.beginPath(); g.arc(x + (x % 3) * 4, BODEN - 32 + Math.sin(x) * 4, 9, 0, 7); g.fill(); }
  // Standort und Prestige
  rr(4, -180 + 186, 150, 20, 4, 'rgba(0,0,0,.5)'); text(STANDORTE[S.mine || 0].ic + ' ' + STANDORTE[S.mine || 0].kurz.toUpperCase(), 10, 20, 7, '#fff');
  { const ok = prestigeMoeglich(), p = ok ? .6 + Math.sin(t * 6) * .4 : 1; rr(160, 4, 96, 22, 5, '#000'); rr(161, 5, 94, 20, 4, ok ? `rgba(255,210,31,${p})` : '#2b4d6e'); text('⭐ PRESTIGE ' + S.prestige, 208, 19, 6, ok ? '#1d1d1b' : '#fff', 'center', false); knopf(156, 0, 104, 30, () => prestigePanel()); }
  // Kalkwerk (Verkauf)
  const wx = 262; g.fillStyle = '#000'; g.fillRect(wx - 2, BODEN - 132, 126, 134);
  g.fillStyle = '#eceae4'; g.fillRect(wx + 70, BODEN - 130, 22, 130); g.fillRect(wx + 96, BODEN - 118, 22, 118); g.fillStyle = '#d0cec6'; g.fillRect(wx + 70, BODEN - 130, 5, 130); g.fillRect(wx + 96, BODEN - 118, 5, 118);
  g.fillStyle = '#0460ad'; g.fillRect(wx + 70, BODEN - 130, 22, 5); g.fillRect(wx + 96, BODEN - 118, 22, 5);
  g.fillStyle = '#c8ccd0'; g.fillRect(wx, BODEN - 78, 72, 78); g.fillStyle = '#0460ad'; g.fillRect(wx, BODEN - 82, 72, 8); g.fillStyle = '#5a6066'; g.fillRect(wx + 8, BODEN - 36, 26, 36); g.fillStyle = '#ffd21f'; for (let i = 0; i < 4; i++) g.fillRect(wx + 8, BODEN - 36 + i * 8, 26, 2);
  g.fillStyle = '#7a8088'; g.fillRect(wx + 46, BODEN - 120, 10, 42); for (let i = 0; i < 4; i++) { const p = ((t * .25 + i / 4) % 1); g.fillStyle = `rgba(245,245,245,${.6 * (1 - p)})`; g.beginPath(); g.arc(wx + 51 + p * 26, BODEN - 124 - p * 50, 6 + p * 12, 0, 7); g.fill(); }
  rr(wx + 2, BODEN - 112, 64, 18, 3, '#0460ad'); text('WERK', wx + 34, BODEN - 99, 8, '#fff', 'center');
  if (WINTER) { g.fillStyle = '#fff'; g.fillRect(wx + 70, BODEN - 134, 22, 5); g.fillRect(wx + 96, BODEN - 122, 22, 5); g.fillRect(wx, BODEN - 86, 72, 5); g.fillRect(0, BODEN - 160, 76, 4); for (let k = 0; k < 45; k++) { const x = (pseudo(k, 1) * LW + Math.sin(t * .7 + k) * 12) % LW, y = ((pseudo(k, 2) * 320 + t * (14 + pseudo(k, 3) * 18)) % 330) - 40; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x, y, 2 + (k % 2), 2 + (k % 2)); } }
  // Straße
  g.fillStyle = '#5d6064'; g.fillRect(0, BODEN, LW, 18); g.fillStyle = '#ffd21f'; for (let x = 0; x < LW; x += 26) g.fillRect(x, BODEN + 8, 12, 2);
  g.fillStyle = '#6b5a44'; g.fillRect(0, BODEN + 18, LW, OBEN - BODEN - 18);
  // Halde am Förderturm
  const hm = Math.min(1, Math.log10(1 + S.oben) / 8), hw = 22 + hm * 26, hh = 6 + hm * 26; g.fillStyle = '#000'; g.beginPath(); g.moveTo(150 - hw - 2, BODEN + 1); g.lineTo(150, BODEN - hh - 2); g.lineTo(150 + hw + 2, BODEN + 1); g.fill(); g.fillStyle = '#efe9da'; g.beginPath(); g.moveTo(150 - hw, BODEN); g.lineTo(150, BODEN - hh); g.lineTo(150 + hw, BODEN); g.fill(); g.fillStyle = '#c8c0a8'; for (let i = 0; i < 6; i++) g.fillRect(150 - hw * .6 + i * hw * .2, BODEN - 4 - (i % 3) * 3, 3, 3);
  if (S.oben > 0) text(zahl(S.oben), 150, BODEN - hh - 8, 7, '#fff', 'center');
  // Förderturm
  g.fillStyle = '#000'; g.fillRect(2, BODEN - 150, 72, 152); g.fillStyle = '#c0392b'; g.fillRect(6, BODEN - 146, 6, 146); g.fillRect(64, BODEN - 146, 6, 146); for (let y = BODEN - 140; y < BODEN; y += 20) { g.fillRect(6, y, 64, 4); g.save(); g.strokeStyle = '#a03020'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, y); g.lineTo(66, y + 20); g.moveTo(66, y); g.lineTo(10, y + 20); g.stroke(); g.restore(); }
  g.fillStyle = '#e2453b'; g.fillRect(0, BODEN - 156, 76, 12); const rad = RT.korb.zust === 'runter' || RT.korb.zust === 'hoch' ? t * 6 : 0; g.save(); g.translate(38, BODEN - 166); g.rotate(rad); g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.fillStyle = '#5a6066'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.fillRect(-14, -1.5, 28, 3); } g.restore();
  // LKW
  for (const l of RT.lkw) kipper(l.x, BODEN + 2, l.dir || -1, l.last);
  knopf(0, BODEN - 160, 76, 160, () => { if (!mgrAn('korb', 0)) { if (korbStart()) { klick(); tutorialWeiter(2); } } else managerPanel('korb', 0); });
  knopf(262, BODEN - 132, 128, 150, () => { if (!mgrAn('lkw', 0)) { if (lkwStart()) { klick(); tutorialWeiter(3); } } else managerPanel('lkw', 0); });
  // Knöpfe und Manager für Förderkorb und LKW
  stufeKnopf(84, BODEN - 66, 'korb', 0); text('FÖRDERKORB', 84, BODEN - 74, 5, '#fff');
  managerSlot(186, BODEN - 92, 17, mgrAn('korb', 0), 'korb', 0);
  stufeKnopf(206, BODEN - 32, 'lkw', 0); text('TRANSPORT', 206, BODEN - 40, 5, '#fff');
  managerSlot(236, BODEN - 92, 17, mgrAn('lkw', 0), 'lkw', 0);
}
/* ---------- Sohlen ---------- */
function sohle(i, t) {
  const y = sohleY(i), s = S.sohlen[i];
  knopf(78, y + 20, LW - 78, ETAGE - 20, () => { if (!mgrAn('sohle', i)) { if (sohleStart(i)) { klick(); tutorialWeiter(1); } } else managerPanel('sohle', i); });
  g.fillStyle = schichtFarbe(i, -30); g.fillRect(0, y, LW, ETAGE);
  for (let k = 0; k < 26; k++) { g.fillStyle = pseudo(i, k) < .5 ? schichtFarbe(i, -45) : schichtFarbe(i, -15); g.fillRect(pseudo(i, k + 50) * LW, y + pseudo(i, k + 90) * ETAGE, 3 + pseudo(i, k) * 6, 2 + pseudo(k, i) * 3); }
  // Stollen
  { const gr = g.createLinearGradient(0, y + 26, 0, y + ETAGE - 8); gr.addColorStop(0, schichtFarbe(i, -40)); gr.addColorStop(.55, schichtFarbe(i, -18)); gr.addColorStop(1, schichtFarbe(i, -2)); g.fillStyle = gr; } g.fillRect(78, y + 26, LW - 78, ETAGE - 34); g.fillStyle = schichtFarbe(i, -55); g.fillRect(78, y + 26, LW - 78, 6); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(78, y + ETAGE - 14, LW - 78, 6);
  for (let x = 160; x < WAND_X; x += 64) { g.fillStyle = '#6b4a2a'; g.fillRect(x, y + 30, 6, ETAGE - 38); g.fillRect(x - 10, y + 28, 26, 6); g.fillStyle = '#ffe9a0'; g.fillRect(x + 1, y + 36, 4, 4); g.fillStyle = 'rgba(255,233,160,.12)'; g.beginPath(); g.arc(x + 3, y + 40, 22, 0, 7); g.fill(); }
  // Abbauwand (hell, gezackt)
  g.fillStyle = erzFarbe(i); g.beginPath(); g.moveTo(LW, y + 26); for (let k = 0; k <= 8; k++) g.lineTo(WAND_X + pseudo(i, k + 7) * 14 - 4, y + 26 + k * (ETAGE - 34) / 8); g.lineTo(LW, y + ETAGE - 8); g.fill();
  g.fillStyle = '#d8d0bc'; for (let k = 0; k < 7; k++) g.fillRect(WAND_X + 8 + pseudo(i, k + 30) * 24, y + 34 + pseudo(i, k + 40) * 80, 6, 5);
  // Kiste (Sammelbehälter)
  const bf = Math.min(1, Math.log10(1 + s.box) / 7); g.fillStyle = '#000'; g.fillRect(BOX_X - 2, y + 72, 56, 46); g.fillStyle = '#5a6066'; g.fillRect(BOX_X, y + 74, 52, 42); g.fillStyle = '#7a8088'; g.fillRect(BOX_X, y + 74, 52, 5);
  if (s.box > 0) { g.fillStyle = erzFarbe(i); g.beginPath(); g.moveTo(BOX_X + 2, y + 80); g.lineTo(BOX_X + 26, y + 80 - bf * 26); g.lineTo(BOX_X + 50, y + 80); g.fill(); }
  text(zahl(s.box), BOX_X + 26, y + 66, 7, '#fff', 'center');
  // Schild
  rr(BOX_X, y + 30, 40, 18, 3, '#000'); rr(BOX_X + 1, y + 31, 38, 16, 2, '#0460ad'); text(String(i + 1), BOX_X + 20, y + 44, 9, '#fff', 'center');
  rr(262, y + 34, 84, 16, 3, 'rgba(0,0,0,.45)'); text(zahl(sohleRateEff(i)) + '/s', 304, y + 46, 7, '#9be7ff', 'center');
  // Arbeiter
  const L = RT.arbeiter[i] || []; for (const a of L) bergmann(a.x, y + ETAGE - 14, a.zust, a.zust === 'abbau' ? a.t + t : a.t, a.last, a.k);
  stufeKnopf(140, y + 34, 'sohle', i); managerSlot(226, y + 50, 17, mgrAn('sohle', i), 'sohle', i);
  if (!mgrAn('sohle', i) && L.length && L.every(a => a.zust === 'warte') && Math.sin(t * 5) > 0) text('TIPPEN!', 304, y + 72, 7, '#ffd21f', 'center');
}
function schacht(t) {
  const unten = sohleY(S.sohlen.length) + 40; knopf(4, BODEN, 70, unten - BODEN, () => { if (!mgrAn('korb', 0)) { if (korbStart()) { klick(); tutorialWeiter(2); } } else managerPanel('korb', 0); }); g.fillStyle = '#2a2420'; g.fillRect(4, BODEN, 70, unten - BODEN); g.fillStyle = '#3a322a'; g.fillRect(10, BODEN, 4, unten - BODEN); g.fillRect(64, BODEN, 4, unten - BODEN);
  for (let y = BODEN; y < unten; y += 26) { g.fillStyle = '#4a3a2a'; g.fillRect(4, y, 70, 3); }
  const K = RT.korb; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(38, BODEN - 150); g.lineTo(38, K.y); g.stroke();
  g.fillStyle = '#000'; g.fillRect(12, K.y - 2, 54, 44); g.fillStyle = '#9aa0a6'; g.fillRect(14, K.y, 50, 40); g.fillStyle = '#5a6066'; g.fillRect(14, K.y, 50, 4); g.fillRect(14, K.y + 36, 50, 4); g.fillRect(14, K.y, 4, 40); g.fillRect(60, K.y, 4, 40);
  const f = Math.min(1, K.last / Math.max(1, korbLastEff())); if (f > 0) { g.fillStyle = '#efe9da'; g.fillRect(18, K.y + 36 - f * 30, 42, f * 30); }
  if (K.last > 0) text(zahl(K.last), 39, K.y - 6, 6, '#fff', 'center');
}
function unterstes(t) {
  const i = S.sohlen.length, y = sohleY(i); g.fillStyle = '#3a3230'; g.fillRect(0, y, LW, 260); for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(pseudo(k, 3) * LW, y + pseudo(k, 4) * 250, 8, 4); }
  if (i >= MAX_SOHLEN) { text('TIEFSTE SOHLE ERREICHT', LW / 2, y + 60, 8, '#ffd21f', 'center'); return; }
  const barr = BARRIEREN.includes(i) && !(S.barriereFrei || []).includes(i);
  if (barr) { g.fillStyle = '#5a4a40'; g.fillRect(0, y + 10, LW, 110); for (let k = 0; k < 40; k++) { g.fillStyle = pseudo(k, i) < .5 ? '#4a3a30' : '#6a5a50'; g.fillRect(pseudo(k, 9) * LW, y + 12 + pseudo(k, 8) * 104, 14, 8); }
    if (S.barriere) { const rest = (S.barriere.bis - jetzt()) / 1000; rr(70, y + 34, 250, 62, 6, '#000'); text('🧨 SPRENGUNG LÄUFT', LW / 2, y + 56, 8, '#ffd21f', 'center'); text(dauer(rest), LW / 2, y + 74, 9, '#fff', 'center'); rr(150, y + 80, 90, 14, 3, '#70ceec'); text(`SOFORT ${Math.max(1, Math.ceil(rest / 60))} 💎`, LW / 2, y + 91, 6, '#033f73', 'center', false); knopf(150, y + 76, 90, 22, barriereSofort); }
    else { const k = preisBarriere(i), kann = S.geld >= k; rr(60, y + 30, 270, 70, 6, '#000'); text('HARTE GESTEINSSCHICHT', LW / 2, y + 50, 7, '#ff8a7a', 'center'); rr(90, y + 60, 210, 30, 5, kann ? '#ffd21f' : '#8a96a2'); text(`SPRENGEN · ${euro(k)}`, LW / 2, y + 80, 7, '#1d1d1b', 'center', false); knopf(90, y + 56, 210, 38, barriereStart); }
    return; }
  const k = preisSohleBauen(i), kann = S.geld >= k; rr(60, y + 30, 270, 64, 8, '#000'); rr(62, y + 32, 266, 60, 7, kann ? '#3cc46a' : '#4a5a68'); text(`SOHLE ${i + 1} BAUEN`, LW / 2, y + 56, 9, '#fff', 'center'); text(euro(k), LW / 2, y + 78, 8, kann ? '#ffe680' : '#c9d7e4', 'center');
  if (kann && Math.sin(t * 6) > 0) { g.strokeStyle = '#ffd21f'; g.lineWidth = 3; g.strokeRect(58, y + 28, 274, 68); }
  knopf(60, y + 30, 270, 64, sohleBauenKauf);
}
/* ---------- Tutorial-Hand ---------- */
let tutZiel = null;
function tutorialMalen(t) { if (!tutZiel) return; const [x, y, txt] = tutZiel, b = Math.sin(t * 6) * 6; rr(Math.max(4, Math.min(LW - 214, x - 105)), y - 70, 210, 34, 6, '#000'); rr(Math.max(5, Math.min(LW - 213, x - 104)), y - 69, 208, 32, 5, '#fff'); g.font = '6px "Press Start 2P", monospace'; g.fillStyle = '#1d1d1b'; g.textAlign = 'center'; const xx = Math.max(109, Math.min(LW - 109, x)); txt.split('\n').forEach((l, k) => g.fillText(l, xx, y - 54 + k * 11)); g.textAlign = 'left'; g.font = '26px serif'; g.fillText('👆', x - 10, y + 16 + b); }
/* ---------- Zeichnen ---------- */
function zeichnen(t) {
  hit.length = 0; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#2a2420'; g.fillRect(0, 0, CW, CH);
  g.save(); g.scale(SK, SK); g.translate(0, -scrollY);
  const v0 = scrollY - 20, v1 = scrollY + CH / SK + 20;
  if (v0 < OBEN) oberflaeche(t);
  for (let i = 0; i < S.sohlen.length; i++) { const y = sohleY(i); if (y + ETAGE >= v0 && y <= v1) sohle(i, t); }
  schacht(t); unterstes(t);
  for (const p of RT.partikel) { g.fillStyle = p.c; g.fillRect(p.x, p.y, 3, 3); }
  for (const z of RT.schwebe) { g.globalAlpha = Math.min(1, z.l * 2); text(z.t, z.x, z.y, 7, z.c, 'center'); } g.globalAlpha = 1;
  tutorialMalen(t);
  g.restore();
}
/* ---------- Scrollen und Tippen ---------- */
let zug = null;
cv.addEventListener('pointerdown', e => { zug = { y: e.clientY, x: e.clientX, s: scrollY, t: performance.now(), bewegt: false, ly: e.clientY, lt: performance.now() }; scrollV = 0; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!zug) return; const dy = e.clientY - zug.y; if (Math.abs(dy) > 7 || Math.abs(e.clientX - zug.x) > 7) zug.bewegt = true; if (zug.bewegt) { scrollY = Math.max(0, Math.min(maxScroll(), zug.s - dy / SK)); const n = performance.now(); scrollV = -(e.clientY - zug.ly) / SK / Math.max(1, n - zug.lt) * 1000; zug.ly = e.clientY; zug.lt = n; } });
cv.addEventListener('pointerup', e => { if (!zug) return; if (!zug.bewegt) { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / SK, y = (e.clientY - r.top) / SK + scrollY; for (let k = hit.length - 1; k >= 0; k--) { const h = hit[k]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { S.stat.taps++; zaehle('tipp'); h.fn(); break; } } scrollV = 0; } else if (performance.now() - zug.lt > 80) scrollV = 0; zug = null; });
cv.addEventListener('pointercancel', () => { zug = null; });
cv.addEventListener('wheel', e => { scrollY = Math.max(0, Math.min(maxScroll(), scrollY + e.deltaY / SK)); e.preventDefault(); }, { passive: false });
function scrollTick(dt) { if (zug) return; if (Math.abs(scrollV) > 5) { scrollY = Math.max(0, Math.min(maxScroll(), scrollY + scrollV * dt)); scrollV *= Math.pow(.04, dt); } else scrollV = 0; }
