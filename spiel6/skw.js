/* =========================================================================
   SKW-SCHICHT · Muldenkipper im Steinbruch (VR + Bildschirm)
   - Kabine in Ich-Perspektive, Lenkrad und Fahrhebel per Handtracking
   - Fahrphysik: Fahrradmodell, Motorleistung, Steigung, Rollwiderstand, Masse mit Ladung
   - Federung: 4 Räder tasten Bodenwellen ab, Aufbau mit Feder-Dämpfer (Hub, Nicken, Wanken)
   - Schicht: runter zum Bagger, beladen, rauf zum Brecher, rückwärts ran, kippen
   ========================================================================= */
import * as THREE from 'three';

const $ = s => document.querySelector(s);
const PIXEL = '"Press Start 2P", monospace', TEXT = '"Jersey 15", system-ui, sans-serif';
const G = 9.81, SCHICHT = 900;

/* ---------- Grundgerüst ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xd7e6ef); scene.fog = new THREE.Fog(0xd3e2ec, 320, 2100);
const kamera = new THREE.PerspectiveCamera(78, innerWidth / innerHeight, .03, 4200);
addEventListener('resize', () => { kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
const himmelsLicht = new THREE.HemisphereLight(0xe4f0ff, 0x8f8370, 1.15); scene.add(himmelsLicht);
const sonne = new THREE.DirectionalLight(0xfff0da, 2.1); sonne.position.set(-150, 220, 90); scene.add(sonne, sonne.target);
sonne.shadow.mapSize.set(2048, 2048); Object.assign(sonne.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 500 }); sonne.shadow.bias = -.0006; sonne.shadow.normalBias = .05;

const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
function box(w, h, d, m, x, y, z, p) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? mat(m) : m); b.position.set(x, y, z); if (p) p.add(b); return b; }
function zyl(r, h, m, x, y, z, p, seg = 16, r2) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, seg), typeof m === 'number' ? mat(m) : m); c.position.set(x, y, z); if (p) p.add(c); return c; }
function gruppe(x = 0, y = 0, z = 0, p) { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; }
function canvasTex(w, h, mal, wdh) { const c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (wdh) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...wdh); } t.anisotropy = 4; return t; }
function panel(b, h, px) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / b); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); return { m, c, g: c.getContext('2d'), t, w: c.width, h: c.height, auf() { t.needsUpdate = true; } }; }
// Statische Teile gleicher Farbe zu einem Mesh zusammenfassen (weniger Draw-Calls für die Quest)
function zusammenfassen(wurzel, ausser = new Set()) {
  wurzel.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(wurzel.matrixWorld).invert(), gruppen = new Map(), weg = [];
  wurzel.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || m === wurzel || m.children.length) return;
    for (let p = m; p && p !== wurzel; p = p.parent) if (ausser.has(p)) return;
    const ma = m.material; if (Array.isArray(ma) || (ma.type !== 'MeshLambertMaterial' && ma.type !== 'MeshPhongMaterial') || (ma.map && !ma.userData.teilbar) || ma.transparent || ma.vertexColors || ma.emissive.getHex() !== 0 || !m.visible || !m.geometry.attributes.uv && ma.map) return;
    const key = ma.map || ma.type === 'MeshPhongMaterial' ? ma.uuid : ma.color.getHex() + '|' + (ma.flatShading ? 1 : 0), geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); if (!gruppen.has(key)) gruppen.set(key, { ma, geos: [] }); gruppen.get(key).geos.push(geo); weg.push(m);
  });
  for (const m of weg) m.parent.remove(m);
  const neu = []; for (const { ma, geos } of gruppen.values()) { let n = 0; for (const g of geos) n += g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = ma.map ? new Float32Array(n * 2) : null; let o = 0; for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const mm = new THREE.Mesh(geo, ma); wurzel.add(mm); neu.push(mm); }
  return neu;
}
const hash = (x, y) => { let h = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }; // 0 … <1
function rausch(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, s = t => t * t * (3 - 2 * t); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf); }

/* =========================================================================
   STEINBRUCH nach dem Luftbild (Hahnstätten, vereinfacht und verkleinert):
   vieleckige Grube mit 6 Sohlen, Rampe von der Brecher-Ebene im Nordosten
   an Nord- und Westwand hinab, Kalkwerk im Osten, Aarstraße im Norden,
   Felder, Waldgürtel, Absetzteich und Solarpark im Süden
   Koordinaten: x = Osten, z = Süden (Bildpixel des Luftbilds -> Meter)
   ========================================================================= */
