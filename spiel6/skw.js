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
const G = 9.81, SCHICHT = 600;

/* ---------- Grundgerüst ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ccbe8); scene.fog = new THREE.Fog(0xc9dcea, 120, 650);
const kamera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, .03, 1500);
addEventListener('resize', () => { kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x9a8c74, 1.2));
const sonne = new THREE.DirectionalLight(0xfff0d8, 1.7); sonne.position.set(-150, 220, 90); scene.add(sonne);

const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
function box(w, h, d, m, x, y, z, p) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? mat(m) : m); b.position.set(x, y, z); if (p) p.add(b); return b; }
function zyl(r, h, m, x, y, z, p, seg = 16, r2) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, seg), typeof m === 'number' ? mat(m) : m); c.position.set(x, y, z); if (p) p.add(c); return c; }
function gruppe(x = 0, y = 0, z = 0, p) { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; }
function canvasTex(w, h, mal, wdh) { const c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (wdh) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...wdh); } t.anisotropy = 4; return t; }
function panel(b, h, px) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / b); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); return { m, c, g: c.getContext('2d'), t, w: c.width, h: c.height, auf() { t.needsUpdate = true; } }; }
const hash = (x, y) => { let h = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };
function rausch(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, s = t => t * t * (3 - 2 * t); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf); }

/* =========================================================================
   STEINBRUCH: Schüssel mit Bermen, Spiral-Rampe, Plateau mit Brecher
   ========================================================================= */
const SOHLE = -32, RAND = 162, FUSS = 84, BAHN = 9; // Fahrbahn-Halbbreite 9 m (SKW ist ~6,1 m breit)
const RAMPE = []; // Mittellinie: {x, z, y}
(function rampeBauen() {
  RAMPE.push({ x: 8, z: 196, y: 0 }, { x: 4, z: 178, y: 0 });
  const t0 = Math.PI / 2, T = 3.25, N = 60;
  for (let i = 0; i <= N; i++) { const t = i / N, th = t0 + t * T, r = 158 - 72 * t; RAMPE.push({ x: r * Math.cos(th), z: r * Math.sin(th), y: SOHLE * (t < .03 ? 0 : (t - .03) / .97) }); }
  const e = RAMPE[RAMPE.length - 1]; RAMPE.push({ x: e.x - 6, z: e.z + 14, y: SOHLE }, { x: e.x - 20, z: e.z + 34, y: SOHLE });
})();
function naechsterRampenpunkt(x, z) {
  let best = { d: 1e9, y: 0, t: 0, i: 0 };
  for (let i = 0; i < RAMPE.length - 1; i++) { const a = RAMPE[i], b = RAMPE[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz; let t = ((x - a.x) * dx + (z - a.z) * dz) / l2; t = Math.max(0, Math.min(1, t)); const px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(x - px, z - pz); if (d < best.d) best = { d, y: a.y + (b.y - a.y) * t, i, t }; }
  return best;
}
function schuessel(x, z) {
  const r = Math.hypot(x, z); if (r <= FUSS) return SOHLE; if (r >= RAND) return 0;
  const h = (r - FUSS) / (RAND - FUSS) * -SOHLE; // 0..32 m über Sohle
  const stufe = 8, n = Math.floor(h / stufe), f = (h - n * stufe) / stufe; // Bermen: Wand steil, Berme flach
  const ter = n * stufe + stufe * Math.min(1, Math.pow(Math.max(0, (f - .55) / .45), .6));
  return SOHLE + ter + (rausch(x * .08, z * .08) - .5) * 1.2;
}
// Freie Flächen: Plateau am Brecher und Bruchsohle
const PLATEAU = { x0: -70, x1: 70, z0: 160, z1: 250 };
const imPlateau = (x, z) => x > PLATEAU.x0 && x < PLATEAU.x1 && z > PLATEAU.z0 && z < PLATEAU.z1;
const aufSohle = (x, z) => Math.hypot(x, z) < FUSS - 3;
function bodenwelle(x, z) { return (rausch(x * .21, z * .21) - .5) * .16 + (rausch(x * .055 + 9, z * .055) - .5) * .35 + Math.max(0, .5 - rausch(x * .6, z * .6)) * -.09; }
// Schlaglöcher und Querrinnen auf der Rampe
const LOECHER = [];
function hoehe(x, z) {
  const rp = naechsterRampenpunkt(x, z);
  let y = schuessel(x, z);
  if (imPlateau(x, z)) y = 0 + bodenwelle(x, z) * .6;
  if (rp.d < BAHN) y = rp.y + bodenwelle(x, z);
  else if (rp.d < BAHN + 3.4) { const b = 1 - Math.abs(rp.d - (BAHN + 1.7)) / 1.7; y = Math.max(rp.y, Math.min(y, rp.y + 6)) * 0 + rp.y + Math.max(0, b) * 1.7 + (imPlateau(x, z) || aufSohle(x, z) ? -1.7 * Math.max(0, b) : 0); }
  else if (rp.d < BAHN + 22 && !imPlateau(x, z)) { const k = (rp.d - BAHN - 3.4) / 18.6, s = k * k * (3 - 2 * k); y = rp.y + (y - rp.y) * s; }
  if (Math.abs(x - KIPPSTELLE.x) < 7.5 && z > KIPPSTELLE.z && z < KIPPSTELLE.z + 9.5) return -5.1;
  for (const l of LOECHER) { const d = Math.hypot(x - l.x, z - l.z); if (d < l.r) y -= l.t * (1 + Math.cos(d / l.r * Math.PI)) / 2; }
  return y;
}
function befahrbar(x, z) { return naechsterRampenpunkt(x, z).d < BAHN + .6 || imPlateau(x, z) || aufSohle(x, z); }

/* ---------- Gelände-Mesh ---------- */
const kalkTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2); } }, [1, 1]);
function gelaende() {
  const S = 2.5, X0 = -260, X1 = 260, Z0 = -230, Z1 = 330, nx = (X1 - X0) / S + 1, nz = (Z1 - Z0) / S + 1;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = X0 + i * S, z = Z0 + j * S, y = hoehe(x, z), k = j * nx + i; pos.set([x, y, z], k * 3); uv.set([x / 7, z / 7], k * 2);
    const rp = naechsterRampenpunkt(x, z), r = Math.hypot(x, z); let c;
    if (rp.d < BAHN || imPlateau(x, z) || aufSohle(x, z)) c = [.72, .68, .6]; // Fahrbahn: Schotter
    else if (rp.d < BAHN + 3.4) c = [.66, .62, .54]; // Sicherheitswall
    else if (r < RAND + 4) c = [.92, .9, .84]; // Kalkwand
    else { const gr = rausch(x * .03, z * .03); c = [.45 + gr * .1, .56 + gr * .1, .32]; } // Wiese
    const n = (rausch(x * .4, z * .4) - .5) * .06; col.set([c[0] + n, c[1] + n, c[2] + n], k * 3);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: kalkTex, vertexColors: true })));
}

