'use strict';
/* =====================================================================
   KALK-MINE · Idle-Tycoon im Stil von Idle Miner Tycoon
   Kreislauf: Sohlen bauen Kalkstein ab → Förderkorb holt ihn hoch →
   LKW bringen ihn ins Werk → Geld. Manager automatisieren, Fähigkeiten
   boosten, Upgrades vergrößern den Engpass, Prestige vervielfacht.
   ===================================================================== */
// ÖKONOMIE-START (reine Rechenfunktionen, auch für die Simulation)
const MAX_SOHLEN = 30, BARRIEREN = [5, 10, 15, 20, 25];
const MS_SOHLE = [10, 25, 50, 100, 150, 200, 300, 400, 500, 600, 700, 800], MAX_LV_SOHLE = 800;
const MS_TECHNIK = [25, 50, 100, 200, 400, 600, 800, 1000, 1200, 1600, 2000], MAX_LV_TECHNIK = 2400;
const ARBEITER_AB = [1, 10, 40, 100, 200, 400], LKW_AB = [1, 20, 80, 200, 400, 800];
const msMult = (lv, ms) => { let m = 1; for (const x of ms) if (lv >= x) m *= 2; return m; };
const sohleBasis = i => 1.5 * Math.pow(7, i);                       // €/s auf Stufe 1
const sohleRate = (i, lv) => lv <= 0 ? 0 : sohleBasis(i) * lv * msMult(lv, MS_SOHLE);
const sohleKosten = (i, lv) => 8 * Math.pow(7, i) * Math.pow(1.07, lv - 1) * (i ? 1.6 : 1); // Kosten von lv → lv+1
const sohleBauen = i => i === 0 ? 0 : 50 * Math.pow(9.2, i);
const barriereKosten = i => sohleBauen(i) * 3, barriereZeit = i => 20 * i;   // Sekunden
const arbeiter = lv => ARBEITER_AB.filter(x => lv >= x).length;
const lkwAnzahl = lv => LKW_AB.filter(x => lv >= x).length;
const korbLast = lv => 18 * Math.pow(1.066, lv - 1) * (1 + (lv - 1) / 25) * msMult(lv, MS_TECHNIK) / Math.pow(1.5, MS_TECHNIK.filter(x => lv >= x).length);
const korbTempo = lv => Math.min(4, 1 + (lv - 1) / 90);               // Faktor auf die Fahrzeit
const korbKosten = lv => 10 * Math.pow(1.072, lv - 1);
const lkwLast = lv => 16 * Math.pow(1.066, lv - 1) * (1 + (lv - 1) / 25) / lkwAnzahl(lv) * Math.pow(1.33, MS_TECHNIK.filter(x => lv >= x).length);
const lkwTempo = lv => Math.min(3, 1 + (lv - 1) / 140);
const lkwKosten = lv => 10 * Math.pow(1.072, lv - 1);
const T_ETAGE = .55, T_LADEN = .45, T_ENTLADEN = .5, T_LKW = 4.2, T_ARBEIT = 2.6, T_WEG = 1.3;
function korbDurchsatz(lv, tiefe, f = 1, tf = 1) { if (tiefe <= 0) return 0; const T = 2 * tiefe * T_ETAGE / (korbTempo(lv) * tf) + tiefe * T_LADEN + T_ENTLADEN; return korbLast(lv) * f / T; }
function lkwDurchsatz(lv, f = 1, tf = 1) { return lkwAnzahl(lv) * lkwLast(lv) * f / (T_LKW / (lkwTempo(lv) * tf)); }
const prestigeMult = p => Math.pow(2, p) * (1 + p * .5);
const prestigeKosten = p => 2e8 * Math.pow(80, p);
const prestigeMindestSohlen = p => Math.min(MAX_SOHLEN, 8 + p * 3);
const managerPreis = (bereich, n) => (bereich === 'sohle' ? 60 : 150) * Math.pow(bereich === 'sohle' ? 7.5 : 9, n);
const STANDORTE = [
  { n: 'Steinbruch Hahnstätten', kurz: 'Hahnstätten', ic: '⛰', gestein: 'Kalkstein', mult: 1, kosten: 0, schicht: 0, himmel: ['#3a8fd8', '#bfe6f7'] },
  { n: 'Dolomitbruch im Lahntal', kurz: 'Lahntal', ic: '🏔', gestein: 'Dolomit', mult: 250, kosten: 2e9, schicht: 12, himmel: ['#4a7fc8', '#d8e8f0'] },
  { n: 'Marmor-Tiefbau', kurz: 'Marmor', ic: '🏛', gestein: 'Marmor', mult: 8e4, kosten: 4e12, schicht: 24, himmel: ['#e08a5a', '#ffd8a0'] },
  { n: 'Kreidefelsen an der Küste', kurz: 'Kreideküste', ic: '🌊', gestein: 'Kreide', mult: 3e7, kosten: 8e15, schicht: 34, himmel: ['#2a6fb8', '#a8e0f0'] }
];
// ÖKONOMIE-ENDE


