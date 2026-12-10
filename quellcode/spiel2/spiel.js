'use strict';
/* =========================================================================
   KALKSTAPEL – Spiel 2 · inoffizieller Fan-Nachbau im Schaefer-Kalk-Stil
   Stapel Kalksteine, volle Reihen zerbröseln zu Kalkstaub, der Staub
   rieselt in den Trichter, läuft übers Band ins PCC-Silo und in den Lkw.
   ========================================================================= */
let W = 332, H = 320, OX = 92, OY = 0;
const GW = 240, GH = 320;
const cv = document.getElementById('cv');
/* Gezeichnet wird in einen kleinen Pixelpuffer, angezeigt ganzzahlig hochskaliert, damit jedes Pixel gleich groß bleibt */
const buf = document.createElement('canvas');
const g = buf.getContext('2d', { alpha: false });
buf.width = W; buf.height = H; g.imageSmoothingEnabled = false;
const anzeigeCtx = cv.getContext('2d', { alpha: false });
let pixelFaktor = 1;
const Q = new URLSearchParams(location.search);

/* ---------- Helfer ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
function hash(a, b = 0, c = 0) { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function hell(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r * f), 0, 255); gg = clamp(Math.round(gg * f), 0, 255); b = clamp(Math.round(b * f), 0, 255);
  return '#' + ((1 << 24) | (r << 16) | (gg << 8) | b).toString(16).slice(1);
}
function misch(a, b, t) {
  const n = parseInt(a.slice(1), 16), m = parseInt(b.slice(1), 16);
  const f = (s) => Math.round(((n >> s) & 255) * (1 - t) + ((m >> s) & 255) * t);
  return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1);
}
const P = {
  nacht: '#06223f', nacht2: '#0a2f54', nacht3: '#124272', cyan: '#70ceec', cyanH: '#b4e8f7', cyanD: '#3fa9cf',
  kalk: '#f4f2ec', kalkM: '#d9d4c4', kalkD: '#b9b2a0', gelb: '#ffd21f', rot: '#e2453b', gruen: '#5fb35a', gruenH: '#7ad36f',
  schwarz: '#1d1d1b', stahl: '#7d8a93', stahlD: '#4f5a62', stahlH: '#aab6bd', orange: '#f59a1e', himmel: '#8fc8ea', himmelU: '#dcecf1',
  gras: '#6f9a3c', grasD: '#557a2c', fels: '#c8c2b0', felsD: '#a39d8b', felsH: '#e6e1d3', blau: '#0460ad', kat: '#f2b81c', katD: '#c98a00',
  reifen: '#2a2c30', glas: '#9fd3ea', weiss: '#ffffff', feld: '#081a2e'
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const bay = (x, y) => BAYER[(x & 3) + ((y & 3) << 2)];
const ditherCache = {};
function ditherBild(w, h, c, d) {
  d = Math.round(clamp(d, 0, 1) * 16) / 16; const k = w + 'x' + h + c + d; if (ditherCache[k]) return ditherCache[k];
  const cv2 = document.createElement('canvas'); cv2.width = Math.max(1, w); cv2.height = Math.max(1, h); const x = cv2.getContext('2d'); x.fillStyle = c;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bay(i, j) < d) x.fillRect(i, j, 1, 1);
  return ditherCache[k] = cv2;
}
function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function dither(x, y, w, h, c, d) { g.fillStyle = c; x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bay(x + i, y + j) < d) g.fillRect(x + i, y + j, 1, 1); }

/* ---------- 3×5-Pixelschrift (wie Spiel 1) ---------- */
const FONT = {A:[2,5,7,5,5],B:[6,5,6,5,6],C:[3,4,4,4,3],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[3,4,5,5,3],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[6,5,5,5,5],O:[2,5,5,5,2],P:[6,5,6,4,4],Q:[2,5,5,6,3],R:[6,5,6,5,5],S:[3,4,2,1,6],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],
  '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[6,1,2,4,7],'3':[6,1,2,1,6],'4':[5,5,7,1,1],'5':[7,4,6,1,6],'6':[3,4,7,5,7],'7':[7,1,2,2,2],'8':[7,5,7,5,7],'9':[7,5,7,1,6],
  'Ä':[5,2,5,7,5],'Ö':[5,0,7,5,7],'Ü':[5,0,5,5,7],' ':[0,0,0,0,0],'.':[0,0,0,0,2],',':[0,0,0,2,4],':':[0,2,0,2,0],'-':[0,0,7,0,0],'+':[0,2,7,2,0],'%':[5,1,2,4,5],'/':[1,1,2,4,4],'!':[2,2,2,0,2],'?':[6,1,2,0,2],'(':[1,2,2,2,1],')':[4,2,2,2,4],'·':[0,0,2,0,0],'×':[0,5,2,5,0],'#':[5,7,5,7,5],"'":[2,2,0,0,0],'_':[0,0,0,0,7],'=':[0,7,0,7,0]};
function textBreite(s, sc = 1) { return Math.max(0, String(s).length * 4 * sc - sc); }
function T(s, x, y, c = P.kalk, sc = 1, align = 'l', schatten = null) {
  s = String(s).toUpperCase().replace(/ß/g, 'SS');
  const w = textBreite(s, sc);
  if (align === 'c') x -= w / 2; else if (align === 'r') x -= w;
  x = Math.round(x); y = Math.round(y);
  if (schatten) T(s, x + sc, y + sc, schatten, sc, 'l');
  g.fillStyle = c;
  for (let i = 0; i < s.length; i++) {
    const gl = FONT[s[i]] || FONT['?'];
    for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if (gl[r] & (4 >> b)) g.fillRect(x + i * 4 * sc + b * sc, y + r * sc, sc, sc);
  }
}
const zahl = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/* ---------- Inhalte: Ausbildung bei Schaefer Kalk ---------- */
const KARRIERE = 'https://www.schaeferkalk.de/de/karriere';
const BERUFE = [
  { id: 'anlagenfuehrer', titel: 'Maschinen- und Anlagenführer/-in', kurz: 'Du überwachst und steuerst die Anlagen, in denen aus Kalkstein fertige Produkte werden, und behebst Störungen im laufenden Betrieb.', dauer: '2 Jahre', url: KARRIERE + '/ausbildung/maschinen-und-anlagenfuehrer-mwd' },
  { id: 'industriemechanik', titel: 'Industriemechaniker/-in', kurz: 'Du hältst Maschinen und Anlagen in Schuss, setzt Teile instand und baust auch ganze Anlagen neu, von der Werkstatt über die Öfen bis in den Steinbruch.', dauer: '3,5 Jahre', url: KARRIERE + '/ausbildung/industriemechaniker-mwd' },
  { id: 'elektronik', titel: 'Elektroniker/-in für Betriebstechnik', kurz: 'Du montierst Anlagenteile, nimmst sie in Betrieb und programmierst die Steuerungen, die in der Produktion laufen.', dauer: '3,5 Jahre', url: KARRIERE + '/ausbildung/elektroniker-fuer-betriebstechnik-mwd' },
  { id: 'labor', titel: 'Chemielaborant/-in', kurz: 'Du prüfst und analysierst die Qualität der Produkte im Labor.', dauer: '3,5 Jahre', url: KARRIERE + '/ausbildung/chemielaborant-mwd' },
  { id: 'kaufmann', titel: 'Industriekaufmann/-frau', kurz: 'Du begleitest den kaufmännischen Weg vom Kalkstein bis zum beladenen Lkw, etwa in Vertrieb, Logistik oder Einkauf.', dauer: '3 Jahre', url: KARRIERE + '/ausbildung/industriekaufleute-mwd' }
];
const beruf = id => BERUFE.find(b => b.id === id) || BERUFE[0];
const NPC = {
  olaf:  { name: 'Olaf', kopf: 'Olaf · Meister im Leitstand', haut: '#e8b894', haar: '#9a9a9a', frisur: 'kurz', brille: true, shirt: '#0460ad' },
  anke:  { name: 'Anke', kopf: 'Anke · Sprengberechtigte', haut: '#f0c6a4', haar: '#c8792e', frisur: 'zopf', helm: '#ffffff', shirt: '#f59a1e' },
  bernd: { name: 'Bernd', kopf: 'Bernd · Abteilung Förderung', haut: '#d9a07a', haar: '#5a3a22', frisur: 'kurz', bart: 'voll', helm: '#ffd21f', shirt: '#f59a1e' },
  mia:   { name: 'Mia', kopf: 'Mia · Azubi Elektronikerin', haut: '#f3cfb0', haar: '#2b1d14', frisur: 'zopf', helm: '#1a78c4', shirt: '#0460ad' },
  dirk:  { name: 'Dirk', kopf: 'Dirk · Ausbilder Lehrwerkstatt', haut: '#e2ad88', haar: '#6b6b6b', frisur: 'kurz', bart: 'schnurr', brille: true, kappe: '#0460ad', shirt: '#34506b' },
  aylin: { name: 'Aylin', kopf: 'Aylin · Chemielaborantin', haut: '#c98e68', haar: '#1a1210', frisur: 'lang', brille: true, shirt: '#ffffff' },
  kemal: { name: 'Kemal', kopf: 'Kemal · Schichtführer Verladung', haut: '#c58a62', haar: '#1e1612', frisur: 'kurz', bart: 'voll', helm: '#ffffff', shirt: '#f59a1e' }
};
/* Jede Sohle (Level) ist eine Station aus der Schicht von Spiel 1 */
const SOHLEN = [
  { name: 'Steinbruch', titel: 'Sprengen im Steinbruch', npc: 'anke', beruf: 'industriemechanik',
    sagt: 'Willkommen im Laybruch! Hier wird gesprengt, und Du stapelst, was runterkommt. Volle Reihen? Die zerlegen wir zu Kalkstaub.',
    fakt: 'Zünden darf im Steinbruch nur, wer als Sprengberechtigte/r ausgebildet ist. Vorher wird der Sperrbereich geräumt und das Warnsignal gegeben.' },
  { name: 'Bagger', titel: 'Bagger und Laden', npc: 'bernd', beruf: 'anlagenfuehrer',
    sagt: 'Sauber gestapelt! Beim Laden ist das genauso: gleichmäßig verteilen, dann kippt nix.',
    fakt: 'Steine, die zu groß für den Brecher sind, heißen im Steinbruch Knäpper. Sie werden aussortiert, bevor sie den Brecher verstopfen.' },
  { name: 'SKW-Fahrt', titel: 'SKW-Fahrt', npc: 'bernd', beruf: 'anlagenfuehrer',
    sagt: 'Jetzt wird es schneller. Wie mit dem SKW auf der Rampe: früh bremsen, sauber einlenken.',
    fakt: 'Ein SKW wiegt leer rund 45 Tonnen. Voll beladen sind es rund 110 Tonnen, deshalb ist der Bremsweg so lang.' },
  { name: 'Brecher', titel: 'Brecher und Förderband', npc: 'mia', beruf: 'elektronik',
    sagt: 'Ich bin im zweiten Lehrjahr und programmier die Steuerung vom Band mit. Dein Staub läuft gerade über meine Anlage!',
    fakt: 'Wer an einer Anlage arbeitet, hängt sein eigenes Schloss an den Hauptschalter. Erst wenn alle Schlösser ab sind, kann sie wieder laufen.' },
  { name: 'Werkstatt', titel: 'Lehrwerkstatt', npc: 'dirk', beruf: 'industriemechanik',
    sagt: 'In der Lehrwerkstatt lernst Du Feilen, Drehen, Schweißen. Und dass jedes Teil passen muss, genau wie hier.',
    fakt: 'Der Lichtbogen beim Schweißen wird mehrere tausend Grad heiß und ist so hell, dass er ohne Schweißhelm die Augen verletzt.' },
  { name: 'Labor', titel: 'Labor: Kalkprobe', npc: 'aylin', beruf: 'labor',
    sagt: 'Ich hab eine Probe von Deinem Kalkstaub genommen: Qualität passt!',
    fakt: 'Im Ofen wird aus Kalkstein Branntkalk, dabei entweicht CO₂. Kommt Branntkalk an Wasser, wird er zu Löschkalk und dabei richtig heiß.' },
  { name: 'Kalkofen', titel: 'Leitstand: Ofen fahren', npc: 'olaf', beruf: 'anlagenfuehrer',
    sagt: 'Ab hier wird es heiß. Im Leitstand behalten wir den Ofen rund um die Uhr im Blick.',
    fakt: 'Kalkstein wird bei rund 900 bis 1.200 Grad gebrannt. Aus 100 kg Kalkstein werden dabei nur rund 56 kg Branntkalk, der Rest geht als CO₂ weg.' },
  { name: 'Verladung', titel: 'Verladung: PCC', npc: 'kemal', beruf: 'kaufmann',
    sagt: 'Dein Staub ist jetzt PCC und fährt im Silo-Lkw zum Kunden. Von der Bestellung bis zur Rechnung kümmern sich unsere Kaufleute.',
    fakt: 'PCC heißt gefälltes Calciumcarbonat. Es steckt zum Beispiel in Papier, Farben, Kunststoffen und Lebensmitteln.' }
];
const sohleInfo = n => SOHLEN[(n - 1) % SOHLEN.length];

/* ---------- NPC-Porträts (wie Spiel 1) ---------- */
const portraitCache = {};
function portrait(id) {
  if (portraitCache[id]) return portraitCache[id];
  const n = NPC[id], c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const r = (a, b, cc, d, f) => { x.fillStyle = f; x.fillRect(a, b, cc - a + 1, d - b + 1); };
  r(0, 0, 31, 31, '#9fd3ea'); r(0, 22, 31, 31, '#8cc2dc');
  r(4, 26, 27, 31, n.shirt); r(6, 25, 25, 25, n.shirt);
  if (n.shirt === '#f59a1e') { r(4, 28, 27, 28, '#e6e6e6'); r(4, 29, 27, 29, '#bdbdbd'); }
  if (n.shirt === '#ffffff') { r(14, 25, 17, 31, '#d8dde2'); }
  const sk = n.haut, skD = hell(sk, .86);
  r(13, 21, 18, 25, skD);
  for (let y = 6; y <= 22; y++) { const t = (y - 14) / 8.5, w = Math.round(7 * Math.sqrt(Math.max(0, 1 - t * t))); if (w > 0) r(16 - w, y, 15 + w, y, sk); }
  r(8, 12, 8, 16, skD); r(23, 12, 23, 16, skD);
  const hr = n.haar;
  if (n.frisur !== 'glatze') { for (let xx = 8; xx <= 23; xx++) r(xx, 5 + ((xx >> 1) & 1), xx, 8 + ((xx >> 1) & 1), hr); r(8, 8, 9, 13, hr); r(22, 8, 23, 13, hr); }
  if (n.frisur === 'lang') { r(6, 9, 8, 24, hr); r(23, 9, 25, 24, hr); }
  if (n.frisur === 'zopf') { r(23, 11, 25, 15, hr); r(24, 16, 26, 22, hell(hr, .85)); }
  r(12, 13, 13, 14, '#1d1d1b'); r(18, 13, 19, 14, '#1d1d1b');
  r(11, 11, 13, 11, hell(hr, .8)); r(18, 11, 20, 11, hell(hr, .8));
  if (n.brille) { const b = '#2c3140'; r(10, 12, 14, 12, b); r(10, 15, 14, 15, b); r(10, 12, 10, 15, b); r(14, 12, 14, 15, b); r(17, 12, 21, 12, b); r(17, 15, 21, 15, b); r(17, 12, 17, 15, b); r(21, 12, 21, 15, b); r(15, 13, 16, 13, b); }
  r(15, 15, 16, 17, skD);
  if (n.bart === 'voll') { for (let y = 17; y <= 22; y++) for (let xx = 9; xx <= 22; xx++) if ((xx + y) % 2 === 0 && Math.abs(xx - 15.5) < 7 - (y - 17) * .5) r(xx, y, xx, y, hell(hr, .9)); }
  if (n.bart === 'schnurr') r(12, 18, 19, 18, hell(hr, .9));
  r(14, 19, 17, 19, '#8a3b2e'); r(13, 18, 13, 18, '#8a3b2e'); r(18, 18, 18, 18, '#8a3b2e');
  if (n.helm) { r(8, 3, 23, 8, n.helm); r(10, 1, 21, 2, n.helm); r(6, 8, 25, 9, hell(n.helm, .8)); r(14, 1, 17, 8, hell(n.helm, 1.08)); }
  if (n.kappe) { r(9, 3, 22, 8, n.kappe); r(8, 8, 26, 9, hell(n.kappe, .75)); }
  return portraitCache[id] = c;
}

/* =========================================================================
   Steine
   ========================================================================= */