const MPX = .55, BILD_C = [1120, 625];
const bild = (px, py) => ({ x: (px - BILD_C[0]) * MPX, z: (py - BILD_C[1]) * MPX });
const H_STUFE = 9, STUFEN = 6, W_WAND = 4.5, SOHLE = -H_STUFE * STUFEN, BAHN = 9, GEFAELLE = .1;
// Oberkante der Grube (aus dem Luftbild abgegriffen)
const RAND_PX = [[760, 262], [900, 238], [1050, 235], [1200, 245], [1330, 265], [1420, 320], [1466, 400], [1476, 500], [1462, 620], [1442, 720], [1420, 830], [1396, 920], [1330, 986], [1200, 1008], [1050, 1006], [950, 988], [862, 940], [802, 850], [772, 700], [762, 550], [754, 400]];
const RAND_N = 720, RAND_R = new Float32Array(RAND_N);
(function randBerechnen() {
  const P = RAND_PX.map(p => bild(p[0], p[1])), roh = new Float32Array(RAND_N);
  for (let i = 0; i < RAND_N; i++) {
    const a = i / RAND_N * Math.PI * 2 - Math.PI, dx = Math.cos(a), dz = Math.sin(a); let best = 1e9;
    for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], ex = q.x - p.x, ez = q.z - p.z, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const t = (p.x * ez - p.z * ex) / den, s = (p.x * dz - p.z * dx) / den; if (t > 0 && s >= 0 && s <= 1) best = Math.min(best, t); }
    roh[i] = best;
  }
  for (let i = 0; i < RAND_N; i++) { let s = 0; for (let k = -13; k <= 13; k++) s += roh[(i + k + RAND_N) % RAND_N]; RAND_R[i] = s / 27; }
})();
function randR(th) { let f = (th + Math.PI) / (Math.PI * 2) * RAND_N; f = ((f % RAND_N) + RAND_N) % RAND_N; const i = Math.floor(f), t = f - i; return RAND_R[i] * (1 - t) + RAND_R[(i + 1) % RAND_N] * t; }
const stufeZ = th => randR(th) * .58 / STUFEN; // Breite einer Stufe (Wand + Berme), Sohle bleibt 42 % des Radius
function grubenU(x, z) { const th = Math.atan2(z, x); return { u: randR(th) - Math.hypot(x, z), Z: stufeZ(th), th }; }
// Teiche auf der Sohle (grünes Grundwasser wie im Luftbild) und draußen
const TEICHE = [{ ...bild(1175, 575), rx: 15, rz: 9 }, { ...bild(1192, 712), rx: 10, rz: 12 }];
const TEICHE_AUSSEN = [{ ...bild(1098, 1285), rx: 30, rz: 68, farbe: 0x9fdede }, { ...bild(1482, 925), rx: 15, rz: 17, farbe: 0x2fb4ac }];
const teichE = (t, x, z, plus = 0) => ((x - t.x) / (t.rx + plus)) ** 2 + ((z - t.z) / (t.rz + plus)) ** 2;
const imTeich = (x, z, plus = 0) => TEICHE.some(t => teichE(t, x, z, plus) < 1);
// Brecher-Ebene (Plateau) am Nordostrand, dort steht auch die Werkstatt
const PLATEAU = { x0: 165, x1: 250, z0: -178, z1: -60 };
const imPlateau = (x, z) => x > PLATEAU.x0 && x < PLATEAU.x1 && z > PLATEAU.z0 && z < PLATEAU.z1;
const aufSohle = (x, z) => { const g = grubenU(x, z); return g.u > g.Z * STUFEN + 3 && !imTeich(x, z, 3); };
function bodenwelle(x, z) { return (rausch(x * .21, z * .21) - .5) * .16 + (rausch(x * .055 + 9, z * .055) - .5) * .35 + Math.max(0, .5 - rausch(x * .6, z * .6)) * -.09; }
// natürliche Geländehöhe ohne Rampe und Plateau
function grube(x, z) {
  const g = grubenU(x, z), u = g.u;
  if (u <= 0) {
    const d = -u; let nahTeich = 1; for (const t of TEICHE_AUSSEN) nahTeich = Math.min(nahTeich, Math.max(0, (Math.sqrt(teichE(t, x, z)) - 1) * 1.2));
    const huegel = (rausch(x * .006 + 3, z * .006) - .5) * 14 * Math.min(1, Math.max(0, (Math.hypot(x, z) - 680) / 260)) * Math.min(1, nahTeich);
    const wall = d < 9 ? Math.max(0, 1 - Math.abs(d - 5) / 2.6) * 1.3 : 0; // Sicherheitswall an der Bruchkante
    return huegel + wall + (rausch(x * .05, z * .05) - .5) * .25 * Math.min(1, d / 40);
  }
  const k = Math.floor(u / g.Z);
  if (k >= STUFEN) { let y = SOHLE + (rausch(x * .05, z * .05) - .5) * .5; for (const t of TEICHE) { const e = teichE(t, x, z); if (e < 1.8) y -= 1.6 * (1 - Math.min(1, Math.max(0, (e - .5) / 1.3))); } return y; }
  const f = (u - k * g.Z) / W_WAND, s = f >= 1 ? 1 : f * f * (3 - 2 * f);
  const rau = f < 1.25 ? (rausch(x * .23, z * .23) - .5) * 1.8 + (rausch(x * .9, z * .9) - .5) * .5 : (rausch(x * .09, z * .09) - .5) * .5;
  return -(k * H_STUFE + H_STUFE * s) + rau;
}
// Rampe: vom Plateau an der Bruchkante entlang (Nord- und Westwand), 10 % Gefälle bis zur Sohle
const RAMPE = []; // Mittellinie: {x, z, y}
(function rampeBauen() {
  const P0 = { x: 182, z: -138 }, P1 = { x: 172, z: -160 };
  RAMPE.push({ ...P0, y: 0 }, { ...P1, y: 0 });
  let th = Math.atan2(P1.z, P1.x), s = 0, prev = P1, tiefe = 0;
  for (let n = 0; n < 4000 && tiefe < -SOHLE; n++) {
    th -= .004;
    const u = Math.max(3, tiefe / H_STUFE * stufeZ(th) + 3), r = randR(th) - u, p = { x: r * Math.cos(th), z: r * Math.sin(th) };
    s += Math.hypot(p.x - prev.x, p.z - prev.z); prev = p;
    tiefe = Math.min(-SOHLE, Math.max(0, (s - 20) * GEFAELLE));
    if (n % 15 === 0 || tiefe >= -SOHLE) RAMPE.push({ x: p.x, z: p.z, y: -tiefe });
  }
  const e = RAMPE[RAMPE.length - 1], l = Math.hypot(e.x, e.z), rx = -e.x / l, rz = -e.z / l;
  RAMPE.push({ x: e.x + rx * 18, z: e.z + rz * 18, y: SOHLE }, { x: e.x + rx * 36, z: e.z + rz * 36, y: SOHLE });
})();
function naechsterRampenpunkt(x, z) {
  let best = { d: 1e9, y: 0, t: 0, i: 0 };
  for (let i = 0; i < RAMPE.length - 1; i++) { const a = RAMPE[i], b = RAMPE[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz; let t = ((x - a.x) * dx + (z - a.z) * dz) / l2; t = Math.max(0, Math.min(1, t)); const px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(x - px, z - pz); if (d < best.d) best = { d, y: a.y + (b.y - a.y) * t, i, t }; }
  return best;
}
const LOECHER = []; // Schlaglöcher und Querrinnen auf der Rampe
for (let i = 0; i < 22; i++) { const k = RAMPE[3 + Math.floor(i * (RAMPE.length - 6) / 22)]; if (k) LOECHER.push({ x: k.x + (hash(i, 9) - .5) * 9, z: k.z + (hash(i, 8) - .5) * 9, r: 1.3 + hash(i, 7) * 1.2, t: .14 + hash(i, 6) * .14 }); }
function plateauRand(x, z) { // Sicherheitswall am Plateaurand, wo es in die Grube runtergeht
  const e = Math.min(x - PLATEAU.x0, PLATEAU.z1 - z, z - PLATEAU.z0, PLATEAU.x1 - x); if (e > 3.6) return 0;
  const ox = x - PLATEAU.x0 < 3.6 ? PLATEAU.x0 - 3 : PLATEAU.x1 - x < 3.6 ? PLATEAU.x1 + 3 : x, oz = PLATEAU.z1 - z < 3.6 ? PLATEAU.z1 + 3 : z - PLATEAU.z0 < 3.6 ? PLATEAU.z0 - 3 : z;
  return grube(ox, oz) < -1.5 ? Math.max(0, 1 - Math.abs(e - 1.8) / 1.8) * 1.5 : 0;
}
function hoehe(x, z) {
  const rp = naechsterRampenpunkt(x, z), pl = imPlateau(x, z);
  let y = pl ? bodenwelle(x, z) * .6 + plateauRand(x, z) : grube(x, z);
  if (rp.d < BAHN) y = rp.y + bodenwelle(x, z);
  else if (rp.d < BAHN + 3.4) { const b = Math.max(0, 1 - Math.abs(rp.d - (BAHN + 1.7)) / 1.7); y = rp.y + (pl || aufSohle(x, z) ? 0 : b * 1.7); }
  else if (rp.d < BAHN + 22 && !pl) { const k = (rp.d - BAHN - 3.4) / 18.6, s = k * k * (3 - 2 * k); y = rp.y + (y - rp.y) * s; }
  if (Math.abs(x - KIPPSTELLE.x) < 7.5 && z > KIPPSTELLE.z && z < KIPPSTELLE.z + 9.5) return -5.1;
  for (const l of LOECHER) { const d = Math.hypot(x - l.x, z - l.z); if (d < l.r) y -= l.t * (1 + Math.cos(d / l.r * Math.PI)) / 2; }
  return y;
}
const plateauFahrbar = (x, z) => x > PLATEAU.x0 + 3.2 && x < PLATEAU.x1 - 3.2 && z > PLATEAU.z0 + 3.2 && z < PLATEAU.z1 - 3.2;
function befahrbar(x, z) { if (naechsterRampenpunkt(x, z).d < BAHN + .6 || plateauFahrbar(x, z) || aufSohle(x, z)) return true; if (Math.abs(x) > 900 || Math.abs(z) > 900 || grubenU(x, z).u > -6) return false; return aufFahrweg(x, z) || imWerkshof(x, z); }

/* ---------- Bodentextur: Luftbild-Layout gemalt (Felder, Wald, Straßen, Werk) ---------- */
const WELT = { x0: -1100, z0: -1050, g: 2200 }, BT = 2048, BK = BT / WELT.g;
const zuBT = p => [(p.x - WELT.x0) * BK, (p.z - WELT.z0) * BK];
const bpx = (px, py) => zuBT(bild(px, py));
function polyPx(g, pts, farbe) { g.beginPath(); pts.forEach((p, i) => { const [a, b] = bpx(p[0], p[1]); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fillStyle = farbe; g.fill(); }
function linePx(g, pts, farbe, breiteM) { g.beginPath(); pts.forEach((p, i) => { const [a, b] = bpx(p[0], p[1]); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.strokeStyle = farbe; g.lineWidth = breiteM * BK; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
const WALD_PX = [
  [[700, 235], [748, 235], [752, 560], [770, 760], [800, 880], [850, 950], [800, 1000], [742, 900], [716, 620]],
  [[805, 1000], [900, 1005], [1000, 1030], [1150, 1040], [1300, 1020], [1420, 960], [1470, 990], [1560, 1040], [1700, 1060], [1800, 1110], [1780, 1190], [1600, 1175], [1440, 1150], [1300, 1180], [1215, 1250], [1180, 1160], [1040, 1130], [930, 1150], [860, 1110]],
  [[1215, 1250], [1300, 1190], [1450, 1170], [1640, 1200], [1820, 1230], [2050, 1310], [2000, 1420], [1900, 1596], [1760, 1596], [1760, 1330], [1340, 1320], [1260, 1400], [1225, 1520], [1180, 1596], [1150, 1596], [1180, 1430]],
  [[1540, 40], [1630, 40], [1720, 220], [1880, 420], [1990, 520], [1960, 560], [1840, 470], [1660, 300], [1580, 180]],
  [[1690, 860], [1800, 830], [1960, 960], [1920, 1060], [1760, 1010]],
  [[2080, 980], [2297, 1080], [2297, 1300], [2150, 1240]],
  [[0, 1180], [60, 1170], [70, 1596], [0, 1596]]
];
const FELDER_PX = [
  [[0, 300], [115, 285], [120, 800], [0, 805], '#c3c65c'], [[118, 235], [320, 215], [322, 455], [120, 460], '#cfd062'], [[120, 462], [320, 458], [326, 700], [122, 705], '#bcc75a'],
  [[325, 212], [500, 205], [505, 800], [330, 800], '#2f4c2b'], [[505, 205], [700, 200], [705, 600], [508, 605], '#a9bb63'], [[508, 608], [705, 605], [712, 958], [515, 955], '#b4b06c'],
  [[100, 805], [330, 805], [332, 975], [96, 978], '#d4cf62'], [[333, 805], [505, 805], [512, 965], [335, 968], '#c8b388'], [[90, 982], [322, 980], [320, 1205], [88, 1210], '#d0cc58'],
  [[325, 980], [462, 975], [466, 1200], [328, 1202], '#2e4a2c'], [[466, 975], [545, 972], [548, 1198], [470, 1200], '#c9b68d'], [[548, 965], [712, 962], [722, 1200], [552, 1198], '#c8b68e'],
  [[40, 1225], [250, 1222], [250, 1596], [40, 1596], '#2f4b2c'], [[252, 1222], [340, 1222], [342, 1596], [252, 1596], '#b6c45e'], [[342, 1290], [462, 1288], [465, 1596], [345, 1596], '#cbc95a'], [[465, 1225], [740, 1222], [745, 1596], [468, 1596], '#335030'],
  [[792, 1002], [890, 1005], [905, 1385], [800, 1390], '#cdb58e'], [[742, 0], [1000, 0], [1000, 200], [745, 190], '#33502f'], [[1002, 0], [1400, 0], [1410, 225], [1005, 200], '#d3cd4f'],
  [[1400, 0], [1550, 0], [1560, 200], [1412, 225], '#5d8c3f'], [[1700, 220], [2297, 260], [2297, 470], [1900, 420], '#48723a'], [[1800, 460], [2100, 470], [2297, 520], [2297, 760], [1950, 700], '#6d9a46'],
  [[1900, 760], [2297, 800], [2297, 1000], [2080, 970], '#5f8c40'], [[2100, 30], [2297, 30], [2297, 240], [2150, 230], '#2f4a2c'], [[1900, 0], [2100, 0], [2090, 230], [1750, 210], '#7ea04a'],
  [[0, 0], [740, 0], [740, 180], [330, 195], [0, 290], '#86a650']
];
const AARSTRASSE_PX = [[0, 318], [330, 192], [700, 185], [1000, 203], [1300, 225], [1460, 262], [1620, 320], [1770, 440], [1850, 600], [1900, 760], [2020, 880], [2297, 1010]];
const STRASSEN_PX = [AARSTRASSE_PX, [[705, 190], [722, 600], [752, 1000], [780, 1596]], [[2297, 1040], [2060, 1240], [1950, 1596]], [[1680, 360], [1700, 120], [1760, 0]]];
const WERKSWEGE_PX = [[[712, 296], [748, 300]], [[748, 300], [758, 600], [780, 860], [880, 1060], [1000, 1110], [1100, 1135], [1160, 1150]], [[1160, 1150], [1350, 1110], [1520, 1070], [1680, 1000], [1730, 900]], [[1480, 340], [1500, 600], [1480, 860], [1430, 1000]]];
const SOLAR = { a: bild(1350, 1335), b: bild(1755, 1596) };
const WERKSHOF_PX = [[1478, 330], [1560, 300], [1640, 440], [1760, 690], [1760, 860], [1700, 1000], [1600, 1030], [1480, 1000], [1440, 860], [1470, 600]];
const WERKSTRASSE_PX = [[1500, 360], [1560, 470], [1600, 600], [1620, 720], [1612, 860], [1582, 990]], TOR_PX = [[1612, 650], [1760, 668], [1852, 640]];
const WERKSHOF_W = WERKSHOF_PX.map(p => { const q = bild(p[0], p[1]); return [q.x, q.z]; });
const FAHRWEGE = [[AARSTRASSE_PX, 6.5], [WERKSTRASSE_PX, 7], [TOR_PX, 7], [[[705, 190], [722, 600], [752, 1000], [780, 1596]], 6], ...WERKSWEGE_PX.map(w => [w, 6])].map(([pts, hb]) => ({ hb, pts: pts.map(p => bild(p[0], p[1])) }));
function aufFahrweg(x, z) { for (const w of FAHRWEGE) for (let i = 0; i < w.pts.length - 1; i++) { const a = w.pts[i], b = w.pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz; let t = ((x - a.x) * dx + (z - a.z) * dz) / l2; t = Math.max(0, Math.min(1, t)); if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < w.hb) return true; } return false; }
function aufAsphalt(x, z) { for (const w of [FAHRWEGE[0], FAHRWEGE[3]]) for (let i = 0; i < w.pts.length - 1; i++) { const a = w.pts[i], b = w.pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz; let t = ((x - a.x) * dx + (z - a.z) * dz) / l2; t = Math.max(0, Math.min(1, t)); if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < 6) return true; } return false; }
function imWerkshof(x, z) { let r = false; const P = WERKSHOF_W; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r; } return r; }
const RECHTECKE = [], KREISE = []; // feste Hindernisse: Gebäude (gedrehte Rechtecke) und Rundes (Öfen, Silos, Halden)
function rechteck(x, z, b, t, dreh) { RECHTECKE.push({ x, z, hb: b / 2 + .2, ht: t / 2 + .2, c: Math.cos(dreh), s: Math.sin(dreh) }); }
function inRechteck(px, pz) { for (const R of RECHTECKE) { const dx = px - R.x, dz = pz - R.z, lx = dx * R.c - dz * R.s, lz = dx * R.s + dz * R.c; if (Math.abs(lx) < R.hb && Math.abs(lz) < R.ht) return true; } return false; }
function bodenMalen(g) {
  const W = BT;
  // Umland: zufällige Felderstreifen
  g.fillStyle = '#7d9c52'; g.fillRect(0, 0, W, W);
  const pal = ['#cfcb5a', '#6f9a45', '#3f5f33', '#c9b48a', '#a9bf6a', '#88a84f', '#b9b96a'];
  for (let i = 0; i < 900; i++) { const x = hash(i, 1) * W, y = hash(i, 2) * W, w = (60 + hash(i, 3) * 140) * BK, h = (90 + hash(i, 4) * 220) * BK; g.save(); g.translate(x, y); g.rotate((hash(i, 5) - .5) * .5); g.fillStyle = pal[i % pal.length]; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }
  // Luftbild-Bereich: Grundfläche, Felder, Wald
  polyPx(g, [[0, 0], [2297, 0], [2297, 1596], [0, 1596]], '#78984c');
  for (const f of FELDER_PX) polyPx(g, f.slice(0, -1), f[f.length - 1]);
  // Feldspuren (Fahrgassen)
  g.globalAlpha = .12; g.strokeStyle = '#000'; for (let i = 0; i < 400; i++) { const [a, b] = bpx(hash(i, 11) * 2297, hash(i, 12) * 1596); g.lineWidth = 1; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 4, b + 70 * BK); g.stroke(); } g.globalAlpha = 1;
  for (const w of WALD_PX) polyPx(g, w, '#2c4527');
  // Kalkwerk-Gelände, Halden, Werkswege
  polyPx(g, [[1478, 330], [1560, 300], [1640, 440], [1760, 690], [1760, 860], [1700, 1000], [1600, 1030], [1480, 1000], [1440, 860], [1470, 600]], '#cfcdc4');
  polyPx(g, [[1700, 985], [1800, 1010], [1830, 1100], [1740, 1110]], '#dcd8cc');
  for (const w of WERKSWEGE_PX) linePx(g, w, '#e8e5dc', 10);
  linePx(g, WERKSTRASSE_PX, '#9a9a94', 13); linePx(g, TOR_PX, '#9a9a94', 13);
  // Grube: helle Grundfarbe (Bermen/Wände färbt das Gelände selbst)
  polyPx(g, RAND_PX, '#e6e2d8');
  linePx(g, [...RAND_PX, RAND_PX[0]], '#e9e6dd', 16);
  // Straßen mit Mittellinie
  for (const s of STRASSEN_PX) { linePx(g, s, '#5a5c5e', 10); g.setLineDash([3 * BK, 6 * BK]); linePx(g, s, '#e8e8e0', .25); g.setLineDash([]); }
  // Teiche außen
  for (const t of TEICHE_AUSSEN) { const [a, b] = zuBT(t); g.beginPath(); g.ellipse(a, b, (t.rx + 3) * BK, (t.rz + 3) * BK, 0, 0, 7); g.fillStyle = '#eeeee6'; g.fill(); }
  // Solarpark-Fläche
  { const [a, b] = zuBT(SOLAR.a), [c, d] = zuBT(SOLAR.b); g.fillStyle = '#6e8a52'; g.fillRect(a, b, c - a, d - b); }
  // Dorf im Nordwesten
  polyPx(g, [[140, 20], [500, 30], [510, 190], [330, 200], [150, 250]], '#a7a79c');
  // Reifenspuren auf Rampe und Plateau
  g.globalAlpha = .55; for (const off of [-6.6, -2.4, 2.4, 6.6]) { g.beginPath(); for (let i = 0; i < RAMPE.length; i++) { const a = RAMPE[Math.max(0, i - 1)], b = RAMPE[Math.min(RAMPE.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; const [u, v] = zuBT({ x: RAMPE[i].x - dz / l * off, z: RAMPE[i].z + dx / l * off }); i ? g.lineTo(u, v) : g.moveTo(u, v); } g.strokeStyle = '#bdb6a6'; g.lineWidth = 1.1 * BK; g.stroke(); } g.globalAlpha = 1;
  // Körnung
  for (let i = 0; i < 60000; i++) { const v = Math.random(); g.fillStyle = v < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'; g.fillRect(Math.random() * W, Math.random() * W, 1.5, 1.5); }
}
const bodenTex = (() => { const c = document.createElement('canvas'); c.width = c.height = BT; bodenMalen(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; })();
const detailTex = canvasTex(256, 256, (g, w, h) => {
  const rp = (x, y, P) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sm = t => t * t * (3 - 2 * t), H = (a, b) => hash(((a % P) + P) % P, ((b % P) + P) % P); const a = H(xi, yi), b = H(xi + 1, yi), c = H(xi, yi + 1), d = H(xi + 1, yi + 1); return a + (b - a) * sm(xf) + (c - a) * sm(yf) + (a - b - c + d) * sm(xf) * sm(yf); };
  const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = .5 * rp(x / 32, y / 32, 8) + .3 * rp(x / 8, y / 8, 32) + .2 * rp(x / 2, y / 2, 128); const v = Math.max(0, Math.min(255, n * 255)); const i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
}, [1, 1]);
detailTex.colorSpace = THREE.NoColorSpace;
function bodenMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: bodenTex, vertexColors: true });
  m.onBeforeCompile = sh => {
    sh.uniforms.detailMap = { value: detailTex };
    sh.vertexShader = 'varying vec3 vWelt; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWelt = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform sampler2D detailMap; varying vec3 vWelt; varying vec3 vWN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float dn = texture2D(detailMap, vWelt.xz * .31).r, dn2 = texture2D(detailMap, vWelt.xz * .037).r, dn3 = texture2D(detailMap, vWelt.xz * 1.7).r;
      float steil = 1.0 - smoothstep(.5, .82, vWN.y);
      float schicht = .84 + .16 * sin(vWelt.y * 4.2 + dn2 * 7.0) * (0.6 + 0.4 * dn);
      float fern = smoothstep(60.0, 260.0, length(vWelt.xz - cameraPosition.xz));
      vec3 nah = mix(vec3(.8 + .38 * dn) * (.92 + .16 * dn3), vec3((.72 + .5 * dn) * schicht), steil);
      diffuseColor.rgb *= mix(nah, vec3(.92 + .16 * dn2), fern) * (.9 + .2 * dn2);`);
  };
  return m;
}

/* ---------- Gelände-Mesh: fein in der Grube, grob drumherum, Hügel am Horizont ---------- */
let HUEGEL_MAT = null;
const FEIN = { x0: -240, x1: 280, z0: -240, z1: 240, s: 2.5 };
const bodenUV = (x, z) => [(x - WELT.x0) / WELT.g, (z - WELT.z0) / WELT.g];
function gelaende(qualitaet) {
  const BM = bodenMaterial();
  // Feines Netz
  { const S = FEIN.s, nx = Math.round((FEIN.x1 - FEIN.x0) / S) + 1, nz = Math.round((FEIN.z1 - FEIN.z0) / S) + 1, N = nx * nz;
    const pos = new Float32Array((N + (nx + nz) * 4) * 3), col = new Float32Array(pos.length), uv = new Float32Array(pos.length / 3 * 2), idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = FEIN.x0 + i * S, z = FEIN.z0 + j * S, y = hoehe(x, z), k = j * nx + i; pos.set([x, y, z], k * 3); uv.set(bodenUV(x, z), k * 2);
      const rp = naechsterRampenpunkt(x, z), g = grubenU(x, z); let c;
      if (rp.d < BAHN) c = [.83, .81, .76];
      else if (imPlateau(x, z)) c = [.84, .82, .78];
      else if (rp.d < BAHN + 3.4) c = [.76, .74, .69];
      else if (g.u > 0) { const kk = Math.floor(g.u / g.Z), f = (g.u - kk * g.Z) / W_WAND;
        if (kk >= STUFEN) { const gr = rausch(x * .03, z * .03); c = gr > .62 ? [.78, .8, .62] : [.86, .84, .78]; if (imTeich(x, z, 2)) c = [.55, .6, .48]; }
        else if (f < 1.15) c = [.84, .82, .76]; else { const gr = rausch(x * .05 + 7, z * .05); c = gr > .7 ? [.72, .76, .6] : [.9, .88, .83]; } }
      else c = [1, 1, 1];
      const n = (rausch(x * .4, z * .4) - .5) * .05; col.set([c[0] + n, c[1] + n, c[2] + n], k * 3);
    }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
    // Schürze am Rand gegen Lücken zum groben Netz
    let k = N; const rand = []; for (let i = 0; i < nx; i++) rand.push(i); for (let j = 1; j < nz; j++) rand.push(j * nx + nx - 1); for (let i = nx - 2; i >= 0; i--) rand.push((nz - 1) * nx + i); for (let j = nz - 2; j >= 0; j--) rand.push(j * nx);
    const unten = []; for (const r of rand) { pos.set([pos[r * 3], pos[r * 3 + 1] - 4, pos[r * 3 + 2]], k * 3); col.set([col[r * 3], col[r * 3 + 1], col[r * 3 + 2]], k * 3); uv.set([uv[r * 2], uv[r * 2 + 1]], k * 2); unten.push(k++); }
    for (let i = 0; i < rand.length - 1; i++) { const a = rand[i], b = rand[i + 1], c = unten[i], d = unten[i + 1]; idx.push(a, b, c, b, d, c, a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, k * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(col.subarray(0, k * 3), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv.subarray(0, k * 2), 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, BM); m.receiveShadow = true; scene.add(m); }
  // Grobes Netz (Umland), ohne den Bereich des feinen Netzes
  { const S = 20, n = WELT.g / S + 1, pos = [], col = [], uv = [], idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = WELT.x0 + i * S, z = WELT.z0 + j * S; pos.push(x, hoehe(x, z) - .02, z); col.push(1, 1, 1); uv.push(...bodenUV(x, z)); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const x = WELT.x0 + i * S, z = WELT.z0 + j * S; if (x >= FEIN.x0 && x + S <= FEIN.x1 && z >= FEIN.z0 && z + S <= FEIN.z1) continue; const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, BM)); }
  // Hügelkette am Horizont (Taunus/Westerwald)
  { const ringe = 14, seg = 160, pos = [], col = [], idx = [];
    for (let j = 0; j <= ringe; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, r = 1050 + j * 90, t = j / ringe, h = -8 + Math.pow(t, .8) * (70 + rausch(i * .18, 3) * 150 + rausch(i * .6, 9) * 35); pos.push(Math.cos(a) * r, h, Math.sin(a) * r + 50); const w = rausch(i * .3, j * .5), d = .3 + t * .35; col.push((.26 + w * .1) * (1 - d) + .5 * d, (.38 + w * .08) * (1 - d) + .6 * d, .24 * (1 - d) + .7 * d); }
    for (let j = 0; j < ringe; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    HUEGEL_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }); scene.add(new THREE.Mesh(geo, HUEGEL_MAT)); }
  // Wasserflächen
  const wasser = (farbe, op) => new THREE.MeshPhongMaterial({ color: farbe, emissive: new THREE.Color(farbe).multiplyScalar(.18), specular: 0xcfe8f0, shininess: 120, transparent: true, opacity: op, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const t of TEICHE) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), wasser(0x3f9e86, .9)); m.scale.set(t.rx * 1.05, t.rz * 1.05, 1); m.rotation.x = -Math.PI / 2; m.position.set(t.x, SOHLE - .55, t.z); scene.add(m); }
  for (const t of TEICHE_AUSSEN) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48), wasser(t.farbe, .95)); m.scale.set(t.rx, t.rz, 1); m.rotation.x = -Math.PI / 2; m.position.set(t.x, hoehe(t.x, t.z) + .12, t.z); scene.add(m); }
}

/* ---------- Himmel, Wolken, Sonne ---------- */
const HIMMEL_HORIZONT = new THREE.Color(0xd7e6ef), HIMMEL_ZENIT = new THREE.Color(0x5f9fd6);
const SONNE_RICHT = new THREE.Vector3(-.35, .62, .7).normalize();
const himmel = new THREE.Mesh(new THREE.SphereGeometry(3500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { hor: { value: HIMMEL_HORIZONT }, zen: { value: HIMMEL_ZENIT }, sonne: { value: SONNE_RICHT } },
  vertexShader: 'varying vec3 vR; void main(){ vR = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 hor; uniform vec3 zen; uniform vec3 sonne; varying vec3 vR; void main(){ float h = max(vR.y, 0.0); vec3 c = mix(hor, zen, pow(h, .55)); if (vR.y < 0.0) c = hor * .95; float s = max(dot(normalize(vR), sonne), 0.0); c += vec3(1.0,.93,.8) * (pow(s, 900.0) * 3.0 + pow(s, 12.0) * .25); gl_FragColor = vec4(c, 1.0); }'
})); himmel.renderOrder = -10; himmel.frustumCulled = false; scene.add(himmel);
const wolkenTex = canvasTex(256, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = 40 + hash(i, 1) * 176, y = 50 + hash(i, 2) * 30, r = 18 + hash(i, 3) * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
const wolken = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: wolkenTex, transparent: true, depthWrite: false, fog: false, opacity: .9 })); const s = 700 + hash(i, 5) * 700; m.scale.set(s, s * .5, 1); m.material.opacity = .75; m.rotation.x = Math.PI / 2; m.position.set((hash(i, 6) - .5) * 3600, 520 + hash(i, 7) * 260, (hash(i, 8) - .5) * 3600); m.renderOrder = -5; scene.add(m); wolken.push(m); }

/* ---------- Bäume, Häuser, Kalkwerk, Solarpark, Autos ---------- */
function imPoly(px, py, poly) { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) r = !r; } return r; }
let baumKronen = null, baumStaemme = null;
function felsenStreuen() {
  const N = 1400, geo = new THREE.DodecahedronGeometry(1, 0), im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ flatShading: true }), N), o = new THREE.Object3D(), c = new THREE.Color(); let n = 0;
  for (let i = 0; i < N * 3 && n < N; i++) {
    const th = hash(i, 31) * Math.PI * 2 - Math.PI, Z = stufeZ(th), k = Math.floor(hash(i, 32) * (STUFEN + 1)); let u = k < STUFEN ? k * Z + W_WAND + .3 + hash(i, 33) * 2.2 : STUFEN * Z + 1 + hash(i, 34) * 8;
    const r = randR(th) - u, x = Math.cos(th) * r, z = Math.sin(th) * r; if (naechsterRampenpunkt(x, z).d < BAHN + 4 || imPlateau(x, z) || imTeich(x, z, 4)) continue;
    const gr = .25 + Math.pow(hash(i, 35), 3) * 1.6; o.position.set(x, hoehe(x, z) + gr * .3, z); o.rotation.set(hash(i, 36) * 6, hash(i, 37) * 6, 0); o.scale.set(gr * (1 + hash(i, 38) * .6), gr * .7, gr); o.updateMatrix(); im.setMatrixAt(n, o.matrix); c.setHSL(.1, .08, .7 + hash(i, 39) * .15); im.setColorAt(n, c); n++;
  }
  im.count = n; im.castShadow = im.receiveShadow = true; scene.add(im);
}
function grasStreuen() {
  const tex = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = 10 + Math.random() * 108, hh = 50 + Math.random() * 70; g.strokeStyle = `hsl(${80 + Math.random() * 30},${40 + Math.random() * 25}%,${22 + Math.random() * 22}%)`; g.lineWidth = 2 + Math.random() * 2; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + (Math.random() - .5) * 20, h - hh * .6, x + (Math.random() - .5) * 30, h - hh); g.stroke(); } });
  const geo = new THREE.PlaneGeometry(1.6, .9); geo.translate(0, .45, 0); const g2 = geo.clone(); g2.rotateY(Math.PI / 2); const pos = [...geo.attributes.position.array, ...g2.attributes.position.array], uv = [...geo.attributes.uv.array, ...g2.attributes.uv.array], nor = []; for (let i = 0; i < pos.length / 3; i++) nor.push(0, 1, 0); const idx = [0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const N = 4500, im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ map: tex, alphaTest: .45, side: THREE.DoubleSide }), N), o = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < N * 4 && n < N; i++) { const a = hash(i, 51) * Math.PI * 2, d = 6 + Math.pow(hash(i, 52), 1.6) * 160, R = randR(a) + d, x = Math.cos(a) * R, z = Math.sin(a) * R; if (aufFahrweg(x, z) || imWerkshof(x, z) || imPlateau(x, z) || Math.abs(x) > 420 || Math.abs(z) > 420) continue; o.position.set(x, hoehe(x, z), z); o.rotation.y = hash(i, 53) * 3; const sc = .7 + hash(i, 54) * .9; o.scale.set(sc, sc, sc); o.updateMatrix(); im.setMatrixAt(n++, o.matrix); }
  im.count = n; scene.add(im); GRAS = im; GRAS.userData.max = n;
}
let GRAS = null;
function baeumePflanzen() {
  const MAX = 3600, kr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), MAX), st = new THREE.InstancedMesh(new THREE.CylinderGeometry(.18, .26, 1, 5, 1, true), mat(0x5a4632), MAX);
  const o = new THREE.Object3D(), c = new THREE.Color(); let n = 0;
  const pruefen = (px, py) => { const p = bild(px, py), g = grubenU(p.x, p.z); if (g.u > -7 || imPlateau(p.x, p.z) || TEICHE_AUSSEN.some(t => teichE(t, p.x, p.z, 4) < 1)) return null; if (p.x > SOLAR.a.x - 4 && p.x < SOLAR.b.x + 4 && p.z > SOLAR.a.z - 4 && p.z < SOLAR.b.z + 4) return null; return p; };
  for (let w = 0; w < WALD_PX.length && n < MAX; w++) { const poly = WALD_PX[w]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const flaeche = (x1 - x0) * (y1 - y0) * MPX * MPX, versuche = Math.min(7000, flaeche / 26);
    for (let i = 0; i < versuche && n < MAX; i++) { const px = x0 + hash(i, w * 7 + 1) * (x1 - x0), py = y0 + hash(i, w * 7 + 2) * (y1 - y0); if (!imPoly(px, py, poly)) continue; const p = pruefen(px, py); if (!p) continue;
      const hgt = 9 + hash(i, w + 40) * 9, br = 2.6 + hash(i, w + 41) * 2.2, y = hoehe(p.x, p.z);
      o.position.set(p.x, y + hgt * .62, p.z); o.scale.set(br, hgt * .42, br); o.rotation.set(0, hash(i, 3) * 6, 0); o.updateMatrix(); kr.setMatrixAt(n, o.matrix); c.setHSL(.24 + hash(i, 4) * .07, .42 + hash(i, 6) * .15, .2 + hash(i, 5) * .1); kr.setColorAt(n, c);
      o.position.set(p.x, y + hgt * .2, p.z); o.scale.set(1, hgt * .4, 1); o.updateMatrix(); st.setMatrixAt(n, o.matrix); n++; } }
  // Allee an der Aarstraße
  for (let k = 0; k < AARSTRASSE_PX.length - 1 && n < MAX; k++) { const [ax, ay] = AARSTRASSE_PX[k], [bx, by] = AARSTRASSE_PX[k + 1], l = Math.hypot(bx - ax, by - ay); for (let t = 0; t < l && n < MAX; t += 26) { const f = t / l, px = ax + (bx - ax) * f, py = ay + (by - ay) * f + 14; const p = pruefen(px, py); if (!p) continue; const y = hoehe(p.x, p.z); o.position.set(p.x, y + 7, p.z); o.scale.set(3.4, 4.2, 3.4); o.rotation.set(0, t, 0); o.updateMatrix(); kr.setMatrixAt(n, o.matrix); c.setHSL(.25, .45, .24); kr.setColorAt(n, c); o.position.set(p.x, y + 2, p.z); o.scale.set(1, 4, 1); o.updateMatrix(); st.setMatrixAt(n, o.matrix); n++; } }
  kr.count = st.count = n; kr.instanceMatrix.needsUpdate = st.instanceMatrix.needsUpdate = true; kr.castShadow = true; scene.add(kr, st); baumKronen = kr; baumStaemme = st; baumKronen.userData.max = n;
}
function haus(x, z, b, t, h, dreh, wand, dach, p = scene) { const g = gruppe(x, hoehe(x, z), z, p); g.rotation.y = dreh; rechteck(x, z, b, t, dreh); box(b, h, t, wand, 0, h / 2, 0, g); const r = b * .62, geo = new THREE.CylinderGeometry(r, r, t * 1.06, 3); geo.rotateX(-Math.PI / 2); const d = new THREE.Mesh(geo, mat(dach, { flatShading: true })); d.scale.y = .45; d.position.y = h + .5 * r * .45; g.add(d); box(.9, 2.2, .9, 0x8a5a44, b * .25, h + r * .5, 0, g); return g; }
const FASSADE = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = x % 16 ? 'rgba(0,0,0,.05)' : 'rgba(0,0,0,.11)'; g.fillRect(x, 0, 2, h); } g.fillStyle = 'rgba(40,60,80,.85)'; for (let i = 0; i < 6; i++) g.fillRect(14 + i * 40, 70, 26, 34); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 10, w, 10); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, w, 6); });
const fassadenMat = new Map(); const fassade = farbe => { if (!fassadenMat.has(farbe)) { const m = new THREE.MeshLambertMaterial({ map: FASSADE, color: farbe }); m.userData.teilbar = true; fassadenMat.set(farbe, m); } return fassadenMat.get(farbe); };
function halle(px, py, b, t, h, dreh = 0, farbe = 0xd9dad6, dach = 0x9aa0a4) { const p = bild(px, py), g = gruppe(p.x, hoehe(p.x, p.z), p.z, scene); g.rotation.y = dreh; rechteck(p.x, p.z, b, t, dreh); box(b, h, t, fassade(farbe), 0, h / 2, 0, g); box(Math.min(6, b * .3), Math.min(5, h * .6), .1, 0x5a6066, -b / 4, Math.min(5, h * .6) / 2, t / 2 + .05, g); box(b + .4, .5, t + .4, dach, 0, h + .25, 0, g); for (let i = 0; i < Math.floor(b / 7); i++) box(1.2, h * .25, .1, 0x6d7d8a, -b / 2 + 3.5 + i * 7, h * .7, t / 2 + .06, g); return g; }
let autos = [];
function umgebungBauen() {
  // Dorf im Nordwesten (Hahnstätten-Rand) und Gewerbe
  for (let i = 0; i < 26; i++) { const p = bild(170 + hash(i, 1) * 320, 40 + hash(i, 2) * 140); if (hash(i, 9) < .25) continue; haus(p.x, p.z, 8 + hash(i, 3) * 5, 9 + hash(i, 4) * 6, 5 + hash(i, 5) * 3, hash(i, 6) * .4 - .2, [0xeee7dc, 0xe7ddc8, 0xf2efe8][i % 3], [0xa0412d, 0x7b3a2a, 0x4a4a4a][i % 3]); }
  halle(400, 120, 40, 22, 9, .1, 0xd8d8d0, 0x6a7a8a); halle(440, 90, 22, 14, 7, .1);
  // Kalkwerk im Osten (Aarstraße 1): Schachtöfen, Silos, Aufbereitung, PCC- und Hydratanlage, Verwaltung, Verladung
  const P = (px, py) => bild(px, py);
  halle(1700, 520, 30, 14, 11, -.95, 0xeef0ee, 0x0460ad); halle(1735, 560, 16, 10, 7, -.95, 0xe2e4e0, 0x7a8288); // Verwaltung, Labor
  halle(1515, 830, 46, 26, 22, -.12, 0xd8dad8, 0x8a9096); // Aufbereitung (Brechen, Mahlen, Klassieren)
  halle(1670, 965, 52, 34, 16, -.15, 0xdcdedc, 0x9aa0a4); halle(1705, 870, 24, 18, 19, -.3, 0xe8e8e4, 0x8a9096); // PCC- und Hydratanlage
  halle(1500, 940, 30, 18, 12, -.1, 0xd0d2d0, 0x7a8288); // Lager
  { const ofenH = 0; for (const [i, [px, py]] of [[1522, 545], [1528, 590], [1534, 635], [1540, 680]].entries()) { const p = P(px, py), y = hoehe(p.x, p.z); zyl(4.4, 44, 0xd6d4cc, p.x, y + 22, p.z, scene, 16); for (const hh of [10, 20, 30]) zyl(4.6, .6, 0x8a9096, p.x, y + hh, p.z, scene, 16); box(10, 1, 10, 0x6a7278, p.x, y + 44.5, p.z, scene); box(3, 9, 3, 0x9aa0a4, p.x + 3, y + 49, p.z + 2, scene); box(.25, 44, .25, 0x6a7278, p.x + 4.8, y + 22, p.z + 4.8, scene); box(.25, 44, .25, 0x6a7278, p.x - 4.8, y + 22, p.z + 4.8, scene); KREISE.push({ x: p.x, z: p.z, r: 6 }); dampfQuellen.push(new THREE.Vector3(p.x + 3, y + 54, p.z + 2)); const nr = panel(4, 2.2, 256); nr.g.fillStyle = '#0460ad'; nr.g.fillRect(0, 0, nr.w, nr.h); nr.g.fillStyle = '#fff'; nr.g.font = `70px ${PIXEL}`; nr.g.textAlign = 'center'; nr.g.fillText('OFEN ' + (i + 1), nr.w / 2, 90); nr.auf(); nr.m.position.set(p.x + 4.45, y + 16, p.z); nr.m.rotation.y = Math.PI / 2; scene.add(nr.m); } }
  for (const [px, py] of [[1680, 715], [1700, 738], [1720, 761], [1740, 784]]) { const p = P(px, py), y = hoehe(p.x, p.z); zyl(5, 30, 0xeceae4, p.x, y + 15, p.z, scene, 18); zyl(5.1, 1.5, 0xb9bcbe, p.x, y + 30.5, p.z, scene, 18, 1.5); KREISE.push({ x: p.x, z: p.z, r: 5.6 }); }
  { const p = P(1500, 625), y = hoehe(p.x, p.z); zyl(1.9, 62, 0xc8c6c0, p.x, y + 31, p.z, scene, 12, 2.6); zyl(2, 2, 0xd23a30, p.x, y + 58, p.z, scene, 12); dampfQuellen.push(new THREE.Vector3(p.x, y + 62, p.z)); KREISE.push({ x: p.x, z: p.z, r: 3 }); }
  // Verladebrücke über der Werkstraße (durchfahrbar, 9 m Durchfahrtshöhe)
  { const a = P(1612, 860), b = P(1620, 720), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), c = { x: a.x + dx * .5, z: a.z + dz * .5 }, nx = -dz / l, nz = dx / l, y = hoehe(c.x, c.z);
    for (const sgn of [-1, 1]) for (const v of [-6, 6]) { const px = c.x + nx * sgn * 11 + dx / l * v, pz = c.z + nz * sgn * 11 + dz / l * v; box(1.2, 9, 1.2, 0x6a7278, px, y + 4.5, pz, scene); KREISE.push({ x: px, z: pz, r: 1 }); }
    const br = box(26, 7, 16, 0xe4e4e0, c.x, y + 12.5, c.z, scene); br.rotation.y = Math.atan2(dx, dz) + Math.PI / 2; const ba = box(26.4, .6, 16.4, 0x0460ad, c.x, y + 16.2, c.z, scene); ba.rotation.y = br.rotation.y;
    const vs = panel(8, 1.4, 600); vs.g.fillStyle = '#0460ad'; vs.g.fillRect(0, 0, vs.w, vs.h); vs.g.fillStyle = '#fff'; vs.g.font = `56px ${PIXEL}`; vs.g.textAlign = 'center'; vs.g.fillText('VERLADUNG', vs.w / 2, 75); vs.auf(); vs.m.position.set(c.x - dx / l * 8.1, y + 12.5, c.z - dz / l * 8.1); vs.m.rotation.y = Math.atan2(-dx, -dz); scene.add(vs.m); }
  // Fahrzeugwaage am Tor
  { const p = P(1760, 668), y = hoehe(p.x, p.z); box(18, .2, 5, 0x5a6066, p.x, y + .1, p.z, scene).rotation.y = -.12; halle(1772, 640, 6, 5, 3.4, -.12, 0xeef0ee, 0x0460ad); }
  const band = (a, b, h0, h1, breite = 2.4) => { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), ya = hoehe(a.x, a.z) + h0, yb = hoehe(b.x, b.z) + h1; const m = box(breite, 1.3, l, 0x50585e, (a.x + b.x) / 2, (ya + yb) / 2, (a.z + b.z) / 2, scene); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(dx, dz); m.rotation.x = -Math.atan2(yb - ya, l); for (let t = 12; t < l - 6; t += 18) { const px = a.x + dx * t / l, pz = a.z + dz * t / l, py = ya + (yb - ya) * t / l; box(.5, py - hoehe(px, pz), .5, 0x6a7278, px, (py + hoehe(px, pz)) / 2, pz, scene); KREISE.push({ x: px, z: pz, r: .7 }); } };
  band(P(1740, 1000), P(2150, 1250), 8, 6); band({ x: KIPPSTELLE.x - 2, z: KIPPSTELLE.z + 24 }, { x: 212, z: -45 }, 12, 20, 2.2); band({ x: 212, z: -45 }, { x: 212, z: 102 }, 20, 22, 2.2); band(P(1690, 965), P(1765, 1050), 12, 8);
  // Halden (Schotter-Kegel)
  for (const [px, py, r, h] of [[1765, 1050, 24, 13], [1800, 1095, 14, 8], [1452, 1005, 12, 7]]) { const p = bild(px, py); KREISE.push({ x: p.x, z: p.z, r: r * .9 }); const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18, 1), mat(0xd9d4c6, { flatShading: true })); m.position.set(p.x, hoehe(p.x, p.z) + h / 2 - .3, p.z); scene.add(m); }
  // Solarpark
  { const a = SOLAR.a, b = SOLAR.b, reihen = Math.floor((b.z - a.z) / 9), proReihe = Math.floor((b.x - a.x) / 21), im = new THREE.InstancedMesh(new THREE.BoxGeometry(20, .12, 4.4), new THREE.MeshPhongMaterial({ color: 0x1e2c4a, specular: 0x9ab8e0, shininess: 90 }), reihen * proReihe), o = new THREE.Object3D(); let n = 0;
    for (let r = 0; r < reihen; r++) for (let k = 0; k < proReihe; k++) { const x = a.x + 11 + k * 21, z = a.z + 5 + r * 9; o.position.set(x, hoehe(x, z) + 1.7, z); o.rotation.set(-.5, 0, 0); o.updateMatrix(); im.setMatrixAt(n++, o.matrix); } im.count = n; scene.add(im); }
  // Autos auf der Aarstraße
  const farben = [0xb8c2cc, 0x2a2d33, 0xa02a24, 0xf0f0f0, 0x2b4f8a, 0x6a6e70, 0xd8d2c0, 0x1f6040];
  const pfad = AARSTRASSE_PX.map(p => bild(p[0], p[1])); let lang = 0; const seg = []; for (let i = 0; i < pfad.length - 1; i++) { const l = Math.hypot(pfad[i + 1].x - pfad[i].x, pfad[i + 1].z - pfad[i].z); seg.push({ a: pfad[i], b: pfad[i + 1], s: lang, l }); lang += l; }
  for (let i = 0; i < 9; i++) { const g = gruppe(0, 0, 0, scene); box(1.8, .75, 4.3, farben[i % farben.length], 0, .7, 0, g); box(1.6, .6, 2.2, 0x2d3a44, 0, 1.3, .2, g); if (i === 4) { g.scale.set(1.4, 2.2, 2.6); } autos.push({ g, s: hash(i, 2) * lang, v: (12 + hash(i, 3) * 6) * (i % 2 ? 1 : -1), spur: i % 2 ? 2 : -2 }); }
  autos.seg = seg; autos.lang = lang;
}
function autosTick(dt) { if (!autos.seg) return; for (const a of autos) { const p = a.g.position, fx = Math.sin(a.g.rotation.y), fz = Math.cos(a.g.rotation.y), qx = F.x - p.x, qz = F.z - p.z, vor = qx * fx + qz * fz, quer = Math.abs(qx * fz - qz * fx); const soll = vor > 0 && vor < 32 && quer < 6.5 ? 0 : 1; a.f = (a.f ?? 1) + Math.max(-dt * 1.2, Math.min(dt * .4, soll - (a.f ?? 1))); if (soll === 0 && a.f < .05 && (a.hupT = (a.hupT || 0) + dt) > 4 && Math.hypot(qx, qz) < 60) { a.hupT = -5; ton(420, .3, 'square', .04); } a.s = ((a.s + a.v * a.f * dt) % autos.lang + autos.lang) % autos.lang; const sg = autos.seg.find(q => a.s >= q.s && a.s < q.s + q.l) || autos.seg[0], t = (a.s - sg.s) / sg.l, dx = sg.b.x - sg.a.x, dz = sg.b.z - sg.a.z, l = sg.l; const x = sg.a.x + dx * t - dz / l * a.spur, z = sg.a.z + dz * t + dx / l * a.spur; a.g.position.set(x, hoehe(x, z), z); a.g.rotation.y = Math.atan2(dx, dz) + (a.v < 0 ? Math.PI : 0); } }

/* ---------- Brecher, Werkstatt, Bagger, Radlader ---------- */
const KIPPSTELLE = { x: 225, z: -98, breite: 12 }; // Bunkerkante, LKW steht nördlich davon (Blick nach Norden), Heck nach Süden
const BAGGER_POS = { x: -70, z: -34 }, LADESTELLE = { x: -52, z: -22, r: 6 };
const START = { x: 204, z: -120, psi: .88 };
const RADLADER_C = { x: 2, z: 12 };
const HINDERNISSE = []; // Kreise {x,z,r}
let brecherTeile = {};
function brecher() {
  const g = gruppe(KIPPSTELLE.x, 0, KIPPSTELLE.z, scene);
  // Bunker: Grube mit Betonwänden, Anschlagbalken an der Kante
  box(16, 6, 1, 0x9a9890, 0, -2.5, 0, g); box(1, 6, 10, 0x9a9890, -8, -2.5, 5, g); box(1, 6, 10, 0x9a9890, 8, -2.5, 5, g);
  box(16, .5, 10, 0x4a4844, 0, -5.4, 5, g); for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.7 + hash(i, 2) * .6, 0), mat(0xd8d2c2)); st.position.set(-6 + hash(i, 3) * 12, -4.6, 2 + hash(i, 4) * 6); g.add(st); }
  const anschlag = box(14, .9, .9, 0xffd21f, 0, .45, -.6, g); for (let i = 0; i < 7; i++) box(1, .92, .92, 0x1d1d1b, -6 + i * 2, .45, -.6, g);
  box(18, 1, 1, 0x9a9890, 0, .5, 10.5, g);
  // Brechergebäude mit Stahlbühne
  box(14, 16, 12, 0xd4d7da, 0, 8, 17, g); box(14.4, .8, 12.4, 0x0460ad, 0, 16.4, 17, g); box(6, 5, .3, 0x3a4048, 0, 5, 10.9, g);
  for (const s of [-1, 1]) { box(.3, 9, .3, 0x6a7278, s * 7.6, 4.5, 11.6, g); } box(15.6, .25, 1.6, 0x6a7278, 0, 9, 11.2, g); box(15.6, .9, .06, 0xffd21f, 0, 9.6, 10.45, g);
  const schild = panel(5, 1.3, 600); schild.g.fillStyle = '#0460ad'; schild.g.fillRect(0, 0, schild.w, schild.h); schild.g.fillStyle = '#fff'; schild.g.font = `52px ${PIXEL}`; schild.g.textAlign = 'center'; schild.g.fillText('VORBRECHER', schild.w / 2, 100); schild.auf(); schild.m.position.set(0, 13, 10.95); schild.m.rotation.y = Math.PI; g.add(schild.m);
  // Ampel
  const ampel = gruppe(9.5, 0, -1, g); box(.3, 4, .3, 0x3a4048, 0, 2, 0, ampel); box(.6, 1.4, .5, 0x1d1d1b, 0, 4.4, 0, ampel);
  const rot = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0x441111 })); rot.position.set(0, 4.75, -.28); ampel.add(rot);
  const gruen = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0x114411 })); gruen.position.set(0, 4.1, -.28); ampel.add(gruen);
  brecherTeile = { anschlag, rot, gruen };
  HINDERNISSE.push({ x: KIPPSTELLE.x, z: KIPPSTELLE.z + 17, r: 9 });
  // Werkstatt mit Toren und Tankstelle
  const ws = gruppe(234, 0, -160, scene); ws.rotation.y = Math.PI / 2; box(24, 9, 16, 0xe6e8e4, 0, 4.5, 0, ws); box(24.4, .6, 16.4, 0x0460ad, 0, 9.3, 0, ws); for (let i = 0; i < 2; i++) box(6, 7, .3, 0x5a6066, -6 + i * 12, 3.5, -8.1, ws); HINDERNISSE.push({ x: 234, z: -160, r: 12.5 });
  const wsS = panel(6, 1.2, 600); wsS.g.fillStyle = '#fff'; wsS.g.fillRect(0, 0, wsS.w, wsS.h); wsS.g.fillStyle = '#0460ad'; wsS.g.font = `50px ${PIXEL}`; wsS.g.textAlign = 'center'; wsS.g.fillText('WERKSTATT', wsS.w / 2, 85); wsS.auf(); wsS.m.position.set(0, 8, -8.2); wsS.m.rotation.y = Math.PI; ws.add(wsS.m);
  // Tempo-30-Schild an der Rampe
  const t30 = gruppe(194, 0, -150, scene); t30.position.y = hoehe(194, -150); box(.15, 2.6, .15, 0x9aa4aa, 0, 1.3, 0, t30); const sp = panel(1.1, 1.1, 256); sp.g.beginPath(); sp.g.arc(128, 128, 120, 0, 7); sp.g.fillStyle = '#e2453b'; sp.g.fill(); sp.g.beginPath(); sp.g.arc(128, 128, 92, 0, 7); sp.g.fillStyle = '#fff'; sp.g.fill(); sp.g.fillStyle = '#000'; sp.g.font = `bold 120px Arial`; sp.g.textAlign = 'center'; sp.g.fillText('30', 128, 170); sp.auf(); sp.m.position.y = 2.9; t30.add(sp.m); t30.rotation.y = Math.PI * .85;
  // Leitpfosten an der Rampe (alle 24 m, beidseitig)
  { const N = Math.ceil(RAMPE.length / 2) * 2, pf = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, 1.1, .16), mat(0xffffff), N), kp = new THREE.InstancedMesh(new THREE.BoxGeometry(.17, .22, .17), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x331100 }), N), o = new THREE.Object3D(); let n = 0;
    for (let i = 2; i < RAMPE.length - 2; i += 2) { const a = RAMPE[i - 1], b = RAMPE[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); for (const s of [-1, 1]) { if (n >= N) break; const x = RAMPE[i].x - dz / l * s * (BAHN + 1.2), z = RAMPE[i].z + dx / l * s * (BAHN + 1.2), y = hoehe(x, z); o.position.set(x, y + .9, z); o.updateMatrix(); pf.setMatrixAt(n, o.matrix); o.position.y = y + 1.35; o.updateMatrix(); kp.setMatrixAt(n, o.matrix); kp.setColorAt(n, new THREE.Color(s > 0 ? 0xe2453b : 0xffd21f)); n++; } }
    pf.count = kp.count = n; scene.add(pf, kp); }
}
const dampfQuellen = [];
let bagger = null;
function baggerBauen() {
  const b = gruppe(BAGGER_POS.x, SOHLE, BAGGER_POS.z, scene); const l = Math.hypot(BAGGER_POS.x, BAGGER_POS.z); b.rotation.y = Math.atan2(-BAGGER_POS.x / l, -BAGGER_POS.z / l) + Math.PI;
  for (const s of [-1, 1]) { box(1.4, 1.6, 7, 0x1d1d1b, s * 2.4, .8, 0, b); for (let i = 0; i < 9; i++) box(1.45, .12, .3, 0x3a3a3a, s * 2.4, 1.62, -3.2 + i * .8, b); }
  box(4, .8, 4, 0x3a3a3a, 0, 1.9, 0, b);
  const oben = gruppe(0, 2.3, 0, b); box(5.2, 3, 7, 0xffd21f, 0, 1.6, 1, oben); box(2, 2.4, 2.4, 0xffd21f, -1.6, 4.2, -1.6, oben); box(1.8, 1.4, .1, new THREE.MeshLambertMaterial({ color: 0x7fb8d8, transparent: true, opacity: .7 }), -1.6, 4.5, -2.85, oben); box(5, 1.8, 1.4, 0x3a3a3a, 0, 1.4, 4.4, oben); zyl(.15, 1.2, 0x2a2a2a, 1.6, 3.6, 2.5, oben, 8);
  const ausleger = gruppe(.8, 2.5, -2, oben); box(1, 1.2, 9, 0xffd21f, 0, 0, -4.5, ausleger); ausleger.rotation.x = .55; zyl(.18, 5, 0xb8bcbe, -.7, .6, -3.5, ausleger, 8).rotation.x = Math.PI / 2;
  const stiel = gruppe(0, 0, -9, ausleger); box(.8, .9, 6, 0xffd21f, 0, 0, -3, stiel); stiel.rotation.x = -1.2;
  const loeffel = gruppe(0, 0, -6, stiel); box(3, 2, 2.2, 0x5a6066, 0, -.6, -.6, loeffel); const inhalt = box(2.6, .8, 1.8, 0xd8d0c0, 0, .3, -.6, loeffel); inhalt.visible = false;
  for (let i = 0; i < 5; i++) box(.2, .4, .2, 0x2a2c30, -1.2 + i * .6, -1.7, -1.4, loeffel);
  bagger = { b, oben, ausleger, stiel, loeffel, inhalt, t: 0, phase: 'warten', drehRuhe: 0, drehLkw: 0 };
  HINDERNISSE.push({ x: BAGGER_POS.x, z: BAGGER_POS.z, r: 6.5 });
  // Abbauwand mit Haufwerk
  const th0 = Math.atan2(BAGGER_POS.z, BAGGER_POS.x);
  for (let i = 0; i < 26; i++) { const a = th0 + (i / 26 - .5) * .55, r = randR(a) * .42 - 1 - hash(i, 3) * 4; const st = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3 + hash(i, 1) * 2.2, 0), mat(0xd8d2c2, { flatShading: true })); st.position.set(Math.cos(a) * r, SOHLE + .6, Math.sin(a) * r); st.rotation.set(i, i * 2, 0); scene.add(st); }
}
/* Radlader, der auf der Sohle hin und her fährt (Verkehr!) */
let radlader = null;
function radladerBauen() { const g = gruppe(RADLADER_C.x, SOHLE, RADLADER_C.z, scene); box(2.6, 1.6, 5, 0xffd21f, 0, 1.6, 0, g); box(1.8, 1.8, 1.8, 0xffd21f, 0, 3.2, .6, g); box(3.2, 1.2, .8, 0x5a6066, 0, 1, -3.2, g); for (const [x, z] of [[-1.4, -1.5], [1.4, -1.5], [-1.4, 1.6], [1.4, 1.6]]) { const r = zyl(.85, .6, 0x1d1d1b, x, .85, z, g, 14); r.rotation.z = Math.PI / 2; } radlader = { g, t: 0 }; }

/* =========================================================================
   DER SKW (Muldenkipper, ca. 60 t leer, 90 t Nutzlast)
   ========================================================================= */
const LKW = gruppe(0, 0, 0, scene); // Fahrgestell: Position + Gierwinkel
const AUFBAU = gruppe(0, 0, 0, LKW); // gefedert: Hub, Nicken, Wanken
const GELB = new THREE.MeshPhongMaterial({ color: 0xf2b818, specular: 0x6a5a30, shininess: 38 }), SCHWARZ = mat(0x1d1d1b), STAHL = new THREE.MeshPhongMaterial({ color: 0x5a6066, specular: 0x404448, shininess: 30 });
const ACHSE_V = -2.6, ACHSE_H = 2.0, SPUR = 2.25, RADR = 1.35, RADSTAND = ACHSE_H - ACHSE_V;
const reifen = [];
const profilTex = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, w, h); g.fillStyle = '#2e2e2e'; for (let i = 0; i < 24; i++) { const x = i / 24 * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, 0); g.lineTo(x + 26, h / 2); g.lineTo(x + 12, h); g.lineTo(x, h); g.lineTo(x + 14, h / 2); g.closePath(); g.fill(); } g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, h / 2 - 3, w, 6); });
const REIFEN_MAT = [new THREE.MeshLambertMaterial({ map: profilTex }), mat(0x202020), mat(0x202020)];
function reifenMesh(x, z, doppelt) {
  const g = gruppe(x, RADR, z, LKW);
  const n = doppelt ? 2 : 1; for (let k = 0; k < n; k++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(RADR, RADR, .95, 28), REIFEN_MAT); t.rotation.z = Math.PI / 2; t.position.x = (k ? 1 : 0) * Math.sign(x) * 1.0; g.add(t);
    const felge = zyl(.75, 1.0, 0xc8a020, t.position.x, 0, 0, g, 12); felge.rotation.z = Math.PI / 2; const nabe = zyl(.3, 1.06, 0x5a6066, t.position.x, 0, 0, g, 8); nabe.rotation.z = Math.PI / 2; }
  reifen.push({ g, x, z }); return g;
}
const vorneL = reifenMesh(-SPUR, ACHSE_V), vorneR = reifenMesh(SPUR, ACHSE_V); reifenMesh(-SPUR - .1, ACHSE_H, true); reifenMesh(SPUR + .1, ACHSE_H, true);
// Rahmen, Deck, Motorhaube, Kühlergrill
box(2.4, 1.2, 9, STAHL, 0, 1.9, -.2, AUFBAU);
box(6.4, .25, 2.8, GELB, 0, 3.55, -3.4, AUFBAU); // Deck über Vorderachse
box(2.6, 1.8, 2.6, GELB, 0, 2.6, -4.3, AUFBAU); // Motor
const grill = box(2.6, 1.6, .2, mat(0x2a2c30), 0, 2.5, -5.62, AUFBAU); for (let i = 0; i < 6; i++) box(2.4, .06, .22, 0x5a6066, 0, 1.9 + i * .25, -5.64, AUFBAU);
for (const s of [-1, 1]) { box(.12, 1, .12, 0xffd21f, s * 3.1, 4.15, -4.7, AUFBAU); box(.08, .08, 2.6, 0xffd21f, s * 3.1, 4.6, -3.4, AUFBAU); } // Geländer
box(6.3, .08, .08, 0xffd21f, 0, 4.6, -4.75, AUFBAU);
const SCHEINW_LICHT = []; const scheinw = []; for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .1), new THREE.MeshBasicMaterial({ color: 0xfff6d0 })); l.position.set(s * .9, 3.3, -4.75); AUFBAU.add(l); scheinw.push(l); }
box(.9, 2.2, .3, 0x5a6066, -2.9, 2.4, -4.6, AUFBAU); // Aufstiegsleiter
for (let i = 0; i < 5; i++) box(.85, .05, .3, 0x9aa4aa, -2.9, 1.5 + i * .42, -4.78, AUFBAU);
for (const x of [.95, 1.45]) { zyl(.16, 2.2, 0x2a2a2a, x, 4.6, -2.6, AUFBAU, 10); zyl(.19, .25, 0x5a6066, x, 5.75, -2.6, AUFBAU, 10); } // Auspuff
for (const s of [-1, 1]) { box(1.5, .12, 2.6, GELB, s * 2.2, 3.05, ACHSE_V, AUFBAU); box(.12, .6, 2.6, GELB, s * 2.92, 2.75, ACHSE_V, AUFBAU); } box(5.6, .5, .5, 0x2a2c30, 0, 1.7, -5.9, AUFBAU); // Kotflügel, Stoßfänger
for (const s of [-1, 1]) { box(.4, .2, .08, 0xb01818, s * 2.7, 2.3, 5.55, AUFBAU); box(1.3, 1.1, .05, 0x1d1d1b, s * 2.25, 1.2, 3.55, AUFBAU); } // Rücklichter, Schmutzfänger
box(1.2, .5, .5, 0x3a3a3a, 0, 1.3, 4.2, AUFBAU); // Hinterachsgehäuse
zyl(.18, 1.6, 0x8a9096, -1.1, 2.6, 2.2, AUFBAU, 8).rotation.x = .9; zyl(.18, 1.6, 0x8a9096, 1.1, 2.6, 2.2, AUFBAU, 8).rotation.x = .9; // Kipphydraulik
// Kabine links auf dem Deck
const KABINE = gruppe(-1.75, 3.68, -3.15, AUFBAU);
const glas = new THREE.MeshLambertMaterial({ color: 0x9cc8e0, transparent: true, opacity: .14, depthWrite: false });
// Materialien mit feiner Struktur (Kunststoff genarbt, Stoff, Gummimatte, Leder)
const strukturTex = (basis, staerke, linien) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = basis; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v < .5 ? `rgba(0,0,0,${staerke})` : `rgba(255,255,255,${staerke * .6})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } if (linien) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (let y = 0; y < h; y += linien) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } } }, [3, 3]);
const M_KUNST = new THREE.MeshLambertMaterial({ map: strukturTex('#3d4146', .12) }), M_KUNST_H = new THREE.MeshLambertMaterial({ map: strukturTex('#7a7e82', .1) }), M_STOFF = new THREE.MeshLambertMaterial({ map: strukturTex('#33373d', .18, 16) }), M_MATTE = new THREE.MeshLambertMaterial({ map: strukturTex('#1a1b1c', .25, 10) }), M_LEDER = new THREE.MeshLambertMaterial({ map: strukturTex('#141516', .2) }), M_HIMMEL = new THREE.MeshLambertMaterial({ map: strukturTex('#b8b6b0', .06) });
for (const m of [M_KUNST, M_KUNST_H, M_STOFF, M_MATTE, M_LEDER, M_HIMMEL]) m.userData.teilbar = true;
const M_CHROM = new THREE.MeshPhongMaterial({ color: 0xc8ccd0, specular: 0xffffff, shininess: 90 });
box(2.2, .12, 2.3, M_MATTE, 0, 0, 0, KABINE); // Boden mit Gummimatte
box(2.2, .12, 2.3, GELB, 0, 2.38, 0, KABINE); box(2.08, .04, 2.18, M_HIMMEL, 0, 2.3, 0, KABINE); // Dach + Dachhimmel
for (const [x, z] of [[-1.05, -1.1], [1.05, -1.1], [-1.05, 1.1], [1.05, 1.1]]) { box(.1, 2.3, .1, GELB, x, 1.18, z, KABINE); box(.13, 1.5, .13, M_KUNST, x * .96, 1.55, z * .97, KABINE); } // Säulen, innen verkleidet
box(2.2, 1.0, .08, GELB, 0, .5, 1.12, KABINE); box(.08, .9, 2.3, GELB, 1.1, .45, 0, KABINE); box(.08, .9, 2.3, GELB, -1.1, .45, 0, KABINE);
box(2.06, .95, .04, M_KUNST_H, 0, .55, 1.07, KABINE); box(.04, .85, 2.2, M_KUNST_H, 1.05, .5, 0, KABINE); box(.04, .85, 2.2, M_KUNST_H, -1.05, .5, 0, KABINE); // Innenverkleidung
box(.06, .05, .5, M_KUNST, -1.01, .95, .1, KABINE); box(.03, .04, .14, M_CHROM, -1.0, .82, -.25, KABINE); // Armauflage, Türgriff
box(2.1, 1.75, .03, glas, 0, 1.48, -1.13, KABINE); box(2.1, .08, .12, M_KUNST, 0, .6, -1.11, KABINE); box(.03, 1.3, 2.2, glas, -1.12, 1.6, 0, KABINE); box(.03, 1.3, 2.2, glas, 1.12, 1.6, 0, KABINE); box(2.1, 1.2, .03, glas, 0, 1.6, 1.13, KABINE);
// Scheibenwischer, Sonnenblende, Funkgerät, Feuerlöscher, Dachkonsole, Lüftungsdüsen
for (const x of [-.45, .45]) { const w = box(.02, .75, .015, 0x111111, x, .95, -1.16, KABINE); w.rotation.z = x < 0 ? -1.1 : -1.25; }
box(.75, .02, .3, M_KUNST_H, -.1, 2.2, -.92, KABINE).rotation.x = .25;
box(.9, .18, .5, M_KUNST, .45, 2.18, -.6, KABINE); for (let i = 0; i < 6; i++) box(.05, .02, .03, i % 2 ? 0x3cc46a : 0xe2453b, .2 + i * .09, 2.08, -.4, KABINE);
box(.2, .06, .16, 0x1d1d1b, .45, 2.06, -.62, KABINE); box(.06, .02, .02, 0x5cff8a, .4, 2.04, -.53, KABINE);
zyl(.07, .4, 0xc0392b, .85, .32, .85, KABINE, 12); zyl(.03, .08, 0x1d1d1b, .85, .56, .85, KABINE, 8);
for (const x of [-.75, .75]) { zyl(.05, .04, 0x1d1d1b, x, 1.02, -.86, KABINE, 12).rotation.x = Math.PI / 2 - .3; }
// Sitz (luftgefedert, Stoffbezug)
const SITZ = gruppe(0, .12, .35, KABINE); box(.6, .14, .55, M_STOFF, 0, .45, 0, SITZ); box(.6, .8, .14, M_STOFF, 0, .9, .3, SITZ); box(.36, .2, .1, M_STOFF, 0, 1.42, .32, SITZ); box(.12, .2, .5, M_KUNST, .38, .65, 0, SITZ); box(.12, .2, .5, M_KUNST, -.38, .65, 0, SITZ); zyl(.12, .3, 0x1d1d1b, 0, .2, 0, SITZ, 10);
// Augpunkt des Fahrers (Kabine lokal)
const AUGE = new THREE.Vector3(0, 1.45, .16); const AUGE_Y0 = 1.45;
function sitzhoeheSetzen() { const el = document.getElementById('sitzhoehe'); AUGE.y = AUGE_Y0 + (el ? +el.value : 0); }
// Armaturenbrett
const ARMATUR = gruppe(0, .78, -.7, KABINE); box(2.0, .4, .45, M_KUNST, 0, 0, 0, ARMATUR); ARMATUR.rotation.x = .3; // Oberseite zum Fahrer geneigt
{ const hz = box(.68, .025, .13, M_KUNST, 0, .43, -.1, ARMATUR); hz.rotation.x = -.5; box(.025, .1, .14, M_KUNST, .34, .38, -.12, ARMATUR); box(.025, .1, .14, M_KUNST, -.34, .38, -.12, ARMATUR); } // Instrumentenhutze (flach)
const anzeige = panel(.6, .225, 840); anzeige.m.position.set(0, .2, .02); anzeige.m.rotation.x = -.35; ARMATUR.add(anzeige.m); anzeige.m.position.set(0, .33, -.05); anzeige.m.rotation.x = -1.0;
const funk = panel(.62, .12, 900); funk.m.position.set(0, 1.98, -1.05); funk.m.rotation.x = .25; KABINE.add(funk.m);
// Rückfahrkamera-Monitor
const rueckZiel = new THREE.WebGLRenderTarget(320, 200);
const monitor = new THREE.Mesh(new THREE.PlaneGeometry(.26, .16), new THREE.MeshBasicMaterial({ map: rueckZiel.texture })); monitor.position.set(.62, 1.35, -.78); monitor.rotation.set(-.15, -.35, 0); KABINE.add(monitor);
const monitorRahmen = box(.29, .19, .03, 0x111111, .62, 1.35, -.8, KABINE); monitorRahmen.rotation.set(-.15, -.35, 0);
const rueckKamera = new THREE.PerspectiveCamera(80, 1.6, .5, 200); rueckKamera.position.set(0, 4.2, 5.6); rueckKamera.rotation.set(-.55, Math.PI, 0); AUFBAU.add(rueckKamera);
// Lenkrad an der Lenksäule
const LENKSAEULE = gruppe(0, .98, -.27, KABINE); LENKSAEULE.rotation.x = .95; // Lenkradfläche zeigt zum Fahrer, Säule geht schräg nach vorn ins Armaturenbrett
zyl(.03, .45, 0x1d1d1b, 0, -.2, 0, LENKSAEULE, 8);
const LENKRAD = gruppe(0, 0, 0, LENKSAEULE);
const kranz = new THREE.Mesh(new THREE.TorusGeometry(.21, .024, 12, 40), M_LEDER); kranz.rotation.x = Math.PI / 2; LENKRAD.add(kranz);
for (let i = 0; i < 3; i++) { const sp = box(.2, .02, .03, 0x3a3a3a, 0, 0, 0, LENKRAD); const a = i / 3 * Math.PI * 2 + Math.PI / 2; sp.position.set(Math.cos(a) * .1, 0, Math.sin(a) * .1); sp.rotation.y = -a; }
zyl(.075, .05, 0x1d1d1b, 0, .02, 0, LENKRAD, 16); zyl(.045, .052, 0xf2b818, 0, .03, 0, LENKRAD, 16);
const knauf = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), mat(0xe2453b)); knauf.position.set(.21, .02, 0); LENKRAD.add(knauf);
// Fahrhebel rechts (Gas nach vorn drücken, Bremse zurückziehen)
const HEBEL_DREH = gruppe(.43, .72, -.02, KABINE); box(.14, .18, .3, 0x2a2c30, 0, -.09, 0, HEBEL_DREH);
const HEBEL = gruppe(0, 0, 0, HEBEL_DREH); zyl(.015, .26, 0x9aa4aa, 0, .13, 0, HEBEL, 8); const hebelKnauf = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), mat(0x1d1d1b)); hebelKnauf.position.y = .28; HEBEL.add(hebelKnauf);
// Taster auf der Armatur (antippen mit dem Zeigefinger)
const TASTER = [];
const KONSOLE = [-1, 1].map(s => { const g = gruppe(s * .56, .98, -.3, KABINE); g.rotation.set(.55, -s * .35, 0); box(.6, .06, .2, 0x464a50, 0, -.04, 0, g); box(.06, .5, .06, 0x2a2c30, 0, -.3, .02, g); return g; });
function taster(name, text, farbe, x, y, z) { const t = gruppe(x, y, z, KONSOLE[['GURT', 'V', 'N', 'R'].includes(name) ? 0 : 1]); const k = box(.12, .04, .14, farbe, 0, 0, 0, t); const p = panel(.12, .14, 200); p.g.fillStyle = '#1d1d1b'; p.g.font = `${text.length > 2 ? 36 : 80}px ${PIXEL}`; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; p.g.fillText(text, 100, 117); p.auf(); p.m.rotation.x = -Math.PI / 2; p.m.position.set(0, .0205, 0); k.add(p.m); TASTER.push({ name, k, t, an: false, farbe }); return k; }
taster('GURT', 'GURT', 0xe07020, -.21, 0, 0); taster('V', 'V', 0x3cc46a, -.07, 0, 0); taster('N', 'N', 0x9aa4aa, .07, 0, 0); taster('R', 'R', 0xe2453b, .21, 0, 0);
taster('KIPPEN', 'KIPP', 0xffd21f, -.21, 0, 0); taster('HUPE', 'HUPE', 0x70ceec, -.07, 0, 0); taster('LICHT', 'LICHT', 0xf0f0e0, .07, 0, 0); taster('SITZ', 'SITZ', 0x5a6066, .21, 0, 0);
// Mulde (kippbar um die Hinterkante)
const MULDE_DREH = gruppe(0, 3.25, 5.4, AUFBAU);
const MULDE = gruppe(0, 0, -5.4, MULDE_DREH);
box(6.0, .25, 7.1, GELB, 0, .1, 1.85, MULDE); for (const s of [-1, 1]) box(.25, 2.6, 7.1, GELB, s * 3, 1.4, 1.85, MULDE); box(6.0, 3.1, .25, GELB, 0, 1.65, -1.7, MULDE);
box(6.2, .25, 3.7, GELB, -.1, 3.2, -3.5, MULDE); // Schutzdach über der Kabine
for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(.2, 2.5, .2, mat(0xd8a010), s * 3.12, 1.4, -.6 + i * 1.8, MULDE);
for (const s of [-1, 1]) { const nr = panel(1.4, 1.1, 256); nr.g.fillStyle = '#1d1d1b'; nr.g.fillRect(0, 0, nr.w, nr.h); nr.g.fillStyle = '#ffd21f'; nr.g.font = `150px ${PIXEL}`; nr.g.textAlign = 'center'; nr.g.fillText('3', nr.w / 2, 175); nr.auf(); nr.m.material = new THREE.MeshLambertMaterial({ map: nr.t }); nr.m.position.set(s * 3.24, 1.7, 3.6); nr.m.rotation.y = s * Math.PI / 2; MULDE.add(nr.m); }
box(6.2, .12, .12, 0xd8a010, 0, 2.72, 1.85, MULDE); for (let i = 0; i < 5; i++) box(6.0, .15, .15, 0xd8a010, 0, -.08, -1 + i * 1.6, MULDE); // Kantenprofil, Bodenrippen
// Ladung: Gesteinsbrocken in der Mulde
const LADUNG_N = 70, ladungMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.55, 0), mat(0xdcd4c2), LADUNG_N); MULDE.add(ladungMesh);
const ladungPos = []; for (let i = 0; i < LADUNG_N; i++) ladungPos.push([(hash(i, 1) - .5) * 5, .5 + Math.floor(i / 18) * .55 + hash(i, 2) * .3, -1.1 + hash(i, 3) * 6.0, hash(i, 4) * 6, .7 + hash(i, 5) * .7]);
function ladungZeigen(t) { const o = new THREE.Object3D(), n = Math.round(Math.min(1, t / 90) * LADUNG_N); for (let i = 0; i < LADUNG_N; i++) { const p = ladungPos[i]; o.position.set(p[0], p[1], p[2]); o.rotation.set(p[3], p[3] * 2, 0); o.scale.setScalar(i < n ? p[4] : 0); o.updateMatrix(); ladungMesh.setMatrixAt(i, o.matrix); } ladungMesh.instanceMatrix.needsUpdate = true; }
ladungZeigen(0);