const $ = s => document.querySelector(s);
const SPEICHER = 'kalk-mine-v1';
/* ---------- Zahlen ---------- */
const NAMEN = ['', ' Tsd', ' Mio', ' Mrd', ' Bio', ' Brd', ' Trio', ' Trd', ' Quad', ' Qrd', ' Quin', ' Qnd', ' Sext', ' Sxd'];
function zahl(n) {
  if (!isFinite(n)) return '∞'; if (n < 0) return '−' + zahl(-n);
  if (n < 1000) return n < 10 && !Number.isInteger(n) ? n.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : Math.floor(n).toLocaleString('de-DE');
  const e = Math.floor(Math.log10(n) / 3); if (e < NAMEN.length) { const w = n / Math.pow(1000, e); return w.toLocaleString('de-DE', { maximumFractionDigits: w < 10 ? 2 : w < 100 ? 1 : 0 }) + NAMEN[e]; }
  return n.toExponential(2).replace('.', ',');
}
const euro = n => zahl(n) + ' €';
function dauer(s) { s = Math.max(0, s); if (s < 60) return Math.ceil(s) + ' s'; if (s < 3600) return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + ' min'; return Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min'; }

/* ---------- Manager ---------- */
const RANG = [
  { n: 'Junior', f: '#8fd16a', dauer: 60, cd: 600, x: 2, red: .3 },
  { n: 'Senior', f: '#70ceec', dauer: 90, cd: 720, x: 3, red: .45 },
  { n: 'Executive', f: '#d08cff', dauer: 120, cd: 900, x: 5, red: .6 },
  { n: 'Super-Manager', f: '#ffd21f', dauer: 180, cd: 1200, x: 10, red: .75 }
];
const sk = id => (S.skill && S.skill[id]) || 0;
const FAEHIG = { sohle: ['tempo', 'kosten'], korb: ['last', 'speed', 'kosten'], lkw: ['last', 'speed', 'kosten'] };
const FAEHIG_TEXT = { tempo: (r) => `Abbau x${r.x}`, last: r => `Ladung x${r.x}`, speed: r => `Tempo x${r.x}`, kosten: r => `Upgrades −${Math.round(r.red * 100)} %` };
const FAEHIG_IC = { tempo: '⛏', last: '📦', speed: '⚡', kosten: '🏷' };
const VORNAMEN = ['Lena', 'Jonas', 'Mia', 'Luca', 'Emma', 'Ben', 'Lea', 'Paul', 'Sophie', 'Finn', 'Marie', 'Elias', 'Hannah', 'Noah', 'Lina', 'Leon', 'Emily', 'Felix', 'Clara', 'Tim', 'Nele', 'Jan', 'Ida', 'Max', 'Greta', 'Ole', 'Frieda', 'Karl', 'Ayla', 'Mehmet', 'Elif', 'Can'];
const BERUFE = [
  { n: 'Baugeräteführer/-in', b: 'sohle', t: 'Fährt Bagger, Radlader und Muldenkipper im Steinbruch.' },
  { n: 'Aufbereitungsmechaniker/-in', b: 'sohle', t: 'Steuert Brech- und Siebanlagen und sorgt für die richtige Körnung.' },
  { n: 'Elektroniker/-in für Betriebstechnik', b: 'korb', t: 'Verdrahtet Motoren und Schaltschränke und programmiert Steuerungen (SPS).' },
  { n: 'Mechatroniker/-in', b: 'korb', t: 'Mechanik, Elektrik und Steuerung in einem – hält Förderanlagen am Laufen.' },
  { n: 'Industriemechaniker/-in', b: 'lkw', t: 'Baut, wartet und repariert Maschinen und Fahrzeuge.' },
  { n: 'Industriekaufmann/-frau', b: 'lkw', t: 'Plant Aufträge, Einkauf und Versand und spricht mit Kunden.' },
  { n: 'Berufskraftfahrer/-in', b: 'lkw', t: 'Bringt den Kalk sicher mit dem LKW zum Kunden.' }
];
const FAKTEN = [
  'Kalkstein besteht hauptsächlich aus Calciumcarbonat (CaCO₃) – oft aus Schalen urzeitlicher Meerestiere.',
  'Im Kalkofen wird Kalkstein bei rund 900 °C zu Branntkalk (CaO) gebrannt, dabei entweicht CO₂.',
  'Branntkalk plus Wasser ergibt Kalkhydrat (Löschkalk) – das wird dabei richtig heiß!',
  'Ohne Kalk kein Stahl: Er bindet im Stahlwerk unerwünschte Stoffe wie Schwefel und Phosphor.',
  'Wasserwerke nutzen Kalk, um saures Trinkwasser zu neutralisieren.',
  'Düngekalk hebt den pH-Wert saurer Böden – die Pflanzen wachsen besser.',
  'Kalk steckt in Mörtel, Putz, Glas, Papier und sogar in Zahnpasta.',
  'Kraftwerke binden mit Kalk den Schwefel aus den Abgasen.',
  'Im Steinbruch wird in Etagen abgebaut – die heißen Sohlen oder Strossen.',
  'Bei einer Sprengung werden zehntausende Tonnen Gestein auf einmal gelöst.',
  'Ein großer Muldenkipper im Steinbruch trägt 60 Tonnen und mehr.',
  'Die Ausbildung zum Elektroniker für Betriebstechnik dauert 3,5 Jahre.'
];
function hashZ(n) { let h = (n * 374761393 + 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function managerNeu(bereich, rang) {
  const id = S.mgrId++, r = rang ?? (Math.random() < .07 ? 2 : Math.random() < .3 ? 1 : 0), typen = FAEHIG[bereich];
  const be = BERUFE.filter(b => b.b === bereich); return { id, b: bereich, s: r, typ: typen[Math.random() * typen.length | 0], name: VORNAMEN[Math.random() * VORNAMEN.length | 0], beruf: be[Math.random() * be.length | 0].n, ort: null, bis: 0, cd: 0 };
}

/* ---------- Zustand ---------- */
function neuerZustand() {
  return { v: 1, geld: 0, gesamt: 0, gesamtLauf: 0, dia: 10, prestige: 0, sohlen: [{ lv: 1, box: 0 }], korb: { lv: 1 }, lkw: { lv: 1 }, oben: 0, manager: [], mgrId: 1, nGekauft: { sohle: 0, korb: 0, lkw: 0 },
    barriere: null, barriereFrei: [], mine: 0, minen: [null], minenFrei: [true], skill: {}, sp: 0, auftraege: null, boostBis: 0, boostLadung: 2, boostAb: 0, radAb: 0, bonusTag: '', serie: 0, zeit: Date.now(), ton: true, tutorial: 0, offlineStufe: 0, erfolge: {},
    stat: { taps: 0, gebaut: 1, prestiges: 0, angestellt: 0, raeder: 0, truhen: 0, faehig: 0, quiz: 0 } };
}
let S = neuerZustand();
try { const g = JSON.parse(localStorage.getItem(SPEICHER)); if (g && g.sohlen) { S = Object.assign(neuerZustand(), g); S.stat = Object.assign(neuerZustand().stat, g.stat || {}); } } catch (e) {}
// Wer den alten Kalkwerk-Tycoon gespielt hat, bekommt seine Kristalle als Startbonus
try { if (!S.altGeprueft) { S.altGeprueft = true; const alt = JSON.parse(localStorage.getItem('kalkwerk-tycoon-v1') || 'null'); if (alt && alt.kristalle) { S.dia += Math.min(200, alt.kristalle); S.altBonus = Math.min(200, alt.kristalle); } } } catch (e) {}
function speichern() { S.zeit = Date.now(); try { localStorage.setItem(SPEICHER, JSON.stringify(S)); } catch (e) {} }

/* ---------- Ton ---------- */
let AC = null;
function ton(f, d = .08, typ = 'square', vol = .04, gleit) {
  if (!S.ton) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = typ; o.frequency.setValueAtTime(f, t); if (gleit) o.frequency.exponentialRampToValueAtTime(gleit, t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (e) {}
}
const klick = () => ton(900, .03, 'square', .025);
const kasse = () => { ton(1318, .05, 'square', .025); setTimeout(() => ton(1760, .1, 'square', .025), 50); };
const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => ton(f, .15, 'square', .045), i * 100));

/* ---------- Wirksame Werte (mit Prestige, Boost, Manager-Fähigkeiten) ---------- */
const jetzt = () => Date.now();
const WINTER = (() => { const m = new Date().getMonth(); return m === 11 || m === 0; })();
function mgrAn(b, i) { return S.manager.find(m => m.ort && m.ort.b === b && (b !== 'sohle' || m.ort.i === i)) || null; }
const faehigAktiv = m => m && jetzt() < m.bis;
const boostAktiv = () => jetzt() < S.boostBis;
function gMult() { return prestigeMult(S.prestige) * (boostAktiv() ? 2 : 1) * dauerMult() * STANDORTE[S.mine || 0].mult; }
const superBei = (b, i) => { const m = mgrAn(b, i); return m && m.s === 3 ? 3 : 1; };
function fx(b, i, typ) { const m = mgrAn(b, i); return faehigAktiv(m) && m.typ === typ ? RANG[m.s] : null; }
function sohleRateEff(i) { const s = S.sohlen[i]; if (!s) return 0; const f = fx('sohle', i, 'tempo'); return sohleRate(i, s.lv) * gMult() * (f ? f.x : 1) * (1 + .15 * sk('abbau')) * superBei('sohle', i); }
function korbLastEff() { const f = fx('korb', 0, 'last'); return korbLast(S.korb.lv) * gMult() * (f ? f.x : 1) * (1 + .15 * sk('korb')) * superBei('korb', 0); }
function korbTempoEff() { const f = fx('korb', 0, 'speed'); return korbTempo(S.korb.lv) * (f ? f.x : 1); }
function lkwLastEff() { const f = fx('lkw', 0, 'last'); return lkwLast(S.lkw.lv) * gMult() * (f ? f.x : 1) * (1 + .15 * sk('lkw')) * superBei('lkw', 0); }
function lkwTempoEff() { const f = fx('lkw', 0, 'speed'); return lkwTempo(S.lkw.lv) * (f ? f.x : 1); }
function kostenFaktor(b, i) { const f = fx(b, i, 'kosten'); return (f ? 1 - f.red : 1) * (1 - .04 * sk('rabatt')); }
// Durchsatz der Kette im Dauerbetrieb (nur Teile mit Manager laufen von allein)
function kette(nurManager) {
  let so = 0; S.sohlen.forEach((s, i) => { if (!nurManager || mgrAn('sohle', i)) so += sohleRateEff(i); });
  const ko = (!nurManager || mgrAn('korb', 0)) ? korbDurchsatz(S.korb.lv, S.sohlen.length, korbLastEff() / korbLast(S.korb.lv), korbTempoEff() / korbTempo(S.korb.lv)) : 0;
  const lk = (!nurManager || mgrAn('lkw', 0)) ? lkwDurchsatz(S.lkw.lv, lkwLastEff() / lkwLast(S.lkw.lv), lkwTempoEff() / lkwTempo(S.lkw.lv)) : 0;
  return { so, ko, lk, min: Math.min(so, ko, lk) };
}
function verdienen(b) { S.geld += b; S.gesamt += b; S.gesamtLauf += b; }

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

/* =====================================================================
   STANDORTE (wie die Kontinente/Minen bei Idle Miner), FORSCHUNG
   (Skill-Baum mit Punkten aus Prestige), TAGESAUFTRÄGE
   ===================================================================== */
const MINE_FELDER = ['sohlen', 'korb', 'lkw', 'oben', 'manager', 'nGekauft', 'barriere', 'barriereFrei', 'prestige', 'gesamtLauf'];
function mineNeu() { return { sohlen: [{ lv: 1, box: 0 }], korb: { lv: 1 }, lkw: { lv: 1 }, oben: 0, manager: [], nGekauft: { sohle: 0, korb: 0, lkw: 0 }, barriere: null, barriereFrei: [], prestige: 0, gesamtLauf: 0 }; }
function mineSnapshot() { const o = {}; for (const f of MINE_FELDER) o[f] = S[f]; return JSON.parse(JSON.stringify(o)); }
function mineWechseln(k) {
  if (k === S.mine || !S.minenFrei[k]) return; S.minen[S.mine] = mineSnapshot(); const m = S.minen[k] || mineNeu(); for (const f of MINE_FELDER) S[f] = m[f]; S.minen[k] = null; S.mine = k;
  RT.arbeiter = []; RT.lkw = []; Object.assign(RT.korb, { y: OBEN - 46, zust: 'oben', last: 0 }); RT.partikel = []; arbeiterAnpassen(); scrollY = 0; fanfare(); toast(`${STANDORTE[k].ic} ${STANDORTE[k].n}`); speichern();
}
function ketteMine(m, k) {
  const hat = (b, i) => m.manager.find(x => x.ort && x.ort.b === b && (b !== 'sohle' || x.ort.i === i)), sup = (b, i) => { const x = hat(b, i); return x && x.s === 3 ? 3 : 1; };
  const mult = prestigeMult(m.prestige) * (boostAktiv() ? 2 : 1) * dauerMult() * STANDORTE[k].mult;
  let so = 0; m.sohlen.forEach((s, i) => { if (hat('sohle', i)) so += sohleRate(i, s.lv) * mult * (1 + .15 * sk('abbau')) * sup('sohle', i); });
  const ko = hat('korb', 0) ? korbDurchsatz(m.korb.lv, m.sohlen.length, mult * (1 + .15 * sk('korb')) * sup('korb', 0)) : 0, lk = hat('lkw', 0) ? lkwDurchsatz(m.lkw.lv, mult * (1 + .15 * sk('lkw')) * sup('lkw', 0)) : 0;
  return Math.min(so, ko, lk);
}
function andereMinenRate() { let r = 0; (S.minen || []).forEach((m, k) => { if (m && k !== S.mine) r += ketteMine(m, k); }); return r; }
function standortFreischalten(k) { const p = STANDORTE[k].kosten; if (S.geld < p || S.minenFrei[k]) return; S.geld -= p; S.minenFrei[k] = true; S.minen[k] = mineNeu(); fanfare(); setTimeout(fanfare, 400); mineWechseln(k); zeigen(`<h2>${STANDORTE[k].ic} NEUER STANDORT!</h2><p class="mitte"><b>${STANDORTE[k].n}</b><br>Hier wird ${STANDORTE[k].gestein} abgebaut – alles ist ${zahl(STANDORTE[k].mult)}-mal so viel wert, kostet aber auch mehr.</p><p class="mitte">Deine anderen Standorte arbeiten mit ihren Managern weiter und bringen Dir Geld.</p><button class="knopf gelb" onclick="zu()">LOS ▶</button>`); }
function kartePanel() {
  klick(); const jetztR = kette(true).min;
  zeigen(`<h2>🗺 STANDORTE</h2><p class="mitte">Alle Standorte mit Managern verdienen gleichzeitig Geld!</p>` + STANDORTE.map((st, k) => { const frei = S.minenFrei[k], aktiv = k === S.mine, m = aktiv ? null : S.minen[k], r = aktiv ? jetztR : m ? ketteMine(m, k) : 0, pr = aktiv ? S.prestige : m ? m.prestige : 0, so = aktiv ? S.sohlen.length : m ? m.sohlen.length : 0;
    return `<div class="ware ${frei ? '' : 'zu'}" style="${aktiv ? 'box-shadow:0 0 0 3px #ffd21f' : ''}"><span class="ic">${st.ic}</span><div><b>${st.n}</b><small>${st.gestein} · Wert x${zahl(st.mult)}${frei ? ` · ${so} Sohlen · ⭐${pr} · ${euro(r)}/s` : ''}</small></div>${aktiv ? '<span class="tag">HIER</span>' : frei ? `<button class="kauf ok" data-mw="${k}">HIN ▶</button>` : `<button class="kauf ${S.geld >= st.kosten ? 'ok' : ''}" data-mf="${k}">${euro(st.kosten)}</button>`}</div>`; }).join('') +
    `<p class="fein">Gesamteinnahmen: ${euro(jetztR + andereMinenRate())}/s</p>`, { art: 'karte' });
  panelBox.querySelectorAll('[data-mw]').forEach(x => x.onclick = () => { mineWechseln(+x.dataset.mw); zu(); });
  panelBox.querySelectorAll('[data-mf]').forEach(x => x.onclick = () => standortFreischalten(+x.dataset.mf));
}

/* ---------- Forschung ---------- */
const SKILLS = [
  { id: 'abbau', ic: '⛏', n: 'Bohrtechnik', t: 'Abbau aller Sohlen +15 %', max: 10 }, { id: 'korb', ic: '🛗', n: 'Seilwinde', t: 'Ladung des Förderkorbs +15 %', max: 10 },
  { id: 'lkw', ic: '🚛', n: 'Größere Mulden', t: 'Ladung der LKW +15 %', max: 10 }, { id: 'rabatt', ic: '🏷', n: 'Einkauf', t: 'Alle Upgrades −4 %', max: 10 },
  { id: 'offline', ic: '🌙', n: 'Nachtschicht-Plan', t: '+30 min Offline-Ertrag', max: 8 }, { id: 'faehig', ic: '⚡', n: 'Teamführung', t: 'Manager-Fähigkeiten +15 % länger', max: 6 },
  { id: 'mgr', ic: '👔', n: 'Ausbildungszentrum', t: 'Manager −8 % günstiger', max: 5 }, { id: 'dia', ic: '💎', n: 'Kalk-Kristalle', t: '+2 💎 bei jedem Prestige', max: 5 }
];
const skillPreis = lv => lv < 3 ? 1 : lv < 6 ? 2 : 3;
function forschungPanel() {
  klick(); S.skill = S.skill || {};
  zeigen(`<h2>🔬 FORSCHUNG</h2><p class="mitte">Forschungspunkte: <b style="color:#ffd21f">${S.sp || 0}</b></p><p class="fein">Punkte gibt es bei jedem Prestige (Prestige 1 = 1 Punkt, Prestige 2 = 2 Punkte …) und für Tagesaufträge. Forschung gilt für alle Standorte und bleibt für immer.</p>` +
    SKILLS.map(s => { const lv = sk(s.id), voll = lv >= s.max, p = skillPreis(lv); return `<div class="ware"><span class="ic">${s.ic}</span><div><b>${s.n} ${lv}/${s.max}</b><small>${s.t}</small><div class="fort" style="height:6px"><i style="width:${lv / s.max * 100}%"></i></div></div><button class="kauf ${!voll && (S.sp || 0) >= p ? 'ok' : ''}" data-sk="${s.id}" ${voll ? 'disabled' : ''}>${voll ? 'MAX' : p + ' 🔬'}</button></div>`; }).join(''), { art: 'forschung' });
  panelBox.querySelectorAll('[data-sk]').forEach(x => x.onclick = () => { const s = SKILLS.find(q => q.id === x.dataset.sk), lv = sk(s.id), p = skillPreis(lv); if (lv >= s.max || (S.sp || 0) < p) return ton(160, .15, 'sawtooth', .04); S.sp -= p; S.skill[s.id] = lv + 1; fanfare(); forschungPanel(); });
}

/* ---------- Tagesaufträge ---------- */
const AUFTRAG_POOL = [
  { typ: 'upgrade', z: [25, 50, 100], t: n => `${n} Upgrades kaufen` }, { typ: 'faehig', z: [2, 3, 5], t: n => `${n} Manager-Fähigkeiten nutzen` }, { typ: 'sohle', z: [1, 2, 3], t: n => `${n} neue Sohle(n) bauen` },
  { typ: 'rad', z: [1, 1, 2], t: n => `${n}-mal das Glücksrad drehen` }, { typ: 'quiz', z: [1, 2, 3], t: n => `${n} Quizfrage(n) richtig` }, { typ: 'tipp', z: [20, 40, 60], t: n => `${n}-mal in der Mine tippen` }, { typ: 'manager', z: [1, 2, 3], t: n => `${n} Manager/-in einstellen` }
];
function auftraegeHeute() {
  const t = heute(); if (S.auftraege && S.auftraege.tag === t) return S.auftraege; let x = [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const r = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
  const pool = [...AUFTRAG_POOL], L = []; for (let k = 0; k < 3; k++) { const p = pool.splice(r() * pool.length | 0, 1)[0], st = r() * 3 | 0; L.push({ typ: p.typ, ziel: p.z[st], txt: p.t(p.z[st]), stand: 0, ab: false, lohn: 4 + st * 3 }); }
  S.auftraege = { tag: t, L, bonus: false }; return S.auftraege;
}
function zaehle(typ, n = 1) { const A = auftraegeHeute(); for (const a of A.L) if (a.typ === typ && !a.ab) a.stand = Math.min(a.ziel, a.stand + n); }
function auftraegeHtml() { const A = auftraegeHeute(); return `<h3>📋 TAGESAUFTRÄGE</h3>` + A.L.map((a, k) => `<div class="ware ${a.ab ? 'zu' : ''}"><span class="ic">${a.ab ? '✅' : '📋'}</span><div><b>${a.txt}</b><div class="fort" style="height:6px"><i style="width:${a.stand / a.ziel * 100}%"></i></div><small>${a.stand}/${a.ziel}</small></div>${a.ab ? '' : `<button class="kauf ${a.stand >= a.ziel ? 'ok' : ''}" data-au="${k}" ${a.stand >= a.ziel ? '' : 'disabled'}>${a.lohn} 💎</button>`}</div>`).join('') + `<p class="fein">${A.L.every(a => a.ab) ? (A.bonus ? '✅ Alle erledigt! Morgen gibt es neue.' : '') : 'Alle drei geschafft = +1 Forschungspunkt!'}</p>`; }
function auftraegeBinden(neu) { panelBox.querySelectorAll('[data-au]').forEach(x => x.onclick = () => { const A = auftraegeHeute(), a = A.L[+x.dataset.au]; if (a.ab || a.stand < a.ziel) return; a.ab = true; S.dia += a.lohn; fanfare(); toast(`✅ +${a.lohn} 💎`); if (A.L.every(q => q.ab) && !A.bonus) { A.bonus = true; S.sp = (S.sp || 0) + 1; toast('🏆 Alle Tagesaufträge: +1 🔬 Forschungspunkt!'); } neu(); }); }
const auftragOffen = () => { const A = auftraegeHeute(); return A.L.some(a => !a.ab && a.stand >= a.ziel); };

/* =====================================================================
   OBERFLÄCHE: Kopfzeile, Panels (Upgrade, Manager, Shop, Prestige),
   Glücksrad, Boost, Offline-Ertrag, Tagesbonus, Tutorial
   ===================================================================== */
const panel = $('#panel'), panelBox = $('#panelBox');
let panelOffen = null; // { art, b, i } – wird regelmäßig neu gezeichnet
function zu() { panel.classList.remove('an'); panelOffen = null; }
window.zu = zu;
panel.addEventListener('pointerdown', e => { if (e.target === panel) zu(); });
function zeigen(html, art) { panelBox.innerHTML = html; panel.classList.add('an'); panelOffen = art || null; }
const toastQ = []; let toastAn = false;
function toast(t) { toastQ.push(t); if (!toastAn) toastWeiter(); }
function toastWeiter() { const t = toastQ.shift(); if (!t) { toastAn = false; return; } toastAn = true; const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); setTimeout(toastWeiter, toastQ.length > 2 ? 800 : 1500); }
function zeigeFakt(i) { const f = FAKTEN[(i - 1 + FAKTEN.length) % FAKTEN.length]; zeigen(`<h2>⛏ SOHLE ${i + 1} GEBAUT!</h2><p class="gr" style="font-size:12px">Abbau hier: ${euro(sohleRate(i, 1) * gMult())}/s auf Stufe 1</p><div class="fakt">💡 <b>Wusstest Du?</b> ${f}</div><p>Tipp: Stell eine/n Manager/-in ein, dann läuft die Sohle von allein.</p><button class="knopf gelb" onclick="zu()">WEITER ▶</button>`); }

/* ---------- Münzen fliegen in die Kasse ---------- */
let muenzT = 0;
function muenzFlug(wx, wy, n) {
  const now = performance.now(); if (now - muenzT < 500 || document.hidden) return; muenzT = now; const c = cv.getBoundingClientRect(), x = c.left + wx * SK, y = c.top + (wy - scrollY) * SK; if (y < c.top || y > c.bottom) return; const z = $('#geld').getBoundingClientRect();
  for (let k = 0; k < n; k++) { const d = document.createElement('div'); d.className = 'muenze'; d.style.left = (x + (Math.random() - .5) * 30) + 'px'; d.style.top = (y + (Math.random() - .5) * 16) + 'px'; document.body.appendChild(d);
    requestAnimationFrame(() => { d.style.transitionDelay = (k * 60) + 'ms'; d.style.transform = `translate(${z.left + 30 - parseFloat(d.style.left)}px,${z.top + 10 - parseFloat(d.style.top)}px) scale(.6)`; d.style.opacity = '.2'; }); setTimeout(() => d.remove(), 900 + k * 60); }
  setTimeout(() => { const g2 = $('#geld'); g2.classList.add('puls'); setTimeout(() => g2.classList.remove('puls'), 120); }, 750);
}
let geldAnzeige = 0;
/* ---------- Kopfzeile ---------- */
function kopf() {
  geldAnzeige += (S.geld - geldAnzeige) * .35; if (Math.abs(S.geld - geldAnzeige) < Math.max(1, S.geld * 1e-4) || S.geld < geldAnzeige) geldAnzeige = S.geld; $('#geld').textContent = euro(geldAnzeige); const k = kette(true); const ges = k.min + andereMinenRate(); $('#rate').textContent = ges > 0 ? `${euro(ges)}/s` : 'Tippen!';
  $('#dia').textContent = S.dia; const b = $('#boostBtn'); const rest = (S.boostBis - jetzt()) / 1000;
  b.classList.toggle('aktiv', rest > 0); b.innerHTML = rest > 0 ? `⚡x2<small>${dauer(rest)}</small>` : `⚡BOOST<small>${S.boostLadung > 0 ? S.boostLadung + ' frei' : 'laden …'}</small>`;
  const rad = $('#radBtn'), frei = jetzt() >= S.radAb; rad.classList.toggle('bereit', frei); rad.innerHTML = frei ? '🎡<small>GRATIS!</small>' : `🎡<small>${dauer((S.radAb - jetzt()) / 1000)}</small>`;
  $('#pMehr').classList.toggle('an', prestigeMoeglich() || auftragOffen()); $('#pForschung').classList.toggle('an', SKILLS.some(s => sk(s.id) < s.max && (S.sp || 0) >= skillPreis(sk(s.id)))); $('#pKarte').classList.toggle('an', STANDORTE.some((st, k) => !S.minenFrei[k] && S.geld >= st.kosten)); $('#pManager').classList.toggle('an', ['sohle', 'korb', 'lkw'].some((b, _) => S.geld >= preisManager(b)) && (S.sohlen.some((x, i) => !mgrAn('sohle', i)) || !mgrAn('korb', 0) || !mgrAn('lkw', 0)));
}
const ORT_NAME = (b, i) => b === 'sohle' ? `Sohle ${i + 1}` : b === 'korb' ? 'Förderkorb' : 'Transport (LKW)';

/* ---------- Upgrade-Panel ---------- */
function werteSohle(i, lv) { return [['Abbau', euro(sohleRate(i, lv) * gMult()) + '/s'], ['Arbeiter', arbeiter(lv)], ['Nächster Meilenstein', (MS_SOHLE.find(x => x > lv) ? 'Stufe ' + MS_SOHLE.find(x => x > lv) + ' (x2)' : 'alle erreicht')]]; }
function werteKorb(lv) { return [['Ladung', euro(korbLast(lv) * gMult())], ['Tempo', 'x' + korbTempo(lv).toFixed(2).replace('.', ',')], ['Durchsatz', euro(korbDurchsatz(lv, S.sohlen.length, gMult())) + '/s']]; }
function werteLkw(lv) { return [['LKW', lkwAnzahl(lv)], ['Ladung je LKW', euro(lkwLast(lv) * gMult())], ['Tempo', 'x' + lkwTempo(lv).toFixed(2).replace('.', ',')], ['Durchsatz', euro(lkwDurchsatz(lv, gMult())) + '/s']]; }
function upgradePanel(b, i) {
  klick(); const info = kaufInfo(b, i), lv = info.lv, neu = lv + info.n, w = b === 'sohle' ? [werteSohle(i, lv), werteSohle(i, neu)] : b === 'korb' ? [werteKorb(lv), werteKorb(neu)] : [werteLkw(lv), werteLkw(neu)];
  const k = kette(false), eng = k.min === k.so ? 'Sohlen' : k.min === k.ko ? 'Förderkorb' : 'Transport', red = kostenFaktor(b, i) < 1;
  zeigen(`<h2>${b === 'sohle' ? '⛏' : b === 'korb' ? '🛗' : '🚛'} ${ORT_NAME(b, i).toUpperCase()}</h2><p class="mitte">Stufe <b>${lv}</b> → <b style="color:#5cff8a">${neu}</b> ${red ? '<span class="tag">🏷 RABATT AKTIV</span>' : ''}</p>
    <table class="werte">${w[0].map((z, k) => `<tr><td>${z[0]}</td><td>${z[1]}</td><td>${w[1][k][1] !== z[1] ? `<b>→ ${w[1][k][1]}</b>` : ''}</td></tr>`).join('')}</table>
    <div class="modi">${[1, 10, 50, 'ms', 'max'].map(m => `<button class="${kaufModus === m ? 'an' : ''}" data-m="${m}">${m === 'ms' ? 'NÄCHSTER ⭐' : m === 'max' ? 'MAX' : 'x' + m}</button>`).join('')}</div>
    <button class="knopf ${S.geld >= info.k && info.n ? 'gruen' : 'grau'}" id="upKauf">${info.n ? `UPGRADE x${info.n} · ${euro(info.k)}` : 'MAXIMALE STUFE'}</button>
    <p class="fein">Engpass gerade: <b>${eng}</b> · Sohlen ${euro(k.so)}/s · Korb ${euro(k.ko)}/s · LKW ${euro(k.lk)}/s</p>`, { art: 'up', b, i });
  panelBox.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { const m = x.dataset.m; kaufModus = isNaN(+m) ? m : +m; upgradePanel(b, i); });
  $('#upKauf').onclick = () => { if (kaufen(b, i)) { tutorialWeiter(4); upgradePanel(b, i); } };
}

/* ---------- Manager ---------- */
function managerKarte(m, knoepfe) { const R = RANG[m.s], now = jetzt(); return `<div class="mk" style="--rang:${R.f}"><img src="${portrait(m).toDataURL()}" alt=""><div><b>${m.name}</b> <span style="color:${R.f}">${R.n}</span><small>${m.beruf}</small><small>${FAEHIG_IC[m.typ]} ${FAEHIG_TEXT[m.typ](R)} · ${R.dauer} s · Pause ${R.cd / 60} min${now < m.bis ? ` · <b style="color:#ffd21f">AKTIV ${dauer((m.bis - now) / 1000)}</b>` : now < m.cd ? ` · ⏳ ${dauer((m.cd - now) / 1000)}` : ''}</small></div><div class="mkk">${knoepfe}</div></div>`; }
function managerPanel(b, i) {
  klick(); const m = mgrAn(b, i), frei = S.manager.filter(x => x.b === b && !x.ort), p = preisManager(b), now = jetzt();
  let html = `<h2>👔 MANAGER · ${ORT_NAME(b, i).toUpperCase()}</h2>`;
  if (m) { const bereit = now >= m.cd; html += managerKarte(m, '') + `<button class="knopf ${bereit ? 'gelb' : 'grau'}" id="faeBtn" ${bereit ? '' : 'disabled'}>${now < m.bis ? `${FAEHIG_IC[m.typ]} LÄUFT NOCH ${dauer((m.bis - now) / 1000)}` : bereit ? `⚡ FÄHIGKEIT: ${FAEHIG_TEXT[m.typ](RANG[m.s]).toUpperCase()}` : `⏳ BEREIT IN ${dauer((m.cd - now) / 1000)}`}</button><button class="knopf grau klein" id="abBtn">ABZIEHEN</button>`; }
  else html += `<p class="mitte">Ohne Manager/-in läuft hier nur etwas, wenn Du tippst. Mit Manager/-in läuft alles von allein – auch wenn Du offline bist!</p>`;
  html += `<button class="knopf ${S.geld >= p ? 'gruen' : 'grau'}" id="neuBtn">NEU EINSTELLEN · ${euro(p)}</button><p class="fein">Zufällig: Junior 63 % · Senior 30 % · Executive 7 %. Super-Manager gibt es nur in Kisten und im Glücksrad (x3 Dauer-Bonus an ihrem Platz!).</p>`;
  if (frei.length) html += `<h3>FREIE MANAGER (${frei.length})</h3>` + frei.map(x => managerKarte(x, `<button class="kauf ok" data-set="${x.id}">EINSETZEN</button><button class="kauf" data-weg="${x.id}" title="Entlassen">✕</button>`)).join('');
  zeigen(html, { art: 'mgr', b, i });
  const fb = $('#faeBtn'); if (fb) fb.onclick = () => { faehigkeit(m); managerPanel(b, i); };
  const ab = $('#abBtn'); if (ab) ab.onclick = () => { m.ort = null; managerPanel(b, i); };
  $('#neuBtn').onclick = () => { const n = managerKaufen(b); if (n) { managerSetzen(n, m ? (n.s > m.s ? { b, i } : null) : { b, i }); tutorialWeiter(5); toast(`${RANG[n.s].n}: ${n.name} (${n.beruf})`); managerPanel(b, i); } };
  panelBox.querySelectorAll('[data-set]').forEach(x => x.onclick = () => { managerSetzen(S.manager.find(q => q.id === +x.dataset.set), { b, i }); klick(); managerPanel(b, i); });
  panelBox.querySelectorAll('[data-weg]').forEach(x => x.onclick = () => { managerEntlassen(S.manager.find(q => q.id === +x.dataset.weg)); managerPanel(b, i); });
}
function managerListe() {
  const orte = [{ b: 'korb', i: 0 }, { b: 'lkw', i: 0 }, ...S.sohlen.map((_, i) => ({ b: 'sohle', i }))];
  zeigen(`<h2>👔 ALLE MANAGER</h2><p class="mitte">Tipp auf einen Platz zum Einstellen, Tauschen oder für die Fähigkeit.</p>` + orte.map(o => { const m = mgrAn(o.b, o.i); return `<div class="zeileM" data-o="${o.b},${o.i}"><span class="ort">${ORT_NAME(o.b, o.i)}</span>${m ? managerKarte(m, jetzt() >= m.cd ? '<span class="tag">⚡ BEREIT</span>' : '') : '<span class="leer">+ Manager einstellen</span>'}</div>`; }).join('') +
    `<p class="fein">Freie Manager: ${S.manager.filter(m => !m.ort).length} · Eingestellt insgesamt: ${S.stat.angestellt}</p>`, { art: 'liste' });
  panelBox.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { const [b, i] = x.dataset.o.split(','); managerPanel(b, +i); });
}
function alleFaehigkeiten() { let n = 0; for (const m of S.manager) if (m.ort && jetzt() >= m.cd) { faehigkeit(m); n++; } if (!n) toast('Gerade sind keine Fähigkeiten bereit.'); }