const COLS = 10, ROWS = 22, VERSTECKT = 2, CS = 10;
const BX = 70, BY = 58, BW = COLS * CS, BH = (ROWS - VERSTECKT) * CS, BBOT = BY + BH;
const STEIN = {
  I: { c: '#ebe6d8', name: 'Kalkweiß' },
  O: { c: '#e0bd6c', name: 'Ocker' },
  T: { c: '#a3b6c6', name: 'Dolomit' },
  S: { c: '#b4c486', name: 'Mergel' },
  Z: { c: '#d38e68', name: 'Eisenkalk' },
  J: { c: '#7d95ab', name: 'Blaukalk' },
  L: { c: '#d8c4a0', name: 'Muschelkalk' },
  X: { c: '#767b80', name: 'Abraum' }
};
const ROH = {
  I: { n: 4, z: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  J: { n: 3, z: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  L: { n: 3, z: [[2, 0], [0, 1], [1, 1], [2, 1]] },
  O: { n: 2, z: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  S: { n: 3, z: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  T: { n: 3, z: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  Z: { n: 3, z: [[0, 0], [1, 0], [1, 1], [2, 1]] }
};
const FORM = {};
for (const t in ROH) { const { n, z } = ROH[t]; FORM[t] = [z]; for (let r = 1; r < 4; r++) FORM[t].push(FORM[t][r - 1].map(([x, y]) => [n - 1 - y, x])); }
/* SRS-Wandsprünge, y nach oben positiv wie in der Tabelle, wird unten gedreht */
const KICK = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]
};
const KICK_I = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]
};

/* Steintextur: Kalkstein mit Poren, Schichtfugen, Rissen und ab und zu einem Ammoniten */
const AMMONIT = ['.###.', '#...#', '#.#.#', '#..##', '.##..'];
const texCache = {};
function tex(t, s, stil = 0) {
  const key = t + s + '_' + stil;
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = c.height = CS; const x = c.getContext('2d');
  let base = STEIN[t].c;
  if (stil === 1) base = misch(base, '#ffffff', .55);
  const hi = hell(base, 1.13), lo = hell(base, .84), lo2 = hell(base, .66), dunkel = hell(base, .5);
  const px = (i, j, f) => { x.fillStyle = f; x.fillRect(i, j, 1, 1); };
  const off = s * 7.3;
  for (let j = 0; j < CS; j++) for (let i = 0; i < CS; i++) {
    const wolke = Math.sin((i + off) * .9) * Math.cos((j * 1.1 + off * .7)) + Math.sin((i + j + off) * .45);
    const h = hash(i + s * 31, j, t.charCodeAt(0));
    let f = wolke > .9 ? hell(base, 1.05) : wolke < -.9 ? hell(base, .93) : base;
    if (h < .07) f = lo; else if (h > .95) f = hi;
    px(i, j, f);
  }
  if (s % 3 === 0) { const y = 3 + (s % 4); for (let i = 1; i < CS - 1; i++) if (hash(i, s) > .2) px(i, y, hell(base, .9)); }
  if (s % 5 === 1) { let y = 2 + (s % 3), xx = 2 + (s % 4); for (let k = 0; k < 5; k++) { px(xx, y, lo2); xx += hash(k, s) > .4 ? 1 : 0; y += 1; if (xx > 8 || y > 8) break; } }
  if (s === 7) { const ox = 3, oy = 3; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (AMMONIT[j][i] === '#') px(ox + i - 1, oy + j - 1, lo2); }
  // Kanten: oben-links hell, unten-rechts dunkel, wie gebrochene Quader
  for (let i = 0; i < CS; i++) { px(i, 0, hi); px(0, i, hi); px(i, CS - 1, lo2); px(CS - 1, i, lo2); }
  px(0, 0, hell(base, 1.2)); px(CS - 1, CS - 1, dunkel); px(CS - 1, 0, base); px(0, CS - 1, base);
  const d = x.getImageData(0, 0, CS, CS).data; c.farben = [];
  for (let i = 0; i < CS * CS; i++) c.farben.push('#' + ((1 << 24) | (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]).toString(16).slice(1));
  return texCache[key] = c;
}

/* =========================================================================
   Ton
   ========================================================================= */
const Snd = {
  ctx: null, an: true, musik: true, haupt: null, mbus: null, naechster: 0, schritt: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.haupt = this.ctx.createGain(); this.haupt.gain.value = this.an ? .7 : 0; this.haupt.connect(this.ctx.destination);
      this.mbus = this.ctx.createGain(); this.mbus.gain.value = this.musik ? .32 : 0; this.mbus.connect(this.haupt);
      const len = this.ctx.sampleRate; this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  },
  setze() { if (!this.ctx) return; this.haupt.gain.value = this.an ? .7 : 0; this.mbus.gain.value = this.musik ? .32 : 0; },
  ton(f, d, typ = 'square', v = .12, f2 = null, start = 0, ziel = null) {
    if (!this.ctx || !this.an) return; const t = this.ctx.currentTime + start;
    const o = this.ctx.createOscillator(), a = this.ctx.createGain(); o.type = typ; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .005); a.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(a); a.connect(ziel || this.haupt); o.start(t); o.stop(t + d + .02);
  },
  rausch(d, v = .2, fc = 1500, fc2 = 300, start = 0, q = .8) {
    if (!this.ctx || !this.an) return; const t = this.ctx.currentTime + start;
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = q; fl.frequency.setValueAtTime(fc, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, fc2), t + d);
    const a = this.ctx.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .008); a.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(fl); fl.connect(a); a.connect(this.haupt); s.start(t, Math.random()); s.stop(t + d + .05);
  },
  bewegen() { this.ton(260, .035, 'square', .04); },
  drehen() { this.ton(420, .05, 'square', .05, 640); },
  halten() { this.ton(330, .08, 'triangle', .12, 660); },
  aufsetzen() { this.ton(110, .08, 'triangle', .22, 70); this.rausch(.06, .08, 900, 200); },
  hart() { this.ton(95, .16, 'triangle', .32, 45); this.rausch(.18, .22, 1200, 120); },
  riss() { this.rausch(.07, .16, 5000, 2500, 0, 4); this.ton(1800, .04, 'square', .03, 900); },
  broeseln(n) {
    this.rausch(.45 + n * .12, .22 + n * .04, 3200, 260, .02);
    for (let i = 0; i < 6 + n * 3; i++) this.ton(rnd(900, 2400), .03, 'square', .025, null, .03 + i * .045);
    this.ton(80, .3, 'sine', .35, 38, .02);
  },
  warnsignal() { for (let i = 0; i < 3; i++) this.ton(470, .07, 'sawtooth', .07, null, i * .09); },
  sprengung() { this.rausch(1.4, .6, 2200, 60, 0, .5); this.ton(60, .9, 'sine', .6, 26); this.ton(120, .3, 'square', .15, 40); this.rausch(.25, .35, 7000, 1500, 0, .4); },
  landen() { this.ton(70, .12, 'sine', .25, 45); this.rausch(.1, .08, 700, 150); },
  sohle() { [523, 659, 784, 1046].forEach((f, i) => this.ton(f, .14, 'square', .07, null, i * .09)); },
  schneller() { [392, 523, 659, 784, 1046].forEach((f, i) => this.ton(f, .1, 'sawtooth', .06, null, i * .05)); this.rausch(.4, .12, 6000, 800); },
  fieber(m) { [0, 1, 2].forEach(i => this.ton(330 * Math.pow(1.26, m + i), .08, 'square', .07, null, i * .05)); },
  auftrag() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.ton(f, .12, 'square', .08, null, i * .08)); this.ton(130, .5, 'triangle', .2, null, 0); },
  rumpeln() { this.rausch(.7, .4, 500, 50, 0, 1.2); this.ton(48, .6, 'sine', .45, 30); },
  lkw() { this.ton(330, .25, 'square', .06); this.ton(262, .35, 'square', .06, null, .28); },
  ende() { [392, 330, 262, 196].forEach((f, i) => this.ton(f, .25, 'triangle', .14, null, i * .2)); this.rausch(1.2, .3, 1600, 80, .2); },
  /* eigene kleine Werkshymne, 8 Takte a-Moll */
  MEL: 'A4 - C5 E5 D5 C5 B4 - A4 - E4 - A4 B4 C5 - D5 - F5 - E5 D5 C5 - B4 - G4 - B4 C5 D5 - E5 - C5 - A4 - E5 - D5 C5 B4 - G4 - B4 - C5 - A4 - E4 - A4 B4 A4 - - - E4 - - -'.split(' '),
  BASS: ['A2', 'A2', 'D3', 'G2', 'A2', 'G2', 'F2', 'E2'],
  freq(n) { const i = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[n[0]]; return 440 * Math.pow(2, (i + (+n[1] - 4) * 12) / 12); },
  musikTick(tempo) {
    if (!this.ctx || !this.musik || !this.an) return;
    const now = this.ctx.currentTime, schritt = 60 / tempo / 2;
    if (this.naechster < now) this.naechster = now + .05;
    while (this.naechster < now + .25) {
      const i = this.schritt % this.MEL.length, n = this.MEL[i], start = this.naechster - now;
      if (n !== '-') this.ton(this.freq(n), schritt * 1.6, 'square', .1, null, start, this.mbus);
      const b = this.BASS[Math.floor(i / 8) % 8];
      this.ton(this.freq(b) * (i % 2 ? 2 : 1), schritt * .8, 'triangle', .22, null, start, this.mbus);
      if (i % 4 === 0) this.ton(140, .06, 'sine', .25, 50, start, this.mbus);
      if (i % 4 === 2 && this.noise) { /* Hi-Hat */ const t = this.naechster; const s = this.ctx.createBufferSource(); s.buffer = this.noise; const fl = this.ctx.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = 7000; const a = this.ctx.createGain(); a.gain.setValueAtTime(.08, t); a.gain.exponentialRampToValueAtTime(.001, t + .04); s.connect(fl); fl.connect(a); a.connect(this.mbus); s.start(t, Math.random()); s.stop(t + .05); }
      this.naechster += schritt; this.schritt++;
    }
  }
};

/* =========================================================================
   Teilchen: Splitter, Staubwolken, Band-Staub, Trichterhaufen
   ========================================================================= */
const MAXS = 4000;
const Sp = { n: 0, x: new Float32Array(MAXS), y: new Float32Array(MAXS), vx: new Float32Array(MAXS), vy: new Float32Array(MAXS), l: new Float32Array(MAXS), l0: new Float32Array(MAXS), c: new Array(MAXS), gr: new Uint8Array(MAXS) };
function splitter(x, y, vx, vy, c, life = rnd(.6, 1.5), gr = 1) {
  if (Sp.n >= MAXS) return; const i = Sp.n++;
  Sp.x[i] = x; Sp.y[i] = y; Sp.vx[i] = vx; Sp.vy[i] = vy; Sp.l[i] = Sp.l0[i] = life; Sp.c[i] = c; Sp.gr[i] = gr;
}
const wolken = [];
function wolke(x, y, r, life = rnd(.8, 1.6), vx = rnd(-8, 8), vy = rnd(-14, -4), dichte = .7) {
  if (wolken.length > 140) wolken.shift();
  wolken.push({ x, y, r, r0: r, vx, vy, l: life, l0: life, d: dichte });
}
/* vorgerenderte Bayer-Staubbälle */
const wolkenCache = {};
function wolkenBild(r, stufe) {
  const k = r + '_' + stufe; if (wolkenCache[k]) return wolkenCache[k];
  const c = document.createElement('canvas'), s = r * 2 + 1; c.width = c.height = s; const x = c.getContext('2d');
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const d = Math.hypot(i - r, j - r) / r; if (d > 1) continue;
    const dichte = (stufe / 8) * (1 - d * d * .85);
    if (bay(i, j) < dichte) { x.fillStyle = d < .5 && bay(i + 1, j + 2) < dichte * .5 ? '#ffffff' : (d > .8 ? '#d9d4c4' : P.kalk); x.fillRect(i, j, 1, 1); }
  }
  return wolkenCache[k] = c;
}
/* Trichter unter dem Brecher, Staub sammelt sich als Haufen */
const HX0 = 66, HX1 = 174, HY = 296;
const haufen = new Float32Array(GW);
function staubLanden(x, menge) {
  const xi = Math.round(x);
  if (xi < HX0 + 2 || xi > HX1 - 2) return false;
  haufen[xi] = Math.min(30, haufen[xi] + menge); return true;
}

/* =========================================================================
   Spielstand
   ========================================================================= */
const S = {
  modus: 'titel', grid: null, teil: null, halten: null, haltenGesperrt: false, beutel: [], naechste: [],
  punkte: 0, reihen: 0, sohle: 1, startSohle: 1, combo: -1, b2b: false, fallT: 0, lockT: 0, lockZuege: 0, tiefste: 0,
  clear: null, fall: null, kollaps: null, are: 0, shake: 0, blitz: 0, texte: [], zeit: 0, spielzeit: 0,
  sprengungen: 0, maxCombo: 0, tonnen: 0, tonnenAnz: 0, lkwVoll: 0, lkw: { x: 213, phase: 'steht', t: 0, fuell: 0 },
  weich: false, demo: false, bot: false, botT: 0, botZiel: null, haltZaehl: 0, loecherSumme: 0, teile: 0, drehZaehl: 0
};
const leer = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));
function beutelZiehen() {
  if (!S.beutel.length) { S.beutel = ['I', 'J', 'L', 'O', 'S', 'T', 'Z']; for (let i = 6; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [S.beutel[i], S.beutel[j]] = [S.beutel[j], S.beutel[i]]; } }
  return S.beutel.pop();
}
const neueSeeds = () => [0, 1, 2, 3].map(() => ri(0, 12));
function teilNeu(t, seeds) { return { t, rot: 0, x: t === 'O' ? 4 : 3, y: t === 'I' ? 0 : 1, seeds: seeds || neueSeeds() }; }
function kollidiert(t, rot, x, y) {
  for (const [cx, cy] of FORM[t][rot]) { const gx = x + cx, gy = y + cy; if (gx < 0 || gx >= COLS || gy >= ROWS) return true; if (gy >= 0 && S.grid[gy][gx]) return true; }
  return false;
}
/* 25 % schneller als die klassische Fallkurve */
const TEMPO_FAKTOR = 1.25;
const fallZeit = () => { const l = Math.min(S.sohle, 20); return Math.max(.014, Math.pow(.8 - (l - 1) * .007, l - 1) / (TEMPO_FAKTOR * zeitTempo())); };

function neuesSpiel(sohle = 1) {
  S.grid = leer(); S.beutel = []; S.naechste = []; for (let i = 0; i < 5; i++) S.naechste.push(beutelZiehen());
  S.halten = null; S.haltenGesperrt = false; S.punkte = 0; S.reihen = 0; S.sohle = sohle; S.startSohle = sohle;
  S.combo = -1; S.b2b = false; S.clear = null; S.fall = null; S.kollaps = null; S.texte = []; S.spielzeit = 0;
  S.sprengungen = 0; S.maxCombo = 0; S.tonnen = 0; S.tonnenAnz = 0; S.lkwVoll = 0; S.haltZaehl = 0; S.loecherSumme = 0; S.teile = 0; S.drehZaehl = 0;
  Sp.n = 0; wolken.length = 0; anlageReset();
  S.lkw = { x: LKW_X, phase: 'steht', t: 0, fuell: 0 };
  S.abraumT = Infinity; S.abraumLoch = null; S.tempoStufe = 0; S.multi = 1; S.fieber = 0; S.maxMulti = 1; S.auftrag = null; S.auftraegeErledigt = 0; S.rekordGeknackt = false; glut.length = 0; flieger.length = 0;
  { const eig = alleEintraege().filter(e => S.name && e.name.toLowerCase() === String(S.name).toLowerCase()); S.eigenRekord = eig.length ? eig[0].punkte : 0; } S.heben = 0; S.herzT = 0; S.nebel = 0; S.banner = null; S.punkteAnz = 0; S.vis = null; S.nVers = 0; S.zl = 0; S.zlF = 1; S.drehBlitz = 0;
  brocken.length = 0; funken.length = 0; ringe.length = 0; spuren.length = 0;
  naechstesTeil();
}
function naechstesTeil() {
  const t = S.naechste.shift(); S.naechste.push(beutelZiehen()); S.nVers = 26;
  setzeTeil(teilNeu(t));
}
function setzeTeil(teil) {
  S.teil = teil; S.fallT = 0; S.lockT = 0; S.lockZuege = 0; S.tiefste = teil.y; S.haltenGesperrt = S.haltenGesperrt && true;
  if (kollidiert(teil.t, teil.rot, teil.x, teil.y)) { spielEnde(); return; }
  // wie im Original: sofort eine Reihe tiefer, wenn frei
  if (!kollidiert(teil.t, teil.rot, teil.x, teil.y + 1)) teil.y++;
  S.tiefste = teil.y;
}
function amBoden() { const p = S.teil; return kollidiert(p.t, p.rot, p.x, p.y + 1); }
function bewegt() {
  if (amBoden() && S.lockZuege < 15) { S.lockT = 0; S.lockZuege++; }
}
function schiebe(dx) {
  const p = S.teil; if (!p || S.clear || S.fall) return false;
  if (kollidiert(p.t, p.rot, p.x + dx, p.y)) return false;
  p.x += dx; Snd.bewegen(); bewegt(); return true;
}
function drehe(dir) {
  const p = S.teil; if (!p || S.clear || S.fall || p.t === 'O') { if (p && p.t === 'O') Snd.drehen(); return false; }
  const nr = (p.rot + dir + 4) % 4, tab = (p.t === 'I' ? KICK_I : KICK)[p.rot + '>' + nr];
  for (const [kx, ky] of tab) if (!kollidiert(p.t, nr, p.x + kx, p.y - ky)) {
    p.x += kx; p.y -= ky; p.rot = nr; Snd.drehen(); S.drehBlitz = .08; S.drehZaehl++; bewegt();
    if (p.y > S.tiefste) { S.tiefste = p.y; S.lockZuege = 0; }
    return true;
  }
  return false;
}
function fallen() {
  const p = S.teil;
  if (!kollidiert(p.t, p.rot, p.x, p.y + 1)) { p.y++; if (p.y > S.tiefste) { S.tiefste = p.y; S.lockZuege = 0; } return true; }
  return false;
}
function hartFallen() {
  const p = S.teil; if (!p || S.clear || S.fall) return;
  const y0 = p.y; while (fallen()) S.punkte += 2;
  for (const [cx, cy] of FORM[p.t][p.rot]) { const a = BY + (Math.max(VERSTECKT, y0 + cy) - VERSTECKT) * CS, b = BY + (p.y + cy - VERSTECKT) * CS; if (b > a) spuren.push({ x: BX + (p.x + cx) * CS, y0: a, y1: b, c: STEIN[p.t].c, t: 0 }); }
  { let ux = 0, uy = 0; for (const [cx, cy] of FORM[p.t][p.rot]) { ux += cx; uy = Math.max(uy, cy); } if (p.y > y0) ring(BX + (p.x + ux / 4 + .5) * CS, BY + (p.y + uy + 1 - VERSTECKT) * CS, 70, .3, 1); }
  // Fallspur
  for (const [cx, cy] of FORM[p.t][p.rot]) {
    const x = BX + (p.x + cx) * CS;
    for (let yy = y0 + cy; yy < p.y + cy; yy++) if (yy >= VERSTECKT && Math.random() < .7) for (let k = 0; k < 2; k++) splitter(x + rnd(1, 9), BY + (yy - VERSTECKT) * CS + rnd(10), 0, rnd(-10, 5), misch(STEIN[p.t].c, '#ffffff', .5), rnd(.15, .35), 0);
  }
  S.shake = Math.max(S.shake, 2.2); Snd.hart(); festsetzen(true);
}
function halten() {
  if (!S.teil || S.haltenGesperrt || S.clear || S.fall) return;
  const alt = S.halten; S.halten = { t: S.teil.t, seeds: S.teil.seeds }; S.haltenGesperrt = true; S.haltZaehl++;
  Snd.halten();
  if (alt) setzeTeil(teilNeu(alt.t, alt.seeds)); else naechstesTeil();
}
function festsetzen(hart = false) {
  const p = S.teil; let allesVersteckt = true;
  FORM[p.t][p.rot].forEach(([cx, cy], i) => {
    const gx = p.x + cx, gy = p.y + cy;
    if (gy >= 0) S.grid[gy][gx] = { t: p.t, s: p.seeds[i], blitz: .18 };
    if (gy >= VERSTECKT) allesVersteckt = false;
  });
  // Aufsetzstaub unter den Steinen
  for (const [cx, cy] of FORM[p.t][p.rot]) {
    const gx = p.x + cx, gy = p.y + cy;
    if (gy + 1 >= ROWS || S.grid[gy + 1][gx]) {
      const x = BX + gx * CS + 5, y = BY + (gy - VERSTECKT + 1) * CS;
      if (y > BY) { for (let k = 0; k < (hart ? 6 : 3); k++) splitter(x + rnd(-5, 5), y - 1, rnd(-30, 30), rnd(-40, -10), P.kalkM, rnd(.2, .5), 1); if (hart) wolke(x, y - 2, ri(2, 4), rnd(.4, .8), rnd(-12, 12), rnd(-10, -3), .5); }
    }
  }
  if (!hart) Snd.aufsetzen();
  S.teil = null; S.haltenGesperrt = false; S.teile++;
  if (allesVersteckt) { spielEnde(); return; }
  const volle = []; for (let r = 0; r < ROWS; r++) if (S.grid[r].every(Boolean)) volle.push(r);
  if (volle.length) reihenAuswerten(volle);
  else { S.combo = -1; S.loecherSumme += loecher(S.grid); S.are = .02; }
}
function loecher(gr) { let n = 0; for (let c = 0; c < COLS; c++) { let dach = false; for (let r = 0; r < ROWS; r++) { if (gr[r][c]) dach = true; else if (dach) n++; } } return n; }