/* ---------- Brecher, Bagger, Umgebung ---------- */
const KIPPSTELLE = { x: -30, z: 207, breite: 12 }; // Bunkerkante bei z = 207, LKW steht südlich davon, Heck nach Norden
const LADESTELLE = { x: -36, z: -30, r: 6 };
const HINDERNISSE = []; // Kreise {x,z,r}
let brecherTeile = {};
function brecher() {
  const g = gruppe(KIPPSTELLE.x, 0, KIPPSTELLE.z, scene);
  // Bunker: Grube mit Betonwänden, Anschlagbalken an der Kante
  box(16, 6, 1, 0x9a9890, 0, -2.5, 0, g); box(1, 6, 10, 0x9a9890, -8, -2.5, 5, g); box(1, 6, 10, 0x9a9890, 8, -2.5, 5, g);
  box(16, .5, 10, 0x4a4844, 0, -5.4, 5, g);
  const anschlag = box(14, .9, .9, 0xffd21f, 0, .45, -.6, g); for (let i = 0; i < 7; i++) box(1, .92, .92, 0x1d1d1b, -6 + i * 2, .45, -.6, g);
  box(18, 1, 1, 0x9a9890, 0, .5, 10.5, g);
  // Brechergebäude
  box(14, 16, 12, 0xd4d7da, 0, 8, 17, g); box(14.4, .8, 12.4, 0x0460ad, 0, 16.4, 17, g); box(6, 5, .3, 0x3a4048, 0, 5, 10.9, g);
  const band = box(3, 1, 60, 0x3a4048, 20, 12, 30, g); band.rotation.x = -.25; band.rotation.y = .5;
  const schild = panel(5, 1.3, 600); schild.g.fillStyle = '#0460ad'; schild.g.fillRect(0, 0, schild.w, schild.h); schild.g.fillStyle = '#fff'; schild.g.font = `52px ${PIXEL}`; schild.g.textAlign = 'center'; schild.g.fillText('VORBRECHER', schild.w / 2, 100); schild.auf(); schild.m.position.set(0, 13, 10.95); schild.m.rotation.y = Math.PI; g.add(schild.m);
  // Ampel
  const ampel = gruppe(9.5, 0, -1, g); box(.3, 4, .3, 0x3a4048, 0, 2, 0, ampel); box(.6, 1.4, .5, 0x1d1d1b, 0, 4.4, 0, ampel);
  const rot = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0x441111 })); rot.position.set(0, 4.75, -.28); ampel.add(rot);
  const gruen = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0x114411 })); gruen.position.set(0, 4.1, -.28); ampel.add(gruen);
  brecherTeile = { anschlag, rot, gruen };
  HINDERNISSE.push({ x: KIPPSTELLE.x, z: KIPPSTELLE.z + 17, r: 9 });
  // Werkstatt und Kalkwerk im Hintergrund
  const ws = gruppe(42, 0, 222, scene); box(24, 9, 16, 0xe6e8e4, 0, 4.5, 0, ws); box(24.4, .6, 16.4, 0x0460ad, 0, 9.3, 0, ws); for (let i = 0; i < 2; i++) box(6, 7, .3, 0x5a6066, -6 + i * 12, 3.5, -8.1, ws); HINDERNISSE.push({ x: 42, z: 222, r: 13 });
  for (let i = 0; i < 3; i++) { const o = zyl(3, 36, 0x9a9488, -40 + i * 14, 18, 300, scene, 14, 3.6); zyl(3.1, 1, 0x0460ad, o.position.x, 30, 300, scene, 14); dampfQuellen.push(new THREE.Vector3(o.position.x, 37, 300)); }
  for (let i = 0; i < 4; i++) zyl(4, 26, 0xeceae4, 30 + i * 10, 13, 280, scene, 18);
  // Tempo-30-Schild an der Rampe
  const t30 = gruppe(14, 0, 182, scene); box(.15, 2.6, .15, 0x9aa4aa, 0, 1.3, 0, t30); const sp = panel(1.1, 1.1, 256); sp.g.beginPath(); sp.g.arc(128, 128, 120, 0, 7); sp.g.fillStyle = '#e2453b'; sp.g.fill(); sp.g.beginPath(); sp.g.arc(128, 128, 92, 0, 7); sp.g.fillStyle = '#fff'; sp.g.fill(); sp.g.fillStyle = '#000'; sp.g.font = `bold 120px Arial`; sp.g.textAlign = 'center'; sp.g.fillText('30', 128, 170); sp.auf(); sp.m.position.y = 2.9; t30.add(sp.m); t30.rotation.y = Math.PI;
}
const dampfQuellen = [];
let bagger = null;
function baggerBauen() {
  const b = gruppe(-52, SOHLE, -50, scene); b.rotation.y = .8;
  for (const s of [-1, 1]) { box(1.4, 1.6, 7, 0x1d1d1b, s * 2.4, .8, 0, b); }
  box(4, .8, 4, 0x3a3a3a, 0, 1.9, 0, b);
  const oben = gruppe(0, 2.3, 0, b); box(5.2, 3, 7, 0xffd21f, 0, 1.6, 1, oben); box(2, 2.4, 2.4, 0xffd21f, -1.6, 4.2, -1.6, oben); box(1.8, 1.4, .1, new THREE.MeshLambertMaterial({ color: 0x7fb8d8, transparent: true, opacity: .7 }), -1.6, 4.5, -2.85, oben); box(5, 1.8, 1.4, 0x3a3a3a, 0, 1.4, 4.4, oben);
  const ausleger = gruppe(.8, 2.5, -2, oben); const a1 = box(1, 1.2, 9, 0xffd21f, 0, 0, -4.5, ausleger); ausleger.rotation.x = .55;
  const stiel = gruppe(0, 0, -9, ausleger); box(.8, .9, 6, 0xffd21f, 0, 0, -3, stiel); stiel.rotation.x = -1.2;
  const loeffel = gruppe(0, 0, -6, stiel); box(3, 2, 2.2, 0x5a6066, 0, -.6, -.6, loeffel); const inhalt = box(2.6, .8, 1.8, 0xd8d0c0, 0, .3, -.6, loeffel); inhalt.visible = false;
  for (let i = 0; i < 5; i++) box(.2, .4, .2, 0x2a2c30, -1.2 + i * .6, -1.7, -1.4, loeffel);
  bagger = { b, oben, ausleger, stiel, loeffel, inhalt, t: 0, phase: 'warten', drehRuhe: 0, drehLkw: 0 };
  HINDERNISSE.push({ x: -52, z: -50, r: 6.5 });
  // Abbauwand mit Haufwerk
  for (let i = 0; i < 18; i++) { const a = 3.7 + (i / 18) * .9, r = 74 + hash(i, 3) * 8; const st = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 + hash(i, 1) * 2.2, 0), mat(0xd8d2c2)); st.position.set(Math.cos(a) * r, SOHLE + .8, Math.sin(a) * r); st.rotation.set(i, i * 2, 0); scene.add(st); }
}
/* Radlader, der auf der Sohle hin und her fährt (Verkehr!) */
let radlader = null;
function radladerBauen() { const g = gruppe(20, SOHLE, 20, scene); box(2.6, 1.6, 5, 0xffd21f, 0, 1.6, 0, g); box(1.8, 1.8, 1.8, 0xffd21f, 0, 3.2, .6, g); box(3.2, 1.2, .8, 0x5a6066, 0, 1, -3.2, g); for (const [x, z] of [[-1.4, -1.5], [1.4, -1.5], [-1.4, 1.6], [1.4, 1.6]]) { const r = zyl(.85, .6, 0x1d1d1b, x, .85, z, g, 14); r.rotation.z = Math.PI / 2; } radlader = { g, t: 0 }; }