/* ---------- Boost ---------- */
const BOOST_MIN = 20, BOOST_LADEN = 30 * 60e3, BOOST_MAX_H = 4;
function boostPanel() {
  klick(); const rest = Math.max(0, (S.boostBis - jetzt()) / 1000);
  zeigen(`<h2>⚡ BOOST x2</h2><p class="mitte">Alle Einnahmen verdoppelt. ${rest > 0 ? `Noch <b>${dauer(rest)}</b>.` : ''}</p>
    <button class="knopf ${S.boostLadung > 0 ? 'gelb' : 'grau'}" id="bFrei" ${S.boostLadung > 0 ? '' : 'disabled'}>GRATIS +${BOOST_MIN} MIN (${S.boostLadung}/3 Ladungen)</button><p class="fein">${S.boostLadung < 3 ? `Nächste Ladung in ${dauer((S.boostAb - jetzt()) / 1000)}` : 'Alle Ladungen voll'} · höchstens ${BOOST_MAX_H} h am Stück</p>
    <button class="knopf ${S.dia >= 10 ? 'cyan' : 'grau'}" id="bDia">+2 STUNDEN · 10 💎</button><button class="knopf grau" onclick="zu()">SCHLIESSEN</button>`, { art: 'boost' });
  $('#bFrei').onclick = () => { if (S.boostLadung <= 0) return; if (S.boostLadung === 3) S.boostAb = jetzt() + BOOST_LADEN; S.boostLadung--; boostPlus(BOOST_MIN * 60); boostPanel(); };
  $('#bDia').onclick = () => { if (S.dia < 10) return; S.dia -= 10; boostPlus(7200); boostPanel(); };
}
function boostPlus(sek) { S.boostBis = Math.min(jetzt() + BOOST_MAX_H * 3600e3, Math.max(jetzt(), S.boostBis) + sek * 1000); fanfare(); toast(`⚡ Boost x2: ${dauer((S.boostBis - jetzt()) / 1000)}`); }
function boostLaden() { if (S.boostLadung < 3 && jetzt() >= S.boostAb) { S.boostLadung++; S.boostAb = jetzt() + BOOST_LADEN; } }

