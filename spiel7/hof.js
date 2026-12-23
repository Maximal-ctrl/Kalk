/* =========================================================================
   KALK-HOF · Landwirtschafts-Simulator in VR (und am Bildschirm)
   - Traktor mit Grubber, Kalkstreuer und Sämaschine, dazu ein Mähdrescher
   - 4 Felder aus 2-m-Zellen: Stoppel -> gegrubbert -> (gekalkt) -> gesät -> wächst -> reif -> geerntet
   - Düngekalk hebt den pH-Wert: gekalkte Zellen bringen mehr Ertrag
   - Lenkrad, Fahrhebel und Taster per Handtracking, Menüs zum Antippen
   - Spielstand wird im Browser gespeichert
   Koordinaten: x = Osten, z = Süden, y = oben
   ========================================================================= */
import * as THREE from 'three';

const $ = s => document.querySelector(s);
const PIXEL = '"Press Start 2P", monospace', TEXT = '"Jersey 15", system-ui, sans-serif';

/* ---------- Grundgerüst ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfe2ee); scene.fog = new THREE.Fog(0xcfe0ea, 380, 2300);
const kamera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .03, 4500);
addEventListener('resize', () => { kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
const himmelsLicht = new THREE.HemisphereLight(0xe6f1ff, 0x7d7a58, 1.2); scene.add(himmelsLicht);
const sonne = new THREE.DirectionalLight(0xfff0d8, 2.2); scene.add(sonne, sonne.target);
sonne.shadow.mapSize.set(2048, 2048); Object.assign(sonne.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 500 }); sonne.shadow.bias = -.0006; sonne.shadow.normalBias = .05;

const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
function box(w, h, d, m, x, y, z, p) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? mat(m) : m); b.position.set(x, y, z); if (p) p.add(b); return b; }
function zyl(r, h, m, x, y, z, p, seg = 16, r2) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, h, seg), typeof m === 'number' ? mat(m) : m); c.position.set(x, y, z); if (p) p.add(c); return c; }
function gruppe(x = 0, y = 0, z = 0, p) { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; }
function canvasTex(w, h, mal, wdh) { const c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (wdh) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...wdh); } t.anisotropy = 4; return t; }
function panel(b, h, px) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / b); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); return { m, c, g: c.getContext('2d'), t, w: c.width, h: c.height, auf() { t.needsUpdate = true; } }; }
function zeilen(g, t, max) { const o = []; let z = ''; for (const w of String(t).split(' ')) { const n = z ? z + ' ' + w : w; if (g.measureText(n).width > max && z) { o.push(z); z = w; } else z = n; } if (z) o.push(z); return o; }
const hash = (x, y) => { let h = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }; // 0 … <1
function rausch(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, s = t => t * t * (3 - 2 * t); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf); }
const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));

// Statische Teile gleicher Farbe zu einem Mesh zusammenfassen (weniger Draw-Calls für die Quest)
function zusammenfassen(wurzel, ausser = new Set()) {
  wurzel.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(wurzel.matrixWorld).invert(), gruppen = new Map(), weg = [];
  wurzel.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || m === wurzel || m.children.length) return;
    for (let p = m; p && p !== wurzel; p = p.parent) if (ausser.has(p)) return;
    const ma = m.material; if (Array.isArray(ma) || (ma.type !== 'MeshLambertMaterial' && ma.type !== 'MeshPhongMaterial') || (ma.map && !ma.userData.teilbar) || (ma.transparent && !ma.userData.teilbar) || ma.vertexColors || ma.emissive.getHex() !== 0 || !m.visible || (!m.geometry.attributes.uv && ma.map)) return;
    const key = ma.map || ma.type === 'MeshPhongMaterial' ? ma.uuid : ma.color.getHex() + '|' + (ma.flatShading ? 1 : 0) + '|' + ma.side, geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); if (!gruppen.has(key)) gruppen.set(key, { ma, geos: [] }); gruppen.get(key).geos.push(geo); weg.push(m);
  });
  for (const m of weg) m.parent.remove(m);
  for (const { ma, geos } of gruppen.values()) { let n = 0; for (const g of geos) n += g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = ma.map ? new Float32Array(n * 2) : null; let o = 0; for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const mm = new THREE.Mesh(geo, ma); mm.castShadow = mm.receiveShadow = true; wurzel.add(mm); }
}

/* =========================================================================
   KARTE: Hof in der Mitte, 4 Felder, Feldwege, Weide, Landstraße im Norden,
   Wald und Hügel ringsum (Hintertaunus bei Hahnstätten), Kalkwerk am Horizont
   ========================================================================= */
const ZELLE = 2;
const FELDER_DEF = [
  { name: 'Feld 1', lang: 'Feld 1 · Hofacker', x0: 60, z0: -30, cols: 24, rows: 36 },
  { name: 'Feld 2', lang: 'Feld 2 · Langer Acker', x0: -170, z0: -40, cols: 50, rows: 60 },
  { name: 'Feld 3', lang: 'Feld 3 · Südfeld', x0: -40, z0: 72, cols: 50, rows: 50 },
  { name: 'Feld 4', lang: 'Feld 4 · Bachacker', x0: 92, z0: 72, cols: 50, rows: 45 },
];
const HOF = { x0: -45, x1: 45, z0: -45, z1: 35 };
const HALLE = { x: 30, z: -33, b: 24, t: 14, h: 6.5 }; // Gerätehalle, offen nach Süden
const ZONEN = {
  halle: { x: 30, z: -29, r: 8, name: 'Gerätehalle' },
  annahme: { x: -27, z: 14, r: 7.5, name: 'Getreide-Annahme' },
  kalk: { x: 27, z: 20, r: 6.5, name: 'Kalksilo' },
};
const SPAWN = { x: 30, z: -32, psi: Math.PI };
const GRENZE = 330;
const WEIDE = { x0: -42, x1: -8, z0: -125, z1: -62 };
const WEGE = [ // Feldwege (Schotter), Breite in m
  { b: 5, p: [[0, 35], [0, 64]] }, { b: 5, p: [[-62, 64], [0, 64], [76, 64], [200, 64]] }, { b: 5, p: [[52, -45], [52, 64]] },
  { b: 5, p: [[-62, -48], [-62, 64]] }, { b: 5, p: [[76, 64], [76, 168]] }, { b: 5, p: [[-45, 0], [-62, 0]] }, { b: 5, p: [[45, 8], [52, 8]] },
  { b: 5.5, p: [[0, -45], [0, -100], [4, -140], [6, -160]] },
];
const STRASSE = { b: 7, p: [[-900, -150], [-400, -158], [-150, -160], [6, -160], [200, -157], [500, -150], [900, -135]] };

function rohHoehe(x, z) { return (rausch(x * .004 + 3.3, z * .004 + 7.1) - .5) * 13 + (rausch(x * .012 + 1.7, z * .012 + 2.9) - .5) * 3.2; }
const HOF_Y = rohHoehe(0, -5);
function hoehe(x, z) {
  let h = rohHoehe(x, z);
  // Hof eben
  const dx = Math.max(0, Math.abs(x) - 40), dz = Math.max(0, Math.abs(z + 5) - 36), r = Math.hypot(dx, dz);
  h = HOF_Y + (h - HOF_Y) * glatt(0, 45, r);
  // Hügel und Taunusberge am Rand
  const d = Math.max(Math.abs(x), Math.abs(z));
  h += glatt(300, 900, d) * (35 + 70 * rausch(x * .0025 + 11, z * .0025 + 5));
  return h;
}

/* ---------- Himmel, Wolken ---------- */
const SONNE_RICHT = new THREE.Vector3(-.4, .6, .55).normalize();
const himmel = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { hor: { value: new THREE.Color(0xd8e8f0) }, zen: { value: new THREE.Color(0x4f93d4) }, sonne: { value: SONNE_RICHT } },
  vertexShader: 'varying vec3 vR; void main(){ vR = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 hor; uniform vec3 zen; uniform vec3 sonne; varying vec3 vR; void main(){ float h = max(vR.y, 0.0); vec3 c = mix(hor, zen, pow(h, .5)); if (vR.y < 0.0) c = hor * .95; float s = max(dot(normalize(vR), sonne), 0.0); c += vec3(1.0,.93,.8) * (pow(s, 900.0) * 3.0 + pow(s, 10.0) * .22); gl_FragColor = vec4(c, 1.0); }'
})); himmel.renderOrder = -10; himmel.frustumCulled = false; scene.add(himmel);
const wolkenTex = canvasTex(256, 128, g => { for (let i = 0; i < 26; i++) { const x = 40 + hash(i, 1) * 176, y = 50 + hash(i, 2) * 30, r = 18 + hash(i, 3) * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
const wolken = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: wolkenTex, transparent: true, depthWrite: false, fog: false, opacity: .75 })); const s = 700 + hash(i, 5) * 700; m.scale.set(s, s * .5, 1); m.rotation.x = Math.PI / 2; m.position.set((hash(i, 6) - .5) * 3600, 560 + hash(i, 7) * 260, (hash(i, 8) - .5) * 3600); m.renderOrder = -5; scene.add(m); wolken.push(m); }

/* ---------- Boden: feines Gitter in der Mitte, grob nach außen ---------- */
function gitterWerte() { const a = []; for (let v = -332; v <= 332; v += 4) a.push(v); let s = 7, v = 339; while (v < 2600) { a.push(v); a.unshift(-v); v += s; s *= 1.18; } return a; }
const grasTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7f9a52'; g.fillRect(0, 0, w, h); for (let i = 0; i < 14000; i++) { const x = Math.random() * w, y = Math.random() * h; g.fillStyle = `hsla(${70 + Math.random() * 30},${30 + Math.random() * 30}%,${28 + Math.random() * 30}%,.55)`; g.fillRect(x, y, 1.3, 2.6 + Math.random() * 3); } }, [1, 1]);
function bodenBauen() {
  const xs = gitterWerte(), n = xs.length, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), c = new THREE.Color();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = xs[i], z = xs[j], k = j * n + i, y = hoehe(x, z); pos.set([x, y, z], k * 3); uv.set([x / 7, z / 7], k * 2);
    const d = Math.max(Math.abs(x), Math.abs(z)), r = rausch(x * .02, z * .02), wald = glatt(300, 380, d) * (rausch(x * .006 + 4, z * .006 + 4) > .32 ? 1 : .4);
    c.setHSL(.2 + r * .05, .32 + r * .12, .6 + r * .14); c.lerp(new THREE.Color(0.42, 0.45, 0.3), wald * .7);
    if (x > WEIDE.x0 && x < WEIDE.x1 && z > WEIDE.z0 && z < WEIDE.z1) c.offsetHSL(.02, .08, .04);
    col.set([c.r, c.g, c.b], k * 3);
  }
  const idx = []; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, cc = a + n, d = cc + 1; idx.push(a, cc, b, b, cc, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: grasTex, vertexColors: true })); m.receiveShadow = true; scene.add(m);
}

/* ---------- Wege als Bänder auf dem Gelände ---------- */
const schotterTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#a89e88'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 120 + Math.random() * 90; g.fillStyle = `rgba(${v},${v - 8},${v - 22},.7)`; g.fillRect(Math.random() * w, Math.random() * h, 1.5 + Math.random() * 2, 1.5 + Math.random() * 2); } g.fillStyle = 'rgba(80,90,50,.5)'; g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h); g.fillRect(w / 2 - 8, 0, 16, h); g.fillStyle = 'rgba(70,60,45,.25)'; g.fillRect(24, 0, 22, h); g.fillRect(w - 46, 0, 22, h); });
const asphaltTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#5d6064'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { const v = 70 + Math.random() * 40; g.fillStyle = `rgba(${v},${v},${v + 3},.6)`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } g.fillStyle = '#e8e8e0'; g.fillRect(5, 0, 4, h); g.fillRect(w - 9, 0, 4, h); for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 2, y, 4, 64); });
schotterTex.wrapS = schotterTex.wrapT = asphaltTex.wrapS = asphaltTex.wrapT = THREE.RepeatWrapping;
function band(pts, breite, tex, hoch = .07, sammel) {
  const v = sammel ? sammel.v : [], uv = sammel ? sammel.uv : [], idx = sammel ? sammel.idx : [], basis = v.length / 3; let s = 0, n = 0;
  for (let k = 0; k < pts.length - 1; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], l = Math.hypot(bx - ax, bz - az), schritte = Math.max(1, Math.ceil(l / 2)); const nx = -(bz - az) / l, nz = (bx - ax) / l;
    for (let i = (k ? 1 : 0); i <= schritte; i++) { const t = i / schritte, x = ax + (bx - ax) * t, z = az + (bz - az) * t; for (const sgn of [-1, 1]) { const px = x + nx * sgn * breite / 2, pz = z + nz * sgn * breite / 2; v.push(px, hoehe(px, pz) + hoch, pz); uv.push(sgn < 0 ? 0 : 1, (s + l * t) / 8); } if (n) { const a = basis + (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
    s += l; }
  if (sammel) return;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; scene.add(m); return m;
}
function wegeBauen() {
  const S = { v: [], uv: [], idx: [] }; for (const w of WEGE) band(w.p, w.b, schotterTex, .07, S); { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(S.v, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(S.uv, 2)); geo.setIndex(S.idx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: schotterTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; scene.add(m); }
  band(STRASSE.p, STRASSE.b, asphaltTex, .1);
  // Hofplatz (Beton und Schotter)
  const hofTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9d9a90'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 130 + Math.random() * 60; g.fillStyle = `rgba(${v},${v - 4},${v - 12},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(60,60,60,.25)'; g.lineWidth = 2; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(70,60,40,.12)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 10 + Math.random() * 20, Math.random() * 3, 0, 7); g.fill(); } });
  const bx = HOF.x1 - HOF.x0, bz = HOF.z1 - HOF.z0, geo = new THREE.PlaneGeometry(bx, bz, 30, 26); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (HOF.x0 + HOF.x1) / 2, z = p.getZ(i) + (HOF.z0 + HOF.z1) / 2; p.setXYZ(i, x, hoehe(x, z) + .05, z); } geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: hofTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.receiveShadow = true; scene.add(m);
}
function aufWeg(x, z) { for (const w of [...WEGE, STRASSE]) for (let i = 0; i < w.p.length - 1; i++) { const [ax, az] = w.p[i], [bx, bz] = w.p[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = klemm(t, 0, 1); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < w.b / 2 + .5) return true; } return x > HOF.x0 && x < HOF.x1 && z > HOF.z0 && z < HOF.z1; }

/* =========================================================================
   FELDER: jede Zelle 2 × 2 m hat einen Zustand
   0 Stoppel · 1 gegrubbert · 2 gesät (wächst) · 3 reif   + Kalk ja/nein
   ========================================================================= */
const STOPPEL = 0, GEGRUBBERT = 1, GESAET = 2, REIF = 3;
const PX = 8, WACHS_ZEIT = 300; // Sekunden von Saat bis Ernte (ohne Vorspulen)
const ERTRAG = .0034; // t Weizen pro Zelle (8,5 t/ha) mit Kalk
const OHNE_KALK = .72; // saurer Boden: deutlich weniger Ertrag
const FELDER = FELDER_DEF.map((d, i) => ({ ...d, i, x1: d.x0 + d.cols * ZELLE, z1: d.z0 + d.rows * ZELLE, n: d.cols * d.rows, zu: new Uint8Array(d.cols * d.rows), kalk: new Uint8Array(d.cols * d.rows), wachs: new Float32Array(d.cols * d.rows), hy: new Float32Array(d.cols * d.rows), nx: new Float32Array(d.cols * d.rows), nz: new Float32Array(d.cols * d.rows), texT: 0, texDirty: false, cropDirty: true, statDirty: true, stat: null, wachsend: 0 }));
function zelleBei(x, z) { for (const f of FELDER) if (x >= f.x0 && x < f.x1 && z >= f.z0 && z < f.z1) return { f, i: Math.floor((z - f.z0) / ZELLE) * f.cols + Math.floor((x - f.x0) / ZELLE) }; return null; }
function feldBei(x, z, rand = 0) { for (const f of FELDER) if (x >= f.x0 - rand && x < f.x1 + rand && z >= f.z0 - rand && z < f.z1 + rand) return f; return null; }
const feldMitte = f => ({ x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2 });