/* =========================================================================
   DER SKW (Muldenkipper, ca. 60 t leer, 90 t Nutzlast)
   ========================================================================= */
const LKW = gruppe(0, 0, 0, scene); // Fahrgestell: Position + Gierwinkel
const AUFBAU = gruppe(0, 0, 0, LKW); // gefedert: Hub, Nicken, Wanken
const GELB = mat(0xf2b818), SCHWARZ = mat(0x1d1d1b), STAHL = mat(0x5a6066);
const ACHSE_V = -2.6, ACHSE_H = 2.0, SPUR = 2.25, RADR = 1.35, RADSTAND = ACHSE_H - ACHSE_V;
const reifen = [];
function reifenMesh(x, z, doppelt) {
  const g = gruppe(x, RADR, z, LKW);
  const n = doppelt ? 2 : 1; for (let k = 0; k < n; k++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(RADR, RADR, .95, 22), SCHWARZ); t.rotation.z = Math.PI / 2; t.position.x = (k ? 1 : 0) * Math.sign(x) * 1.0; g.add(t);
    for (let i = 0; i < 12; i++) { const s = box(.98, .14, .3, 0x2a2a2a, t.position.x, 0, 0, g); s.position.y = Math.cos(i / 12 * Math.PI * 2) * (RADR - .02); s.position.z = Math.sin(i / 12 * Math.PI * 2) * (RADR - .02); s.rotation.x = -i / 12 * Math.PI * 2; s.userData.dreh = true; }
    const felge = zyl(.75, 1.0, 0xc8a020, t.position.x, 0, 0, g, 12); felge.rotation.z = Math.PI / 2; }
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
const scheinw = []; for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .1), new THREE.MeshBasicMaterial({ color: 0xfff6d0 })); l.position.set(s * .9, 3.3, -4.75); AUFBAU.add(l); scheinw.push(l); }
box(.9, 2.2, .3, 0x5a6066, -2.9, 2.4, -4.6, AUFBAU); // Aufstiegsleiter
// Kabine links auf dem Deck
const KABINE = gruppe(-1.75, 3.68, -3.15, AUFBAU);
const glas = new THREE.MeshLambertMaterial({ color: 0x9cc8e0, transparent: true, opacity: .18, depthWrite: false });
box(2.2, .12, 2.3, 0x2a2c30, 0, 0, 0, KABINE); // Boden
box(2.2, .12, 2.3, GELB, 0, 2.35, 0, KABINE); // Dach
for (const [x, z] of [[-1.05, -1.1], [1.05, -1.1], [-1.05, 1.1], [1.05, 1.1]]) box(.1, 2.3, .1, GELB, x, 1.18, z, KABINE); // Säulen
box(2.2, 1.0, .08, GELB, 0, .5, 1.12, KABINE); box(.08, .9, 2.3, GELB, 1.1, .45, 0, KABINE); box(.08, .9, 2.3, GELB, -1.1, .45, 0, KABINE);
box(2.1, 1.3, .03, glas, 0, 1.7, -1.13, KABINE); box(.03, 1.3, 2.2, glas, -1.12, 1.6, 0, KABINE); box(.03, 1.3, 2.2, glas, 1.12, 1.6, 0, KABINE); box(2.1, 1.2, .03, glas, 0, 1.6, 1.13, KABINE);
// Sitz
const SITZ = gruppe(0, .12, .35, KABINE); box(.6, .14, .55, 0x2a2c30, 0, .45, 0, SITZ); box(.6, .8, .14, 0x2a2c30, 0, .9, .3, SITZ); box(.12, .2, .5, 0x2a2c30, .38, .65, 0, SITZ);
// Augpunkt des Fahrers (Kabine lokal)
const AUGE = new THREE.Vector3(0, 1.32, .25);
// Armaturenbrett
const ARMATUR = gruppe(0, .85, -.68, KABINE); box(2.0, .5, .45, 0x464a50, 0, 0, 0, ARMATUR); ARMATUR.rotation.x = .3; // Oberseite zum Fahrer geneigt
const anzeige = panel(.56, .21, 840); anzeige.m.position.set(0, .2, .02); anzeige.m.rotation.x = -.35; ARMATUR.add(anzeige.m); anzeige.m.position.set(0, .33, -.05); anzeige.m.rotation.x = -1.0;
const funk = panel(.62, .12, 900); funk.m.position.set(0, 1.98, -1.05); funk.m.rotation.x = .25; KABINE.add(funk.m);
// Rückfahrkamera-Monitor
const rueckZiel = new THREE.WebGLRenderTarget(320, 200); rueckZiel.texture.colorSpace = THREE.SRGBColorSpace;
const monitor = new THREE.Mesh(new THREE.PlaneGeometry(.26, .16), new THREE.MeshBasicMaterial({ map: rueckZiel.texture, toneMapped: false })); monitor.position.set(.62, 1.35, -.78); monitor.rotation.set(-.15, -.35, 0); KABINE.add(monitor);
const monitorRahmen = box(.29, .19, .03, 0x111111, .62, 1.35, -.8, KABINE); monitorRahmen.rotation.set(-.15, -.35, 0);
const rueckKamera = new THREE.PerspectiveCamera(80, 1.6, .5, 200); rueckKamera.position.set(0, 4.2, 5.6); rueckKamera.rotation.set(-.55, Math.PI, 0); AUFBAU.add(rueckKamera);
// Lenkrad an der Lenksäule
const LENKSAEULE = gruppe(0, 1.0, -.25, KABINE); LENKSAEULE.rotation.x = .95; // Lenkradfläche zeigt zum Fahrer, Säule geht schräg nach vorn ins Armaturenbrett
zyl(.03, .45, 0x1d1d1b, 0, -.2, 0, LENKSAEULE, 8);
const LENKRAD = gruppe(0, 0, 0, LENKSAEULE);
const kranz = new THREE.Mesh(new THREE.TorusGeometry(.21, .022, 10, 32), mat(0x1d1d1b)); kranz.rotation.x = Math.PI / 2; LENKRAD.add(kranz);
for (let i = 0; i < 3; i++) { const sp = box(.2, .02, .03, 0x3a3a3a, 0, 0, 0, LENKRAD); const a = i / 3 * Math.PI * 2 + Math.PI / 2; sp.position.set(Math.cos(a) * .1, 0, Math.sin(a) * .1); sp.rotation.y = -a; }
zyl(.05, .05, 0xf2b818, 0, .02, 0, LENKRAD, 12);
const knauf = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), mat(0xe2453b)); knauf.position.set(.21, .02, 0); LENKRAD.add(knauf);
// Fahrhebel rechts (Gas nach vorn drücken, Bremse zurückziehen)
const HEBEL_DREH = gruppe(.43, .72, -.02, KABINE); box(.14, .18, .3, 0x2a2c30, 0, -.09, 0, HEBEL_DREH);
const HEBEL = gruppe(0, 0, 0, HEBEL_DREH); zyl(.015, .26, 0x9aa4aa, 0, .13, 0, HEBEL, 8); const hebelKnauf = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), mat(0x1d1d1b)); hebelKnauf.position.y = .28; HEBEL.add(hebelKnauf);
// Taster auf der Armatur (antippen mit dem Zeigefinger)
const TASTER = [];
const KONSOLE = [-1, 1].map(s => { const g = gruppe(s * .5, .98, -.3, KABINE); g.rotation.set(.55, -s * .35, 0); box(.46, .06, .2, 0x464a50, 0, -.04, 0, g); box(.06, .5, .06, 0x2a2c30, 0, -.3, .02, g); return g; });
function taster(name, text, farbe, x, y, z) { const t = gruppe(x, y, z, KONSOLE[['V', 'N', 'R'].includes(name) ? 0 : 1]); const k = box(.12, .04, .14, farbe, 0, 0, 0, t); const p = panel(.12, .14, 200); p.g.fillStyle = '#1d1d1b'; p.g.font = `${text.length > 2 ? 36 : 80}px ${PIXEL}`; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; p.g.fillText(text, 100, 117); p.auf(); p.m.rotation.x = -Math.PI / 2; p.m.position.set(0, .0205, 0); k.add(p.m); TASTER.push({ name, k, t, an: false, farbe }); return k; }
taster('V', 'V', 0x3cc46a, -.14, 0, 0); taster('N', 'N', 0x9aa4aa, 0, 0, 0); taster('R', 'R', 0xe2453b, .14, 0, 0);
taster('KIPPEN', 'KIPP', 0xffd21f, -.14, 0, 0); taster('HUPE', 'HUPE', 0x70ceec, 0, 0, 0); taster('SITZ', 'SITZ', 0x5a6066, .14, 0, 0);
// Mulde (kippbar um die Hinterkante)
const MULDE_DREH = gruppe(0, 3.25, 5.4, AUFBAU);
const MULDE = gruppe(0, 0, -5.4, MULDE_DREH);
box(6.0, .25, 7.1, GELB, 0, .1, 1.85, MULDE); for (const s of [-1, 1]) box(.25, 2.6, 7.1, GELB, s * 3, 1.4, 1.85, MULDE); box(6.0, 3.1, .25, GELB, 0, 1.65, -1.7, MULDE);
box(6.2, .25, 3.7, GELB, -.1, 3.2, -3.5, MULDE); // Schutzdach über der Kabine
for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(.2, 2.5, .2, mat(0xd8a010), s * 3.12, 1.4, -.6 + i * 1.8, MULDE);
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
const F = { x: 6, z: 214, psi: Math.PI * 1.0, v: 0, lenk: 0, gas: 0, brems: 0, richtung: 1, gang: 'N', ladung: 0, drehzahl: 700, gangNr: 1,
  hub: 0, hubV: 0, nick: 0, nickV: 0, wank: 0, wankV: 0, kippen: 0, kippZiel: 0, wackel: 0, letzteHupe: -99, hupe: 0 };