/* ---------- Glücksrad ---------- */
const RAD = [{ t: '5 💎', f: '#70ceec', w: 22, a: () => { S.dia += 5; } }, { t: '⚡ 30 min', f: '#ffd21f', w: 18, a: () => boostPlus(1800) }, { t: '10 min Ertrag', f: '#3cc46a', w: 20, a: () => verdienen(Math.max(500, kette(false).min * 600)) }, { t: '15 💎', f: '#5ab4f0', w: 10, a: () => { S.dia += 15; } },
  { t: '1 h Ertrag', f: '#2aa456', w: 10, a: () => verdienen(Math.max(3000, kette(false).min * 3600)) }, { t: 'Manager', f: '#d08cff', w: 12, a: () => { const b = ['sohle', 'korb', 'lkw'][Math.random() * 3 | 0], m = managerNeu(b, Math.random() < .1 ? 3 : Math.random() < .35 ? 2 : 1); S.manager.push(m); S.stat.angestellt++; toast(`👔 ${RANG[m.s].n}-Manager/-in ${m.name} für ${b === 'sohle' ? 'Sohlen' : b === 'korb' ? 'Förderkorb' : 'Transport'}! (Manager-Liste)`); } },
  { t: '50 💎', f: '#e2453b', w: 3, a: () => { S.dia += 50; } }, { t: '⚡ 2 h', f: '#ff8a3c', w: 5, a: () => boostPlus(7200) }];
