'use strict';
/* ==========================================================
   Kalkwerk Welt – Daten (Anlagen, Geräte, Weltkarte, Börse …)
   Prinzip der ersten Version: Anlagen kaufen, Azubis einstellen,
   Meister/-innen, Forschung, Börse, Kundenaufträge, mehrere Werke.
   ========================================================== */
const $ = s => document.querySelector(s);
const SPEICHER = 'kalkwerk-welt-v1';
const NAMEN = ['', ' Tsd', ' Mio', ' Mrd', ' Bio', ' Brd', ' Trio', ' Trd', ' Quad', ' Qrd', ' Quin', ' Qnd', ' Sext', ' Sxd', ' Sept', ' Spd', ' Okt', ' Okd', ' Non', ' Nod', ' Dez', ' Dzd'];
function zahl(n) {
  if (!isFinite(n)) return '∞'; if (n < 0) return '−' + zahl(-n);
  if (n < 1000) return n < 10 && !Number.isInteger(n) ? n.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : Math.floor(n).toLocaleString('de-DE');
  const e = Math.floor(Math.log10(n) / 3); if (e < NAMEN.length) { const w = n / Math.pow(1000, e); return w.toLocaleString('de-DE', { maximumFractionDigits: w < 10 ? 2 : w < 100 ? 1 : 0 }) + NAMEN[e]; }
  return n.toExponential(2).replace('.', ',');
}
const euro = n => zahl(n) + ' €';
function dauer(s) { s = Math.max(0, s); if (s < 10) return s.toFixed(1).replace('.', ',') + ' s'; if (s < 60) return Math.ceil(s) + ' s'; if (s < 3600) return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + ' min'; if (s < 86400) return Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min'; return Math.floor(s / 86400) + ' T ' + Math.floor(s % 86400 / 3600) + ' h'; }
function hashZ(n) { let h = (n * 374761393 + 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

/* ---------- Anlagen (AdVenture-Capitalist-Prinzip der ersten Version) ---------- */
const ANLAGEN = {
  bruch: { n: 'Steinbruch', ic: '⛏', beruf: 'Baugeräteführer/-in', jahre: '3 Jahre', t: 'Fährt Bagger, Radlader und große Muldenkipper (SKW) und bringt den Kalkstein aus dem Bruch.', g: [['SKW-Flotte', '🚛'], ['Hydraulikbagger', '🦾'], ['Bohrgerät', '🔩']] },
  brecher: { n: 'Brecher', ic: '🪨', beruf: 'Aufbereitungsmechaniker/-in', jahre: '3 Jahre', t: 'Steuert Brech- und Siebanlagen und sorgt für die richtige Körnung.', g: [['Backenbrecher', '🪨'], ['Schwungrad-Antrieb', '⚙'], ['Verschleißteile', '🔧']] },
  sieb: { n: 'Siebanlage', ic: '🔳', beruf: 'Aufbereitungsmechaniker/-in', jahre: '3 Jahre', t: 'Trennt den Kalkstein nach Korngröße – vom Sand bis zum Schotter.', g: [['Siebdecks', '🔳'], ['Vibrationsmotor', '📳'], ['Siebbeläge', '🧱']] },
  band: { n: 'Förderband', ic: '➰', beruf: 'Elektroniker/-in für Betriebstechnik', jahre: '3,5 Jahre', t: 'Verdrahtet Motoren und Schaltschränke und programmiert Steuerungen (SPS).', g: [['Breiterer Gurt', '➰'], ['Antriebstrommel', '🌀'], ['SPS-Steuerung', '🖥']] },
  ofen: { n: 'Kalkofen', ic: '🔥', beruf: 'Mechatroniker/-in', jahre: '3,5 Jahre', t: 'Mechanik, Elektrik und Steuerung in einem – hält den Schachtofen bei 900 °C am Laufen.', g: [['Brennerlanzen', '🔥'], ['Gebläse', '💨'], ['Wärmerückgewinnung', '♻']] },
  loesch: { n: 'Löschanlage', ic: '💧', beruf: 'Chemikant/-in', jahre: '3,5 Jahre', t: 'Steuert chemische Prozesse: Aus Branntkalk und Wasser wird Kalkhydrat.', g: [['Hydratoren', '🧪'], ['Rührwerk', '🌀'], ['Wasseraufbereitung', '🚰']] },
  muehle: { n: 'Kalkmühle', ic: '⚙', beruf: 'Industriemechaniker/-in', jahre: '3,5 Jahre', t: 'Baut, wartet und repariert Maschinen: Lager tauschen, schweißen, Getriebe instand setzen.', g: [['Mahlkugeln', '⚪'], ['Sichter', '🌪'], ['Filteranlage', '🧯']] },
  labor: { n: 'Qualitätslabor', ic: '🔬', beruf: 'Chemielaborant/-in', jahre: '3,5 Jahre', t: 'Prüft jede Charge: Reinheit, Körnung und Reaktivität des Kalks.', g: [['Röntgen-Analyse', '🩻'], ['Probenroboter', '🤖'], ['Messtechnik', '📏']] },
  verladung: { n: 'Verladung', ic: '🚚', beruf: 'Industriekaufmann/-frau', jahre: '3 Jahre', t: 'Plant Aufträge, Einkauf und Versand und sorgt dafür, dass der Kalk pünktlich ankommt.', g: [['Silozug-Flotte', '🚚'], ['Verladeschlauch', '🌀'], ['Fahrzeugwaage', '⚖']] },
  bahn: { n: 'Bahnverladung', ic: '🚂', beruf: 'Eisenbahner/-in im Betriebsdienst', jahre: '3 Jahre', t: 'Stellt Güterzüge zusammen und bringt den Kalk über die Schiene zum Kunden.', g: [['Güterwagen', '🚃'], ['Lok', '🚂'], ['Weichensteuerung', '🚦']] }
};
const GROESSEN = {
  k: { n: 'klein', anl: ['bruch', 'brecher', 'band', 'ofen', 'muehle', 'verladung'], wert: 1, kosten: 1 },
  m: { n: 'mittel', anl: ['bruch', 'brecher', 'sieb', 'band', 'ofen', 'loesch', 'muehle', 'verladung'], wert: 1, kosten: 60 },
  g: { n: 'groß', anl: ['bruch', 'brecher', 'sieb', 'band', 'ofen', 'loesch', 'muehle', 'labor', 'verladung', 'bahn'], wert: 1, kosten: 3600 }
};
// Werte je Position in der Kette (wie in der ersten Version)
const P_KOSTEN = [4, 60, 720, 8640, 103680, 1244160, 14929920, 179159040, 2149908480, 25798901760];
const P_ERTRAG = [1, 60, 540, 4320, 51840, 622080, 7464960, 89579520, 1074954240, 12899450880];
const P_ZEIT = [.6, 3, 6, 12, 24, 96, 384, 1536, 6144, 36864];
const P_FAKTOR = [1.07, 1.15, 1.14, 1.13, 1.12, 1.11, 1.10, 1.09, 1.08, 1.07];
const P_AZUBI = [250, 250, 139, 58, 11.6, 8, 6, 5, 4, 3];
const MEILEN = [10, 25, 50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500];
const MEILEN_TEMPO = 6;            // die ersten 6 Meilensteine verdoppeln das Tempo, danach den Gewinn
const MEILEN_ALLE = [25, 50, 100, 200, 300, 400, 500, 750, 1000];  // alle Anlagen eines Werks ≥ x → Gewinn x3
const MIN_ZEIT = .25;
/* Geräte: [0] Leistung (Gewinn x1,3), [1] Antrieb (Tempo x1,12), [2] Effizienz (Anlage 6 % billiger, +8 % Gewinn) */
const GERAET_MAX = 25;
const geraetKosten = (pos, g, lv) => P_KOSTEN[pos] * 60 * Math.pow(12, lv) * [1, 3, 8][g];
const geraetWirkung = (g, lv) => g === 0 ? Math.pow(1.3, lv) : g === 1 ? Math.pow(1.12, lv) : Math.pow(1.08, lv);

/* ---------- Weltkarte ---------- */
const REGIONEN = [
  { id: 'de', n: 'Deutschland', ort: 'Hahnstätten', lo: 8.05, la: 50.3, tier: 0, q: 95, gestein: 'Massenkalk (Devon)', fels: [205, 198, 182], boden: [118, 150, 82], himmel: ['#4a90d0', '#cfe4f1'], fakt: 'In Hahnstätten an der Lahn wird seit über 100 Jahren Kalkstein aus der Devon-Zeit abgebaut.' },
  { id: 'fr', n: 'Frankreich', ort: 'Champagne', lo: 4.0, la: 49.0, tier: 1, q: 91, gestein: 'Kreidekalk', fels: [232, 228, 214], boden: [130, 160, 84], himmel: ['#5a9ee0', '#dbeaf4'], fakt: 'Die Kreide der Champagne entstand aus winzigen Kalkalgen – sie ist sehr weich und rein weiß.' },
  { id: 'at', n: 'Österreich', ort: 'Gmunden', lo: 13.8, la: 47.9, tier: 1, q: 94, gestein: 'Alpenkalk', fels: [196, 192, 184], boden: [96, 140, 80], himmel: ['#3a86cc', '#dbeef8'], fakt: 'Die Nördlichen Kalkalpen sind aus Riffen eines urzeitlichen Meeres entstanden.' },
  { id: 'pl', n: 'Polen', ort: 'Opole', lo: 17.9, la: 50.7, tier: 2, q: 89, gestein: 'Muschelkalk', fels: [196, 182, 150], boden: [120, 150, 84], himmel: ['#5a90c8', '#d4e2ec'], fakt: 'Muschelkalk enthält oft versteinerte Muscheln und Seelilien aus der Trias.' },
  { id: 'es', n: 'Spanien', ort: 'Andalusien', lo: -4.5, la: 37.4, tier: 2, q: 92, gestein: 'Jurakalk', fels: [222, 200, 160], boden: [170, 150, 96], himmel: ['#2f86dc', '#f1e6c6'], fakt: 'In Andalusien ist es heiß und trocken – Staubschutz ist hier besonders wichtig.' },
  { id: 'no', n: 'Norwegen', ort: 'Verdal', lo: 11.5, la: 63.8, tier: 3, q: 98, gestein: 'Marmorkalk', fels: [214, 216, 218], boden: [84, 126, 86], himmel: ['#4a78b4', '#e2eef8'], fakt: 'Norwegischer Marmorkalk ist besonders rein und wird für Papier und Farben gemahlen.' },
  { id: 'tr', n: 'Türkei', ort: 'Anatolien', lo: 32.8, la: 39.9, tier: 3, q: 87, gestein: 'Travertin', fels: [214, 186, 146], boden: [164, 150, 100], himmel: ['#3a88d4', '#f2e2be'], fakt: 'Travertin entsteht an Thermalquellen – berühmt sind die weißen Terrassen von Pamukkale.' },
  { id: 'us', n: 'USA', ort: 'Ohio', lo: -82.9, la: 40.4, tier: 4, q: 96, gestein: 'Dolomitkalk', fels: [190, 180, 168], boden: [110, 150, 78], himmel: ['#3a8fd8', '#cfe6f2'], fakt: 'Dolomit enthält neben Calcium auch Magnesium und ist besonders hart.' },
  { id: 'eg', n: 'Ägypten', ort: 'Minia', lo: 30.7, la: 28.1, tier: 4, q: 86, gestein: 'Nummulitenkalk', fels: [226, 204, 160], boden: [206, 180, 124], himmel: ['#4a9ae8', '#f8e2b0'], fakt: 'Die Pyramiden von Gizeh wurden aus Nummulitenkalk gebaut – voller versteinerter Einzeller.' },
  { id: 'br', n: 'Brasilien', ort: 'Minas Gerais', lo: -44.0, la: -18.5, tier: 5, q: 90, gestein: 'Bambuí-Kalk', fels: [178, 174, 160], boden: [84, 140, 66], himmel: ['#2a88e0', '#d6efe6'], fakt: 'In Minas Gerais liegen riesige Kalk- und Erzvorkommen mitten im tropischen Grün.' },
  { id: 'cn', n: 'China', ort: 'Guangxi', lo: 108.3, la: 23.8, tier: 5, q: 88, gestein: 'Karstkalk', fels: [170, 172, 164], boden: [92, 140, 80], himmel: ['#6a98c8', '#e0e8e8'], fakt: 'Die spitzen Karstberge von Guangxi sind aus Kalk, den Regenwasser über Jahrmillionen gelöst hat.' },
  { id: 'au', n: 'Australien', ort: 'Queensland', lo: 147.0, la: -21.0, tier: 6, q: 99, gestein: 'Korallenkalk', fels: [236, 222, 196], boden: [196, 150, 96], himmel: ['#1f80e0', '#f4dca8'], fakt: 'Korallenkalk wächst noch heute – das Great Barrier Reef ist das größte Kalkbauwerk der Erde.' }
];
const RK = Object.fromEntries(REGIONEN.map(r => [r.id, r]));
const KOSTEN_WERK = w => 2e5 * Math.pow(3000, w.rang) * (w.gr === 'k' ? 1 : w.gr === 'm' ? 1.5 : 2.5);
const WERKE = [];
REGIONEN.forEach(R => ['k', 'm', 'g'].forEach((gr, si) => WERKE.push({ key: `${R.id}-${gr}`, R, gr, G: GROESSEN[gr], rang: R.tier * 2 + si })));
WERKE.forEach(w => {
  w.wert = Math.pow(2.5, w.rang);                    // Ertragsniveau des Standorts
  w.qf = Math.pow(1.06, w.R.q - 92);               // Kalkqualität: guter Kalk = mehr Gewinn
  w.kosten = w.rang === 0 && w.gr === 'k' ? 0 : KOSTEN_WERK(w);
  w.n = `${w.R.ort} · ${w.G.n}`; w.lang = `${w.R.ort} (${w.R.n}) · Werk ${w.G.n}`;
});
const WK = Object.fromEntries(WERKE.map(w => [w.key, w]));

/* ---------- Börse: Produkte mit wechselnden Kursen ---------- */
const PRODUKTE = [
  { id: 'schotter', n: 'Schotter', ic: '🪨', basis: 1, sens: 0, braucht: 'brecher', t: 'Für Straßen, Gleise und Beton – gut auch bei mittelmäßigem Kalk.' },
  { id: 'duenge', n: 'Düngekalk', ic: '🌾', basis: 1.15, sens: .4, braucht: 'muehle', t: 'Macht saure Ackerböden wieder fruchtbar.' },
  { id: 'mehl', n: 'Kalksteinmehl', ic: '🧂', basis: 1.3, sens: .8, braucht: 'muehle', t: 'Füllstoff für Farben, Kunststoffe und Futtermittel.' },
  { id: 'brannt', n: 'Branntkalk', ic: '🔥', basis: 1.6, sens: 1.4, braucht: 'ofen', t: 'Für Stahlwerke – braucht reinen Kalkstein.' },
  { id: 'hydrat', n: 'Kalkhydrat', ic: '💧', basis: 1.9, sens: 1.2, braucht: 'loesch', t: 'Für Wasserwerke, Kläranlagen und Mörtel.' },
  { id: 'pcc', n: 'Präzipitat (PCC)', ic: '✨', basis: 2.6, sens: 3, braucht: 'labor', t: 'Hochreines Kalkpulver für Papier und Zahnpasta – lohnt sich nur bei Top-Qualität.' }
];
const PK = Object.fromEntries(PRODUKTE.map(p => [p.id, p]));
function kurs(i, t = Date.now() / 1000) {
  const p = i * 2.37 + 1.1, ab = Math.floor(t / 300);
  const rausch = (hashZ(ab * 13 + i * 7919) - .5) * (1 - (t / 300 - ab)) + (hashZ((ab + 1) * 13 + i * 7919) - .5) * (t / 300 - ab);
  return Math.max(.4, Math.min(1.9, 1 + .32 * Math.sin(t / 2100 + p) + .17 * Math.sin(t / 610 + p * 1.7) + .16 * rausch));
}
const qualPreis = (p, q) => Math.pow(q / 92, p.sens * 4);
const produktPreis = (p, w, t) => p.basis * kurs(PRODUKTE.indexOf(p), t) * qualPreis(p, w.R.q);

/* ---------- Meister/-innen (Karten aus Kisten, wie in der ersten Version) ---------- */
const SELTEN = [{ n: 'Gewöhnlich', f: '#b9cde0', mult: 1.5, x: 2, dauer: 30 }, { n: 'Selten', f: '#70ceec', mult: 2.5, x: 3, dauer: 45 }, { n: 'Episch', f: '#d08cff', mult: 4, x: 5, dauer: 60 }, { n: 'Legendär', f: '#ffd21f', mult: 7, x: 10, dauer: 60 }];
const MEISTER_NAMEN = {
  bruch: ['Kalle Kies', 'Sprengmeisterin Jana', 'Bagger-Bodo', 'Felsen-Fritzi'], brecher: ['Brecher-Bernd', 'Backen-Babsi', 'Körnungs-Kurt', 'Granit-Gabi'],
  sieb: ['Sieb-Siggi', 'Siebmeisterin Sina', 'Rüttel-Rudi', 'Korn-Konni'], band: ['Band-Benno', 'SPS-Sabine', 'Gurt-Günther', 'Rollen-Ronja'],
  ofen: ['Ofen-Olaf', 'Brennmeisterin Bea', 'Glut-Gustav', 'Flammen-Fiona'], loesch: ['Lösch-Lothar', 'Dampf-Dana', 'Hydrat-Holger', 'Nebel-Nina'],
  muehle: ['Mahl-Max', 'Mühlen-Mia', 'Kugel-Klaus', 'Staub-Stefanie'], labor: ['Laborant Lars', 'Probe-Paula', 'Analyse-Anton', 'Doktor Dörte'],
  verladung: ['Lade-Lutz', 'Waagen-Wanda', 'Silo-Sven', 'Tour-Tanja'], bahn: ['Lok-Lukas', 'Weichen-Wiebke', 'Schienen-Schorsch', 'Zug-Zoe']
};
const MEISTER = []; Object.entries(MEISTER_NAMEN).forEach(([a, L]) => L.forEach((n, s) => MEISTER.push({ id: `${a}${s}`, a, s, name: n })));
const MK = Object.fromEntries(MEISTER.map(m => [m.id, m]));
const KISTEN = [
  { id: 'holz', n: 'Holzkiste', ic: '📦', preis: 6, ch: [.75, .2, .045, .005], k: 1 },
  { id: 'eisen', n: 'Stahlkiste', ic: '🧰', preis: 20, ch: [.45, .38, .14, .03], k: 3 },
  { id: 'gold', n: 'Goldkiste', ic: '👑', preis: 60, ch: [.15, .45, .3, .1], k: 5 }
];

/* ---------- Forschung (wie erste Version, erweitert) ---------- */
const FORSCHUNG = [
  { id: 'spreng', ic: '💥', n: 'Sprengtechnik', t: '+25 % Ertrag beim Antippen, größere Sprengungen', max: 20, basis: 300, f: 2.6, w: 'geld' },
  { id: 'tempo', ic: '⚙', n: 'Schnellere Anlagen', t: '+5 % Tempo aller Anlagen', max: 30, basis: 4e3, f: 3.1, w: 'geld' },
  { id: 'energie', ic: '🔋', n: 'Energieeffizienz', t: '+10 % Gewinn aller Anlagen', max: 40, basis: 1.5e4, f: 3.3, w: 'geld' },
  { id: 'wartung', ic: '🛠', n: 'Vorbeugende Wartung', t: 'Störungen 12 % seltener, Reparatur-Bonus +50 %', max: 8, basis: 6e4, f: 6, w: 'geld' },
  { id: 'logistik', ic: '🚛', n: 'Logistik-Zentrale', t: 'Goldene LKW kommen 8 % öfter', max: 10, basis: 2.5e5, f: 5, w: 'geld' },
  { id: 'ausbildung', ic: '🎓', n: 'Ausbildungszentrum', t: 'Azubis 10 % günstiger', max: 6, basis: 4e4, f: 8, w: 'geld' },
  { id: 'labor', ic: '🧪', n: 'Qualitätsmanagement', t: '+20 % Belohnung für Kundenaufträge', max: 15, basis: 1e6, f: 6, w: 'geld' },
  { id: 'werkstatt', ic: '🔧', n: 'Eigene Werkstatt', t: 'Geräte-Upgrades 8 % billiger', max: 10, basis: 5e6, f: 9, w: 'geld' },
  { id: 'umruest', ic: '🔀', n: 'Schnelles Umrüsten', t: 'Produktwechsel 20 % schneller', max: 4, basis: 2e5, f: 12, w: 'geld' },
  { id: 'prognose', ic: '📊', n: 'Marktprognose', t: 'Zeigt an der Börse, wohin der Kurs geht', max: 1, basis: 5e5, f: 1, w: 'geld' },
  { id: 'schlaf', ic: '🌙', n: 'Nachtschicht', t: '+1 h Offline-Ertrag (Grundwert 4 h)', max: 12, basis: 8, f: 1.35, w: 'dia' },
  { id: 'erbe', ic: '📜', n: 'Meisterschule', t: 'Jeder Meisterbrief +0,5 % stärker', max: 10, basis: 10, f: 1.4, w: 'dia' },
  { id: 'start', ic: '🏗', n: 'Startkapital', t: 'Neue und modernisierte Werke starten mit mehr Anlagen', max: 6, basis: 6, f: 1.6, w: 'dia' },
  { id: 'glueck', ic: '🍀', n: 'Glückskiste', t: 'Bessere Chancen auf seltene Meister', max: 5, basis: 12, f: 1.5, w: 'dia' }
];
const FK = Object.fromEntries(FORSCHUNG.map(f => [f.id, f]));

/* ---------- Großprojekte: echte Bauzeit, für 24–48 h Spielinhalt ---------- */
const PROJEKTE = [
  { id: 'p1', ic: '🏚', n: 'Werkstatt-Halle', min: 3, kosten: 2e4, w: { gewinn: 1.5 }, t: 'Alle Werke: Gewinn x1,5' },
  { id: 'p2', ic: '☀', n: 'Solarpark auf der Halde', min: 8, kosten: 5e6, w: { gewinn: 2 }, t: 'Alle Werke: Gewinn x2' },
  { id: 'p3', ic: '🎓', n: 'Ausbildungswerkstatt', min: 15, kosten: 1e9, w: { azubi: .5 }, t: 'Azubis kosten die Hälfte' },
  { id: 'p4', ic: '📡', n: 'Leitwarte', min: 25, kosten: 1e11, w: { tempo: 1.5 }, t: 'Alle Anlagen x1,5 Tempo' },
  { id: 'p5', ic: '🚉', n: 'Gleisanschluss', min: 40, kosten: 1e13, w: { gewinn: 2 }, t: 'Alle Werke: Gewinn x2' },
  { id: 'p6', ic: '🌙', n: 'Nachtschicht-Gebäude', min: 60, kosten: 1e15, w: { offline: 2 }, t: '+2 h Offline-Ertrag' },
  { id: 'p7', ic: '🧱', n: 'Zweiter Schachtofen', min: 75, kosten: 1e17, w: { gewinn: 2.5 }, t: 'Alle Werke: Gewinn x2,5' },
  { id: 'p8', ic: '📦', n: 'Logistikzentrum', min: 90, kosten: 1e19, w: { auftrag: 1 }, t: '+1 Platz für Kundenaufträge' },
  { id: 'p9', ic: '💨', n: 'Moderne Filteranlage', min: 110, kosten: 1e21, w: { gewinn: 2 }, t: 'Alle Werke: Gewinn x2' },
  { id: 'p10', ic: '🤖', n: 'Automatik-Händler', min: 130, kosten: 1e23, w: { auto: 1 }, t: 'Werke wechseln automatisch zum besten Produkt' },
  { id: 'p11', ic: '🏗', n: 'Großbrecher', min: 150, kosten: 1e25, w: { gewinn: 3 }, t: 'Alle Werke: Gewinn x3' },
  { id: 'p12', ic: '🔬', n: 'Forschungszentrum', min: 180, kosten: 1e27, w: { dia: 50 }, t: '+50 💎 und Forschung 20 % günstiger' },
  { id: 'p13', ic: '⚓', n: 'Hafen am Rhein', min: 210, kosten: 1e29, w: { gewinn: 3 }, t: 'Alle Werke: Gewinn x3' },
  { id: 'p14', ic: '🔋', n: 'Wasserstoff-Ofen', min: 240, kosten: 1e31, w: { tempo: 2 }, t: 'Alle Anlagen x2 Tempo' },
  { id: 'p15', ic: '🛰', n: 'Satelliten-Erkundung', min: 270, kosten: 1e33, w: { gewinn: 4 }, t: 'Alle Werke: Gewinn x4' },
  { id: 'p16', ic: '🏫', n: 'Kalk-Akademie', min: 300, kosten: 1e35, w: { briefe: 1.5 }, t: 'Meisterbriefe x1,5 stärker' },
  { id: 'p17', ic: '🚢', n: 'Eigene Frachter-Flotte', min: 330, kosten: 1e37, w: { gewinn: 5 }, t: 'Alle Werke: Gewinn x5' },
  { id: 'p18', ic: '🌍', n: 'Weltkonzern-Zentrale', min: 360, kosten: 1e40, w: { gewinn: 10 }, t: 'Alle Werke: Gewinn x10' }
];

/* ---------- Kunden für Aufträge ---------- */
const KUNDEN = [
  { n: 'Stahlwerk', ic: '🏭', p: ['brannt', 'schotter'], t: 'Kalk bindet im Stahlwerk Schwefel und Phosphor in der Schlacke.' },
  { n: 'Wasserwerk', ic: '🚰', p: ['hydrat', 'mehl'], t: 'Kalk macht saures Trinkwasser neutral und schützt die Leitungen.' },
  { n: 'Bauernhof', ic: '🚜', p: ['duenge'], t: 'Düngekalk hebt den pH-Wert saurer Böden.' },
  { n: 'Baufirma', ic: '🏗', p: ['schotter', 'hydrat'], t: 'Kalk macht nasse Böden im Straßenbau tragfähig.' },
  { n: 'Glashütte', ic: '🍾', p: ['mehl', 'brannt'], t: 'Kalk ist neben Sand und Soda ein Hauptrohstoff für Glas.' },
  { n: 'Zuckerfabrik', ic: '🍬', p: ['brannt'], t: 'Mit Kalkmilch wird der Saft aus Zuckerrüben gereinigt.' },
  { n: 'Kraftwerk', ic: '⚡', p: ['mehl', 'hydrat'], t: 'Kalk holt Schwefel aus den Abgasen.' },
  { n: 'Papierfabrik', ic: '📄', p: ['pcc', 'mehl'], t: 'Feines Calciumcarbonat macht Papier weiß und glatt.' },
  { n: 'Zahnpasta-Hersteller', ic: '🪥', p: ['pcc'], t: 'Feinstes Kalkpulver putzt sanft die Zähne.' },
  { n: 'Gleisbau', ic: '🛤', p: ['schotter'], t: 'Unter jedem Gleis liegt Schotter, der die Schwellen trägt.' }
];

const QUIZ = [
  { f: 'Woraus besteht Kalkstein hauptsächlich?', a: ['Calciumcarbonat', 'Quarz', 'Eisenoxid'] },
  { f: 'Was entsteht beim Brennen von Kalkstein im Kalkofen?', a: ['Branntkalk', 'Zement', 'Glas'] },
  { f: 'Wie heißt Branntkalk chemisch?', a: ['Calciumoxid', 'Natriumchlorid', 'Calciumsulfat'] },
  { f: 'Was entsteht, wenn man Branntkalk mit Wasser löscht?', a: ['Kalkhydrat (Löschkalk)', 'Kalkstein', 'Kohlenstoff'] },
  { f: 'Welches Gas entweicht beim Brennen von Kalkstein?', a: ['Kohlendioxid (CO₂)', 'Sauerstoff', 'Wasserstoff'] },
  { f: 'Wie heiß ist es ungefähr im Kalkofen?', a: ['Rund 900 bis 1.200 °C', 'Rund 100 °C', 'Rund 5.000 °C'] },
  { f: 'Was ist ein SKW im Steinbruch?', a: ['Ein großer Muldenkipper', 'Ein Schaltkasten', 'Ein Siebkorb'] },
  { f: 'Wie lange dauert die Ausbildung zum Elektroniker für Betriebstechnik?', a: ['3,5 Jahre', '1 Jahr', '6 Jahre'] },
  { f: 'Was macht eine SPS in einer Anlage?', a: ['Sie steuert Motoren und Abläufe', 'Sie misst nur die Temperatur', 'Sie zählt das Geld'] },
  { f: 'Welche Sicherheitsregel gilt vor Arbeiten an elektrischen Anlagen zuerst?', a: ['Freischalten', 'Erden', 'Abdecken'] },
  { f: 'Wozu dient ein Brecher?', a: ['Steine zerkleinern', 'Kalk brennen', 'LKW beladen'] },
  { f: 'Was macht eine Siebanlage?', a: ['Sie trennt nach Korngröße', 'Sie kühlt den Kalk', 'Sie wiegt LKW'] },
  { f: 'Was bedeutet „Azubi“?', a: ['Auszubildende/-r', 'Außendienst-Bilanz', 'Automatischer Zubringer'] },
  { f: 'Was gehört im Steinbruch immer zur Schutzausrüstung?', a: ['Helm, Sicherheitsschuhe und Warnweste', 'Badelatschen', 'Nur eine Sonnenbrille'] },
  { f: 'Welche Farbe hat ein Not-Aus-Schalter?', a: ['Rot auf gelbem Grund', 'Grün', 'Blau'] },
  { f: 'Warum streut man Düngekalk auf Felder?', a: ['Er macht saure Böden besser', 'Er färbt die Pflanzen weiß', 'Er hält Vögel fern'] },
  { f: 'Wofür braucht ein Wasserwerk Kalk?', a: ['Um saures Wasser zu neutralisieren', 'Als Farbstoff', 'Um Wasser zu erwärmen'] },
  { f: 'Wie heißt das Gestein, das in Hahnstätten abgebaut wird?', a: ['Kalkstein', 'Granit', 'Schiefer'] },
  { f: 'Woraus wurden die Pyramiden von Gizeh gebaut?', a: ['Kalkstein', 'Beton', 'Marmor aus Italien'] },
  { f: 'Was ist PCC?', a: ['Gefälltes, hochreines Calciumcarbonat', 'Ein Lkw-Typ', 'Eine Sprengstoffart'] }
];
const FAKTEN = [
  'Kalkstein besteht hauptsächlich aus Calciumcarbonat (CaCO₃) – oft aus Schalen urzeitlicher Meerestiere.',
  'Im Schachtofen wird Kalkstein bei rund 900 °C zu Branntkalk (CaO) gebrannt, dabei entweicht CO₂.',
  'Branntkalk plus Wasser ergibt Kalkhydrat – dabei wird es über 100 °C heiß!',
  'Ohne Kalk kein Stahl: Für eine Tonne Stahl braucht man rund 50 kg Kalk.',
  'Ein großer Muldenkipper (SKW) trägt 60 Tonnen und mehr – seine Reifen sind größer als ein Mensch.',
  'Im Steinbruch wird in Etagen abgebaut – die heißen Sohlen oder Strossen.',
  'Bei einer Sprengung werden zehntausende Tonnen Gestein auf einmal gelöst.',
  'Kalk steckt in Mörtel, Putz, Glas, Papier und sogar in Zahnpasta.'
];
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
/* ---------- Prozedurale Texturen (Fels, Kies, Beton, Blech …) ---------- */
function zufall(seed) { let s = (seed >>> 0) || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function rauschFeld(seed, per) { // kachelbares Wertrauschen
  const r = zufall(seed * 7919 + 13), G = new Float32Array(per * per); for (let i = 0; i < G.length; i++) G[i] = r();
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = ((xi % per) + per) % per, b = ((yi % per) + per) % per, a1 = (a + 1) % per, b1 = (b + 1) % per;
    const v00 = G[b * per + a], v10 = G[b * per + a1], v01 = G[b1 * per + a], v11 = G[b1 * per + a1];
    return (v00 + (v10 - v00) * sx) * (1 - sy) + (v01 + (v11 - v01) * sx) * sy; };
}
function fbmGen(seed, per, okt = 5) { const F = []; for (let o = 0; o < okt; o++) F.push(rauschFeld(seed + o * 101, per << o)); return (x, y) => { let v = 0, a = .5, s = 0; for (let o = 0; o < okt; o++) { v += F[o](x * (1 << o), y * (1 << o)) * a; s += a; a *= .5; } return v / s; }; }
function leinwand(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
const clamp = (v, a = 0, b = 255) => v < a ? a : v > b ? b : v;
function pixelTextur(w, h, fn) { const c = leinwand(w, h), x = c.getContext('2d'), d = x.createImageData(c.width, c.height), p = d.data; let k = 0;
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const f = fn(i, j); p[k++] = clamp(f[0]); p[k++] = clamp(f[1]); p[k++] = clamp(f[2]); p[k++] = f[3] == null ? 255 : clamp(f[3]); } x.putImageData(d, 0, 0); return c; }
const TEX = {};
function texturen(R) {
  const key = R.id; if (TEX[key]) return TEX[key]; const T = {}, [fr, fg, fb] = R.fels, [br, bg, bb] = R.boden;
  const N = fbmGen(11, 8, 5), N2 = fbmGen(23, 32, 3), N3 = fbmGen(37, 4, 4);
  T.kies = pixelTextur(128, 128, (i, j) => { const n = N(i / 16, j / 16), s = N2(i / 4, j / 4), k = (s > .62 ? 30 : s < .35 ? -34 : 0) + (n - .5) * 50; return [fr * .82 + k, fg * .8 + k, fb * .78 + k]; });
  T.fels = pixelTextur(128, 128, (i, j) => { const n = N(i / 32, j / 16), s = N2(i / 6, j / 3), sch = Math.sin(j * .32 + n * 8) * 12; const k = (n - .5) * 70 + (s - .5) * 26 + sch; return [fr + k, fg + k * .97, fb + k * .9]; });
  T.gras = pixelTextur(128, 128, (i, j) => { const n = N(i / 16, j / 16), s = N2(i / 2, j / 6); const k = (n - .5) * 60 + (s - .5) * 50; return [br * .8 + k * .6, bg * .9 + k, bb * .7 + k * .4]; });
  T.beton = pixelTextur(128, 128, (i, j) => { const n = N(i / 32, j / 32), s = N2(i / 2, j / 2), f = N3(i / 32, j / 32); const k = (n - .5) * 30 + (s - .5) * 14 - (f > .66 ? 18 : 0); return [182 + k, 180 + k, 174 + k]; });
  T.blech = pixelTextur(64, 64, (i, j) => { const n = N(i / 8, j / 64), w = Math.sin(i / 64 * Math.PI * 2 * 8) * 22; const k = w + (n - .5) * 24; return [150 + k, 160 + k, 168 + k]; });
  T.rost = pixelTextur(128, 128, (i, j) => { const n = N(i / 16, j / 16), s = N2(i / 3, j / 3); const a = n > .58 ? (n - .58) * 500 * s : 0; return [130 + s * 40, 70 + s * 20, 30, a]; });
  T.asphalt = pixelTextur(64, 64, (i, j) => { const s = N2(i / 2, j / 2), n = N(i / 8, j / 8); const k = (s - .5) * 30 + (n - .5) * 20; return [62 + k, 62 + k, 66 + k]; });
  T.wasser = pixelTextur(128, 64, (i, j) => { const n = N(i / 32, j / 4); const k = (n - .5) * 50; return [60 + k, 120 + k, 150 + k]; });
  T.staub = pixelTextur(64, 64, (i, j) => { const dx = i - 32, dy = j - 32, d = Math.sqrt(dx * dx + dy * dy) / 32, n = N(i / 8, j / 8); const a = Math.max(0, 1 - d) ** 1.6 * (150 + n * 105); return [fr * .95, fg * .93, fb * .9, a]; });
  T.rauch = pixelTextur(64, 64, (i, j) => { const dx = i - 32, dy = j - 32, d = Math.sqrt(dx * dx + dy * dy) / 32, n = N(i / 8, j / 8); const a = Math.max(0, 1 - d) ** 1.4 * (120 + n * 135); return [236, 236, 238, a]; });
  T.ctx = null; TEX[key] = T; return T;
}
// Felswand mit Schichtung und Licht von oben links (Relief-Schattierung)
function felswand(w, h, R, seed = 1, dunkel = 0) {
  const N = fbmGen(seed, 4, 6), N2 = fbmGen(seed + 9, 16, 3), sx = 4 / w, [fr, fg, fb] = R.fels;
  return pixelTextur(w, h, (i, j) => {
    const x = i * sx, y = j * sx * 1.6, n = N(x, y), nx = N(x + .02, y), ny = N(x, y + .02), bump = (n - nx) * 26 + (n - ny) * 34;
    const sch = Math.sin(j / h * 22 + n * 9) * .5 + .5, riss = N2(x * 2, y * .5) > .74 ? -30 : 0, fein = (N2(x * 6, y * 6) - .5) * 26;
    const l = .78 + bump * .9 + sch * .14 - dunkel + (j / h) * -.12; const k = riss + fein;
    return [fr * l + k, fg * l + k * .95, fb * l + k * .9];
  });
}
// Hilfen für Formen
function zylinder(g, x, y, w, h, farbe, hell = 1) {
  const gr = g.createLinearGradient(x, 0, x + w, 0); const [r, gg, b] = farbe;
  const f = (k) => `rgb(${clamp(r * k * hell)},${clamp(gg * k * hell)},${clamp(b * k * hell)})`;
  gr.addColorStop(0, f(.45)); gr.addColorStop(.25, f(1.05)); gr.addColorStop(.4, f(1.2)); gr.addColorStop(.75, f(.8)); gr.addColorStop(1, f(.4)); g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function quader(g, x, y, w, h, farbe, tiefe = 0) {
  const [r, gg, b] = farbe, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgb(${r * 1.08},${gg * 1.08},${b * 1.08})`); gr.addColorStop(1, `rgb(${r * .8},${gg * .8},${b * .8})`);
  g.fillStyle = gr; g.fillRect(x, y, w, h); if (tiefe) { g.fillStyle = `rgb(${r * .6},${gg * .6},${b * .6})`; g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w + tiefe, y - tiefe * .6); g.lineTo(x + w + tiefe, y + h - tiefe * .6); g.lineTo(x + w, y + h); g.fill();
    g.fillStyle = `rgb(${clamp(r * 1.2)},${clamp(gg * 1.2)},${clamp(b * 1.2)})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + tiefe, y - tiefe * .6); g.lineTo(x + w + tiefe, y - tiefe * .6); g.lineTo(x + w, y); g.fill(); }
}
let MSKALA = .4;
function muster(g, tex, x, y, w, h, alpha = 1, op, sk = MSKALA) { g.save(); g.globalAlpha = alpha; if (op) g.globalCompositeOperation = op; const p = g.createPattern(tex, 'repeat'); try { p.setTransform(new DOMMatrix().scale(sk)); } catch (e) {} g.fillStyle = p; g.fillRect(x, y, w, h); g.restore(); }
function schatten(g, x, y, rx, ry, a = .35) { const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, 7); g.fill(); g.restore(); }
function halde(g, x, y, w, h, T, farbe) { // Schüttkegel
  g.save(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * .42, y - h * 1.05, x + w * .5, y - h); g.quadraticCurveTo(x + w * .58, y - h * 1.05, x + w, y); g.closePath(); g.clip();
  muster(g, T.kies, x, y - h, w, h); if (farbe) { g.fillStyle = farbe; g.globalCompositeOperation = 'multiply'; g.fillRect(x, y - h, w, h); g.globalCompositeOperation = 'source-over'; }
  const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = gr; g.fillRect(x, y - h, w, h); g.restore();
}
function baeume(g, x0, x1, y, n, seed, dunkel = 1, groesse = 1) {
  const r = zufall(seed); for (let k = 0; k < n; k++) { const x = x0 + r() * (x1 - x0), s = (6 + r() * 9) * groesse, yy = y + r() * 4;
    const gr = g.createRadialGradient(x - s * .3, yy - s * 1.2, 1, x, yy - s, s * 1.3); gr.addColorStop(0, `rgb(${70 * dunkel},${118 * dunkel},${58 * dunkel})`); gr.addColorStop(1, `rgb(${24 * dunkel},${54 * dunkel},${30 * dunkel})`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, yy - s, s * .75, s * 1.05, 0, 0, 7); g.fill(); }
}
function himmel(g, w, h, R, nacht = 0) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, R.himmel[0]); gr.addColorStop(1, R.himmel[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
function wolken(g, w, h, seed, t = 0) { const r = zufall(seed); g.save(); for (let k = 0; k < 6; k++) { const x = ((r() * w * 1.4 + t * (4 + r() * 4)) % (w * 1.4)) - w * .2, y = r() * h * .6 + 4, s = 14 + r() * 22;
  for (let q = 0; q < 5; q++) { const gx = x + (q - 2) * s * .55, gy = y + Math.sin(q * 2.1) * s * .2, gr = g.createRadialGradient(gx, gy, 0, gx, gy, s * .7); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(gx - s, gy - s, s * 2, s * 2); } } g.restore(); }
function huegel(g, w, y, h, farbe, seed, zack = .5) { const r = zufall(seed); g.fillStyle = farbe; g.beginPath(); g.moveTo(0, y + h); let yy = y + r() * h * .5; for (let x = 0; x <= w + 10; x += 10) { yy += (r() - .5) * h * zack; yy = Math.max(y, Math.min(y + h * .8, yy)); g.lineTo(x, yy); } g.lineTo(w, y + h); g.closePath(); g.fill(); }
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
/* ---------- Oberfläche: Panels, Puzzles, Events, Hauptschleife ---------- */
function toast(m) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
toastF = toast;
let panelArt = null;
function zeigen(html, art = 'x') { panelArt = art; $('#panelBox').innerHTML = `<button class="schliessen" onclick="zu()">✕</button>` + html; $('#panel').classList.add('an'); }
function zu() { $('#panel').classList.remove('an'); panelArt = null; puzStop = true; EVENT_WETTER = false; }
$('#panel').addEventListener('pointerdown', e => { if (e.target.id === 'panel' && !panelArt?.startsWith('puz')) zu(); });
const fertigTxt = (ok, txt) => `<p class="mitte ${ok ? 'gut' : 'schlecht'}">${txt}</p>`;
/* ---------- Geräte ---------- */
let geraetMenge = 1;
function panelGeraete(i) {
  klick(); const w = W(), a = anlId(w, i), A = ANLAGEN[a], wirkTxt = ['Gewinn', 'Tempo', 'Gewinn & Anlage billiger'];
  const zeilen = A.g.map(([n, ic], gg) => { const lv = w.g[i][gg], max = lv >= GERAET_MAX; let k = 0, p = 0, gm = w.geld; const ziel = geraetMenge === 0 ? GERAET_MAX : geraetMenge;
    for (let l = lv; l < GERAET_MAX && k < ziel; l++) { const c = geraetKosten(i, gg, l) * (1 - .08 * fo('werkstatt')); if (geraetMenge === 0 && c > gm) break; gm -= c; p += c; k++; }
    if (geraetMenge === 0 && k === 0 && !max) { k = 1; p = preisGeraet(w, i, gg); }
    const ok = !max && w.geld >= p && k > 0, jetzt = geraetWirkung(gg, lv), dann = geraetWirkung(gg, lv + k);
    return `<div class="zeile"><div class="ic gross">${ic}</div><div><b>${n}</b> <span class="tag">Stufe ${lv}/${GERAET_MAX}</span><small>${wirkTxt[gg]} x${zahl(jetzt)} ${max ? '' : `→ <span class="gut">x${zahl(dann)}</span>`}</small><div class="fort"><i style="width:${lv / GERAET_MAX * 100}%"></i></div></div>
      <button class="kauf ${ok ? 'ok' : ''}" ${max ? 'disabled' : ''} onclick="if(geraetKaufen(${i},${gg},${k}))panelGeraete(${i})">${max ? 'MAX' : `+${k}<br>${euro(p)}`}</button></div>`; }).join('');
  zeigen(`<h2>⚙ GERÄTE · ${A.n.toUpperCase()}</h2><p class="fein">Jedes Gerät macht die Anlage dauerhaft besser. Kasse: <b>${euro(w.geld)}</b></p>
    <div class="modi">${[1, 5, 10, 0].map(m => `<button class="${geraetMenge === m ? 'an' : ''}" onclick="geraetMenge=${m};panelGeraete(${i})">${m ? '+' + m : 'MAX'}</button>`).join('')}</div>${zeilen}
    <p class="fein">${A.ic} Anlage: ${w.n[i]} Stück · ${dauer(zyklus(w, i))} pro Durchlauf · ${euro(rateAnl(w, i))}/s</p>`, 'geraete');
}
function panelAzubi(i) {
  klick(); const w = W(), a = anlId(w, i), A = ANLAGEN[a], p = preisAzubi(w, i), ok = w.geld >= p, mid = S.meister[a];
  zeigen(`<h2>👷 AZUBI · ${A.n.toUpperCase()}</h2><div class="karte"><div class="ic gross">🎓</div><div><b>${A.beruf}</b><small>Ausbildung: ${A.jahre}</small><p>${A.t}</p></div></div>
    ${w.az[i] ? `<p class="mitte gut">✔ Eingestellt – die Anlage läuft automatisch, auch offline.</p>` : `<p class="mitte">Mit Azubi läuft die Anlage <b>automatisch</b> – auch wenn Du offline bist.</p><button class="knopf ${ok ? 'gelb' : 'grau'}" onclick="azubiKaufen(${i});panelAzubi(${i})">EINSTELLEN · ${euro(p)}</button>`}
    <h3>🎖 MEISTER/-IN</h3>${mid ? `<div class="karte" style="--r:${SELTEN[MK[mid].s].f}"><div class="ic gross">🎖</div><div><b>${MK[mid].name}</b><small style="color:${SELTEN[MK[mid].s].f}">${SELTEN[MK[mid].s].n} · Karte Stufe ${S.karten[mid]}</small><small>Dauerhaft x${zahl(meisterMult(a))} Gewinn · Akkord x${SELTEN[MK[mid].s].x} für ${SELTEN[MK[mid].s].dauer} s</small></div></div>` : '<p class="fein">Noch kein Meister. Meister/-innen gibt es in Kisten im 🎁 Shop.</p>'}
    <button class="knopf grau" onclick="panelMeister('${a}')">MEISTER WÄHLEN</button>`, 'azubi');
}
function bauenFrage(i) { const w = W(); if (i > 0 && !w.n[i - 1]) return toast('Erst die Anlage davor bauen!'); if (kaufenEins(i)) { cacheLeeren(); fanfare(); konfetti(LW / 2, kartenY(i) + 90, 40); } }
/* ---------- Werk ---------- */
function panelWerk() {
  klick(); const w = W(), d = WD(), b = briefeNeu(w);
  zeigen(`<h2>🏭 ${d.lang.toUpperCase()}</h2><p class="fein">${d.R.fakt}</p>
    <div class="stat"><div>Kasse<b>${euro(w.geld)}</b></div><div>Ertrag<b>${euro(rateWerk(w, false))}/s</b></div><div>Kalkqualität<b>${d.R.q} %</b></div><div>Standortwert<b>x${zahl(d.wert * d.qf)}</b></div></div>
    <h3>📜 MODERNISIEREN</h3><p>Baue das Werk neu und moderner auf: Anlagen, Geräte und Azubis fangen wieder bei null an, dafür bekommst Du <b>Meisterbriefe</b>. Jeder Brief gibt <b>+${(2 + .5 * fo('erbe')).toLocaleString('de-DE')} %</b> Gewinn in <b>allen</b> Werken.</p>
    <div class="stat"><div>Meisterbriefe<b>${zahl(S.briefe)}</b></div><div>Jetzt dazu<b class="${b ? 'gut' : ''}">+${zahl(b)}</b></div></div>
    <button class="knopf ${b >= Math.max(1, S.briefe * .1) ? 'gelb' : 'grau'}" onclick="modernFrage()">MODERNISIEREN (+${zahl(b)} 📜)</button><p class="fein">Tipp: Lohnt sich, wenn Du Deine Briefe damit deutlich erhöhst.</p>`, 'werk');
}
function modernFrage() { const b = briefeNeu(W()); if (b < 1) return toast('Noch keine neuen Meisterbriefe – erst mehr verdienen.'); zeigen(`<h2>📜 WIRKLICH MODERNISIEREN?</h2><p class="mitte">Du bekommst <b>${zahl(b)} Meisterbriefe</b>. Dieses Werk startet neu.</p><button class="knopf gelb" onclick="if(modernisieren()){cacheLeeren();zu();konfetti(LW/2,scrollY+200,90);SHAKE=8;}">JA, MODERNISIEREN</button><button class="knopf grau" onclick="panelWerk()">ZURÜCK</button>`); }
/* ---------- Weltkarte ---------- */
const KONT = [[[-168, 66], [-140, 70], [-100, 72], [-80, 68], [-62, 58], [-55, 50], [-66, 44], [-76, 35], [-81, 25], [-90, 29], [-97, 26], [-97, 18], [-88, 15], [-80, 8], [-84, 10], [-92, 15], [-105, 20], [-112, 30], [-118, 34], [-124, 40], [-124, 48], [-132, 55], [-150, 60], [-165, 60]],
  [[-55, 82], [-30, 83], [-20, 72], [-40, 60], [-52, 64], [-60, 76]], [[-80, 10], [-62, 10], [-50, 0], [-35, -6], [-40, -22], [-48, -28], [-58, -38], [-65, -55], [-72, -50], [-72, -30], [-70, -18], [-80, -5]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [10, 58], [5, 62], [15, 69], [28, 71], [40, 67], [45, 55], [40, 48], [30, 45], [28, 41], [22, 40], [20, 37], [16, 38], [12, 44], [8, 44], [3, 42], [-2, 36]],
  [[-5, 50], [1, 51], [-2, 56], [-6, 58], [-5, 54]], [[-17, 15], [-16, 28], [-6, 36], [10, 37], [20, 32], [32, 31], [34, 28], [43, 12], [51, 12], [42, -2], [40, -15], [35, -25], [20, -35], [17, -29], [12, -17], [13, -6], [9, 4], [-8, 5], [-17, 12]],
  [[28, 41], [36, 36], [35, 31], [44, 13], [56, 24], [60, 22], [66, 25], [73, 20], [78, 8], [83, 18], [92, 22], [98, 16], [104, 1], [108, 12], [110, 20], [122, 30], [122, 40], [130, 43], [142, 47], [140, 55], [162, 60], [180, 66], [180, 72], [140, 75], [100, 78], [70, 73], [60, 68], [45, 55], [40, 48], [30, 45]],
  [[114, -22], [122, -18], [131, -11], [137, -12], [143, -11], [146, -19], [153, -28], [150, -37], [141, -38], [132, -32], [115, -34]], [[130, 31], [136, 34], [141, 38], [142, 44], [140, 40], [134, 33]]];
let kartenRegion = 'de';
function panelKarte() {
  klick(); zeigen(`<h2>🗺 WELTKARTE</h2><p class="fein">Eröffne Werke in anderen Ländern – klein, mittel oder groß. Besserer Kalk bringt mehr Geld. Jedes Werk hat eine eigene Kasse.</p><canvas id="weltkarte" width="720" height="380"></canvas><div id="regionInfo"></div><h3>🏭 DEINE WERKE</h3><div id="werkListe"></div>`, 'karte');
  karteMalen(); regionInfo(); werkListe();
  $('#weltkarte').onclick = e => { const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 720, y = (e.clientY - r.top) / r.height * 380; let best = null, bd = 1e9;
    for (const R of REGIONEN) { const [px, py] = proj(R.lo, R.la), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = R; } } if (best && bd < 60) { kartenRegion = best.id; klick(); karteMalen(); regionInfo(); } };
}
const proj = (lo, la) => [(lo + 180) / 360 * 720, (80 - la) / 140 * 380];
function karteMalen() {
  const c = $('#weltkarte'); if (!c) return; const x = c.getContext('2d'), Tx = texturen(REGIONEN[0]);
  const og = x.createLinearGradient(0, 0, 0, 380); og.addColorStop(0, '#0b3d6b'); og.addColorStop(1, '#06223f'); x.fillStyle = og; x.fillRect(0, 0, 720, 380);
  x.strokeStyle = 'rgba(255,255,255,.06)'; for (let lo = -180; lo <= 180; lo += 30) { const [px] = proj(lo, 0); x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 380); x.stroke(); } for (let la = -60; la <= 80; la += 20) { const [, py] = proj(0, la); x.beginPath(); x.moveTo(0, py); x.lineTo(720, py); x.stroke(); }
  for (const K of KONT) { x.beginPath(); K.forEach(([lo, la], k) => { const [px, py] = proj(lo, la); k ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 10; x.fillStyle = '#5f8a4c'; x.fill(); x.restore(); x.save(); x.clip(); x.globalAlpha = .55; x.fillStyle = x.createPattern(Tx.gras, 'repeat'); x.fillRect(0, 0, 720, 380); x.restore(); x.strokeStyle = 'rgba(230,240,200,.6)'; x.lineWidth = 1.5; x.stroke(); }
  for (const R of REGIONEN) { const [px, py] = proj(R.lo, R.la), sel = R.id === kartenRegion, besitz = ['k', 'm', 'g'].filter(gr => S.werke[`${R.id}-${gr}`]).length, aktiv = S.aktiv.startsWith(R.id);
    if (sel) { const gr = x.createRadialGradient(px, py, 2, px, py, 34); gr.addColorStop(0, 'rgba(255,210,31,.6)'); gr.addColorStop(1, 'rgba(255,210,31,0)'); x.fillStyle = gr; x.fillRect(px - 34, py - 34, 68, 68); }
    ['k', 'm', 'g'].forEach((gr, k) => { x.beginPath(); x.arc(px, py, 9 + k * 4, -Math.PI / 2 + k * 2.1, -Math.PI / 2 + k * 2.1 + 1.9); x.strokeStyle = S.werke[`${R.id}-${gr}`] ? '#ffd21f' : 'rgba(255,255,255,.3)'; x.lineWidth = 3; x.stroke(); });
    x.fillStyle = R.q >= 95 ? '#3cff6a' : R.q >= 90 ? '#ffe36a' : '#ff9a4a'; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); x.strokeStyle = aktiv ? '#fff' : '#000'; x.lineWidth = 2; x.stroke();
    if (sel || besitz) { x.font = `700 ${sel ? 20 : 15}px "Barlow Condensed",sans-serif`; x.textAlign = 'center'; const ty = py + (R.la > 45 ? -22 : 30); x.fillStyle = '#000'; x.fillText(R.n, px + 1, ty + 1); x.fillStyle = sel ? '#ffd21f' : '#fff'; x.fillText(R.n, px, ty); } }
}
function regionInfo() {
  const R = RK[kartenRegion]; const zeilen = ['k', 'm', 'g'].map(gr => { const key = `${R.id}-${gr}`, d = WK[key], hat = S.werke[key], ok = W().geld >= d.kosten;
    return `<div class="zeile ${hat ? '' : ''}"><div class="ic gross">${gr === 'k' ? '🏠' : gr === 'm' ? '🏭' : '🏰'}</div><div><b>Werk ${d.G.n}</b> <span class="tag">${d.G.anl.length} Anlagen</span><small>Standortwert x${zahl(d.wert * d.qf)}${hat ? ` · ${euro(rateWerk(hat, false))}/s` : ''}</small></div>
      ${hat ? (S.aktiv === key ? '<span class="tag gruen">HIER</span>' : `<button class="kauf ok" onclick="werkWechseln('${key}');cacheLeeren();scrollY=0;zu()">HINGEHEN</button>`) : `<button class="kauf ${ok ? 'ok' : ''}" onclick="if(werkKaufen('${key}')){cacheLeeren();scrollY=0;zu();neuesWerkPopup('${key}')}else toast('Zu wenig Geld in der Kasse dieses Werks')">ERÖFFNEN<br>${euro(d.kosten)}</button>`}</div>`; }).join('');
  $('#regionInfo').innerHTML = `<div class="karte"><div class="ic gross">📍</div><div><b>${R.ort} · ${R.n}</b><small>${R.gestein} · Kalkqualität <b style="color:${R.q >= 95 ? '#7dff9a' : R.q >= 90 ? '#ffe36a' : '#ffad6a'}">${R.q} % CaCO₃</b></small><div class="qual"><i style="width:${(R.q - 80) / 20 * 100}%"></i></div><small>${R.fakt}</small></div></div>${zeilen}<p class="fein">Bezahlt wird aus der Kasse des Werks, in dem Du gerade bist (${euro(W().geld)}).</p>`;
}
function werkListe() { $('#werkListe').innerHTML = Object.values(S.werke).map(w => { const d = WD(w); return `<div class="zeile" onclick="werkWechseln('${w.key}');cacheLeeren();scrollY=0;zu()"><div class="ic">${PK[w.produkt].ic}</div><div><b>${d.n}</b>${w.key === S.aktiv ? ' <span class="tag gruen">HIER</span>' : ''}<small>${euro(rateWerk(w, false))}/s · Kasse ${euro(w.geld)} · ${w.az.filter(Boolean).length}/${w.n.length} Azubis</small></div><span>▶</span></div>`; }).join(''); }
function neuesWerkPopup(key) { const d = WK[key]; konfetti(LW / 2, 200, 80); zeigen(`<h2>🏭 NEUES WERK!</h2><p class="gr">${d.R.ort}</p><p class="mitte">${d.R.n} · Werk ${d.G.n} · ${d.G.anl.length} Anlagen</p><p class="mitte">${d.R.gestein} mit <b>${d.R.q} % CaCO₃</b></p><p class="fakt">${d.R.fakt}</p><p class="fein">Das Werk startet mit eigener Kasse bei null – baue es von vorne auf. Alle Werke mit Azubis verdienen gleichzeitig.</p><button class="knopf gelb" onclick="zu()">LOS GEHT'S ▶</button>`); }
/* ---------- Börse ---------- */
function panelBoerse() {
  klick(); const w = W(), d = WD(), t = Date.now() / 1000;
  const L = PRODUKTE.map((p, k) => { const mgl = produktMoeglich(w, p), pr = produktPreis(p, d), tr = kurs(k) - kurs(k, t - 600), akt = w.produkt === p.id;
    return `<div class="zeile ${mgl ? '' : 'zu'} ${akt ? 'aktiv' : ''}"><div class="ic gross">${p.ic}</div><div><b>${p.n}</b> <span class="tag ${tr > 0 ? 'gruen' : 'rot'}">${tr > 0 ? '▲' : '▼'} Kurs ${kurs(k).toFixed(2).replace('.', ',')}</span><small>${p.t}</small><canvas class="spark" id="sp${k}" width="300" height="50"></canvas>
      <small>Preis hier: <b class="${pr >= produktFaktor(w) ? 'gut' : ''}">x${pr.toFixed(2).replace('.', ',')}</b> (Qualität x${qualPreis(p, d.R.q).toFixed(2).replace('.', ',')})${mgl ? '' : ` · braucht ${ANLAGEN[p.braucht].n}${d.G.anl.includes(p.braucht) ? '' : ' (nur in größeren Werken)'}`}</small></div>
      ${akt ? '<span class="tag gelb">AKTIV</span>' : `<button class="kauf ${mgl ? 'ok' : ''}" ${mgl ? '' : 'disabled'} onclick="produktWaehlen('${p.id}');panelBoerse();toast('🔀 Umrüsten auf ${p.n} …')">WECHSELN</button>`}</div>`; }).join('');
  zeigen(`<h2>📈 KALKBÖRSE</h2><p class="fein">Die Kurse ändern sich ständig. Wechsle das Produkt, wenn ein anderes mehr bringt. Umrüsten dauert ${Math.round(20 * (1 - .2 * fo('umruest')))} s, in der Zeit steht das Werk still.${S.projekte.p10 ? ' 🤖 Der Automatik-Händler wechselt für Dich.' : ''}</p>${L}`, 'boerse');
  PRODUKTE.forEach((p, k) => { const c = $('#sp' + k); if (!c) return; const x = c.getContext('2d'), N = 72, P = []; for (let q = 0; q <= N; q++) P.push(kurs(k, t - (N - q) * 100)); const F = fo('prognose') ? [0, 1, 2, 3, 4, 5, 6].map(q => kurs(k, t + q * 100)) : [];
    const all = P.concat(F), mn = Math.min(...all) - .05, mx = Math.max(...all) + .05, X = q => q / (N + F.length) * 300, Y = v => 46 - (v - mn) / (mx - mn) * 42;
    x.strokeStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(0, Y(1)); x.lineTo(300, Y(1)); x.stroke();
    const gr = x.createLinearGradient(0, 0, 0, 50); gr.addColorStop(0, 'rgba(112,206,236,.45)'); gr.addColorStop(1, 'rgba(112,206,236,0)'); x.beginPath(); P.forEach((v, q) => q ? x.lineTo(X(q), Y(v)) : x.moveTo(X(q), Y(v))); x.lineTo(X(N), 50); x.lineTo(0, 50); x.fillStyle = gr; x.fill();
    x.beginPath(); P.forEach((v, q) => q ? x.lineTo(X(q), Y(v)) : x.moveTo(X(q), Y(v))); x.strokeStyle = '#70ceec'; x.lineWidth = 2; x.stroke();
    if (F.length) { x.setLineDash([4, 4]); x.beginPath(); F.forEach((v, q) => q ? x.lineTo(X(N + q), Y(v)) : x.moveTo(X(N), Y(P[N]))); x.strokeStyle = '#ffd21f'; x.stroke(); x.setLineDash([]); } });
}
/* ---------- Aufträge & Großprojekte ---------- */
function panelAuftraege() {
  klick(); auftraegeAuffuellen();
  const A = S.auftraege.map((a, k) => { if (!a) return `<div class="zeile zu"><div class="ic">⏳</div><div><b>Neuer Auftrag kommt gleich …</b><small>${dauer(Math.max(0, (S.auftragAb - Date.now()) / 1000))}</small></div></div>`;
    const q = Math.min(1, a.ist / a.ziel), rest = (a.bis - Date.now()) / 1000, p = PK[a.prod];
    return `<div class="zeile ${a.gross ? 'gross' : ''}"><div class="ic gross">${a.ic}</div><div><b>${a.kunde}${a.gross ? ' · GROSSAUFTRAG' : ''}</b><small>Liefere ${p.ic} <b>${p.n}</b> für ${euro(a.ziel)} · noch ${dauer(rest)}</small><div class="fort"><i style="width:${q * 100}%"></i></div><small>Lohn: ${euro(a.lohn)} + ${a.dia} 💎${a.kiste ? ' + ' + KISTEN.find(k => k.id === a.kiste).ic : ''}</small><small class="fein2">${a.text}</small></div>
      ${a.fertig ? `<button class="kauf ok" onclick="const r=auftragAbholen(${k});if(r){konfetti(LW/2,scrollY+150,60);toast('+'+euro(r.lohn));}panelAuftraege()">ABHOLEN</button>` : `<span class="tag">${Math.floor(q * 100)} %</span>`}</div>`; }).join('');
  const P = naechstesProjekt(), fertig = PROJEKTE.filter(p => S.projekte[p.id]);
  let pr = ''; if (S.projekt) { const X = PROJEKTE.find(p => p.id === S.projekt.id), rest = (S.projekt.bis - Date.now()) / 1000, q = 1 - rest / (X.min * 60), sp = projektSofortPreis();
    pr = `<div class="zeile gross"><div class="ic gross">${X.ic}</div><div><b>${X.n}</b> <span class="tag">im Bau</span><small>${X.t}</small><div class="fort"><i style="width:${q * 100}%"></i></div><small>Fertig in ${dauer(rest)} – auch wenn Du offline bist</small></div><button class="kauf ${S.dia >= sp ? 'ok' : ''}" onclick="if(S.dia>=${sp}){S.dia-=${sp};S.projekt.bis=Date.now();projektFertigPruefen();panelAuftraege()}else toast('Zu wenig 💎')">SOFORT<br>${sp} 💎</button></div>`; }
  else if (P) { const ok = W().geld >= P.kosten; pr = `<div class="zeile gross"><div class="ic gross">${P.ic}</div><div><b>${P.n}</b><small>${P.t}</small><small>Bauzeit ${dauer(P.min * 60)} · Kosten ${euro(P.kosten)}</small></div><button class="kauf ${ok ? 'ok' : ''}" onclick="if(projektStarten()){konfetti(LW/2,scrollY+150,40);panelAuftraege()}else toast('Zu wenig Geld in dieser Kasse')">BAUEN</button></div>`; }
  else pr = '<p class="mitte gut">🌍 Alle Großprojekte gebaut – Du bist ein Weltkonzern!</p>';
  const keineA = !S.auftraege.length ? '<p class="mitte fein">Kundenaufträge gibt es, sobald Dein Werk einen Brecher hat.</p>' : '';
  zeigen(`<h2>📦 KUNDENAUFTRÄGE</h2>${keineA}<p class="fein">Aufträge laufen über das Produkt, das ein Werk gerade herstellt. Wechsle an der 📈 Börse passend um!</p>${A}
    <h3>🏗 GROSSPROJEKTE (${fertig.length}/${PROJEKTE.length})</h3><p class="fein">Bauen in Echtzeit – von Minuten bis zu 6 Stunden. Jedes Projekt wirkt dauerhaft in allen Werken.</p>${pr}
    <div class="chips">${fertig.map(p => `<span class="tag gruen">${p.ic} ${p.n}</span>`).join('')}</div>`, 'auftraege');
}
/* ---------- Forschung ---------- */
function panelForschung() {
  klick(); zeigen(`<h2>🔬 FORSCHUNG</h2><p class="fein">Gilt für alle Werke. Bezahlt mit Geld aus der aktuellen Kasse (${euro(W().geld)}) oder mit 💎.</p>` + FORSCHUNG.map(f => { const lv = fo(f.id), max = lv >= f.max, p = preisForschung(f), ok = !max && (f.w === 'geld' ? W().geld >= p : S.dia >= p);
    return `<div class="zeile"><div class="ic gross">${f.ic}</div><div><b>${f.n}</b> <span class="tag">${lv}/${f.max}</span><small>${f.t}</small><div class="fort"><i style="width:${lv / f.max * 100}%"></i></div></div><button class="kauf ${ok ? 'ok' : ''}" ${max ? 'disabled' : ''} onclick="forschen('${f.id}')">${max ? 'MAX' : f.w === 'geld' ? euro(p) : p + ' 💎'}</button></div>`; }).join(''), 'forschung');
}
function forschen(id) { const f = FK[id], p = preisForschung(f); if (fo(id) >= f.max) return; if (f.w === 'geld') { if (W().geld < p) return toast('Zu wenig Geld'); W().geld -= p; } else { if (S.dia < p) return toast('Zu wenig 💎'); S.dia -= p; } S.forschung[id] = fo(id) + 1; fanfare(); panelForschung(); }
/* ---------- Shop, Meister, Rad, Boost ---------- */
function panelShop() {
  klick(); const radFrei = Date.now() >= S.radAb;
  zeigen(`<h2>🎁 SHOP</h2><div class="stat"><div>💎 Diamanten<b>${S.dia}</b></div><div>📜 Meisterbriefe<b>${zahl(S.briefe)}</b></div></div>
    <h3>MEISTER-KISTEN</h3>${KISTEN.map(k => `<div class="zeile"><div class="ic gross">${k.ic}</div><div><b>${k.n}</b><small>${k.k} Karte${k.k > 1 ? 'n' : ''} · Legendär ${(k.ch[3] * 100).toLocaleString('de-DE')} % · Episch ${(k.ch[2] * 100).toLocaleString('de-DE')} %</small></div><button class="kauf ${S.dia >= k.preis ? 'ok' : ''}" onclick="kisteOeffnen('${k.id}')">${k.preis} 💎</button></div>`).join('')}
    <button class="knopf grau" onclick="panelMeister()">🎖 MEINE MEISTER (${Object.keys(S.karten).length}/${MEISTER.length})</button>
    <h3>EXTRAS</h3><div class="zeile"><div class="ic gross">🎡</div><div><b>Glücksrad</b><small>${radFrei ? 'Gratis-Dreh bereit!' : 'Gratis in ' + dauer((S.radAb - Date.now()) / 1000)}</small></div><button class="kauf ok" onclick="radPanel()">${radFrei ? 'GRATIS' : '5 💎'}</button></div>
    <div class="zeile"><div class="ic gross">⚡</div><div><b>Boost x2</b><small>${S.boostLadung} Gratis-Ladungen · je 20 min doppelter Gewinn</small></div><button class="kauf ok" onclick="boostPanel()">ÖFFNEN</button></div>
    <div class="zeile"><div class="ic gross">🧠</div><div><b>Kalk-Quiz</b><small>Richtige Antwort = 2 💎 (heute ${S.quizTag === heute() ? S.quizN : 0}/5)</small></div><button class="kauf ok" onclick="quizStart()">QUIZ</button></div>
    <h3>🏆 ERFOLGE (${Object.keys(S.erfolge).length}/${ERFOLGE.length})</h3><div class="erfolge">${ERFOLGE.map(e => `<div class="${S.erfolge[e.id] ? 'hat' : ''}" title="${e.n}">${e.ic}<small>${e.n}</small></div>`).join('')}</div>
    <h3>EINSTELLUNGEN</h3><button class="knopf grau" onclick="S.ton=!S.ton;panelShop()">TON: ${S.ton ? 'AN' : 'AUS'}</button>
    <p class="fein"><a href="klassisch.html">Erste Version</a> · <a href="mine.html">Kalk-Mine</a> · <a href="../index.html">Alle Spiele</a></p>
    <button class="knopf" style="background:#7a1d18;color:#fff" onclick="if(confirm('Wirklich alles löschen?')){localStorage.removeItem(SPEICHER);location.reload()}">SPIELSTAND LÖSCHEN</button>`, 'shop');
}
function panelMeister(filter) {
  const L = Object.keys(ANLAGEN).filter(a => !filter || a === filter).map(a => { const eig = MEISTER.filter(m => m.a === a && S.karten[m.id]);
    return `<h3>${ANLAGEN[a].ic} ${ANLAGEN[a].n.toUpperCase()}</h3>${eig.length ? eig.map(m => `<div class="zeile" style="--r:${SELTEN[m.s].f}"><div class="ic gross">🎖</div><div><b>${m.name}</b><small style="color:${SELTEN[m.s].f}">${SELTEN[m.s].n} · Stufe ${S.karten[m.id]}/5 · x${zahl(SELTEN[m.s].mult * (1 + .25 * (S.karten[m.id] - 1)))}</small></div>${S.meister[a] === m.id ? '<span class="tag gelb">IM EINSATZ</span>' : `<button class="kauf ok" onclick="S.meister['${a}']='${m.id}';panelMeister(${filter ? `'${filter}'` : ''})">EINSETZEN</button>`}</div>`).join('') : '<p class="fein">Noch keine Karte – öffne Kisten!</p>'}`; }).join('');
  zeigen(`<h2>🎖 MEISTER/-INNEN</h2><p class="fein">Meister wirken in allen Werken auf ihre Anlage. Doppelte Karten machen sie stärker.</p>${L}`, 'meister');
}
const RAD = [{ n: '5 min Ertrag', f: '#3cc46a', fn: () => { const b = Math.max(500, rateWerk(W(), false) * 300); verdienen(b); return euro(b); } }, { n: '2 💎', f: '#70ceec', fn: () => { S.dia += 2; return '2 💎'; } },
  { n: 'Holzkiste', f: '#b07840', fn: () => { setTimeout(() => kisteOeffnen('holz', true), 900); return '📦 Holzkiste'; } }, { n: '30 min Ertrag', f: '#2a9e4c', fn: () => { const b = Math.max(3000, rateWerk(W(), false) * 1800); verdienen(b); return euro(b); } },
  { n: '5 💎', f: '#3a8fd8', fn: () => { S.dia += 5; return '5 💎'; } }, { n: 'Boost', f: '#ffd21f', fn: () => { S.boostBis = Math.max(Date.now(), S.boostBis) + 10 * 60e3; return '⚡ 10 min Boost'; } },
  { n: 'Stahlkiste', f: '#8a96a3', fn: () => { setTimeout(() => kisteOeffnen('eisen', true), 900); return '🧰 Stahlkiste'; } }, { n: '15 💎', f: '#d08cff', fn: () => { S.dia += 15; return '15 💎'; } }];
const RAD_W = [22, 20, 14, 12, 12, 10, 6, 4];
function radPanel() {
  const frei = Date.now() >= S.radAb; zeigen(`<h2>🎡 GLÜCKSRAD</h2><div class="rad"><canvas id="radC" width="300" height="300"></canvas><i class="zeiger">▼</i></div><button class="knopf gelb" id="drehen">${frei ? 'GRATIS DREHEN' : 'DREHEN · 5 💎'}</button><p class="fein">Gratis alle 4 Stunden.</p>`, 'rad');
  const c = $('#radC'), x = c.getContext('2d'); RAD.forEach((s, k) => { const a0 = k / 8 * Math.PI * 2 - Math.PI / 2, a1 = a0 + Math.PI / 4; x.beginPath(); x.moveTo(150, 150); x.arc(150, 150, 146, a0, a1); x.fillStyle = s.f; x.fill(); x.strokeStyle = '#000'; x.lineWidth = 3; x.stroke(); x.save(); x.translate(150, 150); x.rotate(a0 + Math.PI / 8); x.fillStyle = '#000'; x.font = '700 17px "Barlow Condensed",sans-serif'; x.textAlign = 'right'; x.fillText(s.n, 136, 6); x.restore(); });
  x.fillStyle = '#222'; x.beginPath(); x.arc(150, 150, 16, 0, 7); x.fill();
  $('#drehen').onclick = () => { if (!frei) { if (S.dia < 5) return toast('Zu wenig 💎'); S.dia -= 5; } else S.radAb = Date.now() + 4 * 3600e3; $('#drehen').disabled = true;
    let r = Math.random() * 100, k = 0; while (r > RAD_W[k]) { r -= RAD_W[k]; k++; } const ziel = 360 * 6 + (360 - (k * 45 + 22.5)); c.style.transition = 'transform 3.2s cubic-bezier(.15,.8,.2,1)'; c.style.transform = `rotate(${ziel}deg)`;
    let t = 0; const tick = setInterval(() => { ton(700 + Math.random() * 300, .02); if (++t > 26) clearInterval(tick); }, 110);
    setTimeout(() => { const g2 = RAD[k].fn(); fanfare(); konfetti(LW / 2, scrollY + 160, 70); toast('🎡 Gewonnen: ' + g2); speichern(); setTimeout(() => { if (panelArt === 'rad') zu(); }, 1200); }, 3400); };
}
function boostPanel() { boostLaden(); zeigen(`<h2>⚡ BOOST</h2><p class="gr">x2</p><p class="mitte">Doppelter Gewinn in <b>allen Werken</b> für 20 Minuten.</p>${boostAktiv() ? `<p class="mitte gut">Aktiv: noch ${dauer((S.boostBis - Date.now()) / 1000)}</p>` : ''}
  <button class="knopf gelb" ${S.boostLadung ? '' : 'disabled'} onclick="boostStarten();boostPanel()">GRATIS-LADUNG (${S.boostLadung}/3)</button><button class="knopf cyan" onclick="boostStarten(true);boostPanel()">+20 MIN · 5 💎</button><p class="fein">Eine Gratis-Ladung kommt alle 30 Minuten zurück.</p>`, 'boost'); }
/* ---------- Quiz ---------- */
const heute = () => new Date().toDateString();
function quizFrage(fertig) { const q = QUIZ[Math.random() * QUIZ.length | 0], A = q.a.map((t, k) => ({ t, r: k === 0 })).sort(() => Math.random() - .5);
  zeigen(`<h2>🧠 KALK-QUIZ</h2><p class="mitte frage">${q.f}</p><div class="quiz">${A.map((a, k) => `<button data-r="${a.r ? 1 : 0}">${a.t}</button>`).join('')}</div>`, 'puzq');
  document.querySelectorAll('.quiz button').forEach(b => b.onclick = () => { const r = b.dataset.r === '1'; document.querySelectorAll('.quiz button').forEach(x => { x.disabled = true; if (x.dataset.r === '1') x.classList.add('r'); }); if (!r) b.classList.add('f'); r ? fanfare() : ton(150, .3, 'sawtooth', .05); if (r) S.stat.quiz++; setTimeout(() => fertig(r), 1100); }); }
function quizStart() { if (S.quizTag !== heute()) { S.quizTag = heute(); S.quizN = 0; } if (S.quizN >= 5) return toast('Heute schon 5 Fragen – morgen wieder!'); quizFrage(r => { S.quizN++; if (r) { S.dia += 2; toast('Richtig! +2 💎'); } else toast('Leider falsch.'); panelShop(); }); }
/* ---------- Puzzles: Kabel verbinden, Schalter-Reihenfolge, Druck einstellen ---------- */
let puzStop = false;
const KFARBEN = [['#e2453b', 'Rot'], ['#3a8fd8', 'Blau'], ['#ffd21f', 'Gelb'], ['#3cc46a', 'Grün'], ['#ff8a00', 'Orange'], ['#d08cff', 'Lila']];
function puzzle(typ, stufe, titel, text, fertig) { puzStop = false; ({ kabel: kabelPuzzle, schalter: schalterPuzzle, druck: druckPuzzle })[typ](stufe, titel, text, fertig); }
function kabelPuzzle(stufe, titel, text, fertig) {
  const n = Math.min(6, 2 + stufe), rechts = [...Array(n).keys()].sort(() => Math.random() - .5); let fehler = 0, sel = null, ok = 0; const maxF = 4;
  zeigen(`<h2>${titel}</h2><p class="mitte">${text}</p><p class="fein">Verbinde jedes Kabel mit der Klemme in derselben Farbe. Tippe links, dann rechts – oder ziehe.</p>
    <div class="kabel" id="kab"><svg id="kabSvg"></svg><div class="spalte">${[...Array(n).keys()].map(k => `<button class="kl" data-k="${k}" style="--f:${KFARBEN[k][0]}"><i></i></button>`).join('')}</div><div class="mitteK">⚡</div><div class="spalte">${rechts.map(k => `<button class="kr" data-k="${k}" style="--f:${KFARBEN[k][0]}"><i></i>${KFARBEN[k][1]}</button>`).join('')}</div></div>
    <p class="mitte" id="kabF">Fehler: 0 / ${maxF}</p>`, 'puzk');
  const box = $('#kab'), svg = $('#kabSvg');
  const linie = (a, b, farbe, tmp) => { const r = box.getBoundingClientRect(), A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); const x1 = A.right - r.left - 6, y1 = A.top + A.height / 2 - r.top, x2 = B.left - r.left + 6, y2 = B.top + B.height / 2 - r.top;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${x1},${y1} C${x1 + 50},${y1} ${x2 - 50},${y2} ${x2},${y2}`); p.setAttribute('stroke', farbe); p.setAttribute('stroke-width', '7'); p.setAttribute('fill', 'none'); p.setAttribute('stroke-linecap', 'round'); if (tmp) p.setAttribute('stroke-dasharray', '6 6'); svg.appendChild(p); return p; };
  const versuch = (l, r) => { if (!l || !r || r.classList.contains('fest')) return; if (l.dataset.k === r.dataset.k) { l.classList.add('fest'); r.classList.add('fest'); l.classList.remove('sel'); linie(l, r, KFARBEN[+l.dataset.k][0]); ton(880, .08); ok++; if (ok === n) { fanfare(); setTimeout(() => fertig(true), 600); } }
    else { fehler++; ton(120, .25, 'sawtooth', .06); box.classList.add('wackel'); setTimeout(() => box.classList.remove('wackel'), 400); funken(LW / 2, scrollY + 200, 12); $('#kabF').textContent = `Fehler: ${fehler} / ${maxF} – Funke! Falsche Klemme.`; l.classList.remove('sel'); if (fehler >= maxF) setTimeout(() => fertig(false), 500); } sel = null; };
  box.querySelectorAll('.kl').forEach(b => { b.onpointerdown = e => { if (b.classList.contains('fest')) return; box.querySelectorAll('.kl').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; klick(); }; });
  box.querySelectorAll('.kr').forEach(b => { b.onclick = () => sel && versuch(sel, b); });
  box.onpointerup = e => { if (!sel) return; const el = document.elementFromPoint(e.clientX, e.clientY), r = el && el.closest('.kr'); if (r) versuch(sel, r); };
}
function schalterPuzzle(stufe, titel, text, fertig) {
  const S4 = [['🔌', 'Freischalten', '#e2453b'], ['🔒', 'Sichern', '#3a8fd8'], ['🔍', 'Prüfen', '#3cc46a'], ['⚡', 'Erden', '#ffd21f']], lang = 2 + stufe, folge = Array.from({ length: lang }, () => Math.random() * 4 | 0); let pos = 0, fehler = 0, sperre = true;
  zeigen(`<h2>${titel}</h2><p class="mitte">${text}</p><p class="fein">Merke Dir die Reihenfolge und drücke die Schalter genauso nach (${lang} Schritte).</p><div class="schalter">${S4.map((s, k) => `<button data-k="${k}" style="--f:${s[2]}">${s[0]}<small>${s[1]}</small></button>`).join('')}</div><p class="mitte" id="schS">Schau genau hin …</p>`, 'puzs');
  const B = [...document.querySelectorAll('.schalter button')];
  const zeige = () => { sperre = true; $('#schS').textContent = 'Schau genau hin …'; folge.forEach((k, q) => { setTimeout(() => { if (puzStop) return; B[k].classList.add('leucht'); ton(300 + k * 120, .25, 'triangle', .06); setTimeout(() => B[k].classList.remove('leucht'), 420); }, 700 + q * 650); }); setTimeout(() => { sperre = false; pos = 0; if ($('#schS')) $('#schS').textContent = 'Jetzt Du!'; }, 700 + lang * 650); };
  B.forEach(b => b.onclick = () => { if (sperre) return; const k = +b.dataset.k; b.classList.add('leucht'); setTimeout(() => b.classList.remove('leucht'), 200); ton(300 + k * 120, .15, 'triangle', .06);
    if (k === folge[pos]) { pos++; if (pos === lang) { sperre = true; fanfare(); $('#schS').textContent = '✔ Richtig!'; setTimeout(() => fertig(true), 600); } }
    else { fehler++; ton(120, .3, 'sawtooth', .06); if (fehler >= 3) { sperre = true; setTimeout(() => fertig(false), 400); } else { $('#schS').textContent = `Falsch (${fehler}/3) – nochmal ansehen`; setTimeout(zeige, 800); } } });
  zeige();
}
function druckPuzzle(stufe, titel, text, fertig) {
  const breite = Math.max(.14, .32 - stufe * .05), noetig = 1 + stufe; let treffer = 0, fehler = 0, t = 0, mitte = .3 + Math.random() * .4, letzt = performance.now();
  zeigen(`<h2>${titel}</h2><p class="mitte">${text}</p><p class="fein">Drücke STOPP, wenn die Nadel im grünen Bereich ist (${noetig}× nötig).</p><div class="druck"><div class="skala"><b id="dZone"></b><i id="dNadel"></i></div><div class="lampen">${Array.from({ length: noetig }, () => '<span></span>').join('')}</div></div><button class="knopf gelb" id="dStop">STOPP</button><p class="mitte" id="dS">Fehler: 0 / 3</p>`, 'puzd');
  const setz = () => { $('#dZone').style.left = (mitte - breite / 2) * 100 + '%'; $('#dZone').style.width = breite * 100 + '%'; }; setz();
  const lauf = () => { if (puzStop || !$('#dNadel')) return; const n = performance.now(); t += (n - letzt) / 1000 * (1.1 + stufe * .25); letzt = n; $('#dNadel').style.left = (Math.sin(t * 2) * .5 + .5) * 100 + '%'; requestAnimationFrame(lauf); }; lauf();
  $('#dStop').onclick = () => { const p = Math.sin(t * 2) * .5 + .5; if (Math.abs(p - mitte) <= breite / 2) { document.querySelectorAll('.lampen span')[treffer].classList.add('an'); treffer++; ton(880, .1); mitte = .2 + Math.random() * .6; setz(); if (treffer >= noetig) { puzStop = true; fanfare(); setTimeout(() => fertig(true), 500); } }
    else { fehler++; ton(120, .25, 'sawtooth', .06); $('#dS').textContent = `Daneben! Fehler: ${fehler} / 3`; if (fehler >= 3) { puzStop = true; setTimeout(() => fertig(false), 400); } } };
}
const PUZ = ['kabel', 'schalter', 'druck'], PUZ_TEXT = { kabel: 'Ein Kabel im Schaltschrank hat sich gelöst.', schalter: 'Die Anlage muss nach den 5 Sicherheitsregeln wieder angefahren werden.', druck: 'Der Hydraulikdruck spinnt – stelle ihn neu ein.' };
popupF = (art, x) => {
  if (art === 'stoerung') { const w = W(), i = x, typ = PUZ[(w.stoerArt && w.stoerArt[i]) || 0], st = 1 + (WD().rang >= 6 ? 1 : 0), A = ANLAGEN[anlId(w, i)];
    puzzle(typ, st, `🛠 STÖRUNG · ${A.n.toUpperCase()}`, PUZ_TEXT[typ], ok => { if (ok) { const b = stoerungBeheben(i); konfetti(LW / 2, kartenY(i) + 90, 50); zeigen(`<h2>✔ REPARIERT!</h2><p class="mitte">${A.n} läuft wieder.</p><p class="gr">+${euro(b)}</p><p class="fein">Reparatur-Bonus. Das macht ein/e ${A.beruf} jeden Tag!</p><button class="knopf gelb" onclick="zu()">WEITER ▶</button>`); }
      else zeigen(`<h2>✖ NICHT GESCHAFFT</h2><p class="mitte">Kein Problem – versuch es nochmal, diesmal etwas leichter.</p><button class="knopf gelb" onclick="puzzle('${typ}',0,'🛠 NEUER VERSUCH','${PUZ_TEXT[typ]}',ok=>{if(ok){stoerungBeheben(${i});zu();toast('✔ Repariert!')}else zu()})">NOCHMAL</button><button class="knopf grau" onclick="zu()">SPÄTER</button>`); }); }
  if (art === 'kiste') { const html = x.map(({ m, alt }) => `<div class="kk" style="--r:${SELTEN[m.s].f}"><div class="ic gross">🎖</div><b>${m.name}</b><small style="color:${SELTEN[m.s].f}">${SELTEN[m.s].n}</small><small>${ANLAGEN[m.a].ic} ${ANLAGEN[m.a].n} · ${alt ? `Stufe ${S.karten[m.id]}` : 'NEU!'}</small></div>`).join('');
    konfetti(LW / 2, scrollY + 160, 60); zeigen(`<h2>🎁 KISTE GEÖFFNET</h2><div class="kisten">${html}</div><p class="fein">Bessere Karten werden automatisch eingesetzt.</p><button class="knopf gelb" onclick="zu()">SUPER ▶</button>`); }
};
/* ---------- Events (je heftiger, desto schwerer das Puzzle) ---------- */
function evBonus(sek) { const b = Math.max(100, rateWerk(W(), false) * sek); verdienen(b); return b; }
let evMult = { m: 1, bis: 0 };
const EVENTS = [
  { ic: '⛈', n: 'UNWETTER!', heft: 3, puz: 'kabel', t: 'Ein schweres Gewitter zieht über das Werk. Sichere die Stromversorgung, bevor der Blitz einschlägt!', ok: () => `Strom gesichert! +${euro(evBonus(240))}`, nein: () => { evMult = { m: .6, bis: Date.now() + 180e3 }; return '3 Minuten nur 60 % Leistung.'; }, wetter: true },
  { ic: '⚡', n: 'STROMAUSFALL', heft: 2, puz: 'kabel', t: 'Im Umspannwerk ist eine Sicherung geflogen. Verbinde die Leitungen neu!', ok: () => `Strom ist wieder da! +${euro(evBonus(150))}`, nein: () => { evMult = { m: .5, bis: Date.now() + 90e3 }; return '90 Sekunden halbe Leistung.'; } },
  { ic: '🪨', n: 'FELSRUTSCH', heft: 3, puz: 'druck', t: 'An der oberen Sohle rutscht Gestein nach. Halte den Hydraulikdruck der Stützen stabil!', ok: () => `Sohle gesichert! +${euro(evBonus(240))} und 2 💎`, nein: () => { evMult = { m: .7, bis: Date.now() + 150e3 }; return 'Aufräumen kostet Zeit: 70 % Leistung.'; }, dia: 2 },
  { ic: '💧', n: 'ROHRBRUCH', heft: 2, puz: 'druck', t: 'In der Wasserleitung ist der Druck zu hoch. Stelle das Ventil richtig ein!', ok: () => `Leitung dicht! +${euro(evBonus(120))}`, nein: () => { evMult = { m: .75, bis: Date.now() + 90e3 }; return 'Kurz 75 % Leistung.'; } },
  { ic: '🦺', n: 'SICHERHEITSKONTROLLE', heft: 2, puz: 'schalter', t: 'Die Berufsgenossenschaft prüft, ob die 5 Sicherheitsregeln eingehalten werden.', ok: () => 'Bestanden! +3 💎', nein: () => 'Nachschulung – nächstes Mal klappt es!', dia: 3 },
  { ic: '🔧', n: 'WARTUNG FÄLLIG', heft: 1, puz: 'schalter', t: 'Der Brecher braucht neue Brechbacken. Fahre die Anlage sicher herunter.', ok: () => `Gewartet! +${euro(evBonus(90))}`, nein: () => 'Wartung verschoben.' },
  { ic: '📞', n: 'GROSSKUNDE RUFT AN', heft: 1, puz: 'quiz', t: 'Ein Stahlwerk will wissen, ob Du Dich mit Kalk auskennst.', ok: () => { evMult = { m: 2, bis: Date.now() + 120e3 }; return '2 Minuten doppelter Gewinn!'; }, nein: () => 'Der Kunde bestellt woanders.' },
  { ic: '🏫', n: 'SCHULKLASSE ZU BESUCH', heft: 1, puz: 'quiz', t: 'Eine 9. Klasse besucht das Werk und stellt eine Frage. Weißt Du die Antwort?', ok: () => 'Die Klasse ist begeistert! +3 💎', nein: () => 'Macht nichts – Lernen gehört dazu.', dia: 3 },
  { ic: '📦', n: 'LIEFERUNG AM TOR', heft: 0, t: 'Der Kalk-Verband schickt eine Holzkiste als Geschenk!', geschenk: 'holz' }
];
function eventStarten() {
  if (panelArt || S.tutorial < 4) return; const e = EVENTS[Math.random() * EVENTS.length | 0]; S.stat.events++; if (e.wetter) { EVENT_WETTER = true; BLITZ = .9; SHAKE = 6; rauschTon(1.2, .15, 300); }
  const ende = ok => { EVENT_WETTER = false; const msg = ok ? e.ok() : e.nein(); if (ok && e.dia) S.dia += e.dia; if (ok) konfetti(LW / 2, scrollY + 150, 50); zeigen(`<h2>${e.ic} ${ok ? 'GESCHAFFT!' : 'SCHADE'}</h2><p class="mitte">${msg}</p><button class="knopf gelb" onclick="zu()">WEITER ▶</button>`); };
  const st = ['Leicht', 'Leicht', 'Mittel', 'Heftig'][e.heft];
  zeigen(`<h2>${e.ic} ${e.n}</h2><p class="mitte">${e.t}</p>${e.heft ? `<p class="mitte"><span class="tag ${e.heft >= 3 ? 'rot' : e.heft >= 2 ? 'gelb' : 'gruen'}">${st}</span></p>` : ''}<button class="knopf gelb" id="evLos">${e.geschenk ? 'ÖFFNEN' : 'LOS GEHT\'S'}</button>`, 'puzev');
  $('#evLos').onclick = () => { if (e.geschenk) { zu(); return kisteOeffnen(e.geschenk, true); } if (e.puz === 'quiz') return quizFrage(ende); puzzle(e.puz, e.heft, `${e.ic} ${e.n}`, e.t, ende); if (e.wetter) EVENT_WETTER = true; };
}
/* ---------- Erfolge ---------- */
const anzW = () => Object.keys(S.werke).length, maxN = () => Math.max(...Object.values(S.werke).flatMap(w => w.n));
const ERFOLGE = [
  { id: 'start', ic: '⛏', n: 'Erste Sprengung', d: 1, t: () => S.stat.tipp >= 1 }, { id: 'tipp', ic: '💥', n: '500 Sprengungen', d: 3, t: () => S.stat.tipp >= 500 },
  { id: 'az1', ic: '👷', n: 'Erste/n Azubi eingestellt', d: 2, t: () => Object.values(S.werke).some(w => w.az.some(Boolean)) }, { id: 'azAlle', ic: '🎓', n: 'Alle Anlagen mit Azubi', d: 5, t: () => Object.values(S.werke).some(w => w.az.every(Boolean)) },
  { id: 'n100', ic: '💯', n: '100 Anlagen einer Sorte', d: 3, t: () => maxN() >= 100 }, { id: 'n500', ic: '🏗', n: '500 Anlagen einer Sorte', d: 8, t: () => maxN() >= 500 }, { id: 'n1000', ic: '🏰', n: '1.000 Anlagen einer Sorte', d: 15, t: () => maxN() >= 1000 },
  { id: 'g10', ic: '⚙', n: '10 Geräte-Upgrades', d: 2, t: () => S.stat.geraete >= 10 }, { id: 'g100', ic: '🔩', n: '100 Geräte-Upgrades', d: 6, t: () => S.stat.geraete >= 100 }, { id: 'g500', ic: '🤖', n: '500 Geräte-Upgrades', d: 15, t: () => S.stat.geraete >= 500 },
  { id: 'w2', ic: '🏭', n: 'Zweites Werk', d: 3, t: () => anzW() >= 2 }, { id: 'w6', ic: '🌍', n: '6 Werke', d: 6, t: () => anzW() >= 6 }, { id: 'w12', ic: '✈', n: '12 Werke', d: 10, t: () => anzW() >= 12 }, { id: 'w36', ic: '👑', n: 'Alle 36 Werke', d: 50, t: () => anzW() >= 36 },
  { id: 'ausland', ic: '🗺', n: 'Werk im Ausland', d: 3, t: () => Object.keys(S.werke).some(k => !k.startsWith('de')) }, { id: 'gross', ic: '🏰', n: 'Großes Werk eröffnet', d: 5, t: () => Object.keys(S.werke).some(k => k.endsWith('-g')) },
  { id: 'au', ic: '🐨', n: 'Werk in Australien', d: 10, t: () => Object.keys(S.werke).some(k => k.startsWith('au')) },
  { id: 'st1', ic: '🛠', n: 'Erste Störung repariert', d: 2, t: () => S.stat.stoer >= 1 }, { id: 'st25', ic: '🧰', n: '25 Störungen repariert', d: 8, t: () => S.stat.stoer >= 25 },
  { id: 'ev10', ic: '⛈', n: '10 Events erlebt', d: 5, t: () => S.stat.events >= 10 }, { id: 'lkw', ic: '🚛', n: 'Goldenen LKW erwischt', d: 2, t: () => S.stat.lkw >= 1 }, { id: 'lkw25', ic: '🏆', n: '25 goldene LKW', d: 8, t: () => S.stat.lkw >= 25 },
  { id: 'au1', ic: '📦', n: 'Erster Kundenauftrag', d: 2, t: () => S.stat.auftrag >= 1 }, { id: 'au25', ic: '🤝', n: '25 Kundenaufträge', d: 10, t: () => S.stat.auftrag >= 25 },
  { id: 'wechsel', ic: '📈', n: '10-mal Produkt gewechselt', d: 4, t: () => S.stat.wechsel >= 10 }, { id: 'pcc', ic: '✨', n: 'PCC hergestellt', d: 6, t: () => Object.values(S.werke).some(w => w.produkt === 'pcc') },
  { id: 'pr1', ic: '🏗', n: 'Erstes Großprojekt', d: 3, t: () => S.stat.projekte >= 1 }, { id: 'pr9', ic: '🏛', n: '9 Großprojekte', d: 10, t: () => S.stat.projekte >= 9 }, { id: 'pr18', ic: '🌍', n: 'Alle Großprojekte', d: 40, t: () => S.stat.projekte >= 18 },
  { id: 'mod', ic: '📜', n: 'Werk modernisiert', d: 5, t: () => S.stat.modern >= 1 }, { id: 'kiste', ic: '🎁', n: '10 Kisten geöffnet', d: 5, t: () => S.stat.kisten >= 10 }, { id: 'leg', ic: '🌟', n: 'Legendäre Karte', d: 10, t: () => Object.keys(S.karten).some(id => MK[id] && MK[id].s === 3) },
  { id: 'quiz', ic: '🧠', n: '10 Quizfragen richtig', d: 5, t: () => S.stat.quiz >= 10 }, { id: 'mio', ic: '💰', n: '1 Million verdient', d: 2, t: () => S.gesamt >= 1e6 }, { id: 'bio', ic: '💎', n: '1 Billion verdient', d: 5, t: () => S.gesamt >= 1e12 }, { id: 'quad', ic: '🚀', n: '1 Quadrillion verdient', d: 10, t: () => S.gesamt >= 1e24 }
];
function erfolgePruefen() { for (const e of ERFOLGE) if (!S.erfolge[e.id] && e.t()) { S.erfolge[e.id] = 1; S.dia += e.d; fanfare(); toast(`🏆 ${e.n} · +${e.d} 💎`); } }
/* ---------- Tutorial ---------- */
const TUT = ['👆 Tippe auf den Steinbruch – die SKW holen Kalkstein!', '💰 Kaufe mit KAUFEN mehr Abbau-Kapazität.', '👷 Stelle eine/n Azubi ein – dann läuft alles automatisch.', '⚙ Öffne die GERÄTE und rüste die Maschinen auf!'];
function tutorialWeiter(n) { if (S.tutorial === n - 1) { S.tutorial = n; tutorialZeigen(); } }
function tutorialZeigen() { const t = $('#tipp'); if (S.tutorial < TUT.length) { t.textContent = TUT[S.tutorial]; t.style.display = 'block'; } else t.style.display = 'none'; }
function tutorialHand() { if (S.tutorial >= 4) return; const y = kartenY(0), P = [[200, y + 120], [LW - 64, y + SH + 40], [44, y + SH + 40], [LW - 50, y + 22]][S.tutorial], b = Math.sin(TT * 6) * 6; g.save(); g.translate(0, -scrollY); g.strokeStyle = '#ffd21f'; g.lineWidth = 3; g.beginPath(); g.arc(P[0], P[1], 22 + b, 0, ARC); g.stroke(); txt('👆', P[0] + 6, P[1] + 22 + b, 28, '#fff', 'center', false); g.restore(); }
/* ---------- Kopfzeile ---------- */
let geldAnz = 0;
function kopf() {
  const w = W(), z = w.geld; geldAnz = geldAnz + (z - geldAnz) * .35; if (Math.abs(z - geldAnz) < Math.max(1, z * 1e-4)) geldAnz = z;
  $('#geld').textContent = euro(geldAnz); const r = rateWerk(w, false); $('#rate').textContent = `${euro(r)}/s${anzW() > 1 ? ` · alle Werke ${euro(rateGesamt())}/s` : ''}${boostAktiv() ? ' · ⚡x2' : ''}${evMult.m !== 1 && Date.now() < evMult.bis ? (evMult.m > 1 ? ' · 📞x2' : ' · ⚠ gestört') : ''}`;
  $('#dia').textContent = S.dia; $('#radBtn').classList.toggle('bereit', Date.now() >= S.radAb); const b = $('#boostBtn'); b.classList.toggle('aktiv', boostAktiv()); b.innerHTML = boostAktiv() ? `⚡${Math.ceil((S.boostBis - Date.now()) / 60e3)}m` : `⚡${S.boostLadung}`;
  $('#modusBtn').textContent = MODI[S.modus];
  $('#pKarte').classList.toggle('an', WERKE.some(d => !S.werke[d.key] && d.kosten <= w.geld)); $('#pAuftraege').classList.toggle('an', S.auftraege.some(a => a && a.fertig) || (!S.projekt && naechstesProjekt() && naechstesProjekt().kosten <= w.geld));
  $('#pForschung').classList.toggle('an', FORSCHUNG.some(f => fo(f.id) < f.max && (f.w === 'geld' ? w.geld >= preisForschung(f) : S.dia >= preisForschung(f)))); $('#pShop').classList.toggle('an', Date.now() >= S.radAb);
  EVENT_MULT = Date.now() < evMult.bis ? evMult.m : 1;
}
function oeffne(t) { ({ werk: () => { zu(); scrollY = 0; }, karte: panelKarte, boerse: panelBoerse, auftraege: panelAuftraege, forschung: panelForschung, shop: panelShop })[t](); }
document.querySelectorAll('nav button').forEach(b => b.onclick = () => oeffne(b.dataset.t));
$('#radBtn').onclick = radPanel; $('#boostBtn').onclick = boostPanel; $('#diaBox').onclick = panelShop;
$('#modusBtn').onclick = () => { S.modus = (S.modus + 1) % MODI.length; klick(); kopf(); };
$('#besteBtn').onclick = () => { const n = besteUpgrades(); if (n) { toast(`⚡ ${n} Upgrades gekauft`); cacheLeeren(); } else toast('Gerade nichts bezahlbar'); };
/* ---------- Effekte aus der Logik ---------- */
effektF = (art, i, b) => {
  const y = i != null ? kartenY(i) : scrollY + 100;
  if (art === 'fertig') { if (b && i !== undefined && (!W().az[i] || zyklus(W(), i) > .9)) textFX(8 + CW / 2 + (Math.random() - .5) * 120, y + 60, '+' + euro(b), '#ffe36a', 15); }
  if (art === 'spreng') { const x = 60 + Math.random() * 260, yy = y + 50 + Math.random() * 60; staubWolke(x, yy, 14, 16, -20); steine(x, yy, 10, 60); SHAKE = Math.max(SHAKE, 4); BLITZ = Math.max(BLITZ, .12); rauschTon(.5, .14, 400); textFX(x, yy - 10, '+' + euro(b), '#fff', 14); }
  if (art === 'meilen') { konfetti(LW / 2, y + 100, 60); SHAKE = 5; }
  if (art === 'geraet') { funken(LW - 60, y + 30, 14); }
  if (art === 'azubi') { konfetti(44, y + SH + 30, 40); }
  if (art === 'stoer') { SHAKE = 6; }
  if (art === 'repariert') { textFX(LW / 2, y + 90, '+' + euro(b), '#7dff9a', 18); }
  if (art === 'projekt') { konfetti(LW / 2, scrollY + 150, 100); SHAKE = 8; }
};
/* ---------- Start-Popups ---------- */
function startPopups() {
  const L = [];
  const o = offlineErtrag(); if (o) L.push(() => zeigen(`<h2>🌙 WILLKOMMEN ZURÜCK</h2><p class="mitte">Deine Azubis haben ${dauer(o.weg)} weitergearbeitet (max. ${dauer(offlineMax())}).</p><p class="gr">+${euro(o.b)}</p><p class="fein">Verteilt auf alle Werke mit Azubis.</p><button class="knopf gelb" onclick="weiterPopup()">EINSAMMELN</button>`));
  if (S.bonusTag !== heute()) { const gestern = new Date(Date.now() - 864e5).toDateString(); S.serie = S.bonusTag === gestern ? S.serie % 7 + 1 : 1; S.bonusTag = heute(); const k = S.serie - 1, G = ['2 💎', '10 min Ertrag', '3 💎', '📦 Holzkiste', '5 💎', '⚡ Boost-Ladung', '🧰 Stahlkiste'];
    L.push(() => { zeigen(`<h2>📅 TAGESBONUS</h2><p class="mitte">Tag ${S.serie} von 7 – komm jeden Tag wieder!</p><div class="tage">${G.map((x, q) => `<div class="${q < k ? 'hat' : q === k ? 'heute' : ''}">Tag ${q + 1}<b>${x}</b></div>`).join('')}</div><button class="knopf gelb" id="bonusOk">ABHOLEN</button>`);
      $('#bonusOk').onclick = () => { [() => S.dia += 2, () => verdienen(Math.max(200, rateWerk(W(), false) * 600)), () => S.dia += 3, () => setTimeout(() => kisteOeffnen('holz', true), 300), () => S.dia += 5, () => S.boostLadung = Math.min(3, S.boostLadung + 1), () => setTimeout(() => kisteOeffnen('eisen', true), 300)][k](); fanfare(); weiterPopup(); }; }); }
  if (S.uebernahmeText) { const t = S.uebernahmeText; delete S.uebernahmeText; L.push(() => zeigen(`<h2>🎁 ÜBERNOMMEN</h2><p class="mitte">Willkommen bei <b>Kalkwerk Welt</b>! Wir haben übernommen: ${t}.</p><button class="knopf gelb" onclick="weiterPopup()">DANKE ▶</button>`)); }
  startListe = L; weiterPopup();
}
let startListe = [];
function weiterPopup() { const f = startListe.shift(); if (f) f(); else zu(); }
/* ---------- Hauptschleife ---------- */
let sek = 0, speichT = 0, evT = 0;
function schleife(jetzt) {
  let dt = (jetzt - letzteZeit) / 1000; letzteZeit = jetzt; if (dt > 5) { const o = offlineErtrag(); if (o) toast(`🌙 +${euro(o.b)} während Du weg warst`); dt = .016; } dt = Math.min(dt, .1); TT += dt;
  for (const w of Object.values(S.werke)) tickWerk(w, dt, w.key === S.aktiv);
  stoerungTick(dt); scrollen(dt); sek += dt; speichT += dt;
  if (sek > .25) { sek = 0; kopf(); projektFertigPruefen(); boostLaden(); auftraegeAuffuellen(); erfolgePruefen(); autoHaendler();
    if (!GL.an && Date.now() > GL.ab && S.tutorial >= 2) { GL.an = true; GL.x = -60; GL.ab = Date.now() + (180 + Math.random() * 240) * 1e3 / (1 + .08 * fo('logistik')); }
    if (Date.now() > S.eventAb) { S.eventAb = Date.now() + (240 + Math.random() * 300) * 1e3; eventStarten(); }
    if (panelArt === 'auftraege' && Math.random() < .3) panelAuftraege(); }
  if (speichT > 8) { speichT = 0; S.zeit = Date.now(); speichern(); }
  zeichnen(dt); tutorialHand(); requestAnimationFrame(schleife);
}
window.addEventListener('resize', groesse); document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); else { S.zeit = S.zeit || Date.now(); } }); window.addEventListener('pagehide', speichern);
groesse(); tutorialZeigen(); startPopups(); requestAnimationFrame(t => { letzteZeit = t; schleife(t); });
window.__welt = { S, W, kaufen, tippen, geraetKaufen, azubiKaufen, werkKaufen, eventStarten, puzzle, besteUpgrades, popupF, EVENTS };