const MASSE_LEER = 62000, P_MAX = 740000, F_ZUG = 300000;
const vorn = () => new THREE.Vector3(-Math.sin(F.psi), 0, -Math.cos(F.psi));
function radPos(lx, lz) { const s = Math.sin(F.psi), c = Math.cos(F.psi); return [F.x + lx * c + lz * s, F.z - lx * s + lz * c]; }
let lenkradWinkel = 0; // rad, ±3π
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
  for (const [lx, lz] of [[-2.8, -5.5], [2.8, -5.5], [-2.8, 4.6], [2.8, 4.6]]) { const [px, pz] = radPosBei(nx, nz, F.psi, lx, lz); if (!befahrbar(px, pz)) stoss = 'wall'; for (const h of HINDERNISSE) if (Math.hypot(px - h.x, pz - h.z) < h.r) stoss = 'objekt'; }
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
  let anreg = 0; for (let i = 0; i < 4; i++) { anreg += (h[i] - F.radAlt[i]); } F.radAlt = h;
  F.hubV += anreg / Math.max(dt, .008) * .09 - (h[0] + h[1] - h[2] - h[3]) * 0;
  F.nickV += ((h[0] + h[1]) - (F.radAltV || (h[0] + h[1]))) * 2.2; F.radAltV = h[0] + h[1];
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
function funkSpruch(text, farbe = '#ffd21f') {
  const { g, w, h } = funk; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(6,34,63,.88)'; g.fillRect(0, 0, w, h); g.fillStyle = '#70ceec'; g.font = `20px ${PIXEL}`; g.fillText('📻 FUNK', 16, 34);
  g.fillStyle = farbe; g.font = `38px ${TEXT}`; zeilen(g, text, w - 30).slice(0, 2).forEach((z, i) => g.fillText(z, 16, 80 + i * 40)); funk.auf(); SP.meldT = 7; ton(1200, .05, 'square', .03); setTimeout(() => ton(900, .05, 'square', .03), 70);
  if ($('#pcInfo')) $('#pcInfo').textContent = text;
}
function zeilen(g, t, max) { const o = []; let z = ''; for (const w of t.split(' ')) { const n = z ? z + ' ' + w : w; if (g.measureText(n).width > max && z) { o.push(z); z = w; } else z = n; } if (z) o.push(z); return o; }
function strafe(text, p) { if (SP.zeit - SP.letzteStrafe < 2.5) return; SP.letzteStrafe = SP.zeit; SP.strafen += p; funkSpruch('⚠ ' + text + ` (−${p} Punkte)`, '#ff8a7a'); ton(220, .4, 'sawtooth', .06); }
function zielSetzen(z) { SP.ziel = z; markierung.visible = !!z; if (z) markierung.position.set(z.x, hoehe(z.x, z.z) + .05, z.z); }
const markierung = new THREE.Group(); scene.add(markierung);
{ const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 6, 40), new THREE.MeshBasicMaterial({ color: 0x70ceec, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .2; markierung.add(ring);
  const pfeil = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 4), new THREE.MeshBasicMaterial({ color: 0x70ceec })); pfeil.rotation.x = Math.PI; pfeil.position.y = 12; markierung.add(pfeil); markierung.userData.pfeil = pfeil; }