if (WINTER) RAD.splice(5, 1, { t: '🎅 Nordpol', f: '#f4f4f4', w: 7, a: () => { const b = ['sohle', 'korb', 'lkw'][Math.random() * 3 | 0], m = managerNeu(b, 3); m.winter = true; m.name = ['Nikolaus', 'Rudi', 'Frosti', 'Eisbär-Ella', 'Schneeflocke'][Math.random() * 5 | 0]; S.manager.push(m); S.stat.angestellt++; toast(`🎅 Super-Manager ${m.name} vom Nordpol! (Manager-Liste)`); } });
let radWinkel = 0, radDreht = false;
function radPanel() {
  klick(); const frei = jetzt() >= S.radAb;
  zeigen(`<h2>${WINTER ? '❄ WINTER-GLÜCKSRAD' : '🎡 GLÜCKSRAD'}</h2>${WINTER ? '<p class="mitte">Dreh das frostige Rad für einen Nordpol-Manager!</p>' : ''}<canvas id="radCv" width="300" height="300" style="display:block;margin:0 auto;max-width:80vw"></canvas>
    <button class="knopf ${frei ? 'gelb' : 'grau'}" id="radDreh" ${frei ? '' : 'disabled'}>${frei ? 'GRATIS DREHEN!' : `NÄCHSTE GRATIS-RUNDE IN ${dauer((S.radAb - jetzt()) / 1000)}`}</button><button class="knopf ${S.dia >= 8 ? 'cyan' : 'grau'}" id="radKauf">DREHEN · 8 💎</button><p class="fein">Alle 4 Stunden einmal gratis.</p>`, { art: 'rad' });
  radMalen(); $('#radDreh').onclick = () => { if (jetzt() < S.radAb || radDreht) return; S.radAb = jetzt() + 4 * 3600e3; drehen(); }; $('#radKauf').onclick = () => { if (S.dia < 8 || radDreht) return; S.dia -= 8; drehen(); };
}
function radMalen() { const c = $('#radCv'); if (!c) return; const q = c.getContext('2d'), n = RAD.length, sum = RAD.reduce((a, r) => a + 1, 0); q.clearRect(0, 0, 300, 300); q.save(); q.translate(150, 150); q.rotate(radWinkel);
  RAD.forEach((r, k) => { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2; q.fillStyle = r.f; q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, 140, a0, a1); q.fill(); q.strokeStyle = '#000'; q.lineWidth = 3; q.stroke(); q.save(); q.rotate((a0 + a1) / 2); q.fillStyle = '#1d1d1b'; q.font = '11px "Press Start 2P", monospace'; q.textAlign = 'right'; q.fillText(r.t, 128, 4); q.restore(); });
  q.restore(); q.fillStyle = '#000'; q.beginPath(); q.arc(150, 150, 20, 0, 7); q.fill(); q.fillStyle = '#ffd21f'; q.beginPath(); q.arc(150, 150, 16, 0, 7); q.fill(); q.fillStyle = '#e2453b'; q.beginPath(); q.moveTo(286, 150); q.lineTo(300, 140); q.lineTo(300, 160); q.fill(); }
