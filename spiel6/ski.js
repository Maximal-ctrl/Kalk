/* =========================================================================
   KALKBERG-ABFAHRT · VR-Ski in der Ich-Perspektive
   Lenken: Kopf seitlich lehnen (VR) / A-D, ducken = Tempo, zurücklehnen = Bremse
   Strecke: gewundene Piste mit Slalomtoren, Schanzen, Kristallen, Ziel im Kalkwerk
   ========================================================================= */
import * as THREE from 'three';

const $ = s => document.querySelector(s);
const PIXEL = '"Press Start 2P", monospace', TEXT = '"Jersey 15", system-ui, sans-serif';
const LAENGE = 1600, PISTE = 34, G = 9.81;

/* ---------- Grundgerüst ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const HIMMEL = new THREE.Color(0x8fc8ee); scene.background = HIMMEL; scene.fog = new THREE.Fog(0xcfe6f5, 60, 420);
const kamera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .05, 1500);
const rig = new THREE.Group(); scene.add(rig); rig.add(kamera);
addEventListener('resize', () => { kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
scene.add(new THREE.HemisphereLight(0xdff0ff, 0x8a9aa8, 1.25));
const sonne = new THREE.DirectionalLight(0xfff4e0, 1.6); sonne.position.set(-60, 120, 40); scene.add(sonne);

/* ---------- Zufall / Strecke ---------- */
let rnd = Math.random;
function seed(n) { let x = n >>> 0 || 7; rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
function tagesSeed() { const d = new Date(); return [...`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11); }
let P = { a1: 35, f1: .004, p1: 0, a2: 12, f2: .011, p2: 2, h1: 6, h2: 2.5, ph: 1 };
function streckeWuerfeln() { P = { a1: 22 + rnd() * 22, f1: .003 + rnd() * .0025, p1: rnd() * 6, a2: 6 + rnd() * 10, f2: .009 + rnd() * .006, p2: rnd() * 6, h1: 4 + rnd() * 4, h2: 1.5 + rnd() * 2, ph: rnd() * 6 }; }
function mitte(d) { return Math.sin(d * P.f1 + P.p1) * P.a1 + Math.sin(d * P.f2 + P.p2) * P.a2 - Math.sin(P.p1) * P.a1 - Math.sin(P.p2) * P.a2; }
function grund(d) { const dd = Math.min(d, LAENGE); let y = -dd * .3 + Math.sin(dd * .013 + P.ph) * P.h1 + Math.sin(dd * .031 + 1 + P.ph) * P.h2 - Math.sin(P.ph) * P.h1 - Math.sin(1 + P.ph) * P.h2; if (d > LAENGE) y -= (d - LAENGE) * .03; if (d < 0) y += -d * .25; return y; }
let SCHANZEN = [];
function rampe(x, d) { let h = 0; for (const s of SCHANZEN) { const a = d - (s.d - 9); if (a > 0 && a < 9 && Math.abs(x - mitte(s.d)) < 9) h = Math.max(h, 1.5 * Math.pow(a / 9, 1.6)); } return h; }
function hoehe(x, d) { const off = x - mitte(d); const ao = Math.min(Math.abs(off), 42), fern = Math.max(0, Math.min(1, (Math.abs(off) - 42) / 90)); return grund(d) + Math.pow(ao / (PISTE / 2), 1.9) * 1.9 + fern * (8 + Math.sin(x * .021 + 1) * Math.cos(d * .013) * 14) + Math.sin(x * .29 + d * .17) * .08 + Math.sin(x * .07 - d * .05) * .25; }
const boden = (x, d) => hoehe(x, d) + rampe(x, d);

/* ---------- Texturen ---------- */
function canvasTex(w, h, mal, wdh) { const c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (wdh) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...wdh); } t.anisotropy = 4; return t; }
const schneeTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const v = 225 + Math.random() * 30 | 0; g.fillStyle = `rgb(${v},${v + 2},${Math.min(255, v + 8)})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(190,205,225,.18)'; g.fillRect(x, 0, 2, h); } }, [1, 1]);

/* ---------- Welt bauen ---------- */
const welt = new THREE.Group(); scene.add(welt);
let tore = [], kristalle = [], hindernisse = [], dekoMeshes = [];
const OFFS = [-650, -380, -240, -160, -110, -75, -50, -36, -27, -20, -15, -11, -8, -5, -2.5, 0, 2.5, 5, 8, 11, 15, 20, 27, 36, 50, 75, 110, 160, 240, 380, 650];
function gelaende() {
  const reihen = Math.ceil((LAENGE + 560) / 2.5), sp = OFFS.length, pos = new Float32Array(reihen * sp * 3), farb = new Float32Array(reihen * sp * 3), uv = new Float32Array(reihen * sp * 2), idx = [];
  for (let r = 0; r < reihen; r++) { const d = -60 + r * 2.5, m = mitte(d);
    for (let c = 0; c < sp; c++) { const x = m + OFFS[c], i = r * sp + c, y = hoehe(x, d); pos.set([x, y, -d], i * 3); uv.set([x / 6, d / 6], i * 2);
      const piste = Math.abs(OFFS[c]) <= PISTE / 2, t = piste ? 1 : .95 - Math.min(.06, (Math.abs(OFFS[c]) - PISTE / 2) / 900); farb.set([t * .97, t * .985, t * (piste ? 1 : 1.04)], i * 3); }
  }
  for (let r = 0; r < reihen - 1; r++) for (let c = 0; c < sp - 1; c++) { const a = r * sp + c, b = a + 1, e = a + sp, f = e + 1; idx.push(a, b, e, b, f, e); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(farb, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: schneeTex, vertexColors: true })); welt.add(m); dekoMeshes.push(m);
}
function inst(geo, mat, liste, pro) { const im = new THREE.InstancedMesh(geo, mat, liste.length); const o = new THREE.Object3D(); liste.forEach((l, i) => { pro(o, l); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); welt.add(im); dekoMeshes.push(im); return im; }
function baeume() {
  const L = [];
  for (let d = -40; d < LAENGE + 150; d += 3) for (const s of [-1, 1]) { if (rnd() < .55) continue; const off = s * (PISTE / 2 + 5 + rnd() * 70); const x = mitte(d) + off; L.push({ x, d: d + rnd() * 3, gr: 3 + rnd() * 5 }); }
  // ein paar Bäume als Hindernis nah an der Piste
  for (let d = 120; d < LAENGE - 60; d += 70 + rnd() * 60) { const s = rnd() < .5 ? -1 : 1, x = mitte(d) + s * (PISTE / 2 - 2 - rnd() * 3); if (SCHANZEN.some(j => d > j.d - 15 && d < j.d + 45)) continue; L.push({ x, d, gr: 4 + rnd() * 2, nah: true }); }
  const stamm = new THREE.CylinderGeometry(.18, .25, 1, 6); stamm.translate(0, .5, 0);
  inst(stamm, new THREE.MeshLambertMaterial({ color: 0x5a3a22 }), L, (o, l) => { o.position.set(l.x, hoehe(l.x, l.d) - .2, -l.d); o.scale.set(l.gr / 4, l.gr * .35, l.gr / 4); o.rotation.set(0, 0, 0); });
  for (const [k, f] of [[0, 0x1f4a32], [1, 0x245a3a], [2, 0x2d6a44]]) { const kegel = new THREE.ConeGeometry(1, 1, 7); kegel.translate(0, .5, 0);
    inst(kegel, new THREE.MeshLambertMaterial({ color: f }), L, (o, l) => { const s = l.gr * (1 - k * .25); o.position.set(l.x, hoehe(l.x, l.d) + l.gr * (.3 + k * .32), -l.d); o.scale.set(s * .42, s * .55, s * .42); o.rotation.set(0, l.x, 0); }); }
  const schnee = new THREE.ConeGeometry(1, 1, 7); schnee.translate(0, .5, 0);
  inst(schnee, new THREE.MeshLambertMaterial({ color: 0xffffff }), L, (o, l) => { const s = l.gr * .5; o.position.set(l.x, hoehe(l.x, l.d) + l.gr * .96 + .1, -l.d); o.scale.set(s * .42, s * .4, s * .42); });
  const frei = l => !SCHANZEN.some(j => l.d > j.d - 15 && l.d < j.d + 45 && Math.abs(l.x - mitte(l.d)) < PISTE / 2 + 2);
  L.filter(l => Math.abs(l.x - mitte(l.d)) < PISTE / 2 + 9).filter(frei).forEach(l => hindernisse.push({ x: l.x, d: l.d, r: .7 + l.gr * .06, art: 'baum' }));
}
function felsen() {
  const L = []; for (let d = 200; d < LAENGE - 80; d += 90 + rnd() * 90) { const off = (rnd() - .5) * (PISTE - 8); if (SCHANZEN.some(j => d > j.d - 15 && d < j.d + 45)) continue; L.push({ x: mitte(d) + off, d, r: 1 + rnd() * .8 }); }
  inst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xb8b4aa }), L, (o, l) => { o.position.set(l.x, hoehe(l.x, l.d) + l.r * .3, -l.d); o.scale.set(l.r, l.r * .7, l.r * 1.1); o.rotation.set(l.x, l.d, 0); });
  inst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), L, (o, l) => { o.position.set(l.x, hoehe(l.x, l.d) + l.r * .75, -l.d); o.scale.set(l.r * .8, l.r * .25, l.r * .9); o.rotation.set(0, l.d, 0); });
  L.forEach(l => hindernisse.push({ x: l.x, d: l.d, r: l.r * 1.05, art: 'fels' }));
}
function randstangen() {
  const L = []; for (let d = 0; d < LAENGE; d += 16) for (const s of [-1, 1]) L.push({ x: mitte(d) + s * (PISTE / 2 + .6), d });
  const g1 = new THREE.CylinderGeometry(.04, .04, 1.6, 5); g1.translate(0, .8, 0);
  inst(g1, new THREE.MeshLambertMaterial({ color: 0xff7a1a }), L, (o, l) => { o.position.set(l.x, hoehe(l.x, l.d), -l.d); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); });
  const g2 = new THREE.CylinderGeometry(.045, .045, .35, 5); g2.translate(0, 1.4, 0);
  inst(g2, new THREE.MeshLambertMaterial({ color: 0x1d1d1b }), L, (o, l) => { o.position.set(l.x, hoehe(l.x, l.d), -l.d); });
}
function flaggeTex(farbe) { return canvasTex(64, 64, (g, w, h) => { g.fillStyle = farbe; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, h * .42, w, h * .16); }); }
const torMat = { rot: new THREE.MeshLambertMaterial({ map: flaggeTex('#e2453b'), side: THREE.DoubleSide }), blau: new THREE.MeshLambertMaterial({ map: flaggeTex('#1d5fb0'), side: THREE.DoubleSide }) };
function torBauen() {
  let s = 1;
  for (let d = 70; d < LAENGE - 90; d += 38 + rnd() * 10) {
    if (SCHANZEN.some(j => Math.abs(j.d - d) < 22)) continue;
    s = -s; const gx = mitte(d) + s * (3 + rnd() * 7), farbe = s > 0 ? 'rot' : 'blau', g = new THREE.Group(); welt.add(g);
    for (const k of [-1, 1]) { const px = gx + k * 3.5, y = hoehe(px, d);
      const stange = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.9, 6), new THREE.MeshLambertMaterial({ color: farbe === 'rot' ? 0xe2453b : 0x1d5fb0 })); stange.position.set(px, y + .95, -d); g.add(stange);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(.75, .55), torMat[farbe]); fl.position.set(px - k * .4, y + 1.45, -d); g.add(fl); }
    tore.push({ d, x: gx, g, status: 0 });
  }
}
function kristallBauen() {
  const geo = new THREE.OctahedronGeometry(.32), mat = new THREE.MeshStandardMaterial({ color: 0x9be7ff, emissive: 0x3aa8d8, emissiveIntensity: .7, roughness: .2, metalness: .1 });
  for (let d = 90; d < LAENGE - 60; d += 85 + rnd() * 60) { const off = (rnd() - .5) * (PISTE - 12); for (let k = 0; k < 5; k++) { const dd = d + k * 4, x = mitte(dd) + off + Math.sin(k * .8) * 1.5; const m = new THREE.Mesh(geo, mat); m.position.set(x, hoehe(x, dd) + 1.1, -dd); welt.add(m); kristalle.push({ x, d: dd, m, weg: false }); } }
  for (const s of SCHANZEN) for (let k = 0; k < 3; k++) { const dd = s.d + 10 + k * 5, x = mitte(s.d); const m = new THREE.Mesh(geo, mat); m.position.set(x, hoehe(x, dd) + 3.2 - k * .5, -dd); welt.add(m); kristalle.push({ x, d: dd, m, weg: false }); }
}
function schanzenBauen() {
  for (const s of SCHANZEN) {
    const geo = new THREE.BufferGeometry(), pts = [], idx = [], cx = mitte(s.d), n = 10;
    for (let i = 0; i <= n; i++) { const d = s.d - 9 + i * .9; for (const k of [-9, 9]) { const x = cx + k; pts.push(x, hoehe(x, d) + rampe(cx, d) + .02, -d, x, hoehe(x, d) - .3, -d); } }
    for (let i = 0; i < n; i++) { const a = i * 4; idx.push(a, a + 4, a + 2, a + 2, a + 4, a + 6, a, a + 1, a + 4, a + 1, a + 5, a + 4, a + 2, a + 6, a + 3, a + 3, a + 6, a + 7); }
    const e = n * 4; idx.push(e, e + 2, e + 1, e + 1, e + 2, e + 3);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xf2f6fa, map: schneeTex, side: THREE.DoubleSide })); welt.add(m); dekoMeshes.push(m);
    const kante = new THREE.Mesh(new THREE.BoxGeometry(18, .08, .25), new THREE.MeshLambertMaterial({ color: 0xff7a1a })); kante.position.set(cx, hoehe(cx, s.d) + rampe(cx, s.d - .01) + .05, -s.d); welt.add(kante);
  }
}
function start_und_ziel() {
  // Starthaus
  const sx = mitte(0), sy = hoehe(sx, 0);
  const haus = new THREE.Mesh(new THREE.BoxGeometry(8, 3.5, 4), new THREE.MeshLambertMaterial({ color: 0x0460ad })); haus.position.set(sx, sy + 1.75 + 1, 6); welt.add(haus);
  const dach = new THREE.Mesh(new THREE.BoxGeometry(9, .4, 5), new THREE.MeshLambertMaterial({ color: 0xffffff })); dach.position.set(sx, sy + 4.6, 6); welt.add(dach);
  const startTafel = tafel('START', '#0460ad', 4, 1); startTafel.position.set(sx, sy + 3.4, 3.98); welt.add(startTafel);
  // Zieltor und Kalkwerk
  const zx = mitte(LAENGE), zy = hoehe(zx, LAENGE);
  for (const k of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.6, 6, .6), new THREE.MeshLambertMaterial({ color: 0xe2453b })); p.position.set(zx + k * 11, zy + 3, -LAENGE); welt.add(p); }
  const ziel = tafel('ZIEL · KALKWERK', '#e2453b', 22, 2.2); ziel.position.set(zx, zy + 6.4, -LAENGE); welt.add(ziel);
  const fz = mitte(LAENGE + 120);
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 22, 18), new THREE.MeshLambertMaterial({ color: 0xeceae4 })); s.position.set(fz - 30 + i * 7, hoehe(fz, LAENGE + 150) + 11, -(LAENGE + 150)); welt.add(s); const r = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, .8, 18), new THREE.MeshLambertMaterial({ color: 0x0460ad })); r.position.set(s.position.x, s.position.y + 9, s.position.z); welt.add(r); }
  const halle = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 20), new THREE.MeshLambertMaterial({ color: 0xd4d7da })); halle.position.set(fz + 25, hoehe(fz, LAENGE + 160) + 6, -(LAENGE + 160)); welt.add(halle);
  const ofen = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 34, 14), new THREE.MeshLambertMaterial({ color: 0x9a9488 })); ofen.position.set(fz + 8, hoehe(fz, LAENGE + 175) + 17, -(LAENGE + 175)); welt.add(ofen);
  dampfQuelle = new THREE.Vector3(ofen.position.x, ofen.position.y + 17, ofen.position.z);
  // Berge im Hintergrund
  for (let i = 0; i < 26; i++) { const d = -200 + i * 80, s = (i % 2 ? 1 : -1), x = mitte(Math.max(0, d)) + s * (230 + rnd() * 160), h = 90 + rnd() * 140;
    const b = new THREE.Mesh(new THREE.ConeGeometry(h * .9, h, 8), new THREE.MeshLambertMaterial({ color: 0x8a9aae })); b.position.set(x, grund(Math.max(0, d)) + h / 2 - 30, -d); welt.add(b);
    const k = new THREE.Mesh(new THREE.ConeGeometry(h * .38, h * .42, 8), new THREE.MeshLambertMaterial({ color: 0xffffff })); k.position.set(x, b.position.y + h * .29 + .5, -d); welt.add(k); }
}
let dampfQuelle = null;
function tafel(text, farbe, b, h) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / b); const g = c.getContext('2d'); g.fillStyle = farbe; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = `${Math.round(c.height * .42)}px ${PIXEL}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); }
function weltBauen(s) {
  for (const o of [...welt.children]) { welt.remove(o); o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); }
  tore = []; kristalle = []; hindernisse = []; dekoMeshes = [];
  seed(s); streckeWuerfeln(); SCHANZEN = [380, 820, 1230].map(d => ({ d: d + (rnd() - .5) * 60 }));
  gelaende(); baeume(); felsen(); randstangen(); schanzenBauen(); torBauen(); kristallBauen(); start_und_ziel();
}

/* ---------- Ski, Schnee, Vignette, HUD ---------- */
const skier = new THREE.Group(); rig.add(skier);
const skiMat = new THREE.MeshLambertMaterial({ color: 0xe2453b }), skiL = new THREE.Group(), skiR = new THREE.Group();
for (const [s, gr] of [[-1, skiL], [1, skiR]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.09, .025, 1.7), skiMat); b.position.z = -.35; gr.add(b); const spitze = new THREE.Mesh(new THREE.BoxGeometry(.09, .025, .2), skiMat); spitze.position.set(0, .05, -1.22); spitze.rotation.x = .5; gr.add(spitze); const bindung = new THREE.Mesh(new THREE.BoxGeometry(.11, .06, .3), new THREE.MeshLambertMaterial({ color: 0x1d1d1b })); bindung.position.set(0, .04, -.1); gr.add(bindung); gr.position.x = s * .14; skier.add(gr); }
const stockMat = new THREE.MeshLambertMaterial({ color: 0x5a6066 });
const stoecke = []; for (const s of [-1, 1]) { const st = new THREE.Group(); const r = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.2, 5), stockMat); r.position.y = -.6; st.add(r); const tel = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .01, 10), new THREE.MeshLambertMaterial({ color: 0x1d1d1b })); tel.position.y = -1.1; st.add(tel); const gr = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .14, 6), new THREE.MeshLambertMaterial({ color: 0x1d1d1b })); st.add(gr); st.position.set(s * .38, 1.0, -.3); st.rotation.x = .5; skier.add(st); stoecke.push(st); }

// Schneefall
const N = 1400, schneePos = new Float32Array(N * 3); for (let i = 0; i < N; i++) schneePos.set([(Math.random() - .5) * 60, Math.random() * 30, (Math.random() - .5) * 60], i * 3);
const schneeGeo = new THREE.BufferGeometry(); schneeGeo.setAttribute('position', new THREE.BufferAttribute(schneePos, 3));
const schnee = new THREE.Points(schneeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: .08, transparent: true, opacity: .85, depthWrite: false })); scene.add(schnee);
// Schneegischt
const SG = 300, gPos = new Float32Array(SG * 3), gVel = new Float32Array(SG * 3), gLeb = new Float32Array(SG); let gI = 0;
const gGeo = new THREE.BufferGeometry(); gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
const gischt = new THREE.Points(gGeo, new THREE.PointsMaterial({ color: 0xffffff, size: .12, transparent: true, opacity: .9, depthWrite: false })); scene.add(gischt);
function gischtAus(p, v, n) { for (let k = 0; k < n; k++) { gI = (gI + 1) % SG; gPos.set([p.x + (Math.random() - .5) * .3, p.y, p.z + (Math.random() - .5) * .3], gI * 3); gVel.set([v.x + (Math.random() - .5) * 3, 1.5 + Math.random() * 2.5, v.z + (Math.random() - .5) * 3], gI * 3); gLeb[gI] = .6 + Math.random() * .5; } }
// Dampf am Kalkofen
const dampf = []; const dampfMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false });
for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6), dampfMat.clone()); scene.add(m); dampf.push({ m, t: i / 10 }); }
// Komfort-Vignette
const vigTex = canvasTex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, w * .2, w / 2, h / 2, w * .5); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const vignette = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: vigTex, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); vignette.position.z = -.12; vignette.renderOrder = 1000; kamera.add(vignette);
// HUD (am Kopf, unten im Blickfeld)
function hudPanel(b, h, px) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / b); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); m.renderOrder = 1001; return { m, c, g: c.getContext('2d'), t }; }
const hud = hudPanel(.5, .1, 800); hud.m.position.set(0, -.3, -.9); hud.m.rotation.x = -.25; kamera.add(hud.m);
function hudLage() { const vr = renderer.xr.isPresenting; hud.m.scale.setScalar(vr ? 1 : 1.25); hud.m.position.set(0, vr ? -.3 : .3, -.9); hud.m.rotation.x = vr ? -.25 : .1; }
const meldung = hudPanel(.8, .16, 900); meldung.m.position.set(0, .12, -1.0); kamera.add(meldung.m); meldung.m.visible = false;
let meldT = 0;
function melden(text, farbe = '#ffd21f', sek = 1.6) { const { g, c, t } = meldung; g.clearRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(6,34,63,.85)'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#000'; g.lineWidth = 8; g.strokeRect(4, 4, c.width - 8, c.height - 8); g.fillStyle = farbe; g.font = `46px ${PIXEL}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 4); t.needsUpdate = true; meldung.m.visible = true; meldT = sek; }
function hudMalen() {
  const { g, c, t } = hud; g.clearRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(6,34,63,.78)'; g.fillRect(0, 0, c.width, c.height);
  g.font = `40px ${PIXEL}`; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(`${Math.round(S.v * 3.6)}`, 24, 82); g.font = `18px ${PIXEL}`; g.fillStyle = '#70ceec'; g.fillText('KM/H', 24, 36);
  g.textAlign = 'center'; g.font = `40px ${PIXEL}`; g.fillStyle = '#ffd21f'; g.fillText(zeitText(S.zeit + S.strafe), c.width / 2, 82); g.font = `18px ${PIXEL}`; g.fillStyle = '#70ceec'; g.fillText(S.strafe ? `ZEIT (+${S.strafe} s)` : 'ZEIT', c.width / 2, 36);
  g.textAlign = 'right'; g.font = `32px ${PIXEL}`; g.fillStyle = '#fff'; g.fillText(`${S.toreOk}/${tore.length} · ${S.kristalle}◆`, c.width - 22, 82); g.font = `18px ${PIXEL}`; g.fillStyle = '#70ceec'; g.fillText('TORE · KRISTALLE', c.width - 22, 36);
  // Fortschritt
  g.fillStyle = '#000'; g.fillRect(0, c.height - 14, c.width, 14); g.fillStyle = '#c9e04a'; g.fillRect(0, c.height - 14, c.width * Math.min(1, S.d / LAENGE), 14);
  t.needsUpdate = true;
}
const zeitText = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0').replace('.', ',')}`;

