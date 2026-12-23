/* ---------- Zustand ---------- */
function werkNeu(key) {
  const w = WK[key], n = w.G.anl.length, st = fo('start');
  return { key, n: Array.from({ length: n }, (_, i) => i === 0 ? 1 + st * 10 : (st > i ? st * 5 : 0)), prog: Array(n).fill(0), lauf: Array(n).fill(false), stoer: Array(n).fill(false), az: Array(n).fill(false),
    g: Array.from({ length: n }, () => [0, 0, 0]), geld: 0, produkt: 'schotter', umruest: 0, gesamt: 0, lauf$: 0, bv: 0, modern: 0 };
}
function neuerZustand() {
  return { v: 1, geld: 0, gesamt: 0, dia: 10, briefe: 0, aktiv: 'de-k', werke: { 'de-k': null }, karten: {}, meister: {}, faehigBis: {}, faehigCd: {}, forschung: {}, projekte: {}, projekt: null,
    auftraege: [], auftragAb: 0, boostBis: 0, boostLadung: 2, boostAb: 0, radAb: 0, bonusTag: '', serie: 0, zeit: Date.now(), ton: true, tutorial: 0, erfolge: {}, quizTag: '', quizN: 0, modus: 0,
    stat: { tipp: 0, lkw: 0, stoer: 0, kisten: 0, auftrag: 0, wechsel: 0, gekauft: 0, geraete: 0, modern: 0, events: 0, quiz: 0, projekte: 0, faehig: 0 }, kursLog: [], eventAb: Date.now() + 240e3 };
}
let S = neuerZustand();
const geldW = () => S.werke[S.aktiv].geld;
const fo = id => (S.forschung && S.forschung[id]) || 0;
try {
  const g = JSON.parse(localStorage.getItem(SPEICHER));
  if (g && g.werke) { S = Object.assign(neuerZustand(), g); S.stat = Object.assign(neuerZustand().stat, g.stat || {}); }
} catch (e) {}
for (const k of Object.keys(S.werke)) if (!S.werke[k] || !WK[k]) { if (WK[k]) S.werke[k] = werkNeu(k); else delete S.werke[k]; }
if (!S.werke[S.aktiv]) S.aktiv = Object.keys(S.werke)[0];
// Übernahme aus der ersten Version (Kristalle, Meisterbriefe, Meister-Karten) und aus der Kalk-Mine
if (!S.uebernahme) {
  S.uebernahme = 1;
  try {
    const a = JSON.parse(localStorage.getItem('kalkwerk-tycoon-v1') || 'null'), b = JSON.parse(localStorage.getItem('kalk-mine-v1') || 'null'); let dia = 0, txt = [];
    if (a) { dia += Math.min(150, a.kristalle || 0); S.briefe += Math.min(5000, a.briefe || 0); const alt = ['bruch', 'brecher', 'band', 'ofen', 'muehle', 'verladung'];
      for (const [id, lv] of Object.entries(a.karten || {})) { const m = /^m(\d)(\d)$/.exec(id); if (m && alt[m[1]]) S.karten[alt[m[1]] + m[2]] = lv; }
      if (a.briefe || a.kristalle) txt.push(`aus der ersten Version: ${a.kristalle || 0} Kristalle, ${zahl(a.briefe || 0)} Meisterbriefe`); }
    if (b && b.dia) { dia += Math.min(100, b.dia); txt.push(`aus der Kalk-Mine: ${b.dia} 💎`); }
    if (dia || txt.length) { S.dia += dia; S.uebernahmeText = txt.join(' und '); }
  } catch (e) {}
}
function speichern() { S.zeit = Date.now(); try { localStorage.setItem(SPEICHER, JSON.stringify(S)); } catch (e) {} }

/* ---------- Ton ---------- */
let AC = null;
function ton(f, d = .08, typ = 'square', vol = .05, gleit) {
  if (!S.ton) return; try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = typ; o.frequency.setValueAtTime(f, t); if (gleit) o.frequency.exponentialRampToValueAtTime(gleit, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
  } catch (e) {}
}
function rauschTon(d = .5, vol = .12, tief = 600) {
  if (!S.ton) return; try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const q = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); q.buffer = b; f.type = 'lowpass'; f.frequency.value = tief; g.gain.value = vol; q.connect(f).connect(g).connect(AC.destination); q.start();
  } catch (e) {}
}
const klick = () => ton(900, .03, 'square', .03);
const kaching = () => { ton(1320, .06, 'square', .035); setTimeout(() => ton(1760, .09, 'square', .03), 60); };
const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => ton(f, .14, 'square', .04), i * 90));