function drehen() {
  radDreht = true; S.stat.raeder++; zaehle('rad'); const ges = RAD.reduce((a, r) => a + r.w, 0); let z = Math.random() * ges, k = 0; while (z > RAD[k].w) { z -= RAD[k].w; k++; }
  const n = RAD.length, ziel = -((k + .5) / n) * Math.PI * 2 + Math.PI * 2 * 6 - (radWinkel % (Math.PI * 2)) + (Math.random() - .5) * .3 / n * 6, start = radWinkel, t0 = performance.now(), T = 4200;
  const lauf = now => { const f = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - f, 4); radWinkel = start + ziel * e; radMalen(); if (Math.floor(e * 40) !== lauf.l) { lauf.l = Math.floor(e * 40); ton(500 + lauf.l * 10, .02, 'square', .02); } if (f < 1) requestAnimationFrame(lauf); else { radDreht = false; RAD[k].a(); fanfare(); toast('🎡 Gewonnen: ' + RAD[k].t); speichern(); if (panelOffen && panelOffen.art === 'rad') radPanel(); } };
  requestAnimationFrame(lauf);
}

/* ---------- Shop: Truhen und dauerhafte Verbesserungen ---------- */
const TRUHEN = [{ id: 'holz', n: 'Holzkiste', ic: '📦', p: 15, rang: [.75, .22, .03], boost: 0, dia: 0 }, { id: 'eisen', n: 'Eisenkiste', ic: '🧰', p: 40, rang: [.2, .6, .2], boost: 30, dia: 0 }, { id: 'gold', n: 'Goldkiste', ic: '👑', p: 100, rang: [0, .35, .65], boost: 120, dia: 10 }];
function truheOeffnen(T) {
  if (S.dia < T.p) return toast('Zu wenig 💎'); S.dia -= T.p; S.stat.truhen++; const r = Math.random(), s = Math.random() < (T.id === 'gold' ? .12 : T.id === 'eisen' ? .03 : .005) ? 3 : r < T.rang[0] ? 0 : r < T.rang[0] + T.rang[1] ? 1 : 2, b = ['sohle', 'korb', 'lkw'][Math.random() * 3 | 0], m = managerNeu(b, s); S.manager.push(m); S.stat.angestellt++;
  const geld = Math.max(1000, kette(false).min * 1800 * (T.id === 'gold' ? 3 : T.id === 'eisen' ? 2 : 1)); verdienen(geld); if (T.boost) boostPlus(T.boost * 60); if (T.dia) S.dia += T.dia; fanfare();
  zeigen(`<h2>${T.ic} ${T.n.toUpperCase()}</h2>${managerKarte(m, '')}<p class="mitte">+ ${euro(geld)}${T.boost ? ` · ⚡ ${T.boost} min Boost` : ''}${T.dia ? ` · ${T.dia} 💎 zurück` : ''}</p><p class="fein">Neue Manager/-innen findest Du in der Manager-Liste und kannst sie dort einsetzen.</p><button class="knopf gelb" id="trOk">SUPER ▶</button>`, { art: 'truhe' }); $('#trOk').onclick = shopPanel; speichern();
}
const DAUER = [{ id: 'offline', n: 'Nachtschicht', ic: '🌙', t: '+1 h Offline-Ertrag (Start: 3 h)', max: 9, p: s => 10 + s * 8 }, { id: 'tempo', n: 'Bessere Werkzeuge', ic: '🛠', t: 'Alle Einnahmen +10 % (für immer)', max: 20, p: s => 15 + s * 10 }];
const offlineMaxH = () => 3 + (S.dauer && S.dauer.offline || 0) + .5 * sk('offline');
function shopPanel() {
  klick(); S.dauer = S.dauer || {};
  zeigen(`<h2>🎁 SHOP</h2><p class="mitte">Deine Diamanten: <b>${S.dia} 💎</b></p><h3>KISTEN MIT MANAGER/-IN</h3>` + TRUHEN.map(T => `<div class="ware"><span class="ic">${T.ic}</span><div><b>${T.n}</b><small>Senior ${Math.round(T.rang[1] * 100)} % · Executive ${Math.round(T.rang[2] * 100)} % · Super ${T.id === 'gold' ? 12 : T.id === 'eisen' ? 3 : .5} %${T.boost ? ` · ⚡ ${T.boost} min` : ''} · Geldpaket</small></div><button class="kauf ${S.dia >= T.p ? 'ok' : ''}" data-tr="${T.id}">${T.p} 💎</button></div>`).join('') +
    `<h3>FÜR IMMER</h3>` + DAUER.map(d => { const s = S.dauer[d.id] || 0, voll = s >= d.max; return `<div class="ware"><span class="ic">${d.ic}</span><div><b>${d.n} ${s}/${d.max}</b><small>${d.t}</small></div><button class="kauf ${!voll && S.dia >= d.p(s) ? 'ok' : ''}" data-da="${d.id}" ${voll ? 'disabled' : ''}>${voll ? 'MAX' : d.p(s) + ' 💎'}</button></div>`; }).join('') +
    `<p class="fein">💎 gibt es im Glücksrad, beim Tagesbonus, für Erfolge, Prestige und richtige Quiz-Antworten.</p>`, { art: 'shop' });
  panelBox.querySelectorAll('[data-tr]').forEach(x => x.onclick = () => truheOeffnen(TRUHEN.find(T => T.id === x.dataset.tr)));
  panelBox.querySelectorAll('[data-da]').forEach(x => x.onclick = () => { const d = DAUER.find(q => q.id === x.dataset.da), s = S.dauer[d.id] || 0; if (s >= d.max || S.dia < d.p(s)) return; S.dia -= d.p(s); S.dauer[d.id] = s + 1; fanfare(); shopPanel(); });
}
const dauerMult = () => 1 + .1 * ((S.dauer && S.dauer.tempo) || 0);

/* ---------- Prestige ---------- */
function prestigePanel() {
  klick(); const p = S.prestige, k = preisPrestige(), min = prestigeMindestSohlen(p), ok = prestigeMoeglich();
  zeigen(`<h2>⭐ PRESTIGE</h2><p class="mitte">Du baust den Steinbruch neu auf – aber alles bringt dauerhaft mehr!</p>
    <div class="stat"><div>JETZT<b>x${zahl(prestigeMult(p))}</b></div><div>DANACH<b style="color:#5cff8a">x${zahl(prestigeMult(p + 1))}</b></div></div>
    <p>Voraussetzungen:</p><p>${S.sohlen.length >= min ? '✅' : '❌'} ${min} Sohlen gebaut (jetzt ${S.sohlen.length})</p><p>${S.geld >= k ? '✅' : '❌'} ${euro(k)} auf dem Konto</p>
    <div class="fort"><i style="width:${Math.min(100, S.geld / k * 100)}%"></i></div>
    <p class="fein">Zurückgesetzt werden Geld, Sohlen und Stufen. Deine Manager/-innen, 💎 und Shop-Verbesserungen bleiben. Bonus: +${5 + (p + 1) * 2} 💎.</p>
    <button class="knopf ${ok ? 'gelb' : 'grau'}" id="prBtn" ${ok ? '' : 'disabled'}>PRESTIGE ${p + 1} STARTEN</button><p class="fein">Prestige-Stufe: ${p}</p>`, { art: 'prestige' });
  $('#prBtn').onclick = () => { if (!prestigeMoeglich()) return; prestigeMachen(); zeigen(`<h2>⭐ PRESTIGE ${S.prestige}!</h2><p class="gr">x${zahl(prestigeMult(S.prestige))}</p><p class="mitte">Alle Einnahmen sind jetzt ${zahl(prestigeMult(S.prestige))}-mal so hoch. Los geht's!</p><button class="knopf gelb" onclick="zu()">LOS ▶</button>`); };
}