/* ---------- Reihen zu Kalkstaub ---------- */
const NAMEN = ['', 'KALKSTAUB!', 'DOPPELT!', 'DREIFACH!', 'SPRENGUNG!'];
function reihenAuswerten(rows) {
  const n = rows.length;
  S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
  let pkt = [0, 100, 300, 500, 800][n] * S.sohle;
  const b2b = n === 4 && S.b2b; if (b2b) pkt = Math.round(pkt * 1.5);
  S.b2b = n === 4; if (n === 4) S.sprengungen++;
  if (S.combo > 0) pkt += 50 * S.combo * S.sohle;
  fieberNachReihen(n);
  pkt *= S.multi;
  S.punkte += pkt;
  punkteFlug(pkt, BX + BW / 2, BY + ((rows[0] + rows[rows.length - 1]) / 2 - VERSTECKT) * CS);
  auftragMelden('reihen', n); if (n >= 2) auftragMelden('doppel', 1); if (n === 4) auftragMelden('spreng', 1); auftragMelden('kette', S.combo + 1, true);
  const spreng = n === 4;
  const risse = rows.map(() => { const pfad = []; let y = rnd(3, 7); for (let x = 0; x <= BW; x += 2) { y = clamp(y + rnd(-1.6, 1.6), 1, 8); pfad.push(y); } return pfad; });
  const zuendT = spreng ? .34 : 0;
  S.clear = { rows, t: 0, n, spreng, risse, zuend: zuendT, rissEnde: zuendT + (spreng ? .12 : .12), aufl: spreng ? .3 : .3, done: false, pkt, b2b, prev: 0 };
  if (spreng) Snd.warnsignal(); else Snd.riss();
}
function clearUpdate(dt) {
  const c = S.clear; const t0 = c.t; c.t += dt;
  if (t0 < c.zuend && c.t >= c.zuend) Snd.riss();
  if (t0 < c.rissEnde && c.t >= c.rissEnde) {
    // Zerbröseln beginnt
    if (c.spreng) { Snd.sprengung(); S.shake = 7; S.blitz = 1; } else { Snd.broeseln(c.n); S.shake = Math.max(S.shake, 1.5 + c.n); }
    const yMitte = BY + ((c.rows[0] + c.rows[c.rows.length - 1]) / 2 - VERSTECKT + .5) * CS;
    text(NAMEN[c.n], BX + BW / 2, yMitte - 6, c.spreng ? 3 : 2, c.spreng ? P.gelb : P.kalk, c.spreng ? 1.6 : 1.1);
    if (S.multi > 1) text('FIEBER ×' + S.multi, BX + BW / 2, yMitte + (c.spreng ? 14 : 8), 1, FIEBER_FARBE[S.multi], 1.1);
    if (c.b2b) text('NOCHMAL!  ×1,5', BX + BW / 2, yMitte - 22, 1, P.orange, 1.3);
    if (S.combo > 0) text('KETTE ×' + (S.combo + 1), BX + BW / 2, yMitte + 22, 1, P.gruenH, 1.2);
    S.welle = { rows: c.rows.slice(), t: 0, stark: c.spreng };
    S.nebel = Math.min(1.2, S.nebel + .22 * c.n + (c.spreng ? .5 : 0));
    if (c.spreng) { S.zl = .5; S.zlF = .28; } else { S.zl = .07 + c.n * .02; S.zlF = .08; }
    for (const r of c.rows) ring(BX + BW / 2, BY + (r - VERSTECKT + .5) * CS, c.spreng ? 260 : 150, c.spreng ? .7 : .45, c.spreng ? 2 : 1);
    if (c.spreng) { ring(BX + BW / 2, yMitte, 380, .9, 3, P.gelb); for (let k = 0; k < 120; k++) { const a = rnd(Math.PI * 2), v = rnd(80, 320); funke(BX + rnd(BW), yMitte + rnd(-15, 15), Math.cos(a) * v, Math.sin(a) * v - 60); } }
    // große Staubwolken
    for (const r of c.rows) for (let k = 0; k < (c.spreng ? 7 : 4); k++) wolke(BX + rnd(BW), BY + (r - VERSTECKT + .5) * CS, ri(5, c.spreng ? 13 : 9), rnd(.7, 1.6), rnd(-25, 25), rnd(-18, -4), c.spreng ? .85 : .7);
  }
  if (c.t >= c.rissEnde) {
    const p = (c.t - c.rissEnde) / c.aufl, p0 = c.prev; c.prev = p;
    // Splitter für alle 2×2-Blöcke, die gerade verschwinden
    for (const r of c.rows) {
      const yy = BY + (r - VERSTECKT) * CS;
      for (let bx = 0; bx < BW; bx += 2) for (let by = 0; by < CS; by += 2) {
        const th = schwelle(bx, by, r);
        if (th >= p0 && th < p) {
          const zelle = S.grid[r][(bx / CS) | 0]; if (!zelle) continue;
          if (Math.random() < (c.spreng ? .55 : .42)) {
            const farbe = texFarbe(zelle, bx % CS, by % CS), x = BX + bx, y = yy + by;
            const rich = (x - (BX + BW / 2)) / (BW / 2), kraft = c.spreng ? 2.4 : 1;
            splitter(x + 1, y + 1, (rich * rnd(30, 90) + rnd(-25, 25)) * kraft, (rnd(-110, -20) - (c.spreng ? 60 : 0)) * (c.spreng ? 1.3 : 1), farbe, rnd(.9, 2.2), 1);
          }
          if (Math.random() < .03) wolke(BX + bx, yy + by, ri(2, 5), rnd(.5, 1.1), rnd(-15, 15), rnd(-20, -6), .6);
          if (by === 4 && bx % 4 === 0 && Math.random() < (c.spreng ? .5 : .28)) { const x = BX + bx, rich = (x - (BX + BW / 2)) / (BW / 2), kraft = c.spreng ? 2 : 1; brockenNeu(x, yy + by, (rich * rnd(40, 110) + rnd(-30, 30)) * kraft, (rnd(-150, -50) - (c.spreng ? 80 : 0)), texFarbe(zelle, bx % CS, by % CS)); }
        }
      }
    }
    if (p >= 1.02 && !c.done) { c.done = true; reihenEntfernen(); }
  }
}
function schwelle(bx, by, r) { return .72 * Math.abs(bx + 1 - BW / 2) / (BW / 2) + .26 * hash(bx, by, r); }
function texFarbe(z, i, j) { return tex(z.t, z.s).farben[j * CS + i]; }
function reihenEntfernen() {
  const c = S.clear, rows = c.rows, n = rows.length;
  const alt = S.grid, neu = [], quelle = [];
  for (let r = 0; r < ROWS; r++) if (!rows.includes(r)) { neu.push(alt[r]); quelle.push(r); }
  while (neu.length < ROWS) { neu.unshift(Array(COLS).fill(null)); quelle.unshift(-1); }
  const off = new Float32Array(ROWS), v = new Float32Array(ROWS);
  let bewegt = false;
  for (let r = 0; r < ROWS; r++) if (quelle[r] >= 0 && neu[r].some(Boolean)) { off[r] = (r - quelle[r]) * CS; if (off[r] > 0) bewegt = true; }
  S.grid = neu; S.clear = null;
  const altSohle = S.sohle; S.reihen += n; S.tonnen += n * 1.2;
  S.sohle = Math.max(S.startSohle, Math.floor(S.reihen / 10) + 1);
  if (S.grid.every(row => row.every(z => !z))) { const b = 2000 * S.sohle; S.punkte += b; text('BRUCH LEER!', BX + BW / 2, BY + 80, 2, P.gruenH, 1.8); text('+' + zahl(b), BX + BW / 2, BY + 96, 1, P.cyanH, 1.8); }
  S.fall = bewegt ? { off, v, gelandet: false } : null;
  S.sohleNeu = S.sohle > altSohle;
  if (!S.fall) nachDemFallen();
}
function fallUpdate(dt) {
  const f = S.fall; let fertig = true;
  for (let r = 0; r < ROWS; r++) if (f.off[r] > 0) {
    f.v[r] += 2200 * dt; f.off[r] -= f.v[r] * dt;
    if (f.off[r] <= 0) { f.off[r] = 0; for (let c = 0; c < COLS; c++) if (S.grid[r][c] && (r + 1 >= ROWS || (S.grid[r + 1][c] && f.off[r + 1] <= 0))) if (Math.random() < .5) splitter(BX + c * CS + rnd(10), BY + (r - VERSTECKT + 1) * CS - 1, rnd(-25, 25), rnd(-35, -8), P.kalkM, rnd(.2, .45)); }
    else fertig = false;
  }
  if (fertig) { S.fall = null; S.shake = Math.max(S.shake, 1.6); Snd.landen(); nachDemFallen(); }
}
function nachDemFallen() {
  if (S.sohleNeu) { S.sohleNeu = false; Snd.sohle(); text('SOHLE ' + S.sohle, BX + BW / 2, BY + 60, 2, P.cyan, 1.6); if (!S.demo && !S.bot) { karteSohle(); return; } S.banner = { s: 'SOHLE ' + S.sohle, sub: sohleInfo(S.sohle).name.toUpperCase(), t: 0 }; }
  S.are = .05;
}

/* ---------- Spielende: der Stapel zerfällt ---------- */
function spielEnde() {
  if (S.modus !== 'spiel') { if (S.demo) { S.teil = null; S.kollaps = { t: 0, reihe: 0 }; } return; }
  S.teil = null; S.modus = 'kollaps'; S.kollaps = { t: 0, reihe: 0 }; Snd.ende();
}
function kollapsUpdate(dt) {
  const k = S.kollaps; k.t += dt;
  while (k.t > .055 && k.reihe < ROWS) {
    k.t -= .055; const r = k.reihe++;
    if (!S.grid[r].some(Boolean)) continue;
    for (let c = 0; c < COLS; c++) { const z = S.grid[r][c]; if (!z) continue;
      for (let i = 0; i < 18; i++) { const a = ri(0, 9), b = ri(0, 9); splitter(BX + c * CS + a, BY + (r - VERSTECKT) * CS + b, rnd(-50, 50), rnd(-70, 0), texFarbe(z, a, b), rnd(.8, 1.8)); }
      if (Math.random() < .35) wolke(BX + c * CS + 5, BY + (r - VERSTECKT) * CS + 5, ri(4, 8), rnd(.6, 1.4));
      for (let k = 0; k < 2; k++) brockenNeu(BX + c * CS + rnd(8), BY + (r - VERSTECKT) * CS + rnd(8), rnd(-70, 70), rnd(-120, -20), hell(STEIN[z.t].c, rnd(.8, 1)));
      S.grid[r][c] = null; }
    S.shake = Math.max(S.shake, 1.5); Snd.rausch(.2, .12, 2000, 300);
  }
  if (k.reihe >= ROWS && k.t > .9) {
    S.kollaps = null;
    if (S.demo) { neuesSpiel(1); return; }
    S.modus = 'ende'; karteEnde();
  }
}

/* ---------- Text-Pops ---------- */
function text(s, x, y, sc, farbe, dauer) { S.texte.push({ s, x, y, sc, farbe, t: 0, dauer }); }

/* ---------- Silo, Band, Lkw ---------- */
/* ---------- Förderanlage: Abzug → Gurtband → Becherwerk → Silo ---------- */
const BAND0 = 54, BAND1 = 178, BANDY = 307, BAND_V = 24;
const bandLast = new Float32Array(BAND1 - BAND0 + 1);
const AUSLASS = [94, 120, 146], auslassFluss = [0, 0, 0];
const BWX = 182, BW_OBEN = 138, BW_UNTEN = 313, BW_V = 34;
const BW_HUB = BW_UNTEN - BW_OBEN, BW_UMLAUF = BW_HUB * 2, BECHER = 30;
const becherLast = new Float32Array(BECHER);
const Anl = { bandWeg: 0, bandPh: 0, fuss: 0, fussFluss: 0, bwPh: 0, kopfFluss: 0, schurre: [], klumpen: [0, 0, 0] };
function anlageReset() { bandLast.fill(0); becherLast.fill(0); Anl.fuss = 0; Anl.schurre.length = 0; Anl.klumpen.fill(0); haufen.fill(0); }
function anlageUpdate(dt) {
  // Haufen im Trichter abrutschen lassen
  for (let k = 0; k < 2; k++) for (let x = HX0 + 1; x < HX1; x++) {
    const d = haufen[x] - haufen[x + 1];
    if (d > 1.5) { const m = (d - 1) * .35; haufen[x] -= m; haufen[x + 1] += m; } else if (d < -1.5) { const m = (-d - 1) * .35; haufen[x + 1] -= m; haufen[x] += m; }
  }
  for (let x = HX0; x < HX0 + 4; x++) { haufen[x + 4] += haufen[x] * .5; haufen[x] *= .5; }
  for (let x = HX1 - 4; x <= HX1; x++) { haufen[x - 4] += haufen[x] * .5; haufen[x] *= .5; }
  // Drei Abzugsschieber unter dem Trichter lassen Staub aufs Band rieseln
  let summe = 0; for (let x = HX0; x <= HX1; x++) summe += haufen[x];
  for (let k = 0; k < 3; k++) {
    const ax = AUSLASS[k]; let vorrat = 0; for (let x = ax - 14; x <= ax + 14; x++) vorrat += haufen[x];
    let menge = Math.min(vorrat, (2 + vorrat * .09) * dt), gesamt = menge;
    for (let x = ax - 14; x <= ax + 14 && menge > 0; x++) { const m = vorrat > 0 ? Math.min(haufen[x], gesamt * haufen[x] / vorrat) : 0; haufen[x] -= m; menge -= m; }
    const ab = gesamt - Math.max(0, menge);
    Anl.klumpen[k] += ab;
    if (Anl.klumpen[k] >= 2.4 + (k * 0.37 + S.zeit * 1.3) % 1.2) { const m = Anl.klumpen[k], i = ax - BAND0; bandLast[i] += m * .42; bandLast[i - 1] += m * .2; bandLast[i + 1] += m * .2; bandLast[i - 2] += m * .09; bandLast[i + 2] += m * .09; Anl.klumpen[k] = 0; }
    auslassFluss[k] = auslassFluss[k] * Math.exp(-dt * 6) + ab / Math.max(dt, 1e-3) * (1 - Math.exp(-dt * 6));
  }
  // Gurt läuft: Ladung pixelweise weiterschieben
  Anl.bandWeg += BAND_V * dt; Anl.bandPh += BAND_V * dt;
  let abwurf = 0;
  while (Anl.bandPh >= 1) {
    Anl.bandPh -= 1; abwurf += bandLast[bandLast.length - 1];
    for (let i = bandLast.length - 1; i > 0; i--) bandLast[i] = bandLast[i - 1];
    bandLast[0] = 0;
  }
  // Schüttgut glätten, damit es wie ein Haufen aussieht
  for (let i = 1; i < bandLast.length - 1; i++) { const d = bandLast[i] - (bandLast[i - 1] + bandLast[i + 1]) / 2; if (d > 2.5) { const m = (d - 2.5) * .3; bandLast[i] -= m; bandLast[i - 1] += m / 2; bandLast[i + 1] += m / 2; } }
  Anl.fuss += abwurf; Anl.fussFluss = Anl.fussFluss * Math.exp(-dt * 8) + abwurf * 8 * (1 - Math.exp(-dt * 8)) / Math.max(dt * 8, 1e-3);
  // Becherwerk: Becher schöpfen unten, kippen oben in die Schurre
  const alt = Anl.bwPh; Anl.bwPh = (Anl.bwPh + BW_V * dt) % BW_UMLAUF;
  const abst = BW_UMLAUF / BECHER;
  for (let i = 0; i < BECHER; i++) {
    const s0 = (alt + i * abst) % BW_UMLAUF, s1 = (Anl.bwPh + i * abst) % BW_UMLAUF;
    if (s1 < s0) { const m = Math.min(Anl.fuss, 2.2); becherLast[i] += m; Anl.fuss -= m; }          // unten: schöpfen
    if (s0 < BW_HUB && s1 >= BW_HUB && becherLast[i] > 0) {                                          // oben: auskippen
      for (let k = 0; k < Math.min(8, Math.ceil(becherLast[i] * 2)); k++) Anl.schurre.push({ t: -k * .05, c: Math.random() < .35 ? '#ffffff' : P.kalk });
      becherLast[i] = 0;
    }
  }
  for (let i = Anl.schurre.length - 1; i >= 0; i--) { const s = Anl.schurre[i]; s.t += dt * 2.4; if (s.t >= 1) Anl.schurre.splice(i, 1); }
  // Siloanzeige läuft dem echten Wert hinterher, so lange Staub unterwegs ist
  let bandSumme = 0; for (let i = 0; i < bandLast.length; i++) bandSumme += bandLast[i];
  let becherSumme = 0; for (let i = 0; i < BECHER; i++) becherSumme += becherLast[i];
  const ziel = S.tonnen, unterwegs = summe > 2 || bandSumme > 1 || becherSumme > .5 || Anl.fuss > .5;
  if (S.tonnenAnz < ziel) S.tonnenAnz = Math.min(ziel, S.tonnenAnz + dt * (unterwegs ? (Anl.schurre.length ? 1.6 : .25) : 4));
  // Lkw
  const L = S.lkw; L.t += dt;
  if (L.phase === 'steht') {
    L.fuell = clamp((S.tonnenAnz - S.lkwVoll * 24) / 24, 0, 1);
    if (L.fuell >= 1) { L.phase = 'weg'; L.t = 0; S.lkwVoll++; const b = 500 * S.sohle * S.multi; if (S.modus === 'spiel') { S.punkte += b; auftragMelden('lkw', 1); text('LKW VOLL! +' + zahl(b), 150, 274, 1, P.gelb, 2.2); rangToast('LKW ' + S.lkwVoll + ' BELADEN!'); } Snd.lkw(); for (let k = 0; k < 50; k++) splitter(LKW_X + rnd(-16, 16), 288, rnd(-70, 70), rnd(-190, -70), [P.gelb, P.cyan, P.rot, P.gruenH, '#ffffff'][k % 5], rnd(1, 2)); ring(LKW_X, 294, 90, .5, 1, P.gelb); }
  } else if (L.phase === 'weg') { L.x += (20 + L.t * 90) * dt; if (L.x > GW + 40) { L.phase = 'kommt'; L.t = 0; L.fuell = 0; } }
  else if (L.phase === 'kommt') { L.x = Math.max(LKW_X, L.x - 70 * dt * Math.max(.25, (L.x - LKW_X) / 40)); if (L.x <= LKW_X + .5) { L.x = LKW_X; L.phase = 'steht'; } }
}
const LKW_X = 213;

/* =========================================================================
   Bot (Demo im Titel, ?bot zum Testen)
   ========================================================================= */
