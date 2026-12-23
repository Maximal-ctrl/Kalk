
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