/* ---------- Erfolge, Quiz, Einstellungen ---------- */
const ERFOLGE = [
  { id: 's5', n: '5 Sohlen gebaut', d: 5, t: () => S.sohlen.length >= 5 }, { id: 's10', n: '10 Sohlen gebaut', d: 10, t: () => S.sohlen.length >= 10 }, { id: 's20', n: '20 Sohlen gebaut', d: 25, t: () => S.sohlen.length >= 20 }, { id: 's30', n: 'Alle 30 Sohlen', d: 60, t: () => S.sohlen.length >= 30 },
  { id: 'g6', n: '1 Mio € verdient', d: 5, t: () => S.gesamt >= 1e6 }, { id: 'g9', n: '1 Mrd € verdient', d: 10, t: () => S.gesamt >= 1e9 }, { id: 'g12', n: '1 Bio € verdient', d: 15, t: () => S.gesamt >= 1e12 }, { id: 'g18', n: '1 Trio € verdient', d: 30, t: () => S.gesamt >= 1e18 },
  { id: 'm3', n: '3 Manager/-innen', d: 5, t: () => S.manager.length >= 3 }, { id: 'm10', n: '10 Manager/-innen', d: 10, t: () => S.manager.length >= 10 }, { id: 'ex', n: 'Executive gefunden', d: 10, t: () => S.manager.some(m => m.s === 2) },
  { id: 'p1', n: 'Erstes Prestige', d: 15, t: () => S.prestige >= 1 }, { id: 'p3', n: 'Prestige 3', d: 25, t: () => S.prestige >= 3 }, { id: 'p5', n: 'Prestige 5', d: 40, t: () => S.prestige >= 5 },
  { id: 'l100', n: 'Eine Sohle auf Stufe 100', d: 8, t: () => S.sohlen.some(s => s.lv >= 100) }, { id: 'k200', n: 'Förderkorb Stufe 200', d: 10, t: () => S.korb.lv >= 200 }, { id: 'f10', n: '10 Fähigkeiten genutzt', d: 5, t: () => S.stat.faehig >= 10 }, { id: 'r5', n: '5-mal Glücksrad', d: 5, t: () => S.stat.raeder >= 5 }, { id: 'q5', n: '5 Quizfragen richtig', d: 10, t: () => S.stat.quiz >= 5 }, { id: 'st2', n: 'Zweiter Standort', d: 20, t: () => S.minenFrei.filter(Boolean).length >= 2 }, { id: 'st4', n: 'Alle 4 Standorte', d: 60, t: () => S.minenFrei.filter(Boolean).length >= 4 }, { id: 'sup', n: 'Super-Manager gefunden', d: 15, t: () => S.manager.some(m => m.s === 3) || (S.minen || []).some(m => m && m.manager.some(x => x.s === 3)) }, { id: 'fo10', n: '10 Forschungen', d: 15, t: () => Object.values(S.skill || {}).reduce((a, b) => a + b, 0) >= 10 }
];
function erfolgePruefen() { for (const e of ERFOLGE) if (!S.erfolge[e.id] && e.t()) { S.erfolge[e.id] = true; S.dia += e.d; fanfare(); toast(`🏆 ${e.n}: +${e.d} 💎`); } }
const QUIZ = [
  { f: 'Woraus besteht Kalkstein hauptsächlich?', a: ['Calciumcarbonat', 'Quarz', 'Eisenoxid'] }, { f: 'Was entsteht beim Brennen von Kalkstein?', a: ['Branntkalk', 'Zement', 'Glas'] },
  { f: 'Welches Gas entweicht beim Kalkbrennen?', a: ['Kohlendioxid (CO₂)', 'Sauerstoff', 'Wasserstoff'] }, { f: 'Was entsteht, wenn man Branntkalk mit Wasser löscht?', a: ['Kalkhydrat (Löschkalk)', 'Kalkstein', 'Salz'] },
  { f: 'Wofür braucht ein Stahlwerk Kalk?', a: ['Er bindet Schwefel und Phosphor in der Schlacke', 'Als Brennstoff', 'Zum Färben'] }, { f: 'Warum streut man Düngekalk aufs Feld?', a: ['Er macht saure Böden besser', 'Er färbt die Pflanzen', 'Er hält Vögel fern'] },
  { f: 'Was gehört im Steinbruch zur Schutzausrüstung?', a: ['Helm, Sicherheitsschuhe, Warnweste', 'Badelatschen', 'Nur Sonnenbrille'] }, { f: 'Was tust Du, bevor Du an einer Maschine arbeitest?', a: ['Abschalten und gegen Wiedereinschalten sichern', 'Schneller arbeiten', 'Nur kurz reinfassen'] },
  { f: 'Wie lange dauert die Ausbildung zum Elektroniker für Betriebstechnik?', a: ['3,5 Jahre', '1 Jahr', '6 Jahre'] }, { f: 'Wie heißen die Etagen im Steinbruch?', a: ['Sohlen', 'Decks', 'Stockwerke'] },
  { f: 'Was macht eine SPS?', a: ['Sie steuert Maschinen und Abläufe', 'Sie misst nur Temperatur', 'Sie zählt Geld'] }, { f: 'Wie heißt Branntkalk chemisch?', a: ['Calciumoxid', 'Natriumchlorid', 'Calciumsulfat'] }
];
function quiz(titel, text, richtig, falsch) {
  const q = QUIZ[Math.random() * QUIZ.length | 0], reihe = q.a.map((t, i) => ({ t, r: i === 0 })).sort(() => Math.random() - .5);
  zeigen(`<h2>🧠 ${titel}</h2><p class="mitte">${text}</p><p class="mitte" style="color:#fff;font-size:20px">${q.f}</p><div class="quiz">${reihe.map((x, i) => `<button data-q="${i}">${x.t}</button>`).join('')}</div>`, { art: 'quiz' });
  panelBox.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const x = reihe[+b.dataset.q]; panelBox.querySelectorAll('[data-q]').forEach((b2, k) => { b2.disabled = true; if (reihe[k].r) b2.classList.add('r'); }); if (x.r) { S.stat.quiz++; zaehle('quiz'); fanfare(); setTimeout(richtig, 900); } else { b.classList.add('f'); ton(160, .3, 'sawtooth', .05); setTimeout(falsch, 1300); } });
}
function mehrPanel() {
  klick(); const fertig = Object.keys(S.erfolge).length;
  zeigen(auftraegeHtml() + `<button class="knopf ${prestigeMoeglich() ? 'gelb' : 'grau'}" id="prOpen">⭐ PRESTIGE (${S.prestige})</button><h2 style="margin-top:16px">🏆 ERFOLGE ${fertig}/${ERFOLGE.length}</h2>` + ERFOLGE.map(e => `<div class="ware ${S.erfolge[e.id] ? '' : 'zu'}"><span class="ic">${S.erfolge[e.id] ? '🏆' : '🔒'}</span><div><b>${e.n}</b><small>${S.erfolge[e.id] ? 'Geschafft!' : 'Belohnung ' + e.d + ' 💎'}</small></div><span></span></div>`).join('') +
    `<h3>STATISTIK</h3><p>Umsatz gesamt: ${euro(S.gesamt)} · Prestige: ${S.prestige} · Sohlen gebaut: ${S.stat.gebaut} · Manager eingestellt: ${S.stat.angestellt} · Fähigkeiten: ${S.stat.faehig} · Glücksrad: ${S.stat.raeder} · Kisten: ${S.stat.truhen}</p>
    <button class="knopf cyan" id="qBtn">🧠 KALK-QUIZ (+2 💎)</button><button class="knopf grau" id="tonBtn">${S.ton ? '🔊 TON AN' : '🔇 TON AUS'}</button><button class="knopf grau klein" id="tutBtn">ANLEITUNG NOCHMAL</button>
    <p class="fein"><a href="https://www.schaeferkalk.de/de/karriere" target="_blank" rel="noopener">Echte Ausbildung bei Schaefer Kalk</a> · <a href="../">Alle Spiele</a> · <a href="klassisch.html">Alte Version</a></p><button class="knopf grau klein" id="resetBtn" style="background:#5a2020">SPIELSTAND LÖSCHEN</button>`, { art: 'mehr' });
  auftraegeBinden(mehrPanel); $('#prOpen').onclick = prestigePanel;
  $('#qBtn').onclick = () => { if (S.quizTag === heute() && (S.quizHeute || 0) >= 5) return toast('Heute schon 5 Fragen – morgen gibt es neue!'); quiz('KALK-QUIZ', 'Richtig = +2 💎 (5 Fragen pro Tag)', () => { if (S.quizTag !== heute()) { S.quizTag = heute(); S.quizHeute = 0; } S.quizHeute++; S.dia += 2; toast('Richtig! +2 💎'); mehrPanel(); }, () => { toast('Leider falsch.'); mehrPanel(); }); };
  $('#tonBtn').onclick = () => { S.ton = !S.ton; mehrPanel(); }; $('#tutBtn').onclick = () => { S.tutorial = 0; zu(); tutorialStart(); };
  $('#resetBtn').onclick = () => zeigen(`<h2>ALLES LÖSCHEN?</h2><p class="mitte">Dein ganzer Fortschritt geht verloren.</p><button class="knopf" style="background:#e2453b;color:#fff" id="ja">JA, LÖSCHEN</button><button class="knopf grau" onclick="zu()">ABBRECHEN</button>`) || ($('#ja').onclick = () => { localStorage.removeItem(SPEICHER); location.reload(); });
}

