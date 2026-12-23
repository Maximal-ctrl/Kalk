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