/* ---------- Spieler-Rig in der Kabine ---------- */
const rig = gruppe(0, 0, 0, KABINE); rig.add(kamera);
function sitzEinstellen() { if (renderer.xr.isPresenting) { const k = kamera.position; rig.position.set(AUGE.x - k.x, AUGE.y - k.y, AUGE.z - k.z); } else { rig.position.set(0, 0, 0); kamera.position.copy(AUGE); } }
sitzEinstellen();

/* ---------- Hände (Handtracking) ---------- */
const haende = [0, 1].map(i => { const h = renderer.xr.getHand(i); rig.add(h); return { h, greift: false, ziel: null, a0: 0, w0: 0, z0: 0, letztPoke: 0 }; });
const GELENKE = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', 'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip', 'middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip', 'ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip', 'pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'];
const handMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.009, 8, 6), mat(0xe8b894), 50); handMesh.frustumCulled = false; scene.add(handMesh);
const handHandschuh = new THREE.Color(0x3a5a7a), handHaut = new THREE.Color(0xe8b894);
function gelenk(H, n) { const j = H.h.joints && H.h.joints[n]; return j && j.visible !== false ? j.getWorldPosition(new THREE.Vector3()) : null; }
const SCHLAG_GELENKE = ['index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip', 'thumb-tip', 'middle-finger-metacarpal', 'index-finger-phalanx-proximal', 'middle-finger-phalanx-proximal'];
function handGeschlossen(H) { const d = gelenk(H, 'thumb-tip'), z = gelenk(H, 'index-finger-tip'), m = gelenk(H, 'middle-finger-tip'), w = gelenk(H, 'wrist'); if (!d || !z || !w) return false; return d.distanceTo(z) < .03 || (m && m.distanceTo(w) < .1); }
function handPunkt(H) { const a = gelenk(H, 'index-finger-metacarpal'), b = gelenk(H, 'middle-finger-phalanx-proximal'); return a && b ? a.add(b).multiplyScalar(.5) : null; }