/* ---------- Tagesbonus, Offline ---------- */
function heute() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
const BONUS = [3, 4, 5, 6, 8, 10, 20];
function tagesbonus() {
  if (S.bonusTag === heute()) return false; const gestern = new Date(Date.now() - 864e5), gs = `${gestern.getFullYear()}-${gestern.getMonth() + 1}-${gestern.getDate()}`; S.serie = S.bonusTag === gs ? S.serie + 1 : 1; const tag = (S.serie - 1) % 7;
  zeigen(`<h2>📅 TAGESBONUS</h2><p class="mitte">Serie: <b>${S.serie}</b> ${S.serie === 1 ? 'Tag' : 'Tage'} am Stück</p><div class="tage">${BONUS.map((b, k) => `<div class="${k < tag ? 'weg' : k === tag ? 'heute' : ''}">Tag ${k + 1}<b>${b}💎</b></div>`).join('')}</div><button class="knopf gelb" id="boAb">${BONUS[tag]} 💎 ABHOLEN</button>`, { art: 'bonus' });
  $('#boAb').onclick = () => { S.bonusTag = heute(); S.dia += BONUS[tag]; fanfare(); zu(); speichern(); setTimeout(naechstesPopup, 300); }; return true;
}
let offlineBetrag = 0;
function offlineZeigen() {
  if (offlineBetrag <= 0) return false; const b = offlineBetrag; offlineBetrag = 0;
  zeigen(`<h2>🌙 WÄHREND DU WEG WARST</h2><p class="mitte">Deine Manager/-innen haben weitergearbeitet:</p><p class="gr">+${euro(b)}</p><button class="knopf gelb" id="ofQ">🧠 QUIZ: VERDOPPELN</button><button class="knopf grau" id="ofOk">ABHOLEN</button><p class="fein">Höchstens ${offlineMaxH()} Stunden (mehr im Shop).</p>`, { art: 'offline' });
  $('#ofOk').onclick = () => { zu(); setTimeout(naechstesPopup, 300); }; $('#ofQ').onclick = () => quiz('VERDOPPELN', `Richtig = noch einmal +${euro(b)}`, () => { verdienen(b); toast(`Verdoppelt! +${euro(b)}`); zu(); setTimeout(naechstesPopup, 300); }, () => { toast('Schade! Der Ertrag bleibt Dir trotzdem.'); zu(); setTimeout(naechstesPopup, 300); }); return true;
}
const popups = []; function naechstesPopup() { while (popups.length) { const f = popups.shift(); if (f()) return; } }

/* ---------- Tutorial ---------- */
const TUT = [
  () => { const y = sohleY(0) + 70; scrollY = Math.max(0, y - 220); return [300, y + 30, 'Tipp auf die Sohle:\nDie Arbeiter bauen Kalk ab!']; },
  () => [38, BODEN - 40, 'Jetzt den Förderkorb antippen:\nEr holt den Kalk nach oben.'],
  () => [320, BODEN - 60, 'Tipp aufs Werk: Die LKW\nbringen den Kalk zum Verkauf.'],
  () => { const y = sohleY(0) + 46; scrollY = Math.max(0, y - 260); return [168, y + 10, 'Super! Mit dem gelben Knopf\nverbesserst Du die Sohle.']; },
  () => { const y = sohleY(0) + 50; return [226, y + 14, 'Stell eine/n Manager/-in ein:\ndann läuft es von allein!']; },
];
function tutorialWeiter(schritt) { if (S.tutorial !== schritt - 1) return; S.tutorial = schritt; if (S.tutorial >= TUT.length) { tutZiel = null; if (schritt === TUT.length) { toast('🎉 Geschafft! Bau neue Sohlen und stell für alles Manager ein.'); S.dia += 5; } return; } tutZiel = TUT[S.tutorial](); }
function tutorialStart() { if (S.tutorial < TUT.length) tutZiel = TUT[S.tutorial](); }

/* ---------- Navigation ---------- */
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { const t = b.dataset.t; if (t === 'mine') { zu(); scrollY = 0; } else if (t === 'manager') managerListe(); else if (t === 'shop') shopPanel(); else if (t === 'karte') kartePanel(); else if (t === 'forschung') forschungPanel(); else mehrPanel(); });
$('#boostBtn').onclick = boostPanel; $('#radBtn').onclick = radPanel; $('#faeAlle').onclick = alleFaehigkeiten;
$('#runter').onclick = () => { scrollV = 0; scrollY = maxScroll(); };
function render() { if (!panelOffen) return; const a = panelOffen; if (a.art === 'up') upgradePanel(a.b, a.i); }

/* ---------- Hauptschleife ---------- */
let letzt = performance.now(), uiT = 0, speichT = 0, langT = 0, simT = 0;
function schleife(now) {
  let dt = (now - letzt) / 1000; letzt = now;
  if (dt > 5) { vorspulen(dt); dt = .05; }
  dt = Math.min(dt, .1); simT += dt;
  tick(dt); scrollTick(dt); zeichnen(simT);
  uiT += dt; if (uiT > .2) { uiT = 0; kopf(); if (panelOffen && (panelOffen.art === 'mgr' || panelOffen.art === 'up') && !panelBox.matches(':hover') && !zug) { /* Werte frisch halten */ const a = panelOffen; if (a.art === 'up') { const info = kaufInfo(a.b, a.i), b = $('#upKauf'); if (b) { b.className = 'knopf ' + (S.geld >= info.k && info.n ? 'gruen' : 'grau'); b.textContent = info.n ? `UPGRADE x${info.n} · ${euro(info.k)}` : 'MAXIMALE STUFE'; } } } const fa = $('#faeAlle'); fa.style.display = S.manager.some(m => m.ort && jetzt() >= m.cd) ? 'block' : 'none'; $('#runter').style.display = scrollY < maxScroll() - 300 && S.geld >= preisSohleBauen(S.sohlen.length) && S.sohlen.length < MAX_SOHLEN ? 'block' : 'none'; }
  langT += dt; if (langT > 1) { langT = 0; erfolgePruefen(); boostLaden(); const ar = andereMinenRate(); if (ar > 0) verdienen(ar); }
  speichT += dt; if (speichT > 5) { speichT = 0; speichern(); }
  requestAnimationFrame(schleife);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); });
addEventListener('pagehide', speichern);

/* ---------- Start ---------- */
groesse(); arbeiterAnpassen();
{ const weg = Math.min(offlineMaxH() * 3600, (Date.now() - S.zeit) / 1000); if (weg > 60) offlineBetrag = vorspulen(weg); }
if (S.altBonus) { popups.push(() => { zeigen(`<h2>🎉 NEUE VERSION!</h2><p class="mitte">Der Kalkwerk-Tycoon ist jetzt ein richtiger Steinbruch zum Ausbauen. Als Dankeschön bekommst Du Deine alten Kristalle als <b>${S.altBonus} 💎</b> gutgeschrieben!</p><button class="knopf gelb" onclick="zu();setTimeout(naechstesPopup,300)">SUPER ▶</button>`); S.altBonus = 0; return true; }); }
popups.push(offlineZeigen, tagesbonus); if (WINTER && !S.winterInfo) popups.push(() => { S.winterInfo = true; zeigen(`<h2>❄ WINTER-EVENT</h2><p class="mitte">Es schneit im Steinbruch! Im <b>Winter-Glücksrad</b> wartet jetzt ein Super-Manager vom Nordpol. Dreh alle 4 Stunden gratis!</p><button class="knopf gelb" id="wiOk">ZUM GLÜCKSRAD ▶</button>`); $('#wiOk').onclick = () => { zu(); setTimeout(radPanel, 200); }; return true; }); naechstesPopup();
tutorialStart(); requestAnimationFrame(schleife);
window.__mine = { get S() { return S; }, RT, kaufen, kette, sohleBauenKauf, managerKaufen, managerSetzen, faehigkeit, prestigeMachen, verdienen, tick, zeichnen, vorspulen, drehen, truheOeffnen, TRUHEN, get scrollY() { return scrollY; }, set scrollY(v) { scrollY = v; }, maxScroll };