function schichtStart() {
  Object.assign(SP, { phase: 'zumBagger', zeit: 0, tonnen: 0, fuhren: 0, strafen: 0, aktiv: true, schaufeln: 0 });
  Object.assign(F, { x: 6, z: 214, psi: 0, v: 0, ladung: 0, gang: 'N', richtung: 1, kippen: 0, kippZiel: 0 }); lenkradWinkel = 0; ladungZeigen(0); gangSetzen('N');
  zielSetzen({ x: LADESTELLE.x, z: LADESTELLE.z, r: LADESTELLE.r });
  funkSpruch('Moin SKW 3! Motor läuft. Fahr runter zum Bagger auf der Sohle: Gang V, Tempo 30, auf der Rampe rechts fahren, SKW 7 kommt Dir entgegen!');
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
  if (SP.zeit >= SCHICHT) schichtEnde();
}
function baggerTick(dt, t) {
  const b = bagger; if (!b) return; b.t += dt;
  const zumLkw = Math.atan2(F.x - (-52), F.z - (-50)) - b.b.rotation.y + Math.PI;
  const ruhe = .2; // Richtung Abbauwand
  const setze = (dreh, ausl, stiel, loeff) => { b.oben.rotation.y += (dreh - b.oben.rotation.y) * Math.min(1, dt * 1.6); b.ausleger.rotation.x += (ausl - b.ausleger.rotation.x) * Math.min(1, dt * 2); b.stiel.rotation.x += (stiel - b.stiel.rotation.x) * Math.min(1, dt * 2); b.loeffel.rotation.x += (loeff - b.loeffel.rotation.x) * Math.min(1, dt * 2.5); };
  if (b.phase === 'warten') setze(ruhe, .55, -1.2, 0);
  if (b.phase === 'graben') { setze(ruhe, b.t < 1.5 ? .1 : .6, b.t < 1.5 ? -.6 : -1.3, b.t < 1.8 ? .5 : -1.0); if (b.t > 1.8) b.inhalt.visible = true; if (b.t > 3) { b.phase = 'schwenken'; b.t = 0; } if (b.t < 1.8 && Math.random() < .2) staubWolke(b.loeffel.getWorldPosition(new THREE.Vector3()), 1); }
  if (b.phase === 'schwenken') { setze(zumLkw, .7, -1.0, -1.0); if (b.t > 2.6) { b.phase = 'auskippen'; b.t = 0; } }
  if (b.phase === 'auskippen') { setze(zumLkw, .7, -1.0, 1.2); if (b.t > .5 && b.inhalt.visible) { b.inhalt.visible = false; const t1 = 20 + Math.random() * 4; F.ladung = Math.min(95, F.ladung + t1); SP.aktuelleLadung = F.ladung; ladungZeigen(F.ladung); SP.schaufeln++; F.wackel = 1.1; F.hubV -= .9; tonRumpeln(1.2); staubWolke(new THREE.Vector3(F.x, LKW.position.y + 5, F.z), 6); funkSpruch(`Schaufel ${SP.schaufeln}/4 · ${Math.round(F.ladung)} t geladen`); } if (b.t > 1.4) { b.t = 0; b.phase = SP.schaufeln >= 4 || SP.phase !== 'laden' ? 'warten' : 'graben'; } }
}
function radladerTick(dt) { if (!radlader) return; radlader.t += dt * .12; const a = radlader.t; radlader.g.position.set(10 + Math.sin(a) * 30, SOHLE + .1, 10 + Math.cos(a * .7) * 22); radlader.g.rotation.y = Math.atan2(Math.cos(a), -.7 * Math.sin(a * .7)) + Math.PI; const p = radlader.g.position; HINDERNISSE[3] = { x: p.x, z: p.z, r: 3.5 }; }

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
    hupeG = AC.createGain(); hupeG.gain.value = 0; hupeG.connect(master); for (const f of [330, 415]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = AC.createGain(); g.gain.value = .12; o.connect(g).connect(hupeG); o.start(); }
  } catch (e) {}
}
function ton(f, d = .08, typ = 'square', vol = .05, gleit) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = typ; o.frequency.setValueAtTime(f, t); if (gleit) o.frequency.exponentialRampToValueAtTime(gleit, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
function rauschStoss(d, vol, f) { if (!AC) return; const len = AC.sampleRate * d, b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5); const s = AC.createBufferSource(); s.buffer = b; const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; const g = AC.createGain(); g.gain.value = vol; s.connect(fl).connect(g).connect(AC.destination); s.start(); }
const tonRumpeln = (st = 1) => { rauschStoss(.7 * st, .5 * st, 260); ton(60, .5, 'sine', .25 * st, 35); };
const tonStoss = w => { rauschStoss(.4, Math.min(.8, w * .12), 500); ton(70, .3, 'sine', Math.min(.4, w * .06), 40); };
let pieperT = 0, luftT = 0, vAlt = 0;
function tonTick(dt) {
  if (!AC) return; const t = AC.currentTime, rpm = F.drehzahl, last = Math.max(F.gas, F.ladung / 120);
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
function anzeigeMalen() {
  const { g, w, h } = anzeige; g.fillStyle = '#05121e'; g.fillRect(0, 0, w, h);
  const kmh = Math.abs(F.v) * 3.6;
  // Tacho
  g.save(); g.translate(150, 165); g.strokeStyle = '#1d3a52'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 120, Math.PI * .8, Math.PI * 2.2); g.stroke();
  g.strokeStyle = kmh > 30 ? '#ff5a4a' : '#3cff7a'; g.beginPath(); g.arc(0, 0, 120, Math.PI * .8, Math.PI * (.8 + 1.4 * Math.min(1, kmh / 60))); g.stroke();
  g.fillStyle = '#fff'; g.font = `56px ${PIXEL}`; g.textAlign = 'center'; g.fillText(Math.round(kmh), 0, 18); g.font = `16px ${PIXEL}`; g.fillStyle = '#70ceec'; g.fillText('KM/H', 0, 52); g.restore();
  // Gang + Drehzahl
  g.textAlign = 'left'; g.fillStyle = F.gang === 'R' ? '#ff5a4a' : F.gang === 'N' ? '#ffd21f' : '#3cff7a'; g.font = `60px ${PIXEL}`; g.fillText(F.gang === 'V' ? 'V' + F.gangNr : F.gang, 300, 110);
  g.fillStyle = '#1d3a52'; g.fillRect(300, 140, 220, 24); g.fillStyle = F.drehzahl > 1900 ? '#ff5a4a' : '#ffd21f'; g.fillRect(300, 140, 220 * Math.min(1, F.drehzahl / 2200), 24); g.fillStyle = '#9fb6cc'; g.font = `14px ${PIXEL}`; g.fillText(`${Math.round(F.drehzahl)} U/MIN`, 300, 190);
  // Ladung, Schicht
  g.fillStyle = '#70ceec'; g.font = `16px ${PIXEL}`; g.fillText('NUTZLAST', 570, 50); g.fillStyle = '#fff'; g.font = `40px ${PIXEL}`; g.fillText(`${Math.round(F.ladung)} t`, 570, 100);
  const rest = Math.max(0, SCHICHT - SP.zeit); g.fillStyle = '#70ceec'; g.font = `16px ${PIXEL}`; g.fillText('SCHICHT', 570, 150); g.fillStyle = '#ffd21f'; g.font = `30px ${PIXEL}`; g.fillText(`${Math.floor(rest / 60)}:${String(Math.floor(rest % 60)).padStart(2, '0')}`, 570, 192);
  g.fillStyle = '#9fb6cc'; g.font = `16px ${PIXEL}`; g.fillText(`${Math.round(SP.tonnen)} t · ${SP.fuhren} FUHREN`, 570, 240);
  // Ziel-Kompass
  if (SP.ziel) { const dx = SP.ziel.x - F.x, dz = SP.ziel.z - F.z, d = Math.hypot(dx, dz); const rel = Math.atan2(-dx, -dz) - F.psi; g.save(); g.translate(150, 260); g.fillStyle = '#70ceec'; g.font = `14px ${PIXEL}`; g.textAlign = 'center'; g.fillText(`ZIEL ${Math.round(d)} M`, 0, 46); g.rotate(-rel); g.beginPath(); g.moveTo(0, -24); g.lineTo(14, 10); g.lineTo(-14, 10); g.fill(); g.restore(); }
  if (F.kippen > .02) { g.fillStyle = '#ffd21f'; g.font = `18px ${PIXEL}`; g.textAlign = 'left'; g.fillText(`MULDE ${Math.round(F.kippen * 100)} %`, 300, 250); }
  anzeige.auf();
}