/* ---------- Werte ---------- */
const W = () => S.werke[S.aktiv];
const WD = (w = W()) => WK[w.key];
const anlId = (w, i) => WD(w).G.anl[i];
const projektW = typ => { let m = typ === 'gewinn' || typ === 'tempo' || typ === 'briefe' ? 1 : 0; for (const p of PROJEKTE) if (S.projekte[p.id] && p.w[typ] != null) { if (typ === 'gewinn' || typ === 'tempo' || typ === 'briefe') m *= p.w[typ]; else m += p.w[typ]; } return m; };
const boostAktiv = () => Date.now() < S.boostBis;
let EVENT_MULT = 1;
function briefeMult() { return 1 + S.briefe * (.02 + .005 * fo('erbe')) * projektW('briefe'); }
function globalGewinn() { return (1 + .1 * fo('energie')) * (boostAktiv() ? 2 : 1) * projektW('gewinn') * briefeMult() * EVENT_MULT; }
function globalTempo() { return (1 + .05 * fo('tempo')) * projektW('tempo'); }
function meilenstein(n) { let m = 0; for (const x of MEILEN) if (n >= x) m++; return m; }
function naechsterMeilen(n) { for (const x of MEILEN) if (n < x) return x; return null; }
function alleMult(w) { const mn = Math.min(...w.n); let m = 1; for (const x of MEILEN_ALLE) if (mn >= x) m *= 2; return m; }
function meisterMult(a) { const id = S.meister[a]; if (!id) return 1; return SELTEN[MK[id].s].mult * (1 + .25 * ((S.karten[id] || 1) - 1)); }
function faehigMult(a) { const id = S.meister[a]; return id && Date.now() < (S.faehigBis[a] || 0) ? SELTEN[MK[id].s].x : 1; }
function produktFaktor(w, t) { if (w.umruest > 0) return 0; const p = PK[w.produkt]; return p ? produktPreis(p, WD(w), t) : 1; }
function produktMoeglich(w, p) { const L = WD(w).G.anl, i = L.indexOf(p.braucht); return i >= 0 && w.n[i] > 0; }
// Zykluszeit und Gewinn pro Zyklus einer Anlage
function zyklus(w, i) {
  const m = meilenstein(w.n[i]), roh = P_ZEIT[i] / Math.pow(2, Math.min(m, MEILEN_TEMPO)) / geraetWirkung(1, w.g[i][1]) / globalTempo();
  return Math.max(MIN_ZEIT, roh);
}
function zyklusRoh(w, i) { const m = meilenstein(w.n[i]); return P_ZEIT[i] / Math.pow(2, Math.min(m, MEILEN_TEMPO)) / geraetWirkung(1, w.g[i][1]) / globalTempo(); }
function gewinn(w, i, t) {
  if (!w.n[i]) return 0; const d = WD(w), a = d.G.anl[i], m = meilenstein(w.n[i]), roh = zyklusRoh(w, i);
  return P_ERTRAG[i] * d.wert * d.qf * w.n[i] * Math.pow(2, Math.max(0, m - MEILEN_TEMPO)) * alleMult(w) * geraetWirkung(0, w.g[i][0]) * geraetWirkung(2, w.g[i][2])
    * meisterMult(a) * faehigMult(a) * globalGewinn() * produktFaktor(w, t) * (roh < MIN_ZEIT ? MIN_ZEIT / roh : 1);
}
const rateAnl = (w, i) => w.stoer[i] ? 0 : gewinn(w, i) / zyklus(w, i);
function rateWerk(w, nurAuto = true) { let r = 0; for (let i = 0; i < w.n.length; i++) if (!nurAuto || w.az[i]) r += rateAnl(w, i); return r; }
function rateGesamt() { let r = 0; for (const w of Object.values(S.werke)) r += rateWerk(w); return r; }
/* ---------- Preise ---------- */
const kostenMult = (w, i) => Math.pow(.94, w.g[i][2]);
function preisN(w, i, k) { const f = P_FAKTOR[i], c = P_KOSTEN[i] * kostenMult(w, i) * Math.pow(f, w.n[i]); return c * (Math.pow(f, k) - 1) / (f - 1); }
function maxKaufbar(w, i, geld = w.geld) { const f = P_FAKTOR[i], c = P_KOSTEN[i] * kostenMult(w, i) * Math.pow(f, w.n[i]); return Math.max(0, Math.floor(Math.log(1 + geld * (f - 1) / c) / Math.log(f))); }
const MODI = ['x1', 'x10', 'x100', 'NÄCHSTE', 'MAX'];
function kaufMenge(w, i) {
  const m = S.modus; if (m === 0) return 1; if (m === 1) return 10; if (m === 2) return 100;
  if (m === 3) { const z = naechsterMeilen(w.n[i]); return z ? z - w.n[i] : 1; } return Math.max(1, maxKaufbar(w, i));
}
const preisGeraet = (w, i, g) => geraetKosten(i, g, w.g[i][g]) * (1 - .08 * fo('werkstatt'));
const preisAzubi = (w, i) => P_AZUBI[i] * P_KOSTEN[i] * (1 - .1 * fo('ausbildung')) * (S.projekte.p3 ? .5 : 1);
const preisForschung = f => Math.ceil(f.basis * Math.pow(f.f, fo(f.id)) * (f.w === 'geld' && S.projekte.p12 ? .8 : 1));
const offlineMax = () => (4 + fo('schlaf') + projektW('offline')) * 3600;
function briefeNeu(w) { const d = WD(w); return Math.max(0, Math.floor(150 * Math.sqrt(w.gesamt / (1e13 * d.wert))) - w.bv); }