function zelleMalen(f, i) {
  const c = i % f.cols, r = (i / f.cols) | 0, x = c * PX, y = r * PX, g = f.g, s = f.zu[i], k = f.kalk[i], h = hash(c + f.i * 997, r), v = (h - .5) * 18;
  let b = s === STOPPEL ? [178, 152, 98] : s === GEGRUBBERT ? [94, 68, 50] : [108, 80, 58];
  if (k) b = b.map((q, j) => q + ([214, 210, 198][j] - q) * .2);
  g.fillStyle = `rgb(${b[0] + v | 0},${b[1] + v | 0},${b[2] + v | 0})`; g.fillRect(x, y, PX, PX);
  if (s === STOPPEL) { g.fillStyle = 'rgba(232,210,150,.4)'; g.fillRect(x + 1, y, 1, PX); g.fillRect(x + 5, y, 1, PX); g.fillStyle = 'rgba(90,70,45,.3)'; g.fillRect(x + (h * 7 | 0), y + (hash(c, r + 9) * 7 | 0), 2, 2); }
  else if (s === GEGRUBBERT) { for (let q = 0; q < 6; q++) { const a = hash(c * 7 + q, r * 3 + f.i); g.fillStyle = a < .5 ? 'rgba(50,34,24,.55)' : 'rgba(150,118,90,.45)'; g.fillRect(x + (a * 8 | 0) % 7, y + (hash(c + q, r - q) * 7 | 0), 2, 1 + (a * 2 | 0)); } }
  else { g.fillStyle = 'rgba(70,48,34,.22)'; g.fillRect(x + 2, y, 1, PX); g.fillRect(x + 6, y, 1, PX); }
  if (k) { g.fillStyle = 'rgba(250,250,245,.45)'; for (let q = 0; q < 2; q++) g.fillRect(x + (hash(c + q * 3, r) * 8 | 0), y + (hash(c, r + q * 5) * 8 | 0), 1, 1); }
}
// Erdkrümel-Struktur (wird mit dem Zustandsbild multipliziert, Mittelwert 0,5)
const bodenDetail = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = Math.random() < .5 ? 96 + Math.random() * 25 : 140 + Math.random() * 30; g.fillStyle = `rgba(${v},${v},${v},.7)`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3.5, 1 + Math.random() * 2.5, Math.random() * 3, 0, 7); g.fill(); }
  for (let x = 0; x < 256; x += 16) { g.fillStyle = 'rgba(100,100,100,.35)'; g.fillRect(x + 3, 0, 2, 256); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
// Pflanzenbestand: ein Quader je Zelle, Höhe und Farbe nach Wachstum
const halmTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#d8d6c4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = Math.random() * w; g.strokeStyle = `rgba(${90 + Math.random() * 60},${100 + Math.random() * 60},70,.5)`; g.lineWidth = 1 + Math.random(); g.beginPath(); g.moveTo(x, h); g.lineTo(x + (Math.random() - .5) * 6, h * .2); g.stroke(); } for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,252,230,${.4 + Math.random() * .4})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h * .3, 1.6, 4, 0, 0, 7); g.fill(); } });
const ahrenTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#cfcbb4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 520; i++) { const v = Math.random(); g.fillStyle = v < .5 ? 'rgba(255,250,225,.7)' : 'rgba(110,105,80,.45)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 1.5, 3.5, Math.random() * 3, 0, 7); g.fill(); } }, [1, 1]);
const cropGeo = new THREE.BoxGeometry(ZELLE, 1, ZELLE); cropGeo.translate(0, .5, 0); { const a = cropGeo.index.array, t = k => Array.from(a.slice(k * 6, k * 6 + 6)); cropGeo.setIndex([...t(0), ...t(1), ...t(4), ...t(5), ...t(2)]); cropGeo.clearGroups(); cropGeo.addGroup(0, 24, 0); cropGeo.addGroup(24, 6, 1); }
const cropMats = (() => { const s = new THREE.MeshLambertMaterial({ map: halmTex }), t = new THREE.MeshLambertMaterial({ map: ahrenTex }); return [s, t]; })();
const C_JUNG = new THREE.Color(.2, .42, .1), C_GRUEN = new THREE.Color(.27, .5, .14), C_REIF = new THREE.Color(.95, .78, .4), C_BLASS = new THREE.Color(.84, .78, .5), cTmp = new THREE.Color(), oTmp = new THREE.Object3D();
function cropSetzen(f, i) {
  const s = f.zu[i];
  if (s < GESAET) { oTmp.position.set(0, -50, 0); oTmp.scale.set(0, 0, 0); oTmp.updateMatrix(); f.crop.setMatrixAt(i, oTmp.matrix); return; }
  const c = i % f.cols, r = (i / f.cols) | 0, w = s === REIF ? 1 : f.wachs[i], k = f.kalk[i];
  const hoch = (.07 + w * .95) * (k ? 1 : .86);
  oTmp.position.set(f.x0 + c * ZELLE + ZELLE / 2, f.hy[i] - .06, f.z0 + r * ZELLE + ZELLE / 2); oTmp.scale.set(1, hoch, 1); oTmp.rotation.set(f.nx[i], 0, f.nz[i]); oTmp.updateMatrix(); f.crop.setMatrixAt(i, oTmp.matrix);
  if (w < .55) cTmp.copy(C_JUNG).lerp(C_GRUEN, w / .55); else cTmp.copy(C_GRUEN).lerp(k ? C_REIF : C_BLASS, glatt(.6, 1, w));
  cTmp.offsetHSL(0, 0, (hash(c, r * 7 + f.i) - .5) * .02); f.crop.setColorAt(i, cTmp);
}
function feldBauen(f) {
  f.cv = document.createElement('canvas'); f.cv.width = f.cols * PX; f.cv.height = f.rows * PX; f.g = f.cv.getContext('2d');
  f.tex = new THREE.CanvasTexture(f.cv); f.tex.colorSpace = THREE.SRGBColorSpace; f.tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(f.cols * ZELLE, f.rows * ZELLE, f.cols, f.rows); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k) + (f.x0 + f.x1) / 2, z = p.getZ(k) + (f.z0 + f.z1) / 2; p.setXYZ(k, x, hoehe(x, z) + .06, z); } geo.computeVertexNormals();
  const fm = new THREE.MeshLambertMaterial({ map: f.tex, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  fm.onBeforeCompile = sh => { sh.uniforms.detail = { value: bodenDetail }; sh.uniforms.wdh = { value: new THREE.Vector2(f.cols / 2, f.rows / 2) }; sh.fragmentShader = 'uniform sampler2D detail; uniform vec2 wdh;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= texture2D(detail, vMapUv * wdh).rgb * 2.0;'); };
  f.mesh = new THREE.Mesh(geo, fm); f.mesh.receiveShadow = true; scene.add(f.mesh);
  for (let i = 0; i < f.n; i++) { const c = i % f.cols, r = (i / f.cols) | 0; const x = f.x0 + c * ZELLE + 1, z = f.z0 + r * ZELLE + 1; f.hy[i] = hoehe(x, z); const a = (hoehe(x + 1, z) - hoehe(x - 1, z)) / 2, b = (hoehe(x, z + 1) - hoehe(x, z - 1)) / 2; f.nx[i] = Math.atan(-b); f.nz[i] = Math.atan(a); }
  f.crop = new THREE.InstancedMesh(cropGeo, cropMats, f.n); f.crop.receiveShadow = true; f.crop.castShadow = false; f.crop.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(f.crop); f.crop.boundingSphere = new THREE.Sphere(new THREE.Vector3((f.x0 + f.x1) / 2, hoehe((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2), (f.z0 + f.z1) / 2), Math.hypot(f.x1 - f.x0, f.z1 - f.z0) / 2 + 20);
  f.crop.setColorAt(0, C_JUNG); feldNeuMalen(f);
}
function feldNeuMalen(f) { for (let i = 0; i < f.n; i++) { zelleMalen(f, i); cropSetzen(f, i); } f.tex.needsUpdate = true; f.crop.instanceMatrix.needsUpdate = true; if (f.crop.instanceColor) f.crop.instanceColor.needsUpdate = true; f.statDirty = true; f.wachsend = 0; for (let i = 0; i < f.n; i++) if (f.zu[i] === GESAET) f.wachsend++; }
function zelleGeaendert(f, i) { zelleMalen(f, i); cropSetzen(f, i); f.texDirty = true; f.cropDirty = true; f.statDirty = true; }
// Arbeitsschritt auf einer Zelle; gibt bei der Ernte die Tonnen zurück, sonst 1 wenn etwas passiert ist
function bearbeiten(f, i, op) {
  const s = f.zu[i];
  if (op === 'grubbern') { if (s !== STOPPEL) return 0; f.zu[i] = GEGRUBBERT; }
  else if (op === 'kalken') { if (f.kalk[i] || s === REIF) return 0; f.kalk[i] = 1; }
  else if (op === 'saeen') { if (s !== GEGRUBBERT) return 0; f.zu[i] = GESAET; f.wachs[i] = 0; f.wachsend++; }
  else if (op === 'ernten') { if (s !== REIF) return 0; const t = ERTRAG * (f.kalk[i] ? 1 : OHNE_KALK); f.zu[i] = STOPPEL; f.kalk[i] = 0; f.wachs[i] = 0; zelleGeaendert(f, i); return t; }
  else return 0;
  zelleGeaendert(f, i); return 1;
}
function feldStat(f) {
  if (!f.statDirty && f.stat) return f.stat; const n = [0, 0, 0, 0]; let k = 0, w = 0;
  for (let i = 0; i < f.n; i++) { n[f.zu[i]]++; k += f.kalk[i]; if (f.zu[i] === GESAET) w += f.wachs[i]; }
  f.stat = { stoppel: n[0] / f.n, grubber: n[1] / f.n, gesaet: n[2] / f.n, reif: n[3] / f.n, kalk: k / f.n, wachs: n[2] ? w / n[2] : 0, ha: f.n * ZELLE * ZELLE / 10000 }; f.statDirty = false; return f.stat;
}
function feldText(f) { const s = feldStat(f); if (s.reif > .5) return 'erntereif'; if (s.gesaet > .5) return `wächst ${Math.round(s.wachs * 100)} %`; if (s.grubber > .5) return 'gegrubbert'; if (s.stoppel > .5) return 'Stoppel'; return 'gemischt'; }
function naechsteArbeit(f) { const s = feldStat(f); if (s.reif > .03) return 'ernten'; if (s.stoppel > .03) return 'grubbern'; if (s.grubber > .03) return 'saeen'; return null; }
let wachsUpdT = 0;
function wachsTick(dt, extra = 0) {
  const d = dt / WACHS_ZEIT + extra; wachsUpdT -= dt; const sichtbar = wachsUpdT <= 0 || extra > 0; if (sichtbar) wachsUpdT = .7;
  for (const f of FELDER) { if (!f.wachsend) continue; let n = 0;
    for (let i = 0; i < f.n; i++) if (f.zu[i] === GESAET) { f.wachs[i] += d; if (f.wachs[i] >= 1) { f.wachs[i] = 1; f.zu[i] = REIF; f.statDirty = true; cropSetzen(f, i); f.cropDirty = true; } else { n++; if (sichtbar) { cropSetzen(f, i); f.cropDirty = true; } } }
    f.wachsend = n; if (sichtbar) f.statDirty = true; }
}
function felderHochladen(dt) {
  for (const f of FELDER) { f.texT -= dt; if (f.texDirty && f.texT <= 0) { f.tex.needsUpdate = true; f.texDirty = false; f.texT = .25; } if (f.cropDirty) { f.crop.instanceMatrix.needsUpdate = true; if (f.crop.instanceColor) f.crop.instanceColor.needsUpdate = true; f.cropDirty = false; } }
}

/* =========================================================================
   HINDERNISSE (Gebäude als gedrehte Rechtecke, Rundes als Kreise)
   ========================================================================= */
const RECHTECKE = [], KREISE = [], BAUM_GITTER = new Map();
function rechteck(x, z, b, t, dreh = 0) { RECHTECKE.push({ x, z, hb: b / 2, ht: t / 2, c: Math.cos(dreh), s: Math.sin(dreh) }); }
function kreis(x, z, r) { KREISE.push({ x, z, r }); }
function baumHindernis(x, z, r) { const k = Math.floor(x / 20) + ',' + Math.floor(z / 20); if (!BAUM_GITTER.has(k)) BAUM_GITTER.set(k, []); BAUM_GITTER.get(k).push({ x, z, r }); }
function blockiert(px, pz) {
  for (const R of RECHTECKE) { const dx = px - R.x, dz = pz - R.z, lx = dx * R.c - dz * R.s, lz = dx * R.s + dz * R.c; if (Math.abs(lx) < R.hb && Math.abs(lz) < R.ht) return true; }
  for (const K of KREISE) if ((px - K.x) ** 2 + (pz - K.z) ** 2 < K.r * K.r) return true;
  const gx = Math.floor(px / 20), gz = Math.floor(pz / 20);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = BAUM_GITTER.get((gx + a) + ',' + (gz + b)); if (L) for (const K of L) if ((px - K.x) ** 2 + (pz - K.z) ** 2 < K.r * K.r) return true; }
  return false;
}

/* =========================================================================
   HOF: Wohnhaus, Scheune, Gerätehalle, Getreidesilos, Kalksilo, Strohballen
   ========================================================================= */
function dachGeo(b, t, hd) { const v = [], q = (a, c, d) => v.push(...a, ...c, ...d); const L = [-b / 2, 0, -t / 2], R = [b / 2, 0, -t / 2], F = [0, hd, -t / 2], L2 = [-b / 2, 0, t / 2], R2 = [b / 2, 0, t / 2], F2 = [0, hd, t / 2];
  q(L, F, L2); q(F, F2, L2); q(R, R2, F); q(F, R2, F2); q(L, R, F); q(L2, F2, R2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }
const ziegelTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#9c3b2a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 * 8; x < w; x += 16) { g.fillStyle = `rgba(0,0,0,${.1 + Math.random() * .15})`; g.fillRect(x, y + 6, 15, 2); g.fillStyle = `rgba(255,200,180,${Math.random() * .08})`; g.fillRect(x, y, 15, 5); } }, [4, 4]);
ziegelTex.userData = {};
const holzTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7b3b26'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { g.fillStyle = `rgba(0,0,0,${.15 + Math.random() * .15})`; g.fillRect(x, 0, 2, h); g.fillStyle = `rgba(255,220,200,${Math.random() * .06})`; g.fillRect(x + 2, 0, 8, h); } }, [6, 2]);
const wellblechTex = canvasTex(64, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 150 + Math.sin(x / w * Math.PI * 8) * 30; g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect(x, 0, 1, h); } }, [10, 3]);
const putzTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ece6d8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [3, 2]);
const M_ZIEGEL = new THREE.MeshLambertMaterial({ map: ziegelTex, side: THREE.DoubleSide }), M_HOLZ = new THREE.MeshLambertMaterial({ map: holzTex }), M_BLECH = new THREE.MeshLambertMaterial({ map: wellblechTex, side: THREE.DoubleSide }), M_PUTZ = new THREE.MeshLambertMaterial({ map: putzTex });
for (const m of [M_ZIEGEL, M_HOLZ, M_BLECH, M_PUTZ]) m.userData.teilbar = true;
const HOFGRUPPE = new THREE.Group(); scene.add(HOFGRUPPE);
function haus(x, z, b, t, h, dreh, wandMat, dachMat, dachH, fenster = true) {
  const g = gruppe(x, HOF_Y, z, HOFGRUPPE); g.rotation.y = dreh; rechteck(x, z, b + .4, t + .4, -dreh);
  box(b, h, t, wandMat, 0, h / 2, 0, g); const d = new THREE.Mesh(dachGeo(b + 1, t + .8, dachH), dachMat); d.position.y = h; g.add(d);
  if (fenster) for (let i = 0; i < Math.floor(b / 3.2); i++) for (const s of [-1, 1]) { const fx = -b / 2 + 1.8 + i * 3.2; if (fx > b / 2 - 1) continue; box(1.1, 1.2, .08, 0x34495a, fx, h * .62, s * (t / 2 + .03), g); box(1.3, .12, .14, 0xf0ede4, fx, h * .62 - .66, s * (t / 2 + .05), g); }
  return g;
}
function hofBauen() {
  // Wohnhaus mit Fachwerk-Anmutung, Scheune aus Holz
  const wohn = haus(-32, -34, 13, 9, 6, 0, M_PUTZ, M_ZIEGEL, 4.2); box(1.3, 2.2, .1, 0x5b3a22, 0, 1.1, 4.55, wohn); box(.9, 1.2, 1, 0x8a8a8a, 4, 8.6, 0, wohn);
  const sch = haus(-4, -36, 24, 13, 7.5, 0, M_HOLZ, M_ZIEGEL, 5, false); box(6, 5.5, .1, 0x4e2a1a, 0, 2.75, 6.56, sch); box(.2, 5.5, .12, 0xd8d0c0, -3, 2.75, 6.6, sch); box(.2, 5.5, .12, 0xd8d0c0, 3, 2.75, 6.6, sch); { const k1 = box(6.4, .2, .12, 0xd8d0c0, 0, 2.75, 6.6, sch); k1.rotation.z = .7; const k2 = box(6.4, .2, .12, 0xd8d0c0, 0, 2.75, 6.6, sch); k2.rotation.z = -.7; }
  // Gerätehalle: offen nach Süden, Pultdach, Wellblech
  const H = HALLE, hg = gruppe(H.x, HOF_Y, H.z, HOFGRUPPE);
  box(H.b, H.h, .3, M_BLECH, 0, H.h / 2, -H.t / 2, hg); for (const s of [-1, 1]) box(.3, H.h, H.t, M_BLECH, s * H.b / 2, H.h / 2, 0, hg);
  const dach = box(H.b + 1.2, .25, H.t + 2, M_BLECH, 0, H.h + .6, .5, hg); dach.rotation.x = -.09;
  for (let i = 0; i < 5; i++) box(.3, H.h + .8, .3, 0x5a6066, -H.b / 2 + i * H.b / 4, (H.h + .8) / 2, H.t / 2, hg);
  box(H.b, .5, .35, 0x2f6d33, 0, H.h + .9, H.t / 2 + .2, hg);
  { const schild = panel(8, 1.1, 800); schild.g.fillStyle = '#2f6d33'; schild.g.fillRect(0, 0, schild.w, schild.h); schild.g.fillStyle = '#fff'; schild.g.font = `52px ${PIXEL}`; schild.g.textAlign = 'center'; schild.g.textBaseline = 'middle'; schild.g.fillText('GERÄTEHALLE', schild.w / 2, schild.h / 2 + 4); schild.auf(); schild.m.material = new THREE.MeshLambertMaterial({ map: schild.t }); schild.m.position.set(0, H.h - .2, H.t / 2 + .2); hg.add(schild.m); }
  rechteck(H.x, H.z - H.t / 2, H.b, .6); rechteck(H.x - H.b / 2, H.z, .6, H.t); rechteck(H.x + H.b / 2, H.z, .6, H.t);
  box(3, 1, 1, 0x6b4a2a, -9, .5, -5.8, hg); for (let i = 0; i < 3; i++) { const r = zyl(.8, .5, 0x1d1d1b, 9.5, .8 + i * .55, -5.5, hg, 16); r.rotation.x = 0; }
  // Getreidesilos mit Annahme
  for (const [sx, sz] of [[-38, 6], [-38, 20]]) { const sg = gruppe(sx, HOF_Y, sz, HOFGRUPPE); zyl(4.3, 13, new THREE.MeshPhongMaterial({ color: 0xc8ccd0, specular: 0x555555, shininess: 40 }), 0, 6.5, 0, sg, 24); const kegel = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2.4, 24), mat(0xaab0b6)); kegel.position.y = 14.2; sg.add(kegel); for (let r = 1; r < 6; r++) zyl(4.36, .12, 0x8c9298, 0, r * 2.4, 0, sg, 24); kreis(sx, sz, 4.8); }
  { const ag = gruppe(-31, HOF_Y, 13, HOFGRUPPE); box(5, .35, 5, 0x6d7177, 0, .18, 0, ag); box(4, .1, 4, 0x2a2c30, 0, .38, 0, ag); const rohr = zyl(.35, 15, 0x9aa0a6, -2, 7, 0, ag, 10); rohr.rotation.z = .5; box(.8, 1.6, .8, 0xe2453b, 2.6, .8, 2.6, ag);
    const s = panel(4, .9, 600); s.g.fillStyle = '#ffd21f'; s.g.fillRect(0, 0, s.w, s.h); s.g.fillStyle = '#1d1d1b'; s.g.font = `30px ${PIXEL}`; s.g.textAlign = 'center'; s.g.textBaseline = 'middle'; s.g.fillText('GETREIDE-ANNAHME', s.w / 2, s.h / 2 + 2); s.auf(); s.m.material = new THREE.MeshLambertMaterial({ map: s.t, side: THREE.DoubleSide }); s.m.position.set(1, 3.2, 2.7); ag.add(s.m); zyl(.08, 3, 0x5a6066, 1, 1.5, 2.6, ag, 6); }
  // Kalksilo von Schaefer Kalk
  { const kg = gruppe(36, HOF_Y, 20, HOFGRUPPE); for (const [a, b] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) box(.25, 5, .25, 0x5a6066, a, 2.5, b, kg); zyl(3, 9, new THREE.MeshPhongMaterial({ color: 0xf4f2ec, specular: 0x444444, shininess: 30 }), 0, 9.5, 0, kg, 24); const tr = new THREE.Mesh(new THREE.ConeGeometry(3, 2.5, 24), mat(0xdedbd2)); tr.rotation.x = Math.PI; tr.position.y = 3.75; kg.add(tr); zyl(.35, 1.4, 0x5a6066, 0, 2.3, 0, kg, 10);
    const s = panel(5.4, 2.4, 700); s.g.fillStyle = '#0460ad'; s.g.fillRect(0, 0, s.w, s.h); s.g.fillStyle = '#ffd21f'; s.g.fillRect(0, s.h - 26, s.w, 26); s.g.fillStyle = '#fff'; s.g.textAlign = 'center'; s.g.font = `58px ${PIXEL}`; s.g.fillText('SCHAEFER', s.w / 2, 100); s.g.fillText('KALK', s.w / 2, 180); s.g.font = `44px ${TEXT}`; s.g.fillText('Düngekalk · Hahnstätten', s.w / 2, 250); s.auf();
    s.m.material = new THREE.MeshLambertMaterial({ map: s.t }); s.m.position.set(-3.02, 9.5, 0); s.m.rotation.y = -Math.PI / 2; kg.add(s.m); const s2 = s.m.clone(); s2.position.set(0, 9.5, 3.02); s2.rotation.y = 0; kg.add(s2); kreis(36, 20, 3.4); }
  // Strohballen, Misthaufen, Hofbäume, Zäune
  const ballenMat = new THREE.MeshLambertMaterial({ map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#d9c27a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(${150 + Math.random() * 80},${120 + Math.random() * 60},60,.6)`; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + Math.random() * 10 - 5, y + Math.random() * 10 - 5); g.stroke(); } }) }); ballenMat.userData.teilbar = true;
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 1.2, 16), ballenMat); b.rotation.z = Math.PI / 2; b.position.set(6 + (i % 4) * 1.3 + (i >= 4 ? .65 : 0), HOF_Y + .75 + (i >= 4 ? 1.3 : 0), 26); HOFGRUPPE.add(b); } rechteck(8, 26, 6, 2);
  for (const [x, z] of [[-20, -44], [-42, -20], [44, 31], [16, 33], [-15, 33]]) { const b = gruppe(x, hoehe(x, z), z, HOFGRUPPE); zyl(.35, 5, 0x5a4632, 0, 2.5, 0, b, 7); const k = new THREE.Mesh(new THREE.IcosahedronGeometry(3.6, 1), mat(0x4c7a2e, { flatShading: true })); k.position.y = 6.5; k.scale.y = 1.15; b.add(k); kreis(x, z, 1); }
  // Weidezaun mit Kühen
  const W = WEIDE, pfosten = [];
  for (const [ax, az, bx, bz] of [[W.x0, W.z0, W.x1, W.z0], [W.x1, W.z0, W.x1, W.z1], [W.x1, W.z1, W.x0, W.z1], [W.x0, W.z1, W.x0, W.z0]]) { const l = Math.hypot(bx - ax, bz - az); for (let t = 0; t < l; t += 3) pfosten.push([ax + (bx - ax) * t / l, az + (bz - az) * t / l]); const mx = (ax + bx) / 2, mz = (az + bz) / 2, dreh = Math.atan2(bx - ax, bz - az); for (const y of [.55, 1.05]) { const lat = box(.08, .1, l, 0x8a6a48, mx, hoehe(mx, mz) + y, mz, HOFGRUPPE); lat.rotation.y = dreh; } rechteck(mx, mz, Math.abs(bx - ax) + .5, Math.abs(bz - az) + .5); }
  for (const [x, z] of pfosten) box(.14, 1.3, .14, 0x6b4f33, x, hoehe(x, z) + .65, z, HOFGRUPPE);
  // Hinweisschilder an der Landstraße
  { const sg = gruppe(14, hoehe(14, -154), -154, scene); zyl(.06, 2.6, 0x9aa0a6, 0, 1.3, 0, sg, 6); const s = panel(2.6, .9, 520); s.g.fillStyle = '#ffd21f'; s.g.fillRect(0, 0, s.w, s.h); s.g.strokeStyle = '#1d1d1b'; s.g.lineWidth = 8; s.g.strokeRect(6, 6, s.w - 12, s.h - 12); s.g.fillStyle = '#1d1d1b'; s.g.font = `46px ${TEXT}`; s.g.textAlign = 'center'; s.g.fillText('Hahnstätten 3 km', s.w / 2, 70); s.g.font = `36px ${TEXT}`; s.g.fillText('Schaefer Kalk →', s.w / 2, 140); s.auf(); s.m.position.y = 2.6; s.m.rotation.y = Math.PI; sg.add(s.m); const s2 = s.m.clone(); s2.rotation.y = 0; s2.position.z = -.02; sg.add(s2); }
}
const kuehe = [];
function kueheBauen() {
  const fell = new THREE.MeshLambertMaterial({ map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = '#1d1d1b'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 10, 4 + Math.random() * 8, Math.random() * 3, 0, 7); g.fill(); } }) }); fell.userData.teilbar = true;
  for (let i = 0; i < 7; i++) { const g = gruppe(0, 0, 0, scene); box(.75, .8, 1.8, fell, 0, 1.05, 0, g); box(.45, .45, .55, fell, 0, 1.35, -1.05, g); box(.3, .2, .2, 0xe8b8a8, 0, 1.2, -1.35, g); for (const [a, b] of [[-.25, -.65], [.25, -.65], [-.25, .65], [.25, .65]]) box(.14, .7, .14, 0xf0ece4, a, .35, b, g); box(.06, .5, .06, 0x1d1d1b, 0, .95, .92, g);
    zusammenfassen(g); const k = { g, x: WEIDE.x0 + 5 + hash(i, 1) * (WEIDE.x1 - WEIDE.x0 - 10), z: WEIDE.z0 + 5 + hash(i, 2) * (WEIDE.z1 - WEIDE.z0 - 10), dreh: hash(i, 3) * 6, ziel: null, t: hash(i, 4) * 8 }; kuehe.push(k); }
}
function kueheTick(dt) {
  for (const k of kuehe) { k.t -= dt; if (k.t < 0) { k.t = 6 + Math.random() * 12; k.ziel = Math.random() < .5 ? null : { x: WEIDE.x0 + 4 + Math.random() * (WEIDE.x1 - WEIDE.x0 - 8), z: WEIDE.z0 + 4 + Math.random() * (WEIDE.z1 - WEIDE.z0 - 8) }; }
    if (k.ziel) { const dx = k.ziel.x - k.x, dz = k.ziel.z - k.z, d = Math.hypot(dx, dz); if (d < .5) k.ziel = null; else { const soll = Math.atan2(-dx, -dz); let dd = soll - k.dreh; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); k.dreh += klemm(dd, -dt, dt); if (Math.abs(dd) < .4) { k.x += -Math.sin(k.dreh) * .6 * dt; k.z += -Math.cos(k.dreh) * .6 * dt; } } }
    k.g.position.set(k.x, hoehe(k.x, k.z), k.z); k.g.rotation.y = k.dreh; }
}