/* =========================================================================
   EINGABE: Handtracking (Lenkrad, Fahrhebel, Taster) + Tastatur/Maus
   ========================================================================= */
const tasten = {}; addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!tasten[k]) einmal(k); tasten[k] = true; }); addEventListener('keyup', e => { tasten[e.key.toLowerCase()] = false; });
function einmal(k) { if (!SP.aktiv) return; if (k === 'v' || k === 'f') gangSetzen('V'); if (k === 'n') gangSetzen('N'); if (k === 'r') gangSetzen('R'); if (k === 'k') kippenUmschalten(); if (k === 'h' || k === ' ') hupen(); }
let blick = { yaw: 0, pitch: -.12 }, ziehen = null;
renderer.domElement.addEventListener('pointerdown', e => { ziehen = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { ziehen = null; });
addEventListener('pointermove', e => { if (!ziehen || renderer.xr.isPresenting) return; blick.yaw -= (e.clientX - ziehen.x) * .004; blick.pitch = Math.max(-1.1, Math.min(.6, blick.pitch - (e.clientY - ziehen.y) * .004)); ziehen = { x: e.clientX, y: e.clientY }; });
const touchKnopf = {}; document.querySelectorAll('[data-t]').forEach(b => { const k = b.dataset.t; b.addEventListener('pointerdown', e => { e.stopPropagation(); touchKnopf[k] = true; if (['v', 'n', 'k', 'h'].includes(k)) einmal(k); if (k === 'r2') einmal('r'); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { touchKnopf[k] = false; }); });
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
function tasterDruck(n) { const t = TASTER.find(x => x.name === n); if (t) { t.k.position.y = -.012; setTimeout(() => t.k.position.y = 0, 160); } ton(700, .04); if (n === 'V' || n === 'N' || n === 'R') gangSetzen(n); if (n === 'KIPPEN') kippenUmschalten(); if (n === 'HUPE') hupen(); if (n === 'SITZ') { sitzEinstellen(); funkSpruch('Sitz eingestellt.'); } }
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
  menuKnoepfe = knoepfe.map((k, i) => { const b = panel(.5, .13, 400); b.g.fillStyle = k.farbe || '#ffd21f'; b.g.fillRect(0, 0, b.w, b.h); b.g.fillStyle = '#1d1d1b'; b.g.font = `30px ${PIXEL}`; b.g.textAlign = 'center'; b.g.textBaseline = 'middle'; b.g.fillText(k.text, b.w / 2, b.h / 2); b.auf(); b.m.position.set((i - (knoepfe.length - 1) / 2) * .58, -.28, .01); b.m.userData.aktion = k.aktion; g.add(b.m); return b.m; });
  g.position.set(AUGE.x, AUGE.y + .02, AUGE.z - .55); g.scale.setScalar(.45); g.traverse(o => { if (o.material) { o.material.depthTest = false; o.renderOrder = menuKnoepfe.includes(o) ? 22 : 20; } }); menuGruppe = g; ring.visible = true;
}
function vrMenuWeg() { if (menuGruppe) KABINE.remove(menuGruppe); menuGruppe = null; menuKnoepfe = []; ring.visible = false; blickZiel = null; if (typeof zeiger !== 'undefined') for (const Z of zeiger) { Z.lin.visible = Z.pkt.visible = false; Z.ziel = null; } }
const ray = new THREE.Raycaster();
function blickTick(dt) {
  if (!menuKnoepfe.length) return;
  // Knopf mit der Hand antippen oder draufhauen
  for (const H of haende) for (const n of SCHLAG_GELENKE) { const q = gelenk(H, n); if (!q) continue; for (const k of menuKnoepfe) { const l = k.worldToLocal(q.clone()); if (Math.abs(l.x) < .28 && Math.abs(l.y) < .1 && l.z < .14 && l.z > -.1) { menuDruck(k); return; } } }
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
  const P = [], SP_ = 4.3, n = RAMPE.length;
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
  for (const [x, z, d] of [[-2.25, -2.6, 0], [2.25, -2.6, 0], [-2.35, 2, 1], [2.35, 2, 1], [-3.35, 2, 1], [3.35, 2, 1]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, .95, 16), SCHWARZ); r.rotation.z = Math.PI / 2; r.position.set(x, 1.35, z); g.add(r); KI.raeder.push(r); const f = zyl(.75, 1.0, 0xc8a020, x, 1.35, z, g, 10); f.rotation.z = Math.PI / 2; }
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
  if (vorAus > 0 && vorAus < 30 && Math.abs((dx * -fz + dz * fx) / fl) < 7.5) { blockiert = true; soll = Math.min(soll, Math.max(0, (vorAus - 13) * .4)); }
  if (blockiert && KI.v < .3) { KI.hupT += dt; if (KI.hupT > 5) { KI.hupT = -4; kiHupen(); if (SP.aktiv) funkSpruch('SKW 7: Kollege, Du stehst auf meiner Spur! Rechts halten.', '#ffb36b'); } } else if (!blockiert) KI.hupT = 0;
  KI.v += Math.max(-2.2 * dt, Math.min(.7 * dt, soll - KI.v)); KI.s += KI.v * dt;
  const y = hoehe(hier.x, hier.z), yv = hoehe(vorne.x, vorne.z), yh = hoehe(hinten.x, hinten.z);
  KI.g.position.set(hier.x, y + Math.sin(t * 9 + hier.x) * .03 * Math.min(1, KI.v / 3), hier.z); KI.g.rotation.set(Math.atan2(yv - yh, 8), Math.atan2(-fx, -fz), 0, 'YXZ');
  KI.a.rotation.set(Math.sin(t * 2.1) * .012 * Math.min(1, KI.v / 3), 0, Math.sin(t * 1.7 + 1) * .015 * Math.min(1, KI.v / 3));
  for (const r of KI.raeder) r.rotation.x -= KI.v / 1.35 * dt;
  KI.ladung.visible = !!p.voll; KI.rund.material.color.setHex(Math.sin(t * 8) > 0 ? 0xff9a1f : 0x552200); KI.x = hier.x; KI.z = hier.z;
  HINDERNISSE[4] = { x: hier.x + fx / fl * 3.2, z: hier.z + fz / fl * 3.2, r: 3.6 }; HINDERNISSE[5] = { x: hier.x - fx / fl * 3.4, z: hier.z - fz / fl * 3.4, r: 3.6 };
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
  SP.aktiv = false; F.gas = 0; F.brems = 1; const punkte = Math.max(0, Math.round(SP.tonnen * 10 - SP.strafen * 5)), best = +localStorage.getItem('skw-best') || 0, rekord = punkte > best; if (rekord) localStorage.setItem('skw-best', punkte);
  const sicher = SP.strafen === 0 ? 'Vorbildlich sicher!' : SP.strafen < 60 ? 'Meistens sicher.' : 'Da musst Du noch an der Sicherheit arbeiten.';
  if (renderer.xr.isPresenting) vrMenu('SCHICHTENDE', [`${Math.round(SP.tonnen)} t in ${SP.fuhren} Fuhren`, `Strafpunkte: ${SP.strafen} · ${sicher}`, `Punkte: ${punkte}${rekord ? ' · NEUER REKORD!' : ` · Rekord: ${best}`}`, 'Knopf antippen, anschauen oder mit dem Strahl zeigen und kneifen'], [{ text: 'NEUE SCHICHT', aktion: schichtStart }]);
  else { $('#ergebnisBox').innerHTML = `<p class="unter">SCHICHTENDE</p><h1>${Math.round(SP.tonnen)} <span>TONNEN</span></h1><div class="stat"><div>FUHREN<b>${SP.fuhren}</b></div><div>STRAFPUNKTE<b>${SP.strafen}</b></div><div>PUNKTE<b>${punkte}</b></div><div>REKORD<b>${Math.max(best, punkte)}</b></div></div><p class="fein">${sicher} Echte SKW-Fahrer/-innen lernen den Beruf z. B. als Baugeräteführer/-in (3 Jahre).</p>${ONLINE.an ? `<div id="eintrag" class="reihe" style="display:flex;gap:8px"><input id="name" maxlength="12" placeholder="DEIN NAME" value="${localStorage.getItem('skw-name') || ''}" style="flex:1;font:inherit;font-size:20px;padding:8px;background:#000;color:#fff;border:0;box-shadow:0 0 0 3px #70ceec"><button class="k" id="senden">EINTRAGEN</button></div>` : ''}<div id="liste"></div><button class="k gelb" id="nochmal">NEUE SCHICHT</button><p class="fein"><a href="../">← Alle Spiele</a></p>`; $('#ergebnis').hidden = false; $('#nochmal').onclick = () => { $('#ergebnis').hidden = true; schichtStart(); };
    listeZeigen($('#liste'));
    const sb = $('#senden'); if (sb) sb.onclick = async () => { const n = ONLINE.sauber($('#name').value); localStorage.setItem('skw-name', n); sb.disabled = true; sb.textContent = '…';
      try { await ONLINE.eintragen({ name: n, punkte, fuhren: SP.fuhren, tonnen: SP.tonnen, strafen: SP.strafen }); $('#eintrag').innerHTML = '<p class="fein" style="color:#c9e04a">✔ Eingetragen!</p>'; listeZeigen($('#liste'), { name: n, punkte }); }
      catch (e) { $('#eintrag').innerHTML = '<p class="fein">Eintragen gerade nicht möglich. Dein Rekord ist im Browser gespeichert.</p>'; } }; }
}

