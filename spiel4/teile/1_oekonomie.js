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
