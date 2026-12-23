/* ---------- Zeichnen: Kopf, Karten, Bedienleiste ---------- */
const GL = { an: false, x: -80, ab: Date.now() + 150e3 }; // goldener LKW
const kopfLkw = [{ x: 40, v: 34, f: [236, 238, 240] }, { x: 260, v: -28, f: [230, 120, 40] }];
function hit(x, y, w, h, fn) { HIT.push({ x, y, w, h, fn }); }
function knopfZ(x, y, w, h, f1, f2, rand = '#000') { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, f1); gr.addColorStop(1, f2); g.fillStyle = 'rgba(0,0,0,.45)'; rr(x, y + 3, w, h, 8); g.fill(); g.fillStyle = gr; rr(x, y, w, h, 8); g.fill(); g.strokeStyle = rand; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(255,255,255,.22)'; rr(x + 3, y + 2, w - 6, h * .38, 6); g.fill(); }
function kopfZeichnen(dt) {
  g.drawImage(bgKopf(), 0, 0, LW, KH);
  const p = tag(), n = nachtWert(), sa = (p * 24 - 6) / 12 * Math.PI;
  if (n < 1) { const sx = LW * (p * 24 - 6) / 12, sy = 90 - Math.sin(sa) * 70; const gr = g.createRadialGradient(sx, sy, 2, sx, sy, 36); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.2, 'rgba(255,240,180,.7)'); gr.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = gr; g.fillRect(sx - 40, sy - 40, 80, 80); }
  wolken(g, LW, 70, 17, TT * 3);
  if (n > 0) { g.fillStyle = `rgba(8,16,44,${n * .62})`; g.fillRect(0, 0, LW, KH); g.fillStyle = `rgba(255,255,255,${n})`; const r = zufall(4); for (let k = 0; k < 40; k++) g.fillRect(r() * LW, r() * 90, 1, 1);
    const mx = LW * ((p * 24 + 6) % 24) / 12 * .5 + 40; g.fillStyle = `rgba(240,240,220,${n})`; g.beginPath(); g.arc(mx, 34, 9, 0, ARC); g.fill(); g.fillStyle = `rgba(8,16,44,${n})`; g.beginPath(); g.arc(mx + 4, 31, 8, 0, ARC); g.fill();
    for (const [x, y] of [[178, 104], [204, 98], [268, 102], [320, 128], [346, 128]]) { const gr = g.createRadialGradient(x, y, 0, x, y, 9); gr.addColorStop(0, `rgba(255,210,120,${n})`); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(x - 9, y - 9, 18, 18); } }
  for (const L of kopfLkw) { L.x += L.v * dt; if (L.x > LW + 50) L.x = -50; if (L.x < -50) L.x = LW + 50; silozug(L.x, L.v > 0 ? 182 : 172, L.v > 0 ? 1 : -1, L.f); }
  if (GL.an) { GL.x += dt * 38; if (Math.random() < dt * 20) funken(GL.x - 20, 172, 1); silozug(GL.x, 184, 1, [255, 210, 40]); const gr = g.createRadialGradient(GL.x - 10, 172, 2, GL.x - 10, 172, 40); gr.addColorStop(0, 'rgba(255,230,100,.45)'); gr.addColorStop(1, 'rgba(255,230,100,0)'); g.fillStyle = gr; g.fillRect(GL.x - 50, 132, 80, 80); hit(GL.x - 50, 150, 70, 46, goldenerLkw); if (GL.x > LW + 50) GL.an = false; }
  // Werksschild
  const d = WD(), w = W(); g.fillStyle = 'rgba(6,18,30,.78)'; rr(8, 8, 232, 64, 10); g.fill(); g.strokeStyle = 'rgba(112,206,236,.7)'; g.lineWidth = 1; g.stroke();
  txt(`📍 ${d.R.ort.toUpperCase()}`, 18, 24, 17, '#fff'); txt(`${d.R.n} · Werk ${d.G.n} · ${d.G.anl.length} Anlagen`, 18, 42, 13, '#b9dff0', 'left', false); txt(`🪨 ${d.R.gestein} · ${d.R.q} % CaCO₃`, 18, 59, 13, d.R.q >= 95 ? '#7dff9a' : d.R.q >= 90 ? '#ffe36a' : '#ffad6a', 'left', false);
  hit(8, 8, 232, 64, () => panelWerk());
  // Produkt-Chip
  const pr = PK[w.produkt], pf = produktFaktor(w), tr = kurs(PRODUKTE.indexOf(pr)) - kurs(PRODUKTE.indexOf(pr), Date.now() / 1000 - 300);
  g.fillStyle = 'rgba(6,18,30,.78)'; rr(248, 8, 134, 64, 10); g.fill(); g.strokeStyle = 'rgba(255,210,31,.7)'; g.stroke();
  txt('PRODUKT', 258, 21, 11, '#ffd21f'); txt(`${pr.ic} ${pr.n}`, 258, 39, 15, '#fff');
  txt(w.umruest > 0 ? `🔀 Umrüsten ${Math.ceil(w.umruest)} s` : `Preis x${pf.toFixed(2).replace('.', ',')} ${tr > 0 ? '▲' : '▼'}`, 258, 58, 14, w.umruest > 0 ? '#ffad6a' : tr > 0 ? '#7dff9a' : '#ff8a7a', 'left', false);
  hit(248, 8, 134, 64, () => oeffne('boerse'));
  if (S.projekt) { const P = PROJEKTE.find(x => x.id === S.projekt.id), q = 1 - (S.projekt.bis - Date.now()) / (P.min * 60e3); g.fillStyle = 'rgba(6,18,30,.78)'; rr(8, 80, 232, 22, 8); g.fill(); g.fillStyle = '#3cc46a'; rr(10, 82, 228 * Math.max(.02, q), 18, 7); g.fill(); txt(`${P.ic} ${P.n}: ${dauer((S.projekt.bis - Date.now()) / 1000)}`, 16, 91, 12, '#fff'); hit(8, 80, 232, 22, () => oeffne('auftraege')); }
}
function karteZeichnen(w, i, y, dt) {
  const a = anlId(w, i), A = ANLAGEN[a], x = 8, vor = i === 0 || w.n[i - 1] > 0;
  g.fillStyle = 'rgba(0,0,0,.55)'; rr(x + 2, y + 5, CW, CH, 12); g.fill();
  g.save(); rr(x, y, CW, CH, 12); g.clip();
  g.drawImage(bgKarte(w, i), x, y, CW, SH);
  g.save(); g.translate(x, 0); g.beginPath(); g.rect(0, y, CW, SH); g.clip(); DYN[a](w, i, y, dt, rtK(i)); g.restore();
  const n = nachtWert(); if (n > 0) { g.fillStyle = `rgba(8,16,44,${n * .55})`; g.fillRect(x, y, CW, SH); if (w.n[i]) { g.globalCompositeOperation = 'lighter'; for (const [lx, ly] of LICHT[a] || []) { const gr = g.createRadialGradient(x + lx, y + ly, 0, x + lx, y + ly, 26); gr.addColorStop(0, `rgba(255,200,120,${n * .5})`); gr.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = gr; g.fillRect(x + lx - 26, y + ly - 26, 52, 52); } g.globalCompositeOperation = 'source-over'; } }
  if (!w.n[i]) { g.fillStyle = 'rgba(12,12,14,.62)'; g.fillRect(x, y, CW, SH); }
  hit(x, y, CW, SH, () => w.n[i] ? tippen(i) : bauenFrage(i));
  // Störung
  if (w.stoer[i]) { const p = .35 + .25 * Math.sin(TT * 8); g.fillStyle = `rgba(200,30,20,${p})`; g.fillRect(x, y, CW, SH); g.strokeStyle = '#ffd21f'; g.lineWidth = 6; g.setLineDash([14, 10]); g.lineDashOffset = TT * 30; g.strokeRect(x + 3, y + 3, CW - 6, SH - 6); g.setLineDash([]);
    if (Math.random() < dt * 6) rauch(x + 60 + Math.random() * 250, y + 120, 8, false); knopfZ(x + CW / 2 - 98, y + SH / 2 - 26, 196, 52, '#ffd21f', '#e0a800'); txt('⚠ STÖRUNG', x + CW / 2, y + SH / 2 - 10, 18, '#1d1d1b', 'center', true, false); txt('Antippen und reparieren', x + CW / 2, y + SH / 2 + 12, 13, '#3a2a00', 'center', false, false); }
  // Name auf der Szene
  g.fillStyle = 'rgba(6,18,30,.72)'; rr(x + 8, y + 8, 150, 24, 8); g.fill(); txt(`${A.ic} ${A.n.toUpperCase()}`, x + 16, y + 20, 14, '#fff');
  // Meister-Fähigkeit
  const mid = S.meister[a]; if (mid && w.n[i]) { const m = MK[mid], akt = Date.now() < (S.faehigBis[a] || 0), cd = Date.now() < (S.faehigCd[a] || 0), f = SELTEN[m.s].f;
    const by = y + 36; g.fillStyle = akt ? 'rgba(255,210,31,.9)' : cd ? 'rgba(6,18,30,.72)' : `rgba(208,140,255,${.75 + .2 * Math.sin(TT * 5)})`; rr(x + 8, by, 150, 22, 8); g.fill(); g.strokeStyle = f; g.lineWidth = 1.5; g.stroke();
    txt(akt ? `⚡ x${SELTEN[m.s].x} · ${Math.ceil((S.faehigBis[a] - Date.now()) / 1000)} s` : cd ? `🎖 ${m.name.split(' ').pop()} · ${dauer((S.faehigCd[a] - Date.now()) / 1000)}` : `🎖 AKKORD x${SELTEN[m.s].x} BEREIT`, x + 16, by + 11, 12, akt ? '#1d1d1b' : '#fff', 'left', true, !akt); if (!akt && !cd) hit(x + 8, by, 150, 22, () => { faehigkeit(a); konfetti(x + 80, by, 20); }); }
  // Geräte-Knopf
  if (w.n[i]) { const lv = w.g[i].reduce((s, v) => s + v, 0), ok = [0, 1, 2].some(gg => w.g[i][gg] < GERAET_MAX && preisGeraet(w, i, gg) <= w.geld); knopfZ(x + CW - 96, y + 8, 88, 28, ok ? '#70ceec' : '#2b4d6e', ok ? '#2f8cb8' : '#173048');
    txt(`⚙ GERÄTE ${lv}`, x + CW - 52, y + 22, 14, '#fff', 'center'); if (ok) { g.fillStyle = '#e2453b'; g.beginPath(); g.arc(x + CW - 12, y + 10, 6, 0, ARC); g.fill(); } hit(x + CW - 96, y + 8, 88, 30, () => panelGeraete(i)); }
  // Bedienleiste
  const by = y + SH, bg = g.createLinearGradient(0, by, 0, y + CH); bg.addColorStop(0, '#16324c'); bg.addColorStop(1, '#0a1c2e'); g.fillStyle = bg; g.fillRect(x, by, CW, CH - SH); g.fillStyle = 'rgba(112,206,236,.5)'; g.fillRect(x, by, CW, 1.5);
  if (!w.n[i]) { const p = preisN(w, i, 1), ok = vor && w.geld >= p; txt(vor ? `${A.ic} ${A.n} bauen` : `🔒 Erst ${ANLAGEN[anlId(w, i - 1)].n} bauen`, x + 14, by + 26, 17, '#fff'); txt(A.beruf, x + 14, by + 50, 13, '#9fb6cc', 'left', false);
    if (vor) { knopfZ(x + CW - 120, by + 12, 110, 54, ok ? '#ffd21f' : '#2b4d6e', ok ? '#e0a800' : '#173048'); txt('BAUEN', x + CW - 65, by + 30, 15, ok ? '#1d1d1b' : '#c9d7e4', 'center', true, false); txt(euro(p), x + CW - 65, by + 50, 14, ok ? '#1d1d1b' : '#c9d7e4', 'center', true, false); hit(x + CW - 120, by + 12, 110, 54, () => { if (kaufenEins(i)) cacheLeeren(); }); }
    g.restore(); return; }
  // Azubi
  const ax = x + 8, ay = by + 10;
  if (w.az[i]) { knopfZ(ax, ay, 58, 60, '#2e7d4a', '#174a2b'); txt('👷', ax + 29, ay + 24, 28, '#fff', 'center', false, false); txt('AUTO', ax + 29, ay + 50, 12, '#9dffb9', 'center'); }
  else { const p = preisAzubi(w, i), ok = w.geld >= p; knopfZ(ax, ay, 58, 60, ok ? '#d08cff' : '#2b4d6e', ok ? '#9a52d0' : '#173048'); txt('AZUBI', ax + 29, ay + 17, 13, '#fff', 'center'); txt('👷', ax + 29, ay + 35, 18, '#fff', 'center', false, false); txt(zahl(p), ax + 29, ay + 52, 11, '#fff', 'center', true, false); }
  hit(ax, ay, 58, 60, () => panelAzubi(i));
  // Name, Fortschritt
  const mx = x + 74, z = zyklus(w, i), gw = gewinn(w, i), nm = naechsterMeilen(w.n[i]);
  txt(A.n, mx, by + 17, 16, '#fff'); g.font = '700 16px "Barlow Condensed",system-ui'; const nw = g.measureText(A.n).width; txt(`× ${w.n[i]}`, mx + nw + 8, by + 17, 16, '#ffd21f');
  g.fillStyle = '#04101c'; rr(mx, by + 29, 186, 22, 7); g.fill(); const q = w.az[i] && z < .3 ? 1 : w.prog[i], fg = g.createLinearGradient(0, by + 29, 0, by + 51); fg.addColorStop(0, '#7dff9a'); fg.addColorStop(1, '#2a9e4c'); g.fillStyle = fg; if (q > 0) { rr(mx + 1, by + 30, Math.max(8, 184 * q), 20, 6); g.fill(); }
  if (w.az[i] && z < .3) { g.fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 8; k++) g.fillRect(mx + ((k * 26 + TT * 160) % 186), by + 30, 8, 20); }
  txt(z < .3 ? `+${euro(gw / z)}/s` : `+${euro(gw)}`, mx + 8, by + 40, 14, '#fff');
  txt(!w.lauf[i] && !w.az[i] ? (Math.sin(TT * 6) > 0 ? 'TIPPEN ▶' : '') : z < .3 ? 'VOLLGAS' : dauer(z * (1 - w.prog[i])), mx + 178, by + 40, 13, '#fff', 'right');
  const vorM = [...MEILEN].reverse().find(m => m <= w.n[i]) || 0, qm = nm ? (w.n[i] - vorM) / (nm - vorM) : 1;
  g.fillStyle = '#04101c'; rr(mx, by + 57, 186, 8, 4); g.fill(); g.fillStyle = '#ffd21f'; rr(mx, by + 57, Math.max(4, 186 * qm), 8, 4); g.fill();
  txt(nm ? `⭐ ${nm}: ${meilenstein(w.n[i]) < MEILEN_TEMPO ? 'Tempo' : 'Gewinn'} x2` : '⭐ MAX', mx + 186, by + 72, 11, '#ffe36a', 'right', false);
  // Kaufen
  const k = kaufMenge(w, i), p = preisN(w, i, k), ok = w.geld >= p && k > 0, bx = x + CW - 106;
  knopfZ(bx, by + 10, 98, 60, ok ? '#ffd21f' : '#2b4d6e', ok ? '#e0a800' : '#173048'); txt(`KAUFEN ×${k}`, bx + 49, by + 26, 14, ok ? '#1d1d1b' : '#c9d7e4', 'center', true, false); txt(euro(p), bx + 49, by + 47, 14, ok ? '#1d1d1b' : '#c9d7e4', 'center', true, false);
  hit(bx, by + 10, 98, 60, () => { const vorO = ofenAnzahl(w, i); if (kaufen(i)) { konfettiKauf(bx + 49, by + 20); if (ofenAnzahl(w, i) !== vorO) cacheLeeren(); } });
  g.restore();
}
function konfettiKauf(x, y) { for (let k = 0; k < 6; k++) partikel({ x: x + (Math.random() - .5) * 60, y, vx: (Math.random() - .5) * 60, vy: -40 - Math.random() * 40, max: .8, s: 2, typ: 'funke', g: 120 }); }
function kaufenEins(i) { const m = S.modus; S.modus = 0; const r = kaufen(i); S.modus = m; return r; }
const LICHT = { bruch: [[60, 150], [300, 60]], brecher: [[200, 64], [304, 130]], sieb: [[188, 40]], band: [[300, 26], [120, 120]], ofen: [[72, 60], [158, 60], [244, 60]], loesch: [[193, 80]], muehle: [[120, 120], [230, 130]], labor: [[120, 90], [220, 90], [170, 150]], verladung: [[80, 110], [170, 110], [260, 110]], bahn: [[195, 60]] };
function goldenerLkw() { GL.an = false; const w = W(), b = Math.max(80, rateWerk(w, false) * 90); verdienen(b, w); S.stat.lkw++; fanfare(); konfetti(GL.x, 170, 50); textFX(GL.x, 160, '+' + euro(b), '#ffe36a', 20); toastF(`🚛 Goldener LKW: +${euro(b)}`); }
let letzteZeit = performance.now(), schneeT = 0;
function zeichnen(dt) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1a1612'; g.fillRect(0, 0, cv.width, cv.height);
  const sh = SHAKE > 0 ? (Math.random() - .5) * SHAKE : 0; SHAKE = Math.max(0, SHAKE - dt * 25);
  g.setTransform(SK, 0, 0, SK, sh * SK, (sh * .6 - scrollY) * SK); HIT.length = 0;
  if (scrollY < KH) kopfZeichnen(dt);
  const w = W(); for (let i = 0; i < w.n.length; i++) { const y = kartenY(i); if (y + CH < scrollY - 10 || y > scrollY + VH + 10) continue; karteZeichnen(w, i, y, dt); }
  const fy = kartenY(w.n.length); if (fy < scrollY + VH && WD().gr !== 'g') { txt('Mehr Anlagen gibt es in mittleren', LW / 2, fy + 14, 14, '#8fa6bb', 'center', false); txt('und großen Werken – siehe 🗺 Karte', LW / 2, fy + 32, 14, '#8fa6bb', 'center', false); }
  g.setTransform(SK, 0, 0, SK, sh * SK, sh * .6 * SK); partikelZeichnen(dt, scrollY);
  if (WINTER || EVENT_WETTER) { schneeT += dt; g.fillStyle = EVENT_WETTER ? 'rgba(160,190,230,.6)' : 'rgba(255,255,255,.85)'; const r = zufall(77); for (let k = 0; k < 70; k++) { const sx = (r() * LW + Math.sin(schneeT + k) * 10 + (EVENT_WETTER ? -schneeT * 80 : 0)) % LW, sy = (r() * VH + schneeT * (EVENT_WETTER ? 300 : 30 + r() * 30)) % VH; if (EVENT_WETTER) g.fillRect((sx + LW) % LW, sy, 1, 7); else g.fillRect((sx + LW) % LW, sy, 2, 2); } }
  if (BLITZ > 0) { g.fillStyle = `rgba(255,255,255,${BLITZ})`; g.fillRect(0, 0, LW, VH); BLITZ = Math.max(0, BLITZ - dt * 3); }
}
let EVENT_WETTER = false;
/* ---------- Eingabe ---------- */
let zieh = null;
cv.addEventListener('pointerdown', e => { zieh = { y: e.clientY, x: e.clientX, s: scrollY, t: performance.now(), bew: false, ly: e.clientY, lt: performance.now() }; vy = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
cv.addEventListener('pointermove', e => { if (!zieh) return; const dy = e.clientY - zieh.y; if (Math.abs(dy) > 8) zieh.bew = true; if (zieh.bew) { const sk = cv.clientWidth / LW; scrollY = Math.max(0, Math.min(gesamtH() - VH, zieh.s - dy / sk)); const nt = performance.now(); vy = -(e.clientY - zieh.ly) / sk / Math.max(1, nt - zieh.lt) * 1000; zieh.ly = e.clientY; zieh.lt = nt; } });
cv.addEventListener('pointerup', e => { if (!zieh) return; if (!zieh.bew) { const r = cv.getBoundingClientRect(), sk = r.width / LW, x = (e.clientX - r.left) / sk, y = (e.clientY - r.top) / sk + scrollY; for (let k = HIT.length - 1; k >= 0; k--) { const h = HIT[k]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { h.fn(); break; } } } else vy = Math.max(-3000, Math.min(3000, vy)); zieh = null; });
cv.addEventListener('wheel', e => { scrollY = Math.max(0, Math.min(gesamtH() - VH, scrollY + e.deltaY * .6)); e.preventDefault(); }, { passive: false });
function scrollen(dt) { if (zieh || Math.abs(vy) < 5) return; scrollY = Math.max(0, Math.min(gesamtH() - VH, scrollY + vy * dt)); vy *= Math.pow(.05, dt); }