/* ---------- VR-Menü mit Blicksteuerung (ohne Controller) ---------- */
const blickRing = new THREE.Mesh(new THREE.RingGeometry(.008, .012, 24, 1, 0, Math.PI * 2), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true })); blickRing.position.z = -.6; blickRing.renderOrder = 1002; kamera.add(blickRing); blickRing.visible = false;
const blickFuell = new THREE.Mesh(new THREE.RingGeometry(.013, .019, 24, 1, Math.PI / 2, 0), new THREE.MeshBasicMaterial({ color: 0xffd21f, depthTest: false, transparent: true })); blickFuell.position.z = -.6; blickFuell.renderOrder = 1002; kamera.add(blickFuell);
let vrKnoepfe = [], vrMenu = null, blickZiel = null, blickT = 0;
function vrMenuZeigen(titel, zeilen, knoepfe) {
  vrMenuWeg();
  const g = new THREE.Group(); const brett = hudPanel(1.4, .9, 1100); brett.m.material.depthTest = true; brett.m.renderOrder = 0; g.add(brett.m);
  const { c, t } = brett, k = brett.g; k.fillStyle = 'rgba(6,34,63,.94)'; k.fillRect(0, 0, c.width, c.height); k.strokeStyle = '#70ceec'; k.lineWidth = 10; k.strokeRect(5, 5, c.width - 10, c.height - 10);
  k.fillStyle = '#fff'; k.font = `40px ${PIXEL}`; k.textAlign = 'center'; k.fillText(titel, c.width / 2, 84); k.font = `38px ${TEXT}`; k.fillStyle = '#dfe8ee'; zeilen.forEach((z, i) => k.fillText(z, c.width / 2, 160 + i * 46)); t.needsUpdate = true;
  vrKnoepfe = knoepfe.map((kn, i) => { const b = hudPanel(.56, .14, 500); b.m.material.depthTest = true; b.m.renderOrder = 0; const x = (i - (knoepfe.length - 1) / 2) * .64; b.m.position.set(x, -.3, .01); g.add(b.m);
    b.g.fillStyle = kn.farbe || '#ffd21f'; b.g.fillRect(0, 0, b.c.width, b.c.height); b.g.fillStyle = '#1d1d1b'; b.g.font = `34px ${PIXEL}`; b.g.textAlign = 'center'; b.g.textBaseline = 'middle'; b.g.fillText(kn.text, b.c.width / 2, b.c.height / 2 + 2); b.t.needsUpdate = true; b.m.userData.aktion = kn.aktion; return b.m; });
  // vor den Spieler stellen
  const p = new THREE.Vector3(0, 0, -2.2).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rig.rotation.y, 0))); g.position.copy(rig.position).add(p); g.position.y = rig.position.y + kopfY() + .05; g.rotation.y = rig.rotation.y;
  scene.add(g); vrMenu = g; blickRing.visible = true;
}
function vrMenuWeg() { if (vrMenu) { scene.remove(vrMenu); vrMenu = null; } vrKnoepfe = []; blickRing.visible = false; blickFuell.visible = false; blickZiel = null; }
const blickRay = new THREE.Raycaster();
function blickPruefen(dt) {
  if (!vrKnoepfe.length) return;
  const xc = renderer.xr.isPresenting ? renderer.xr.getCamera() : kamera; const p = new THREE.Vector3(), q = new THREE.Quaternion(); xc.getWorldPosition(p); xc.getWorldQuaternion(q);
  blickRay.set(p, new THREE.Vector3(0, 0, -1).applyQuaternion(q)); const h = blickRay.intersectObjects(vrKnoepfe)[0];
  const z = h ? h.object : null; if (z !== blickZiel) { blickZiel = z; blickT = 0; vrKnoepfe.forEach(k => k.scale.setScalar(k === z ? 1.08 : 1)); if (z) ton(900, .03); }
  if (z) { blickT += dt; const f = Math.min(1, blickT / 1.3); blickFuell.visible = true; blickFuell.geometry.dispose(); blickFuell.geometry = new THREE.RingGeometry(.013, .019, 24, 1, Math.PI / 2, -f * Math.PI * 2); if (f >= 1) { const a = z.userData.aktion; vrMenuWeg(); ton(1200, .08); a(); } }
  else blickFuell.visible = false;
}
function blickWaehlen() { if (blickZiel) { const a = blickZiel.userData.aktion; vrMenuWeg(); ton(1200, .08); a(); } }

