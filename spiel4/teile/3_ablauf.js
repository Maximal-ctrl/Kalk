
/* =====================================================================
   ABLAUF: Arbeiter in den Sohlen, Förderkorb, LKW an der Oberfläche
   ===================================================================== */
const OBEN = 300, ETAGE = 132, LW = 390;            // Weltmaße (logische Pixel)
const sohleY = i => OBEN + i * ETAGE;              // Oberkante Sohle i
const BOX_X = 84, WAND_X = 352, ARB_X0 = 150;
const RT = { arbeiter: [], korb: { y: OBEN - 46, zust: 'oben', ziel: 0, last: 0, t: 0, auto: false }, lkw: [], partikel: [], schwebe: [] };
function arbeiterAnpassen() {
  S.sohlen.forEach((s, i) => { const n = arbeiter(s.lv); RT.arbeiter[i] = RT.arbeiter[i] || []; while (RT.arbeiter[i].length < n) { const k = RT.arbeiter[i].length; RT.arbeiter[i].push({ x: ARB_X0 + 6 + k * 4, zust: 'warte', t: 0, last: 0, k, an: false }); } });
  const n = lkwAnzahl(S.lkw.lv); while (RT.lkw.length < n) RT.lkw.push({ x: 300, zust: 'warte', t: 0, last: 0, k: RT.lkw.length });
}
function zyklusZeit() { return 2 * T_WEG + T_ARBEIT; }
function sohleStart(i) { const L = RT.arbeiter[i]; if (!L) return false; let neu = false; for (const a of L) if (a.zust === 'warte') { a.zust = 'hin'; a.t = 0; neu = true; } return neu; }
function korbStart() { const K = RT.korb; if (K.zust !== 'oben') return false; K.zust = 'runter'; K.ziel = 0; return true; }
function lkwStart() { let neu = false; for (const l of RT.lkw) if (l.zust === 'warte') { l.zust = 'hin'; l.t = 0; neu = true; } return neu; }
function schwebeZahl(x, y, t, c = '#ffd21f') { RT.schwebe.push({ x, y, t, c, l: 1.1 }); }
function tick(dt) {
  arbeiterAnpassen();
  // Sohlen
  S.sohlen.forEach((s, i) => { const L = RT.arbeiter[i], auto = !!mgrAn('sohle', i), rate = sohleRateEff(i), n = L.length, lauf = (WAND_X - 14 - ARB_X0);
    for (const a of L) {
      if (a.zust === 'warte') { if (auto) { a.zust = 'hin'; a.t = 0; } else continue; }
      a.t += dt; const versatz = a.k * 9;
      if (a.zust === 'hin') { a.x = ARB_X0 + 6 + (lauf - versatz) * Math.min(1, a.t / T_WEG); if (a.t >= T_WEG) { a.zust = 'abbau'; a.t = 0; } }
      else if (a.zust === 'abbau') { if (Math.random() < dt * 6 && RT.partikel.length < 300) RT.partikel.push({ x: WAND_X - 6 - versatz, y: sohleY(i) + 86 + (Math.random() - .5) * 20, vx: -20 - Math.random() * 40, vy: -30 - Math.random() * 30, l: .5, c: '#efe9da' }); if (a.t >= T_ARBEIT) { a.zust = 'zurueck'; a.t = 0; a.last = rate * zyklusZeit() / n; } }
      else if (a.zust === 'zurueck') { a.x = ARB_X0 + 6 + (lauf - versatz) * (1 - Math.min(1, a.t / T_WEG)); if (a.t >= T_WEG) { s.box += a.last; if (!auto && a.k === 0) schwebeZahl(BOX_X + 30, sohleY(i) + 40, '+' + zahl(a.last * n)); a.last = 0; a.zust = 'warte'; a.t = 0; } }
    } });
  // Förderkorb
  const K = RT.korb, autoK = !!mgrAn('korb', 0), v = ETAGE / (T_ETAGE / korbTempoEff()), cap = korbLastEff(), stopY = i => sohleY(i) + 62;
  if (K.zust === 'oben' && autoK) { K.zust = 'runter'; K.ziel = 0; }
  if (K.zust === 'runter') { const z = stopY(K.ziel); K.y = Math.min(z, K.y + v * dt); if (K.y >= z) { K.zust = 'laden'; K.t = 0; } }
  else if (K.zust === 'laden') { K.t += dt; if (K.t >= T_LADEN / korbTempoEff()) { const s = S.sohlen[K.ziel], nimm = Math.min(s.box, cap - K.last); s.box -= nimm; K.last += nimm; if (K.last < cap * .999 && K.ziel + 1 < S.sohlen.length && S.sohlen.slice(K.ziel + 1).some(x => x.box > 0)) { K.ziel++; K.zust = 'runter'; } else K.zust = 'hoch'; } }
  else if (K.zust === 'hoch') { K.y = Math.max(OBEN - 46, K.y - v * dt); if (K.y <= OBEN - 46) { K.zust = 'entladen'; K.t = 0; } }
  else if (K.zust === 'entladen') { K.t += dt; if (K.t >= T_ENTLADEN / korbTempoEff()) { S.oben += K.last; if (!autoK && K.last > 0) schwebeZahl(110, OBEN - 70, '+' + zahl(K.last), '#9be7ff'); K.last = 0; K.zust = 'oben'; } }
  // LKW an der Oberfläche
  const autoL = !!mgrAn('lkw', 0), tl = T_LKW / lkwTempoEff(), capL = lkwLastEff();
  for (const l of RT.lkw) {
    if (l.zust === 'warte') { if (autoL) { l.zust = 'hin'; l.t = -l.k * tl / RT.lkw.length * .5 * (l.erst ? 0 : 1); l.erst = true; } else continue; }
    l.t += dt; if (l.t < 0) continue; const f = l.t / tl;
    if (f < .38) l.x = 300 - (300 - 158) * (f / .38), l.dir = -1;
    else if (f < .5) { l.x = 158; if (!l.geladen) { l.geladen = true; const nimm = Math.min(S.oben, capL); S.oben -= nimm; l.last = nimm; } }
    else if (f < .88) l.x = 158 + (300 - 158) * ((f - .5) / .38), l.dir = 1;
    else { l.x = 300; if (l.last > 0) { const b = l.last; verdienen(b); schwebeZahl(318, OBEN - 96, '+' + euro(b)); if (!autoL || Math.random() < .25) kasse(); if (typeof muenzFlug === 'function') muenzFlug(316, OBEN - 50, autoL ? 2 : 5); l.last = 0; } }
    if (f >= 1) { l.t = 0; l.geladen = false; if (!autoL) { l.zust = 'warte'; l.x = 300; } }
  }
  // Effekte
  for (const p of RT.partikel) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; p.l -= dt; } RT.partikel = RT.partikel.filter(p => p.l > 0);
  for (const z of RT.schwebe) { z.y -= 26 * dt; z.l -= dt; } RT.schwebe = RT.schwebe.filter(z => z.l > 0);
  // Barriere
  if (S.barriere && S.barriere.bis && jetzt() >= S.barriere.bis) { barriereFertig(S.barriere.i); S.barriere = null; fanfare(); toast('💥 Gesteinsschicht weggesprengt! Neue Sohle kann gebaut werden.'); render(); }
}
// Schnelldurchlauf, wenn der Tab im Hintergrund war (Kette im Dauerbetrieb)
function vorspulen(sek) { const r = kette(true).min + andereMinenRate(); if (r > 0 && sek > 0) verdienen(r * sek); return r * sek; }