/* =========================================================================
   FAHRPHYSIK + FEDERUNG
   ========================================================================= */
const F = { x: START.x, z: START.z, psi: START.psi, v: 0, lenk: 0, gas: 0, brems: 0, richtung: 1, gang: 'N', ladung: 0, drehzahl: 700, gangNr: 1,
  hub: 0, hubV: 0, nick: 0, nickV: 0, wank: 0, wankV: 0, kippen: 0, kippZiel: 0, wackel: 0, letzteHupe: -99, hupe: 0 };
const MASSE_LEER = 62000, P_MAX = 860000, F_ZUG = 300000;
const vorn = () => new THREE.Vector3(-Math.sin(F.psi), 0, -Math.cos(F.psi));
function radPos(lx, lz) { const s = Math.sin(F.psi), c = Math.cos(F.psi); return [F.x + lx * c + lz * s, F.z - lx * s + lz * c]; }
let lenkradWinkel = 0; // rad, ±3π
const KOLL_PUNKTE = [[-2.8, -5.5], [2.8, -5.5], [-2.8, 4.6], [2.8, 4.6], [0, -5.6], [-3, -.5], [3, -.5], [0, 4.7], [-3, 2.4], [3, 2.4]];
function physik(dt) {
  const m = MASSE_LEER + F.ladung * 1000;
  // Lenkung: Lenkrad 1,5 Umdrehungen je Seite = 37° Radeinschlag
  F.lenk = lenkradWinkel / (Math.PI * 3) * .65;
  // Steigung entlang der Fahrtrichtung
  const [fx, fz] = radPos(0, ACHSE_V), [hx, hz] = radPos(0, ACHSE_H), steig = (hoehe(fx, fz) - hoehe(hx, hz)) / RADSTAND;
  let kraft = 0;
  const vAbs = Math.abs(F.v);
  if (F.gang !== 'N' && F.gas > 0) kraft = F.richtung * Math.min(F_ZUG, P_MAX * F.gas / Math.max(1.2, vAbs)) * F.gas;
  if (F.gang === 'R' && vAbs > 3) kraft *= .3; // Rückwärts nur langsam
  kraft -= m * G * steig; // Hangabtrieb
  let bremsKraft = F.brems * .45 * m * G + .028 * m * G; // Bremse + Rollwiderstand (Schotter)
  if (F.gas <= 0 && F.gang !== 'N') bremsKraft += 25000 * Math.min(1, vAbs / 3); // Retarder
  const vNeu = F.v + kraft / m * dt; const brA = bremsKraft / m * dt;
  F.v = Math.abs(vNeu) <= brA ? 0 : vNeu - Math.sign(vNeu) * brA;
  if (F.gang === 'R' && F.v > .2 && F.gas > 0) F.v = Math.max(F.v - 4 * dt, 0);
  F.v = Math.max(-3.5, Math.min(15.5, F.v)); // max. ca. 56 km/h vorwärts
  // Fahrradmodell
  F.psi += F.v / RADSTAND * Math.tan(F.lenk) * dt;
  const v3 = vorn(); let nx = F.x + v3.x * F.v * dt, nz = F.z + v3.z * F.v * dt;
  // Kollision: Sicherheitswall, Bruchwand, Gebäude, Bagger, Anschlag
  let stoss = null;
  for (const [lx, lz] of KOLL_PUNKTE) { const [px, pz] = radPosBei(nx, nz, F.psi, lx, lz); if (!befahrbar(px, pz)) stoss = 'wall'; for (const h of HINDERNISSE) if (h && Math.hypot(px - h.x, pz - h.z) < h.r) stoss = 'objekt'; for (const h of KREISE) if (Math.hypot(px - h.x, pz - h.z) < h.r) stoss = 'objekt'; for (const a of autos) if (Math.abs(px - a.g.position.x) < 3 && Math.abs(pz - a.g.position.z) < 3 && Math.hypot(px - a.g.position.x, pz - a.g.position.z) < 2.6) stoss = 'objekt'; if (inRechteck(px, pz)) stoss = 'objekt'; }
  const [hx2, hz2] = radPosBei(nx, nz, F.psi, 0, 4.7); if (Math.abs(hx2 - KIPPSTELLE.x) < 8 && hz2 > KIPPSTELLE.z - .3 && hz2 < KIPPSTELLE.z + 1.5) stoss = 'anschlag';
  if (stoss) { const wucht = Math.abs(F.v); if (wucht > .8) { F.wackel = Math.min(1.5, .2 + wucht * .18); F.nickV += (F.v > 0 ? 1 : -1) * wucht * .05; tonStoss(wucht); if (stoss !== 'anschlag' || wucht > 2.5) strafe(stoss === 'anschlag' ? 'Zu schnell an den Anschlag!' : stoss === 'wall' ? 'Sicherheitswall gerammt!' : 'Zusammenstoß!', 40); } F.v = stoss === 'anschlag' ? 0 : -F.v * .15; }
  else { F.x = nx; F.z = nz; }
  // Drehzahl / Gänge (Automatik, 6 Gänge)
  const ganggrenzen = [0, 2.6, 4.6, 7, 9.6, 12.4, 99];
  if (F.gang === 'V') { F.gangNr = Math.max(1, ganggrenzen.findIndex(g => vAbs < g)); const lo = ganggrenzen[F.gangNr - 1], hi = ganggrenzen[F.gangNr]; F.drehzahl = 800 + Math.min(1, (vAbs - lo) / (hi - lo)) * 1100 + F.gas * 150; }
  else F.drehzahl = 700 + F.gas * (F.gang === 'N' ? 1300 : 900) + vAbs * 100;
}
function radPosBei(x, z, psi, lx, lz) { const s = Math.sin(psi), c = Math.cos(psi); return [x + lx * c + lz * s, z - lx * s + lz * c]; }
let wellenT = 0;
function federung(dt, t) {
  // Radaufstandshöhen
  const h = reifen.map(r => { const [x, z] = radPos(r.x, r.z); return hoehe(x, z); });
  const yv = (h[0] + h[1]) / 2, yh = (h[2] + h[3]) / 2, yl = (h[0] + h[2]) / 2, yr = (h[1] + h[3]) / 2;
  const basis = (yv + yh) / 2, zielNick = Math.atan2(yv - yh, RADSTAND), zielWank = Math.atan2(yl - yr, SPUR * 2);
  // Fahrgestell folgt dem Boden direkt (Achsen), Aufbau federt nach
  LKW.position.set(F.x, basis, F.z); LKW.rotation.set(0, F.psi, 0, 'YXZ');
  const lastF = 1 + F.ladung / 120; const k = 38 / lastF, c = 6.5;
  // Bodenwellen-Anregung: Differenz Momentanwert zu geglättetem Wert
  F.hubV += (-k * F.hub - c * F.hubV) * dt; F.hub += F.hubV * dt;
  F.nickV += (-k * (F.nick - zielNick) - c * F.nickV - (F.gasRuck || 0)) * dt; F.nick += F.nickV * dt;
  F.wankV += (-k * (F.wank - zielWank) - c * F.wankV - F.v * F.v * Math.tan(F.lenk) / RADSTAND * .004) * dt; F.wank += F.wankV * dt;
  // Stöße aus Bodenwellen: Höhenänderung pro Zeit an jedem Rad
  F.radAlt = F.radAlt || h.slice();
  let anreg = 0; for (let i = 0; i < 4; i++) { anreg += (h[i] - F.radAlt[i]); } F.radAlt = h; anreg = Math.max(-.6, Math.min(.6, anreg)); F.hub = Math.max(-1.2, Math.min(1.2, F.hub)); F.hubV = Math.max(-8, Math.min(8, F.hubV));
  F.hubV += anreg / Math.max(dt, .008) * .09 - (h[0] + h[1] - h[2] - h[3]) * 0;
  F.nickV += Math.max(-.6, Math.min(.6, (h[0] + h[1]) - (F.radAltV ?? (h[0] + h[1])))) * 2.2; F.nickV = Math.max(-3, Math.min(3, F.nickV)); F.wankV = Math.max(-3, Math.min(3, F.wankV)); F.radAltV = h[0] + h[1];
  F.hub = Math.max(-.25, Math.min(.25, F.hub));
  // Schütteln: Fahrbahnrauheit + Motorvibration
  const s = SCHUETTELN, rau = Math.min(1, Math.abs(F.v) / 9) * (befahrbar(F.x, F.z) ? .5 : 1) * (.6 + F.ladung / 150);
  wellenT += dt * (14 + Math.abs(F.v) * 2);
  const zit = (Math.sin(wellenT * 1.7) * .5 + Math.sin(wellenT * 3.1 + 1) * .3 + (Math.random() - .5) * .4) * rau * .012 * s + Math.sin(t * F.drehzahl / 60 * Math.PI) * .0012 * s;
  const stossW = F.wackel * s; F.wackel = Math.max(0, F.wackel - dt * 1.8);
  AUFBAU.position.set((Math.random() - .5) * stossW * .06, F.hub + zit + (Math.random() - .5) * stossW * .08, 0);
  AUFBAU.rotation.set((F.nick - zielNick) * .9 * Math.min(1, s + .3) + zit * .4, 0, -(F.wank - zielWank) * .9 * Math.min(1, s + .3) + (Math.random() - .5) * stossW * .015, 'YXZ');
  LKW.rotation.set(zielNick, F.psi, -zielWank, 'YXZ');
  // Räder drehen und einschlagen
  const drehung = F.v * dt / RADR;
  for (const r of reifen) r.g.rotation.x -= drehung;
  vorneL.rotation.y = vorneR.rotation.y = F.lenk;
  vorneL.rotation.order = vorneR.rotation.order = 'YXZ';
}

/* =========================================================================
   SCHICHT-ABLAUF
   ========================================================================= */
const SP = { phase: 'start', zeit: 0, tonnen: 0, fuhren: 0, strafen: 0, punkte: 0, ziel: null, ladeT: 0, schaufeln: 0, kippT: 0, tempoT: 0, meldT: 0, letzteStrafe: 0, aktiv: false };
let SCHUETTELN = 1;
function funkSpruch(text, farbe = '#ffd21f') { funkSpruchLokal(text, farbe); if (typeof KOOP !== 'undefined' && KOOP.an && KOOP.modus === 'bei' && KOOP.rolle === 'fahrer') koopSenden({ t: 'funk', text, farbe }); }
function funkSpruchLokal(text, farbe = '#ffd21f') {
  const { g, w, h } = funk; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(6,34,63,.88)'; g.fillRect(0, 0, w, h); g.fillStyle = '#70ceec'; g.font = `20px ${PIXEL}`; g.fillText('📻 FUNK', 16, 34);
  g.fillStyle = farbe; g.font = `34px ${TEXT}`; zeilen(g, text, w - 30).slice(0, 3).forEach((z, i) => g.fillText(z, 16, 74 + i * 35)); funk.auf(); SP.meldT = 7; ton(1200, .05, 'square', .03); setTimeout(() => ton(900, .05, 'square', .03), 70);
  if ($('#pcInfo')) $('#pcInfo').textContent = text;
}
function zeilen(g, t, max) { const o = []; let z = ''; for (const w of t.split(' ')) { const n = z ? z + ' ' + w : w; if (g.measureText(n).width > max && z) { o.push(z); z = w; } else z = n; } if (z) o.push(z); return o; }
function strafe(text, p) { if (SP.zeit - SP.letzteStrafe < 2.5) return; SP.letzteStrafe = SP.zeit; SP.strafen += p; funkSpruch('⚠ ' + text + ` (−${p} Punkte)`, '#ff8a7a'); ton(220, .4, 'sawtooth', .06); }
function zielSetzen(z) { SP.ziel = z; markierung.visible = !!z; if (z) markierung.position.set(z.x, hoehe(z.x, z.z) + .05, z.z); }
const markierung = new THREE.Group(); scene.add(markierung);
{ const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 6, 40), new THREE.MeshBasicMaterial({ color: 0x70ceec, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .2; markierung.add(ring);
  const pfeil = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 4), new THREE.MeshBasicMaterial({ color: 0x70ceec })); pfeil.rotation.x = Math.PI; pfeil.position.y = 12; markierung.add(pfeil); markierung.userData.pfeil = pfeil; }
function schichtStart(frei = false) {
  if (KOOP.an) rolleSetzen(KOOP.modus === 'bei' ? KOOP.rolle : 'fahrer');
  Object.assign(SP, { phase: 'zumBagger', zeit: 0, tonnen: 0, fuhren: 0, strafen: 0, aktiv: true, schaufeln: 0, gurt: false, gurtT: 0, frei, tour: frei ? 1 : null, gewaschen: false }); gurtZeigen(); if (typeof tourZeigen === 'function') tourZeigen();
  Object.assign(F, { x: START.x, z: START.z, psi: START.psi, v: 0, ladung: 0, gang: 'N', richtung: 1, kippen: 0, kippZiel: 0 }); if (KOOP.an && KOOP.modus === 'zwei' && !KOOP.host) { F.x = 228; F.z = -130; } lenkradWinkel = 0; ladungZeigen(0); gangSetzen('N');
  zielSetzen({ x: LADESTELLE.x, z: LADESTELLE.z, r: LADESTELLE.r });
  funkSpruch('Herr Ax (Leitstand): Moin SKW 3! Erst anschnallen (GURT), dann Gang V. Die Rampe geht links runter zur Sohle, Bagger steht im Westen. Tempo 30, rechts fahren, SKW 7 kommt Dir entgegen!');
  // Anlasser + Motor hochlaufen
  if (AC) { rauschStoss(1.1, .35, 180); ton(55, 1.1, 'sawtooth', .16, 90); setTimeout(() => ton(90, .5, 'sawtooth', .12, 45), 1050); }
  F.wackel = .9;
}
function gangSetzen(g) {
  if (Math.abs(F.v) > .6 && ((g === 'R' && F.v > 0) || (g === 'V' && F.v < 0))) { funkSpruch('Erst anhalten, dann die Fahrtrichtung wechseln!', '#ff8a7a'); return; }
  if (g === 'R' && SP.aktiv && SP.zeit - F.letzteHupe > 6) strafe('Vor dem Rückwärtsfahren zweimal hupen!', 20);
  F.gang = g; F.richtung = g === 'R' ? -1 : 1; TASTER.forEach(t => { if (['V', 'N', 'R'].includes(t.name)) t.k.material.emissive = new THREE.Color(t.name === g ? 0x555555 : 0); }); ton(400, .05);
}
function hupen() { F.letzteHupe = SP.zeit; F.hupe = .35; }
function kippenUmschalten() {
  if (F.kippZiel === 0) {
    if (Math.abs(F.v) > .3) return funkSpruch('Nur im Stand kippen!', '#ff8a7a');
    if (F.ladung > 0 && SP.phase !== 'kippen') return funkSpruch('Hier nicht kippen! Erst rückwärts an den Anschlag am Brecher.', '#ff8a7a');
    F.kippZiel = 1; ton(180, .6, 'sawtooth', .05, 260);
  } else F.kippZiel = 0;
}
function schichtLogik(dt) {
  if (!SP.aktiv) return;
  SP.zeit += dt;
  if (!SP.gurt && Math.abs(F.v) > 1.5) { SP.gurtT += dt; if (SP.gurtT > 3) { SP.gurtT = -6; strafe('Nicht angeschnallt! GURT-Taster drücken.', 20); } } else if (SP.gurt) SP.gurtT = 0;
  // Tempolimit 30 km/h (Rampe und Sohle)
  if (Math.abs(F.v) * 3.6 > 31 && !imPlateau(F.x, F.z)) { SP.tempoT += dt; if (SP.tempoT > 1.5) { strafe(`Zu schnell: ${Math.round(Math.abs(F.v) * 3.6)} km/h, erlaubt sind 30!`, 15); SP.tempoT = 0; } } else SP.tempoT = 0;
  const [hx, hz] = radPos(0, 4.6);
  if (SP.phase === 'zumBagger') {
    const d = Math.hypot(F.x - LADESTELLE.x, F.z - LADESTELLE.z);
    if (d < LADESTELLE.r && Math.abs(F.v) < .25 && F.gang === 'N') { SP.phase = 'laden'; SP.schaufeln = 0; bagger.phase = 'graben'; bagger.t = 0; funkSpruch('Gut steht er! Bagger lädt: 4 Schaufeln à ca. 22 t. Gang auf N lassen.'); zielSetzen(null); }
    else if (d < LADESTELLE.r && Math.abs(F.v) < .25 && F.gang !== 'N' && !SP.hinweisN) { SP.hinweisN = true; funkSpruch('Zum Beladen Gang auf N stellen.'); }
  }
  if (SP.phase === 'laden') {
    const d = Math.hypot(F.x - LADESTELLE.x, F.z - LADESTELLE.z);
    if (d > LADESTELLE.r + 2) { funkSpruch('Halt! Du bist losgefahren, der Bagger wartet.', '#ff8a7a'); SP.phase = 'zumBagger'; bagger.phase = 'warten'; zielSetzen({ x: LADESTELLE.x, z: LADESTELLE.z }); }
    if (SP.schaufeln >= 4 && bagger.phase === 'warten') { SP.phase = 'zumBrecher'; zielSetzen({ x: KIPPSTELLE.x, z: KIPPSTELLE.z - 7 }); SP.hinweisN = false; funkSpruch(`Voll: ${Math.round(F.ladung)} t. Rauf zum Brecher. Beladen bremst er schlechter!`); }
  }
  if (SP.phase === 'zumBrecher') {
    const ok = Math.abs(hx - KIPPSTELLE.x) < 5 && hz > KIPPSTELLE.z - 2 && Math.abs(Math.atan2(Math.sin(F.psi), Math.cos(F.psi))) < .45;
    if (Math.hypot(F.x - KIPPSTELLE.x, F.z - (KIPPSTELLE.z - 7)) < 25 && !SP.hinweisR) { SP.hinweisR = true; funkSpruch('Wenden, dann zweimal hupen und rückwärts (R) an den Anschlag. Der Monitor zeigt hinten.'); }
    if (ok && Math.abs(F.v) < .2) { SP.phase = 'kippen'; zielSetzen(null); funkSpruch('Steht am Anschlag. Taster KIPP drücken (Taste K)!', '#c9e04a'); brecherTeile.gruen.material.color.setHex(0x3cff7a); brecherTeile.rot.material.color.setHex(0x441111); }
  }
  if (SP.phase === 'kippen') {
    if (F.kippen > .85 && F.ladung > 0) { const ab = Math.min(F.ladung, dt * 35); F.ladung -= ab; ladungZeigen(F.ladung); F.wackel = Math.max(F.wackel, .25); staubWolke(new THREE.Vector3(...radPos(0, 7.5), 0).setY(hoehe(KIPPSTELLE.x, KIPPSTELLE.z) + 1), 3); if (Math.random() < .3) tonRumpeln(); if (F.ladung <= 0) { SP.tonnen += SP.aktuelleLadung || 88; SP.fuhren++; funkSpruch(`Fuhre ${SP.fuhren} im Brecher! Mulde runter (KIPP) und wieder zum Bagger.`, '#c9e04a'); } }
    if (F.ladung <= 0 && F.kippen < .05 && F.kippZiel === 0) { SP.phase = 'zumBagger'; SP.hinweisR = false; zielSetzen({ x: LADESTELLE.x, z: LADESTELLE.z }); brecherTeile.gruen.material.color.setHex(0x114411); brecherTeile.rot.material.color.setHex(0xff3020); }
    if (Math.abs(F.v) > .5 && F.kippen > .1) strafe('Mit gekippter Mulde fahren ist verboten!', 30);
  }
  if (SP.zeit >= SCHICHT && !SP.frei) schichtEnde();
}
function baggerTick(dt, t) {
  const b = bagger; if (!b) return; b.t += dt;
  const zumLkw = Math.atan2(F.x - BAGGER_POS.x, F.z - BAGGER_POS.z) - b.b.rotation.y + Math.PI;
  const ruhe = .2; // Richtung Abbauwand
  const setze = (dreh, ausl, stiel, loeff) => { b.oben.rotation.y += (dreh - b.oben.rotation.y) * Math.min(1, dt * 1.6); b.ausleger.rotation.x += (ausl - b.ausleger.rotation.x) * Math.min(1, dt * 2); b.stiel.rotation.x += (stiel - b.stiel.rotation.x) * Math.min(1, dt * 2); b.loeffel.rotation.x += (loeff - b.loeffel.rotation.x) * Math.min(1, dt * 2.5); };
  if (b.phase === 'warten') setze(ruhe, .55, -1.2, 0);
  if (b.phase === 'graben') { setze(ruhe, b.t < 1.5 ? .1 : .6, b.t < 1.5 ? -.6 : -1.3, b.t < 1.8 ? .5 : -1.0); if (b.t > 1.8) b.inhalt.visible = true; if (b.t > 3) { b.phase = 'schwenken'; b.t = 0; } if (b.t < 1.8 && Math.random() < .2) staubWolke(b.loeffel.getWorldPosition(new THREE.Vector3()), 1); }
  if (b.phase === 'schwenken') { setze(zumLkw, .7, -1.0, -1.0); if (b.t > 2.6) { b.phase = 'auskippen'; b.t = 0; } }
  if (b.phase === 'auskippen') { setze(zumLkw, .7, -1.0, 1.2); if (b.t > .5 && b.inhalt.visible) { b.inhalt.visible = false; const t1 = 20 + Math.random() * 4; F.ladung = Math.min(95, F.ladung + t1); SP.aktuelleLadung = F.ladung; ladungZeigen(F.ladung); SP.schaufeln++; F.wackel = 1.1; F.hubV -= .9; tonRumpeln(1.2); staubWolke(new THREE.Vector3(F.x, LKW.position.y + 5, F.z), 6); funkSpruch(`Schaufel ${SP.schaufeln}/4 · ${Math.round(F.ladung)} t geladen`); } if (b.t > 1.4) { b.t = 0; b.phase = SP.schaufeln >= 4 || SP.phase !== 'laden' ? 'warten' : 'graben'; } }
}
function radladerTick(dt) { if (!radlader) return; radlader.t += dt * .12; const a = radlader.t; radlader.g.position.set(RADLADER_C.x + Math.sin(a) * 24, SOHLE + .1, RADLADER_C.z + Math.cos(a * .7) * 13); radlader.g.rotation.y = Math.atan2(Math.cos(a), -.7 * Math.sin(a * .7)) + Math.PI; const p = radlader.g.position; HINDERNISSE[3] = { x: p.x, z: p.z, r: 3.5 }; }

/* ---------- Staub ---------- */
const STAUB_N = 500, staubPos = new Float32Array(STAUB_N * 3), staubVel = new Float32Array(STAUB_N * 3), staubLeb = new Float32Array(STAUB_N); let staubI = 0;
const staubGeo = new THREE.BufferGeometry(); staubGeo.setAttribute('position', new THREE.BufferAttribute(staubPos, 3));
const staubTex = canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(235,228,210,.9)'); r.addColorStop(1, 'rgba(235,228,210,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
scene.add(new THREE.Points(staubGeo, new THREE.PointsMaterial({ map: staubTex, size: 2.2, transparent: true, opacity: .55, depthWrite: false })));
function staubWolke(p, n) { for (let k = 0; k < n; k++) { staubI = (staubI + 1) % STAUB_N; staubPos.set([p.x + (Math.random() - .5) * 2, p.y + Math.random(), p.z + (Math.random() - .5) * 2], staubI * 3); staubVel.set([(Math.random() - .5) * 1.5, .6 + Math.random(), (Math.random() - .5) * 1.5], staubI * 3); staubLeb[staubI] = 2 + Math.random() * 2; } }
function staubTick(dt) { for (let i = 0; i < STAUB_N; i++) { if (staubLeb[i] <= 0) { staubPos[i * 3 + 1] = -999; continue; } staubLeb[i] -= dt; for (let k = 0; k < 3; k++) staubPos[i * 3 + k] += staubVel[i * 3 + k] * dt; staubVel[i * 3 + 1] *= .98; } staubGeo.attributes.position.needsUpdate = true; }
const dampf = []; function dampfBauen() { for (const q of dampfQuellen) for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false })); scene.add(m); dampf.push({ m, q, t: i / 6 }); } }

/* =========================================================================
   TON: Diesel, Schotter, Rückfahrwarner, Druckluft, Hupe
   ========================================================================= */