/* ---------- Wald, Hecken, Windräder, Kalkwerk am Horizont ---------- */
let baumKronen = null, baumStaemme = null, tannen = null;
function baeumePflanzen() {
  const MAX = 3000, kr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), MAX), st = new THREE.InstancedMesh(new THREE.CylinderGeometry(.18, .26, 1, 5, 1, true), mat(0x5a4632), MAX);
  const tg = new THREE.ConeGeometry(1, 1, 6, 1, true); tg.translate(0, .5, 0); const ta = new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), 2200);
  const o = new THREE.Object3D(), c = new THREE.Color(); let n = 0, m = 0;
  const frei = (x, z, rand) => !feldBei(x, z, rand) && !aufWeg(x, z) && !(x > WEIDE.x0 - 4 && x < WEIDE.x1 + 4 && z > WEIDE.z0 - 4 && z < WEIDE.z1 + 4) && !(x > HOF.x0 - 6 && x < HOF.x1 + 6 && z > HOF.z0 - 6 && z < HOF.z1 + 6);
  const laub = (x, z, i, gross = 1) => { if (n >= MAX) return; const hgt = (8 + hash(i, 40) * 9) * gross, br = (2.6 + hash(i, 41) * 2.2) * gross, y = hoehe(x, z); o.position.set(x, y + hgt * .62, z); o.scale.set(br, hgt * .42, br); o.rotation.set(0, hash(i, 3) * 6, 0); o.updateMatrix(); kr.setMatrixAt(n, o.matrix); c.setHSL(.22 + hash(i, 4) * .07, .4 + hash(i, 6) * .15, .2 + hash(i, 5) * .1); kr.setColorAt(n, c); o.position.set(x, y + hgt * .2, z); o.scale.set(gross, hgt * .4, gross); o.updateMatrix(); st.setMatrixAt(n, o.matrix); n++; if (Math.abs(x) < GRENZE + 30 && Math.abs(z) < GRENZE + 30) baumHindernis(x, z, 1.1); };
  const tanne = (x, z, i) => { if (m >= 2200) return; const hgt = 14 + hash(i, 50) * 12, y = hoehe(x, z); o.position.set(x, y + .3, z); o.scale.set(2.4 + hash(i, 51) * 1.4, hgt, 2.4 + hash(i, 51) * 1.4); o.rotation.set(0, hash(i, 52) * 6, 0); o.updateMatrix(); ta.setMatrixAt(m, o.matrix); c.setHSL(.33 + hash(i, 53) * .05, .35, .16 + hash(i, 54) * .07); ta.setColorAt(m, c); m++; if (Math.abs(x) < GRENZE + 30 && Math.abs(z) < GRENZE + 30) baumHindernis(x, z, 1.2); };
  // Waldgürtel
  for (let i = 0; i < 26000 && (n < MAX - 400 || m < 2150); i++) { const x = (hash(i, 11) - .5) * 1700, z = (hash(i, 12) - .5) * 1700, d = Math.max(Math.abs(x), Math.abs(z)); if (d < 300 || d > 850) continue; const dichte = rausch(x * .006 + 4, z * .006 + 4); if (dichte < .32 || hash(i, 13) > .55 + (850 - d) / 1600) continue; if (!frei(x, z, 6)) continue; if (dichte > .55 && hash(i, 14) < .7) tanne(x, z, i); else laub(x, z, i); }
  // Hecken und Einzelbäume zwischen den Feldern
  const hecke = (ax, az, bx, bz, s) => { const l = Math.hypot(bx - ax, bz - az); for (let t = 0; t < l; t += 7) { const x = ax + (bx - ax) * t / l + (hash(t, s) - .5) * 2, z = az + (bz - az) * t / l + (hash(s, t) - .5) * 2; if (frei(x, z, 3)) laub(x, z, s * 100 + t, .75 + hash(t, s + 1) * .3); } };
  hecke(-182, -55, -182, 95, 1); hecke(205, 60, 205, 175, 2); hecke(-55, 178, 60, 178, 3); hecke(115, -48, 125, 50, 4); hecke(-130, -60, -70, -60, 5);
  for (let i = 0; i < 60; i++) { const x = (hash(i, 61) - .5) * 600, z = (hash(i, 62) - .5) * 600; if (Math.max(Math.abs(x), Math.abs(z)) > 290 || !frei(x, z, 10)) continue; laub(x, z, i + 7000, 1.1); }
  kr.count = n; st.count = n; ta.count = m; for (const q of [kr, st, ta]) { q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; q.castShadow = true; scene.add(q); }
  baumKronen = kr; baumStaemme = st; tannen = ta; kr.userData.max = n; ta.userData.max = m;
}
let GRAS = null;
function grasStreuen() {
  const tex = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 80; i++) { const x = 8 + Math.random() * 112, hh = 45 + Math.random() * 75; g.strokeStyle = `hsl(${70 + Math.random() * 35},${35 + Math.random() * 25}%,${24 + Math.random() * 24}%)`; g.lineWidth = 2 + Math.random() * 2; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + (Math.random() - .5) * 20, h - hh * .6, x + (Math.random() - .5) * 30, h - hh); g.stroke(); } for (let i = 0; i < 6; i++) { g.fillStyle = ['#f4f0d0', '#e8d040', '#c070d0', '#ffffff'][i % 4]; g.beginPath(); g.arc(10 + Math.random() * 108, 20 + Math.random() * 50, 3, 0, 7); g.fill(); } });
  const geo = new THREE.PlaneGeometry(1.4, .8); geo.translate(0, .4, 0); const g2 = geo.clone(); g2.rotateY(Math.PI / 2); const pos = [...geo.attributes.position.array, ...g2.attributes.position.array], uv = [...geo.attributes.uv.array, ...g2.attributes.uv.array], nor = []; for (let i = 0; i < pos.length / 3; i++) nor.push(0, 1, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
  const N = 6000, im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ map: tex, alphaTest: .45, side: THREE.DoubleSide }), N), o = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < N * 5 && n < N; i++) { const x = (hash(i, 81) - .5) * 520, z = (hash(i, 82) - .5) * 520; if (feldBei(x, z, 1.5) || aufWeg(x, z) || (x > HOF.x0 - 2 && x < HOF.x1 + 2 && z > HOF.z0 - 2 && z < HOF.z1 + 2)) continue; o.position.set(x, hoehe(x, z), z); o.rotation.y = hash(i, 83) * 3; const sc = .6 + hash(i, 84) * .9; o.scale.set(sc, sc, sc); o.updateMatrix(); im.setMatrixAt(n++, o.matrix); }
  tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; im.count = n; im.userData.max = n; scene.add(im); GRAS = im;
}
const rotoren = [], dampf = [];
function fernBauen() {
  for (const [x, z, r] of [[-620, 520, 0], [-470, 640, .8], [560, 690, 1.7], [700, 520, 2.5]]) { const y = hoehe(x, z), g = gruppe(x, y, z, scene); zyl(1.6, 90, 0xeef0f0, 0, 45, 0, g, 10, 1); box(2.5, 2.5, 5, 0xeef0f0, 0, 91, 0, g); const rot = gruppe(0, 91, -2.8, g); for (let i = 0; i < 3; i++) { const b = box(1.6, 38, .4, 0xf6f6f4, 0, 19, 0, gruppe(0, 0, 0, rot)); b.parent.rotation.z = i * Math.PI * 2 / 3; } g.rotation.y = .6; zusammenfassen(rot); zusammenfassen(g, new Set([rot])); rotoren.push({ rot, s: .9 + r * .1, a: r }); }
  // Kalkwerk Hahnstätten (Silhouette mit Dampf) im Nordosten
  const kx = 760, kz = -640, ky = hoehe(kx, kz) - 4, kw = gruppe(kx, ky, kz, scene); kw.rotation.y = -.7;
  const hell = mat(0xd9dad6), grau = mat(0x9aa0a4);
  box(90, 24, 34, hell, 0, 12, 0, kw); box(40, 38, 22, hell, -50, 19, 12, kw); for (let i = 0; i < 4; i++) zyl(5, 48, grau, 30 + i * 13, 24, -26, kw, 14); zyl(3, 75, hell, -25, 37, -20, kw, 12); box(60, 3, 3, grau, 10, 30, -10, kw).rotation.z = .25;
  const s = panel(60, 9, 1200); s.g.fillStyle = '#0460ad'; s.g.fillRect(0, 0, s.w, s.h); s.g.fillStyle = '#fff'; s.g.font = `110px ${PIXEL}`; s.g.textAlign = 'center'; s.g.textBaseline = 'middle'; s.g.fillText('SCHAEFER KALK', s.w / 2, s.h / 2 + 8); s.auf(); s.m.material = new THREE.MeshBasicMaterial({ map: s.t, fog: true }); s.m.position.set(0, 18, 17.2); kw.add(s.m);
  zusammenfassen(kw);
  const dTex = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  kw.updateMatrixWorld(true); const q = new THREE.Vector3(-25, 76, -20).applyMatrix4(kw.matrixWorld);
  for (let i = 0; i < 10; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dTex, transparent: true, depthWrite: false, opacity: .5 })); m.scale.setScalar(20); scene.add(m); dampf.push({ m, q, t: i / 10 }); }
}

/* =========================================================================
   FAHRZEUGE: Traktor (Hinterachse = Drehpunkt), Mähdrescher (Vorderachse =
   Drehpunkt, Hinterradlenkung) und drei Anbaugeräte
   ========================================================================= */
const LACK = new THREE.MeshPhongMaterial({ color: 0x2f7d32, specular: 0x506050, shininess: 55 }), LACK_HELL = new THREE.MeshPhongMaterial({ color: 0x3e9a40, specular: 0x506050, shininess: 55 });
const FELGE = new THREE.MeshPhongMaterial({ color: 0xe8c21a, specular: 0x605020, shininess: 40 }), DUNKEL = mat(0x2e3134), SCHW = mat(0x1d1d1b), METALL = new THREE.MeshPhongMaterial({ color: 0x9aa0a6, specular: 0x888888, shininess: 60 });
const stollenTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2e2e2e'; for (let y = 0; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w / 2, y + 10); g.lineTo(w / 2, y + 18); g.lineTo(0, y + 8); g.fill(); g.beginPath(); g.moveTo(w, y + 12); g.lineTo(w / 2, y + 22); g.lineTo(w / 2, y + 30); g.lineTo(w, y + 20); g.fill(); } });
function rad(r, b, p, x, y, z) { const g = gruppe(x, y, z, p); const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, b, 24, 1), [new THREE.MeshLambertMaterial({ map: stollenTex }), SCHW, SCHW]); t.rotation.z = Math.PI / 2; g.add(t); for (const s of [-1, 1]) { const f = zyl(r * .58, .04, FELGE, s * (b / 2 + .005), 0, 0, g, 16); f.rotation.z = Math.PI / 2; const n = zyl(r * .18, .08, DUNKEL, s * (b / 2 + .02), 0, 0, g, 8); n.rotation.z = Math.PI / 2; } return g; }

/* ---------- Traktor ---------- */
const TRAKTOR = gruppe(0, 0, 0, scene); TRAKTOR.rotation.order = 'YXZ';
const T_RAEDER = [];
{ const T = TRAKTOR;
  for (const s of [-1, 1]) T_RAEDER.push({ g: rad(.88, .56, T, s * .98, .88, 0), r: .88 });
  T.userData.lenk = [];
  for (const s of [-1, 1]) { const st = gruppe(s * .86, .55, -2.75, T); const w = rad(.55, .38, st, 0, 0, 0); T_RAEDER.push({ g: w, r: .55 }); T.userData.lenk.push(st); box(.5, .08, 1.1, LACK, 0, .62, 0, st); }
  box(.7, .45, 3.7, DUNKEL, 0, .78, -1.5, T); box(.85, .6, 2.1, mat(0x3a3d40), 0, 1.12, -2.3, T);
  box(1.0, .5, 2.25, LACK, 0, 1.5, -2.38, T); { const hg = new THREE.CylinderGeometry(.5, .5, 2.25, 18, 1, false, -Math.PI / 2, Math.PI); hg.rotateX(Math.PI / 2); const hb = new THREE.Mesh(hg, LACK); hb.scale.set(1, .52, 1); hb.position.set(0, 1.75, -2.38); T.add(hb); }
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) box(.02, .05, .55, SCHW, s * .505, 1.38 + i * .07, -3.0, T); box(.02, .03, 2.0, FELGE, s * .505, 1.7, -2.3, T); } box(.9, .62, .06, SCHW, 0, 1.47, -3.52, T);
  for (let i = 0; i < 5; i++) box(.8, .03, .07, METALL, 0, 1.25 + i * .1, -3.56, T);
  for (const s of [-1, 1]) { box(.18, .1, .04, new THREE.MeshBasicMaterial({ color: 0xfff6d0 }), s * .32, 1.75, -3.56, T); }
  box(.85, .55, .5, mat(0x3a3d40), 0, .95, -3.95, T); box(.9, .1, .55, LACK, 0, 1.28, -3.95, T);
  for (const s of [-1, 1]) { box(.62, .1, 1.9, LACK, s * .98, 1.93, 0, T); box(.62, .55, .08, LACK, s * .98, 1.6, -.95, T); box(.62, .55, .08, LACK, s * .98, 1.6, .95, T); box(.1, .1, .1, new THREE.MeshBasicMaterial({ color: 0xff3a2a }), s * .98, 2.0, .98, T); }
  zyl(.06, 1.7, SCHW, .38, 2.55, -1.42, T, 8); zyl(.075, .25, METALL, .38, 3.35, -1.42, T, 8);
  box(1.5, .45, 1.5, mat(0x3a3d40), 0, 1.06, -.42, T); for (const s of [-1, 1]) { box(.35, .05, .25, METALL, s * .62, .55, -.75, T); box(.35, .05, .25, METALL, s * .62, .9, -.75, T); }
  for (const s of [-1, 1]) { const u = box(.08, .08, .9, DUNKEL, s * .38, .5, .7, T); u.rotation.x = .2; } box(.06, .06, .8, DUNKEL, 0, 1.05, .6, T).rotation.x = -.35; box(.9, .12, .2, DUNKEL, 0, .7, 1.0, T);
}
/* ---------- Mähdrescher ---------- */
const DRESCHER = gruppe(0, 0, 0, scene); DRESCHER.rotation.order = 'YXZ';
const D_RAEDER = []; let haspel = null, tankFuellung = null, abtankRohr = null, schneidwerk = null;
{ const D = DRESCHER;
  for (const s of [-1, 1]) D_RAEDER.push({ g: rad(.95, .7, D, s * 1.55, .95, 0), r: .95 });
  D.userData.lenk = []; for (const s of [-1, 1]) { const st = gruppe(s * 1.28, .62, 3.8, D); D_RAEDER.push({ g: rad(.62, .42, st, 0, 0, 0), r: .62 }); D.userData.lenk.push(st); }
  box(2.0, .9, 6.2, DUNKEL, 0, 1.15, 2.4, D); box(2.7, 2.4, 6.3, LACK, 0, 2.55, 2.45, D); box(2.72, .25, 6.32, FELGE, 0, 2.0, 2.45, D);
  for (let i = 0; i < 6; i++) box(.05, 1.6, .5, DUNKEL, 1.36, 2.6, .6 + i * .9, D);
  box(2.6, 1.15, 2.9, LACK_HELL, 0, 4.3, 2.6, D); box(2.4, .1, 2.7, DUNKEL, 0, 3.78, 2.6, D);
  tankFuellung = box(2.3, 1, 2.5, mat(0xe0c060), 0, 3.85, 2.6, D); tankFuellung.scale.y = .01;
  box(1.7, 1.3, .7, DUNKEL, 0, 1.9, 5.9, D); box(1.5, .2, 1.2, LACK, 0, 1.3, 6.2, D).rotation.x = .4;
  box(1.7, 1.0, 1.9, LACK, 0, 1.95, -1.35, D); box(1.3, .9, 2.4, LACK, 0, 1.05, -2.35, D).rotation.x = .32;
  zyl(.08, 1.4, SCHW, .9, 5.3, 4.5, D, 8);
  for (let i = 0; i < 7; i++) box(.4, .04, .2, METALL, -1.1, .5 + i * .28, -.4, D);
  // Abtankrohr (eingeklappt längs am Tank, beim Abtanken nach links ausgeschwenkt)
  abtankRohr = gruppe(-1.25, 4.4, 4.1, D); { const r = zyl(.18, 5.2, LACK, 0, 0, 0, abtankRohr, 10); r.rotation.x = Math.PI / 2; r.position.z = -2.6; const k = zyl(.2, .5, DUNKEL, 0, -.2, -5.2, abtankRohr, 10); }
  // Schneidwerk 7,4 m mit Haspel
  schneidwerk = gruppe(0, 0, -3.65, D); const S = schneidwerk;
  box(7.4, .08, 1.5, METALL, 0, .34, 0, S); box(7.4, .95, .1, LACK, 0, .8, .75, S); box(7.4, .14, .22, DUNKEL, 0, 1.32, .72, S); box(7.4, .06, .1, METALL, 0, .3, -.76, S);
  for (const s of [-1, 1]) { box(.1, .75, 1.6, LACK, s * 3.7, .72, 0, S); const sp = new THREE.Mesh(new THREE.ConeGeometry(.12, .9, 6), LACK); sp.rotation.x = -Math.PI / 2; sp.position.set(s * 3.7, .45, -1.15); S.add(sp); }
  const sch = zyl(.28, 7.1, DUNKEL, 0, .62, .32, S, 12); sch.rotation.z = Math.PI / 2;
  for (let i = 0; i < 14; i++) { const fi = box(.05, .3, .5, METALL, -3.4 + i * .5, .62, .32, S); fi.rotation.x = .8; }
  haspel = gruppe(0, 1.4, -.25, S); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(7.1, .05, .06, mat(0xe2453b), 0, Math.sin(a) * .55, Math.cos(a) * .55, haspel); for (let k = 0; k < 12; k++) box(.02, .25, .02, METALL, -3.4 + k * .62, Math.sin(a) * .55 - .12, Math.cos(a) * .55, haspel); }
  for (const s of [-1, 1]) { const sch = zyl(.58, .04, DUNKEL, s * 3.55, 0, 0, haspel, 12); sch.rotation.z = Math.PI / 2; const arm = box(.08, .08, 1.8, LACK, s * 3.6, 1.45, .55, S); arm.rotation.x = -.25; }
}

