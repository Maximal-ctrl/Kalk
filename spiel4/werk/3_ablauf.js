/* ---------- Ablauf: Zyklen, Kaufen, Geräte, Werke ---------- */
let toastF = () => {}, effektF = () => {}, popupF = () => {};
function verdienen(b, w, quelle) {
  if (!(b > 0)) return; w = w || W(); w.geld += b; S.gesamt += b; if (w) { w.gesamt += b; w.lauf$ += b; }
  if (w) for (const a of S.auftraege) if (a && !a.fertig && a.prod === w.produkt && Date.now() < a.bis) { a.ist += b; if (a.ist >= a.ziel) { a.fertig = true; toastF(`📦 Auftrag ${a.kunde} erfüllt – abholen!`); fanfare(); } }
}
function tickWerk(w, dt, aktiv) {
  if (w.umruest > 0) { w.umruest = Math.max(0, w.umruest - dt); if (!w.umruest && aktiv) toastF(`🔀 Umgerüstet auf ${PK[w.produkt].n}`); }
  for (let i = 0; i < w.n.length; i++) {
    if (!w.n[i] || w.stoer[i]) continue; if (w.az[i]) w.lauf[i] = true; if (!w.lauf[i]) continue;
    const z = zyklus(w, i); w.prog[i] += dt / z;
    if (w.prog[i] >= 1) {
      const k = Math.floor(w.prog[i]), g = gewinn(w, i) * (w.az[i] ? k : 1); verdienen(g, w); if (aktiv) effektF('fertig', i, g);
      if (w.az[i]) w.prog[i] -= k; else { w.prog[i] = 0; w.lauf[i] = false; }
    }
  }
}
function tippen(i) {
  const w = W(); if (!w.n[i]) return;
  if (w.stoer[i]) return popupF('stoerung', i);
  if (!w.lauf[i] && !w.az[i]) { w.lauf[i] = true; w.prog[i] = 0; klick(); }
  if (i === 0) { const b = gewinn(w, 0) * .6 * (1 + .25 * fo('spreng')); verdienen(b, w); S.stat.tipp++; effektF('spreng', 0, b); }
  if (S.tutorial === 0) tutorialWeiter(1);
}
function kaufen(i) {
  const w = W(), k = kaufMenge(w, i), p = preisN(w, i, k);
  if (W().geld < p || k < 1) { ton(160, .15, 'sawtooth', .04); return false; }
  const m0 = meilenstein(w.n[i]); W().geld -= p; w.n[i] += k; S.stat.gekauft += k; kaching();
  if (meilenstein(w.n[i]) > m0) { effektF('meilen', i); fanfare(); toastF(`⭐ ${ANLAGEN[anlId(w, i)].n}: ${meilenstein(w.n[i]) <= MEILEN_TEMPO ? 'Tempo x2' : 'Gewinn x2'}!`); }
  if (i === 0 && S.tutorial === 1) tutorialWeiter(2);
  return true;
}
function geraetKaufen(i, g, anzahl = 1) {
  const w = W(); let n = 0;
  while (n < anzahl && w.g[i][g] < GERAET_MAX) { const p = preisGeraet(w, i, g); if (W().geld < p) break; W().geld -= p; w.g[i][g]++; n++; }
  if (!n) { ton(160, .15, 'sawtooth', .04); return 0; }
  S.stat.geraete += n; kaching(); effektF('geraet', i); if (S.tutorial === 3) tutorialWeiter(4); return n;
}
// Günstigstes lohnendes Upgrade (Anlage oder Gerät) automatisch kaufen
function besteUpgrades(max = 200) {
  const w = W(); let n = 0;
  for (let s = 0; s < max; s++) {
    let best = null;
    for (let i = 0; i < w.n.length; i++) {
      if (!w.n[i] && i > 0 && !w.n[i - 1]) continue;
      const r0 = Math.max(1e-9, rateAnl(w, i) || gewinn(w, i) / zyklus(w, i)), z = naechsterMeilen(w.n[i]), k = z ? Math.min(z - w.n[i], 25) : 10;
      const pa = preisN(w, i, k), gain = (w.n[i] ? r0 * k / w.n[i] * (z && k === z - w.n[i] ? 2 : 1) : P_ERTRAG[i] * WD(w).wert / P_ZEIT[i]);
      const c1 = { typ: 'a', i, k, p: pa, wert: gain / pa }; if (!best || c1.wert > best.wert) best = c1;
      if (w.n[i]) for (let g = 0; g < 3; g++) if (w.g[i][g] < GERAET_MAX) { const p = preisGeraet(w, i, g), f = [0.6, 0.2, 0.15][g]; const c = { typ: 'g', i, g, p, wert: r0 * f / p }; if (c.wert > best.wert) best = c; }
    }
    if (!best || best.p > W().geld) break; W().geld -= best.p; n++;
    if (best.typ === 'a') { w.n[best.i] += best.k; S.stat.gekauft += best.k; } else { w.g[best.i][best.g]++; S.stat.geraete++; }
  }
  if (n) { kaching(); fanfare(); effektF('meilen', 0); } else ton(160, .15, 'sawtooth', .04); return n;
}
function azubiKaufen(i) {
  const w = W(), p = preisAzubi(w, i); if (w.az[i] || W().geld < p) return ton(160, .15, 'sawtooth', .04);
  W().geld -= p; w.az[i] = true; w.lauf[i] = true; fanfare(); effektF('azubi', i); if (S.tutorial === 2) tutorialWeiter(3);
}
function produktWaehlen(p, w = W()) { if (w.produkt === p || !produktMoeglich(w, PK[p])) return; w.produkt = p; w.umruest = 20 * (1 - .2 * fo('umruest')); S.stat.wechsel++; }
function autoHaendler() {
  if (!S.projekte.p10) return; for (const w of Object.values(S.werke)) { if (w.umruest) continue; let best = w.produkt, bw = produktFaktor(w);
    for (const p of PRODUKTE) if (produktMoeglich(w, p)) { const f = produktPreis(p, WD(w)); if (f > bw * 1.25) { bw = f; best = p.id; } } if (best !== w.produkt) produktWaehlen(best, w); }
}
/* ---------- Werke auf der Weltkarte ---------- */
function werkKaufen(key) {
  const d = WK[key]; if (S.werke[key] || W().geld < d.kosten) return false; W().geld -= d.kosten; const start = W(); S.werke[key] = werkNeu(key); S.aktiv = key; fanfare(); setTimeout(fanfare, 400); return true;
}
function werkWechseln(key) { if (!S.werke[key] || key === S.aktiv) return; S.aktiv = key; klick(); }
function modernisieren() {
  const w = W(), b = briefeNeu(w); if (b < 1) return false; S.briefe += b; const alt = w; S.werke[w.key] = werkNeu(w.key); Object.assign(S.werke[w.key], { gesamt: alt.gesamt, bv: alt.bv + b, modern: alt.modern + 1, produkt: alt.produkt });
  S.stat.modern++; fanfare(); return b;
}
/* ---------- Großprojekte ---------- */
const naechstesProjekt = () => PROJEKTE.find(p => !S.projekte[p.id]);
function projektStarten() { const p = naechstesProjekt(); if (!p || S.projekt || W().geld < p.kosten) return false; W().geld -= p.kosten; S.projekt = { id: p.id, bis: Date.now() + p.min * 60e3 }; fanfare(); return true; }
function projektFertigPruefen() {
  if (!S.projekt || Date.now() < S.projekt.bis) return; const p = PROJEKTE.find(x => x.id === S.projekt.id); S.projekte[p.id] = true; S.projekt = null; S.stat.projekte++; if (p.w.dia) S.dia += p.w.dia; fanfare(); setTimeout(fanfare, 500); toastF(`🏗 Großprojekt fertig: ${p.n}!`); effektF('projekt');
}
const projektSofortPreis = () => S.projekt ? Math.max(1, Math.ceil((S.projekt.bis - Date.now()) / 60e3 / 6)) : 0;
/* ---------- Kundenaufträge ---------- */
const auftragPlaetze = () => 3 + projektW('auftrag');
function verfuegbareProdukte() { const s = new Set(); for (const w of Object.values(S.werke)) for (const p of PRODUKTE) if (produktMoeglich(w, p)) s.add(p.id); return [...s]; }
function auftragNeu(gross) {
  const P = verfuegbareProdukte(); if (!P.length) return null; const K = KUNDEN.filter(k => k.p.some(p => P.includes(p))), k = K[Math.random() * K.length | 0] || KUNDEN[3], pr = k.p.filter(p => P.includes(p))[0] || P[0];
  const min = gross ? 60 + Math.random() * 120 | 0 : 8 + Math.random() * 17 | 0, r = Math.max(1, rateGesamt()), ziel = Math.max(50, r * min * 60 * (gross ? .45 : .3));
  return { kunde: k.n, ic: k.ic, text: k.t, prod: pr, ziel, ist: 0, bis: Date.now() + min * 60e3 * (gross ? 1.6 : 1.4), min, lohn: ziel * (gross ? 2 : 1.2) * (1 + .2 * fo('labor')), dia: gross ? 5 : 1 + (Math.random() < .3 ? 1 : 0), kiste: gross ? 'eisen' : Math.random() < .15 ? 'holz' : null, gross };
}
function auftraegeAuffuellen() {
  if (!S.werke[S.aktiv] || W().n[1] < 1) return; while (S.auftraege.length < auftragPlaetze()) S.auftraege.push(null);
  S.auftraege = S.auftraege.map((a, k) => { if (a && !a.fertig && Date.now() > a.bis) { toastF(`⌛ Auftrag ${a.kunde} abgelaufen`); return null; } if (!a && Date.now() > (S.auftragAb || 0)) return auftragNeu(k === 2); return a; });
}
function auftragAbholen(k) { const a = S.auftraege[k]; if (!a || !a.fertig) return; verdienen(a.lohn, null); S.dia += a.dia; S.stat.auftrag++; S.auftraege[k] = null; S.auftragAb = Date.now() + 60e3; fanfare(); if (a.kiste) setTimeout(() => kisteOeffnen(a.kiste, true), 300); return a; }
/* ---------- Meister-Kisten ---------- */
function kisteOeffnen(id, gratis) {
  const K = KISTEN.find(k => k.id === id); if (!gratis) { if (S.dia < K.preis) return toastF('Zu wenig 💎'); S.dia -= K.preis; }
  const g = fo('glueck'), r = Math.random(); let s = 0, acc = 0; const ch = K.ch.map((c, i) => i ? c * (1 + g * .15) : c); const sum = ch.reduce((a, b) => a + b, 0);
  for (let i = 3; i >= 0; i--) { acc += ch[i] / sum; if (r < acc) { s = i; break; } }
  const res = []; for (let n = 0; n < K.k; n++) { const ss = n === 0 ? s : Math.random() < .7 ? 0 : 1, kand = MEISTER.filter(m => m.s === ss), m = kand[Math.random() * kand.length | 0], alt = S.karten[m.id] || 0;
    S.karten[m.id] = Math.min(5, alt + 1); if (alt >= 5) S.dia += 2; if (!S.meister[m.a] || meisterMult(m.a) < SELTEN[m.s].mult * (1 + .25 * (S.karten[m.id] - 1))) S.meister[m.a] = m.id; res.push({ m, alt }); }
  S.stat.kisten++; fanfare(); popupF('kiste', res); speichern();
}
function faehigkeit(a) { const id = S.meister[a]; if (!id || Date.now() < (S.faehigCd[a] || 0)) return; const r = SELTEN[MK[id].s]; S.faehigBis[a] = Date.now() + r.dauer * 1e3; S.faehigCd[a] = Date.now() + 8 * 60e3; S.stat.faehig++; fanfare(); }
/* ---------- Boost & Rad ---------- */
function boostStarten(dia) { if (dia) { if (S.dia < 5) return toastF('Zu wenig 💎'); S.dia -= 5; } else { if (S.boostLadung < 1) return; S.boostLadung--; if (!S.boostAb) S.boostAb = Date.now(); } S.boostBis = Math.max(Date.now(), S.boostBis) + 20 * 60e3; fanfare(); }
function boostLaden() { if (S.boostLadung >= 3) { S.boostAb = 0; return; } if (S.boostAb && Date.now() - S.boostAb > 30 * 60e3) { S.boostLadung++; S.boostAb = S.boostLadung < 3 ? Date.now() : 0; } }
/* ---------- Offline ---------- */
function offlineErtrag() {
  const weg = Math.min(offlineMax(), (Date.now() - (S.zeit || Date.now())) / 1000); if (weg < 60) return null; let b = 0, t = (S.zeit || Date.now()) / 1000;
  for (const w of Object.values(S.werke)) { w.umruest = Math.max(0, w.umruest - weg); for (let i = 0; i < w.n.length; i++) if (w.az[i]) { w.stoer[i] = false; { const x = gewinn(w, i, t + weg / 2) / zyklus(w, i) * weg; w.geld += x; w.gesamt += x; S.gesamt += x; b += x; } } }
  return b > 0 ? { b, weg } : null;
}
/* ---------- Störungen & Events (mit Puzzle) ---------- */
let stoerT = 90 + Math.random() * 60;
function stoerungTick(dt) {
  stoerT -= dt; if (stoerT > 0) return; stoerT = (70 + Math.random() * 110) / Math.pow(.88, fo('wartung'));
  const w = W(), kand = w.n.map((n, i) => n > 0 && !w.stoer[i] ? i : -1).filter(i => i >= 0); if (kand.length < 2 || S.tutorial < 4) return;
  const i = kand[Math.random() * kand.length | 0]; w.stoer[i] = true; w.stoerArt = w.stoerArt || {}; w.stoerArt[i] = Math.random() * 3 | 0; effektF('stoer', i); ton(220, .3, 'sawtooth', .05, 110); toastF(`⚠ Störung: ${ANLAGEN[anlId(w, i)].n} – antippen und reparieren!`);
}
function stoerungBeheben(i) { const w = W(); w.stoer[i] = false; S.stat.stoer++; const b = rateWerk(w, false) * 20 * (1 + .5 * fo('wartung')) + 10; verdienen(b, w); fanfare(); effektF('repariert', i, b); return b; }
