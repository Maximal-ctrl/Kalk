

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