let AC = null, motorOsc = [], motorG = null, motorF = null, schotterG = null, schotterF = null, hupeG = null;
function tonStart() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)();
    const master = AC.createGain(); master.gain.value = .9; master.connect(AC.destination);
    motorG = AC.createGain(); motorG.gain.value = 0; motorF = AC.createBiquadFilter(); motorF.type = 'lowpass'; motorF.frequency.value = 400; motorF.Q.value = 2; motorF.connect(motorG).connect(master);
    for (const [typ, mul, vol] of [['sawtooth', 1, .5], ['square', .5, .35], ['sawtooth', 2.01, .15]]) { const o = AC.createOscillator(); o.type = typ; const g = AC.createGain(); g.gain.value = vol; o.connect(g).connect(motorF); o.start(); motorOsc.push({ o, mul }); }
    const len = AC.sampleRate * 2, b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = Math.random() * 2 - 1;
    const sq = AC.createBufferSource(); sq.buffer = b; sq.loop = true; schotterF = AC.createBiquadFilter(); schotterF.type = 'bandpass'; schotterF.frequency.value = 600; schotterF.Q.value = .6; schotterG = AC.createGain(); schotterG.gain.value = 0; sq.connect(schotterF).connect(schotterG).connect(master); sq.start();
    { const ws = AC.createBufferSource(); ws.buffer = b; ws.loop = true; windF = AC.createBiquadFilter(); windF.type = 'lowpass'; windF.frequency.value = 380; windG = AC.createGain(); windG.gain.value = .05; ws.connect(windF).connect(windG).connect(master); ws.start(); }
    hupeG = AC.createGain(); hupeG.gain.value = 0; hupeG.connect(master); for (const f of [330, 415]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = AC.createGain(); g.gain.value = .12; o.connect(g).connect(hupeG); o.start(); }
  } catch (e) {}
}
function ton(f, d = .08, typ = 'square', vol = .05, gleit) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = typ; o.frequency.setValueAtTime(f, t); if (gleit) o.frequency.exponentialRampToValueAtTime(gleit, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
function rauschStoss(d, vol, f) { if (!AC) return; const len = AC.sampleRate * d, b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5); const s = AC.createBufferSource(); s.buffer = b; const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; const g = AC.createGain(); g.gain.value = vol; s.connect(fl).connect(g).connect(AC.destination); s.start(); }
const tonRumpeln = (st = 1) => { rauschStoss(.7 * st, .5 * st, 260); ton(60, .5, 'sine', .25 * st, 35); };
const tonStoss = w => { rauschStoss(.4, Math.min(.8, w * .12), 500); ton(70, .3, 'sine', Math.min(.4, w * .06), 40); };
let pieperT = 0, luftT = 0, vAlt = 0, windF = null, windG = null, vogelT = 3;
function vogel() { if (!AC) return; const t = AC.currentTime, n = 2 + Math.floor(Math.random() * 4), f0 = 2400 + Math.random() * 1800; for (let i = 0; i < n; i++) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t + i * .13); o.frequency.exponentialRampToValueAtTime(f0 * (1.3 + Math.random() * .4), t + i * .13 + .08); g.gain.setValueAtTime(0, t + i * .13); g.gain.linearRampToValueAtTime(.025, t + i * .13 + .02); g.gain.linearRampToValueAtTime(0, t + i * .13 + .1); o.connect(g).connect(AC.destination); o.start(t + i * .13); o.stop(t + i * .13 + .12); } }
function tonTick(dt) {
  if (!AC) return; const t = AC.currentTime, rpm = F.drehzahl, last = Math.max(F.gas, F.ladung / 120);
  if (windG) { const tief = Math.max(0, -LKW.position.y / 54); windG.gain.setTargetAtTime(.035 + Math.min(.08, Math.abs(F.v) * .006) * (1 - tief * .5), t, .3); windF.frequency.setTargetAtTime(300 + Math.abs(F.v) * 40, t, .3); }
  vogelT -= dt; if (vogelT < 0) { vogelT = 3 + Math.random() * 7; if (LKW.position.y > -12 && TAGESZEIT === 'tag') vogel(); }
  for (const m of motorOsc) m.o.frequency.setTargetAtTime(rpm / 60 * 3 * m.mul, t, .05);
  motorG.gain.setTargetAtTime(.1 + F.gas * .14 + last * .05, t, .08); motorF.frequency.setTargetAtTime(260 + rpm * .35 + F.gas * 500, t, .08);
  schotterG.gain.setTargetAtTime(Math.min(.35, Math.abs(F.v) * .03), t, .1); schotterF.frequency.setTargetAtTime(300 + Math.abs(F.v) * 50, t, .1);
  hupeG.gain.setTargetAtTime(F.hupe > 0 ? .6 : 0, t, .02); F.hupe = Math.max(0, F.hupe - dt);
  if (F.gang === 'R') { pieperT -= dt; if (pieperT <= 0) { pieperT = 1; ton(1050, .45, 'square', .045); } }
  if (Math.abs(vAlt) > .5 && Math.abs(F.v) < .05) { rauschStoss(.6, .18, 4000); } vAlt = F.v; // Druckluft beim Anhalten
}

/* =========================================================================
   ANZEIGEN
   ========================================================================= */