/* ---------- Preise (skalieren mit dem Wert des Standorts) ---------- */
const KM = () => STANDORTE[S.mine || 0].mult;
const preisSohleBauen = i => sohleBauen(i) * KM();
const preisBarriere = i => barriereKosten(i) * KM();
const preisManager = b => managerPreis(b, S.nGekauft[b]) * KM() * (1 - .08 * sk('mgr'));
const preisPrestige = () => prestigeKosten(S.prestige) * KM();
/* ---------- Kaufen ---------- */
let kaufModus = 1;
const Q = { sohle: 1.07, korb: 1.072, lkw: 1.072 };
function stufe(b, i) { return b === 'sohle' ? S.sohlen[i].lv : S[b].lv; }
function einzelKosten(b, i, lv) { return (b === 'sohle' ? sohleKosten(i, lv) : b === 'korb' ? korbKosten(lv) : lkwKosten(lv)) * kostenFaktor(b, i) * KM(); }
function maxStufe(b) { return b === 'sohle' ? MAX_LV_SOHLE : MAX_LV_TECHNIK; }
function kaufInfo(b, i, modus = kaufModus) {
  const lv = stufe(b, i), q = Q[b], c0 = einzelKosten(b, i, lv), rest = maxStufe(b) - lv; if (rest <= 0) return { n: 0, k: 0, lv };
  let n; if (modus === 'max') n = Math.max(1, Math.min(rest, Math.floor(Math.log(S.geld * (q - 1) / c0 + 1) / Math.log(q)))); else if (modus === 'ms') { const ms = (b === 'sohle' ? MS_SOHLE : MS_TECHNIK).find(x => x > lv); n = (ms || lv + 1) - lv; } else n = Math.min(rest, modus);
  return { n, k: c0 * (Math.pow(q, n) - 1) / (q - 1), lv };
}
function kaufen(b, i) {
  const { n, k, lv } = kaufInfo(b, i); if (n < 1 || S.geld < k) { ton(160, .15, 'sawtooth', .04); return false; }
  S.geld -= k; if (b === 'sohle') S.sohlen[i].lv += n; else S[b].lv += n; zaehle('upgrade', n);
  const ms = b === 'sohle' ? MS_SOHLE : MS_TECHNIK, neu = lv + n, m = ms.filter(x => x > lv && x <= neu);
  ton(700 + Math.min(500, n * 6), .06, 'square', .035); if (m.length) { fanfare(); toast(b === 'sohle' ? `⭐ Meilenstein Stufe ${m[m.length - 1]}: Abbau x2!` : `⭐ Meilenstein Stufe ${m[m.length - 1]}: Ladung erhöht!`); }
  const alt = b === 'sohle' ? arbeiter(lv) : b === 'lkw' ? lkwAnzahl(lv) : 0, jetztN = b === 'sohle' ? arbeiter(neu) : b === 'lkw' ? lkwAnzahl(neu) : 0; if (jetztN > alt) toast(b === 'sohle' ? `👷 Neuer Arbeiter in Sohle ${i + 1}!` : '🚛 Neuer LKW!');
  arbeiterAnpassen(); return true;
}
function sohleBauenKauf() {
  const i = S.sohlen.length; if (i >= MAX_SOHLEN) return; if (BARRIEREN.includes(i) && !(S.barriereFrei || []).includes(i)) return;
  const k = preisSohleBauen(i); if (S.geld < k) { ton(160, .15, 'sawtooth', .04); return; }
  S.geld -= k; S.sohlen.push({ lv: 1, box: 0 }); S.stat.gebaut++; zaehle('sohle'); arbeiterAnpassen(); fanfare(); zeigeFakt(i); render(); speichern();
}
function barriereStart() { const i = S.sohlen.length, k = preisBarriere(i); if (S.geld < k || S.barriere) return; S.geld -= k; S.barriere = { i, bis: jetzt() + barriereZeit(i) * 1000 }; ton(200, .4, 'sawtooth', .05, 80); toast(`🧨 Sprengung vorbereitet: ${dauer(barriereZeit(i))}`); render(); }
function barriereSofort() { if (!S.barriere) return; const p = Math.max(1, Math.ceil((S.barriere.bis - jetzt()) / 60000)); if (S.dia < p) return toast('Zu wenig 💎'); S.dia -= p; S.barriere.bis = jetzt(); }
function barriereFertig(i) { S.barriereFrei = [...(S.barriereFrei || []), i]; }