/* ---------- Anbaugeräte (Ursprung = Anhängepunkt, Gerät liegt in +z hinter dem Traktor) ---------- */
const GERAETE = {
  grubber: { name: 'Grubber', op: 'grubbern', breite: 6, arbeitZ: 1.8, vMax: 13 / 3.6, farbe: '#c9372c', staub: 0x7a5a40 },
  kalk: { name: 'Kalkstreuer', op: 'kalken', breite: 15, arbeitZ: 6, vMax: 18 / 3.6, farbe: '#f4f2ec', fass: 3, preis: 48, verbrauch: .0008, staub: 0xf4f2ec },
  saat: { name: 'Sämaschine', op: 'saeen', breite: 6, arbeitZ: 2.4, vMax: 14 / 3.6, farbe: '#2a5d9a', fass: 1.2, preis: 560, verbrauch: .000075, staub: 0x8a6a50 },
};
const DRESCH = { name: 'Mähdrescher', op: 'ernten', breite: 7.4, arbeitZ: -4.35, vMax: 9 / 3.6, tank: 9, preis: 215 };
const PARKPLATZ = { grubber: { x: 14, z: 2 }, kalk: { x: 23, z: 2 }, saat: { x: 32, z: 2 } };
const ROT = mat(0xc9372c), BLAU = mat(0x2a5d9a), WEISS = new THREE.MeshPhongMaterial({ color: 0xf2f0ea, specular: 0x444444, shininess: 30 });
function dreiPunkt(g, farbe) { for (const s of [-1, 1]) { const a = box(.1, .1, .9, farbe, s * .35, .15, .45, g); a.rotation.y = -s * .25; } box(.08, .5, .08, farbe, 0, .45, .1, g); }
const geraetGruppen = {}; let kalkSpiegel = null, streuScheiben = [], saatSpiegel = null;
{ // Grubber: zwei Zinkenreihen, Nachläufer-Walze
  const g = new THREE.Group(); dreiPunkt(g, ROT);
  box(6, .14, .14, ROT, 0, .72, .95, g); box(6, .14, .14, ROT, 0, .72, 1.65, g); box(.14, .14, 1.4, ROT, 0, .72, 1.3, g); for (const s of [-1, 1]) box(.14, .14, 2.1, ROT, s * 2.95, .72, 1.6, g);
  for (let i = 0; i < 12; i++) { const x = -2.75 + i * .5, z = i % 2 ? .95 : 1.65; const zi = box(.05, .62, .08, ROT, x, .4, z, g); zi.rotation.x = .35; box(.12, .03, .22, METALL, x, .1, z - .18, g); }
  const w = zyl(.27, 5.8, DUNKEL, 0, .28, 2.45, g, 12); w.rotation.z = Math.PI / 2; for (let i = 0; i < 12; i++) { const r = zyl(.3, .04, METALL, -2.75 + i * .5, .28, 2.45, g, 12); r.rotation.z = Math.PI / 2; } for (const s of [-1, 1]) { const a = box(.1, .1, 1, ROT, s * 2.9, .55, 2.05, g); a.rotation.x = -.5; }
  const schild = box(.6, .3, .02, mat(0xffd21f), 0, .95, 1.66, g); geraetGruppen.grubber = g;
}
{ // Kalkstreuer: Trichter mit Düngekalk, zwei Streuscheiben
  const g = new THREE.Group(); dreiPunkt(g, DUNKEL);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.45, .45, 1.2, 4, 1, true), WEISS); tr.rotation.y = Math.PI / 4; tr.position.set(0, 1.45, 1.1); tr.material.side = THREE.DoubleSide; g.add(tr);
  box(2.06, .3, 2.06, WEISS, 0, 2.15, 1.1, g); box(2.1, .12, 2.1, mat(0x0460ad), 0, 2.0, 1.1, g);
  kalkSpiegel = box(1.9, .06, 1.9, mat(0xf8f6f0), 0, 2.1, 1.1, g);
  for (const [a, b] of [[-.8, .4], [.8, .4], [-.8, 1.8], [.8, 1.8]]) box(.08, .9, .08, DUNKEL, a, .75, b, g);
  for (const s of [-1, 1]) { const sch = gruppe(s * .38, .6, 1.85, g); zyl(.34, .03, METALL, 0, 0, 0, sch, 16); for (let i = 0; i < 4; i++) { const f = box(.3, .07, .02, DUNKEL, 0, .04, 0, sch); f.rotation.y = i * Math.PI / 2; f.position.set(Math.cos(i * Math.PI / 2) * .15, .04, -Math.sin(i * Math.PI / 2) * .15); } streuScheiben.push(sch); }
  const sc = panel(1.9, .55, 600); sc.g.fillStyle = '#0460ad'; sc.g.fillRect(0, 0, sc.w, sc.h); sc.g.fillStyle = '#fff'; sc.g.font = `40px ${PIXEL}`; sc.g.textAlign = 'center'; sc.g.fillText('SCHAEFER KALK', sc.w / 2, 70); sc.g.font = `40px ${TEXT}`; sc.g.fillText('Düngekalk', sc.w / 2, 140); sc.auf(); sc.m.material = new THREE.MeshLambertMaterial({ map: sc.t }); sc.m.position.set(0, 1.55, 1.83); sc.m.rotation.x = -.45; g.add(sc.m);
  geraetGruppen.kalk = g;
}
{ // Sämaschine 6 m: Saatkasten, Säschare, Spuranreißer
  const g = new THREE.Group(); dreiPunkt(g, BLAU);
  box(3, .9, 1.0, BLAU, 0, 1.45, 1.1, g); box(3.05, .08, 1.05, DUNKEL, 0, 1.92, 1.1, g); saatSpiegel = box(2.8, .05, .85, mat(0xc8a050), 0, 1.85, 1.1, g);
  box(6, .14, .16, BLAU, 0, .62, 1.9, g); box(6, .1, .1, DUNKEL, 0, .9, 1.6, g);
  for (let i = 0; i < 24; i++) { const x = -2.875 + i * .25; const s = zyl(.16, .03, METALL, x, .2, 2.05 + (i % 2) * .2, g, 12); s.rotation.z = Math.PI / 2; box(.03, .5, .03, SCHW, x, .55, 1.95, g); }
  for (const s of [-1, 1]) { box(.08, .08, .9, BLAU, s * 1.2, 1.0, .55, g); const arm = box(1.6, .06, .06, mat(0xe2453b), s * 3.7, .8, 1.9, g); arm.rotation.z = s * .6; }
  geraetGruppen.saat = g;
}
const HAKEN = gruppe(0, .5, .95, TRAKTOR);
for (const k in geraetGruppen) { const g = geraetGruppen[k]; zusammenfassen(g, new Set([...streuScheiben])); g.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); }