function botBewerten(gr) {
  let hoehe = 0, loch = 0, uneben = 0, h = [];
  for (let c = 0; c < COLS; c++) { let r = 0; while (r < ROWS && !gr[r][c]) r++; h.push(ROWS - r); hoehe += ROWS - r; let dach = false; for (let rr = 0; rr < ROWS; rr++) { if (gr[rr][c]) dach = true; else if (dach) loch++; } }
  for (let c = 0; c < COLS - 1; c++) uneben += Math.abs(h[c] - h[c + 1]);
  return { hoehe, loch, uneben, max: Math.max(...h) };
}
function botWahl() {
  const p = S.teil; let best = null;
  for (let rot = 0; rot < 4; rot++) for (let x = -3; x < COLS; x++) {
    if (kollidiert(p.t, rot, x, p.y)) continue;
    let y = p.y; while (!kollidiert(p.t, rot, x, y + 1)) y++;
    const gr = S.grid.map(r => r.slice()); for (const [cx, cy] of FORM[p.t][rot]) if (y + cy >= 0) gr[y + cy][x + cx] = 1;
    let reihen = 0; for (let r = ROWS - 1; r >= 0; r--) if (gr[r].every(Boolean)) { gr.splice(r, 1); reihen++; } while (gr.length < ROWS) gr.unshift(Array(COLS).fill(null));
    const b = botBewerten(gr);
    const wert = -.51 * b.hoehe + (S.demo ? .9 : .76) * reihen * reihen * .5 + .76 * reihen - .36 * b.loch * 2 - .18 * b.uneben - (b.max > 14 ? 5 : 0);
    if (!best || wert > best.wert) best = { rot, x, wert };
  }
  return best || { rot: p.rot, x: p.x };
}
function botUpdate(dt) {
  if (!S.teil || S.clear || S.fall) { S.botZiel = null; return; }
  if (!S.botZiel) { S.botZiel = botWahl(); S.botT = 0; }
  S.botT += dt; const takt = S.demo ? .07 : .012;
  while (S.botT > takt && S.teil) {
    S.botT -= takt; const p = S.teil, z = S.botZiel;
    if (p.rot !== z.rot) { if (!drehe(1)) { S.botZiel.rot = p.rot; } }
    else if (p.x < z.x) { if (!schiebe(1)) z.x = p.x; }
    else if (p.x > z.x) { if (!schiebe(-1)) z.x = p.x; }
    else { hartFallen(); S.botZiel = null; break; }
  }
}

/* =========================================================================
   Eingabe
   ========================================================================= */
const Taste = { links: false, rechts: false, runter: false, das: 0, arr: 0, richtung: 0 };
const DAS = .15, ARR = .045;
addEventListener('keydown', e => {
  Snd.init();
  if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter') { const b = karte.querySelector('[data-enter]'); if (b) { e.preventDefault(); b.click(); } } return; }
  const k = e.key;
  if (S.modus !== 'spiel') {
    if (k === 'Enter' || k === ' ') { const b = karte.querySelector('[data-enter]'); if (b && !karte.classList.contains('versteckt')) { e.preventDefault(); b.click(); } }
    if ((k === 'Escape' || k === 'p' || k === 'P') && S.modus === 'pause') { e.preventDefault(); weiter(); }
    return;
  }
  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  switch (k) {
    case 'ArrowLeft': case 'a': case 'A': Taste.links = true; Taste.richtung = -1; Taste.das = 0; schiebe(-1); break;
    case 'ArrowRight': case 'd': case 'D': Taste.rechts = true; Taste.richtung = 1; Taste.das = 0; schiebe(1); break;
    case 'ArrowDown': case 's': case 'S': Taste.runter = true; break;
    case 'ArrowUp': case 'x': case 'X': case 'w': case 'W': drehe(1); break;
    case 'z': case 'Z': case 'y': case 'Y': case 'Control': drehe(-1); break;
    case ' ': hartFallen(); break;
    case 'c': case 'C': case 'Shift': halten(); break;
    case 'Escape': case 'p': case 'P': pause(); break;
    case 'm': case 'M': tonUmschalten(); break;
  }
});
addEventListener('keyup', e => {
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') { Taste.links = false; Taste.richtung = Taste.rechts ? 1 : 0; Taste.das = 0; }
  if (k === 'ArrowRight' || k === 'd' || k === 'D') { Taste.rechts = false; Taste.richtung = Taste.links ? -1 : 0; Taste.das = 0; }
  if (k === 'ArrowDown' || k === 's' || k === 'S') Taste.runter = false;
});
addEventListener('blur', () => { Taste.links = Taste.rechts = Taste.runter = false; Taste.richtung = 0; if (S.modus === 'spiel') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S.modus === 'spiel') pause(); });
function tastenUpdate(dt) {
  if (Taste.richtung && S.teil) {
    Taste.das += dt;
    if (Taste.das >= DAS) { Taste.arr += dt; while (Taste.arr >= ARR) { Taste.arr -= ARR; if (!schiebe(Taste.richtung)) { Taste.arr = 0; break; } } }
  } else Taste.arr = 0;
}
/* Wischgesten auf dem Spielfeld */
const Wisch = { id: null, x0: 0, y0: 0, t0: 0, sx: 0, sy: 0, bewegt: false, lx: 0, ly: 0, lt: 0, vy: 0 };
cv.addEventListener('pointerdown', e => {
  Snd.init(); if (S.modus !== 'spiel') return; e.preventDefault();
  Object.assign(Wisch, { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), sx: 0, sy: 0, bewegt: false, lx: e.clientX, ly: e.clientY, lt: performance.now(), vy: 0 });
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== Wisch.id || S.modus !== 'spiel') return;
  const zelle = Math.max(16, cssScale * CS * .9);
  const dx = e.clientX - Wisch.x0 - Wisch.sx * zelle, dy = e.clientY - Wisch.y0 - Wisch.sy * zelle;
  const now = performance.now(); Wisch.vy = (e.clientY - Wisch.ly) / Math.max(1, now - Wisch.lt); Wisch.ly = e.clientY; Wisch.lt = now;
  if (Math.abs(dx) >= zelle) { const d = Math.sign(dx); schiebe(d); Wisch.sx += d; Wisch.bewegt = true; }
  if (dy >= zelle && Math.abs(e.clientY - Wisch.y0) > Math.abs(e.clientX - Wisch.x0)) { if (S.teil && fallen()) S.punkte++; Wisch.sy++; Wisch.bewegt = true; }
});
cv.addEventListener('pointerup', e => {
  if (e.pointerId !== Wisch.id) return; Wisch.id = null; if (S.modus !== 'spiel') return;
  const dt = performance.now() - Wisch.t0, dx = e.clientX - Wisch.x0, dy = e.clientY - Wisch.y0;
  if (dy > 50 && Wisch.vy > .9 && Math.abs(dy) > Math.abs(dx) * 1.5) { hartFallen(); return; }
  if (dy < -50 && Math.abs(dy) > Math.abs(dx) * 1.5 && dt < 400) { halten(); return; }
  if (!Wisch.bewegt && dt < 300 && Math.hypot(dx, dy) < 14) { const r = cv.getBoundingClientRect(); drehe(e.clientX < r.left + r.width * .3 ? -1 : 1); }
});
cv.addEventListener('pointercancel', () => { Wisch.id = null; });
/* Knöpfe für Touch */
function knopfHalten(el, start, ende) {
  const an = e => { e.preventDefault(); Snd.init(); el.classList.add('aktiv'); start(); };
  const aus = e => { el.classList.remove('aktiv'); if (ende) ende(); };
  el.addEventListener('pointerdown', an); el.addEventListener('pointerup', aus); el.addEventListener('pointerleave', aus); el.addEventListener('pointercancel', aus);
  el.addEventListener('contextmenu', e => e.preventDefault());
}
document.querySelectorAll('[data-k]').forEach(el => {
  const k = el.dataset.k;
  if (k === 'links' || k === 'rechts') {
    const d = k === 'links' ? -1 : 1;
    knopfHalten(el, () => { if (S.modus !== 'spiel') return; Taste[k] = true; Taste.richtung = d; Taste.das = 0; schiebe(d); }, () => { Taste[k] = false; Taste.richtung = Taste.links ? -1 : Taste.rechts ? 1 : 0; });
  } else if (k === 'runter') knopfHalten(el, () => { Taste.runter = true; }, () => { Taste.runter = false; });
  else knopfHalten(el, () => {
    if (S.modus !== 'spiel') return;
    if (k === 'dreh') drehe(1); else if (k === 'drehL') drehe(-1); else if (k === 'hart') hartFallen(); else if (k === 'halten') halten();
  });
});

/* =========================================================================
   Update
   ========================================================================= */
function update(dt) {
  if (S.zl > 0) { S.zl -= dt; dt *= S.zlF; }
  S.zeit += dt;
  schwerUpdate(dt);
  if (S.modus === 'spiel' || S.demo) {
    if (S.modus === 'spiel') S.spielzeit += dt;
    if (S.clear) clearUpdate(dt);
    else if (S.fall) fallUpdate(dt);
    else if (S.kollaps) kollapsUpdate(dt);
    else if (!S.teil) { S.are -= dt; if (S.are <= 0) naechstesTeil(); }
    else {
      if (S.demo || S.bot) botUpdate(dt); else tastenUpdate(dt);
      const p = S.teil;
      if (p) {
        const weich = Taste.runter && !S.demo && !S.bot;
        const intervall = weich ? Math.min(fallZeit(), .035) : fallZeit();
        S.fallT += dt;
        while (S.fallT >= intervall && S.teil) { S.fallT -= intervall; if (fallen()) { if (weich) S.punkte++; } else { S.fallT = 0; break; } }
        if (S.teil && amBoden()) { S.lockT += dt; if (S.lockT >= .5 || S.lockZuege >= 15 && S.lockT > .05) festsetzen(); }
        else S.lockT = 0;
      }
    }
  } else if (S.modus === 'kollaps') kollapsUpdate(dt);
  // Blinken frisch gesetzter Steine abklingen
  if (S.grid) for (const row of S.grid) for (const z of row) if (z && z.blitz > 0) z.blitz -= dt;
  // Splitter
  for (let i = 0; i < Sp.n; i++) {
    Sp.l[i] -= dt;
    if (Sp.gr[i]) { Sp.vy[i] += 380 * dt; Sp.vx[i] *= (1 - 1.6 * dt); } else { Sp.vx[i] *= (1 - 4 * dt); Sp.vy[i] *= (1 - 4 * dt); }
    Sp.x[i] += Sp.vx[i] * dt; Sp.y[i] += Sp.vy[i] * dt;
    let weg = Sp.l[i] <= 0 || Sp.x[i] < -4 || Sp.x[i] > GW + 4 || Sp.y[i] > GH + 4;
    if (!weg && Sp.gr[i] && Sp.vy[i] > 0) {
      const xi = Math.round(Sp.x[i]);
      if (xi > HX0 && xi < HX1 && Sp.y[i] >= HY - haufen[xi]) { staubLanden(Sp.x[i], 1); weg = true; }
      else if ((xi <= HX0 || xi >= HX1) && Sp.y[i] > 312) weg = true;
    }
    if (weg) { const j = --Sp.n; Sp.x[i] = Sp.x[j]; Sp.y[i] = Sp.y[j]; Sp.vx[i] = Sp.vx[j]; Sp.vy[i] = Sp.vy[j]; Sp.l[i] = Sp.l[j]; Sp.l0[i] = Sp.l0[j]; Sp.c[i] = Sp.c[j]; Sp.gr[i] = Sp.gr[j]; i--; }
  }
  for (let i = wolken.length - 1; i >= 0; i--) { const w = wolken[i]; w.l -= dt; w.x += w.vx * dt; w.y += w.vy * dt; w.vx *= 1 - dt; w.r = w.r0 + (1 - w.l / w.l0) * w.r0 * .9; if (w.l <= 0) wolken.splice(i, 1); }
  for (let i = S.texte.length - 1; i >= 0; i--) { const t = S.texte[i]; t.t += dt; if (t.t > t.dauer) S.texte.splice(i, 1); }
  S.shake *= Math.exp(-dt * 9); if (S.shake < .2) S.shake = 0;
  S.blitz = Math.max(0, S.blitz - dt * 2.5);
  effekteUpdate(dt);
  S.heben = Math.max(0, (S.heben || 0) - dt * 60); S.nebel = Math.max(0, (S.nebel || 0) - dt * .5); S.nVers = Math.max(0, (S.nVers || 0) - dt * 160); S.drehBlitz = Math.max(0, (S.drehBlitz || 0) - dt);
  if (S.banner) { S.banner.t += dt; if (S.banner.t > 1.9) S.banner = null; }
  S.punkteAnz = S.punkteAnz == null ? 0 : S.punkteAnz + (S.punkte - S.punkteAnz) * Math.min(1, dt * 10); if (Math.abs(S.punkte - S.punkteAnz) < 1) S.punkteAnz = S.punkte;
  if (S.teil) { const p = S.teil, tx = BX + p.x * CS, frac = amBoden() ? 0 : clamp(S.fallT / fallZeit(), 0, .95), ty = BY + (p.y - VERSTECKT + frac) * CS;
    if (!S.vis || S.vis.teil !== p) S.vis = { teil: p, x: tx, y: ty };
    else { S.vis.x += (tx - S.vis.x) * Math.min(1, dt * 38); if (ty < S.vis.y - CS * 1.2 || ty > S.vis.y + CS * 3) S.vis.y = ty; else S.vis.y += (ty - S.vis.y) * Math.min(1, dt * 30); } }
  if (S.welle) { S.welle.t += dt; if (S.welle.t > .3) S.welle = null; }
  anlageUpdate(dt);
}

/* =========================================================================
   Zeichnen
   ========================================================================= */
let hintergrund = null;
function hintergrundBauen() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  // j in Spielkoordinaten, i in Bildkoordinaten
  const px = (i, j, w, h, f) => { x.fillStyle = f; x.fillRect(i, j + OY, w, h); };
  const bander = ['#7fbfe6', '#8fc8ea', '#9dd0ec', '#acd8ee', '#bfe0ef', '#d0e7f0', '#dcecf1'];
  x.fillStyle = bander[0]; x.fillRect(0, 0, W, OY + 1);
  for (let y = 0; y < 44; y++) { const f = y / 44 * (bander.length - 1), i = Math.floor(f), t = f - i; for (let xx = 0; xx < W; xx++) { x.fillStyle = bay(xx, y) < t ? bander[Math.min(i + 1, bander.length - 1)] : bander[i]; x.fillRect(xx, y + OY, 1, 1); } }
  // Sonne
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i, j); if (d < 4.5) px(30 + OX * .3 + i, 10 + j, 1, 1, '#fff6d8'); else if (d < 6.5 && bay(i + 40, j + 40) < .5) px(30 + OX * .3 + i, 10 + j, 1, 1, '#f3f1df'); }
  for (let xx = 0; xx < W; xx++) { const h = 30 + Math.sin(xx * .035) * 4 + Math.sin(xx * .11 + 1) * 2; px(xx, h, 1, 50 - h, '#6f9a6a'); }
  for (let xx = 0; xx < W; xx += 3) { const h = 34 + Math.sin(xx * .05 + 2) * 3 + Math.sin(xx * .19) * 1.5; px(xx, h, 3, 52 - h, hash(xx, 3) > .5 ? '#4e7c45' : '#5b8a4f'); px(xx + 1, h - 1, 1, 1, '#4e7c45'); }
  const stufen = [[42, '#e6e1d3', '#c8c2b0'], [50, '#d9d3c3', '#b5ae9c'], [62, '#cdc6b5', '#a8a18f'], [80, '#c4bdab', '#9e9785'], [110, '#bcb5a3', '#958e7c']];
  for (const [y0, f1, f2] of stufen) for (let xx = 0; xx < W; xx++) {
    const kante = y0 + Math.round(Math.sin(xx * .07 + y0) * 1.5);
    px(xx, kante, 1, 3, f2); px(xx, kante + 3, 1, GH - kante, f1);
    if (hash(xx, y0) > .86) px(xx, kante + 3 + ri(0, 4), 1, 1, f2);
  }
  for (let y = 110; y < GH; y++) for (let xx = 0; xx < W; xx++) { const h = hash(xx, y, 9); if (h > .93) px(xx, y, 1, 1, '#a59e8c'); else if (h < .04) px(xx, y, 1, 1, '#d6d0c0'); }
  const o = OX, s = (sx, sy, w, h, f) => { px(sx, sy, w, h, f); px(sx, sy, 1, h, hell(f, 1.1)); px(sx + w - 1, sy, 1, h, hell(f, .8)); };
  s(o + 200, 14, 10, 30, '#e8e8e4'); s(o + 212, 18, 10, 26, '#dedcd5'); s(o + 224, 8, 8, 36, '#e8e8e4'); px(o + 226, 2, 3, 6, '#9aa4aa');
  px(o + 198, 12, 14, 2, '#b9c0c4'); px(o + 212, 16, 10, 2, '#b9c0c4');
  px(o + 186, 30, 12, 14, '#c9cdd0'); px(o + 188, 33, 3, 3, '#6d7a84'); px(o + 193, 33, 3, 3, '#6d7a84');
  px(o + 200, 30, 10, 2, P.blau); px(o + 224, 24, 8, 2, P.blau);
  return c;
}

function rahmen(x, y, w, h, titel) {
  R(x - 1, y - 1, w + 2, h + 2, '#000'); R(x, y, w, h, P.nacht); R(x + 1, y + 1, w - 2, 1, P.nacht3); R(x + 1, y + 1, 1, h - 2, P.nacht3);
  R(x + 2, y + h, w, 2, 'rgba(0,0,0,.35)');
  if (titel) T(titel, x + 4, y + 4, P.cyan);
}
function teilKlein(t, seeds, cx, cy, gr = CS) {
  const f = FORM[t][0];
  let minx = 9, maxx = 0, miny = 9, maxy = 0; for (const [x, y] of f) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
  const w = (maxx - minx + 1) * gr, h = (maxy - miny + 1) * gr;
  f.forEach(([x, y], i) => {
    const px = Math.round(cx - w / 2 + (x - minx) * gr), py = Math.round(cy - h / 2 + (y - miny) * gr);
    if (gr === CS) g.drawImage(tex(t, seeds ? seeds[i] : i * 3), px, py);
    else { const b = STEIN[t].c; R(px, py, gr, gr, hell(b, .66)); R(px, py, gr - 1, gr - 1, hell(b, 1.12)); R(px + 1, py + 1, gr - 2, gr - 2, b); }
  });
}