/* =========================================================================
   HAUPTSCHLEIFE
   ========================================================================= */
const uhr = new THREE.Clock(); let anzeigeT = 0, rueckT = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(.04, uhr.getDelta()), t = uhr.elapsedTime;
  eingabe(dt);
  if (SP.aktiv || Math.abs(F.v) > .01) physik(dt);
  federung(dt, t); schichtLogik(dt); baggerTick(dt, t); radladerTick(dt); kiTick(dt, t); staubTick(dt); tonTick(dt);
  // Mulde kippen (Hydraulik)
  F.kippen += Math.sign(F.kippZiel - F.kippen) * Math.min(Math.abs(F.kippZiel - F.kippen), dt * .12); MULDE_DREH.rotation.x = F.kippen * .95;
  // Staub hinter den Hinterrädern
  if (Math.abs(F.v) > 3 && Math.random() < Math.abs(F.v) / 14) { const [x, z] = radPos((Math.random() < .5 ? -1 : 1) * 3, 3); staubWolke(new THREE.Vector3(x, LKW.position.y + .5, z), 1); }
  // Lenkrad + Hebel sichtbar bewegen
  LENKRAD.rotation.y = lenkradWinkel; HEBEL.rotation.x = -(F.gas - F.brems) * .45;
  // Dampf, Markierung
  for (const w of dampf) { w.t = (w.t + dt * .05) % 1; w.m.position.set(w.q.x + w.t * 18, w.q.y + w.t * 40, w.q.z); w.m.scale.setScalar(1 + w.t * 3); w.m.material.opacity = .45 * (1 - w.t); }
  if (markierung.visible) { markierung.userData.pfeil.position.y = 11 + Math.sin(t * 3) * 1.2; markierung.userData.pfeil.rotation.y += dt * 2; }
  // PC-Kamera: Kopf im Fahrersitz, Maus schaut herum
  if (!renderer.xr.isPresenting) { kamera.position.copy(AUGE); kamera.rotation.set(blick.pitch, blick.yaw, 0, 'YXZ'); }
  haendeMalen(); blickTick(dt);
  anzeigeT -= dt; if (anzeigeT <= 0) { anzeigeT = .1; anzeigeMalen(); }
  if (SP.meldT > 0) { SP.meldT -= dt; funk.m.visible = true; } else funk.m.visible = SP.aktiv && false;
  // Rückfahrkamera mit 12 Bildern pro Sekunde
  const menuOffen = !!menuGruppe; monitor.visible = monitorRahmen.visible = !menuOffen;
  rueckT -= dt; if (rueckT <= 0 && !menuOffen) { rueckT = (F.gang === 'R' || SP.phase === 'zumBrecher' || SP.phase === 'kippen') ? 1 / 12 : 1 / 3; const xr = renderer.xr.enabled, ziel = renderer.getRenderTarget(); renderer.xr.enabled = false; renderer.setRenderTarget(rueckZiel); renderer.render(scene, rueckKamera); renderer.setRenderTarget(ziel); renderer.xr.enabled = xr; }
  renderer.render(scene, kamera);
});