const KOMBI_BG = document.createElement('canvas'); KOMBI_BG.width = 840; KOMBI_BG.height = 315;
function rundInstrument(g, x, y, r, max, schritt, txt, rot) {
  const gr = g.createRadialGradient(x, y - r * .3, r * .1, x, y, r); gr.addColorStop(0, '#1c2630'); gr.addColorStop(1, '#070b10'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.lineWidth = r * .07; g.strokeStyle = '#a9b1b8'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#3a444c'; g.beginPath(); g.arc(x, y, r * .93, 0, 7); g.stroke();
  const a0 = Math.PI * .75, a1 = Math.PI * 2.25; if (rot) { g.strokeStyle = '#c0392b'; g.lineWidth = r * .08; g.beginPath(); g.arc(x, y, r * .82, a0 + (a1 - a0) * rot, a1); g.stroke(); }
  for (let v = 0; v <= max + 1e-6; v += schritt / 2) { const a = a0 + (a1 - a0) * v / max, gross = Math.abs(v / schritt - Math.round(v / schritt)) < 1e-6; g.strokeStyle = '#e8ecef'; g.lineWidth = gross ? 3 : 1.5; g.beginPath(); g.moveTo(x + Math.cos(a) * r * (gross ? .72 : .78), y + Math.sin(a) * r * (gross ? .72 : .78)); g.lineTo(x + Math.cos(a) * r * .86, y + Math.sin(a) * r * .86); g.stroke(); if (gross) { g.fillStyle = '#e8ecef'; g.font = `bold ${Math.round(r * .17)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.round(v)), x + Math.cos(a) * r * .56, y + Math.sin(a) * r * .56); } }
  g.fillStyle = '#9fb6cc'; g.font = `${Math.round(r * .13)}px Arial`; g.textAlign = 'center'; g.fillText(txt, x, y + r * .45);
}
(function kombiHintergrund() {
  const g = KOMBI_BG.getContext('2d'), W = 840, H = 315;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#22272c'); gr.addColorStop(1, '#0d1013'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 3000; i++) g.fillRect(Math.random() * W, Math.random() * H, 1, 1);
  rundInstrument(g, 150, 160, 135, 60, 10, 'km/h', 31 / 60); rundInstrument(g, 690, 160, 135, 24, 4, 'x100 U/min', 20 / 24);
  for (const [x, t] of [[330, 'ÖL °C'], [510, 'DIESEL']]) { g.fillStyle = '#070b10'; g.beginPath(); g.arc(x, 90, 50, 0, 7); g.fill(); g.strokeStyle = '#a9b1b8'; g.lineWidth = 4; g.beginPath(); g.arc(x, 90, 50, 0, 7); g.stroke(); g.fillStyle = '#9fb6cc'; g.font = '14px Arial'; g.textAlign = 'center'; g.fillText(t, x, 125); }
  g.fillStyle = '#04080c'; g.fillRect(300, 160, 240, 140); g.strokeStyle = '#3a444c'; g.lineWidth = 3; g.strokeRect(300, 160, 240, 140);
})();
function nadel(g, x, y, r, anteil, farbe = '#ff4a2a') { const a = Math.PI * .75 + Math.PI * 1.5 * Math.max(0, Math.min(1.02, anteil)); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = farbe; g.shadowColor = farbe; g.shadowBlur = 8; g.beginPath(); g.moveTo(-r * .12, -4); g.lineTo(r * .86, -1); g.lineTo(r * .86, 1); g.lineTo(-r * .12, 4); g.fill(); g.restore(); g.fillStyle = '#2a3036'; g.beginPath(); g.arc(x, y, r * .1, 0, 7); g.fill(); }
function anzeigeMalen() {
  const { g } = anzeige; g.drawImage(KOMBI_BG, 0, 0);
  const kmh = Math.abs(F.v) * 3.6; nadel(g, 150, 160, 135, kmh / 60); nadel(g, 690, 160, 135, F.drehzahl / 2400);
  const kl = (x, anteil) => { const a = Math.PI * .8 + Math.PI * 1.4 * anteil; g.strokeStyle = '#ff7a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 90); g.lineTo(x + Math.cos(a) * 40, 90 + Math.sin(a) * 40); g.stroke(); };
  kl(330, Math.min(1, .35 + Math.min(SP.zeit, 120) / 400 + F.gas * .05)); kl(510, Math.max(.1, .92 - SP.zeit / 3000));
  // Mitteldisplay
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = F.gang === 'R' ? '#ff5a4a' : F.gang === 'N' ? '#ffd21f' : '#5cff8a'; g.font = `56px ${PIXEL}`; g.fillText(F.gang === 'V' ? 'D' + F.gangNr : F.gang, 312, 218);
  g.fillStyle = '#e8ecef'; g.font = `24px ${PIXEL}`; g.fillText(`${Math.round(F.ladung)} t`, 420, 196);
  const rest = SP.frei ? SP.zeit : Math.max(0, SCHICHT - SP.zeit); g.fillStyle = '#70ceec'; g.font = `18px ${PIXEL}`; g.fillText(`${SP.frei ? 'FAHRT' : 'REST'} ${Math.floor(rest / 60)}:${String(Math.floor(rest % 60)).padStart(2, '0')}`, 420, 226);
  g.fillStyle = '#9fb6cc'; g.font = `15px ${PIXEL}`; g.fillText(`${Math.round(SP.tonnen)} t · ${SP.fuhren} FUHREN`, 312, 260);
  if (F.kippen > .02) { g.fillStyle = '#ffd21f'; g.fillText(`MULDE ${Math.round(F.kippen * 100)} %`, 312, 288); }
  // Kontrollleuchten
  const leuchte = (x, an, farbe, t) => { g.fillStyle = an ? farbe : '#1a2026'; g.beginPath(); g.arc(x, 290, 9, 0, 7); g.fill(); if (an) { g.fillStyle = '#000'; g.font = 'bold 10px Arial'; g.textAlign = 'center'; g.fillText(t, x, 294); g.textAlign = 'left'; } };
  leuchte(80, !SP.gurt, '#ff3a2a', 'G'); leuchte(110, LICHT_AN, '#5cff8a', 'L'); leuchte(730, F.brems > .1, '#ff3a2a', 'B'); leuchte(760, F.kippen > .02, '#ffd21f', 'K');
  if (SP.ziel) { const dx = SP.ziel.x - F.x, dz = SP.ziel.z - F.z, d = Math.hypot(dx, dz), rel = Math.atan2(-dx, -dz) - F.psi; g.save(); g.translate(505, 255); g.rotate(-rel); g.fillStyle = '#70ceec'; g.beginPath(); g.moveTo(0, -18); g.lineTo(11, 9); g.lineTo(-11, 9); g.fill(); g.restore(); g.fillStyle = '#70ceec'; g.font = `13px ${PIXEL}`; g.textAlign = 'center'; g.fillText(`${Math.round(d)} M`, 505, 292); g.textAlign = 'left'; }
  anzeige.auf();
}

/* =========================================================================
   EINGABE: Handtracking (Lenkrad, Fahrhebel, Taster) + Tastatur/Maus
   ========================================================================= */
const tasten = {}; addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!tasten[k]) einmal(k); tasten[k] = true; }); addEventListener('keyup', e => { tasten[e.key.toLowerCase()] = false; });
function einmal(k) { if (!SP.aktiv) return; if (k === 't' && KOOP.an && KOOP.modus === 'bei') { if (koopIstBeifahrer()) { koopSenden({ t: 'tauschwunsch' }); funkSpruchLokal('Fahrerwechsel angefragt.', '#9fe8ff'); } else KOOP.tauschWunsch = true; return; } if (koopIstBeifahrer() && k !== 'c') { if ('vnkhglr'.includes(k)) funkSpruchLokal('Du bist Beifahrer. T = Fahrerwechsel anfragen.', '#9fe8ff'); return; } if (k === 'v' || k === 'f') gangSetzen('V'); if (k === 'n') gangSetzen('N'); if (k === 'r') gangSetzen('R'); if (k === 'k') kippenUmschalten(); if (k === 'h' || k === ' ') hupen(); if (k === 'g') gurtUmschalten(); if (k === 'c') ansichtWechseln(); if (k === 'l') lichtUmschalten(); }
let blick = { yaw: 0, pitch: -.12 }, ziehen = null;
renderer.domElement.addEventListener('pointerdown', e => { ziehen = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { ziehen = null; });
addEventListener('pointermove', e => { if (!ziehen || renderer.xr.isPresenting) return; blick.yaw -= (e.clientX - ziehen.x) * .004; blick.pitch = Math.max(-1.1, Math.min(.6, blick.pitch - (e.clientY - ziehen.y) * .004)); ziehen = { x: e.clientX, y: e.clientY }; });
const touchKnopf = {}; document.querySelectorAll('[data-t]').forEach(b => { const k = b.dataset.t; b.addEventListener('pointerdown', e => { e.stopPropagation(); touchKnopf[k] = true; if (['v', 'n', 'k', 'h', 'c', 'l'].includes(k)) einmal(k); if (k === 'r2') einmal('r'); if (k === 'gurt') einmal('g'); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { touchKnopf[k] = false; }); });
const hebelZiel = { gas: 0 };
function eingabe(dt) {
  if (window.__auto) { const a = window.__auto(F); lenkradWinkel = a.lenk; F.gas = a.gas; F.brems = a.brems; return; }
  if (renderer.xr.isPresenting) { haendeTick(dt); return; }
  const links = tasten.a || tasten.arrowleft || touchKnopf.l, rechts = tasten.d || tasten.arrowright || touchKnopf.r;
  if (links) lenkradWinkel += 4.5 * dt; if (rechts) lenkradWinkel -= 4.5 * dt;
  if (!links && !rechts && !tasten.shift) lenkradWinkel *= Math.pow(.25, dt); // am PC leicht selbst zentrieren
  lenkradWinkel = Math.max(-Math.PI * 3, Math.min(Math.PI * 3, lenkradWinkel));
  F.gas = (tasten.w || tasten.arrowup || touchKnopf.g) ? 1 : 0; F.brems = (tasten.s || tasten.arrowdown || touchKnopf.b) ? 1 : 0;
}
const tmp = new THREE.Vector3();
function winkelImRad(p) { const l = LENKSAEULE.worldToLocal(p.clone()); return { a: Math.atan2(l.z, l.x), r: Math.hypot(l.x, l.z), y: l.y }; }
function haendeTick(dt) {
  let gasHand = null, lenkDeltas = [];
  for (const H of haende) {
    const zu = handGeschlossen(H), p = handPunkt(H);
    if (!p) { H.greift = false; continue; }
    if (!H.greift && zu) {
      const w = winkelImRad(p); const knaufW = hebelKnauf.getWorldPosition(new THREE.Vector3());
      if (Math.abs(w.r - .21) < .1 && Math.abs(w.y) < .12) { H.greift = true; H.ziel = 'rad'; H.a0 = w.a; H.w0 = lenkradWinkel; ton(300, .03); }
      else if (p.distanceTo(knaufW) < .13) { H.greift = true; H.ziel = 'hebel'; H.z0 = HEBEL_DREH.worldToLocal(p.clone()).z; ton(300, .03); }
    } else if (H.greift && !zu) { H.greift = false; }
    if (H.greift && H.ziel === 'rad') { const w = winkelImRad(p); let d = w.a - H.a0; d = Math.atan2(Math.sin(d), Math.cos(d)); lenkDeltas.push(-d); H.a0 = w.a; }
    if (H.greift && H.ziel === 'hebel') { const z = HEBEL_DREH.worldToLocal(p.clone()).z; gasHand = Math.max(-1, Math.min(1, -(z - H.z0) / .1)); }
    // Taster mit der Zeigefingerspitze antippen
    if (!H.greift) for (const t of TASTER) {
      let drin = false;
      for (const n of SCHLAG_GELENKE) { const q = gelenk(H, n); if (!q) continue; const l = t.k.worldToLocal(q.clone()); if (Math.abs(l.x) < .075 && Math.abs(l.z) < .085 && l.y < .07 && l.y > -.06) { drin = true; break; } }
      const key = 'drin' + H.h.id + t.name;
      if (drin && !t[key] && SP.zeit - (t.zuletzt || -9) > .5) { t.zuletzt = SP.zeit; tasterDruck(t.name); }
      t[key] = drin;
    }
  }
  if (lenkDeltas.length) lenkradWinkel += lenkDeltas.reduce((a, b) => a + b, 0) / lenkDeltas.length;
  lenkradWinkel = Math.max(-Math.PI * 3, Math.min(Math.PI * 3, lenkradWinkel));
  hebelZiel.gas = gasHand ?? hebelZiel.gas * Math.pow(.02, dt); // losgelassen: federt in die Mitte zurück
  F.gas = Math.max(0, hebelZiel.gas); F.brems = Math.max(0, -hebelZiel.gas);
}
function tasterDruck(n) { const t = TASTER.find(x => x.name === n); if (t) { t.k.position.y = -.012; setTimeout(() => t.k.position.y = 0, 160); } ton(700, .04); if (koopIstBeifahrer()) { if (n === 'SITZ') { koopSenden({ t: 'tauschwunsch' }); funkSpruchLokal('Fahrerwechsel angefragt. Sobald Dein Partner anhält, fährst Du.', '#9fe8ff'); } else funkSpruchLokal('Du bist Beifahrer: Dein Partner fährt. SITZ-Taster = Fahrerwechsel anfragen.', '#9fe8ff'); return; } if (n === 'V' || n === 'N' || n === 'R') gangSetzen(n); if (n === 'KIPPEN') kippenUmschalten(); if (n === 'HUPE') hupen(); if (n === 'SITZ') { sitzEinstellen(); funkSpruch('Sitz eingestellt.'); } if (n === 'GURT') gurtUmschalten(); if (n === 'LICHT') lichtUmschalten(); }
function haendeMalen() {
  const o = new THREE.Object3D(); let i = 0;
  if (renderer.xr.isPresenting) for (const H of haende) for (const n of GELENKE) { const p = gelenk(H, n); if (!p || i >= 50) continue; o.position.copy(p); o.scale.setScalar(n.endsWith('tip') ? .9 : 1.1); o.updateMatrix(); handMesh.setMatrixAt(i, o.matrix); handMesh.setColorAt(i, H.greift ? handHandschuh : handHaut); i++; }
  handMesh.count = i; handMesh.instanceMatrix.needsUpdate = true; if (handMesh.instanceColor) handMesh.instanceColor.needsUpdate = true;
}

/* =========================================================================
   VR-MENÜ PER BLICK
   ========================================================================= */
let menuKnoepfe = [], menuGruppe = null, blickZiel = null, blickT = 0;
const ring = new THREE.Mesh(new THREE.RingGeometry(.006, .009, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); ring.position.z = -.5; ring.renderOrder = 999; kamera.add(ring); ring.visible = false;
function vrMenu(titel, zeilenText, knoepfe) {
  vrMenuWeg(); const g = gruppe(0, 0, 0, KABINE); const p = panel(1.3, .8, 1000); g.add(p.m);
  p.g.fillStyle = '#06223f'; p.g.fillRect(0, 0, p.w, p.h); p.g.strokeStyle = '#ffd21f'; p.g.lineWidth = 10; p.g.strokeRect(5, 5, p.w - 10, p.h - 10);
  p.g.fillStyle = '#ffd21f'; p.g.font = `40px ${PIXEL}`; p.g.textAlign = 'center'; p.g.fillText(titel, p.w / 2, 80); p.g.fillStyle = '#fff'; p.g.font = `30px ${TEXT}`; zeilenText.forEach((z, i) => p.g.fillText(z, p.w / 2, 150 + i * 42)); p.auf();
  menuKnoepfe = knoepfe.map((k, i) => { const b = panel(.5, .13, 400); b.g.fillStyle = k.farbe || '#ffd21f'; b.g.fillRect(0, 0, b.w, b.h); b.g.fillStyle = '#1d1d1b'; b.g.font = `30px ${PIXEL}`; b.g.textAlign = 'center'; b.g.textBaseline = 'middle'; b.g.fillText(k.text, b.w / 2, b.h / 2); b.auf(); { const zwei = knoepfe.length > 2, reihe = zwei ? Math.floor(i / 2) : 0, spalte = zwei ? i % 2 : i, n = zwei ? Math.min(2, knoepfe.length - reihe * 2) : knoepfe.length; b.m.position.set((spalte - (n - 1) / 2) * .58, (zwei ? -.12 - reihe * .16 : -.28), .01); } b.m.userData.aktion = k.aktion; g.add(b.m); return b.m; });
  g.position.set(AUGE.x, AUGE.y + .02, AUGE.z - .55); g.scale.setScalar(.45); g.traverse(o => { if (o.material) { o.material.depthTest = false; o.renderOrder = menuKnoepfe.includes(o) ? 22 : 20; } }); menuGruppe = g; ring.visible = true;
}
function vrMenuWeg() { if (menuGruppe) KABINE.remove(menuGruppe); menuGruppe = null; menuKnoepfe = []; ring.visible = false; blickZiel = null; if (typeof zeiger !== 'undefined') for (const Z of zeiger) { Z.lin.visible = Z.pkt.visible = false; Z.ziel = null; } }
const ray = new THREE.Raycaster();
function blickTick(dt) {
  if (!menuKnoepfe.length) return;
  // Knopf mit der Hand antippen oder draufhauen
  for (const H of haende) for (const n of SCHLAG_GELENKE) { const q = gelenk(H, n); if (!q) continue; for (const k of menuKnoepfe) { const l = k.worldToLocal(q.clone()); if (Math.abs(l.x) < .27 && Math.abs(l.y) < .075 && l.z < .14 && l.z > -.1) { menuDruck(k); return; } } }
  const xc = renderer.xr.getCamera(), p = new THREE.Vector3(), q = new THREE.Quaternion(); xc.getWorldPosition(p); xc.getWorldQuaternion(q);
  const hover = zeigerTick();
  ray.set(p, new THREE.Vector3(0, 0, -1).applyQuaternion(q)); const h = ray.intersectObjects(menuKnoepfe)[0], z = h ? h.object : null;
  menuKnoepfe.forEach(k => k.scale.setScalar(k === z || k === hover ? 1.08 : 1));
  if (z !== blickZiel) { blickZiel = z; blickT = 0; }
  if (z) { blickT += dt; ring.scale.setScalar(1 + blickT * 2); if (blickT > .8) menuDruck(z); } else ring.scale.setScalar(1);
}

/* =========================================================================
   GEGENVERKEHR: SKW 7 pendelt zwischen Sohle und Brecher (Rechtsverkehr)
   ========================================================================= */
const KI_PFAD = (() => {
  const P = [], SP_ = 4.9, n = RAMPE.length;
  const richt = i => { const a = RAMPE[Math.max(0, i - 1)], b = RAMPE[Math.min(n - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); return { fx: dx / l, fz: dz / l, rx: -dz / l, rz: dx / l }; };
  for (let i = 0; i < n; i++) { const r = richt(i); P.push({ x: RAMPE[i].x + r.rx * SP_, z: RAMPE[i].z + r.rz * SP_ }); }
  { const r = richt(n - 1), c = RAMPE[n - 1]; for (let k = 1; k < 12; k++) { const a = k / 12 * Math.PI; P.push({ x: c.x + r.rx * SP_ * Math.cos(a) + r.fx * SP_ * 1.6 * Math.sin(a), z: c.z + r.rz * SP_ * Math.cos(a) + r.fz * SP_ * 1.6 * Math.sin(a), halt: k === 6 ? 9 : 0, kurve: true, voll: true }); } }
  for (let i = n - 1; i >= 0; i--) { const r = richt(i); P.push({ x: RAMPE[i].x - r.rx * SP_, z: RAMPE[i].z - r.rz * SP_, voll: true }); }
  { const r = richt(0), c = RAMPE[0]; for (let k = 1; k < 12; k++) { const a = k / 12 * Math.PI; P.push({ x: c.x - r.rx * SP_ * Math.cos(a) - r.fx * SP_ * 1.6 * Math.sin(a), z: c.z - r.rz * SP_ * Math.cos(a) - r.fz * SP_ * 1.6 * Math.sin(a), halt: k === 6 ? 7 : 0, kurve: true }); } }
  let s = 0; for (let i = 0; i < P.length; i++) { P[i].s = s; const b = P[(i + 1) % P.length]; P[i].l = Math.hypot(b.x - P[i].x, b.z - P[i].z); s += P[i].l; } P.laenge = s; return P;
})();
const KI = { s: KI_PFAD.laenge * .52, v: 0, i: 0, warte: 0, hupT: 0, gehalten: -1, g: null, raeder: [], ladung: null, staubT: 0, x: 0, z: 0 };
(function kiBauen() {
  const g = gruppe(0, 0, 0, scene), a = gruppe(0, 0, 0, g); KI.g = g; KI.a = a;
  for (const [x, z, d] of [[-2.25, -2.6, 0], [2.25, -2.6, 0], [-2.35, 2, 1], [2.35, 2, 1], [-3.35, 2, 1], [3.35, 2, 1]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, .95, 20), REIFEN_MAT); r.rotation.z = Math.PI / 2; r.position.set(x, 1.35, z); g.add(r); KI.raeder.push(r); const f = zyl(.75, 1.0, 0xc8a020, x, 1.35, z, g, 10); f.rotation.z = Math.PI / 2; }
  box(2.4, 1.2, 9, STAHL, 0, 1.9, -.2, a); box(6.4, .25, 2.8, GELB, 0, 3.55, -3.4, a); box(2.6, 1.8, 2.6, GELB, 0, 2.6, -4.3, a); box(2.6, 1.6, .2, 0x2a2c30, 0, 2.5, -5.62, a);
  const k = gruppe(-1.75, 3.68, -3.15, a); box(2.2, 2.35, 2.3, GELB, 0, 1.18, 0, k); box(2.25, 1.1, 2.0, 0x1e2a33, 0, 1.6, -.2, k); box(2.0, 1.1, 2.35, 0x1e2a33, 0, 1.6, .02, k);
  const m = gruppe(0, 3.25, 0, a); box(6.0, .25, 7.1, GELB, 0, .1, 1.85, m); for (const sx of [-1, 1]) box(.25, 2.6, 7.1, GELB, sx * 3, 1.4, 1.85, m); box(6.0, 3.1, .25, GELB, 0, 1.65, -1.7, m); box(6.2, .25, 3.7, GELB, -.1, 3.2, -3.5, m);
  const nr = panel(1.6, .8, 256); nr.g.fillStyle = '#ffd21f'; nr.g.fillRect(0, 0, nr.w, nr.h); nr.g.fillStyle = '#1d1d1b'; nr.g.font = `90px ${PIXEL}`; nr.g.textAlign = 'center'; nr.g.fillText('7', nr.w / 2, 110); nr.auf(); nr.m.position.set(1.6, 1.6, -1.86); m.add(nr.m); const nr2 = nr.m.clone(); nr2.rotation.y = Math.PI; nr2.position.set(0, 1.7, 5.43); m.add(nr2);
  KI.ladung = gruppe(0, 0, 0, m); for (let i = 0; i < 22; i++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.8 + hash(i, 3) * .5, 0), mat(0xdcd4c2)); st.position.set((hash(i, 1) - .5) * 4.6, 1 + hash(i, 2) * 1.2, -1 + hash(i, 4) * 5.6); KI.ladung.add(st); }
  for (const sx of [-.9, .9]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .1), new THREE.MeshBasicMaterial({ color: 0xfff6d0 })); l.position.set(sx, 3.3, -4.75); a.add(l); }
  const rund = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff9a1f })); rund.position.set(0, 2.5, 0); k.add(rund); KI.rund = rund;
})();
function kiPunkt(s) { const P = KI_PFAD; s = ((s % P.laenge) + P.laenge) % P.laenge; let i = KI.i; while (!(P[i].s <= s && s < P[i].s + P[i].l)) i = (i + 1) % P.length; KI.i = i; const a = P[i], b = P[(i + 1) % P.length], t = (s - a.s) / a.l; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, i }; }
function kiTick(dt, t) {
  const P = KI_PFAD, hier = kiPunkt(KI.s), p = P[hier.i], vorne = kiPunkt(KI.s + 4), hinten = kiPunkt(KI.s - 4); kiPunkt(KI.s);
  const fx = vorne.x - hinten.x, fz = vorne.z - hinten.z, fl = Math.hypot(fx, fz) || 1;
  // Ziel-Tempo: 23 km/h, Kurven langsam, Halt zum Laden/Kippen, bremsen vor dem Spieler
  let soll = p.kurve ? 2.5 : 6.4;
  if (p.halt && KI.gehalten !== hier.i) { KI.warte = p.halt; KI.gehalten = hier.i; }
  if (KI.warte > 0) { KI.warte -= dt; soll = 0; if (KI.warte <= 0 && p.halt) KI.gehalten = hier.i; }
  if (!p.halt && KI.gehalten !== -1 && hier.i !== KI.gehalten) KI.gehalten = KI.gehalten; // bleibt gemerkt bis zum nächsten Halt
  const dx = F.x - hier.x, dz = F.z - hier.z, d = Math.hypot(dx, dz), vorAus = (dx * fx + dz * fz) / fl;
  KI.dSpieler = d;
  let blockiert = false;
  if (vorAus > 0 && vorAus < 30 && Math.abs((dx * -fz + dz * fx) / fl) < 5.6) { blockiert = true; soll = Math.min(soll, Math.max(0, (vorAus - 13) * .4)); }
  if (blockiert && KI.v < .3) { KI.hupT += dt; if (KI.hupT > 5) { KI.hupT = -4; kiHupen(); if (SP.aktiv) funkSpruch('SKW 7: Kollege, Du stehst auf meiner Spur! Rechts halten.', '#ffb36b'); } } else if (!blockiert) KI.hupT = 0;
  KI.v += Math.max(-2.2 * dt, Math.min(.7 * dt, soll - KI.v)); KI.s += KI.v * dt;
  const y = hoehe(hier.x, hier.z), yv = hoehe(vorne.x, vorne.z), yh = hoehe(hinten.x, hinten.z);
  KI.g.position.set(hier.x, y + Math.sin(t * 9 + hier.x) * .03 * Math.min(1, KI.v / 3), hier.z); KI.g.rotation.set(Math.atan2(yv - yh, 8), Math.atan2(-fx, -fz), 0, 'YXZ');
  KI.a.rotation.set(Math.sin(t * 2.1) * .012 * Math.min(1, KI.v / 3), 0, Math.sin(t * 1.7 + 1) * .015 * Math.min(1, KI.v / 3));
  for (const r of KI.raeder) r.rotation.x -= KI.v / 1.35 * dt;
  KI.ladung.visible = !!p.voll; KI.rund.material.color.setHex(Math.sin(t * 8) > 0 ? 0xff9a1f : 0x552200); KI.x = hier.x; KI.z = hier.z;
  HINDERNISSE[4] = { x: hier.x + fx / fl * 3.4, z: hier.z + fz / fl * 3.4, r: 3.2 }; HINDERNISSE[5] = { x: hier.x - fx / fl * 3.4, z: hier.z - fz / fl * 3.4, r: 3.2 };
  KI.staubT -= dt; if (KI.v > 3 && KI.staubT <= 0 && d < 160) { KI.staubT = .12; staubWolke(new THREE.Vector3(hier.x - fx / fl * 5 + (Math.random() - .5) * 5, y + .6, hier.z - fz / fl * 5), 1); }
  // Rechtsverkehr auf der Rampe prüfen, wenn SKW 7 entgegenkommt
  if (SP.aktiv && Math.abs(F.v) > 2 && d < 70) {
    const r = naechsterRampenpunkt(F.x, F.z);
    if (r.d < BAHN + .5 && !imPlateau(F.x, F.z)) {
      const A = RAMPE[r.i], B = RAMPE[r.i + 1], ax = B.x - A.x, az = B.z - A.z, al = Math.hypot(ax, az), seite = ((F.x - A.x) * -az + (F.z - A.z) * ax) / al;
      const v3 = vorn(), runter = (v3.x * ax + v3.z * az) * F.v > 0, falsch = runter ? seite < -1.2 : seite > 1.2;
      const kommtEntgegen = (fx * (F.x - hier.x) + fz * (F.z - hier.z)) > 0;
      if (falsch && kommtEntgegen) strafe('Rechts fahren! Gegenverkehr auf der Rampe.', 25);
    }
  }
}
function kiHupen() { if (!AC) return; const dd = Math.max(.08, 1 - (KI.dSpieler || 99) / 150); for (const f of [300, 380]) ton(f, .6, 'sawtooth', .07 * dd); }

/* =========================================================================
   KLICK-STRAHL: mit der Hand (oder Controller) auf Menüknöpfe zeigen und kneifen
   ========================================================================= */
const zeiger = [0, 1].map(i => {
  const c = renderer.xr.getController(i); rig.add(c);
  const lin = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0x70ceec, transparent: true, opacity: .85, depthTest: false }));
  lin.renderOrder = 30; lin.visible = false; c.add(lin);
  const pkt = new THREE.Mesh(new THREE.SphereGeometry(.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); pkt.renderOrder = 31; pkt.visible = false; scene.add(pkt);
  const Z = { c, lin, pkt, an: false, ziel: null };
  c.addEventListener('connected', () => { Z.an = true; }); c.addEventListener('disconnected', () => { Z.an = false; Z.lin.visible = Z.pkt.visible = false; });
  c.addEventListener('select', () => { const k = Z.ziel || blickZiel || (menuKnoepfe.length === 1 ? menuKnoepfe[0] : null); if (k && menuKnoepfe.includes(k)) menuDruck(k); });
  return Z;
});
const zRay = new THREE.Raycaster(), zPos = new THREE.Vector3(), zRicht = new THREE.Vector3(), zQ = new THREE.Quaternion();
function zeigerTick() {
  const offen = menuKnoepfe.length > 0 && renderer.xr.isPresenting; let hover = null;
  for (const Z of zeiger) {
    Z.ziel = null; if (!offen || !Z.an) { Z.lin.visible = Z.pkt.visible = false; continue; }
    Z.c.getWorldPosition(zPos); Z.c.getWorldQuaternion(zQ); zRicht.set(0, 0, -1).applyQuaternion(zQ); zRay.set(zPos, zRicht);
    const alle = [...menuKnoepfe, menuGruppe.children[0]], h = zRay.intersectObjects(alle)[0];
    Z.lin.visible = true; Z.lin.scale.z = h ? h.distance / rig.scale.z : 1.2;
    if (h) { Z.pkt.visible = true; Z.pkt.position.copy(h.point); if (menuKnoepfe.includes(h.object)) { Z.ziel = h.object; hover = h.object; } } else Z.pkt.visible = false;
    Z.lin.material.color.setHex(Z.ziel ? 0xffd21f : 0x70ceec);
  }
  return hover;
}
function menuDruck(k) { const a = k.userData.aktion; vrMenuWeg(); ton(1200, .08); ton(1600, .06); a(); }
// Am Bildschirm: Menüknöpfe auch mit der Maus anklicken
renderer.domElement.addEventListener('click', e => {
  if (!menuKnoepfe.length || renderer.xr.isPresenting) return;
  const r = renderer.domElement.getBoundingClientRect(); zRay.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), kamera);
  const h = zRay.intersectObjects(menuKnoepfe)[0]; if (h) menuDruck(h.object);
});

/* =========================================================================
   ENDE DER SCHICHT
   ========================================================================= */
const ONLINE = (() => {
  const C = window.KALK_CONFIG || {}, url = (C.supabaseUrl || '').replace(/\/+$/, ''), key = C.supabaseKey || '';
  const kopf = () => { const h = { apikey: key, 'Content-Type': 'application/json' }; if (key.startsWith('eyJ')) h.Authorization = 'Bearer ' + key; return h; };
  const sauber = n => String(n || '').toUpperCase().replace(/[^A-Z0-9ÄÖÜ _-]/g, '').trim().slice(0, 12) || 'AZUBI';
  return { an: !!(url && key), sauber,
    laden: async (n = 10) => { const r = await fetch(`${url}/rest/v1/bestenliste?select=name,punkte,lkw,sohle&spiel=eq.spiel6&order=punkte.desc&limit=${n}`, { headers: kopf() }); if (!r.ok) throw new Error(r.status); return r.json(); },
    eintragen: async e => { const r = await fetch(`${url}/rest/v1/bestenliste`, { method: 'POST', headers: { ...kopf(), Prefer: 'return=minimal' }, body: JSON.stringify({ spiel: 'spiel6', name: sauber(e.name), punkte: Math.min(5e7, Math.max(0, Math.round(e.punkte))), lkw: Math.min(10000, e.fuhren | 0), sohle: Math.min(10000, Math.round(e.tonnen)), reihen: Math.min(100000, e.strafen | 0), sterne: 0 }) }); if (!r.ok) throw new Error(r.status); } };
})();
async function listeZeigen(el, ich) {
  if (!ONLINE.an) return; el.innerHTML = '<p class="fein">Bestenliste lädt …</p>';
  try { const l = await ONLINE.laden(10); el.innerHTML = l.length ? `<p class="unter">🏆 BESTENLISTE SKW-SCHICHT</p><table style="width:100%;font-size:18px;border-collapse:collapse">${l.map((e, i) => `<tr style="${ich && e.name === ich.name && e.punkte === ich.punkte ? 'color:#ffd21f' : ''}"><td>${i + 1}.</td><td>${e.name}</td><td style="text-align:right">${e.sohle} t</td><td style="text-align:right">${e.punkte.toLocaleString('de-DE')}</td></tr>`).join('')}</table>` : '<p class="fein">Noch keine Einträge. Sei die/der Erste!</p>'; }
  catch (e) { el.innerHTML = '<p class="fein">Bestenliste gerade nicht erreichbar.</p>'; }
}
function schichtEnde() {
  if (KOOP.an && KOOP.modus === 'bei' && KOOP.rolle === 'fahrer') koopSenden({ t: 'ende' });
  SP.aktiv = false; F.gas = 0; F.brems = 1; const punkte = Math.max(0, Math.round(SP.tonnen * 10 - SP.strafen * 5)), best = +localStorage.getItem('skw-best') || 0, rekord = punkte > best; if (rekord) localStorage.setItem('skw-best', punkte);
  const sterne = SP.tonnen > 0 ? 1 + (SP.fuhren >= 2 ? 1 : 0) + (SP.strafen <= 20 ? 1 : 0) : 0, sternTxt = '★'.repeat(sterne) + '☆'.repeat(3 - sterne);
  const sicher = SP.strafen === 0 ? 'Vorbildlich sicher!' : SP.strafen < 60 ? 'Meistens sicher.' : 'Da musst Du noch an der Sicherheit arbeiten.';
  if (renderer.xr.isPresenting) vrMenu('SCHICHTENDE ' + sternTxt, [`${Math.round(SP.tonnen)} t in ${SP.fuhren} Fuhren`, `Strafpunkte: ${SP.strafen} · ${sicher}`, `Punkte: ${punkte}${rekord ? ' · NEUER REKORD!' : ` · Rekord: ${best}`}`, 'Knopf antippen, anschauen oder mit dem Strahl zeigen und kneifen'], [{ text: 'NEUE SCHICHT', aktion: schichtStart }]);
  else { $('#ergebnisBox').innerHTML = `<p class="unter">SCHICHTENDE</p><p style="font-size:44px;color:#ffd21f;margin:0;letter-spacing:6px">${sternTxt}</p><h1>${Math.round(SP.tonnen)} <span>TONNEN</span></h1><div class="stat"><div>FUHREN<b>${SP.fuhren}</b></div><div>STRAFPUNKTE<b>${SP.strafen}</b></div><div>PUNKTE<b>${punkte}</b></div><div>REKORD<b>${Math.max(best, punkte)}</b></div></div><p class="fein">${sicher} Echte SKW-Fahrer/-innen lernen den Beruf z. B. als Baugeräteführer/-in (3 Jahre).</p>${ONLINE.an ? `<div id="eintrag" class="reihe" style="display:flex;gap:8px"><input id="name" maxlength="12" placeholder="DEIN NAME" value="${localStorage.getItem('skw-name') || ''}" style="flex:1;font:inherit;font-size:20px;padding:8px;background:#000;color:#fff;border:0;box-shadow:0 0 0 3px #70ceec"><button class="k" id="senden">EINTRAGEN</button></div>` : ''}<div id="liste"></div><button class="k gelb" id="nochmal">NEUE SCHICHT</button><p class="fein"><a href="../">← Alle Spiele</a></p>`; $('#ergebnis').hidden = false; $('#nochmal').onclick = () => { $('#ergebnis').hidden = true; schichtStart(); };
    listeZeigen($('#liste'));
    const sb = $('#senden'); if (sb) sb.onclick = async () => { const n = ONLINE.sauber($('#name').value); localStorage.setItem('skw-name', n); sb.disabled = true; sb.textContent = '…';
      try { await ONLINE.eintragen({ name: n, punkte, fuhren: SP.fuhren, tonnen: SP.tonnen, strafen: SP.strafen }); $('#eintrag').innerHTML = '<p class="fein" style="color:#c9e04a">✔ Eingetragen!</p>'; listeZeigen($('#liste'), { name: n, punkte }); }
      catch (e) { $('#eintrag').innerHTML = '<p class="fein">Eintragen gerade nicht möglich. Dein Rekord ist im Browser gespeichert.</p>'; } }; }
}


/* =========================================================================
   GURT, SPIEGEL, NAVI, KOMFORT-TUNNEL, HÄNDE, GRAFIKSTUFE
   ========================================================================= */
const gurtBand = box(.07, .78, .012, 0x1d1d1b, .02, 1.18, .07, KABINE); gurtBand.rotation.z = .62; const gurtSchloss = box(.06, .04, .03, 0xb8bcbe, -.2, .86, .1, KABINE); gurtBand.visible = gurtSchloss.visible = false;
function gurtZeigen() { gurtBand.visible = gurtSchloss.visible = !!SP.gurt; const t = TASTER.find(x => x.name === 'GURT'); if (t) t.k.material.emissive = new THREE.Color(SP.gurt ? 0x553300 : 0); }
function gurtUmschalten() { if (!SP.aktiv) return; if (SP.gurt && Math.abs(F.v) > .5) { funkSpruch('Während der Fahrt bleibt der Gurt dran!', '#ff8a7a'); return; } SP.gurt = !SP.gurt; gurtZeigen(); rauschStoss(.12, .25, 2500); ton(SP.gurt ? 1800 : 900, .05, 'square', .04); funkSpruch(SP.gurt ? 'Klick! Angeschnallt. Gang V einlegen und los.' : 'Gurt gelöst.'); }

// Rückspiegel (links an der Kabine, rechts vorn am Deck) mit echtem Spiegelbild
const SPIEGEL = [];
function spiegel(eltern, pos, normY, groesse, camPos, camY) {
  const rt = new THREE.WebGLRenderTarget(160, 256); const geo = new THREE.PlaneGeometry(groesse[0], groesse[1]); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const g = gruppe(...pos, eltern); g.rotation.y = normY; box(groesse[0] + .05, groesse[1] + .05, .05, 0x1d1d1b, 0, 0, -.03, g);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xd8e4ea })); m.position.z = .002; g.add(m);
  const cam = new THREE.PerspectiveCamera(26, groesse[0] / groesse[1], .5, 350); cam.position.set(...camPos); cam.rotation.set(-.06, camY, 0, 'YXZ'); eltern.add(cam);
  SPIEGEL.push({ rt, cam, m }); return g;
}
spiegel(KABINE, [-1.52, 1.68, -.98], .9, [.26, .42], [-1.6, 1.7, -.95], Math.PI - .2);
box(.4, .025, .025, 0x1d1d1b, -1.32, 1.9, -1.08, KABINE).rotation.y = .3; box(.025, .22, .025, 0x1d1d1b, -1.5, 1.8, -1.0, KABINE);
spiegel(AUFBAU, [3.3, 5.0, -4.72], -1.22, [.42, .66], [3.38, 5.0, -4.7], Math.PI + .22);
box(.05, .8, .05, 0x1d1d1b, 3.22, 4.6, -4.72, AUFBAU);
let spiegelI = 0;
function spiegelRendern() {
  if (QUALI === 'schnell') return; spiegelI++;
  const welche = QUALI === 'hoch' ? [SPIEGEL[spiegelI % 2]] : (spiegelI % 3 === 0 ? [SPIEGEL[(spiegelI / 3) % 2 | 0]] : []);
  if (!welche.length) return; const xr = renderer.xr.enabled, ziel = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
  for (const S of welche) { renderer.setRenderTarget(S.rt); renderer.render(scene, S.cam); }
  renderer.setRenderTarget(ziel); renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = sh;
}

// Navi auf dem Monitor (wenn nicht rückwärts gefahren wird)
const naviC = document.createElement('canvas'); naviC.width = 416; naviC.height = 256; const ng = naviC.getContext('2d'); const naviTex = new THREE.CanvasTexture(naviC); naviTex.colorSpace = THREE.SRGBColorSpace;
const naviMat = new THREE.MeshBasicMaterial({ map: naviTex, toneMapped: false }), kameraMat = monitor.material;
const NK = .5, nw = (x, z) => [208 + (x - 20) * NK, 128 + z * NK];
const naviBG = document.createElement('canvas'); naviBG.width = 416; naviBG.height = 256;
(function naviHintergrund() {
  const g = naviBG.getContext('2d'); g.fillStyle = '#0d1b24'; g.fillRect(0, 0, 416, 256);
  const kontur = u => { g.beginPath(); for (let i = 0; i <= 180; i++) { const th = i / 180 * Math.PI * 2 - Math.PI, rr = randR(th) - u; const [x, y] = nw(Math.cos(th) * rr, Math.sin(th) * rr); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
  g.fillStyle = '#20303a'; kontur(0); g.fill();
  for (let k = 1; k <= STUFEN; k++) { g.beginPath(); for (let i = 0; i <= 180; i++) { const th = i / 180 * Math.PI * 2 - Math.PI, rr = randR(th) - k * stufeZ(th); const [x, y] = nw(Math.cos(th) * rr, Math.sin(th) * rr); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.strokeStyle = `rgba(160,190,200,${.18 + k * .05})`; g.lineWidth = 1; g.stroke(); if (k === STUFEN) { g.fillStyle = '#2a3c44'; g.fill(); } }
  for (const t of TEICHE) { const [x, y] = nw(t.x, t.z); g.beginPath(); g.ellipse(x, y, t.rx * NK, t.rz * NK, 0, 0, 7); g.fillStyle = '#2f8f80'; g.fill(); }
  { const [a, b] = nw(PLATEAU.x0, PLATEAU.z0), [c, d] = nw(PLATEAU.x1, PLATEAU.z1); g.fillStyle = '#34444c'; g.fillRect(a, b, c - a, d - b); }
  g.beginPath(); RAMPE.forEach((p, i) => { const [x, y] = nw(p.x, p.z); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = '#c9bf94'; g.lineWidth = BAHN * 2 * NK; g.lineJoin = g.lineCap = 'round'; g.stroke();
  const punkt = (p, farbe, txt) => { const [x, y] = nw(p.x, p.z); g.fillStyle = farbe; g.fillRect(x - 4, y - 4, 8, 8); g.font = '11px monospace'; g.fillText(txt, x + 6, y + 4); };
  punkt({ x: KIPPSTELLE.x, z: KIPPSTELLE.z + 8 }, '#ffd21f', 'BRECHER'); punkt(BAGGER_POS, '#ff9a3a', 'BAGGER'); punkt({ x: 234, z: -160 }, '#8fb0c0', 'WERKST.');
  g.fillStyle = '#70ceec'; g.font = 'bold 13px monospace'; g.fillText('N', 8, 18); g.beginPath(); g.moveTo(12, 22); g.lineTo(8, 32); g.lineTo(16, 32); g.fill();
})();
const naviBG2 = document.createElement('canvas'); naviBG2.width = 416; naviBG2.height = 256; const NK2 = .2, nw2 = (x, z) => [208 + (x - 60) * NK2, 128 + (z - 40) * NK2];
(function naviUebersicht() {
  const g = naviBG2.getContext('2d'); g.fillStyle = '#16261c'; g.fillRect(0, 0, 416, 256);
  const poly = (pts, farbe) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = nw2(p.x, p.z); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fillStyle = farbe; g.fill(); };
  poly(WERKSHOF_PX.map(p => bild(p[0], p[1])), '#3a4448'); poly(RAND_PX.map(p => bild(p[0], p[1])), '#2a3c44');
  for (const w of FAHRWEGE) { g.beginPath(); w.pts.forEach((p, i) => { const [x, y] = nw2(p.x, p.z); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = w.hb > 6.2 ? '#b8b8b0' : '#8a8a84'; g.lineWidth = w.hb > 6.2 ? 3 : 2; g.stroke(); }
  g.beginPath(); RAMPE.forEach((p, i) => { const [x, y] = nw2(p.x, p.z); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = '#c9bf94'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#9fd'; g.font = '10px monospace'; const [ax, ay] = nw2(-100, -200); g.fillText('AARSTRASSE', ax, ay - 8); const [kx, ky] = nw2(250, 20); g.fillText('KALKWERK', kx + 10, ky);
})();
function naviMalen() {
  const weit = Math.hypot(F.x - 20, F.z) > 235; const nwA = weit ? nw2 : nw;
  ng.drawImage(weit ? naviBG2 : naviBG, 0, 0);
  if (SP.ziel) { const [x, y] = nwA(SP.ziel.x, SP.ziel.z), r = 6 + (performance.now() / 120 % 6); ng.strokeStyle = '#70ceec'; ng.lineWidth = 2; ng.beginPath(); ng.arc(x, y, r, 0, 7); ng.stroke(); }
  if (SP.frei && TOUR[SP.tour]) { const z = TOUR[SP.tour], [x, y] = nwA(z.x, z.z); ng.fillStyle = '#ffd21f'; ng.beginPath(); ng.arc(x, y, 5, 0, 7); ng.fill(); }
  if (KI.x || KI.z) { const [x, y] = nwA(KI.x, KI.z); ng.fillStyle = '#ff9a1f'; ng.beginPath(); ng.arc(x, y, 3.5, 0, 7); ng.fill(); }
  if (radlader && !weit) { const p = radlader.g.position, [x, y] = nw(p.x, p.z); ng.fillStyle = '#ffd21f'; ng.fillRect(x - 2, y - 2, 4, 4); }
  for (const a of autos) { const [x, y] = nwA(a.g.position.x, a.g.position.z); ng.fillStyle = '#e0e0e0'; ng.fillRect(x - 1.5, y - 1.5, 3, 3); }
  const [x, y] = nwA(F.x, F.z); ng.save(); ng.translate(x, y); ng.rotate(-F.psi); ng.fillStyle = '#ffffff'; ng.strokeStyle = '#000'; ng.lineWidth = 1.5; ng.beginPath(); ng.moveTo(0, -9); ng.lineTo(6, 7); ng.lineTo(0, 3); ng.lineTo(-6, 7); ng.closePath(); ng.fill(); ng.stroke(); ng.restore();
  ng.fillStyle = 'rgba(0,0,0,.55)'; ng.fillRect(0, 226, 416, 30); ng.fillStyle = '#ffd21f'; ng.font = 'bold 15px monospace';
  const ziel = { zumBagger: 'ZUM BAGGER', laden: 'BELADEN – GANG N', zumBrecher: 'ZUM BRECHER', kippen: 'KIPPEN!', start: '' }[SP.phase] || '';
  const d = SP.ziel ? Math.round(Math.hypot(SP.ziel.x - F.x, SP.ziel.z - F.z)) + ' m' : ''; ng.fillText(`${ziel}  ${d}`, 10, 246);
  naviTex.needsUpdate = true;
}

// Komfort-Tunnel: dunkelt beim Kurvenfahren und Bremsen den Rand ab (gegen Übelkeit in VR)
const tunnelTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.42, 'rgba(0,0,0,0)'); gr.addColorStop(.85, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const tunnel = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: tunnelTex, transparent: true, depthTest: false, depthWrite: false, opacity: 0, toneMapped: false })); tunnel.position.z = -.2; tunnel.renderOrder = 1000; tunnel.visible = false; kamera.add(tunnel);
let TUNNEL = false, vVorher = 0;
function tunnelTick(dt) { if (!TUNNEL || !renderer.xr.isPresenting) { tunnel.visible = false; return; } const gier = Math.abs(F.v * Math.tan(F.lenk) / RADSTAND), a = Math.abs(F.v - vVorher) / Math.max(dt, 1e-3); vVorher = F.v; const ziel = Math.max(0, Math.min(.85, (gier - .06) * 1.8 + Math.max(0, a - .6) * .1)); tunnel.material.opacity += (ziel - tunnel.material.opacity) * Math.min(1, dt * 4); tunnel.visible = tunnel.material.opacity > .02; }

// Hände: Fingerknochen als Röhren zwischen den Gelenken
const KNOCHEN = []; for (const f of ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']) { const kette = f === 'thumb' ? ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'] : ['wrist', `${f}-metacarpal`, `${f}-phalanx-proximal`, `${f}-phalanx-intermediate`, `${f}-phalanx-distal`, `${f}-tip`]; for (let i = 0; i < kette.length - 1; i++) KNOCHEN.push([kette[i], kette[i + 1]]); }
KNOCHEN.push(['index-finger-phalanx-proximal', 'middle-finger-phalanx-proximal'], ['middle-finger-phalanx-proximal', 'ring-finger-phalanx-proximal'], ['ring-finger-phalanx-proximal', 'pinky-finger-phalanx-proximal'], ['index-finger-metacarpal', 'pinky-finger-metacarpal']);
const knochenGeo = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true); knochenGeo.translate(0, .5, 0);
const knochenMesh = new THREE.InstancedMesh(knochenGeo, mat(0xe8b894), KNOCHEN.length * 2); knochenMesh.frustumCulled = false; scene.add(knochenMesh);
const kQ = new THREE.Quaternion(), kY = new THREE.Vector3(0, 1, 0), kD = new THREE.Vector3(), kO = new THREE.Object3D();
function knochenMalen() {
  let i = 0;
  if (renderer.xr.isPresenting) for (const H of haende) for (const [a, b] of KNOCHEN) { const p = gelenk(H, a), q = gelenk(H, b); if (!p || !q) continue; kD.subVectors(q, p); const l = kD.length(); if (l < 1e-4) continue; kQ.setFromUnitVectors(kY, kD.divideScalar(l)); kO.position.copy(p); kO.quaternion.copy(kQ); const dick = a === 'wrist' || a.endsWith('metacarpal') && b.endsWith('metacarpal') ? .011 : .0085; kO.scale.set(dick, l, dick); kO.updateMatrix(); knochenMesh.setMatrixAt(i, kO.matrix); knochenMesh.setColorAt(i, H.greift ? handHandschuh : handHaut); i++; }
  knochenMesh.count = i; knochenMesh.instanceMatrix.needsUpdate = true; if (knochenMesh.instanceColor) knochenMesh.instanceColor.needsUpdate = true;
}

// Grafikstufe
let QUALI = 'normal';
function qualitaetSetzen(q, vr) {
  if (q === 'auto') q = vr ? 'normal' : 'hoch'; QUALI = q;
  sonne.castShadow = q === 'hoch';
  if (GRAS) GRAS.count = Math.floor(GRAS.userData.max * (q === 'schnell' ? 0 : q === 'normal' ? .5 : 1));
  if (baumKronen) { const n = baumKronen.userData.max, k = Math.floor(n * (q === 'schnell' ? .4 : q === 'normal' ? .55 : 1)); baumKronen.count = baumStaemme.count = k; }
  renderer.setPixelRatio(q === 'schnell' ? 1 : Math.min(2, devicePixelRatio));
  try { renderer.xr.setFramebufferScaleFactor(q === 'schnell' ? .85 : q === 'hoch' ? 1.15 : 1); } catch (e) {}
  try { renderer.xr.setFoveation(q === 'schnell' ? 1 : q === 'normal' ? .7 : .35); } catch (e) {}
  scene.fog.near = q === 'schnell' ? 240 : 320; scene.fog.far = q === 'schnell' ? 1400 : 2100;
}
zusammenfassen(AUFBAU, new Set([KABINE, MULDE_DREH])); zusammenfassen(MULDE); zusammenfassen(KABINE, new Set([LENKRAD, HEBEL, ...KONSOLE, monitorRahmen, gurtBand, gurtSchloss, rig]));
for (const r of reifen) zusammenfassen(r.g);
LKW.traverse(o => { if (o.isMesh && !(o.material && o.material.transparent)) { o.castShadow = true; o.receiveShadow = true; } }); KABINE.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
const kamW = new THREE.Vector3();
function weltTick(dt) {
  kamera.getWorldPosition(kamW); himmel.position.copy(kamW);
  sonne.position.set(LKW.position.x + SONNE_RICHT.x * 260, LKW.position.y + SONNE_RICHT.y * 260, LKW.position.z + SONNE_RICHT.z * 260); sonne.target.position.copy(LKW.position);
  for (const w of wolken) { w.position.x += dt * 4; if (w.position.x > 1800) w.position.x -= 3600; }
  autosTick(dt); tunnelTick(dt); knochenMalen(); waschTick(dt); tourTick(dt); fleckenTick();
}


// Scheinwerfer (echte Lichtkegel) und Tageszeit
for (const s of [-1, 1]) { const L = new THREE.SpotLight(0xfff2d8, 0, 120, .42, .45, 1.2); L.position.set(s * .9, 3.3, -4.9); L.target.position.set(s * 2, -1, -40); AUFBAU.add(L, L.target); L.visible = false; SCHEINW_LICHT.push(L); }
let LICHT_AN = false;
function lichtUmschalten() { LICHT_AN = !LICHT_AN; for (const L of SCHEINW_LICHT) { L.visible = LICHT_AN; L.intensity = LICHT_AN ? (TAGESZEIT === 'abend' ? 900 : 200) : 0; } for (const l of scheinw) l.material.color.setHex(LICHT_AN ? 0xffffff : 0x8a8676); const t = TASTER.find(x => x.name === 'LICHT'); if (t) t.k.material.emissive = new THREE.Color(LICHT_AN ? 0x666600 : 0); ton(LICHT_AN ? 1500 : 1000, .04, 'square', .03); }
let TAGESZEIT = 'tag';
const LAMPEN = [];
function tageszeitSetzen(t) {
  TAGESZEIT = t; const abend = t === 'abend';
  SONNE_RICHT.set(abend ? -.75 : -.35, abend ? .16 : .62, abend ? .62 : .7).normalize();
  sonne.color.setHex(abend ? 0xffa060 : 0xfff0da); sonne.intensity = abend ? 1.5 : 2.1;
  himmelsLicht.color.setHex(abend ? 0x9fb0d8 : 0xe4f0ff); himmelsLicht.groundColor.setHex(abend ? 0x5a4a40 : 0x8f8370); himmelsLicht.intensity = abend ? .75 : 1.15;
  HIMMEL_HORIZONT.setHex(abend ? 0xffb47c : 0xd7e6ef); HIMMEL_ZENIT.setHex(abend ? 0x4a6ca6 : 0x5f9fd6);
  scene.fog.color.setHex(abend ? 0xd89a70 : 0xd3e2ec); scene.background.setHex(abend ? 0xd89a70 : 0xd7e6ef);
  renderer.toneMappingExposure = abend ? .95 : 1.05; if (HUEGEL_MAT) HUEGEL_MAT.color.setHex(abend ? 0xa07868 : 0xffffff);
  for (const l of LAMPEN) l.material.color.setHex(abend ? 0xffe0a0 : 0x8a8a80);
  if (abend && !LICHT_AN) lichtUmschalten(); if (!abend && LICHT_AN) lichtUmschalten();
}
// Laternen im Werk und am Brecher (leuchten abends)
for (const [px, py, ox, oz] of [[1560, 470, 12, 0], [1600, 600, 12, 0], [1625, 720, -12, 0], [1610, 860, -12, 0], [1700, 660, 0, -12]]) { const p = bild(px, py), y = hoehe(p.x, p.z), q = { x: p.x + ox, z: p.z + oz }; box(.25, 10, .25, 0x6a7278, q.x, y + 5, q.z, scene); const l = box(1.2, .3, .6, new THREE.MeshBasicMaterial({ color: 0x8a8a80 }), q.x - .5, y + 10, q.z, scene); LAMPEN.push(l); KREISE.push({ x: q.x, z: q.z, r: .5 }); }
{ const y = hoehe(KIPPSTELLE.x, KIPPSTELLE.z - 6); for (const s of [-1, 1]) { const x = KIPPSTELLE.x + s * 11, z = KIPPSTELLE.z - 2; box(.25, 9, .25, 0x6a7278, x, y + 4.5, z, scene); LAMPEN.push(box(1.2, .3, .6, new THREE.MeshBasicMaterial({ color: 0x8a8a80 }), x, y + 9, z, scene)); KREISE.push({ x, z, r: .5 }); } }


// Reifenwaschanlage am Werkstor: durchfahren und die Düsen sprühen
const WASCH = (() => { const a = bild(1612, 650), b = bild(1760, 668), t = .45, c = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); return { c, fx: dx / l, fz: dz / l, nx: -dz / l, nz: dx / l }; })();
const WASSER_N = 260, wasserPos = new Float32Array(WASSER_N * 3).fill(-999), wasserVel = new Float32Array(WASSER_N * 3), wasserLeb = new Float32Array(WASSER_N); let wasserI = 0;
const wasserGeo = new THREE.BufferGeometry(); wasserGeo.setAttribute('position', new THREE.BufferAttribute(wasserPos, 3));
const wasserPunkte = new THREE.Points(wasserGeo, new THREE.PointsMaterial({ color: 0xcfe8ff, size: .22, transparent: true, opacity: .75, depthWrite: false })); wasserPunkte.frustumCulled = false; scene.add(wasserPunkte);
{ const { c, fx, fz, nx, nz } = WASCH, y = hoehe(c.x, c.z); for (const s of [-1, 1]) for (const v of [-7, 7]) { const px = c.x + nx * s * 8.5 + fx * v, pz = c.z + nz * s * 8.5 + fz * v; box(.6, 3.6, .6, 0x0460ad, px, y + 1.8, pz, scene); KREISE.push({ x: px, z: pz, r: .7 }); } for (const s of [-1, 1]) { const m = box(.3, .3, 15, 0x6a7278, c.x + nx * s * 8.4, y + 1, c.z + nz * s * 8.4, scene); m.rotation.y = Math.atan2(fx, fz); } const r = box(18, .15, 16, 0x5a6670, c.x, y + .07, c.z, scene); r.rotation.y = Math.atan2(fx, fz);
  const sch = panel(6, 1.1, 600); sch.g.fillStyle = '#0460ad'; sch.g.fillRect(0, 0, sch.w, sch.h); sch.g.fillStyle = '#fff'; sch.g.font = `46px ${PIXEL}`; sch.g.textAlign = 'center'; sch.g.fillText('REIFENWÄSCHE', sch.w / 2, 72); sch.auf(); sch.m.position.set(c.x - fx * 7.4 + nx * 8.5, y + 4.4, c.z - fz * 7.4 + nz * 8.5); sch.m.rotation.y = Math.atan2(-fx, -fz); scene.add(sch.m); }
let waschT = 0;
function waschTick(dt) {
  const { c, fx, fz, nx, nz } = WASCH, dx = F.x - c.x, dz = F.z - c.z, lang = dx * fx + dz * fz, quer = dx * nx + dz * nz, drin = Math.abs(lang) < 9 && Math.abs(quer) < 8;
  if (drin) { const y = hoehe(c.x, c.z); for (let k = 0; k < 6; k++) { wasserI = (wasserI + 1) % WASSER_N; const s = Math.random() < .5 ? -1 : 1, v = (Math.random() - .5) * 14; wasserPos.set([c.x + nx * s * 8 + fx * v, y + .4 + Math.random() * 1.2, c.z + nz * s * 8 + fz * v], wasserI * 3); wasserVel.set([-nx * s * (5 + Math.random() * 3), 2 + Math.random() * 2, -nz * s * (5 + Math.random() * 3)], wasserI * 3); wasserLeb[wasserI] = .7; }
    waschT -= dt; if (waschT <= 0) { waschT = .5; rauschStoss(.5, .12, 3200); if (SP.aktiv && Math.abs(F.v) > .5 && !SP.gewaschen) { SP.gewaschen = true; funkSpruch('Reifen gewaschen. Sauber auf die öffentliche Straße, so muss das!'); } } }
  for (let i = 0; i < WASSER_N; i++) { if (wasserLeb[i] <= 0) { wasserPos[i * 3 + 1] = -999; continue; } wasserLeb[i] -= dt; for (let k = 0; k < 3; k++) wasserPos[i * 3 + k] += wasserVel[i * 3 + k] * dt; wasserVel[i * 3 + 1] -= 9.8 * dt; }
  wasserGeo.attributes.position.needsUpdate = true;
}


// Erkundungstour (freie Fahrt): Leuchtsäulen zeigen die nächsten Stationen
const TOUR = [
  { ...bild(1500, 380), text: 'Start: Brecher-Plateau. Fahr zur Werkstatt im Norden.', name: 'Plateau' },
  { x: 214, z: -150, text: 'Werkstatt: Hier werden die SKW gewartet – Reifen, Hydraulik, Öl. Weiter durchs Werk nach Süden!' },
  { ...bild(1618, 790), text: 'Verladung: Unter der Brücke werden Lkw mit Kalk befüllt. Weiter zur Reifenwäsche am Tor!' },
  { x: WASCH.c.x, z: WASCH.c.z, text: 'Reifenwäsche: Damit kein Dreck auf die Straße kommt. Raus aufs Tor zur Aarstraße!' },
  { ...bild(1852, 640), text: 'Aarstraße! Öffentliche Straße: vorsichtig, Autos bremsen für Dich. Fahr nach Norden Richtung Dorf.' },
  { ...bild(1300, 226), text: 'Blick auf den Bruch: 6 Sohlen tief. Weiter nach Westen bis zur Kreuzung.' },
  { ...bild(706, 190), text: 'Kreuzung am Dorf. Jetzt den Werksweg an der Westseite entlang nach Süden!' },
  { ...bild(760, 700), text: 'Westrand der Grube: Hier wächst der Wald zurück. Weiter nach Süden zum Absetzteich.' },
  { ...bild(1100, 1135), text: 'Absetzteich: Hier setzt sich der feine Kalkschlamm ab. Tour geschafft – stark gefahren!' }
];
const saeule = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide })); saeule.visible = false; scene.add(saeule);
function tourZeigen() { const z = TOUR[SP.tour]; if (!z) { saeule.visible = false; return; } saeule.visible = true; saeule.position.set(z.x, hoehe(z.x, z.z) + 30, z.z); }
function tourTick(dt) { if (!SP.frei || SP.tour == null || SP.tour >= TOUR.length) return; saeule.material.opacity = .25 + Math.sin(performance.now() / 300) * .1; const z = TOUR[SP.tour]; if (Math.hypot(F.x - z.x, F.z - z.z) < 14) { funkSpruch('Tour ' + (SP.tour + 1) + '/' + TOUR.length + ': ' + z.text, '#9fe8ff'); ton(880, .1, 'sine', .08); ton(1320, .14, 'sine', .06); SP.tour++; tourZeigen(); } }


// Kontaktschatten unter den Fahrzeugen (auch ohne Schattenberechnung)
const fleckTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.6, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const fleckMat = new THREE.MeshBasicMaterial({ map: fleckTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
const FLECKEN = [];
function fleck(obj, b, l) { const geo = new THREE.PlaneGeometry(b, l); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, fleckMat); m.renderOrder = 1; scene.add(m); FLECKEN.push({ m, obj }); }
fleck(null, 9, 14); fleck(KI.g, 9, 14);
function fleckenTick() { for (const f of FLECKEN) { const p = f.obj ? f.obj.position : LKW.position, r = f.obj ? f.obj.rotation.y : F.psi; f.m.position.set(p.x, hoehe(p.x, p.z) + .06, p.z); f.m.rotation.set(0, r, 0); f.m.visible = QUALI !== 'hoch' || !sonne.castShadow; } }


/* =========================================================================
   KOOP (2 Spieler): gleicher Raumcode → gleiche Welt
   Modus 'zwei': jeder fährt seinen eigenen SKW, der Partner-SKW ist sichtbar
   Modus 'bei':  zusammen in einem SKW – einer fährt, der andere sitzt daneben, regelmäßig tauschen
   Übertragung: Supabase Realtime (Broadcast) und zusätzlich BroadcastChannel (zwei Tabs am selben Gerät)
   ========================================================================= */
const KOOP = { an: false, raum: '', modus: 'zwei', host: false, rolle: 'fahrer', id: Math.random().toString(36).slice(2, 10), k: null, partner: null, partnerId: null, partnerName: '', partnerZeit: 0, partnerEmpfang: 0, wartet: false, sendT: 0, tauschMin: 5, tauschT: 0, tauschWunsch: false, fremd: null, ping: 0 };
const koopIstBeifahrer = () => KOOP.an && KOOP.modus === 'bei' && KOOP.rolle === 'beifahrer';
const partnerDa = () => KOOP.an && KOOP.partnerId && performance.now() - KOOP.partnerZeit < 6000;
function spielerName() { let n = ''; try { n = localStorage.getItem('skw-name') || ''; } catch (e) {} if (!n) { n = 'FAHRER ' + KOOP.id.slice(0, 3).toUpperCase(); } return n.slice(0, 14); }
function koopStatus(t) { KOOP.statusText = t; const el = document.getElementById('koopInfo'); if (el) el.textContent = t; }

/* ---------- Netz: eine WebSocket-Verbindung zu Supabase Realtime, mehrere Kanäle; dazu BroadcastChannel fürs selbe Gerät ---------- */
const NETZ = { ws: null, offen: false, ref: 1, kanaele: new Map(), versuch: 0, fehler: '' };
function netzOeffnen() {
  if (NETZ.ws && NETZ.ws.readyState <= 1) return;
  const C = window.KALK_CONFIG || {}, url = (C.supabaseUrl || '').replace(/\/+$/, ''), key = C.supabaseKey || ''; if (!url || !key) { NETZ.fehler = 'Kein Server eingetragen'; return; }
  let ws; try { ws = new WebSocket(url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(key) + '&vsn=1.0.0'); } catch (e) { NETZ.fehler = 'WebSocket nicht möglich'; return; }
  NETZ.ws = ws;
  ws.onopen = () => { NETZ.offen = true; NETZ.versuch = 0; NETZ.fehler = ''; for (const k of NETZ.kanaele.values()) kanalJoin(k); clearInterval(NETZ.hb); NETZ.hb = setInterval(() => { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++NETZ.ref) })); }, 20000); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } const k = NETZ.kanaele.get(m.topic); if (!k) return;
    if (m.event === 'phx_reply' && m.ref === k.joinRef) { k.ok = m.payload && m.payload.status === 'ok'; if (!k.ok) NETZ.fehler = 'Server lehnt ab: ' + JSON.stringify(m.payload && m.payload.response || '').slice(0, 80); if (k.status) k.status(); }
    else if (m.event === 'broadcast' && m.payload && m.payload.event === 'koop') { try { k.cb(m.payload.payload); } catch (x) { console.error(x); } }
    else if (m.event === 'phx_error' || m.event === 'phx_close') { k.ok = false; } };
  ws.onclose = () => { NETZ.offen = false; clearInterval(NETZ.hb); for (const k of NETZ.kanaele.values()) k.ok = false; if (NETZ.ws === ws && NETZ.kanaele.size) { NETZ.versuch++; setTimeout(netzOeffnen, Math.min(10000, 1000 * NETZ.versuch)); } };
  ws.onerror = () => { NETZ.fehler = 'Keine Verbindung zum Server'; };
}
function kanalJoin(k) { if (!NETZ.offen || NETZ.ws.readyState !== 1) return; k.joinRef = String(++NETZ.ref); NETZ.ws.send(JSON.stringify({ topic: k.topic, event: 'phx_join', payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }, ref: k.joinRef, join_ref: k.joinRef })); }
function kanalAuf(name, cb, status) {
  const topic = 'realtime:schaeferkalk-skw-' + name; if (NETZ.kanaele.has(topic)) return NETZ.kanaele.get(topic);
  const k = { topic, cb, status, ok: false, joinRef: null, bc: null };
  try { k.bc = new BroadcastChannel(topic); k.bc.onmessage = e => { try { cb(JSON.parse(e.data)); } catch (x) {} }; } catch (e) {}
  NETZ.kanaele.set(topic, k); netzOeffnen(); kanalJoin(k); return k;
}
function kanalZu(k) { if (!k) return; try { if (NETZ.offen && k.joinRef) NETZ.ws.send(JSON.stringify({ topic: k.topic, event: 'phx_leave', payload: {}, ref: String(++NETZ.ref), join_ref: k.joinRef })); } catch (e) {} if (k.bc) k.bc.close(); NETZ.kanaele.delete(k.topic); }
function kanalSenden(k, o) { if (!k) return; o.id = KOOP.id; const s = JSON.stringify(o); if (k.bc) try { k.bc.postMessage(s); } catch (e) {} if (NETZ.offen && k.ok && NETZ.ws.readyState === 1) NETZ.ws.send(JSON.stringify({ topic: k.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'koop', payload: o }, ref: String(++NETZ.ref), join_ref: k.joinRef })); }
const netzOnline = () => NETZ.offen && [...NETZ.kanaele.values()].some(k => k.ok);

/* ---------- Lobby: offene Server finden ---------- */
const LOBBY = { k: null, server: new Map() };
function lobbyAuf() { if (LOBBY.k) return; LOBBY.k = kanalAuf('lobby', o => { if (o.id === KOOP.id) return; if (o.t === 'server') { LOBBY.server.set(o.code, { ...o, zeit: performance.now() }); serverListeZeigen(); } else if (o.t === 'server-zu') { LOBBY.server.delete(o.code); serverListeZeigen(); } else if (o.t === 'suche' && KOOP.host && KOOP.an) serverAnkuendigen(); }, () => kanalSenden(LOBBY.k, { t: 'suche' })); kanalSenden(LOBBY.k, { t: 'suche' }); }
function offeneServer() { const jetzt = performance.now(); for (const [c, s] of LOBBY.server) if (jetzt - s.zeit > 7000) LOBBY.server.delete(c); return [...LOBBY.server.values()].filter(s => !s.voll && s.code !== KOOP.raum).sort((a, b) => b.zeit - a.zeit); }
function serverAnkuendigen() { if (KOOP.an && KOOP.host) kanalSenden(LOBBY.k, { t: 'server', code: KOOP.raum, name: spielerName(), modus: KOOP.modus, voll: !!partnerDa(), laeuft: SP.aktiv }); }
const MODUS_TEXT = { zwei: 'Jeder sein SKW', bei: 'Zusammen (Beifahrer)' };
function serverListeZeigen() {
  const el = document.getElementById('serverListe'); if (!el) return; const L = offeneServer();
  el.innerHTML = L.length ? '' : '<p class="fein">Noch keine offenen Server gefunden … (Liste aktualisiert sich selbst)</p>';
  for (const s of L) { const d = document.createElement('div'); d.style.cssText = 'display:flex;gap:8px;align-items:center;justify-content:space-between;background:#000;padding:6px 10px'; d.innerHTML = `<span style="font-size:18px">🖥 <b>${s.name.replace(/[<>&]/g, '')}</b> · ${MODUS_TEXT[s.modus] || ''} · Code ${s.code}</span>`; const b = document.createElement('button'); b.className = 'k'; b.textContent = 'Beitreten'; b.onclick = () => koopBeitreten(s.code); d.appendChild(b); el.appendChild(d); }
  if (menuGruppe && menuGruppe.userData.serverListe) vrServerListe();
}

/* ---------- Server erstellen / beitreten / verlassen ---------- */
function koopErstellen(modus) {
  koopTrennen(true); lobbyAuf(); let code; do { code = String(1000 + Math.floor(Math.random() * 9000)); } while (LOBBY.server.has(code));
  Object.assign(KOOP, { an: true, host: true, raum: code, modus, rolle: 'fahrer', partnerId: null, partner: null, wartet: false, tauschT: 0 });
  KOOP.k = kanalAuf('raum-' + code, koopEmpfang, () => koopStatusAktualisieren());
  serverAnkuendigen(); koopStatusAktualisieren(); koopUIAktualisieren(); return code;
}
function koopBeitreten(code) {
  koopTrennen(true); lobbyAuf();
  Object.assign(KOOP, { an: true, host: false, raum: code, modus: 'zwei', rolle: 'fahrer', partnerId: null, partner: null, wartet: true, warteSeit: performance.now() });
  KOOP.k = kanalAuf('raum-' + code, koopEmpfang, () => kanalSenden(KOOP.k, { t: 'anfrage', name: spielerName() }));
  kanalSenden(KOOP.k, { t: 'anfrage', name: spielerName() }); koopStatus(`Verbinde mit Server ${code} …`); koopUIAktualisieren();
}
function koopTrennen(still) {
  if (KOOP.an) { kanalSenden(KOOP.k, { t: 'tschuess' }); if (KOOP.host) kanalSenden(LOBBY.k, { t: 'server-zu', code: KOOP.raum }); }
  kanalZu(KOOP.k); KOOP.k = null; const warBei = koopIstBeifahrer(); Object.assign(KOOP, { an: false, host: false, raum: '', partnerId: null, partner: null, wartet: false });
  if (KOOP.fremd) KOOP.fremd.g.visible = false; avatar.g.visible = false; HINDERNISSE[6] = HINDERNISSE[7] = null; if (warBei) rolleSetzen('fahrer');
  if (!still) { koopStatus('Allein unterwegs.'); koopUIAktualisieren(); }
}
function koopStatusAktualisieren() {
  if (!KOOP.an) return; const netz = netzOnline() ? `online${KOOP.ping ? ' · ' + KOOP.ping + ' ms' : ''}` : (NETZ.fehler ? 'nur dieses Gerät (' + NETZ.fehler + ')' : 'verbinde …');
  if (KOOP.wartet) koopStatus(`Verbinde mit Server ${KOOP.raum} … (${netz})`);
  else if (partnerDa()) koopStatus(`Server ${KOOP.raum}: ${KOOP.partnerName || 'Partner'} ist dabei · ${MODUS_TEXT[KOOP.modus]}${KOOP.modus === 'bei' ? (KOOP.rolle === 'fahrer' ? ' · Du fährst' : ' · Du bist Beifahrer') : ''} · ${netz}`);
  else koopStatus(KOOP.host ? `Dein Server ${KOOP.raum} ist offen – warte auf Mitspieler … (${netz})` : `Server ${KOOP.raum}: Partner nicht erreichbar … (${netz})`);
}
function koopUIAktualisieren() { const c = document.getElementById('koopCode'), aus = document.getElementById('koopAus'); if (c) c.textContent = KOOP.an ? KOOP.raum : '–'; if (aus) aus.hidden = !KOOP.an; serverListeZeigen(); }
function koopSenden(o) { if (KOOP.an) kanalSenden(KOOP.k, o); }
function koopEmpfang(o) {
  if (!o || o.id === KOOP.id) return;
  // Host: Anfragen annehmen (max. 2 Spieler)
  if (o.t === 'anfrage' && KOOP.host) { if (!partnerDa() || KOOP.partnerId === o.id) { KOOP.partnerId = o.id; KOOP.partnerName = o.name || 'Partner'; KOOP.partnerZeit = performance.now(); koopSenden({ t: 'willkommen', an: o.id, name: spielerName(), modus: KOOP.modus, tauschMin: KOOP.tauschMin, laeuft: SP.aktiv, frei: !!SP.frei }); funkOderStatus(`${KOOP.partnerName} ist Deinem Server beigetreten!`); serverAnkuendigen(); } else koopSenden({ t: 'voll', an: o.id }); koopStatusAktualisieren(); return; }
  if (o.t === 'voll' && o.an === KOOP.id) { koopTrennen(true); koopStatus('Dieser Server ist schon voll (2 Spieler).'); koopUIAktualisieren(); return; }
  if (o.t === 'willkommen' && o.an === KOOP.id && !KOOP.host) {
    Object.assign(KOOP, { wartet: false, partnerId: o.id, partnerName: o.name || 'Host', partnerZeit: performance.now(), modus: o.modus, tauschMin: o.tauschMin ?? 5 }); KOOP.rolle = o.modus === 'bei' ? 'beifahrer' : 'fahrer'; if (KOOP.rolle === 'beifahrer') rolleSetzen('beifahrer');
    funkOderStatus(`Verbunden mit ${KOOP.partnerName}! ${o.modus === 'bei' ? 'Du sitzt erst daneben.' : 'Jeder fährt seinen eigenen SKW.'}`); koopStatusAktualisieren(); koopUIAktualisieren();
    if (o.laeuft && !SP.aktiv && renderer.xr.isPresenting) { vrMenuWeg(); sitzEinstellen(); schichtStart(o.frei); } else if (menuGruppe) vrKoopMenu();
    return;
  }
  if (o.id !== KOOP.partnerId) return; // fremde Spieler ignorieren
  KOOP.partnerZeit = performance.now();
  if (o.t === 'ping') koopSenden({ t: 'pong', ts: o.ts });
  else if (o.t === 'pong') { KOOP.ping = Math.round(performance.now() - o.ts); koopStatusAktualisieren(); }
  else if (o.t === 'tschuess') { funkOderStatus(`${KOOP.partnerName || 'Partner'} hat den Server verlassen.`); if (KOOP.host) { KOOP.partnerId = null; serverAnkuendigen(); } else koopTrennen(); if (koopIstBeifahrer()) rolleSetzen('fahrer'); koopStatusAktualisieren(); }
  else if (o.t === 'z') { KOOP.partner = o; KOOP.partnerEmpfang = performance.now(); if (!KOOP.host && typeof o.ki === 'number') KOOP.kiZiel = o.ki; }
  else if (o.t === 'start' && !SP.aktiv && renderer.xr.isPresenting) { vrMenuWeg(); sitzEinstellen(); schichtStart(o.frei); funkSpruchLokal('Dein Partner hat gestartet – los geht’s!', '#9fe8ff'); }
  else if (o.t === 'start' && !SP.aktiv) koopStatus(`${KOOP.partnerName} hat gestartet – tipp jetzt auf Start!`);
  else if (o.t === 'funk' && koopIstBeifahrer()) funkSpruchLokal(o.text, o.farbe);
  else if (o.t === 'tauschwunsch' && KOOP.rolle === 'fahrer') { KOOP.tauschWunsch = true; funkSpruchLokal('Dein Partner möchte fahren. Halt kurz an, dann wird getauscht.', '#9fe8ff'); }
  else if (o.t === 'tausch' && KOOP.modus === 'bei') { koopZustandUebernehmen(o.z); rolleSetzen('fahrer'); funkSpruchLokal('Fahrerwechsel: Jetzt fährst DU!', '#9fe8ff'); }
  else if (o.t === 'ende' && koopIstBeifahrer()) schichtEnde();
}
function funkOderStatus(t) { koopStatus(t); if (SP.aktiv || renderer.xr.isPresenting) funkSpruchLokal('Koop: ' + t, '#9fe8ff'); }
// Netz-Takt: Ankündigen, Ping, Verbindungsanfrage wiederholen, Zeitüberschreitung erkennen (läuft auch im Menü)
setInterval(() => {
  if (!KOOP.an) { if (LOBBY.k) serverListeZeigen(); return; }
  if (KOOP.host) serverAnkuendigen();
  if (KOOP.wartet) { kanalSenden(KOOP.k, { t: 'anfrage', name: spielerName() }); if (performance.now() - KOOP.warteSeit > 12000) { const c = KOOP.raum; koopTrennen(true); koopStatus(`Server ${c} antwortet nicht. Ist er noch offen?`); koopUIAktualisieren(); return; } }
  if (KOOP.partnerId) { koopSenden({ t: 'ping', ts: performance.now() }); if (!SP.aktiv) koopSenden({ t: 'z', r: KOOP.rolle, m: KOOP.modus, ...zustandPaket() }); if (performance.now() - KOOP.partnerZeit > 6000 && !KOOP.weg) { KOOP.weg = true; funkOderStatus('Verbindung zum Partner unterbrochen …'); } else if (performance.now() - KOOP.partnerZeit < 6000) KOOP.weg = false; }
  koopStatusAktualisieren();
}, 1000);
addEventListener('pagehide', () => { if (KOOP.an) koopTrennen(true); });

/* ---------- Koop-Menüs in VR (ohne Tippen: Server erstellen, Liste, Beitreten) ---------- */
function vrHauptmenu() { vrMenu('SKW-SCHICHT', ['Lenkrad greifen und drehen, Fahrhebel rechts = Gas/Bremse.', 'Taster neben dem Lenkrad: draufhauen. Zuerst GURT!', KOOP.an ? (KOOP.statusText || '') : 'KOOP: mit einem zweiten Spieler in der gleichen Welt.'], [{ text: 'SCHICHT STARTEN', aktion: () => { sitzEinstellen(); schichtStart(); if (KOOP.an && KOOP.host) koopSenden({ t: 'start', frei: false }); } }, { text: 'FREIE FAHRT', farbe: '#70ceec', aktion: () => { sitzEinstellen(); schichtStart(true); if (KOOP.an && KOOP.host) koopSenden({ t: 'start', frei: true }); funkSpruch('Freie Fahrt: Folge den gelben Leuchtsäulen. Erst GURT!'); } }, { text: KOOP.an ? 'KOOP: ' + KOOP.raum : 'KOOP', farbe: '#9fe8ff', aktion: vrKoopMenu }]); }
function vrKoopMenu() {
  if (KOOP.an) { vrMenu('KOOP · SERVER ' + KOOP.raum, [KOOP.statusText || '', KOOP.host ? 'Dein Mitspieler findet den Server unter BEITRETEN.' : '', 'Modus: ' + MODUS_TEXT[KOOP.modus]], [{ text: 'ZURÜCK', farbe: '#70ceec', aktion: vrHauptmenu }, { text: 'TRENNEN', farbe: '#ff8a7a', aktion: () => { koopTrennen(); vrKoopMenu(); } }]); return; }
  lobbyAuf(); vrMenu('KOOP', ['Spiel mit einem Freund in derselben Welt.', 'Er braucht dieses Spiel auf seiner Brille oder am PC.'], [{ text: 'SERVER: JEDER SKW', aktion: () => { koopErstellen('zwei'); vrKoopMenu(); } }, { text: 'SERVER: ZUSAMMEN', aktion: () => { koopErstellen('bei'); vrKoopMenu(); } }, { text: 'BEITRETEN', farbe: '#9fe8ff', aktion: vrServerListe }, { text: 'ZURÜCK', farbe: '#70ceec', aktion: vrHauptmenu }]);
}
function vrServerListe() {
  const L = offeneServer().slice(0, 3);
  vrMenu('OFFENE SERVER', L.length ? ['Tipp auf einen Server zum Beitreten.'] : ['Suche … noch kein Server offen.', 'Dein Freund muss erst einen Server erstellen.'], [...L.map(s => ({ text: (s.name.slice(0, 10) + ' ' + s.code), farbe: '#ffd21f', aktion: () => { koopBeitreten(s.code); setTimeout(vrKoopMenu, 300); } })), { text: 'ZURÜCK', farbe: '#70ceec', aktion: vrKoopMenu }]);
  if (menuGruppe) menuGruppe.userData.serverListe = true;
}
function koopZustandUebernehmen(z) { if (!z) return; Object.assign(F, { x: z.x, z: z.z, psi: z.psi, v: z.v, ladung: z.ld, kippen: z.k, kippZiel: z.kz ?? z.k }); if (z.g && z.g !== F.gang) gangSetzen(z.g); F.gangNr = z.gn || F.gangNr; lenkradWinkel = z.lw || 0; Object.assign(SP, { phase: z.ph || SP.phase, tonnen: z.to ?? SP.tonnen, fuhren: z.fu ?? SP.fuhren, strafen: z.st ?? SP.strafen, zeit: z.ze ?? SP.zeit, gurt: true }); ladungZeigen(F.ladung); gurtZeigen(); if (SP.phase === 'zumBagger') zielSetzen(LADESTELLE); else if (SP.phase === 'zumBrecher') zielSetzen({ x: KIPPSTELLE.x, z: KIPPSTELLE.z - 6 }); }
function zustandPaket() { return { x: +F.x.toFixed(2), z: +F.z.toFixed(2), psi: +F.psi.toFixed(3), v: +F.v.toFixed(2), lw: +lenkradWinkel.toFixed(2), k: +F.kippen.toFixed(3), kz: F.kippZiel, ld: Math.round(F.ladung), g: F.gang, gn: F.gangNr, ph: SP.phase, to: Math.round(SP.tonnen), fu: SP.fuhren, st: SP.strafen, ze: Math.round(SP.zeit) }; }
const SITZ_FAHRER = { x: 0, z: .16 }, SITZ_BEI = { x: .62, z: .42 };
function rolleSetzen(r) { KOOP.rolle = r; const s = r === 'fahrer' ? SITZ_FAHRER : SITZ_BEI; AUGE.x = s.x; AUGE.z = s.z; KOOP.tauschT = 0; KOOP.tauschWunsch = false; sitzEinstellen(); }
function tauschenJetzt() { if (KOOP.modus !== 'bei' || KOOP.rolle !== 'fahrer') return; F.v = 0; koopSenden({ t: 'tausch', z: zustandPaket() }); rolleSetzen('beifahrer'); funkSpruchLokal('Fahrerwechsel: Dein Partner fährt jetzt. Du sitzt daneben.', '#9fe8ff'); }
// Beifahrersitz
{ const bs = gruppe(.62, .12, .62, KABINE); box(.44, .1, .4, M_STOFF, 0, .4, 0, bs); box(.44, .55, .1, M_STOFF, 0, .7, .22, bs); }
// Partner-Avatar (Helm, Warnweste, Hände)
const avatar = (() => { const g = new THREE.Group(); g.visible = false; const kopf = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), mat(0xe0b090)); const helm = new THREE.Mesh(new THREE.SphereGeometry(.118, 14, 8, 0, Math.PI * 2, 0, Math.PI * .55), mat(0xffd21f)); helm.position.y = .03; kopf.add(helm); const rumpf = box(.42, .55, .24, 0xff7a1a, 0, 0, 0, g); for (const y of [-.1, .1]) box(.43, .04, .245, 0xd8dde0, 0, y, 0, rumpf); g.add(kopf); const hl = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), mat(0x2a2c30)), hr = hl.clone(); g.add(hl, hr); return { g, kopf, rumpf, hl, hr }; })();
scene.add(avatar.g);
function avatarSetzen(eltern, p) {
  if (avatar.g.parent !== eltern) eltern.add(avatar.g); avatar.g.visible = true;
  const k = p.kp || [p.r === 'beifahrer' ? SITZ_BEI.x : 0, 1.45, p.r === 'beifahrer' ? SITZ_BEI.z : .16]; avatar.kopf.position.lerp(new THREE.Vector3(...k), .4); avatar.rumpf.position.set(avatar.kopf.position.x, avatar.kopf.position.y - .48, avatar.kopf.position.z + .05);
  if (p.hl) avatar.hl.position.lerp(new THREE.Vector3(...p.hl), .5); else avatar.hl.position.set(k[0] - .2, .98, -.2);
  if (p.hr) avatar.hr.position.lerp(new THREE.Vector3(...p.hr), .5); else avatar.hr.position.set(k[0] + .2, .98, -.2);
}
// Partner-SKW (Modus 'zwei')
function fremdSkwBauen() {
  const g = gruppe(0, 0, 0, scene), a = gruppe(0, 0, 0, g), raeder = [];
  for (const [x, z] of [[-2.25, -2.6], [2.25, -2.6], [-2.35, 2], [2.35, 2], [-3.35, 2], [3.35, 2]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, .95, 20), REIFEN_MAT); r.rotation.z = Math.PI / 2; r.position.set(x, 1.35, z); g.add(r); raeder.push(r); const f = zyl(.75, 1.0, 0xc8a020, x, 1.35, z, g, 10); f.rotation.z = Math.PI / 2; }
  box(2.4, 1.2, 9, STAHL, 0, 1.9, -.2, a); box(6.4, .25, 2.8, GELB, 0, 3.55, -3.4, a); box(2.6, 1.8, 2.6, GELB, 0, 2.6, -4.3, a); box(2.6, 1.6, .2, 0x2a2c30, 0, 2.5, -5.62, a);
  const kab = gruppe(-1.75, 3.68, -3.15, a); box(2.2, .12, 2.3, GELB, 0, 2.38, 0, kab); for (const [x, z] of [[-1.05, -1.1], [1.05, -1.1], [-1.05, 1.1], [1.05, 1.1]]) box(.1, 2.3, .1, GELB, x, 1.18, z, kab); box(2.2, .9, 2.3, GELB, 0, .45, 0, kab); box(2.1, 1.3, 2.2, new THREE.MeshLambertMaterial({ color: 0x9cc8e0, transparent: true, opacity: .25, depthWrite: false }), 0, 1.6, 0, kab);
  const md = gruppe(0, 3.25, 5.4, a), m = gruppe(0, 0, -5.4, md); box(6.0, .25, 7.1, GELB, 0, .1, 1.85, m); for (const sx of [-1, 1]) box(.25, 2.6, 7.1, GELB, sx * 3, 1.4, 1.85, m); box(6.0, 3.1, .25, GELB, 0, 1.65, -1.7, m); box(6.2, .25, 3.7, GELB, -.1, 3.2, -3.5, m);
  for (const s of [-1, 1]) { const nr = panel(1.4, 1.1, 256); nr.g.fillStyle = '#1d1d1b'; nr.g.fillRect(0, 0, nr.w, nr.h); nr.g.fillStyle = '#70ceec'; nr.g.font = `150px ${PIXEL}`; nr.g.textAlign = 'center'; nr.g.fillText('4', nr.w / 2, 175); nr.auf(); nr.m.position.set(s * 3.24, 1.7, 3.6); nr.m.rotation.y = s * Math.PI / 2; m.add(nr.m); }
  const ladung = gruppe(0, 0, 0, m); for (let i = 0; i < 18; i++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.8 + hash(i, 3) * .5, 0), mat(0xdcd4c2)); st.position.set((hash(i, 1) - .5) * 4.6, 1 + hash(i, 2) * 1.2, -1 + hash(i, 4) * 5.6); ladung.add(st); }
  const fahne = gruppe(2.6, 6.2, 4.6, a); zyl(.03, 3, 0xdddddd, 0, 1.5, 0, fahne, 6); box(.5, .3, .02, 0x70ceec, .26, 2.8, 0, fahne); // Sicherheitsfahne
  zusammenfassen(a, new Set([md, kab])); zusammenfassen(m, new Set([ladung]));
  g.visible = false; return { g, a, md, ladung, raeder, kab, x: 0, z: 0, psi: 0, y: 0 };
}
function koopTick(dt) {
  if (!KOOP.an) return;
  // Senden (10 Hz)
  KOOP.sendT -= dt; if (KOOP.sendT <= 0) { KOOP.sendT = .1; const p = { t: 'z', r: KOOP.rolle, m: KOOP.modus, ...zustandPaket() }; if (KOOP.host) p.ki = +KI.s.toFixed(1);
    if (renderer.xr.isPresenting) { const c = renderer.xr.getCamera(); const w = new THREE.Vector3(); c.getWorldPosition(w); const kp = KABINE.worldToLocal(w); p.kp = [+kp.x.toFixed(3), +kp.y.toFixed(3), +kp.z.toFixed(3)]; for (const [i, n] of [[0, 'hl'], [1, 'hr']]) { const q = gelenk(haende[i], 'middle-finger-metacarpal'); if (q) { const l = KABINE.worldToLocal(q); p[n] = [+l.x.toFixed(3), +l.y.toFixed(3), +l.z.toFixed(3)]; } } } else p.kp = [AUGE.x, AUGE.y, AUGE.z];
    if (!koopIstBeifahrer() || p.kp) koopSenden(p); }
  // KI (SKW 7) folgt dem Host
  if (!KOOP.host && KOOP.kiZiel != null) { let d = KOOP.kiZiel - KI.s; const L = KI_PFAD.laenge; d = ((d % L) + L * 1.5) % L - L / 2; KI.s += Math.abs(d) > 40 ? d : d * Math.min(1, dt * 2); }
  const P = KOOP.partner, frisch = P && performance.now() - KOOP.partnerEmpfang < 3000;
  if (!frisch) { avatar.g.visible = false; if (KOOP.fremd) KOOP.fremd.g.visible = false; HINDERNISSE[6] = HINDERNISSE[7] = null; return; }
  if (KOOP.modus === 'bei') { avatarSetzen(KABINE, P); if (KOOP.fremd) KOOP.fremd.g.visible = false; }
  else {
    if (!KOOP.fremd) KOOP.fremd = fremdSkwBauen(); const R = KOOP.fremd; R.g.visible = true;
    const alter = (performance.now() - KOOP.partnerEmpfang) / 1000, zx = P.x - Math.sin(P.psi) * P.v * alter, zz = P.z - Math.cos(P.psi) * P.v * alter;
    if (Math.hypot(zx - R.x, zz - R.z) > 30) { R.x = zx; R.z = zz; R.psi = P.psi; } else { R.x += (zx - R.x) * Math.min(1, dt * 8); R.z += (zz - R.z) * Math.min(1, dt * 8); let dp = Math.atan2(Math.sin(P.psi - R.psi), Math.cos(P.psi - R.psi)); R.psi += dp * Math.min(1, dt * 8); }
    const fx = -Math.sin(R.psi), fz = -Math.cos(R.psi), yv = hoehe(R.x + fx * 3, R.z + fz * 3), yh = hoehe(R.x - fx * 3, R.z - fz * 3); R.y += ((yv + yh) / 2 - R.y) * Math.min(1, dt * 10);
    R.g.position.set(R.x, R.y, R.z); R.g.rotation.set(Math.atan2(yv - yh, 6), R.psi, 0, 'YXZ'); for (const r of R.raeder) r.rotation.x -= P.v / 1.35 * dt; R.md.rotation.x = (P.k || 0) * .95; R.ladung.visible = (P.ld || 0) > 5;
    avatarSetzen(R.kab, P); HINDERNISSE[6] = { x: R.x + fx * 3.4, z: R.z + fz * 3.4, r: 3.2 }; HINDERNISSE[7] = { x: R.x - fx * 3.4, z: R.z - fz * 3.4, r: 3.2 };
  }
  // Beifahrer: Zustand des Fahrers übernehmen (weich)
  if (koopIstBeifahrer()) { const a = Math.min(1, dt * 10); if (Math.hypot(P.x - F.x, P.z - F.z) > 20) { F.x = P.x; F.z = P.z; F.psi = P.psi; } F.x += (P.x - F.x) * a; F.z += (P.z - F.z) * a; F.psi += Math.atan2(Math.sin(P.psi - F.psi), Math.cos(P.psi - F.psi)) * a; F.v = P.v; lenkradWinkel += (P.lw - lenkradWinkel) * a; F.lenk = lenkradWinkel / (Math.PI * 3) * .65; F.kippen = P.k; F.kippZiel = P.kz; if (Math.abs(F.ladung - P.ld) > 2) { F.ladung = P.ld; ladungZeigen(F.ladung); } if (P.g !== F.gang) gangSetzen(P.g); F.gangNr = P.gn; if (P.ph !== SP.phase) { SP.phase = P.ph; if (SP.phase === 'zumBagger') zielSetzen(LADESTELLE); else if (SP.phase === 'zumBrecher') zielSetzen({ x: KIPPSTELLE.x, z: KIPPSTELLE.z - 6 }); } SP.tonnen = P.to; SP.fuhren = P.fu; SP.strafen = P.st; SP.zeit = P.ze; }
  // Fahrerwechsel: automatisch nach Zeit oder auf Wunsch, nur im Stand
  if (KOOP.modus === 'bei' && KOOP.rolle === 'fahrer' && SP.aktiv) { KOOP.tauschT += dt; const faellig = KOOP.tauschWunsch || (KOOP.tauschMin > 0 && KOOP.tauschT > KOOP.tauschMin * 60); if (faellig) { if (Math.abs(F.v) < .8 && F.kippen < .02) tauschenJetzt(); else if (!KOOP.tauschHinweis) { KOOP.tauschHinweis = true; funkSpruchLokal('Fahrerwechsel fällig: Halt sicher an, dann übernimmt Dein Partner.', '#9fe8ff'); } } else KOOP.tauschHinweis = false; }
}

/* =========================================================================
   HAUPTSCHLEIFE
   ========================================================================= */
const uhr = new THREE.Clock(); let anzeigeT = 0, rueckT = 0, naviT = 0;
let simZeit = 0, ANSICHT = 0, kurvenBlick = 0, kopfNeig = 0, vKopf = 0; const ansichtPos = new THREE.Vector3(), ansichtZiel = new THREE.Vector3();
function ansichtWechseln() { if (renderer.xr.isPresenting) return; ANSICHT = (ANSICHT + 1) % 3; ansichtPos.set(0, 1e5, 0); funkSpruch(['Ansicht: Fahrerkabine', 'Ansicht: hinter dem SKW', 'Ansicht: von oben'][ANSICHT]); }
addEventListener('wheel', e => { if (renderer.xr.isPresenting || ANSICHT) return; kamera.fov = Math.max(45, Math.min(95, kamera.fov + Math.sign(e.deltaY) * 4)); kamera.updateProjectionMatrix(); }, { passive: true });
let leerlaufT = 0;
function schritt(dtFest, ohneBild) {
  const dt = dtFest || Math.min(.04, uhr.getDelta());
  if (!dtFest && !renderer.xr.isPresenting && (!$('#start').hidden || !$('#ergebnis').hidden)) { leerlaufT += dt; if (leerlaufT < 1.5) return; leerlaufT = 0; }
  simZeit += dt; const t = simZeit;
  if (!koopIstBeifahrer()) eingabe(dt);
  koopTick(dt);
  if (!koopIstBeifahrer() && (SP.aktiv || Math.abs(F.v) > .01)) physik(dt);
  federung(dt, t); if (!koopIstBeifahrer()) schichtLogik(dt); baggerTick(dt, t); radladerTick(dt); kiTick(dt, t); staubTick(dt); weltTick(dt); tonTick(dt);
  // Mulde kippen (Hydraulik)
  F.kippen += Math.sign(F.kippZiel - F.kippen) * Math.min(Math.abs(F.kippZiel - F.kippen), dt * .12); MULDE_DREH.rotation.x = F.kippen * .95;
  // Staub hinter den Hinterrädern
  if (Math.abs(F.v) > 3 && Math.random() < Math.abs(F.v) / 14 && !aufAsphalt(F.x, F.z)) { const [x, z] = radPos((Math.random() < .5 ? -1 : 1) * 3, 3); staubWolke(new THREE.Vector3(x, LKW.position.y + .5, z), 1); }
  // Lenkrad + Hebel sichtbar bewegen
  LENKRAD.rotation.y = lenkradWinkel; HEBEL.rotation.x = -(F.gas - F.brems) * .45;
  // Dampf, Markierung
  for (const w of dampf) { w.t = (w.t + dt * .05) % 1; w.m.position.set(w.q.x + w.t * 18, w.q.y + w.t * 40, w.q.z); w.m.scale.setScalar(1 + w.t * 3); w.m.material.opacity = .45 * (1 - w.t); }
  if (markierung.visible) { markierung.userData.pfeil.position.y = 11 + Math.sin(t * 3) * 1.2; markierung.userData.pfeil.rotation.y += dt * 2; }
  // PC-Kamera: Kopf im Fahrersitz, Maus schaut herum
  if (!renderer.xr.isPresenting) {
    if (ANSICHT === 0) { kurvenBlick += (F.lenk * .45 * Math.min(1, Math.abs(F.v) / 3) * Math.sign(F.v || 1) - kurvenBlick) * Math.min(1, dt * 2.5); kopfNeig += (Math.max(-.04, Math.min(.04, -(F.v - vKopf) / Math.max(dt, 1e-3) * .012)) - kopfNeig) * Math.min(1, dt * 4); vKopf = F.v; kamera.position.copy(AUGE); kamera.position.z += kopfNeig * 1.5; kamera.rotation.set(blick.pitch + kopfNeig, blick.yaw + kurvenBlick, -F.lenk * .02 * Math.min(1, Math.abs(F.v) / 6), 'YXZ'); }
    else { const vx = -Math.sin(F.psi), vz = -Math.cos(F.psi), P = LKW.position; const ab = ANSICHT === 1 ? 24 : 6, ho = ANSICHT === 1 ? 10 : 55; ansichtZiel.set(P.x - vx * ab, P.y + ho, P.z - vz * ab); ansichtPos.lerp(ansichtZiel, Math.min(1, dt * (ANSICHT === 1 ? 3 : 6))); if (ansichtPos.distanceTo(ansichtZiel) > 60) ansichtPos.copy(ansichtZiel); rig.updateMatrixWorld(true); kamera.position.copy(rig.worldToLocal(ansichtPos.clone())); kamera.updateMatrixWorld(true); kamera.lookAt(P.x + vx * 8, P.y + 2, P.z + vz * 8); }
  }
  haendeMalen(); blickTick(dt);
  anzeigeT -= dt; if (anzeigeT <= 0) { anzeigeT = .1; anzeigeMalen(); }
  if (SP.meldT > 0) { SP.meldT -= dt; funk.m.visible = true; } else funk.m.visible = SP.aktiv && false;
  // Rückfahrkamera mit 12 Bildern pro Sekunde
  const menuOffen = !!menuGruppe; monitor.visible = monitorRahmen.visible = !menuOffen;
  const rueckSicht = F.gang === 'R' || SP.phase === 'kippen' || (SP.phase === 'zumBrecher' && Math.hypot(F.x - KIPPSTELLE.x, F.z - KIPPSTELLE.z) < 45);
  monitor.material = rueckSicht ? kameraMat : naviMat; naviT -= dt; if (!rueckSicht && naviT <= 0 && !menuOffen) { naviT = .2; naviMalen(); }
  if (ohneBild) return;
  if (!menuOffen) spiegelRendern();
  rueckT -= dt; if (rueckSicht && rueckT <= 0 && !menuOffen) { rueckT = 1 / 12; const xr = renderer.xr.enabled, ziel = renderer.getRenderTarget(); renderer.xr.enabled = false; renderer.setRenderTarget(rueckZiel); renderer.render(scene, rueckKamera); renderer.setRenderTarget(ziel); renderer.xr.enabled = xr; }
  renderer.render(scene, kamera);
}

/* ---------- Start ---------- */
let weltFertig = false;
const welt = (async () => {
  const pause = () => new Promise(r => setTimeout(r, 0)), info = t => { const el = $('#ladeInfo'); if (el) el.textContent = t; const l = $('#ladenText2'); if (l) l.textContent = t; };
  const schritte = [['Gelände', gelaende], ['Brecher und Werkstatt', brecher], ['Bagger', baggerBauen], ['Radlader', radladerBauen], ['Kalkwerk und Straßen', umgebungBauen], ['Wald', baeumePflanzen], ['Felsen', felsenStreuen], ['Gras', grasStreuen], ['Dampf', dampfBauen]];
  for (let i = 0; i < schritte.length; i++) { info(`Steinbruch wird gebaut … ${Math.round(i / schritte.length * 100)} % (${schritte[i][0]})`); await pause(); schritte[i][1](); }
  zusammenfassen(scene, new Set([LKW, KI.g, bagger.b, radlader.g, markierung, ...autos.map(a => a.g)])); zusammenfassen(bagger.b, new Set([bagger.oben])); zusammenfassen(KI.a, new Set([KI.ladung])); zusammenfassen(radlader.g);
  federung(.016, 0); await pause();
  renderer.setAnimationLoop(() => schritt()); weltFertig = true; info('Bereit!');
  document.querySelectorAll('#start button').forEach(b => b.classList.remove('wartet'));
})();
async function vrLos(sitzung) {
  try { const s = sitzung || await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
    tonStart(); SCHUETTELN = +$('#schuetteln').value; qualitaetSetzen($('#grafik').value, true); TUNNEL = $('#tunnel').checked; sitzhoeheSetzen(); tageszeitSetzen($('#tageszeit').value);
    if (!weltFertig) { $('#vrInfo').textContent = 'VR läuft – Steinbruch wird noch gebaut …'; await welt; }
    let raum = 'local-floor'; try { await s.requestReferenceSpace('local-floor'); } catch (e) { raum = 'local'; }
    renderer.xr.setReferenceSpaceType(raum); renderer.xr.setFoveation && renderer.xr.setFoveation(1); await renderer.xr.setSession(s);
    s.addEventListener('end', () => { if (window.__vrFrei) window.__vrFrei(); $('#start').hidden = false; SP.aktiv = false; vrMenuWeg(); kamera.position.copy(AUGE); });
    $('#start').hidden = true; if (window.__ladenAus) window.__ladenAus();
    setTimeout(() => { sitzEinstellen(); vrHauptmenu(); }, 600);
  } catch (e) { $('#vrInfo').textContent = 'VR konnte nicht starten: ' + e.message; if (window.__ladenFehler) window.__ladenFehler('VR konnte nicht starten: ' + e.message); }
}
window.__vrStart = () => vrLos(null);
// Koop-Lobby auf der Startseite
{ lobbyAuf(); const $1 = id => document.getElementById(id);
  if ($1('koopNeuZwei')) $1('koopNeuZwei').onclick = () => { KOOP.tauschMin = +$1('koopTausch').value; koopErstellen('zwei'); };
  if ($1('koopNeuBei')) $1('koopNeuBei').onclick = () => { KOOP.tauschMin = +$1('koopTausch').value; koopErstellen('bei'); };
  if ($1('koopBei')) $1('koopBei').onclick = () => { const r = ($1('koopRaum').value || '').replace(/\D/g, '').slice(0, 4); if (r.length !== 4) { koopStatus('Bitte den 4-stelligen Code eingeben.'); return; } koopBeitreten(r); };
  if ($1('koopAus')) $1('koopAus').onclick = () => koopTrennen();
  if ($1('koopName')) { try { $1('koopName').value = localStorage.getItem('skw-name') || ''; } catch (e) {} $1('koopName').onchange = () => { try { localStorage.setItem('skw-name', $1('koopName').value.toUpperCase().replace(/[^A-Z0-9ÄÖÜ _-]/g, '').slice(0, 14)); } catch (e) {} }; }
  serverListeZeigen();
}
window.__vrSessionDa = () => vrLos(window.__xrSession);
if (window.__xrSession) window.__vrSessionDa();
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!window.__xrSession) $('#vrInfo').textContent = ok ? 'VR-Brille erkannt. Setz Dich hin und tipp auf „In VR starten“!' : 'Keine VR-Brille erkannt. Du kannst am Bildschirm fahren.'; }).catch(() => {});
else $('#vrInfo').textContent = 'Dieser Browser kann kein WebXR. Am Bildschirm geht es trotzdem.';
const pcStart = async frei => { if (window.__ladenAn) window.__ladenAn('Spiel startet …'); if (!weltFertig) { $('#ladeInfo').textContent = 'Einen Moment, der Steinbruch wird noch gebaut …'; await welt; } if (window.__ladenAus) window.__ladenAus(); tonStart(); sitzhoeheSetzen(); SCHUETTELN = +$('#schuetteln').value; qualitaetSetzen($('#grafik').value, false); tageszeitSetzen($('#tageszeit').value); $('#start').hidden = true; $('#pcHud').hidden = false; if (matchMedia('(pointer:coarse)').matches) $('#touch').hidden = false; schichtStart(frei); if (KOOP.an && KOOP.host) koopSenden({ t: 'start', frei }); if (frei) funkSpruch('Freie Fahrt: Folge den gelben Leuchtsäulen auf Tour durchs Werk und über die Aarstraße. G = Gurt, C = Ansicht.'); };
$('#pcBtn').onclick = () => pcStart(false); if ($('#freiBtn')) $('#freiBtn').onclick = () => pcStart(true);
window.__skw = { F, SP, schichtStart, gangSetzen, kippenUmschalten, hupen, get lenk() { return lenkradWinkel; }, set lenk(v) { lenkradWinkel = v; }, hoehe, RAMPE, LADESTELLE, KIPPSTELLE, befahrbar, rig, LKW, vrMenu, KI, TOUR, KOOP, dbg: { scene, renderer, THREE, kamera, qualitaetSetzen, schritt, randR, blick, vrHauptmenu, vrKoopMenu, vrServerListe, menuKnoepfe: () => menuKnoepfe } };