/* ---------- Manager ---------- */
function managerKaufen(b) { const p = preisManager(b); if (S.geld < p) { ton(160, .15, 'sawtooth', .04); return null; } S.geld -= p; S.nGekauft[b]++; const m = managerNeu(b); S.manager.push(m); S.stat.angestellt++; zaehle('manager'); fanfare(); return m; }
function managerSetzen(m, ort) { const alt = ort ? mgrAn(ort.b, ort.i) : null; if (alt) alt.ort = null; m.ort = ort; arbeiterAnpassen(); }
function faehigkeit(m) { if (!m || jetzt() < m.cd) return; const R = RANG[m.s]; const d = R.dauer * (1 + .15 * sk('faehig')); m.bis = jetzt() + d * 1000; m.cd = jetzt() + (d + R.cd) * 1000; S.stat.faehig++; zaehle('faehig'); fanfare(); toast(`${FAEHIG_IC[m.typ]} ${m.name}: ${FAEHIG_TEXT[m.typ](R)} für ${R.dauer} s!`); render(); }
function managerEntlassen(m) { S.manager = S.manager.filter(x => x !== m); S.geld += managerPreis(m.b, Math.max(0, S.nGekauft[m.b] - 1)) * KM() * .25; render(); }

/* ---------- Prestige ---------- */
function prestigeMoeglich() { return S.sohlen.length >= prestigeMindestSohlen(S.prestige) && S.geld >= preisPrestige(); }
function prestigeMachen() {
  if (!prestigeMoeglich()) return; const kost = preisPrestige(); S.prestige++; S.stat.prestiges++;
  Object.assign(S, { geld: 0, gesamtLauf: 0, sohlen: [{ lv: 1, box: 0 }], korb: { lv: 1 }, lkw: { lv: 1 }, oben: 0, barriere: null, barriereFrei: [] });
  S.manager.forEach(m => { if (m.ort && m.ort.b === 'sohle' && m.ort.i > 0) m.ort = null; });
  RT.arbeiter = []; RT.lkw = []; Object.assign(RT.korb, { y: OBEN - 46, zust: 'oben', last: 0 }); S.dia += 5 + S.prestige * 2 + 2 * sk('dia'); S.sp = (S.sp || 0) + S.prestige; arbeiterAnpassen();
  fanfare(); setTimeout(fanfare, 500); speichern(); scrollY = 0; render();
}
