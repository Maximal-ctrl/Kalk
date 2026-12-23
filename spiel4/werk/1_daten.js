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