function zeichneFeld() {
  // Brecher-Rahmen aus Stahl
  R(BX - 4, BY - 4, BW + 8, BH + 8, '#000');
  R(BX - 3, BY - 3, BW + 6, BH + 6, P.stahlD); R(BX - 3, BY - 3, BW + 6, 1, P.stahlH); R(BX - 3, BY - 3, 1, BH + 6, P.stahl);
  for (let y = BY + 6; y < BBOT; y += 24) { R(BX - 2, y, 1, 1, P.stahlH); R(BX + BW + 1, y, 1, 1, P.stahlH); }
  // Hintergrund im Feld: dunkle Bruchwand mit Schichten
  R(BX, BY, BW, BH, P.feld);
  for (let r = 0; r < 20; r++) { const y = BY + r * CS; dither(BX, y + CS - 1, BW, 1, '#0d2540', .5); }
  for (let c = 1; c < COLS; c++) for (let r = 0; r < 20; r++) R(BX + c * CS, BY + r * CS, 1, 1, '#14304f');
  // Gefahrenlinie oben
  const gefahr = hoechsteReihe() < VERSTECKT + 4;
  if (gefahr) { const pu = (Math.sin(S.zeit * 8) + 1) / 2; g.drawImage(ditherBild(10, BH, P.rot, .12 + pu * .25), BX, BY); g.drawImage(ditherBild(10, BH, P.rot, .12 + pu * .25), BX + BW - 10, BY); g.drawImage(ditherBild(BW, 24, P.rot, .1 + pu * .3), BX, BY); }
  // Steine
  const off = S.fall ? S.fall.off : null;
  for (let r = VERSTECKT; r < ROWS; r++) {
    const istClear = S.clear && S.clear.rows.includes(r);
    const dy = (off ? -off[r] : 0) + (S.heben || 0);
    for (let c = 0; c < COLS; c++) {
      const z = S.grid[r][c]; if (!z) continue;
      const x = BX + c * CS, y = Math.round(BY + (r - VERSTECKT) * CS + dy);
      if (y + CS <= BY) continue;
      if (istClear) { zeichneClearZelle(z, x, y, r, c); continue; }
      g.drawImage(tex(z.t, z.s, z.blitz > 0 ? 1 : 0), x, y);
    }
  }
  // Geist + aktives Teil
  const p = S.teil;
  if (p && !S.clear) {
    let gy = p.y; while (!kollidiert(p.t, p.rot, p.x, gy + 1)) gy++;
    const f = STEIN[p.t].c;
    if (gy !== p.y) for (const [cx, cy] of FORM[p.t][p.rot]) {
      const r = gy + cy; if (r < VERSTECKT) continue; const x = BX + (p.x + cx) * CS, y = BY + (r - VERSTECKT) * CS;
      dither(x + 1, y + 1, CS - 2, CS - 2, f, .18); R(x, y, CS, 1, f); R(x, y + CS - 1, CS, 1, hell(f, .7)); R(x, y, 1, CS, f); R(x + CS - 1, y, 1, CS, hell(f, .7));
    }
    const sperr = S.lockT > 0 ? clamp(S.lockT / .5, 0, 1) : 0;
    const vx = S.vis && S.vis.teil === p ? S.vis.x : BX + p.x * CS, vy = S.vis && S.vis.teil === p ? S.vis.y : BY + (p.y - VERSTECKT) * CS;
    FORM[p.t][p.rot].forEach(([cx, cy], i) => {
      const r = p.y + cy; if (r < VERSTECKT - 1) return; const x = Math.round(vx + cx * CS), y = Math.round(vy + cy * CS);
      if (y + CS <= BY - 2) return;
      g.drawImage(tex(p.t, p.seeds[i]), x, y);
      if (sperr > 0 && Math.floor(S.zeit * 20) % 2) dither(x, y, CS, CS, '#ffffff', sperr * .4);
      if (S.drehBlitz > 0) dither(x, y, CS, CS, '#ffffff', S.drehBlitz * 5);
    });
    { const zellen = new Set(FORM[p.t][p.rot].map(([cx, cy]) => cx + ',' + cy)); g.globalAlpha = .45 + Math.sin(S.zeit * 6) * .25; g.fillStyle = '#ffffff';
      for (const [cx, cy] of FORM[p.t][p.rot]) { if (p.y + cy < VERSTECKT) continue; const x = Math.round(vx + cx * CS), y = Math.round(vy + cy * CS);
        if (!zellen.has(cx + ',' + (cy - 1))) g.fillRect(x - 1, y - 1, CS + 2, 1); if (!zellen.has(cx + ',' + (cy + 1))) g.fillRect(x - 1, y + CS, CS + 2, 1);
        if (!zellen.has((cx - 1) + ',' + cy)) g.fillRect(x - 1, y - 1, 1, CS + 2); if (!zellen.has((cx + 1) + ',' + cy)) g.fillRect(x + CS, y - 1, 1, CS + 2); }
      g.globalAlpha = 1; }
  }
  // obere Kante abdecken (Teile über dem Feld)
}
function hoechsteReihe() { for (let r = 0; r < ROWS; r++) if (S.grid[r].some(Boolean)) return r; return ROWS; }
function zeichneClearZelle(z, x, y, r, c) {
  const C = S.clear;
  if (C.t < C.rissEnde) {
    g.drawImage(tex(z.t, z.s), x, y);
    if (C.spreng && C.t < C.zuend) {
      // Zündung: Bohrlöcher glühen, Warnblinken
      const an = Math.floor(C.t * 18) % 2;
      if (an) dither(x, y, CS, CS, P.gelb, .35);
      if (c % 3 === 1) { R(x + 4, y + 4, 2, 2, an ? P.rot : P.orange); }
      return;
    }
    const p = clamp((C.t - C.zuend) / (C.rissEnde - C.zuend), 0, 1);
    dither(x, y, CS, CS, '#ffffff', p * .55);
    // Riss quer durch die Reihe
    const pfad = C.risse[C.rows.indexOf(r)];
    for (let i = 0; i < CS; i += 2) {
      const gx = c * CS + i; if (gx / BW > p * 1.1 && (BW - gx) / BW > p * 1.1) continue;
      const yy = Math.round(pfad[(gx / 2) | 0]); R(x + i, y + yy, 2, 1, hell(STEIN[z.t].c, .4));
      if (hash(gx, r) > .7) R(x + i, y + yy + (hash(gx, 1) > .5 ? 1 : -1), 1, 1, hell(STEIN[z.t].c, .55));
    }
    return;
  }
  const p = (C.t - C.rissEnde) / C.aufl;
  const t = tex(z.t, z.s, 1);
  for (let by = 0; by < CS; by += 2) for (let bx = 0; bx < CS; bx += 2) {
    const th = schwelle(c * CS + bx, by, r);
    if (th < p) continue;
    // kurz vor dem Zerfallen weiß glühend
    if (th < p + .08) { R(x + bx, y + by, 2, 2, '#ffffff'); continue; }
    g.drawImage(t, bx, by, 2, 2, x + bx, y + by, 2, 2);
  }
}

function rolle(x, y, r, phase, f = P.stahl) {
  g.fillStyle = '#000'; g.beginPath(); g.arc(x + .5, y + .5, r + 1, 0, 7); g.fill();
  g.fillStyle = f; g.beginPath(); g.arc(x + .5, y + .5, r, 0, 7); g.fill();
  const a = phase; R(x + Math.round(Math.cos(a) * (r - 1)), y + Math.round(Math.sin(a) * (r - 1)), 1, 1, '#1d1d1b');
  R(x - Math.round(Math.cos(a) * (r - 1)), y - Math.round(Math.sin(a) * (r - 1)), 1, 1, '#1d1d1b');
  R(x, y, 1, 1, P.stahlH);
}
function zeichneAnlage() {
  // Trichter (Stahl)
  const top = BBOT + 4;
  g.fillStyle = '#000'; g.beginPath(); g.moveTo(HX0 - 4, top - 1); g.lineTo(HX1 + 4, top - 1); g.lineTo(HX1 + 1, HY + 2); g.lineTo(HX0 - 1, HY + 2); g.fill();
  R(HX0 - 2, top, HX1 - HX0 + 4, HY - top + 1, '#263744');
  for (let y = top; y < HY; y += 2) dither(HX0 - 2, y, HX1 - HX0 + 4, 1, '#1b2833', .5);
  R(HX0 - 4, top - 1, 4, HY - top + 3, P.stahlD); R(HX1, top - 1, 4, HY - top + 3, P.stahlD);
  R(HX0 - 4, top - 1, 1, HY - top + 3, P.stahl); R(HX1 + 3, top - 1, 1, HY - top + 3, '#3b454c');
  T('KALKSTAUB', (HX0 + HX1) / 2, top + 3, '#3f5566', 1, 'c');
  // Haufen
  for (let x = HX0; x <= HX1; x++) {
    const h = haufen[x]; if (h < .5) continue; const hh = Math.round(h), y = HY - hh;
    R(x, y, 1, hh, P.kalkM); R(x, y, 1, 1, '#ffffff');
    if (hh > 2) for (let k = 2; k < hh; k += 3) if (hash(x, k) > .6) R(x, y + k, 1, 1, P.kalkD);
  }
  // Trichterboden mit drei Abzugsschiebern
  R(HX0 - 4, HY + 1, HX1 - HX0 + 8, 2, '#000');
  AUSLASS.forEach((ax, k) => {
    const an = auslassFluss[k] > .15;
    R(ax - 4, HY - 1, 10, 4, '#000'); R(ax - 3, HY, 8, 2, an ? P.stahl : P.stahlD);
    R(ax - 2 + (an ? Math.round(Math.sin(S.zeit * 40 + k)) : 0), HY + 1, 4, 1, an ? '#1d1d1b' : P.stahlD); // Rüttler
    if (an) for (let y = HY + 2; y < BANDY; y++) R(ax + ri(0, 1), y, 1, 1, Math.random() < .4 ? '#ffffff' : P.kalk);
  });
  // ---- Gurtbandförderer ----
  const y = BANDY, x0 = BAND0, x1 = BAND1, ph = Anl.bandWeg;
  // Stützgerüst (Fachwerk)
  for (let x = x0 + 4; x < x1 - 4; x += 16) {
    R(x, y + 7, 2, 16, '#000'); R(x, y + 7, 1, 16, P.stahlD);
    g.strokeStyle = P.stahlD; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 1.5, y + 22.5); g.lineTo(x + 9.5, y + 9.5); g.lineTo(x + 17.5, y + 22.5); g.stroke();
  }
  R(x0, y + 8, x1 - x0, 2, '#000'); R(x0, y + 8, x1 - x0, 1, P.stahlD);
  // Untertrum (Rücklauf, läuft nach links)
  R(x0 + 2, y + 6, x1 - x0 - 3, 2, '#000'); R(x0 + 2, y + 6, x1 - x0 - 3, 1, '#2a2e31');
  for (let x = x1 - 2 - (ph % 7); x > x0 + 2; x -= 7) R(Math.round(x), y + 6, 2, 1, '#43494e');
  // Tragrollen in Muldenform
  for (let x = x0 + 8; x < x1 - 4; x += 11) { R(x - 2, y + 2, 5, 3, '#000'); R(x - 1, y + 2, 3, 2, P.stahl); R(x - 1 + ((Math.floor(ph * 1.2) + x) % 3), y + 3, 1, 1, '#2b3136'); }
  // Obertrum: Gummigurt mit wandernden Querrillen
  R(x0 + 1, y - 1, x1 - x0 - 1, 4, '#000'); R(x0 + 1, y, x1 - x0 - 1, 2, '#33383d'); R(x0 + 1, y, x1 - x0 - 1, 1, '#4a5157');
  for (let x = x0 + 2 + (ph % 5); x < x1 - 1; x += 5) R(Math.round(x), y + 1, 1, 1, '#24282c');
  // Umlenktrommel (hinten) und Antriebstrommel (vorn) drehen sich
  rolle(x0 + 2, y + 3, 3, ph / 3);
  rolle(x1, y + 3, 4, ph / 4, P.stahlH);
  // Antrieb: Getriebemotor mit Kontrollleuchte
  R(x1 - 10, y + 9, 9, 6, '#000'); R(x1 - 9, y + 10, 7, 4, P.blau); R(x1 - 9, y + 10, 7, 1, '#1a78c4');
  R(x1 - 4, y + 11, 2, 2, Math.floor(S.zeit * 3) % 2 ? P.gruenH : P.gruen);
  // Schüttgut auf dem Gurt
  for (let i = 0; i < bandLast.length; i++) {
    const v = bandLast[i]; if (v < .08) continue;
    const xx = x0 + i - Math.floor(Anl.bandPh) ; const h = Math.min(6, Math.ceil(Math.sqrt(v) * 2.2));
    R(xx, y - 1 - h, 1, h, P.kalkM); R(xx, y - 1 - h, 1, 1, hash(i, Math.floor(Anl.bandWeg) - i) > .55 ? '#ffffff' : P.kalk);
    if (h > 2 && hash(i, 7 + Math.floor(Anl.bandWeg) - i) > .7) R(xx, y - h + 1, 1, 1, P.kalkD);
  }
  // Abwurf am Kopf in den Becherwerksfuß
  if (Anl.fussFluss > .2) for (let k = 0; k < 4; k++) R(x1 + 2 + ri(0, 2), y - 1 + ri(0, 5), 1, 1, Math.random() < .5 ? '#ffffff' : P.kalk);
  // ---- Becherwerk ----
  const bx = BWX, bo = BW_OBEN, bu = BW_UNTEN;
  R(bx - 1, bo - 1, 12, bu - bo + 4, '#000'); R(bx, bo, 10, bu - bo + 2, '#263744');
  R(bx, bo, 1, bu - bo + 2, P.stahl); R(bx + 9, bo, 1, bu - bo + 2, P.stahlD);
  // Gurt mit Bechern (links runter leer, rechts hoch voll)
  R(bx + 3, bo + 2, 1, bu - bo - 2, '#1d1d1b'); R(bx + 6, bo + 2, 1, bu - bo - 2, '#1d1d1b');
  const abst = BW_UMLAUF / BECHER;
  for (let i = 0; i < BECHER; i++) {
    const s = (Anl.bwPh + i * abst) % BW_UMLAUF;
    if (s < BW_HUB) { // aufwärts, rechts
      const yy = Math.round(bu - s); if (yy < bo + 1 || yy > bu - 1) continue;
      R(bx + 6, yy, 3, 2, P.orange); R(bx + 8, yy - 1, 1, 1, P.orange);
      if (becherLast[i] > .05) R(bx + 6, yy - 1, 2, 1, becherLast[i] > 1 ? '#ffffff' : P.kalk);
    } else { // abwärts, links, leer
      const yy = Math.round(bo + (s - BW_HUB)); if (yy < bo + 1 || yy > bu - 1) continue;
      R(bx + 1, yy, 3, 2, P.katD); R(bx + 1, yy + 2, 1, 1, P.katD);
    }
  }
  // Querverbände vorne (Tiefe)
  for (let yy = bo + 14; yy < bu - 4; yy += 22) { R(bx, yy, 10, 2, P.stahlD); R(bx, yy, 10, 1, P.stahl); }
  // Fuß und Kopf
  R(bx - 2, bu - 4, 14, 8, '#000'); R(bx - 1, bu - 3, 12, 6, P.stahlD); R(bx - 1, bu - 3, 12, 1, P.stahl);
  R(bx - 2, bo - 6, 14, 8, '#000'); R(bx - 1, bo - 5, 12, 6, P.stahl); R(bx - 1, bo - 5, 12, 1, P.stahlH);
  rolle(bx + 5, bo - 2, 2, Anl.bwPh / 2, P.stahlD);
  R(bx + 11, bo - 4, 4, 4, '#000'); R(bx + 12, bo - 3, 2, 2, P.blau);
  T('BW', bx + 5, bu - 14, '#5d7183', 1, 'c');
  // Schurre vom Kopf aufs Silodach
  const sx0 = bx + 10, sy0 = bo - 2, sx1 = 206, sy1 = 149;
  g.strokeStyle = '#000'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx0, sy0); g.lineTo(sx1, sy1); g.stroke();
  g.strokeStyle = P.stahlD; g.lineWidth = 2; g.beginPath(); g.moveTo(sx0, sy0); g.lineTo(sx1, sy1); g.stroke();
  for (const s of Anl.schurre) if (s.t >= 0) R(Math.round(sx0 + (sx1 - sx0) * s.t), Math.round(sy0 + (sy1 - sy0) * s.t) - 1, 1, 1, s.c);
  // Silo
  const sx = 194, sy = 150, sw = 34, sh = 108;
  R(sx - 1, sy - 1, sw + 2, sh + 2, '#000'); R(sx, sy, sw, sh, '#e9e9e4');
  R(sx, sy, 3, sh, '#ffffff'); R(sx + sw - 4, sy, 4, sh, '#c5c7c4');
  for (let y = sy + 12; y < sy + sh; y += 16) R(sx, y, sw, 1, '#cfd1cd');
  R(sx, sy + 20, sw, 4, P.blau);
  T('PCC', sx + sw / 2, sy + 8, P.blau, 1, 'c');
  if (Anl.schurre.length) for (let k = 0; k < 3; k++) R(206 + ri(-3, 3), 147 - ri(0, 3), 1, 1, '#ffffff');
  // Füllstandsfenster
  const fx = sx + 8, fy = sy + 30, fw = 18, fh = 62;
  R(fx - 1, fy - 1, fw + 2, fh + 2, '#000'); R(fx, fy, fw, fh, '#2d3a44');
  const lv = clamp((S.tonnenAnz - S.lkwVoll * 24) / 24, 0, 1), lh = Math.round(fh * lv);
  if (S.lkw.phase === 'steht') { R(fx, fy + fh - lh, fw, lh, P.kalk); dither(fx, fy + fh - lh, fw, 2, '#ffffff', .6); }
  for (let y = fy + 6; y < fy + fh; y += 12) R(fx + fw - 4, y, 4, 1, '#6d7a84');
  T(String(Math.floor(S.tonnenAnz % 24 * 10) / 10).replace('.', ',') + 'T', sx + sw / 2, fy + fh + 4, P.blau, 1, 'c');
  // Silokegel und Beine
  g.fillStyle = '#000'; g.beginPath(); g.moveTo(sx - 1, sy + sh); g.lineTo(sx + sw + 1, sy + sh); g.lineTo(sx + sw / 2 + 4, sy + sh + 14); g.lineTo(sx + sw / 2 - 4, sy + sh + 14); g.fill();
  g.fillStyle = '#d2d3cf'; g.beginPath(); g.moveTo(sx, sy + sh); g.lineTo(sx + sw, sy + sh); g.lineTo(sx + sw / 2 + 3, sy + sh + 13); g.lineTo(sx + sw / 2 - 3, sy + sh + 13); g.fill();
  R(sx + 1, sy + sh, 2, 26, P.stahlD); R(sx + sw - 3, sy + sh, 2, 26, P.stahlD);
  R(sx + sw / 2 - 2, sy + sh + 13, 4, 6, P.stahlD);
  // Rieseln in den Lkw
  const L = S.lkw;
  if (L.phase === 'steht' && S.tonnenAnz < S.tonnen) for (let k = 0; k < 7; k++) R(sx + sw / 2 - 1 + ri(0, 2), sy + sh + 19 + ri(0, 6), 1, 1, Math.random() < .4 ? '#ffffff' : P.kalk);
  zeichneLkw(Math.round(L.x), 286, L.fuell);
}
function zeichneLkw(x, y, fuell) {
  // Silo-Lkw nach rechts; x ist die Mitte des Tanks
  const tx = x - 18;
  R(tx - 1, y + 8, 44, 11, '#000');
  R(tx, y + 2, 32, 12, '#000'); R(tx + 1, y + 3, 30, 10, '#dfe2e3'); R(tx + 1, y + 3, 30, 2, '#ffffff'); R(tx + 1, y + 11, 30, 2, '#b4b9bc');
  R(tx + 3, y + 6, Math.round(26 * fuell), 2, P.blau);
  R(tx + 15, y, 6, 3, '#000'); R(tx + 16, y + 1, 4, 2, P.stahl);
  R(tx + 32, y + 3, 11, 13, '#000'); R(tx + 33, y + 4, 9, 11, P.blau); R(tx + 37, y + 5, 4, 4, P.glas); R(tx + 41, y + 11, 1, 2, P.gelb);
  R(tx, y + 14, 43, 3, '#3a3f44');
  for (const wx of [tx + 6, tx + 13, tx + 36]) { R(wx - 3, y + 15, 7, 6, '#000'); R(wx - 2, y + 16, 5, 4, P.reifen); R(wx, y + 17, 1, 1, P.stahl); }
}