/* ---------- Fahrerkabine (wird zwischen Traktor und Mähdrescher umgesetzt) ---------- */
const KABINE = new THREE.Group();
const KAB_POS = { traktor: new THREE.Vector3(0, 1.3, -.42), drescher: new THREE.Vector3(0, 2.4, -1.42) };
const glas = new THREE.MeshLambertMaterial({ color: 0x9cc8e0, transparent: true, opacity: .12, depthWrite: false }); glas.userData.teilbar = true;
const strukturTex = (basis, staerke, linien) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = basis; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v < .5 ? `rgba(0,0,0,${staerke})` : `rgba(255,255,255,${staerke * .6})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } if (linien) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (let y = 0; y < h; y += linien) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } } }, [3, 3]);
const M_KUNST = new THREE.MeshLambertMaterial({ map: strukturTex('#3a3e42', .12) }), M_KUNST_H = new THREE.MeshLambertMaterial({ map: strukturTex('#8a8e90', .1) }), M_STOFF = new THREE.MeshLambertMaterial({ map: strukturTex('#2f4a36', .18, 16) }), M_MATTE = new THREE.MeshLambertMaterial({ map: strukturTex('#1a1b1c', .25, 10) }), M_LEDER = new THREE.MeshLambertMaterial({ map: strukturTex('#141516', .2) }), M_HIMMEL = new THREE.MeshLambertMaterial({ map: strukturTex('#c4c2bc', .06) });
for (const m of [M_KUNST, M_KUNST_H, M_STOFF, M_MATTE, M_LEDER, M_HIMMEL]) m.userData.teilbar = true;
{ const K = KABINE; const W = .85, V = -.85, H = .75;
  box(1.7, .1, 1.6, M_MATTE, 0, 0, -.05, K);
  box(1.78, .12, 1.68, LACK, 0, 2.1, -.05, K); box(1.62, .04, 1.5, M_HIMMEL, 0, 2.03, -.05, K); box(1.5, .06, .3, LACK, 0, 2.18, V - .15, K);
  for (const [x, z] of [[-W, V], [W, V], [-W, H], [W, H]]) box(.07, 2.05, .07, SCHW, x, 1.05, z, K);
  box(1.7, 1.95, .02, glas, 0, 1.05, V, K); box(1.7, 1.6, .02, glas, 0, 1.25, H, K); box(.02, 1.95, 1.6, glas, -W, 1.05, -.05, K); box(.02, 1.95, 1.6, glas, W, 1.05, -.05, K);
  box(1.7, .45, .05, M_KUNST_H, 0, .22, H - .02, K); box(.05, .35, 1.5, M_KUNST_H, -W + .03, .18, -.05, K); box(.05, .35, 1.5, M_KUNST_H, W - .03, .18, -.05, K);
  for (const x of [-.4, .4]) { const w = box(.02, .7, .015, 0x111111, x, .7, V - .02, K); w.rotation.z = x < 0 ? -1.1 : -1.25; }
  box(.6, .02, .26, M_KUNST_H, -.1, 1.93, V + .2, K).rotation.x = .25; box(.7, .14, .35, M_KUNST, .45, 1.96, V + .3, K); box(.18, .05, .12, 0x1d1d1b, .45, 1.88, V + .2, K); box(.05, .02, .02, 0x5cff8a, .4, 1.86, V + .27, K);
  for (const x of [-.55, .55]) zyl(.08, .08, 0xff9a20, x, 2.22, V + .1, K, 10);
}
const SITZ = gruppe(0, .1, .3, KABINE); box(.52, .13, .5, M_STOFF, 0, .42, 0, SITZ); box(.52, .72, .13, M_STOFF, 0, .85, .27, SITZ); box(.32, .18, .1, M_STOFF, 0, 1.3, .29, SITZ); zyl(.11, .3, 0x1d1d1b, 0, .18, 0, SITZ, 10); box(.12, .1, .55, M_KUNST, .34, .66, -.02, SITZ); box(.1, .08, .4, M_KUNST, -.34, .66, .02, SITZ);
const AUGE = new THREE.Vector3(0, 1.42, .14), AUGE_Y0 = 1.42;
function sitzhoeheSetzen() { const el = $('#sitzhoehe'); AUGE.y = AUGE_Y0 + (el ? +el.value : 0); }
const ARMATUR = gruppe(0, .8, -.62, KABINE); box(1.5, .3, .35, M_KUNST, 0, 0, 0, ARMATUR); ARMATUR.rotation.x = .3;
const LENKSAEULE = gruppe(0, .98, -.3, KABINE); LENKSAEULE.rotation.x = .9; zyl(.035, .5, 0x1d1d1b, 0, -.22, 0, LENKSAEULE, 8);
const kombi = panel(.2, .1, 400); kombi.m.position.set(0, -.08, -.06); kombi.m.rotation.x = -Math.PI / 2 - .25; LENKSAEULE.add(kombi.m);
const LENKRAD = gruppe(0, 0, 0, LENKSAEULE);
{ const kr = new THREE.Mesh(new THREE.TorusGeometry(.2, .022, 12, 40), M_LEDER); kr.rotation.x = Math.PI / 2; LENKRAD.add(kr); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 2, sp = box(.18, .02, .03, 0x3a3a3a, Math.cos(a) * .1, 0, Math.sin(a) * .1, LENKRAD); sp.rotation.y = -a; } zyl(.06, .05, 0x1d1d1b, 0, .02, 0, LENKRAD, 16); zyl(.035, .052, 0x2f7d32, 0, .03, 0, LENKRAD, 16); const kn = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), mat(0xe2453b)); kn.position.set(.2, .03, 0); LENKRAD.add(kn); }
// Fahrhebel rechts auf der Armlehne
const HEBEL_DREH = gruppe(.42, .78, .06, KABINE); box(.13, .1, .32, M_KUNST, 0, -.05, 0, HEBEL_DREH);
const HEBEL = gruppe(0, 0, 0, HEBEL_DREH); zyl(.016, .2, 0x9aa4aa, 0, .1, 0, HEBEL, 8); const hebelKnauf = new THREE.Mesh(new THREE.SphereGeometry(.042, 12, 8), mat(0x2f7d32)); hebelKnauf.scale.set(1, 1.3, 1); hebelKnauf.position.y = .22; HEBEL.add(hebelKnauf);
// Terminal rechts vorn (Karte, Füllstand, Auftrag)
const terminal = panel(.34, .255, 680); terminal.m.position.set(.56, 1.2, -.5); terminal.m.rotation.set(-.15, -.62, 0); KABINE.add(terminal.m); { const r = box(.37, .285, .03, 0x111111, 0, 0, -.017, terminal.m); r.material = new THREE.MeshBasicMaterial({ color: 0x111111 }); zyl(.015, .35, 0x1d1d1b, .56, 1.0, -.48, KABINE, 6); }
const funk = panel(.6, .11, 900); funk.m.position.set(0, 1.86, -.78); funk.m.rotation.x = .2; KABINE.add(funk.m);
// Taster links und rechts neben dem Lenkrad
const TASTER = [];
const KONSOLE = [-1, 1].map(s => { const g = gruppe(s * .5, .96, -.34, KABINE); g.rotation.set(.55, -s * .35, 0); box(.46, .05, .17, 0x3c4046, 0, -.035, 0, g); box(.05, .45, .05, 0x2a2c30, 0, -.27, .02, g); return g; });
function taster(name, text, farbe, seite, x) { const t = gruppe(x, 0, 0, KONSOLE[seite]); const k = box(.095, .035, .12, farbe, 0, 0, 0, t); const p = panel(.095, .12, 200); p.g.fillStyle = '#1d1d1b'; p.g.font = `${text.length > 3 ? 28 : text.length > 2 ? 38 : 70}px ${PIXEL}`; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; p.g.fillText(text, 100, 128); p.auf(); p.m.rotation.x = -Math.PI / 2; p.m.position.set(0, .018, 0); k.add(p.m); TASTER.push({ name, k, t, farbe }); return k; }
taster('V', 'V', 0x3cc46a, 0, -.165); taster('R', 'R', 0xe2453b, 0, -.055); taster('LICHT', 'LICHT', 0xf0f0e0, 0, .055); taster('SITZ', 'SITZ', 0x8a9096, 0, .165);
taster('ARBEIT', 'ARBEIT', 0xffd21f, 1, -.165); taster('STOPP', 'STOPP', 0xff7a5a, 1, -.055); taster('HUPE', 'HUPE', 0x70ceec, 1, .055); taster('MENU', 'MENÜ', 0xffffff, 1, .165);
const rig = gruppe(0, 0, 0, KABINE); rig.add(kamera);
function sitzEinstellen() { if (renderer.xr.isPresenting) { const k = kamera.position; rig.position.set(AUGE.x - k.x, AUGE.y - k.y, AUGE.z - k.z); } else { rig.position.set(0, 0, 0); kamera.position.copy(AUGE); } }
zusammenfassen(KABINE, new Set([LENKSAEULE, HEBEL_DREH, ...KONSOLE, rig, terminal.m, funk.m])); zusammenfassen(LENKRAD); zusammenfassen(LENKSAEULE, new Set([LENKRAD, kombi.m])); for (const K of KONSOLE) zusammenfassen(K, new Set(TASTER.map(t => t.t)));
for (const q of [TRAKTOR, DRESCHER]) q.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });

/* =========================================================================
   SPIELZUSTAND, FAHRPHYSIK, ARBEITEN, HOF-STATIONEN, HELFER, AUFTRÄGE
   ========================================================================= */
const SP = { geld: 2500, auftrag: 0, verkauft: 0, verkaufStart: 0, zeit: 0, woche: 1, ernte: 0, meldT: 0, aktiv: false, tipps: {} };
const STAND = { traktor: { x: 23, z: -32, psi: Math.PI }, drescher: { x: 36.5, z: -30.5, psi: Math.PI } };
const F = { x: STAND.traktor.x, z: STAND.traktor.z, psi: Math.PI, v: 0, lenk: 0, hebel: 0, richtung: 1, fz: 'traktor', geraet: 'grubber', arbeit: false, hub: 1, kalk: 0, saat: 0, tank: 0, pitch: 0, roll: 0, y: 0, hupe: 0, abtanken: false, drehzahl: 800 };
let lenkradWinkel = 0, SCHUETTELN = 1;
const FZ_DATEN = { traktor: { L: 2.75, zb: -2.75, tA: .98, tB: .86, vMax: 40 / 3.6, vR: 12 / 3.6, acc: 2.0, lenkMax: .62, punkte: [[-1.25, .9], [1.25, .9], [-1.25, -1.6], [1.25, -1.6], [-.6, -4.15], [.6, -4.15], [0, -4.2]] },
  drescher: { L: 3.8, zb: 3.8, tA: 1.55, tB: 1.28, vMax: 25 / 3.6, vR: 8 / 3.6, acc: 1.3, lenkMax: .58, punkte: [[-1.75, -.6], [1.75, -.6], [-1.75, 6.2], [1.75, 6.2], [-3.75, -4.5], [3.75, -4.5], [0, -4.6], [-3.75, -3.0], [3.75, -3.0]] } };
const werkzeug = () => F.fz === 'drescher' ? DRESCH : F.geraet ? GERAETE[F.geraet] : null;
const euro = v => Math.round(v).toLocaleString('de-DE') + ' €';
const kmh = v => Math.round(Math.abs(v) * 3.6);
const lokalZuWelt = (x, z, psi, lx, lz) => { const s = Math.sin(psi), c = Math.cos(psi); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
function amHof(x = F.x, z = F.z) { return x > HOF.x0 - 12 && x < HOF.x1 + 12 && z > HOF.z0 - 12 && z < HOF.z1 + 12; }
const inZone = (Z, x = F.x, z = F.z) => (x - Z.x) ** 2 + (z - Z.z) ** 2 < Z.r * Z.r;

/* ---------- Meldungen ---------- */
let funkText = '', funkFarbe = '#ffd21f';
function meldung(text, farbe = '#ffd21f', dauer = 7) {
  funkText = text; funkFarbe = farbe; SP.meldT = dauer; const g = funk.g; g.clearRect(0, 0, funk.w, funk.h); g.fillStyle = 'rgba(8,24,14,.88)'; g.fillRect(0, 0, funk.w, funk.h); g.strokeStyle = farbe; g.lineWidth = 6; g.strokeRect(3, 3, funk.w - 6, funk.h - 6);
  g.fillStyle = farbe; g.font = `34px ${TEXT}`; g.textAlign = 'center'; const z = zeilen(g, text, funk.w - 40).slice(0, 3); z.forEach((l, i) => g.fillText(l, funk.w / 2, funk.h / 2 + 12 + (i - (z.length - 1) / 2) * 36)); funk.auf();
  const pc = $('#pcInfo'); if (pc) { pc.textContent = text; pc.style.color = farbe; }
}
function tipp(k, text) { if (SP.tipps[k]) return; SP.tipps[k] = 1; meldung(text, '#9fe8ff', 9); }
let hinweisT = 0; function hinweis(text) { if (SP.zeit - hinweisT < 4) return; hinweisT = SP.zeit; meldung(text, '#ffb08a', 5); }

/* ---------- Fahrphysik ---------- */
const DYN = []; // bewegliche Hindernisse: abgestellter Zweitwagen, Helfer
function dynBlockiert(x, z) { for (const K of DYN) if (K && (x - K.x) ** 2 + (z - K.z) ** 2 < K.r * K.r) return true; return false; }
function kollidiert(x, z, psi) { const D = FZ_DATEN[F.fz]; for (const [lx, lz] of D.punkte) { const [px, pz] = lokalZuWelt(x, z, psi, lx, lz); if (blockiert(px, pz) || dynBlockiert(px, pz)) return true; } return false; }
let stossT = 0;
function physik(dt) {
  const D = FZ_DATEN[F.fz], W = werkzeug(), arbeitet = F.arbeit && W;
  let vMax = F.richtung > 0 ? D.vMax : D.vR; if (arbeitet) vMax = Math.min(vMax, W.vMax);
  if (F.abtanken) vMax = 0;
  const ziel = F.hebel > 0 ? F.hebel * vMax * F.richtung : 0;
  let a;
  if (F.hebel < -.05) a = -Math.sign(F.v) * Math.min(Math.abs(F.v) / dt, 6.5 * -F.hebel);
  else { const d = ziel - F.v, schneller = Math.abs(ziel) > Math.abs(F.v) && (Math.sign(ziel) === Math.sign(F.v) || Math.abs(F.v) < .05); a = klemm(d / dt, -(schneller ? D.acc : 3.2), schneller ? D.acc : 3.2); }
  if (Math.abs(F.v) > .1 || Math.abs(ziel) > .1) a += -9.81 * Math.sin(F.pitch) * .18 * Math.sign(F.v || ziel);
  F.v += a * dt; if (Math.abs(F.v) < .01 && Math.abs(ziel) < .01) F.v = 0;
  F.lenk = klemm(lenkradWinkel / (Math.PI * 1.25), -1, 1) * D.lenkMax;
  const alt = { x: F.x, z: F.z, psi: F.psi }, warBlockiert = kollidiert(F.x, F.z, F.psi);
  F.psi += F.v * Math.tan(F.lenk) / D.L * dt; F.x += -Math.sin(F.psi) * F.v * dt; F.z += -Math.cos(F.psi) * F.v * dt;
  if (Math.abs(F.x) > GRENZE || Math.abs(F.z) > GRENZE) { Object.assign(F, alt); F.v = 0; F.hebel = Math.min(F.hebel, 0); hinweis('Hier endet Dein Land. Dreh um!'); return; }
  if (!warBlockiert && kollidiert(F.x, F.z, F.psi)) { Object.assign(F, alt); if (Math.abs(F.v) > 1.5 && SP.zeit - stossT > 1) { stossT = SP.zeit; tonStoss(Math.abs(F.v)); F.ruck = Math.min(1, Math.abs(F.v) / 5); } F.v = 0; F.hebel = Math.min(F.hebel, 0); hinweis('Rums! Da ist etwas im Weg. Zurücksetzen (R) und vorbei lenken.'); }
}
function buckel(x, z) { const c = zelleBei(x, z); let a = .03; if (aufWeg(x, z)) a = .012; if (c) a = c.f.zu[c.i] === GEGRUBBERT ? .11 : .06; return (rausch(x * 1.4, z * 1.4) - .5) * a + (rausch(x * .35 + 9, z * .35) - .5) * a * 1.5; }
function federung(dt, t) {
  const D = FZ_DATEN[F.fz], h = (lx, lz) => { const [x, z] = lokalZuWelt(F.x, F.z, F.psi, lx, lz); return hoehe(x, z) + buckel(x, z) * SCHUETTELN; };
  const aL = h(-D.tA, 0), aR = h(D.tA, 0), bL = h(-D.tB, D.zb), bR = h(D.tB, D.zb), hA = (aL + aR) / 2, hB = (bL + bR) / 2;
  const pz = Math.atan((hB - hA) / -D.zb), rz = Math.atan(((aR + bR) - (aL + bL)) / 2 / (D.tA + D.tB)), k = Math.min(1, dt * 12);
  F.pitch += (pz - F.pitch) * k; F.roll += (rz - F.roll) * k; F.y += (hA - F.y) * Math.min(1, dt * 18); if (Math.abs(hA - F.y) > 2) F.y = hA;
  F.ruck = Math.max(0, (F.ruck || 0) - dt * 2);
  const vib = (.0025 + Math.min(.006, Math.abs(F.v) * .0012)) * SCHUETTELN, root = F.fz === 'traktor' ? TRAKTOR : DRESCHER;
  root.position.set(F.x, F.y + Math.sin(t * 37) * vib + Math.sin(t * 23) * vib * .6, F.z); root.rotation.set(F.pitch + Math.sin(t * 9) * (F.ruck || 0) * .03, F.psi, F.roll);
  // Räder drehen, Lenkung zeigen
  const R = F.fz === 'traktor' ? T_RAEDER : D_RAEDER; for (const r of R) r.g.rotation.x -= F.v / r.r * dt;
  for (const st of root.userData.lenk) st.rotation.y = F.fz === 'traktor' ? F.lenk : -F.lenk;
}
function standSetzen(root, s, art) { const D = FZ_DATEN[art], h = (lx, lz) => { const [x, z] = lokalZuWelt(s.x, s.z, s.psi, lx, lz); return hoehe(x, z); }; const hA = (h(-D.tA, 0) + h(D.tA, 0)) / 2, hB = (h(-D.tB, D.zb) + h(D.tB, D.zb)) / 2; root.position.set(s.x, hA, s.z); root.rotation.set(Math.atan((hB - hA) / -D.zb), s.psi, 0); }
function zweitwagenHindernis() { const art = F.fz === 'traktor' ? 'drescher' : 'traktor', s = STAND[art]; const pts = art === 'drescher' ? [[0, -3.6, 3.7], [0, 2.4, 2.6]] : [[0, -1.6, 2.2]]; DYN[0] = null; DYN[1] = null; pts.forEach(([lx, lz, r], i) => { const [x, z] = lokalZuWelt(s.x, s.z, s.psi, lx, lz); DYN[i] = { x, z, r }; }); }

/* ---------- Geräte und Fahrzeugwechsel ---------- */
const PARK_IDX = { grubber: 3, kalk: 5, saat: 7 };
function geraetParken(k) { const g = geraetGruppen[k], p = PARKPLATZ[k]; scene.add(g); g.position.set(p.x, hoehe(p.x, p.z) + .05, p.z - 1.2); g.rotation.set(0, Math.PI, 0); DYN[PARK_IDX[k]] = { x: p.x - 1.6, z: p.z - 2.4, r: 1.6 }; DYN[PARK_IDX[k] + 1] = { x: p.x + 1.6, z: p.z - 2.4, r: 1.6 }; }
function geraetAnhaengen(k) { for (const q of Object.keys(geraetGruppen)) if (q !== k && geraetGruppen[q].parent === HAKEN) geraetParken(q); if (k) { const g = geraetGruppen[k]; HAKEN.add(g); DYN[PARK_IDX[k]] = DYN[PARK_IDX[k] + 1] = null; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); } F.geraet = k; F.arbeit = false; }
function auffuellen(k, still) {
  const G = GERAETE[k]; if (!G.fass) return true; const feld = k === 'kalk' ? 'kalk' : 'saat', fehlt = G.fass - F[feld]; if (fehlt < .01) return true;
  const kosten = fehlt * G.preis; if (SP.geld < kosten) { const geht = Math.max(0, SP.geld / G.preis); F[feld] += geht; SP.geld -= geht * G.preis; if (!still) meldung(`Nicht genug Geld für eine volle Füllung. Ernte und verkauf erst Weizen!`, '#ffb08a'); return false; }
  F[feld] = G.fass; SP.geld -= kosten; if (!still) meldung(`${G.name} aufgefüllt: ${G.fass} t ${k === 'kalk' ? 'Düngekalk' : 'Saatgut'} für ${euro(kosten)}.`, '#c9e04a'); return true;
}
function geraetWaehlen(k) {
  if (F.fz !== 'traktor') fahrzeugWechseln(true);
  geraetAnhaengen(k); halleGemeldet = true; const G = GERAETE[k]; ton(500, .15, 'square', .05); rauschStoss(.3, .3, 900);
  if (G.fass) auffuellen(k, true);
  meldung(`${G.name} angehängt (${G.breite} m breit). ${k === 'kalk' ? `Trichter: ${F.kalk.toFixed(1)} t Düngekalk.` : k === 'saat' ? `Saatkasten: ${F.saat.toFixed(2)} t Weizen.` : ''} Aufs Feld fahren und ARBEIT drücken.`, '#c9e04a', 9);
}
function fahrzeugWechseln(still) {
  STAND[F.fz] = { x: F.x, z: F.z, psi: F.psi }; standSetzen(F.fz === 'traktor' ? TRAKTOR : DRESCHER, STAND[F.fz], F.fz);
  F.fz = F.fz === 'traktor' ? 'drescher' : 'traktor'; const s = STAND[F.fz]; Object.assign(F, { x: s.x, z: s.z, psi: s.psi, v: 0, hebel: 0, arbeit: false, hub: 1, abtanken: false }); F.y = hoehe(F.x, F.z);
  const root = F.fz === 'traktor' ? TRAKTOR : DRESCHER; root.add(KABINE); KABINE.position.copy(KAB_POS[F.fz]); zweitwagenHindernis(); federung(1, 0); vorhang(1); halleGemeldet = true;
  if (!still) meldung(F.fz === 'drescher' ? 'Du sitzt im Mähdrescher. Schneidwerk 7,4 m. Achtung: Er lenkt mit den Hinterrädern! ARBEIT = Schneidwerk runter.' : `Du sitzt im Traktor. Gerät: ${F.geraet ? GERAETE[F.geraet].name : 'keins'}.`, '#c9e04a', 9);
}
function zumHof() { const s = { traktor: { x: 23, z: -32, psi: Math.PI }, drescher: { x: 36.5, z: -30.5, psi: Math.PI } }[F.fz]; const anderer = STAND[F.fz === 'traktor' ? 'drescher' : 'traktor']; if (Math.hypot(anderer.x - s.x, anderer.z - s.z) < 7) { s.x = 2; s.z = 15; s.psi = Math.PI; } Object.assign(F, { x: s.x, z: s.z, psi: s.psi, v: 0, hebel: 0, arbeit: false, hub: 1 }); F.y = hoehe(F.x, F.z); vorhang(1.2); halleGemeldet = true; meldung('Zurück am Hof.', '#c9e04a'); }
function arbeitUmschalten() {
  const W = werkzeug(); if (!W) { meldung('Kein Gerät angehängt. In der Gerätehalle eins holen.'); return; }
  if (!F.arbeit) {
    if (W === GERAETE.kalk && F.kalk <= .001) { meldung('Der Kalkstreuer ist leer. Fahr zum Kalksilo am Hof!', '#ffb08a'); return; }
    if (W === GERAETE.saat && F.saat <= .0001) { meldung('Kein Saatgut mehr. In der Gerätehalle auffüllen!', '#ffb08a'); return; }
    if (W === DRESCH && F.tank >= DRESCH.tank - .01) { meldung('Der Korntank ist voll! Ab zur Getreide-Annahme.', '#ffb08a'); return; }
    F.arbeit = true; ton(300, .25, 'sawtooth', .05, 500); meldung(`${W.name} ${W === DRESCH ? 'eingeschaltet' : 'abgesenkt und an'}. Höchstens ${Math.round(W.vMax * 3.6)} km/h beim Arbeiten.`, '#c9e04a', 5);
  } else { F.arbeit = false; ton(500, .25, 'sawtooth', .05, 300); meldung(`${W.name} ${W === DRESCH ? 'aus' : 'angehoben'}.`, '#ffd21f', 3); }
}

/* ---------- Arbeiten auf dem Feld ---------- */
let arbeitAktiv = 0;
function arbeitTick(dt) {
  const W = werkzeug(); arbeitAktiv = Math.max(0, arbeitAktiv - dt);
  F.hub += klemm((F.arbeit ? 0 : 1) - F.hub, -dt * 1.6, dt * 1.6);
  if (F.fz === 'traktor') { HAKEN.position.y = .5 + F.hub * .45; HAKEN.rotation.x = -F.hub * .06; }
  else schneidwerk.position.y = F.hub * .5;
  if (!W || !F.arbeit || F.hub > .2 || F.v < .25) return;
  const lz = W === DRESCH ? W.arbeitZ : .95 + W.arbeitZ, n = Math.ceil(W.breite), getroffen = new Set(); let neu = 0, ernte = 0, zuFrueh = 0, stoppel = 0;
  for (let k = 0; k < n; k++) { const lx = -W.breite / 2 + (k + .5) * W.breite / n; for (const dz of W === GERAETE.kalk ? [-2, 0, 2] : [0]) { const [x, z] = lokalZuWelt(F.x, F.z, F.psi, lx, lz + dz), c = zelleBei(x, z); if (!c) continue; const key = c.f.i * 1e5 + c.i; if (getroffen.has(key)) continue; getroffen.add(key);
    const s = c.f.zu[c.i]; if (W.op === 'ernten' && s === GESAET) zuFrueh++; if (W.op === 'saeen' && s === STOPPEL) stoppel++;
    const r = bearbeiten(c.f, c.i, W.op); if (r) { neu++; if (W.op === 'ernten') ernte += r; } } }
  if (getroffen.size) arbeitAktiv = .3;
  if (W.op === 'kalken' && neu) { F.kalk -= neu * W.verbrauch; if (F.kalk <= 0) { F.kalk = 0; F.arbeit = false; meldung('Kalkstreuer leer! Fahr zum Kalksilo am Hof (mit dem Kalkstreuer reinfahren und anhalten).', '#ffb08a', 9); } }
  if (W.op === 'saeen' && neu) { F.saat -= neu * W.verbrauch; if (F.saat <= 0) { F.saat = 0; F.arbeit = false; meldung('Saatgut alle! In der Gerätehalle die Sämaschine neu wählen = auffüllen.', '#ffb08a', 9); } }
  if (W.op === 'ernten' && ernte) { F.tank += ernte; SP.ernte += ernte; if (F.tank >= DRESCH.tank) { F.tank = DRESCH.tank; F.arbeit = false; meldung('Korntank voll (9 t)! Fahr zur Getreide-Annahme am Hof und halte dort an.', '#ffb08a', 10); } }
  if (zuFrueh && !neu) hinweis('Der Weizen ist noch nicht reif. Warte oder spul im MENÜ die Zeit vor.');
  if (stoppel && !neu) hinweis('Hier liegen noch Stoppeln. Erst grubbern, dann säen!');
  if (neu) { if (W.op === 'kalken') tipp('kalk', 'Düngekalk hebt den pH-Wert: Saurer Boden wird besser, die Pflanzen nehmen mehr Nährstoffe auf. Mehr Ertrag!'); if (W.op === 'grubbern') tipp('grub', 'Der Grubber lockert den Boden und arbeitet die Stoppeln ein. Danach kalken und säen.'); }
  // Partikel
  if (getroffen.size && W.op === 'kalken') for (let i = 0; i < 6; i++) { const [x, z] = lokalZuWelt(F.x, F.z, F.psi, (Math.random() - .5) * 2, 2.9); const a = Math.random() * Math.PI - Math.PI / 2 + F.psi, sp = 5 + Math.random() * 5; partikel(x, F.y + .9, z, Math.sin(a) * sp * (Math.random() < .5 ? 1 : -1) * .5 - Math.sin(F.psi) * -2, 1 + Math.random(), Math.cos(F.psi) * 3 + (Math.random() - .5) * 3, 0xf6f4ee, 1.6 + Math.random()); }
  else if (getroffen.size && Math.random() < .7) { const [x, z] = lokalZuWelt(F.x, F.z, F.psi, (Math.random() - .5) * W.breite, W === DRESCH ? 6.4 : lz + .6); partikel(x, F.y + (W === DRESCH ? 1.6 : .3), z, (Math.random() - .5), .6 + Math.random(), (Math.random() - .5), W === DRESCH ? 0xd8c070 : W.staub, 1.8); }
}

/* ---------- Hof-Stationen ---------- */
let halleGemeldet = true, annahmeErl = 0;
function stationenTick(dt) {
  const still = Math.abs(F.v) < .4;
  if (inZone(ZONEN.halle)) { if (still && !halleGemeldet && !menuOffen()) { halleGemeldet = true; halleMenu(); } } else halleGemeldet = false;
  // Getreide verkaufen
  if (F.fz === 'drescher' && F.tank > 0 && inZone(ZONEN.annahme) && still) {
    if (!F.abtanken) { F.abtanken = true; F.arbeit = false; annahmeErl = 0; meldung('Abtanken … Der Weizen läuft in die Annahme.', '#c9e04a'); }
    const t = Math.min(F.tank, dt * 1.5), erl = t * DRESCH.preis; F.tank -= t; SP.geld += erl; SP.verkauft += t; annahmeErl += erl; if (Math.random() < .8) partikel(-29 + Math.random(), HOF_Y + 1.5, 13 + Math.random(), 0, -1, 0, 0xe0c060, .9);
    if (F.tank <= 1e-4) { F.tank = 0; F.abtanken = false; meldung(`Verkauft! +${euro(annahmeErl)} (Preis: ${DRESCH.preis} €/t). Kontostand: ${euro(SP.geld)}`, '#c9e04a', 9); ton(1200, .1, 'sine', .08); ton(1600, .15, 'sine', .06); speichern(); }
  } else if (F.abtanken) { F.abtanken = false; if (annahmeErl > 0) meldung(`Abtanken unterbrochen. +${euro(annahmeErl)}`, '#c9e04a'); }
  if (abtankRohr) abtankRohr.rotation.y += klemm((F.abtanken && F.fz === 'drescher' ? -Math.PI / 2 : 0) - abtankRohr.rotation.y, -dt, dt);
  // Kalk nachfüllen
  if (F.fz === 'traktor' && F.geraet === 'kalk' && inZone(ZONEN.kalk) && still && F.kalk < GERAETE.kalk.fass - .01) {
    const t = Math.min(GERAETE.kalk.fass - F.kalk, dt * .8), k = t * GERAETE.kalk.preis; if (SP.geld >= k) { F.kalk += t; SP.geld -= k; if (Math.random() < .6) partikel(36 + (Math.random() - .5), HOF_Y + 3.5, 20 + (Math.random() - .5), 0, -2, 0, 0xf6f4ee, 1.2); if (F.kalk >= GERAETE.kalk.fass - .01) meldung('Kalkstreuer voll: 3 t Düngekalk von Schaefer Kalk. Ab aufs Feld!', '#c9e04a'); } else hinweis('Nicht genug Geld für Düngekalk.');
  }
}

/* ---------- Helfer: arbeitet ein Feld in Bahnen ab ---------- */
const HELFER = { an: false, f: null, op: null, bahn: 0, pos: 0, dir: 1, x: 0, z: 0, psi: 0, lohn: 0, erloes: 0, pause: false, modelle: {} };
function helferModelle() {
  const t = TRAKTOR.clone(true); { const k = gruppe(0, 1.3, -.42, t); box(1.7, .12, 1.65, LACK, 0, 2.1, -.05, k); for (const [x, z] of [[-.85, -.85], [.85, -.85], [-.85, .75], [.85, .75]]) box(.07, 2.05, .07, SCHW, x, 1.05, z, k); box(1.68, 1.9, 1.55, new THREE.MeshLambertMaterial({ color: 0x8fb8d0, transparent: true, opacity: .35 }), 0, 1.05, -.05, k); box(.4, .5, .3, mat(0xe8b894), 0, 1.6, .15, k); }
  const dr = DRESCHER.clone(true); { const k = gruppe(0, 2.4, -1.42, dr); box(1.7, .12, 1.65, LACK, 0, 2.1, -.05, k); box(1.68, 1.9, 1.55, new THREE.MeshLambertMaterial({ color: 0x8fb8d0, transparent: true, opacity: .35 }), 0, 1.05, -.05, k); }
  const hk = t.children[TRAKTOR.children.indexOf(HAKEN)]; for (const c of [...hk.children]) hk.remove(c);
  HELFER.modelle = { traktor: t, drescher: dr, haken: hk, grubber: geraetGruppen.grubber.clone(true), saat: geraetGruppen.saat.clone(true) };
  for (const m of [t, dr]) { m.visible = false; scene.add(m); }
}
function helferStart(f) {
  const op = naechsteArbeit(f); if (!op) { meldung(`${f.name}: Gerade gibt es nichts zu tun – der Weizen wächst noch.`, '#ffb08a'); return; }
  if (feldBei(F.x, F.z) === f) { meldung('Du bist selbst gerade auf diesem Feld. Such Dir für den Helfer ein anderes aus.', '#ffb08a'); return; }
  Object.assign(HELFER, { an: true, f, op, bahn: 0, pos: 0, dir: 1, lohn: 0, erloes: 0, pause: false });
  const M = HELFER.modelle; for (const k of ['traktor', 'drescher']) M[k].visible = false; const art = op === 'ernten' ? 'drescher' : 'traktor'; M[art].visible = true; for (const c of [...M.haken.children]) M.haken.remove(c); if (op === 'grubbern') M.haken.add(M.grubber); if (op === 'saeen') M.haken.add(M.saat); HELFER.art = art;
  meldung(`Helfer gestartet: ${f.name} ${{ grubbern: 'grubbern', saeen: 'säen', ernten: 'ernten' }[op]}. Lohn: 20 € pro Minute${op === 'saeen' ? ' plus Saatgut' : ''}${op === 'ernten' ? ', der Weizen wird direkt verkauft' : ''}.`, '#c9e04a', 9);
}
function helferStopp(grund) { if (!HELFER.an) return; HELFER.an = false; HELFER.modelle.traktor.visible = HELFER.modelle.drescher.visible = false; DYN[2] = null; meldung(`${grund || 'Helfer beendet.'} Lohn: ${euro(HELFER.lohn)}${HELFER.erloes ? `, Weizen verkauft: +${euro(HELFER.erloes)}` : ''}.`, '#c9e04a', 9); speichern(); }
function helferTick(dt) {
  if (!HELFER.an) return; const H = HELFER, f = H.f, breite = 3, v = H.op === 'ernten' ? 2.6 : 3.6;
  H.x = f.x0 + (Math.min(H.bahn * breite, f.cols - 1) + Math.min(breite, f.cols - H.bahn * breite) / 2) * ZELLE; H.z = H.dir > 0 ? f.z0 + H.pos : f.z1 - H.pos; H.psi = H.dir > 0 ? Math.PI : 0;
  H.pause = Math.hypot(F.x - H.x, F.z - H.z) < 9; if (!H.pause) { H.pos += v * dt; H.lohn += dt * 20 / 60; SP.geld -= dt * 20 / 60; }
  const r = klemm(Math.floor((H.z - f.z0) / ZELLE), 0, f.rows - 1);
  for (let c = H.bahn * breite; c < Math.min(f.cols, H.bahn * breite + breite); c++) { const i = r * f.cols + c, t = bearbeiten(f, i, H.op); if (t) { if (H.op === 'saeen') SP.geld -= GERAETE.saat.verbrauch * GERAETE.saat.preis; if (H.op === 'ernten') { const e = t * DRESCH.preis; SP.geld += e; H.erloes += e; SP.verkauft += t; SP.ernte += t; } } }
  if (H.pos >= f.rows * ZELLE) { H.pos = 0; H.dir *= -1; H.bahn++; if (H.bahn * breite >= f.cols) { helferStopp(`Helfer fertig mit ${f.name}!`); return; } }
  const m = H.modelle[H.art], D = FZ_DATEN[H.art]; m.position.set(H.x, hoehe(H.x, H.z), H.z); m.rotation.set(0, H.psi, 0); const [ox, oz] = lokalZuWelt(H.x, H.z, H.psi, 0, H.art === 'drescher' ? 1 : -1.5); DYN[2] = { x: ox, z: oz, r: H.art === 'drescher' ? 4 : 3 };
  if (Math.random() < .3) { const [x, z] = lokalZuWelt(H.x, H.z, H.psi, (Math.random() - .5) * 5, H.art === 'drescher' ? 6 : 3); partikel(x, hoehe(x, z) + .5, z, 0, .7, 0, H.art === 'drescher' ? 0xd8c070 : 0x7a5a40, 1.6); }
}

/* ---------- Aufträge ---------- */
const F1 = FELDER[0], st = f => feldStat(f);
const AUFTRAEGE = [
  { text: 'Fahr aus der Halle zu Feld 1 (gleich östlich vom Hof). Auf dem Feld ARBEIT drücken und den Boden grubbern.', ziel: () => feldMitte(F1), fertig: () => st(F1).stoppel < .08 },
  { text: 'Klasse! Fahr in die Gerätehalle und nimm den Kalkstreuer (Menü kommt beim Anhalten in der Halle).', ziel: () => ZONEN.halle, fertig: () => F.fz === 'traktor' && F.geraet === 'kalk' },
  { text: 'Streu Düngekalk von Schaefer Kalk auf Feld 1. Gekalkter Boden bringt mehr Ertrag. Leer? Zum Kalksilo am Hof.', ziel: () => feldMitte(F1), fertig: () => st(F1).kalk > .85 },
  { text: 'Hol in der Gerätehalle die Sämaschine.', ziel: () => ZONEN.halle, fertig: () => F.fz === 'traktor' && F.geraet === 'saat' },
  { text: 'Säe Weizen auf Feld 1.', ziel: () => feldMitte(F1), fertig: () => st(F1).gesaet + st(F1).reif > .9 },
  { text: 'Der Weizen wächst! Warte, oder spul im MENÜ die Zeit vor. Tipp: Feld 2 (Langer Acker, westlich) ist schon erntereif!', ziel: () => null, fertig: () => st(F1).reif > .85 },
  { text: 'Erntezeit! MENÜ → FAHRZEUG WECHSELN, dann mit dem Mähdrescher Feld 1 ernten.', ziel: () => feldMitte(F1), fertig: () => st(F1).reif < .08 && st(F1).gesaet < .08 && SP.ernte > 1 },
  { text: 'Fahr mit dem Mähdrescher zur Getreide-Annahme am Hof (bei den Silos) und halte an. So verkaufst Du den Weizen.', ziel: () => ZONEN.annahme, start: () => { SP.verkaufStart = SP.verkauft; }, fertig: () => SP.verkauft > SP.verkaufStart + .5 && F.tank < .01 },
  { text: 'Geschafft, Du bist Landwirt/-in! Jetzt alle 4 Felder bewirtschaften. Ziel: 10.000 € auf dem Konto. Helfer gibt es im MENÜ.', ziel: () => null, fertig: () => SP.geld >= 10000 },
  { text: 'Stark! Nächstes Ziel: 25.000 €. Kalk nicht vergessen – ungekalkte Felder bringen viel weniger.', ziel: () => null, fertig: () => SP.geld >= 25000 },
  { text: 'Profi! Ziel: 50.000 €.', ziel: () => null, fertig: () => SP.geld >= 50000 },
  { text: 'Unglaublich, 50.000 €! Du hast den Hof im Griff. Spiel einfach weiter.', ziel: () => null, fertig: () => false },
];
let auftragT = 0;
function auftragTick(dt) {
  auftragT -= dt; if (auftragT > 0) return; auftragT = .5;
  const A = AUFTRAEGE[SP.auftrag]; if (A && A.fertig()) { SP.auftrag = Math.min(AUFTRAEGE.length - 1, SP.auftrag + 1); const N = AUFTRAEGE[SP.auftrag]; if (N.start) N.start(); ton(880, .12, 'sine', .08); setTimeout(() => ton(1320, .18, 'sine', .07), 120); meldung('✔ ' + N.text, '#c9e04a', 14); speichern(); }
  const z = AUFTRAEGE[SP.auftrag].ziel(); markierung.visible = !!z && Math.hypot(F.x - z.x, F.z - z.z) > 12; if (z) markierung.position.set(z.x, hoehe(z.x, z.z), z.z);
}
const markierung = gruppe(0, 0, 0, scene); { const k = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 4), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: .9, fog: false })); k.rotation.x = Math.PI; k.position.y = 14; markierung.add(k); markierung.userData.pfeil = k; const s = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: .35, fog: false })); s.position.y = 6; markierung.add(s); }

/* ---------- Zeit vorspulen ---------- */
function zeitVorspulen() {
  vorhang(2.2); SP.woche++; const vorher = FELDER.map(f => feldStat(f).reif); wachsTick(0, .5); for (const f of FELDER) { f.statDirty = true; f.cropDirty = true; }
  const reif = FELDER.filter((f, i) => feldStat(f).reif > .5 && vorher[i] <= .5).map(f => f.name);
  meldung(`Eine Woche später (Woche ${SP.woche}). ${reif.length ? reif.join(', ') + ' ist jetzt erntereif!' : 'Der Weizen ist gewachsen.'}`, '#c9e04a', 9); speichern();
}

/* ---------- Spielstand ---------- */
const SPEICHER = 'kalkhof-v1';
function speichern() {
  try { const d = { sp: { geld: SP.geld, auftrag: SP.auftrag, verkauft: SP.verkauft, verkaufStart: SP.verkaufStart, woche: SP.woche, ernte: SP.ernte, tipps: SP.tipps }, f: { fz: F.fz, geraet: F.geraet, kalk: F.kalk, saat: F.saat, tank: F.tank, x: F.x, z: F.z, psi: F.psi }, stand: STAND,
      felder: FELDER.map(f => { let s = ''; for (let i = 0; i < f.n; i++) s += String.fromCharCode(48 + f.zu[i] * 2 + f.kalk[i], 48 + Math.round(f.wachs[i] * 40)); return s; }) };
    localStorage.setItem(SPEICHER, JSON.stringify(d)); } catch (e) {}
}
function feldStartZustand() {
  for (const f of FELDER) { f.zu.fill(STOPPEL); f.kalk.fill(0); f.wachs.fill(0); }
  const f2 = FELDER[1]; f2.zu.fill(REIF); f2.kalk.fill(1); f2.wachs.fill(1); for (let i = 0; i < f2.n; i++) if (hash(i, 77) < .12 && (i % f2.cols) < 8) f2.kalk[i] = 0;
  const f4 = FELDER[3]; f4.zu.fill(GESAET); f4.kalk.fill(1); f4.wachs.fill(.3);
}
function laden() {
  try { const d = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); if (!d || !d.felder || d.felder.length !== FELDER.length) return false;
    FELDER.forEach((f, k) => { const s = d.felder[k]; if (!s || s.length !== f.n * 2) throw new Error('kaputt'); for (let i = 0; i < f.n; i++) { const a = s.charCodeAt(i * 2) - 48, b = s.charCodeAt(i * 2 + 1) - 48; f.zu[i] = klemm(a >> 1, 0, 3); f.kalk[i] = a & 1; f.wachs[i] = klemm(b / 40, 0, 1); } });
    Object.assign(SP, d.sp); Object.assign(STAND, d.stand || {}); const q = d.f; F.fz = q.fz === 'drescher' ? 'drescher' : 'traktor'; F.geraet = GERAETE[q.geraet] ? q.geraet : null; F.kalk = +q.kalk || 0; F.saat = +q.saat || 0; F.tank = +q.tank || 0;
    if (isFinite(q.x) && isFinite(q.z)) { F.x = q.x; F.z = q.z; F.psi = q.psi || 0; } return true;
  } catch (e) { return false; }
}
function neuesSpiel() { try { localStorage.removeItem(SPEICHER); } catch (e) {} location.reload(); }

/* =========================================================================
   PARTIKEL, VORHANG, ANZEIGEN, MENÜS, HÄNDE, TASTATUR, TON, HAUPTSCHLEIFE
   ========================================================================= */
const PN = 1400, pPos = new Float32Array(PN * 3).fill(-999), pVel = new Float32Array(PN * 3), pLeb = new Float32Array(PN), pCol = new Float32Array(PN * 3); let pI = 0;
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const pPunkte = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 1.1, map: pTex, vertexColors: true, transparent: true, opacity: .6, depthWrite: false })); pPunkte.frustumCulled = false; scene.add(pPunkte);
const pFarbe = new THREE.Color();
function partikel(x, y, z, vx, vy, vz, farbe, leben) { pI = (pI + 1) % PN; pPos.set([x, y, z], pI * 3); pVel.set([vx, vy, vz], pI * 3); pLeb[pI] = leben; pFarbe.setHex(farbe); pCol.set([pFarbe.r, pFarbe.g, pFarbe.b], pI * 3); }
function partikelTick(dt) { for (let i = 0; i < PN; i++) { if (pLeb[i] <= 0) { if (pPos[i * 3 + 1] > -900) pPos[i * 3 + 1] = -999; continue; } pLeb[i] -= dt; const k = i * 3; pVel[k + 1] -= .6 * dt; for (let a = 0; a < 3; a++) { pVel[k + a] *= 1 - dt * .8; pPos[k + a] += pVel[k + a] * dt; } } pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true; }
// Schwarzblende (z. B. beim Fahrzeugwechsel und Vorspulen)
const vorhangMesh = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false })); vorhangMesh.renderOrder = 1000; kamera.add(vorhangMesh);
let vorhangT = 0, vorhangD = 1; function vorhang(d) { vorhangT = vorhangD = d; }

/* ---------- Terminal (Karte, Tempo, Füllstand, Auftrag) ---------- */
const KARTE = { x0: -195, z0: -175, s: .76 }, kx = x => 345 + (x - KARTE.x0) * KARTE.s, kz = z => 64 + (z - KARTE.z0) * KARTE.s;
const karteBg = document.createElement('canvas'); karteBg.width = 320; karteBg.height = 300;
function karteBgMalen() { const g = karteBg.getContext('2d'), ox = -345, oz = -64; g.fillStyle = '#5d7a3e'; g.fillRect(0, 0, 320, 300); g.save(); g.translate(ox, oz); g.strokeStyle = '#b9ae94'; g.lineCap = 'round'; for (const w of [...WEGE, STRASSE]) { g.lineWidth = Math.max(2, w.b * KARTE.s); g.strokeStyle = w === STRASSE ? '#4a4d52' : '#b9ae94'; g.beginPath(); w.p.forEach(([x, z], i) => i ? g.lineTo(kx(x), kz(z)) : g.moveTo(kx(x), kz(z))); g.stroke(); } g.fillStyle = '#a7a397'; g.fillRect(kx(HOF.x0), kz(HOF.z0), (HOF.x1 - HOF.x0) * KARTE.s, (HOF.z1 - HOF.z0) * KARTE.s); g.fillStyle = '#7fae4f'; g.fillRect(kx(WEIDE.x0), kz(WEIDE.z0), (WEIDE.x1 - WEIDE.x0) * KARTE.s, (WEIDE.z1 - WEIDE.z0) * KARTE.s); g.restore(); }
function terminalMalen() {
  const g = terminal.g, w = terminal.w, h = terminal.h, W = werkzeug();
  g.fillStyle = '#0c1912'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4a2b'; g.fillRect(0, 0, w, 48); g.fillStyle = '#fff'; g.font = `22px ${PIXEL}`; g.textAlign = 'left'; g.fillText('KALK-HOF', 14, 34); g.textAlign = 'right'; g.fillStyle = SP.geld < 0 ? '#ff8a7a' : '#ffd21f'; g.fillText(euro(SP.geld), w - 14, 34);
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `64px ${PIXEL}`; g.fillText(kmh(F.v), 16, 128); g.font = `26px ${TEXT}`; g.fillStyle = '#9fb8a6'; g.fillText('km/h', kmh(F.v) > 9 ? 152 : 88, 126);
  const vMax = (F.richtung > 0 ? FZ_DATEN[F.fz].vMax : FZ_DATEN[F.fz].vR), soll = F.hebel > 0 ? Math.round(F.hebel * Math.min(vMax, F.arbeit && W ? W.vMax : 99) * 3.6) : 0;
  g.font = `28px ${TEXT}`; g.fillStyle = F.richtung > 0 ? '#5cff8a' : '#ff7a6a'; g.fillText(F.richtung > 0 ? '▲ VORWÄRTS' : '▼ RÜCKWÄRTS', 16, 166); g.fillStyle = '#cfe0d4'; g.fillText(F.hebel < -.05 ? 'BREMSE' : `Tempomat: ${soll} km/h`, 16, 198);
  g.fillStyle = '#fff'; g.font = `30px ${TEXT}`; g.fillText(F.fz === 'drescher' ? 'Mähdrescher' : `Traktor + ${W ? W.name : 'kein Gerät'}`, 16, 240);
  g.fillStyle = F.arbeit ? (arbeitAktiv > 0 ? '#5cff8a' : '#ffd21f') : '#9fb8a6'; g.fillText(F.arbeit ? (arbeitAktiv > 0 ? '● ARBEITET' : '● BEREIT (aufs Feld!)') : (F.fz === 'drescher' ? '○ Schneidwerk aus' : '○ angehoben'), 16, 272);
  let fl = null; if (F.fz === 'drescher') fl = ['Korntank', F.tank, DRESCH.tank, '#e0c060']; else if (F.geraet === 'kalk') fl = ['Düngekalk', F.kalk, GERAETE.kalk.fass, '#f4f2ec']; else if (F.geraet === 'saat') fl = ['Saatgut', F.saat, GERAETE.saat.fass, '#c8a050'];
  if (fl) { g.fillStyle = '#cfe0d4'; g.font = `26px ${TEXT}`; g.fillText(`${fl[0]}: ${fl[1].toFixed(fl[2] < 2 ? 2 : 1)} / ${fl[2]} t`, 16, 306); g.fillStyle = '#26332b'; g.fillRect(16, 316, 300, 20); g.fillStyle = fl[3]; g.fillRect(16, 316, 300 * klemm(fl[1] / fl[2], 0, 1), 20); }
  const c = feldBei(F.x, F.z, 3); g.fillStyle = '#fff'; g.font = `26px ${TEXT}`; g.fillText(c ? `${c.lang}: ${feldText(c)}` : amHof() ? 'Hof' : 'unterwegs', 16, 370); if (c) { const s = feldStat(c); g.fillStyle = '#9fb8a6'; g.fillText(`Kalk ${Math.round(s.kalk * 100)} % · ${c.n * 4 / 10000 | 0},${Math.round(c.n * 4 / 1000) % 10} ha`, 16, 398); }
  if (HELFER.an) { g.fillStyle = '#70ceec'; g.fillText(`Helfer: ${HELFER.f.name}${HELFER.pause ? ' (wartet)' : ''}`, 16, 426); }
  // Karte
  g.drawImage(karteBg, 345, 64); g.save(); g.beginPath(); g.rect(345, 64, 320, 300); g.clip();
  for (const f of FELDER) g.drawImage(f.cv, kx(f.x0), kz(f.z0), f.cols * ZELLE * KARTE.s, f.rows * ZELLE * KARTE.s);
  for (const f of FELDER) { const s = feldStat(f); if (s.gesaet + s.reif > .3) { g.fillStyle = s.reif > s.gesaet ? 'rgba(240,200,90,.75)' : `rgba(100,170,60,${.3 + s.wachs * .5})`; g.fillRect(kx(f.x0), kz(f.z0), f.cols * ZELLE * KARTE.s, f.rows * ZELLE * KARTE.s); } g.fillStyle = '#fff'; g.font = `18px ${PIXEL}`; g.textAlign = 'center'; g.fillText(f.i + 1, kx((f.x0 + f.x1) / 2), kz((f.z0 + f.z1) / 2) + 8); g.textAlign = 'left'; }
  if (markierung.visible) { g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(kx(markierung.position.x), kz(markierung.position.z), 7 + Math.sin(SP.zeit * 5) * 2, 0, 7); g.fill(); }
  if (HELFER.an) { g.fillStyle = '#70ceec'; g.beginPath(); g.arc(kx(HELFER.x), kz(HELFER.z), 6, 0, 7); g.fill(); }
  const anderer = STAND[F.fz === 'traktor' ? 'drescher' : 'traktor']; g.fillStyle = '#d8e8f0'; g.fillRect(kx(anderer.x) - 4, kz(anderer.z) - 4, 8, 8);
  g.translate(kx(F.x), kz(F.z)); g.rotate(-F.psi); g.fillStyle = '#ff4a2a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.strokeStyle = '#2b5a37'; g.lineWidth = 3; g.strokeRect(345, 64, 320, 300);
  // Auftrag
  g.fillStyle = '#1f4a2b'; g.fillRect(0, h - 96, w, 96); g.fillStyle = '#ffd21f'; g.font = `24px ${TEXT}`; zeilen(g, 'Auftrag: ' + AUFTRAEGE[SP.auftrag].text, w - 28).slice(0, 3).forEach((l, i) => g.fillText(l, 14, h - 66 + i * 27));
  terminal.auf();
}
function kombiMalen() { const g = kombi.g; g.fillStyle = '#0c1210'; g.fillRect(0, 0, kombi.w, kombi.h); g.fillStyle = '#9fffb8'; g.font = `70px ${PIXEL}`; g.textAlign = 'right'; g.fillText(kmh(F.v), 250, 130); g.font = `30px ${PIXEL}`; g.fillStyle = F.richtung > 0 ? '#5cff8a' : '#ff7a6a'; g.textAlign = 'left'; g.fillText(F.richtung > 0 ? 'V' : 'R', 280, 80); g.fillStyle = F.arbeit ? '#ffd21f' : '#445'; g.fillText('▼', 280, 140); g.fillStyle = '#9fb8a6'; g.font = `22px ${PIXEL}`; g.fillText('KM/H', 40, 180); kombi.auf(); }

/* ---------- Menüs: in VR als Tafel in der Kabine, am Bildschirm als Fenster ---------- */
let menuKnoepfe = [], menuGruppe = null, blickZiel = null, blickT = 0;
const ring = new THREE.Mesh(new THREE.RingGeometry(.006, .009, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); ring.position.z = -.5; ring.renderOrder = 999; kamera.add(ring); ring.visible = false;
const menuOffen = () => !!menuGruppe || !$('#menu').hidden;
function menu(titel, zeilenText, knoepfe) {
  menuZu(); if (renderer.xr.isPresenting) { vrMenu(titel, zeilenText, knoepfe); return; }
  const m = $('#menu'); m.hidden = false; $('#menuTitel').textContent = titel; $('#menuText').innerHTML = zeilenText.map(z => `<p>${z}</p>`).join('');
  const b = $('#menuKnoepfe'); b.innerHTML = ''; knoepfe.forEach((k, i) => { const e = document.createElement('button'); e.className = 'k' + (k.farbe ? '' : ' gelb'); if (k.farbe) e.style.background = k.farbe; e.textContent = k.text; e.onclick = () => { ton(1200, .06); menuZu(); k.aktion(); }; b.appendChild(e); if (i === 0) setTimeout(() => e.focus(), 0); });
}
function menuZu() { const m = $('#menu'); if (m) m.hidden = true; vrMenuWeg(); }
function vrMenu(titel, zeilenText, knoepfe) {
  vrMenuWeg(); const g = gruppe(0, 0, 0, KABINE); const p = panel(1.3, 1, 1000); g.add(p.m);
  p.g.fillStyle = '#0c1f14'; p.g.fillRect(0, 0, p.w, p.h); p.g.strokeStyle = '#ffd21f'; p.g.lineWidth = 10; p.g.strokeRect(5, 5, p.w - 10, p.h - 10);
  p.g.fillStyle = '#ffd21f'; p.g.font = `40px ${PIXEL}`; p.g.textAlign = 'center'; p.g.fillText(titel, p.w / 2, 72); p.g.fillStyle = '#fff'; p.g.font = `31px ${TEXT}`; let y = 128; for (const z of zeilenText) for (const l of zeilen(p.g, z.replace(/<[^>]+>/g, ''), p.w - 80)) { if (y > 330) break; p.g.fillText(l, p.w / 2, y); y += 38; } p.auf();
  const n = knoepfe.length, zwei = n > 2;
  menuKnoepfe = knoepfe.map((k, i) => { const b = panel(.56, .13, 440); b.g.fillStyle = k.farbe || '#ffd21f'; b.g.fillRect(0, 0, b.w, b.h); b.g.fillStyle = '#1d1d1b'; b.g.font = `${k.text.length > 14 ? 22 : 27}px ${PIXEL}`; b.g.textAlign = 'center'; b.g.textBaseline = 'middle'; b.g.fillText(k.text, b.w / 2, b.h / 2 + 2); b.auf();
    const reihe = zwei ? Math.floor(i / 2) : 0, spalte = zwei ? i % 2 : i, nr = zwei ? Math.min(2, n - reihe * 2) : n; b.m.position.set((spalte - (nr - 1) / 2) * .62, zwei ? .0 - reihe * .16 : -.2, .01); b.m.userData.aktion = k.aktion; g.add(b.m); return b.m; });
  g.position.set(AUGE.x, AUGE.y + .02, AUGE.z - .52); g.scale.setScalar(.42); g.traverse(o => { if (o.material) { o.material.depthTest = false; o.renderOrder = menuKnoepfe.includes(o) ? 22 : 20; } }); menuGruppe = g; ring.visible = true;
}
function vrMenuWeg() { if (menuGruppe) KABINE.remove(menuGruppe); menuGruppe = null; menuKnoepfe = []; ring.visible = false; blickZiel = null; for (const Z of zeiger) { Z.lin.visible = Z.pkt.visible = false; Z.ziel = null; } }
const ray = new THREE.Raycaster();
function blickTick(dt) {
  if (!menuKnoepfe.length || !renderer.xr.isPresenting) return;
  for (const H of haende) for (const n of SCHLAG_GELENKE) { const q = gelenk(H, n); if (!q) continue; for (const k of menuKnoepfe) { const l = k.worldToLocal(q.clone()); if (Math.abs(l.x) < .3 && Math.abs(l.y) < .075 && l.z < .14 && l.z > -.1) { menuDruck(k); return; } } }
  const xc = renderer.xr.getCamera(), p = new THREE.Vector3(), q = new THREE.Quaternion(); xc.getWorldPosition(p); xc.getWorldQuaternion(q);
  const hover = zeigerTick(); ray.set(p, new THREE.Vector3(0, 0, -1).applyQuaternion(q)); const h = ray.intersectObjects(menuKnoepfe)[0], z = h ? h.object : null;
  menuKnoepfe.forEach(k => k.scale.setScalar(k === z || k === hover ? 1.08 : 1));
  if (z !== blickZiel) { blickZiel = z; blickT = 0; }
  if (z) { blickT += dt; ring.scale.setScalar(1 + blickT * 2); if (blickT > .9) menuDruck(z); } else ring.scale.setScalar(1);
}
const zeiger = [0, 1].map(i => {
  const c = renderer.xr.getController(i); rig.add(c);
  const lin = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0x70ceec, transparent: true, opacity: .85, depthTest: false })); lin.renderOrder = 30; lin.visible = false; c.add(lin);
  const pkt = new THREE.Mesh(new THREE.SphereGeometry(.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); pkt.renderOrder = 31; pkt.visible = false; scene.add(pkt);
  const Z = { c, lin, pkt, an: false, ziel: null }; c.addEventListener('connected', () => { Z.an = true; }); c.addEventListener('disconnected', () => { Z.an = false; Z.lin.visible = Z.pkt.visible = false; });
  c.addEventListener('select', () => { const k = Z.ziel || blickZiel || (menuKnoepfe.length === 1 ? menuKnoepfe[0] : null); if (k && menuKnoepfe.includes(k)) menuDruck(k); });
  return Z;
});
const zRay = new THREE.Raycaster(), zPos = new THREE.Vector3(), zRicht = new THREE.Vector3(), zQ = new THREE.Quaternion();
function zeigerTick() { let hover = null; for (const Z of zeiger) { Z.ziel = null; if (!menuKnoepfe.length || !Z.an) { Z.lin.visible = Z.pkt.visible = false; continue; } Z.c.getWorldPosition(zPos); Z.c.getWorldQuaternion(zQ); zRicht.set(0, 0, -1).applyQuaternion(zQ); zRay.set(zPos, zRicht); const h = zRay.intersectObjects([...menuKnoepfe, menuGruppe.children[0]])[0]; Z.lin.visible = true; Z.lin.scale.z = h ? h.distance / rig.scale.z : 1.2; if (h) { Z.pkt.visible = true; Z.pkt.position.copy(h.point); if (menuKnoepfe.includes(h.object)) { Z.ziel = h.object; hover = h.object; } } else Z.pkt.visible = false; Z.lin.material.color.setHex(Z.ziel ? 0xffd21f : 0x70ceec); } return hover; }
function menuDruck(k) { const a = k.userData.aktion; vrMenuWeg(); ton(1200, .08); ton(1600, .06); a(); }

const WEITER = { text: 'WEITER', farbe: '#70ceec', aktion: () => {} };
function hauptMenu() {
  const fz = F.fz === 'traktor' ? 'MÄHDRESCHER' : 'TRAKTOR', k = [{ text: 'FAHRZEUG: ' + fz, aktion: () => fahrzeugWechseln() }, { text: 'HELFER', aktion: helferMenu }, { text: 'ZEIT VORSPULEN', aktion: zeitVorspulen }];
  if (amHof()) k.push({ text: 'GERÄTEHALLE', aktion: halleMenu }); else k.push({ text: 'ZUM HOF', aktion: zumHof });
  k.push(WEITER);
  menu('KALK-HOF', [`Konto: ${euro(SP.geld)} · Woche ${SP.woche} · geerntet: ${SP.ernte.toFixed(1)} t`, FELDER.map(f => `${f.i + 1}: ${feldText(f)}`).join(' · '), 'Auftrag: ' + AUFTRAEGE[SP.auftrag].text], k);
}
function halleMenu() {
  const k = [{ text: 'GRUBBER', aktion: () => geraetWaehlen('grubber') }, { text: 'KALKSTREUER', aktion: () => geraetWaehlen('kalk') }, { text: 'SÄMASCHINE', aktion: () => geraetWaehlen('saat') }, { text: F.fz === 'traktor' ? 'MÄHDRESCHER' : 'TRAKTOR', aktion: () => fahrzeugWechseln() }, WEITER];
  menu('GERÄTEHALLE', ['Grubber: Boden lockern (6 m) · Kalkstreuer: Düngekalk von Schaefer Kalk (15 m) · Sämaschine: Weizen säen (6 m)', `Füllungen kosten Geld (Kalk ${GERAETE.kalk.preis} €/t, Saatgut ${GERAETE.saat.preis} €/t). Konto: ${euro(SP.geld)}`], k);
}
function helferMenu() {
  if (HELFER.an) { menu('HELFER', [`Dein Helfer ist auf ${HELFER.f.lang}.`, `Lohn bisher: ${euro(HELFER.lohn)}${HELFER.erloes ? ` · Verkauf: +${euro(HELFER.erloes)}` : ''}`], [{ text: 'HELFER STOPPEN', farbe: '#ff8a7a', aktion: () => helferStopp() }, WEITER]); return; }
  const name = { grubbern: 'GRUBBERN', saeen: 'SÄEN', ernten: 'ERNTEN' };
  menu('HELFER ANHEUERN', ['Ein Helfer erledigt den nächsten Arbeitsschritt auf einem Feld (grubbern, säen oder ernten). Lohn: 20 €/Minute.', 'Kalken machst Du selbst – das lohnt sich!'], [...FELDER.map(f => { const op = naechsteArbeit(f); return { text: `${f.name}: ${op ? name[op] : '—'}`, farbe: op ? '#ffd21f' : '#8a9096', aktion: () => helferStart(f) }; }), WEITER]);
}

/* ---------- Hände (Handtracking): Lenkrad, Fahrhebel, Taster ---------- */
const haende = [0, 1].map(i => { const h = renderer.xr.getHand(i); rig.add(h); return { h, greift: false, ziel: null, a0: 0, z0: 0, h0: 0 }; });
const GELENKE = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', 'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip', 'middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip', 'ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip', 'pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'];
const handMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.009, 8, 6), mat(0xe8b894), 50); handMesh.frustumCulled = false; scene.add(handMesh);
const KNOCHEN = []; for (const f of ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']) { const kette = f === 'thumb' ? ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'] : ['wrist', `${f}-metacarpal`, `${f}-phalanx-proximal`, `${f}-phalanx-intermediate`, `${f}-phalanx-distal`, `${f}-tip`]; for (let i = 0; i < kette.length - 1; i++) KNOCHEN.push([kette[i], kette[i + 1]]); }
const knochenGeo = new THREE.CylinderGeometry(1, 1, 1, 6); knochenGeo.translate(0, .5, 0); const knochenMesh = new THREE.InstancedMesh(knochenGeo, mat(0xe8b894), KNOCHEN.length * 2); knochenMesh.frustumCulled = false; scene.add(knochenMesh);
const handGruen = new THREE.Color(0x4a7a3a), handHaut = new THREE.Color(0xe8b894);
function gelenk(H, n) { const j = H.h.joints && H.h.joints[n]; return j && j.visible !== false ? j.getWorldPosition(new THREE.Vector3()) : null; }
const SCHLAG_GELENKE = ['index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip', 'thumb-tip', 'middle-finger-metacarpal', 'index-finger-phalanx-proximal', 'middle-finger-phalanx-proximal'];
function handGeschlossen(H) { const d = gelenk(H, 'thumb-tip'), z = gelenk(H, 'index-finger-tip'), m = gelenk(H, 'middle-finger-tip'), w = gelenk(H, 'wrist'); if (!d || !z || !w) return false; return d.distanceTo(z) < .03 || (m && m.distanceTo(w) < .1); }
function handPunkt(H) { const a = gelenk(H, 'index-finger-metacarpal'), b = gelenk(H, 'middle-finger-phalanx-proximal'); return a && b ? a.add(b).multiplyScalar(.5) : null; }
function winkelImRad(p) { const l = LENKSAEULE.worldToLocal(p.clone()); return { a: Math.atan2(l.z, l.x), r: Math.hypot(l.x, l.z), y: l.y }; }
let hebelGegriffen = false;
function haendeTick(dt) {
  const deltas = []; hebelGegriffen = false;
  for (const H of haende) {
    const zu = handGeschlossen(H), p = handPunkt(H); if (!p) { H.greift = false; continue; }
    if (!H.greift && zu && !menuKnoepfe.length) { const w = winkelImRad(p), knauf = hebelKnauf.getWorldPosition(new THREE.Vector3());
      if (Math.abs(w.r - .2) < .1 && Math.abs(w.y) < .12) { H.greift = true; H.ziel = 'rad'; H.a0 = w.a; ton(300, .03); }
      else if (p.distanceTo(knauf) < .13) { H.greift = true; H.ziel = 'hebel'; H.z0 = HEBEL_DREH.worldToLocal(p.clone()).z; H.h0 = Math.max(0, F.hebel); ton(300, .03); } }
    else if (H.greift && !zu) H.greift = false;
    if (H.greift && H.ziel === 'rad') { const w = winkelImRad(p); let d = w.a - H.a0; d = Math.atan2(Math.sin(d), Math.cos(d)); deltas.push(-d); H.a0 = w.a; }
    if (H.greift && H.ziel === 'hebel') { const z = HEBEL_DREH.worldToLocal(p.clone()).z; F.hebel = klemm(H.h0 - (z - H.z0) / .09, -1, 1); hebelGegriffen = true; }
    if (!H.greift) for (const t of TASTER) { let drin = false; for (const n of SCHLAG_GELENKE) { const q = gelenk(H, n); if (!q) continue; const l = t.k.worldToLocal(q.clone()); if (Math.abs(l.x) < .06 && Math.abs(l.z) < .075 && l.y < .07 && l.y > -.06) { drin = true; break; } } const key = 'drin' + H.h.id; if (drin && !t[key] && SP.zeit - (t.zuletzt || -9) > .5) { t.zuletzt = SP.zeit; tasterDruck(t.name); } t[key] = drin; }
  }
  if (deltas.length) lenkradWinkel += deltas.reduce((a, b) => a + b, 0) / deltas.length;
  lenkradWinkel = klemm(lenkradWinkel, -Math.PI * 2.5, Math.PI * 2.5);
}
function haendeMalen() {
  let i = 0, j = 0; const o = new THREE.Object3D(), Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  if (renderer.xr.isPresenting) for (const H of haende) { for (const n of GELENKE) { const p = gelenk(H, n); if (!p || i >= 50) continue; o.position.copy(p); o.quaternion.identity(); o.scale.setScalar(n.endsWith('tip') ? .9 : 1.1); o.updateMatrix(); handMesh.setMatrixAt(i, o.matrix); handMesh.setColorAt(i, H.greift ? handGruen : handHaut); i++; }
    for (const [a, b] of KNOCHEN) { const p = gelenk(H, a), q = gelenk(H, b); if (!p || !q) continue; d.subVectors(q, p); const l = d.length(); if (l < 1e-4) continue; o.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); o.position.copy(p); const dick = a === 'wrist' ? .011 : .0085; o.scale.set(dick, l, dick); o.updateMatrix(); knochenMesh.setMatrixAt(j, o.matrix); knochenMesh.setColorAt(j, H.greift ? handGruen : handHaut); j++; } }
  handMesh.count = i; knochenMesh.count = j; handMesh.instanceMatrix.needsUpdate = knochenMesh.instanceMatrix.needsUpdate = true; if (handMesh.instanceColor) handMesh.instanceColor.needsUpdate = true; if (knochenMesh.instanceColor) knochenMesh.instanceColor.needsUpdate = true;
}
function richtungSetzen(r) { if (F.richtung === r) return; F.richtung = r; ton(r > 0 ? 900 : 600, .06); meldung(r > 0 ? 'Vorwärts.' : 'Rückwärts. Schau nach hinten!', '#ffd21f', 3); }
function tasterDruck(n) {
  const t = TASTER.find(x => x.name === n); if (t) { t.k.position.y = -.012; setTimeout(() => t.k.position.y = 0, 160); } ton(700, .04); if (!SP.aktiv) return;
  if (n === 'V') richtungSetzen(1); if (n === 'R') richtungSetzen(-1); if (n === 'ARBEIT') arbeitUmschalten(); if (n === 'STOPP') { F.hebel = -1; meldung('Stopp.', '#ffd21f', 2); }
  if (n === 'HUPE') F.hupe = .5; if (n === 'MENU') { if (menuOffen()) menuZu(); else hauptMenu(); } if (n === 'SITZ') { sitzEinstellen(); meldung('Sitz eingestellt.'); } if (n === 'LICHT') lichtUmschalten();
}
// Arbeitsscheinwerfer
const LICHTER = []; for (const [x, z, ry] of [[-.6, -.85, 0], [.6, -.85, 0], [0, .75, Math.PI]]) { const L = new THREE.SpotLight(0xfff2d8, 0, 60, .6, .5, 1.3); L.position.set(x, 2.15, z); L.target.position.set(x * 3, -3, z + (ry ? 18 : -18)); KABINE.add(L, L.target); L.visible = false; LICHTER.push(L); }
let LICHT_AN = false; function lichtUmschalten() { LICHT_AN = !LICHT_AN; for (const L of LICHTER) { L.visible = LICHT_AN; L.intensity = LICHT_AN ? 120 : 0; } const t = TASTER.find(x => x.name === 'LICHT'); if (t) t.k.material.emissive = new THREE.Color(LICHT_AN ? 0x666600 : 0); ton(LICHT_AN ? 1500 : 1000, .04, 'square', .03); }

/* ---------- Tastatur, Maus, Touch ---------- */
const tasten = {};
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); if (!tasten[k]) einmal(k); tasten[k] = true; });
addEventListener('keyup', e => { tasten[e.key.toLowerCase()] = false; });
function einmal(k) {
  if (!SP.aktiv) return; if (k === 'escape') { if (menuOffen()) menuZu(); else hauptMenu(); return; } if (menuOffen() && k !== 'm') return;
  if (k === 'e') arbeitUmschalten(); if (k === 'm') { if (menuOffen()) menuZu(); else hauptMenu(); } if (k === 'v') richtungSetzen(1); if (k === 'r') richtungSetzen(-1); if (k === 'h') F.hupe = .5; if (k === 'c') ansichtWechseln(); if (k === 'l') lichtUmschalten(); if (k === 'f') fahrzeugWechseln(); if (k === 'g' && amHof()) halleMenu();
}
let blick = { yaw: 0, pitch: -.15 }, ziehen = null;
renderer.domElement.addEventListener('pointerdown', e => { ziehen = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { ziehen = null; });
addEventListener('pointermove', e => { if (!ziehen || renderer.xr.isPresenting) return; blick.yaw -= (e.clientX - ziehen.x) * .004; blick.pitch = klemm(blick.pitch - (e.clientY - ziehen.y) * .004, -1.2, .7); ziehen = { x: e.clientX, y: e.clientY }; });
const touchKnopf = {}; document.querySelectorAll('[data-t]').forEach(b => { const k = b.dataset.t; b.addEventListener('pointerdown', e => { e.stopPropagation(); touchKnopf[k] = true; if (k === 'arbeit') einmal('e'); if (k === 'menu') einmal('m'); if (k === 'vor') einmal('v'); if (k === 'rueck') einmal('r'); if (k === 'cam') einmal('c'); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { touchKnopf[k] = false; }); });
function eingabe(dt) {
  if (window.__auto) { const a = window.__auto(F); lenkradWinkel = a.lenk; F.hebel = a.hebel; return; }
  if (renderer.xr.isPresenting) { haendeTick(dt); if (!hebelGegriffen && F.hebel < 0) F.hebel = Math.min(0, F.hebel + dt * 2.5); return; }
  if (menuOffen()) return;
  const links = tasten.a || tasten.arrowleft || touchKnopf.l, rechts = tasten.d || tasten.arrowright || touchKnopf.r;
  if (links) lenkradWinkel += 4 * dt; if (rechts) lenkradWinkel -= 4 * dt; if (!links && !rechts) lenkradWinkel *= Math.pow(.2, dt);
  lenkradWinkel = klemm(lenkradWinkel, -Math.PI * 2.5, Math.PI * 2.5);
  const gas = tasten.w || tasten.arrowup || touchKnopf.plus, brems = tasten.s || tasten.arrowdown || touchKnopf.minus, stopp = tasten[' '] || touchKnopf.stopp;
  if (stopp) F.hebel = -1; else if (gas) F.hebel = Math.min(1, Math.max(0, F.hebel) + dt * .55); else if (brems) F.hebel = F.hebel > .02 ? Math.max(0, F.hebel - dt * .8) : Math.max(-1, F.hebel - dt * 2); else if (F.hebel < 0) F.hebel = Math.min(0, F.hebel + dt * 3);
}
let ANSICHT = 0; const ansichtPos = new THREE.Vector3(0, 1e5, 0), ansichtZiel = new THREE.Vector3();
function ansichtWechseln() { if (renderer.xr.isPresenting) return; ANSICHT = (ANSICHT + 1) % 3; ansichtPos.set(0, 1e5, 0); meldung(['Ansicht: Kabine (Maus ziehen = umsehen)', 'Ansicht: hinter dem Fahrzeug', 'Ansicht: von schräg oben'][ANSICHT], '#9fe8ff', 3); }
addEventListener('wheel', e => { if (renderer.xr.isPresenting || ANSICHT) return; kamera.fov = klemm(kamera.fov + Math.sign(e.deltaY) * 4, 45, 95); kamera.updateProjectionMatrix(); }, { passive: true });

/* ---------- Ton: Diesel, Arbeitsgeräusch, Vögel, Hupe ---------- */
let AC = null, motorOsc = [], motorG = null, motorF = null, arbeitG = null, arbeitF = null, hupeG = null, windG = null, vogelT = 3, pieperT = 0;
function tonStart() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); const master = AC.createGain(); master.gain.value = .9; master.connect(AC.destination);
    motorG = AC.createGain(); motorG.gain.value = 0; motorF = AC.createBiquadFilter(); motorF.type = 'lowpass'; motorF.frequency.value = 400; motorF.Q.value = 2; motorF.connect(motorG).connect(master);
    for (const [typ, mul, vol] of [['sawtooth', 1, .5], ['square', .5, .35], ['sawtooth', 2.01, .15]]) { const o = AC.createOscillator(); o.type = typ; const g = AC.createGain(); g.gain.value = vol; o.connect(g).connect(motorF); o.start(); motorOsc.push({ o, mul }); }
    const len = AC.sampleRate * 2, b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = Math.random() * 2 - 1;
    const q = AC.createBufferSource(); q.buffer = b; q.loop = true; arbeitF = AC.createBiquadFilter(); arbeitF.type = 'bandpass'; arbeitF.frequency.value = 500; arbeitF.Q.value = .7; arbeitG = AC.createGain(); arbeitG.gain.value = 0; q.connect(arbeitF).connect(arbeitG).connect(master); q.start();
    const ws = AC.createBufferSource(); ws.buffer = b; ws.loop = true; const wf = AC.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 350; windG = AC.createGain(); windG.gain.value = .04; ws.connect(wf).connect(windG).connect(master); ws.start();
    hupeG = AC.createGain(); hupeG.gain.value = 0; hupeG.connect(master); for (const f of [370, 466]) { const o = AC.createOscillator(); o.type = 'square'; o.frequency.value = f; const g = AC.createGain(); g.gain.value = .08; o.connect(g).connect(hupeG); o.start(); }
  } catch (e) {}
}
function ton(f, d = .08, typ = 'square', vol = .05, gleit) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = typ; o.frequency.setValueAtTime(f, t); if (gleit) o.frequency.exponentialRampToValueAtTime(gleit, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
function rauschStoss(d, vol, f) { if (!AC) return; const len = AC.sampleRate * d, b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5); const s = AC.createBufferSource(); s.buffer = b; const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; const g = AC.createGain(); g.gain.value = vol; s.connect(fl).connect(g).connect(AC.destination); s.start(); }
const tonStoss = w => { rauschStoss(.4, Math.min(.8, w * .12), 500); ton(70, .3, 'sine', Math.min(.4, w * .06), 40); };
function vogel() { if (!AC) return; const t = AC.currentTime, n = 2 + Math.floor(Math.random() * 4), f0 = 2400 + Math.random() * 1800; for (let i = 0; i < n; i++) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t + i * .13); o.frequency.exponentialRampToValueAtTime(f0 * (1.3 + Math.random() * .4), t + i * .13 + .08); g.gain.setValueAtTime(0, t + i * .13); g.gain.linearRampToValueAtTime(.025, t + i * .13 + .02); g.gain.linearRampToValueAtTime(0, t + i * .13 + .1); o.connect(g).connect(AC.destination); o.start(t + i * .13); o.stop(t + i * .13 + .12); } }
function tonTick(dt) {
  if (!AC || !motorG) return; const t = AC.currentTime, W = werkzeug(), last = F.arbeit && arbeitAktiv > 0 ? 1 : 0, dresch = F.fz === 'drescher';
  F.drehzahl += ((dresch && F.arbeit ? 1900 : 800) + Math.abs(F.v) * 95 + Math.max(0, F.hebel) * 500 + last * 300 - F.drehzahl) * Math.min(1, dt * 3);
  for (const m of motorOsc) m.o.frequency.setTargetAtTime(F.drehzahl / 60 * (dresch ? 2.4 : 3) * m.mul, t, .05);
  motorG.gain.setTargetAtTime(SP.aktiv ? .09 + Math.max(0, F.hebel) * .08 + last * .06 : 0, t, .1); motorF.frequency.setTargetAtTime(220 + F.drehzahl * .3 + last * 300, t, .1);
  const ag = !SP.aktiv ? 0 : F.abtanken ? .25 : dresch && F.arbeit ? .22 + last * .12 : last ? (W === GERAETE.kalk ? .18 : .2) : 0; arbeitG.gain.setTargetAtTime(ag, t, .15); arbeitF.frequency.setTargetAtTime(F.abtanken ? 1400 : dresch ? 900 : W === GERAETE.kalk ? 2400 : 320, t, .2);
  windG.gain.setTargetAtTime(.03 + Math.min(.06, Math.abs(F.v) * .005), t, .3);
  hupeG.gain.setTargetAtTime(F.hupe > 0 ? .6 : 0, t, .02); F.hupe = Math.max(0, F.hupe - dt);
  vogelT -= dt; if (vogelT < 0) { vogelT = 2 + Math.random() * 6; vogel(); }
  if (dresch && F.v < -.2) { pieperT -= dt; if (pieperT <= 0) { pieperT = 1; ton(1050, .4, 'square', .04); } }
}

/* ---------- Grafikstufe ---------- */
let QUALI = 'normal';
function qualitaetSetzen(q, vr) {
  if (q === 'auto') q = vr ? 'normal' : 'hoch'; QUALI = q; sonne.castShadow = q === 'hoch';
  if (baumKronen) { const k = q === 'schnell' ? .45 : q === 'normal' ? .7 : 1; baumKronen.count = baumStaemme.count = Math.floor(baumKronen.userData.max * k); tannen.count = Math.floor(tannen.userData.max * k); }
  if (GRAS) GRAS.count = Math.floor(GRAS.userData.max * (q === 'schnell' ? 0 : q === 'normal' ? .45 : 1));
  renderer.setPixelRatio(q === 'schnell' ? 1 : Math.min(2, devicePixelRatio));
  try { renderer.xr.setFramebufferScaleFactor(q === 'schnell' ? .85 : q === 'hoch' ? 1.15 : 1); } catch (e) {}
  try { renderer.xr.setFoveation(q === 'schnell' ? 1 : q === 'normal' ? .7 : .35); } catch (e) {}
  scene.fog.near = q === 'schnell' ? 260 : 380; scene.fog.far = q === 'schnell' ? 1500 : 2300;
}

/* ---------- Hauptschleife ---------- */
const uhr = new THREE.Clock(); let simZeit = 0, leerlaufT = 0, terminalT = 0, kombiT = 0, speicherT = 20;
const kamW = new THREE.Vector3();
function schritt(dtFest, ohneBild) {
  const dt = dtFest || Math.min(.05, uhr.getDelta());
  if (!dtFest && !renderer.xr.isPresenting && !$('#start').hidden) { leerlaufT += dt; if (leerlaufT < 1.5) return; leerlaufT = 0; }
  simZeit += dt; const t = simZeit;
  if (SP.aktiv) { SP.zeit += dt; eingabe(dt); physik(dt); arbeitTick(dt); stationenTick(dt); helferTick(dt); auftragTick(dt); wachsTick(dt); speicherT -= dt; if (speicherT < 0) { speicherT = 20; speichern(); } }
  federung(dt, t); felderHochladen(dt); kueheTick(dt); partikelTick(dt);
  // Welt
  kamera.getWorldPosition(kamW); himmel.position.copy(kamW);
  sonne.position.set(F.x + SONNE_RICHT.x * 250, F.y + SONNE_RICHT.y * 250, F.z + SONNE_RICHT.z * 250); sonne.target.position.set(F.x, F.y, F.z);
  for (const w of wolken) { w.position.x += dt * 4; if (w.position.x > 1800) w.position.x -= 3600; }
  for (const r of rotoren) r.rot.rotation.z += dt * r.s * .9;
  for (const d of dampf) { d.t = (d.t + dt * .04) % 1; d.m.position.set(d.q.x + d.t * 30, d.q.y + d.t * 60, d.q.z); d.m.scale.setScalar(18 + d.t * 50); d.m.material.opacity = .5 * (1 - d.t); }
  if (markierung.visible) { markierung.userData.pfeil.position.y = 14 + Math.sin(t * 3) * 1.2; markierung.userData.pfeil.rotation.y += dt * 2; }
  // Bedienelemente und Geräte bewegen
  LENKRAD.rotation.y = lenkradWinkel; HEBEL.rotation.x = -F.hebel * .4;
  if (haspel) haspel.rotation.x -= dt * (F.fz === 'drescher' && F.arbeit ? 4 : 0);
  for (const s of streuScheiben) s.rotation.y += dt * (F.geraet === 'kalk' && F.arbeit && F.fz === 'traktor' ? 25 : 0);
  tankFuellung.scale.y = Math.max(.01, F.tank / DRESCH.tank); tankFuellung.position.y = 3.35 + tankFuellung.scale.y * .5;
  kalkSpiegel.position.y = 1.05 + F.kalk / GERAETE.kalk.fass * 1.05; kalkSpiegel.scale.set(.35 + .65 * F.kalk / GERAETE.kalk.fass, 1, .35 + .65 * F.kalk / GERAETE.kalk.fass); kalkSpiegel.visible = F.kalk > .01;
  saatSpiegel.position.y = 1.05 + F.saat / GERAETE.saat.fass * .8; saatSpiegel.visible = F.saat > .001;
  if (vorhangT > 0) { vorhangT -= dt; vorhangMesh.material.opacity = klemm(vorhangT / vorhangD * 1.6, 0, 1); vorhangMesh.visible = true; } else vorhangMesh.visible = false;
  // Kamera am Bildschirm
  if (!renderer.xr.isPresenting) {
    if (ANSICHT === 0) { kamera.position.copy(AUGE); kamera.rotation.set(blick.pitch, blick.yaw, 0, 'YXZ'); }
    else { const vx = -Math.sin(F.psi), vz = -Math.cos(F.psi), ab = ANSICHT === 1 ? 17 : 30, ho = ANSICHT === 1 ? 7 : 20; let ab2 = ab; for (let d = 6; d <= ab; d += 1) if (blockiert(F.x - vx * d, F.z - vz * d)) { ab2 = Math.max(5, d - 2); break; } ansichtZiel.set(F.x - vx * ab2, F.y + ho * (ab2 < ab ? 1.6 : 1), F.z - vz * ab2); const hb = hoehe(ansichtZiel.x, ansichtZiel.z) + 2; if (ansichtZiel.y < hb) ansichtZiel.y = hb; ansichtPos.lerp(ansichtZiel, Math.min(1, dt * 3)); if (ansichtPos.distanceTo(ansichtZiel) > 60) ansichtPos.copy(ansichtZiel); rig.updateMatrixWorld(true); kamera.position.copy(rig.worldToLocal(ansichtPos.clone())); kamera.updateMatrixWorld(true); kamera.lookAt(F.x + vx * 6, F.y + 1.5, F.z + vz * 6); }
  }
  haendeMalen(); blickTick(dt);
  terminalT -= dt; if (terminalT <= 0) { terminalT = .25; terminalMalen(); } kombiT -= dt; if (kombiT <= 0) { kombiT = .1; kombiMalen(); }
  if (SP.meldT > 0) SP.meldT -= dt; funk.m.visible = SP.meldT > 0 && !menuGruppe && renderer.xr.isPresenting;
  if (ohneBild) return;
  renderer.render(scene, kamera);
}

/* =========================================================================
   START: Welt in Schritten bauen (Ladebalken), Spielstand laden, VR / PC
   ========================================================================= */
let weltFertig = false, geladen = false;
const welt = (async () => {
  const pause = () => new Promise(r => setTimeout(r, 0)), info = t => { const el = $('#ladeInfo'); if (el) el.textContent = t; const l = $('#ladenText2'); if (l) l.textContent = t; };
  geladen = laden(); if (!geladen) feldStartZustand();
  const schritte = [['Gelände', bodenBauen], ['Feldwege', wegeBauen], ['Felder', () => FELDER.forEach(feldBauen)], ['Hof', hofBauen], ['Kühe', kueheBauen], ['Wald und Hecken', baeumePflanzen], ['Wiesen', grasStreuen], ['Kalkwerk am Horizont', fernBauen]];
  for (let i = 0; i < schritte.length; i++) { info(`Der Hof wird gebaut … ${Math.round(i / schritte.length * 100)} % (${schritte[i][0]})`); await pause(); schritte[i][1](); }
  zusammenfassen(HOFGRUPPE);
  zusammenfassen(TRAKTOR, new Set([...TRAKTOR.userData.lenk, ...T_RAEDER.map(r => r.g), HAKEN]));
  zusammenfassen(DRESCHER, new Set([...DRESCHER.userData.lenk, ...D_RAEDER.map(r => r.g), schneidwerk, abtankRohr, tankFuellung]));
  zusammenfassen(schneidwerk, new Set([haspel])); zusammenfassen(haspel); for (const r of [...T_RAEDER, ...D_RAEDER]) zusammenfassen(r.g);
  for (const q of [TRAKTOR, DRESCHER]) q.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
  helferModelle(); karteBgMalen();
  // Fahrzeuge und Geräte hinstellen
  for (const k of Object.keys(geraetGruppen)) geraetParken(k); geraetAnhaengen(F.geraet);
  const aktiv = F.fz; STAND[aktiv] = { x: F.x, z: F.z, psi: F.psi }; for (const art of ['traktor', 'drescher']) standSetzen(art === 'traktor' ? TRAKTOR : DRESCHER, STAND[art], art);
  (aktiv === 'traktor' ? TRAKTOR : DRESCHER).add(KABINE); KABINE.position.copy(KAB_POS[aktiv]); zweitwagenHindernis(); F.y = hoehe(F.x, F.z); federung(1, 0);
  meldung(AUFTRAEGE[SP.auftrag].text, '#ffd21f', 1); terminalMalen(); kombiMalen(); await pause();
  renderer.setAnimationLoop(() => schritt()); weltFertig = true; info('Bereit!');
  if (geladen) { const sb = $('#stand'); if (sb) { sb.hidden = false; sb.textContent = `Spielstand gefunden: ${euro(SP.geld)}, Woche ${SP.woche}, ${SP.ernte.toFixed(1)} t geerntet. Es geht da weiter.`; } }
})();
function losGehts() { SP.aktiv = true; halleGemeldet = inZone(ZONEN.halle); meldung((SP.auftrag === 0 && !geladen ? 'Willkommen auf dem Kalk-Hof! ' : 'Weiter geht’s! ') + AUFTRAEGE[SP.auftrag].text, '#ffd21f', 14); }
async function vrLos(sitzung) {
  try { const s = sitzung || await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
    tonStart(); SCHUETTELN = +$('#schuetteln').value; qualitaetSetzen($('#grafik').value, true); sitzhoeheSetzen();
    if (!weltFertig) { $('#vrInfo').textContent = 'VR läuft – der Hof wird noch gebaut …'; await welt; }
    let raum = 'local-floor'; try { await s.requestReferenceSpace('local-floor'); } catch (e) { raum = 'local'; }
    renderer.xr.setReferenceSpaceType(raum); await renderer.xr.setSession(s);
    s.addEventListener('end', () => { if (window.__vrFrei) window.__vrFrei(); $('#start').hidden = false; SP.aktiv = false; vrMenuWeg(); kamera.position.copy(AUGE); speichern(); });
    $('#start').hidden = true; $('#menu').hidden = true; if (window.__ladenAus) window.__ladenAus();
    setTimeout(() => { sitzEinstellen(); vrMenu('KALK-HOF', ['Willkommen, Landwirt/-in! Lenkrad greifen (Faust), Fahrhebel rechts nach vorn = Tempo (bleibt stehen), zurückziehen = Bremse.', 'Taster: V/R Richtung · ARBEIT Gerät an · STOPP · MENÜ', 'Auftrag: ' + AUFTRAEGE[SP.auftrag].text], [{ text: 'LOS GEHT’S', aktion: losGehts }, { text: 'SITZ ANPASSEN', farbe: '#70ceec', aktion: () => { sitzEinstellen(); losGehts(); } }]); }, 600);
  } catch (e) { $('#vrInfo').textContent = 'VR konnte nicht starten: ' + e.message; if (window.__ladenFehler) window.__ladenFehler('VR konnte nicht starten: ' + e.message); }
}
window.__vrStart = () => vrLos(null);
window.__vrSessionDa = () => vrLos(window.__xrSession);
if (window.__xrSession) window.__vrSessionDa();
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!window.__xrSession) $('#vrInfo').textContent = ok ? 'VR-Brille erkannt. Setz Dich hin und tipp auf „In VR starten“!' : 'Keine VR-Brille erkannt. Du kannst am Bildschirm spielen.'; }).catch(() => {});
else $('#vrInfo').textContent = 'Dieser Browser kann kein WebXR. Am Bildschirm geht es trotzdem.';
async function pcStart() { if (window.__ladenAn) window.__ladenAn('Spiel startet …'); if (!weltFertig) await welt; if (window.__ladenAus) window.__ladenAus(); tonStart(); sitzhoeheSetzen(); SCHUETTELN = +$('#schuetteln').value; qualitaetSetzen($('#grafik').value, false); $('#start').hidden = true; $('#pcHud').hidden = false; if (matchMedia('(pointer:coarse)').matches) $('#touch').hidden = false; losGehts(); }
$('#pcBtn').onclick = pcStart;
{ const b = $('#neuBtn'); let sicher = false; b.onclick = () => { if (!sicher) { sicher = true; b.textContent = 'Wirklich alles löschen? Nochmal tippen!'; setTimeout(() => { sicher = false; b.textContent = 'Neues Spiel (Spielstand löschen)'; }, 4000); return; } neuesSpiel(); }; }
$('#menuZu').onclick = () => menuZu();
addEventListener('pagehide', () => { if (SP.aktiv) speichern(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && SP.aktiv) speichern(); });
window.__hof = { F, SP, FELDER, STAND, HELFER, AUFTRAEGE, schritt, bearbeiten, feldStat, zelleBei, arbeitUmschalten, geraetWaehlen, fahrzeugWechseln, zeitVorspulen, zumHof, helferStart, hauptMenu, halleMenu, helferMenu, speichern, laden, richtungSetzen, hoehe, blockiert,
  get lenk() { return lenkradWinkel; }, set lenk(v) { lenkradWinkel = v; }, dbg: { scene, renderer, THREE, kamera, rig, KABINE, TRAKTOR, DRESCHER, vrMenu, menuKnoepfe: () => menuKnoepfe, blick, qualitaetSetzen, get ansicht() { return ANSICHT; }, set ansicht(v) { ANSICHT = v; } } };