/* ---------- Start ---------- */
gelaende(); brecher(); baggerBauen(); radladerBauen(); dampfBauen();
for (let i = 0; i < 14; i++) { const k = RAMPE[8 + i * 4]; if (k) LOECHER.push({ x: k.x + (hash(i, 9) - .5) * 8, z: k.z + (hash(i, 8) - .5) * 8, r: 1.4 + hash(i, 7), t: .14 + hash(i, 6) * .12 }); }
federung(.016, 0);
async function vrLos(sitzung) {
  try { tonStart(); SCHUETTELN = +$('#schuetteln').value;
    const s = sitzung || await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
    let raum = 'local-floor'; try { await s.requestReferenceSpace('local-floor'); } catch (e) { raum = 'local'; }
    renderer.xr.setReferenceSpaceType(raum); renderer.xr.setFoveation && renderer.xr.setFoveation(1); await renderer.xr.setSession(s);
    s.addEventListener('end', () => { $('#start').hidden = false; SP.aktiv = false; vrMenuWeg(); kamera.position.copy(AUGE); });
    $('#start').hidden = true;
    setTimeout(() => { sitzEinstellen(); vrMenu('SKW-SCHICHT', ['Setz Dich gerade hin, Blick nach vorn.', 'Lenkrad: mit der Hand zugreifen (Faust oder kneifen) und drehen.', 'Fahrhebel rechts: nach vorn = Gas, zurück = Bremse.', 'Taster neben dem Lenkrad: einfach mit der Hand draufhauen.', 'Starten: Knopf antippen, anschauen oder mit dem Strahl zeigen und kneifen'], [{ text: 'SCHICHT STARTEN', aktion: () => { sitzEinstellen(); schichtStart(); } }]); }, 900);
  } catch (e) { $('#vrInfo').textContent = 'VR konnte nicht starten: ' + e.message; }
}
window.__vrStart = () => vrLos(null);
window.__vrSessionDa = () => vrLos(window.__xrSession);
if (window.__xrSession) window.__vrSessionDa();
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!window.__xrSession) $('#vrInfo').textContent = ok ? 'VR-Brille erkannt. Setz Dich hin und tipp auf „In VR starten“!' : 'Keine VR-Brille erkannt. Du kannst am Bildschirm fahren.'; }).catch(() => {});
else $('#vrInfo').textContent = 'Dieser Browser kann kein WebXR. Am Bildschirm geht es trotzdem.';
$('#pcBtn').onclick = () => { tonStart(); SCHUETTELN = +$('#schuetteln').value; $('#start').hidden = true; $('#pcHud').hidden = false; if (matchMedia('(pointer:coarse)').matches) $('#touch').hidden = false; schichtStart(); };
window.__skw = { F, SP, schichtStart, gangSetzen, kippenUmschalten, hupen, get lenk() { return lenkradWinkel; }, set lenk(v) { lenkradWinkel = v; }, hoehe, RAMPE, LADESTELLE, KIPPSTELLE, befahrbar, rig, LKW, vrMenu, KI };