function zeichneHintergrundAnimation() {
  // Dampf aus dem Kalkofen
  for (let i = 0; i < 6; i++) { const t = (S.zeit * .35 + i / 6) % 1, x = 228 + Math.sin(S.zeit + i) * 2 + t * 10, y = 2 - t * 16, r = Math.round(2 + t * 5); g.drawImage(wolkenBild(r, Math.max(1, Math.round(6 * (1 - t)))), Math.round(x - r), Math.round(y - r)); }
  // SKW fährt oben über die Sohle, mit Staubfahne
  const sx = ((S.zeit * 9) % (GW + 60)) - 30, sy = 40;
  for (let k = 1; k < 6; k++) { const r = 1 + k; g.drawImage(wolkenBild(r, Math.max(1, 6 - k)), Math.round(sx - 3 - k * 4 - r), Math.round(sy + 3 - k * .6 - r)); }
  R(sx, sy, 14, 5, P.kat); R(sx + 1, sy - 3, 8, 3, P.katD); R(sx + 10, sy - 2, 4, 3, '#3a3f44'); R(sx + 11, sy - 1, 2, 1, P.glas);
  const rad = Math.floor(S.zeit * 8) % 2;
  R(sx + 1, sy + 4, 4, 3, '#1d1d1b'); R(sx + 9, sy + 4, 4, 3, '#1d1d1b'); R(sx + 2 + rad, sy + 5, 1, 1, '#555'); R(sx + 10 + rad, sy + 5, 1, 1, '#555');
  // Bagger baggert
  const bx = 20, by = 48, a = Math.sin(S.zeit * 1.3) * 3;
  R(bx, by, 16, 6, P.kat); R(bx + 2, by - 4, 7, 4, P.katD); R(bx + 3, by - 3, 3, 2, P.glas); R(bx - 1, by + 6, 18, 3, '#2a2c30');
  g.strokeStyle = P.katD; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 12, by); g.lineTo(bx + 22, by - 8 + a); g.lineTo(bx + 30, by + 2 - a); g.stroke();
  R(bx + 28, by + 1 - a, 4, 3, '#4f5a62');
  if (a < -2.5) R(bx + 29 + ri(0, 3), by + 4 - a + ri(0, 2), 1, 1, P.kalkM);
  // Wolken
  for (let i = 0; i < 3; i++) { const wx = ((S.zeit * (3 + i) + i * 90) % (GW + 60 + OX)) - 30 - OX, wy = 6 + i * 7; dither(wx, wy, 26, 5, '#ffffff', .55); dither(wx + 5, wy - 2, 14, 3, '#ffffff', .45); }
  // Staubkörner in der Sonne
  for (let i = 0; i < 22; i++) { const x = (i * 53.7 + S.zeit * (4 + i % 4)) % (GW + 20) - 10, y = 50 + ((i * 37.3 + Math.sin(S.zeit * .7 + i) * 6) % 260); if (Math.sin(S.zeit * 2 + i) > -.3) R(x, y, 1, 1, i % 3 ? '#fffaf0' : P.kalkM); }
}

function zeichneSeiten() {
  // links: Halten, Punkte, Reihen, Sohle, NPC
  rahmen(4, 58, 60, 42, 'HALTEN');
  if (S.halten) { if (S.haltenGesperrt) g.globalAlpha = .4; teilKlein(S.halten.t, S.halten.seeds, 34, 84); g.globalAlpha = 1; }
  rahmen(4, 106, 60, 24, 'PUNKTE'); if (S.punkteBlitz > 0) { R(3, 105, 62, 1, P.gelb); R(3, 130, 62, 1, P.gelb); R(3, 105, 1, 26, P.gelb); R(64, 105, 1, 26, P.gelb); } T(zahl(Math.round(S.punkteAnz || 0)), 60, 118, S.punkteAnz < S.punkte ? P.gelb : P.kalk, 1, 'r');
  rahmen(4, 136, 60, 30, 'REIHEN'); T(S.reihen, 60, 148, P.kalk, 1, 'r');
  const fort = (S.reihen % 10) / 10; R(8, 157, 52, 4, '#000'); R(9, 158, 50, 2, P.nacht3); R(9, 158, Math.round(50 * fort), 2, P.cyan);
  rahmen(4, 172, 60, 30, 'SOHLE'); T(S.sohle, 60, 185, P.gelb, 2, 'r');
  T('TEMPO ×' + String(Math.round(TEMPO_FAKTOR * zeitTempo() * 10) / 10).replace('.', ','), 8, 194, zeitTempo() > 2 ? P.orange : P.cyanH);
  // NPC der aktuellen Station
  const info = sohleInfo(S.sohle);
  { const rest = TEMPO_TAKT - S.spielzeit % TEMPO_TAKT, f = S.demo ? 0 : 1 - rest / TEMPO_TAKT; R(8, 197, 52, 3, '#000'); R(9, 198, Math.round(50 * f), 1, rest < 5 && Math.floor(S.zeit * 8) % 2 ? P.rot : P.orange); if (S.tempoBlitz > 0) g.drawImage(ditherBild(60, 30, P.orange, S.tempoBlitz * .6), 4, 172); }
  // Kalkfieber
  const m = S.multi || 1, fc = FIEBER_FARBE[m];
  rahmen(4, 208, 60, 50, 'FIEBER');
  if (m >= 4) for (let i = 0; i < 14; i++) { const fx = 14 + (i * 37) % 40, h = 6 + Math.round((Math.sin(S.zeit * 12 + i * 1.7) + 1) * 4) + (m === 5 ? 6 : 0); for (let y = 0; y < h; y++) if (bay(fx, y + Math.floor(S.zeit * 20)) < (1 - y / h) * .8) R(fx, 252 - y, 1, 1, y < h * .4 ? P.rot : y < h * .75 ? P.orange : P.gelb); }
  const sc = 3 + (S.multiPop > .5 ? 1 : 0);
  T('×' + m, 34, 222 - (sc - 3) * 2, m === 5 && Math.floor(S.zeit * 8) % 2 ? '#ffffff' : fc, sc, 'c', '#000');
  const fb = m > 1 ? clamp(S.fieber / fieberDauer(), 0, 1) : 0;
  R(8, 243, 52, 5, '#000'); R(9, 244, 50, 3, P.nacht3); R(9, 244, Math.round(50 * fb), 3, fb < .25 && Math.floor(S.zeit * 8) % 2 ? '#ffffff' : fc);
  T(m === 1 ? 'VOLLE REIHEN!' : m === 5 ? 'KALKFIEBER!' : 'NICHT ABKÜHLEN', 34, 251, m === 1 ? '#5d7a96' : fc, 1, 'c');
  // rechts: Nächste
  rahmen(176, 58, 60, 84, 'NÄCHSTE');
  if (S.naechste.length) {
    g.save(); g.beginPath(); g.rect(177, 68, 58, 73); g.clip(); const nv = Math.round(S.nVers || 0);
    teilKlein(S.naechste[0], null, 206, 82 + nv);
    teilKlein(S.naechste[1], null, 206, 108 + nv, 6);
    teilKlein(S.naechste[2], null, 206, 128 + nv, 6);
    g.restore();
  }
  // Kette / Sprengungen
  if (S.combo > 0) { R(176, 46, 60, 9, '#000'); T('KETTE ×' + (S.combo + 1), 206, 48, P.gruenH, 1, 'c'); }
  // Kopfzeile
  R(BX - 4, 44, BW + 8, 11, '#000'); R(BX - 3, 45, BW + 6, 9, P.nacht);
  T('SOHLE ' + S.sohle + ' · ' + info.name, BX + BW / 2, 47, P.cyan, 1, 'c');
}

function zeichneTeilchen() {
  for (const w of wolken) {
    const lebt = w.l / w.l0, stufe = Math.max(1, Math.round(8 * w.d * Math.min(1, lebt * 1.6)));
    const r = Math.min(18, Math.round(w.r)); if (r < 1) continue;
    g.drawImage(wolkenBild(r, stufe), Math.round(w.x - r), Math.round(w.y - r));
  }
  for (let i = 0; i < Sp.n; i++) {
    const a = Sp.l[i] / Sp.l0[i];
    if (a < .3 && bay(i & 3, (S.zeit * 30) & 3) > a / .3) continue;
    g.fillStyle = a < .5 ? P.kalk : Sp.c[i];
    g.fillRect(Math.round(Sp.x[i]), Math.round(Sp.y[i]), 1, 1);
  }
}
function zeichneTexte() {
  for (const t of S.texte) {
    const k = t.t / t.dauer;
    if (k > .8 && Math.floor(t.t * 16) % 2) continue;
    const pop = k < .12 ? 1 + (1 - k / .12) : 1;
    const sc = Math.max(1, Math.round(t.sc * pop));
    const y = t.y - k * 14;
    T(t.s, t.x, y - (sc - t.sc) * 2, t.farbe, sc, 'c', '#000');
  }
}

function zeichneBanner() {
  const b = S.banner; if (!b) return;
  const k = b.t / 1.9, y = BY + BH / 2 - 16;
  const off = k < .15 ? (1 - k / .15) * (BW + 20) : k > .85 ? -((k - .85) / .15) * (BW + 20) : 0;
  const x = Math.round(BX - 4 + off);
  R(x, y - 1, BW + 8, 34, '#000'); R(x, y, BW + 8, 32, P.nacht);
  for (let i = -8; i < BW + 8; i += 8) { for (let j = 0; j < 4; j++) { R(x + i + j + (S.zeit * 30 % 8), y + j, 4, 1, P.gelb); R(x + i + j - (S.zeit * 30 % 8), y + 28 + j, 4, 1, P.gelb); } }
  R(x, y, 1, 32, '#000'); R(x + BW + 7, y, 1, 32, '#000');
  T(b.s, x + (BW + 8) / 2, y + 7, P.gelb, 2, 'c', '#000');
  T(b.sub, x + (BW + 8) / 2, y + 19, P.cyanH, 1, 'c');
}
function zeichne() {
  if (!hintergrund) hintergrund = hintergrundBauen();
  g.setTransform(1, 0, 0, 1, 0, 0);
  const sh = S.shake;
  const ox = sh ? Math.round(rnd(-sh, sh)) : 0, oy = sh ? Math.round(rnd(-sh, sh)) : 0;
  g.drawImage(hintergrund, 0, 0);
  g.setTransform(1, 0, 0, 1, OX, OY);
  zeichneHintergrundAnimation();
  g.setTransform(1, 0, 0, 1, 0, 0);
  zeichneTageszeit();
  g.setTransform(1, 0, 0, 1, OX + ox, OY + oy);
  if (S.grid) {
    zeichneAnlage();
    zeichneSeiten();
    zeichneFeld();
    zeichneGlut();
  }
  if (S.welle) { const w = S.welle, k = w.t / .3; for (const r of w.rows) { const y = BY + (r - VERSTECKT + .5) * CS, h = 2 + k * (w.stark ? 70 : 34); g.drawImage(ditherBild(BW + 8, Math.round(h), '#ffffff', 1 - k), BX - 4, Math.round(y - h / 2)); } }
  if (S.nebel > .02) g.drawImage(ditherBild(BW, BH, '#e9e4d6', Math.min(.26, S.nebel * .22)), BX, BY - Math.round((S.zeit * 6) % 4));
  zeichneEffekte();
  zeichneTeilchen();
  zeichneBanner();
  zeichneTexte();
  zeichneFlieger();
  zeichneAuftrag();
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (S.grid) zeichneRang();
  if (S.blitz > 0) g.drawImage(ditherBild(W, H, '#ffffff', S.blitz * .8), 0, 0);
  if (S.modus === 'pause') { R(0, 0, W, H, 'rgba(6,34,63,.72)'); T('PAUSE', W / 2, H / 2 - 20, P.kalk, 3, 'c', '#000'); }
  if (S.modus === 'titel') R(0, 0, W, H, 'rgba(6,34,63,.4)');
}

/* =========================================================================
   Bestenliste im Spielbild, live während der Runde
   ========================================================================= */
const RL_KEY = 'kalkstapel_rangliste_v2';
try { localStorage.removeItem('kalkstapel_rangliste'); localStorage.removeItem('kalkstapel_beste'); } catch (e) {}
function spielerListe() { try { return JSON.parse(localStorage.getItem(RL_KEY) || '[]').filter(e => e && typeof e.punkte === 'number'); } catch (e) { return []; } }
/* Online-Liste (für alle Spieler*innen gleich), lokal als Rückfall */
let onlineListe = null, onlineFehler = false;
const istOnline = () => typeof KALK_ONLINE !== 'undefined' && KALK_ONLINE.an;
async function onlineLaden() { if (!istOnline()) return; try { onlineListe = await KALK_ONLINE.laden('spiel2', 50); onlineFehler = false; } catch (e) { onlineFehler = true; } }
onlineLaden(); setInterval(onlineLaden, 20000);
function alleEintraege() { return (onlineListe ? onlineListe.slice() : spielerListe()).sort((a, b) => b.punkte - a.punkte); }
function eintragSpeichern() {
  const e = { id: 'p' + Date.now(), name: typeof KALK_ONLINE !== 'undefined' ? KALK_ONLINE.sauber(S.name) : S.name, punkte: S.punkte, lkw: S.lkwVoll, reihen: S.reihen, sohle: S.sohle };
  const l = spielerListe(); l.push(e); l.sort((a, b) => b.punkte - a.punkte);
  try { localStorage.setItem(RL_KEY, JSON.stringify(l.slice(0, 20))); } catch (_) {}
  if (onlineListe) onlineListe.push(e);
  if (istOnline()) KALK_ONLINE.eintragen('spiel2', e).then(() => onlineLaden()).catch(() => { onlineFehler = true; });
  return { e, platz: alleEintraege().findIndex(x => x.id === e.id) + 1 };
}
const esc = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
const lkwSymbole = n => n <= 0 ? '<span class="kein-lkw">–</span>' : (n <= 4 ? '<i class="lkw"></i>'.repeat(n) : '<i class="lkw"></i><b class="lkw-n">×' + n + '</b>');
const helm = (() => { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'); const r = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
  r(0, 0, 12, 12, '#0460ad'); r(3, 4, 6, 6, '#e9bb98'); r(2, 1, 8, 4, '#ffffff'); r(1, 4, 10, 1, '#cfd4d8'); r(4, 6, 1, 1, '#1d1d1b'); r(7, 6, 1, 1, '#1d1d1b'); r(5, 8, 2, 1, '#8a3b2e'); r(1, 10, 10, 2, '#f59a1e'); return c; })();