/* ---------- Ton ---------- */
let AC = null, windG = null, windF = null, carveG = null, carveF = null;
function tonStart() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)();
    const len = AC.sampleRate * 2, b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0); let last = 0; for (let i = 0; i < len; i++) { last = .98 * last + .02 * (Math.random() * 2 - 1); x[i] = last * 6; }
    const quelle = (filtTyp) => { const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const f = AC.createBiquadFilter(); f.type = filtTyp; const gn = AC.createGain(); gn.gain.value = 0; s.connect(f).connect(gn).connect(AC.destination); s.start(); return [gn, f]; };
    [windG, windF] = quelle('lowpass'); [carveG, carveF] = quelle('bandpass'); carveF.Q.value = .8;
  } catch (e) {}
}
function ton(f, d = .08, typ = 'square', vol = .05, gleit) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = typ; o.frequency.setValueAtTime(f, t); if (gleit) o.frequency.exponentialRampToValueAtTime(gleit, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
const fanfare = () => [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => ton(f, .18, 'square', .05), i * 110));

/* ---------- Steuerung ---------- */
const tasten = {}; addEventListener('keydown', e => { tasten[e.key.toLowerCase()] = true; if (e.key === ' ' && S.phase === 'ziel') neuStart(false); }); addEventListener('keyup', e => { tasten[e.key.toLowerCase()] = false; });
const touch = { l: false, r: false };
for (const [id, k] of [['tl', 'l'], ['tr', 'r']]) { const el = $('#' + id); el.addEventListener('pointerdown', e => { touch[k] = true; e.preventDefault(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => { touch[k] = false; }); }
let kal = { x: 0, y: 1.2, z: 0 };
function kopfY() { return renderer.xr.isPresenting ? kamera.position.y : 1.65; }
function kalibrieren() { kal = { x: kamera.position.x, y: kamera.position.y, z: kamera.position.z }; }
function eingabe() {
  if (window.__auto) { const t = tore.find(t => !t.status && t.d > S.d + 2); const zd = t ? t.d : S.d + 25, zx = t ? t.x : mitte(S.d + 25); const soll = Math.atan2(zx - S.x, zd - S.d); return { lenk: Math.max(-1, Math.min(1, (soll - S.kurs) * 4)), duck: 1, brems: 0 }; }
  if (renderer.xr.isPresenting) {
    const p = kamera.position; let st = (p.x - kal.x) / .13; st = Math.abs(st) < .12 ? 0 : st;
    const duck = Math.max(0, Math.min(1, (kal.y - p.y - .04) / .14)), brems = Math.max(0, Math.min(1, (p.z - kal.z - .05) / .1));
    return { lenk: Math.max(-1, Math.min(1, st)), duck, brems };
  }
  let l = 0; if (tasten.a || tasten.arrowleft || touch.l) l -= 1; if (tasten.d || tasten.arrowright || touch.r) l += 1;
  return { lenk: l, duck: (tasten.w || tasten.arrowup || (touch.l && touch.r)) ? 1 : 0, brems: (tasten.s || tasten.arrowdown) ? 1 : 0 };
}

/* ---------- Spielzustand ---------- */
const S = { phase: 'menu', d: 0, x: 0, y: 0, vy: 0, v: 0, kurs: 0, lenk: 0, zeit: 0, strafe: 0, toreOk: 0, toreVerpasst: 0, kristalle: 0, luft: 0, spruenge: 0, sturz: 0, countdown: 0, seed: 0, tages: true, imSchnee: false, stuerze: 0 };
let komfort = true;
function neuStart(neueStrecke) {
  const s = neueStrecke ? (Math.random() * 1e9) >>> 0 : (S.seed || tagesSeed()); S.tages = s === tagesSeed();
  if (s !== S.seed || !tore.length) weltBauen(s); S.seed = s;
  tore.forEach(t => { t.status = 0; t.g.children.forEach(c => c.rotation.set(0, 0, 0)); }); kristalle.forEach(k => { k.weg = false; k.m.visible = true; });
  Object.assign(S, { phase: 'countdown', d: 0, x: mitte(0), vy: 0, v: 0, kurs: 0, lenk: 0, zeit: 0, strafe: 0, toreOk: 0, toreVerpasst: 0, kristalle: 0, luft: 0, spruenge: 0, sturz: 0, countdown: 3.5, stuerze: 0 });
  S.y = boden(S.x, 0); $('#ergebnis').hidden = true; vrMenuWeg();
  if (!renderer.xr.isPresenting) { $('#tipp').style.display = 'block'; $('#touch').style.display = matchMedia('(pointer:coarse)').matches ? 'block' : 'none'; }
  kalibrieren(); melden('BEREIT?', '#fff', 1);
}
function nachherAuswerten() {
  S.phase = 'ziel'; fanfare(); $('#tipp').style.display = 'none'; $('#touch').style.display = 'none';
  const gesamt = S.zeit + S.strafe, key = 'kalkberg-' + S.seed, best = +localStorage.getItem(key) || 0, rekord = !best || gesamt < best;
  if (rekord) localStorage.setItem(key, gesamt.toFixed(2));
  const punkte = Math.max(0, Math.round((240 - gesamt) * 100 + S.kristalle * 150 + S.spruenge * 300));
  melden(rekord ? 'NEUE BESTZEIT!' : 'IM ZIEL!', '#c9e04a', 3);
  if (renderer.xr.isPresenting) {
    vrMenuZeigen('IM ZIEL!', [`Zeit ${zeitText(S.zeit)} + ${S.strafe} s Strafe = ${zeitText(gesamt)}`, `Tore ${S.toreOk}/${tore.length} · Kristalle ${S.kristalle} · Sprünge ${S.spruenge}`, rekord ? 'Neue Bestzeit!' : `Bestzeit: ${zeitText(best)}`, 'Zum Auswählen auf einen Knopf schauen'],
      [{ text: 'NOCHMAL', aktion: () => neuStart(false) }, { text: 'NEUE PISTE', farbe: '#70ceec', aktion: () => neuStart(true) }]);
  } else {
    $('#ergebnisBox').innerHTML = `<p class="unter">${S.tages ? 'TAGESPISTE' : 'ZUFALLSPISTE'}</p><h1>${rekord ? 'NEUE <span>BESTZEIT!</span>' : 'IM <span>ZIEL!</span>'}</h1>
      <div class="stat"><div>ZEIT<b>${zeitText(gesamt)}</b></div><div>STRAFE<b>+${S.strafe} s</b></div><div>TORE<b>${S.toreOk}/${tore.length}</b></div><div>KRISTALLE<b>${S.kristalle}</b></div><div>SPRÜNGE<b>${S.spruenge}</b></div><div>STÜRZE<b>${S.stuerze}</b></div></div>
      <p class="fein">Bestzeit auf dieser Piste: ${zeitText(rekord ? gesamt : best)} · Punkte: ${punkte.toLocaleString('de-DE')}</p>
      <div id="online"></div>
      <div class="reihe"><button class="k gelb" id="nochmal">NOCHMAL</button><button class="k" id="neuPiste">NEUE PISTE</button></div><p class="fein"><a href="../">← Alle Spiele</a></p>`;
    $('#ergebnis').hidden = false; $('#nochmal').onclick = () => neuStart(false); $('#neuPiste').onclick = () => neuStart(true);
    onlineEintrag(punkte, gesamt);
  }
}
/* Online-Bestenliste nur für die Tagespiste (alle fahren dieselbe Strecke) */
async function onlineEintrag(punkte, gesamt) {
  const C = window.KALK_CONFIG || {}, url = (C.supabaseUrl || '').replace(/\/+$/, ''), key = C.supabaseKey || ''; const el = $('#online'); if (!url || !key || !S.tages || !el) return;
  const kopf = () => { const h = { apikey: key, 'Content-Type': 'application/json' }; if (key.startsWith('eyJ')) h.Authorization = 'Bearer ' + key; return h; };
  el.innerHTML = `<p class="fein">Tagespiste: In die Bestenliste eintragen?</p><div class="reihe"><input type="text" id="name" maxlength="12" placeholder="NAME" value="${localStorage.getItem('kalk-name') || ''}"><button class="k" id="senden" style="flex:.4">OK</button></div>`;
  $('#senden').onclick = async () => { const n = ($('#name').value || 'SKI').toUpperCase().replace(/[^A-Z0-9ÄÖÜ _-]/g, '').slice(0, 12) || 'SKI'; localStorage.setItem('kalk-name', n);
    try { const r = await fetch(`${url}/rest/v1/bestenliste`, { method: 'POST', headers: { ...kopf(), Prefer: 'return=minimal' }, body: JSON.stringify({ spiel: 'spiel6', name: n, punkte, lkw: S.kristalle, reihen: S.toreOk, sohle: Math.min(10000, Math.round(gesamt * 10)), sterne: 0 }) }); if (!r.ok) throw 0;
      const l = await (await fetch(`${url}/rest/v1/bestenliste?select=name,punkte,sohle&spiel=eq.spiel6&order=punkte.desc&limit=10`, { headers: kopf() })).json();
      el.innerHTML = `<table>${l.map((e, i) => `<tr><td>${i + 1}. ${e.name}</td><td>${zeitText(e.sohle / 10)}</td><td>${e.punkte.toLocaleString('de-DE')}</td></tr>`).join('')}</table>`; }
    catch (e) { el.innerHTML = '<p class="fein">Bestenliste gerade nicht erreichbar.</p>'; } };
}

/* ---------- Physik ---------- */
const tmpV = new THREE.Vector3();
function physik(dt) {
  const ein = eingabe();
  S.lenk += (ein.lenk - S.lenk) * Math.min(1, dt * 5);
  const amBoden = S.luft <= 0;
  // Gefälle entlang der Fahrtrichtung
  const dx = Math.sin(S.kurs), dd = Math.cos(S.kurs), e = .6;
  const yH = boden(S.x, S.d), yV = boden(S.x + dx * e, S.d + dd * e), gefaelle = (yH - yV) / e;
  if (amBoden) {
    const drehRate = (1.15 - Math.min(.6, S.v / 60)) * (ein.brems ? 1.4 : 1);
    S.kurs += S.lenk * drehRate * dt;
    // Sturz-Schutz: nicht bergauf drehen
    S.kurs = Math.max(-1.35, Math.min(1.35, S.kurs));
    let a = G * gefaelle * .92;
    const reib = .035 + (S.imSchnee ? .5 : 0) + ein.brems * .6 + Math.abs(S.lenk) * .06;
    const luftW = (.0028 - ein.duck * .0013) * S.v * S.v;
    a -= reib * G * .12 + luftW;
    S.v = Math.max(0, S.v + a * dt);
    if (S.d < 3 && S.v < 3) S.v = 3; // Abstoßen am Start
  }
  S.v = Math.min(S.v, 34);
  S.x += Math.sin(S.kurs) * S.v * dt; S.d += Math.cos(S.kurs) * S.v * dt;
  // Höhe: Boden folgen oder fliegen (Schanzen, Kuppen)
  const ziel = boden(S.x, S.d);
  if (amBoden) { const vyB = (ziel - S.y) / dt; if (vyB < S.vy - G * dt * 3 && S.v > 10 && S.y - ziel > .25) { S.luft = .001; } else { S.vy = vyB; S.y = ziel; } }
  if (S.luft > 0) { S.vy -= G * dt; S.y += S.vy * dt; S.luft += dt; if (S.y <= ziel) { if (S.luft > .7) { S.spruenge++; melden(`SPRUNG! ${S.luft.toFixed(1).replace('.', ',')} s`, '#c9e04a'); ton(660, .12); ton(990, .2, 'square', .04); } tmpV.set(0, 0, 0); gischtAus(skiWelt(0), tmpV, 25); S.y = ziel; S.vy = (boden(S.x + dx * .5, S.d + dd * .5) - ziel) / .5 * S.v; S.luft = 0; } }
  // Tiefschnee außerhalb der Piste
  const off = S.x - mitte(S.d); S.imSchnee = Math.abs(off) > PISTE / 2 + 1;
  if (Math.abs(off) > PISTE / 2 + 18) { S.x = mitte(S.d) + Math.sign(off) * (PISTE / 2 + 18); S.kurs *= .5; }
  // Hindernisse
  const hochInDerLuft = S.luft > 0 && S.y - ziel > 1.2;
  for (const h of hindernisse) { if (hochInDerLuft || Math.abs(h.d - S.d) > 3) continue; const dist = Math.hypot(h.x - S.x, h.d - S.d); if (dist < h.r + .35 && S.sturz <= 0) sturz(h.art); }
  // Tore
  for (const t of tore) if (!t.status && S.d >= t.d) { if (Math.abs(S.x - t.x) < 3.5) { t.status = 1; S.toreOk++; ton(1046, .08, 'square', .04); setTimeout(() => ton(1568, .12, 'square', .04), 70); } else { t.status = 2; S.toreVerpasst++; S.strafe += 3; melden('TOR VERPASST +3 s', '#ff7a6a'); ton(220, .3, 'sawtooth', .05); }
    for (const st of t.g.children) if (st.geometry.type === 'CylinderGeometry' && Math.abs(st.position.x - S.x) < 1) { st.rotation.z = Math.sign(st.position.x - S.x) * .5; ton(400, .05); } }
  // Kristalle
  for (const k of kristalle) { if (k.weg || Math.abs(k.d - S.d) > 1.6) continue; if (Math.abs(k.x - S.x) < 1.3 && Math.abs(k.m.position.y - (S.y + 1.1)) < 2.2) { k.weg = true; k.m.visible = false; S.kristalle++; ton(1500 + S.kristalle % 5 * 120, .06, 'triangle', .05); } }
  if (S.sturz > 0) S.sturz -= dt;
  return ein;
}
function sturz(art) {
  S.sturz = 1.6; S.stuerze++; S.v = Math.min(S.v, 3); S.kurs *= .3; melden(art === 'baum' ? 'AUTSCH! BAUM!' : 'STURZ! FELS!', '#ff7a6a', 1.6); ton(90, .4, 'sawtooth', .08, 40); wackel = .6;
  gischtAus(new THREE.Vector3(S.x, S.y + .5, -S.d), new THREE.Vector3(0, 0, 0), 60);
}
let wackel = 0;
function skiWelt(s) { return new THREE.Vector3(S.x + Math.cos(S.kurs) * s * .14, S.y + .05, -S.d + Math.sin(S.kurs) * s * .14); }

/* ---------- Hauptschleife ---------- */
const uhr = new THREE.Clock(); let hudT = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(.05, uhr.getDelta()); const t = uhr.elapsedTime;
  let ein = { lenk: 0, duck: 0, brems: 0 };
  if (S.phase === 'countdown') { const vor = Math.ceil(S.countdown); S.countdown -= dt; const n = Math.ceil(S.countdown); if (n !== vor && n > 0 && n <= 3) { melden(String(n), '#fff', .8); ton(660, .15); } if (S.countdown <= 0) { S.phase = 'fahrt'; melden('LOS!', '#c9e04a', 1); ton(1320, .3); kalibrieren(); } }
  else if (S.phase === 'fahrt') { ein = physik(dt); S.zeit += dt; if (S.d >= LAENGE) nachherAuswerten(); }
  else if (S.phase === 'ziel') { S.v = Math.max(0, S.v - 9 * dt); S.x += Math.sin(S.kurs) * S.v * dt; S.d += Math.cos(S.kurs) * S.v * dt; S.kurs *= .98; S.y = boden(S.x, S.d); }
  // Rig platzieren: Füße auf dem Schnee, Blick in Fahrtrichtung
  rig.position.set(S.x, S.y + (S.phase === 'fahrt' && ein.duck && !renderer.xr.isPresenting ? -.35 * ein.duck : 0), -S.d); rig.rotation.y = -S.kurs;
  if (!renderer.xr.isPresenting) { kamera.position.set(0, 1.5, 0); kamera.rotation.set(-.2 - ein.duck * .08, 0, -S.lenk * .06 * Math.min(1, S.v / 15)); kamera.fov = 75 + Math.min(15, S.v * .4); kamera.updateProjectionMatrix();
    if (wackel > 0) { kamera.position.x += (Math.random() - .5) * wackel * .2; kamera.position.y += (Math.random() - .5) * wackel * .2; } }
  wackel = Math.max(0, wackel - dt * 1.5);
  // Ski und Stöcke
  const kante = S.lenk * .25 * Math.min(1, S.v / 8);
  skiL.rotation.set(0, -S.lenk * .12, kante); skiR.rotation.set(0, -S.lenk * .12, kante); skier.position.y = .02;
  const kopf = renderer.xr.isPresenting ? kamera.position : new THREE.Vector3(0, 1.5, 0);
  stoecke.forEach((st, i) => { const s = i ? 1 : -1; st.position.set(kopf.x + s * .36, kopf.y - .62, kopf.z - .32); st.rotation.set(.55 + Math.sin(t * 2 + i) * .02, 0, s * .12); });
  skier.position.x = renderer.xr.isPresenting ? kamera.position.x * .6 : 0; skier.position.z = renderer.xr.isPresenting ? 0 : -.55;
  // Schneegischt beim Carven
  if (S.phase === 'fahrt' && S.luft <= 0 && S.v > 6) { const st = Math.abs(S.lenk) * S.v / 10 + (S.imSchnee ? 1 : 0) + ein.brems; if (Math.random() < st * .8) { const seite = S.lenk > 0 ? -1 : 1; tmpV.set(Math.cos(S.kurs) * seite * 3 - Math.sin(S.kurs) * S.v * .2, 0, Math.sin(S.kurs) * seite * 3 + Math.cos(S.kurs) * S.v * .2); gischtAus(skiWelt(seite), tmpV, 2 + st * 3 | 0); } }
  for (let i = 0; i < SG; i++) { if (gLeb[i] <= 0) { gPos[i * 3 + 1] = -9999; continue; } gLeb[i] -= dt; gVel[i * 3 + 1] -= 6 * dt; gPos[i * 3] += gVel[i * 3] * dt; gPos[i * 3 + 1] += gVel[i * 3 + 1] * dt; gPos[i * 3 + 2] += gVel[i * 3 + 2] * dt; }
  gGeo.attributes.position.needsUpdate = true;
  // Schneefall um den Spieler
  schnee.position.set(S.x, S.y - 5, -S.d);
  for (let i = 0; i < N; i++) { schneePos[i * 3 + 1] -= dt * (1.4 + (i % 7) * .15); schneePos[i * 3] += Math.sin(t + i) * dt * .3; if (schneePos[i * 3 + 1] < 0) schneePos[i * 3 + 1] += 30; } schneeGeo.attributes.position.needsUpdate = true;
  // Dampf
  if (dampfQuelle) for (const w of dampf) { w.t = (w.t + dt * .04) % 1; w.m.position.set(dampfQuelle.x + w.t * 14, dampfQuelle.y + w.t * 30, dampfQuelle.z); w.m.scale.setScalar(1 + w.t * 4); w.m.material.opacity = .5 * (1 - w.t); }
  // Kristalle drehen
  for (const k of kristalle) if (!k.weg && Math.abs(k.d - S.d) < 120) k.m.rotation.y = t * 2;
  // Komfort-Vignette
  const ziel = komfort && renderer.xr.isPresenting ? Math.min(.9, Math.abs(S.lenk) * Math.min(1, S.v / 12) * .9 + Math.max(0, S.v - 22) / 30) : 0;
  vignette.material.opacity += (ziel - vignette.material.opacity) * Math.min(1, dt * 4);
  // Ton
  if (windG) { const v = S.phase === 'menu' ? 2 : S.v; windG.gain.setTargetAtTime(.02 + v / 34 * .22, AC.currentTime, .1); windF.frequency.setTargetAtTime(300 + v * 60, AC.currentTime, .1); carveG.gain.setTargetAtTime(S.luft > 0 ? 0 : Math.abs(S.lenk) * Math.min(1, S.v / 15) * .25 + (S.imSchnee ? .12 : 0), AC.currentTime, .05); carveF.frequency.setTargetAtTime(900 + S.v * 40, AC.currentTime, .1); }
  // Meldungen und HUD
  if (meldT > 0) { meldT -= dt; if (meldT <= 0) meldung.m.visible = false; }
  hudT -= dt; if (hudT <= 0) { hudT = .1; hudMalen(); }
  hud.m.visible = S.phase !== 'menu'; hudLage();
  blickPruefen(dt);
  renderer.render(scene, kamera);
});