function bestenlisteHtml(markId = null, max = 10) {
  const l = alleEintraege().slice(0, max);
  if (!l.length) return '<p class="fein">Die Bestenliste ist noch leer.</p>';
  return '<ol class="beste">' + l.map(e => `<li class="${e.id === markId ? 'neu' : ''}"><img src="${helm.toDataURL()}" alt=""><span class="n">${esc(e.name)}</span><span class="p">${zahl(e.punkte)}</span><small>${lkwSymbole(e.lkw || 0)} <em>${e.reihen} Reihen · Sohle ${e.sohle}</em></small></li>`).join('') + '</ol>';
}
const Rang = { zeilen: new Map(), letzterPlatz: 0, toast: null, funken: [], letzteLkw: 0 };
function rangToast(s, farbe = P.gelb) { Rang.toast = { s, t: 0, farbe }; }
function rangNeu() { Rang.zeilen.clear(); Rang.letzterPlatz = 0; Rang.letzteLkw = 0; }
const istHoch = () => OY > 0;
function rangPanel() { return istHoch() ? { x: 2, y: 2, w: W - 4, h: OY - 4, zh: 14, max: 3, y0: 12 } : { x: 3, y: 44, w: OX - 7, h: H - 48, zh: 24, max: 10, y0: 24 }; }
function rangUpdate(dt) {
  const pn = rangPanel();
  const live = !S.demo && ['spiel', 'pause', 'karte', 'kollaps'].includes(S.modus) && S.name;
  let l = alleEintraege();
  if (live) { l.push({ id: 'live', name: S.name, punkte: S.punkte, lkw: S.lkwVoll, live: true }); l.sort((a, b) => b.punkte - a.punkte || (a.live ? 1 : -1)); }
  const platz = live ? l.findIndex(e => e.live) + 1 : 0, max = pn.max;
  Rang.abstand = live && platz > 1 ? { d: l[platz - 2].punkte - S.punkte + 1, p: platz - 1 } : null;
  let zeigen = l.slice(0, max).map((e, i) => ({ e, rang: i + 1 }));
  if (live && platz > max) { zeigen = zeigen.slice(0, max - 1); zeigen.push({ e: l[platz - 1], rang: platz }); }
  if (max === 3 && live && platz > 2 && platz <= max + 50) { zeigen = [{ e: l[0], rang: 1 }, { e: l[platz - 2], rang: platz - 1 }, { e: l[platz - 1], rang: platz }]; }
  const sicht = new Set();
  zeigen.forEach(({ e, rang }, i) => {
    sicht.add(e.id); let z = Rang.zeilen.get(e.id);
    if (!z) { z = { y: i * pn.zh + (e.live ? 30 : 0), ein: 0, anz: e.punkte, blitz: 0, lkwPop: 0, lkw: e.lkw || 0 }; Rang.zeilen.set(e.id, z); }
    z.ziel = i * pn.zh; z.rang = rang; z.e = e;
    if ((e.lkw || 0) > z.lkw) { z.lkwPop = 1; z.lkw = e.lkw; }
  });
  for (const [id, z] of Rang.zeilen) {
    if (!sicht.has(id)) { Rang.zeilen.delete(id); continue; }
    z.y += (z.ziel - z.y) * Math.min(1, dt * 9); z.ein = Math.min(1, z.ein + dt * 3.5);
    z.anz += (z.e.punkte - z.anz) * Math.min(1, dt * 9); if (Math.abs(z.e.punkte - z.anz) < 1) z.anz = z.e.punkte;
    z.blitz = Math.max(0, z.blitz - dt * 1.6); z.lkwPop = Math.max(0, z.lkwPop - dt * 2);
  }
  if (live) {
    if (Rang.letzterPlatz && platz < Rang.letzterPlatz) {
      const vorbei = l[platz], z = Rang.zeilen.get('live');
      if (z) { z.blitz = 1; const ry = pn.y + pn.y0 + z.ziel + pn.zh / 2; for (let k = 0; k < 40; k++) Rang.funken.push({ x: pn.x + rnd(pn.w), y: ry, vx: rnd(-60, 60), vy: rnd(-90, -10), l: rnd(.4, .9), c: [P.gelb, '#ffffff', P.cyan, P.orange][k % 4] }); }
      rangToast(platz === 1 ? 'PLATZ 1! DU FÜHRST!' : vorbei ? vorbei.name.toUpperCase() + ' ÜBERHOLT! PLATZ ' + platz : 'PLATZ ' + platz);
      [660, 880, 1320].forEach((f, i) => Snd.ton(f, .09, 'square', .06, null, i * .06));
    }
    Rang.letzterPlatz = platz;
  } else Rang.letzterPlatz = 0;
  if (Rang.toast) { Rang.toast.t += dt; if (Rang.toast.t > 2.3) Rang.toast = null; }
  for (let i = Rang.funken.length - 1; i >= 0; i--) { const f = Rang.funken[i]; f.vy += 200 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.l -= dt; if (f.l <= 0) Rang.funken.splice(i, 1); }
}
function lkwIcon(x, y) { R(x, y, 5, 3, P.kalk); R(x, y + 1, 5, 1, P.blau); R(x + 5, y + 1, 2, 2, P.blau); R(x + 1, y + 3, 1, 1, '#000'); R(x + 5, y + 3, 1, 1, '#000'); }
function zeichneRang() {
  const pn = rangPanel(), hoch = istHoch();
  R(pn.x - 1, pn.y - 1, pn.w + 2, pn.h + 2, '#000'); R(pn.x, pn.y, pn.w, pn.h, P.nacht); R(pn.x, pn.y, pn.w, 2, P.gelb);
  R(pn.x + 2, pn.y + pn.h, pn.w, 2, 'rgba(0,0,0,.35)');
  if (hoch) T('BESTENLISTE', pn.x + 4, pn.y + 4, P.gelb);
  else { T('BESTEN-', pn.x + pn.w / 2, pn.y + 5, P.gelb, 1, 'c'); T('LISTE', pn.x + pn.w / 2, pn.y + 12, P.gelb, 1, 'c'); }
  if (istOnline()) { const an = !onlineFehler; R(pn.x + pn.w - 7, pn.y + 4, 4, 4, an ? (Math.floor(S.zeit * 2) % 2 ? P.gruenH : P.gruen) : P.rot); }
  const zeilen = [...Rang.zeilen.values()].sort((a, b) => (a.e.live ? 1 : 0) - (b.e.live ? 1 : 0));
  if (!zeilen.length) {
    const cx = pn.x + pn.w / 2;
    if (hoch) T('NOCH LEER! SEI DIE ODER DER ERSTE!', cx, pn.y + 26, P.cyanH, 1, 'c');
    else { T('NOCH', cx, pn.y + 60, P.cyanH, 1, 'c'); T('LEER!', cx, pn.y + 68, P.cyanH, 1, 'c'); T('SEI DIE', cx, pn.y + 84, P.kalk, 1, 'c'); T('ODER DER', cx, pn.y + 92, P.kalk, 1, 'c'); T('ERSTE!', cx, pn.y + 100, P.gelb, 1, 'c'); }
  }
  g.save(); g.beginPath(); g.rect(pn.x, pn.y + pn.y0 - 2, pn.w, pn.h - pn.y0 + 1); g.clip();
  for (const z of zeilen) {
    const e = z.e, live = !!e.live, ry = Math.round(pn.y + pn.y0 + z.y), rx = Math.round(pn.x + 2 - (1 - z.ein) * 30), rw = pn.w - 4, rh = pn.zh - 2;
    if (live) { const an = Math.floor(S.zeit * 4) % 2; R(rx - 1, ry - 1, rw + 2, rh + 2, an ? P.gelb : P.orange); }
    R(rx, ry, rw, rh, live ? '#0b4c8c' : P.nacht2);
    if (live) dither(rx, ry, rw, rh, '#1a78c4', .25);
    if (z.blitz > 0) g.drawImage(ditherBild(rw, rh, '#ffffff', z.blitz * .8), rx, ry);
    const medaille = [null, ['#ffd21f', '#c98a00', '#5a3d00'], ['#d6dde2', '#93a1ab', '#3a4650'], ['#d9925a', '#a3612f', '#4a2610']][z.rang] || null;
    const bs = hoch ? 9 : 11, by = ry + Math.round((rh - bs) / 2);
    if (medaille) { R(rx + 2, by, bs, bs, medaille[1]); R(rx + 2, by, bs - 1, bs - 1, medaille[0]); T(z.rang, rx + 2 + bs / 2, by + Math.round((bs - 5) / 2), medaille[2], 1, 'c'); }
    else T(z.rang > 99 ? '99+' : z.rang, rx + 2 + bs / 2, by + Math.round((bs - 5) / 2), P.cyan, 1, 'c');
    const name = String(e.name).toUpperCase().slice(0, hoch ? 14 : 12), farbe = live ? P.gelb : P.kalk;
    const pkt = zahl(Math.round(z.anz));
    if (hoch) {
      T(name, rx + 15, ry + 4, farbe);
      T(pkt, rx + rw - 3, ry + 4, farbe, 1, 'r');
      const lx = rx + rw - 3 - textBreite(pkt) - 8 - Math.min(4, z.lkw) * 8;
      for (let k = 0; k < Math.min(4, z.lkw); k++) lkwIcon(lx + k * 8, ry + 4 - (k === Math.min(4, z.lkw) - 1 ? Math.round(z.lkwPop * 4) : 0));
    } else {
      g.drawImage(helm, rx + 15, ry + 5);
      T(name, rx + 29, ry + 3, farbe);
      T(pkt, rx + rw - 2, ry + 13, farbe, 1, 'r');
      const n = z.lkw || 0;
      if (n === 0) T('-', rx + 29, ry + 13, '#5d7a96');
      else if (n <= 3) for (let k = 0; k < n; k++) lkwIcon(rx + 29 + k * 8, ry + 14 - (k === n - 1 ? Math.round(z.lkwPop * 5) : 0));
      else { lkwIcon(rx + 29, ry + 14 - Math.round(z.lkwPop * 5)); T('×' + n, rx + 38, ry + 13, P.gelb); }
      if (live) { R(rx - 3, ry + 7, 2, 5, P.gelb); }
    }
  }
  g.restore();
  if (!hoch && Rang.abstand) { const a = Rang.abstand, cx = pn.x + pn.w / 2, by = pn.y + pn.h - 22, nah = a.d < 1000;
    R(pn.x + 2, by - 2, pn.w - 4, 20, nah && Math.floor(S.zeit * 4) % 2 ? '#5a3d00' : P.nacht2);
    T('BIS PLATZ ' + a.p, cx, by + 1, P.cyan, 1, 'c'); T('NOCH ' + zahl(a.d), cx, by + 9, nah ? P.gelb : P.kalk, 1, 'c'); }
  for (const f of Rang.funken) R(f.x, f.y, 1, 1, f.c);
  // Toast quer übers Bild
  if (Rang.toast) {
    const t = Rang.toast, k = t.t, rein = Math.min(1, k / .18), raus = k > 1.9 ? (k - 1.9) / .4 : 0;
    const bw = textBreite(t.s) + 16, y = hoch ? OY + 30 : 22, x = Math.round((W - bw) / 2 + (1 - rein) * -W + raus * W);
    R(x - 1, y - 1, bw + 2, 13, '#000'); R(x, y, bw, 11, t.farbe); for (let i = 0; i < bw; i += 6) R(x + i, y, 3, 1, '#000'); for (let i = 3; i < bw; i += 6) R(x + i, y + 10, 3, 1, '#000');
    T(t.s, x + bw / 2, y + 3, '#000', 1, 'c');
  }
}

/* ---------- Zusatzeffekte: Brocken, Funken, Druckringe, Fallspuren ---------- */
const brocken = [], funken = [], ringe = [], spuren = [];
function brockenNeu(x, y, vx, vy, c, gr = ri(2, 3)) { if (brocken.length > 260) brocken.shift(); brocken.push({ x, y, vx, vy, c, gr, w: rnd(0, 4), vw: rnd(-16, 16), ruhe: 0, l: rnd(2.5, 4) }); }
function funke(x, y, vx, vy, l = rnd(.25, .7)) { if (funken.length > 320) funken.shift(); funken.push({ x, y, vx, vy, l, l0: l }); }
function ring(x, y, v, l = .45, dicke = 1, farbe = '#ffffff') { if (ringe.length > 24) ringe.shift(); ringe.push({ x, y, r: 1, v, l, l0: l, dicke, farbe }); }
function effekteUpdate(dt) {
  for (let i = brocken.length - 1; i >= 0; i--) {
    const b = brocken[i]; b.vy += 430 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.w += b.vw * dt; b.l -= dt;
    const xi = Math.round(b.x), boden = (xi > HX0 && xi < HX1) ? HY - haufen[xi] : 318;
    if (b.y + b.gr >= boden && b.vy > 0) {
      b.y = boden - b.gr;
      if (b.vy > 45) { b.vy *= -.36; b.vx *= .7; b.vw *= -.6; if (Math.random() < .6) for (let k = 0; k < 3; k++) splitter(b.x + 1, b.y + b.gr - 1, rnd(-25, 25), rnd(-35, -10), P.kalkM, rnd(.15, .4)); }
      else { b.vy = 0; b.vx *= .85; b.vw *= .8; b.ruhe += dt; }
    }
    if (b.ruhe > .4 || b.l <= 0 || b.x < -12 || b.x > GW + 12) { if (b.ruhe > .4) staubLanden(b.x, b.gr * 1.4); brocken.splice(i, 1); }
  }
  for (let i = funken.length - 1; i >= 0; i--) { const f = funken[i]; f.vy += 140 * dt; f.vx *= 1 - 2.2 * dt; f.vy *= 1 - 1.2 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.l -= dt; if (f.l <= 0) funken.splice(i, 1); }
  for (let i = ringe.length - 1; i >= 0; i--) { const r = ringe[i]; r.r += r.v * dt; r.v *= 1 - 2.2 * dt; r.l -= dt; if (r.l <= 0) ringe.splice(i, 1); }
  for (let i = spuren.length - 1; i >= 0; i--) { spuren[i].t += dt; if (spuren[i].t > .28) spuren.splice(i, 1); }
}
function pixelKreis(cx, cy, r, farbe, dichte, dicke = 1) {
  g.fillStyle = farbe;
  for (let d = 0; d < dicke; d++) {
    const rr = r - d, n = Math.max(12, Math.round(rr * 6.4));
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr * .8); if (bay(x, y) < dichte) g.fillRect(x, y, 1, 1); }
  }
}
function zeichneEffekte() {
  for (const s of spuren) {
    const k = 1 - s.t / .28, h = s.y1 - s.y0; if (h <= 0) continue;
    for (let y = s.y0; y < s.y1; y++) { const d = k * ((y - s.y0) / h) * .9; for (let x = s.x + 1; x < s.x + CS - 1; x++) if (bay(x, y) < d) { g.fillStyle = d > .6 ? '#ffffff' : s.c; g.fillRect(x, y, 1, 1); } }
  }
  for (const r of ringe) pixelKreis(r.x, r.y, Math.round(r.r), r.farbe, (r.l / r.l0) * 1.1, r.dicke);
  for (const b of brocken) {
    const x = Math.round(b.x), y = Math.round(b.y), k = Math.floor(b.w) & 3;
    R(x, y, b.gr, b.gr, b.c);
    R(x + (k & 1) * (b.gr - 1), y + (k >> 1) * (b.gr - 1), 1, 1, hell(b.c, 1.25));
    R(x + (1 - (k & 1)) * (b.gr - 1), y + (1 - (k >> 1)) * (b.gr - 1), 1, 1, hell(b.c, .6));
  }
  for (const f of funken) {
    const k = f.l / f.l0, farbe = k > .65 ? '#fff6c0' : k > .35 ? P.gelb : P.orange;
    g.fillStyle = farbe;
    for (let s = 0; s < 3; s++) g.fillRect(Math.round(f.x - f.vx * .008 * s), Math.round(f.y - f.vy * .008 * s), 1, 1);
  }
}

/* ---------- Schwierigkeit: alle 30 Sekunden eine Tempostufe schneller ---------- */
const TEMPO_TAKT = 30;
const zeitTempo = () => 1 + Math.min(2.4, Math.floor(S.spielzeit / TEMPO_TAKT) * .16);
const tempoText = () => String(Math.round(TEMPO_FAKTOR * zeitTempo() * 10) / 10).replace('.', ',');
function schwerUpdate(dt) {
  fieberUpdate(dt);
  if (S.modus !== 'spiel') return;
  const stufe = Math.floor(S.spielzeit / TEMPO_TAKT);
  if (stufe > (S.tempoStufe || 0)) { S.tempoStufe = stufe; S.banner = { s: 'SCHNELLER!', sub: 'TEMPO ×' + tempoText() + ' · ' + schicht().name, t: 0 }; Snd.schneller(); S.tempoBlitz = 1; }
  const rest = TEMPO_TAKT - S.spielzeit % TEMPO_TAKT, vor = rest + dt;
  if (rest < 3 && Math.ceil(rest) !== Math.ceil(vor)) Snd.ton(523 + (3 - Math.ceil(rest)) * 130, .07, 'square', .05);
  if (hoechsteReihe() < VERSTECKT + 5) { S.herzT -= dt; if (S.herzT <= 0) { S.herzT = .8; Snd.ton(60, .1, 'sine', .4, 40); Snd.ton(55, .1, 'sine', .3, 38, .16); } }
  auftragUpdate(dt);
  // persönlicher Rekord geknackt?
  if (S.eigenRekord > 0 && !S.rekordGeknackt && S.punkte > S.eigenRekord) { S.rekordGeknackt = true; rangToast('NEUER PERSÖNLICHER REKORD!', P.gruenH); konfetti(BX + BW / 2, BY + 40, 70); Snd.auftrag(); }
}
/* Tageszeit: die Schicht läuft vom Morgen in die Nacht, passend zum Tempo */
const SCHICHTEN = [{ ab: 0, name: 'FRÜHSCHICHT' }, { ab: 120, name: 'MITTAG' }, { ab: 210, name: 'SPÄTSCHICHT' }, { ab: 300, name: 'NACHTSCHICHT' }];
const schicht = () => SCHICHTEN.filter(s => S.spielzeit >= s.ab).pop();
function tageszeit() { return clamp((S.demo ? 0 : S.spielzeit) / 330, 0, 1); }
function zeichneTageszeit() {
  const k = tageszeit(); if (k < .3) return;
  let f;
  if (k < .55) f = `rgba(255,150,40,${((k - .3) / .25 * .18).toFixed(3)})`;
  else if (k < .75) { const t = (k - .55) / .2; f = `rgba(${Math.round(255 - t * 130)},${Math.round(110 - t * 70)},${Math.round(60 + t * 30)},${(.18 + t * .2).toFixed(3)})`; }
  else { const t = Math.min(1, (k - .75) / .15); f = `rgba(12,22,${Math.round(70 - t * 20)},${(.38 + t * .2).toFixed(3)})`; }
  R(0, 0, W, H, f);
  if (k > .7) {
    const s = Math.min(1, (k - .7) / .15);
    for (let i = 0; i < 46; i++) { const x = Math.floor(hash(i, 1) * W), y = Math.floor(hash(i, 2) * (OY + 30)); if (hash(i, 3) < s && Math.sin(S.zeit * (1 + hash(i, 4) * 3) + i) > -.6) R(x, y, 1, 1, i % 7 ? '#ffffff' : P.cyanH); }
    // Mond
    const mx = OX + 40, my = OY + 9; g.globalAlpha = s; R(mx - 2, my - 3, 5, 7, '#fffbe6'); R(mx - 3, my - 2, 7, 5, '#fffbe6'); R(mx, my - 2, 3, 4, '#e7e1c6'); g.globalAlpha = 1;
    // Lichter im Werk
    const o = OX;
    if (Math.floor(S.zeit * 1.5) % 2) R(o + 227, OY + 1, 2, 2, P.rot);
    for (const [x, y] of [[202, 20], [206, 26], [214, 24], [226, 16], [226, 30], [190, 35]]) if (hash(x, y, Math.floor(S.zeit * .2)) > .2) R(o + x, OY + y, 1, 1, P.gelb);
  }
}
/* ---------- Kalkfieber: Multiplikator, der mit jeder Reihe steigt und langsam abkühlt ---------- */
const FIEBER_FARBE = [null, P.cyan, P.gruenH, P.gelb, P.orange, P.rot];
const fieberDauer = () => 11 - S.multi * 1.2;
const glut = [];
function fieberNachReihen(n) {
  const alt = S.multi;
  S.multi = Math.min(5, S.multi + (n >= 4 ? 2 : 1)); S.fieber = fieberDauer(); S.maxMulti = Math.max(S.maxMulti, S.multi);
  if (S.multi > alt) { Snd.fieber(S.multi); S.multiPop = 1; }
  if (S.multi === 5 && alt < 5) { S.banner = { s: 'KALKFIEBER!', sub: 'ALLE PUNKTE ×5', t: 0 }; S.shake = Math.max(S.shake, 4); konfetti(BX + BW / 2, BY + BH / 2, 60); }
  auftragMelden('fieber', S.multi, true);
}
function fieberUpdate(dt) {
  S.multiPop = Math.max(0, (S.multiPop || 0) - dt * 3); S.tempoBlitz = Math.max(0, (S.tempoBlitz || 0) - dt * 1.5); S.punkteBlitz = Math.max(0, (S.punkteBlitz || 0) - dt * 3);
  if (S.modus === 'spiel' && S.multi > 1 && !S.clear && !S.fall) {
    S.fieber -= dt;
    if (S.fieber <= 0) { S.multi = 1; S.fieber = 0; text('FIEBER WEG', BX + BW / 2, BY + 30, 1, P.cyanH, 1.2); Snd.ton(300, .25, 'triangle', .1, 120); }
  }
  if (S.grid && S.multi >= 3 && (S.modus === 'spiel' || S.demo)) { const rate = (S.multi - 2) * 14 * dt; for (let k = 0; k < rate || Math.random() < rate - k; k++) glut.push({ x: BX + rnd(BW), y: BBOT - rnd(4), vy: -rnd(18, 45), vx: rnd(-6, 6), l: rnd(1.2, 2.6) }); }
  for (let i = glut.length - 1; i >= 0; i--) { const p = glut[i]; p.x += (p.vx + Math.sin(S.zeit * 4 + i) * 6) * dt; p.y += p.vy * dt; p.l -= dt; if (p.l <= 0 || p.y < BY) glut.splice(i, 1); }
  if (glut.length > 200) glut.splice(0, glut.length - 200);
  for (let i = flieger.length - 1; i >= 0; i--) { const f = flieger[i]; f.t += dt * 1.5; if (f.t >= 1) { flieger.splice(i, 1); S.punkteBlitz = 1; Snd.ton(1400, .05, 'square', .04); } }
}
function zeichneGlut() {
  for (const p of glut) { const k = p.l; R(p.x, p.y, 1, 1, k > 1.6 ? '#fff2a8' : k > .8 ? P.gelb : P.orange); }
  if (S.multi >= 3) { // glühender Rahmen
    const an = (Math.sin(S.zeit * (S.multi * 2)) + 1) / 2, f = S.multi >= 5 ? (an > .5 ? P.rot : P.gelb) : (an > .5 ? P.orange : P.gelb);
    R(BX - 5, BY - 5, BW + 10, 1, f); R(BX - 5, BBOT + 4, BW + 10, 1, f); R(BX - 5, BY - 5, 1, BH + 10, f); R(BX + BW + 4, BY - 5, 1, BH + 10, f);
    if (S.multi >= 4) g.drawImage(ditherBild(BW, 30, f, .08 + an * .12), BX, BBOT - 30);
  }
}
/* Punkte fliegen ins Punktefeld */
const flieger = [];
function punkteFlug(pkt, x, y) { flieger.push({ s: '+' + zahl(pkt), x, y, t: 0 }); }
function zeichneFlieger() {
  for (const f of flieger) {
    const e = f.t * f.t * (3 - 2 * f.t), tx = 34, ty = 117;
    const x = f.x + (tx - f.x) * e, y = f.y + (ty - f.y) * e - Math.sin(f.t * Math.PI) * 30;
    T(f.s, x, y, f.t < .5 ? '#ffffff' : P.gelb, f.t < .3 ? 2 : 1, 'c', '#000');
  }
}
function konfetti(x, y, n) { for (let k = 0; k < n; k++) splitter(x + rnd(-30, 30), y + rnd(-6, 6), rnd(-110, 110), rnd(-220, -60), [P.gelb, P.cyan, P.rot, P.gruenH, '#ffffff', P.orange][k % 6], rnd(1.2, 2.2)); }