/* ---------- Start ---------- */
weltBauen(tagesSeed()); S.seed = tagesSeed(); S.x = mitte(0); S.y = boden(S.x, 0);
async function vrLos(sitzung) {
  try { tonStart(); komfort = $('#komfort').checked;
    const s = sitzung || await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
    let raum = 'local-floor'; try { await s.requestReferenceSpace('local-floor'); } catch (e) { raum = 'local'; }
    renderer.xr.setReferenceSpaceType(raum); renderer.xr.setFoveation && renderer.xr.setFoveation(1); await renderer.xr.setSession(s);
    s.addEventListener('end', () => { $('#start').hidden = false; S.phase = 'menu'; vrMenuWeg(); });
    s.addEventListener('select', blickWaehlen);
    $('#start').hidden = true; $('#ergebnis').hidden = true; S.phase = 'menu';
    setTimeout(() => vrMenuZeigen('KALKBERG-ABFAHRT', ['Setz Dich gerade hin und schau nach vorn.', 'Lehnen = lenken · ducken = schneller', 'zurücklehnen = bremsen', 'Zum Starten auf LOS schauen'], [{ text: 'LOS!', aktion: () => neuStart(false) }, { text: 'NEUE PISTE', farbe: '#70ceec', aktion: () => neuStart(true) }]), 600);
  } catch (e) { $('#vrInfo').textContent = 'VR konnte nicht starten: ' + e.message; }
}
window.__vrStart = () => vrLos(null);
window.__vrSessionDa = () => vrLos(window.__xrSession);
if (window.__xrSession) window.__vrSessionDa();
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!window.__xrSession) $('#vrInfo').textContent = ok ? 'VR-Brille erkannt. Setz Dich hin und tipp auf „In VR starten“!' : 'Keine VR-Brille erkannt. Du kannst am Bildschirm fahren.'; }).catch(() => {});
else $('#vrInfo').textContent = 'Dieser Browser kann kein WebXR. Am Bildschirm geht es trotzdem.';
$('#pcBtn').onclick = () => { tonStart(); komfort = $('#komfort').checked; $('#start').hidden = true; neuStart(false); };
window.__ski = { S, get tore() { return tore; }, get schanzen() { return SCHANZEN; }, neuStart, mitte, boden };