/* ---------- Aufträge: immer ein kleines Ziel vor Augen ---------- */
const AUFTRAEGE = {
  reihen: { txt: n => n + ' REIHEN ABBAUEN', ziel: k => 6 + k * 2 },
  doppel: { txt: n => n + '× 2+ REIHEN AUF EINMAL', ziel: k => 1 + Math.floor(k / 3) },
  kette:  { txt: n => 'KETTE ×' + n + ' SCHAFFEN', ziel: k => Math.min(5, 2 + Math.floor(k / 2)) },
  spreng: { txt: () => 'EINE SPRENGUNG (4 REIHEN)', ziel: () => 1 },
  lkw:    { txt: () => 'EINEN LKW VOLL MACHEN', ziel: () => 1 },
  fieber: { txt: n => 'FIEBER ×' + n + ' ERREICHEN', ziel: k => Math.min(5, 3 + Math.floor(k / 3)) }
};
function neuerAuftrag() {
  const typen = Object.keys(AUFTRAEGE).filter(t => !S.auftrag || t !== S.auftrag.typ);
  const typ = typen[Math.floor(Math.random() * typen.length)], k = S.auftraegeErledigt;
  const ziel = AUFTRAEGE[typ].ziel(k);
  S.auftrag = { typ, ziel, stand: 0, bel: 750 * (k + 1), t: 0, fertig: 0 };
}
function auftragMelden(typ, wert, absolut = false) {
  const a = S.auftrag; if (!a || a.typ !== typ || a.fertig || S.modus !== 'spiel') return;
  a.stand = absolut ? Math.max(a.stand, wert) : a.stand + wert; a.puls = 1;
  if (a.stand >= a.ziel) {
    a.stand = a.ziel; a.fertig = 1.6; S.auftraegeErledigt++;
    S.punkte += a.bel; punkteFlug(a.bel, BX + BW / 2, 34);
    S.banner = { s: 'AUFTRAG ERLEDIGT!', sub: '+' + zahl(a.bel) + ' PUNKTE · FIEBER +1', t: 0 };
    S.multi = Math.min(5, S.multi + 1); S.fieber = fieberDauer(); S.multiPop = 1;
    konfetti(BX + BW / 2, 40, 80); Snd.auftrag();
  }
}
function auftragUpdate(dt) {
  const a = S.auftrag; if (!a) { if (S.modus === 'spiel') neuerAuftrag(); return; }
  a.t += dt; a.puls = Math.max(0, (a.puls || 0) - dt * 3);
  if (a.fertig) { a.fertig -= dt; if (a.fertig <= 0) neuerAuftrag(); }
}
function zeichneAuftrag() {
  const a = S.auftrag; if (!a || S.demo) return;
  const x = BX - 4, y = 22, w = BW + 8, h = 20, ein = Math.min(1, a.t * 4), yy = Math.round(y - (1 - ein) * 26);
  R(x - 1, yy - 1, w + 2, h + 2, '#000'); R(x, yy, w, h, a.fertig ? P.gruen : P.nacht); R(x, yy, w, 1, a.fertig ? P.gruenH : P.gelb);
  if (a.puls > 0) g.drawImage(ditherBild(w, h, '#ffffff', a.puls * .5), x, yy);
  T(a.fertig ? 'ERLEDIGT!' : 'AUFTRAG', x + 3, yy + 3, a.fertig ? '#ffffff' : P.gelb);
  T('+' + zahl(a.bel), x + w - 3, yy + 3, a.fertig ? '#ffffff' : P.gelb, 1, 'r');
  T(AUFTRAEGE[a.typ].txt(a.ziel), x + 3, yy + 11, P.kalk);
  const fw = w - 6; R(x + 3, yy + h - 3, fw, 2, '#000'); R(x + 3, yy + h - 3, Math.round(fw * a.stand / a.ziel), 2, a.fertig ? '#ffffff' : P.cyan);
  if (!a.fertig && a.ziel > 1) T(a.stand + '/' + a.ziel, x + w - 3, yy + 11, P.cyanH, 1, 'r');
}

/* =========================================================================
   Karten (DOM): Titel, Sohle, Ende, Ausbildung, Bestenliste
   ========================================================================= */
const karte = document.getElementById('karte');
const knoepfe = document.getElementById('steuer');
function zeigeKarte(html, klasse = '') {
  karte.className = 'rahmen ' + klasse; karte.innerHTML = html; karte.scrollTop = 0;
  karte.querySelectorAll('[data-akt]').forEach(b => b.addEventListener('click', () => { Snd.init(); AKT[b.dataset.akt](b); }));
}
function versteckeKarte() { karte.className = 'rahmen versteckt'; karte.innerHTML = ''; }
const istTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const tastenHilfe = istTouch
  ? '<p class="fein">Wischen ← → schiebt, Tippen dreht, schnell nach unten wischen lässt fallen, nach oben wischen hält. Oder die Knöpfe unten.</p>'
  : '<p class="fein"><kbd>←</kbd><kbd>→</kbd> schieben · <kbd>↑</kbd>/<kbd>X</kbd> drehen · <kbd>Z</kbd> links drehen · <kbd>↓</kbd> schneller · <kbd>Leertaste</kbd> fallen lassen · <kbd>C</kbd> halten · <kbd>P</kbd> Pause · <kbd>M</kbd> Ton</p>';
const imPaket = /\/spiel2\//.test(location.pathname);

function titel() {
  S.modus = 'titel'; S.demo = true; S.bot = false; neuesSpiel(1); knoepfe.classList.add('versteckt');
  zeigeKarte(`
    <div class="logo"><span>KALK</span><span>STAPEL</span></div>
    <p class="unter">SPIEL 2 · SCHAEFER KALK</p>
    <p>Kalksteine fallen aus dem Steinbruch. Stapel sie zu vollen Reihen, dann zerbröseln sie zu <b>Kalkstaub</b>. Der läuft übers Band ins PCC-Silo und in den Lkw.</p>
    ${tastenHilfe}
    <div class="reihe"><button class="knopf gross" data-akt="start" data-enter>Schicht starten <span class="kbd">Enter</span></button></div>
    <div class="reihe klein"><button class="knopf zweit" data-akt="ausbildung">Ausbildung</button><button class="knopf zweit" data-akt="beste">Bestenliste</button><button class="knopf zweit" data-akt="ton">${Snd.an ? 'Ton an' : 'Ton aus'}</button></div>
    ${imPaket ? '<p class="fein"><a href="../spiel1/">← Spiel 1: Steh auf Kalk</a> · <a href="../">Alle Spiele</a></p>' : ''}
    <p class="hinweis">Inoffizieller Fan-Nachbau. Infos zur echten Ausbildung: <a href="${KARRIERE}" target="_blank" rel="noopener">schaeferkalk.de/karriere</a></p>`, 'titel');
}
function start(sohle = +(Q.get('sohle') || 1), direkt = false) {
  Snd.init(); S.demo = false; S.bot = Q.has('bot'); neuesSpiel(sohle); S.modus = 'karte'; S.name = '';
  if (S.bot) { S.name = 'Bot'; AKT.los(); return; }
  const info = sohleInfo(1), n = NPC[info.npc], letzter = (() => { try { return localStorage.getItem('kalkstapel_name') || ''; } catch (e) { return ''; } })();
  zeigeKarte(`
    <p class="unter">NEUE RUNDE</p>
    <div class="name"><label for="nm">Wer stapelt? Dein Name für die Bestenliste</label>
      <input id="nm" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(letzter)}" placeholder="Dein Name"></div>
    ${direkt ? '' : `<div class="npc"><img src="${portrait(info.npc).toDataURL()}" alt=""><div><b>${n.kopf}</b><p>${info.sagt}</p></div></div>
    <p class="fein">Alle 10 Reihen geht es eine Sohle tiefer und schneller. Vier Reihen auf einmal sind eine <b>Sprengung</b>. Jeder volle Lkw zählt extra in der Bestenliste.</p>`}
    <div class="reihe"><button class="knopf gross" data-akt="los" data-enter>Los geht’s <span class="kbd">Enter</span></button></div>`);
  const inp = karte.querySelector('#nm');
  setTimeout(() => { inp.focus(); inp.select(); }, 60);
}
function karteSohle() {
  S.modus = 'karte'; Taste.links = Taste.rechts = Taste.runter = false; Taste.richtung = 0;
  const info = sohleInfo(S.sohle), n = NPC[info.npc], b = beruf(info.beruf);
  zeigeKarte(`
    <p class="unter">SOHLE ${S.sohle} · ${info.titel.toUpperCase()}</p>
    <div class="npc"><img src="${portrait(info.npc).toDataURL()}" alt=""><div><b>${n.kopf}</b><p>${info.sagt}</p></div></div>
    <div class="fakt"><b>Wusstest Du?</b> ${info.fakt}</div>
    <p class="beruf">Passt zu: <a href="${b.url}" target="_blank" rel="noopener">${b.titel}</a> · ${b.dauer}</p>
    <div class="reihe"><button class="knopf gross" data-akt="weiter" data-enter>Weiter stapeln <span class="kbd">Enter</span></button></div>`);
}
function empfehlung() {
  const pkt = {
    industriemechanik: S.sprengungen * 3 + (S.reihen > 20 ? 1 : 0),
    anlagenfuehrer: S.maxCombo * 1.5 + (S.sohle >= 3 ? 2 : 0),
    labor: S.teile > 10 ? Math.max(0, 6 - S.loecherSumme / S.teile * 3) : 0,
    elektronik: S.drehZaehl / Math.max(1, S.teile) * 1.5 + S.haltZaehl * .3,
    kaufmann: S.lkwVoll * 3 + (S.tonnen > 12 ? 1 : 0)
  };
  const grund = {
    industriemechanik: 'Du sprengst gern im großen Stil: Vier Reihen auf einmal brauchen Planung und Geduld. Das passt zu jemandem, der Anlagen baut und instand hält.',
    anlagenfuehrer: 'Du hältst den Fluss am Laufen und reihst Treffer aneinander. Genau das braucht es, wenn man eine Anlage im Betrieb steuert.',
    labor: 'Du stapelst sauber und lässt kaum Löcher. So genau wird im Labor gemessen.',
    elektronik: 'Du drehst, hältst und tüftelst, bis es passt. Das ist die Denkweise für Steuerungen und Elektrik.',
    kaufmann: 'Bei Dir rollen die Lkw vom Hof. Ware verkaufen, planen und verschicken ist Dein Ding.'
  };
  const id = Object.keys(pkt).sort((a, b) => pkt[b] - pkt[a])[0];
  return { b: beruf(id), grund: grund[id] };
}
function karteEnde() {
  knoepfe.classList.add('versteckt');
  const { e: neu, platz } = S.bot ? { e: {}, platz: 0 } : eintragSpeichern();
  const e = empfehlung(), min = Math.floor(S.spielzeit / 60), sek = Math.floor(S.spielzeit % 60);
  zeigeKarte(`
    <p class="unter">SCHICHTENDE · ${esc(S.name).toUpperCase()}</p>
    <div class="gross-zahl">${zahl(S.punkte)}<small>Punkte · Platz ${platz} in der Bestenliste</small></div>
    <div class="werte">
      <span><b>${S.reihen}</b> Reihen</span><span><b>${S.sohle}</b> Sohle</span><span><b>${S.sprengungen}</b> Sprengungen</span>
      <span><b>${String(Math.round(S.tonnen * 10) / 10).replace('.', ',')} t</b> PCC</span><span class="lkw-wert"><b>${S.lkwVoll}</b> Lkw beladen</span><span><b>${min}:${String(sek).padStart(2, '0')}</b> Zeit</span>
    </div>
    ${(() => { if (!platz || platz <= 1) return platz === 1 ? '<div class="anreiz gold">PLATZ 1! Du führst die Bestenliste an.</div>' : ''; const vorne = alleEintraege()[platz - 2]; return vorne ? `<div class="anreiz">Nur <b>${zahl(vorne.punkte - S.punkte + 1)}</b> Punkte bis Platz ${platz - 1}!</div>` : ''; })()}
    <div class="werte klein3"><span><b>×${S.maxMulti}</b> max. Fieber</span><span><b>${S.auftraegeErledigt}</b> Aufträge</span><span><b>${schicht().name.toLowerCase().replace(/^./, c => c.toUpperCase())}</b> erreicht</span></div>
    ${bestenlisteHtml(neu.id, 6)}
    <div class="fakt"><b>Dein Match: ${e.b.titel}</b><br>${e.grund}<br><span class="fein">${e.b.kurz} Dauer: ${e.b.dauer}.</span><br><a href="${e.b.url}" target="_blank" rel="noopener">Mehr zur Ausbildung →</a></div>
    <div class="reihe"><button class="knopf gross" data-akt="nochmal" data-enter>Nochmal <span class="kbd">Enter</span></button><button class="knopf zweit" data-akt="menue">Menü</button></div>`);
  rangNeu();
}
const AKT = {
  start() { start(); },
  los() {
    const inp = karte.querySelector('#nm');
    if (inp) { S.name = (inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 12) || 'Azubi'; try { localStorage.setItem('kalkstapel_name', S.name); } catch (e) {} }
    if (!S.name) S.name = 'Azubi';
    { const eig = alleEintraege().filter(e => e.name.toLowerCase() === S.name.toLowerCase()); S.eigenRekord = eig.length ? eig[0].punkte : 0; }
    versteckeKarte(); S.modus = 'spiel'; rangNeu(); if (istTouch) knoepfe.classList.remove('versteckt'); layout(); },
  weiter() { versteckeKarte(); S.modus = 'spiel'; S.are = .5; S.banner = { s: 'SOHLE ' + S.sohle, sub: sohleInfo(S.sohle).name.toUpperCase() + ' · SCHNELLER!', t: 0 }; },
  nochmal() { start(1, true); },
  menue() { titel(); layout(); rangNeu(); },
  ton(b) { tonUmschalten(); if (b) b.textContent = Snd.an ? 'Ton an' : 'Ton aus'; },
  ausbildung() {
    zeigeKarte(`<p class="unter">AUSBILDUNG BEI SCHAEFER KALK</p>
      <p class="fein">In Hahnstätten wird aus Kalkstein Branntkalk, Kalkhydrat und PCC. Diese Berufe kannst Du dort lernen:</p>
      <div class="berufe">${BERUFE.map(b => `<a class="beruf-k" href="${b.url}" target="_blank" rel="noopener"><b>${b.titel}</b><small>${b.dauer}</small><span>${b.kurz}</span></a>`).join('')}</div>
      <p class="hinweis">Inoffizieller Fan-Nachbau. Aktuelle Stellen und Bewerbung: <a href="${KARRIERE}" target="_blank" rel="noopener">schaeferkalk.de/karriere</a></p>
      <div class="reihe"><button class="knopf" data-akt="menue" data-enter>Zurück</button></div>`, 'breit');
  },
  beste() { zeigeKarte(`<p class="unter">BESTENLISTE</p>${bestenlisteHtml()}<div class="reihe"><button class="knopf" data-akt="menue" data-enter>Zurück</button></div>`); },
  fortsetzen() { weiter(); }
};
function pause() {
  if (S.modus !== 'spiel') return; S.modus = 'pause'; Taste.links = Taste.rechts = Taste.runter = false; Taste.richtung = 0;
  zeigeKarte(`<p class="unter">PAUSE</p>${tastenHilfe}<div class="reihe"><button class="knopf gross" data-akt="fortsetzen" data-enter>Weiter <span class="kbd">Enter</span></button><button class="knopf zweit" data-akt="menue">Schicht beenden</button></div>`);
}
function weiter() { versteckeKarte(); S.modus = 'spiel'; }
function tonUmschalten() { Snd.an = !Snd.an; Snd.setze(); try { localStorage.setItem('kalkstapel_ton', Snd.an ? '1' : '0'); } catch (e) {} tonKnopf.textContent = Snd.an ? '♪' : '×'; }
const tonKnopf = document.getElementById('tonBtn');
tonKnopf.addEventListener('click', () => { Snd.init(); tonUmschalten(); });
document.getElementById('pauseBtn').addEventListener('click', () => { Snd.init(); if (S.modus === 'spiel') pause(); else if (S.modus === 'pause') weiter(); });
try { if (localStorage.getItem('kalkstapel_ton') === '0') { Snd.an = false; tonKnopf.textContent = '×'; } } catch (e) {}

/* =========================================================================
   Layout und Hauptschleife
   ========================================================================= */
let cssScale = 1;
function buehne(hoch) {
  const nW = hoch ? 240 : 332, nH = hoch ? 380 : 320;
  if (nW === W && nH === H) return;
  W = nW; H = nH; OX = hoch ? 0 : 92; OY = hoch ? 60 : 0;
  buf.width = W; buf.height = H; g.imageSmoothingEnabled = false; hintergrund = null; rangNeu(); pixelFaktor = 0;
}
function layout() {
  const vw = innerWidth, vh = innerHeight;
  const hoch = vh >= vw;
  document.body.classList.toggle('hoch', hoch); document.body.classList.toggle('quer', !hoch);
  buehne(hoch && vw < 760);
  const knopfH = istTouch && hoch ? 150 : 0, obenRand = istTouch && hoch ? 50 : 0;
  let aw = vw - 8, ah = vh - knopfH - obenRand - 8;
  if (istTouch && !hoch) aw = vw - 300;
  let s = Math.min(aw / W, ah / H); s = s >= 1 ? Math.floor(s * 10) / 10 : Math.floor(s * 20) / 20;
  cssScale = s;
  const cw = Math.round(W * s), ch = Math.round(H * s);
  const k = Math.max(1, Math.ceil(s * (devicePixelRatio || 1) - .01));
  if (k !== pixelFaktor || cv.width !== W * k) { pixelFaktor = k; cv.width = W * k; cv.height = H * k; }
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  cv.style.left = Math.round((vw - cw) / 2) + 'px';
  cv.style.top = Math.round(obenRand + 4 + Math.max(0, (ah - ch) / 2)) + 'px';
}
addEventListener('resize', layout);
let letzte = performance.now();
const TEMPO = +(Q.get('tempo') || 1);
function schleife(now) {
  const dt = Math.min(.05, (now - letzte) / 1000); letzte = now;
  for (let i = 0; i < TEMPO; i++) update(dt);
  if (S.modus === 'spiel' || S.demo) Snd.musikTick(112 + zeitTempo() * 14 + Math.min(S.sohle, 12) * 2 + (S.multi >= 5 ? 18 : 0));
  zeichne(); rangUpdate(dt);
  anzeigeCtx.imageSmoothingEnabled = false; anzeigeCtx.drawImage(buf, 0, 0, cv.width, cv.height);
  requestAnimationFrame(schleife);
}
layout(); titel();
if (Q.has('bot') || Q.has('start')) start();
requestAnimationFrame(schleife);
window.__ks = { S, start, AKT, karteSohle, Sp, wolken, haufen, layout, Anl, bandLast };
