/* =========================================================================
   KERN – Renderer, Eingabe (Maus, Controller, Hände), Panels, Ton, Effekte
   Sitzende VR-Erfahrung: Augenhöhe ca. 1,2 m, alles liegt in Griffweite.
   ========================================================================= */
import * as THREE from 'three';
export { THREE };

export const F = { blau: 0x0460ad, blauH: 0x1a78c4, cyan: 0x70ceec, nacht: 0x06223f, kalk: 0xf4f2ec, gelb: 0xffd21f, rot: 0xe2453b, gruen: 0x5fb35a, stahl: 0x7d8a93, stahlD: 0x4f5a62, orange: 0xf59a1e, holz: 0x9a7450 };
export const CSS = { blau: '#0460ad', cyan: '#70ceec', nacht: '#06223f', nacht2: '#0a2f54', kalk: '#f4f2ec', gelb: '#ffd21f', rot: '#e2453b', gruen: '#5fb35a', dunkel: '#033f73', lime: '#c9e04a', gedimmt: '#b9cde0' };
export const PIXEL = '"Press Start 2P", monospace', TEXT = '"Jersey 15", system-ui, sans-serif';
export const AUGE = 1.2; // Augenhöhe im Sitzen

/* ---------- Renderer & Szene ---------- */
export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
document.body.appendChild(renderer.domElement);
export const scene = new THREE.Scene();
export const kamera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .03, 120);
export const spieler = new THREE.Group(); spieler.add(kamera); scene.add(spieler);
kamera.position.set(0, AUGE, 0);
addEventListener('resize', () => { kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
export const uhr = new THREE.Clock();
export const zeit = () => uhr.elapsedTime;

/* ---------- Hilfen ---------- */
export const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export function pixelTextur(w, h, mal, wdh = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (wdh) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(wdh[0], wdh[1]); }
  return t;
}
function farbe(hex, f) { const c = new THREE.Color(hex).multiplyScalar(f); return '#' + c.getHexString(); }
/* Textur-Bibliothek: Holz, Beton, Lochwand, Metall, Fliesen */
export const TEX = {
  holz: (r = [1, 1], basis = 0x9a7450) => pixelTextur(32, 32, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = Math.sin(y * .6 + Math.sin(x * .25) * 1.4) * .5 + .5, k = hash(x, y); g.fillStyle = farbe(basis, .82 + n * .22 + (k > .93 ? .1 : 0)); g.fillRect(x, y, 1, 1); } }, r),
  beton: (r = [1, 1], basis = 0x8f9193) => pixelTextur(64, 64, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = hash(x, y), b = (Math.sin(x * .11) + Math.cos(y * .07)) * .03; g.fillStyle = farbe(basis, .9 + b + (k > .94 ? .12 : k < .05 ? -.1 : 0)); g.fillRect(x, y, 1, 1); } g.fillStyle = farbe(basis, .7); g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); }, r),
  lochwand: (r = [1, 1]) => pixelTextur(32, 32, (g, w, h) => { g.fillStyle = '#c9b48a'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) { g.fillStyle = '#3a3226'; g.fillRect(x, y, 2, 2); } }, r),
  metall: (r = [1, 1], basis = 0x9aa4aa) => pixelTextur(32, 32, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = hash(x * 3, y); g.fillStyle = farbe(basis, .92 + Math.sin(x * .9 + y * .05) * .04 + (k > .96 ? .1 : 0)); g.fillRect(x, y, 1, 1); } }, r),
  fliese: (r = [1, 1], a = 0xd8dde0, b = 0xc4cbcf) => pixelTextur(32, 32, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fuge = x % 16 === 0 || y % 16 === 0; g.fillStyle = fuge ? '#8f969a' : farbe(((x >> 4) + (y >> 4)) % 2 ? a : b, .96 + hash(x, y) * .06); g.fillRect(x, y, 1, 1); } }, r),
  wand: (r = [1, 1], basis = 0xe9e6dd) => pixelTextur(32, 32, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = hash(x + 9, y); g.fillStyle = y % 16 === 0 ? farbe(basis, .86) : farbe(basis, k > .93 ? 1.04 : .98); g.fillRect(x, y, 1, 1); } }, r),
  warn: (r = [1, 1]) => pixelTextur(16, 16, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = ((x + y) >> 2) % 2 ? '#1d1d1b' : '#ffd21f'; g.fillRect(x, y, 1, 1); } }, r)
};
const matCache = new Map();
export const mat = (farbe, o = {}) => new THREE.MeshLambertMaterial({ color: farbe, ...o });
export const matTex = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o });
export function box(w, h, d, m, x = 0, y = 0, z = 0, eltern = scene) {
  const mm = typeof m === 'number' ? mat(m) : m;
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mm); o.position.set(x, y, z); eltern.add(o); return o;
}
export function zyl(r, h, m, x = 0, y = 0, z = 0, eltern = scene, seg = 16, r2 = null) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, seg), typeof m === 'number' ? mat(m) : m); o.position.set(x, y, z); eltern.add(o); return o;
}
export function kugel(r, m, x = 0, y = 0, z = 0, eltern = scene, seg = 12) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg >> 1)), typeof m === 'number' ? mat(m) : m); o.position.set(x, y, z); eltern.add(o); return o; }
export function gruppe(x = 0, y = 0, z = 0, eltern = scene) { const g = new THREE.Group(); g.position.set(x, y, z); eltern.add(g); return g; }

/* ---------- Canvas-Panels mit Knöpfen ---------- */
export function panel(bm, hm, px = 512, eltern = null) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * hm / bm);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(bm, hm), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
  const p = { mesh, c, g: c.getContext('2d'), knoepfe: [], v: 0, auf() { tex.needsUpdate = true; this.v++; }, w: c.width, h: c.height };
  mesh.userData.panel = p;
  if (eltern) eltern.add(mesh);
  return p;
}
export function umbruch(g, text, maxB) { const w = String(text).split(' '), z = []; let l = ''; for (const x of w) { const t = l ? l + ' ' + x : x; if (g.measureText(t).width > maxB && l) { z.push(l); l = x; } else l = t; } if (l) z.push(l); return z; }
export function knopfMalen(g, x, y, w, h, text, art = 'cyan', schrift = 16) {
  const f = { cyan: [CSS.cyan, CSS.dunkel, '#b4e8f7', '#3fa9cf'], blau: [CSS.blau, '#fff', '#1a78c4', '#033f73'], gelb: [CSS.gelb, '#1d1d1b', '#fff2a0', '#c99a00'], gruen: [CSS.gruen, '#fff', '#8fd88a', '#3f8a3a'], grau: ['#56626c', '#d8dde2', '#7a868f', '#3a434a'], rot: [CSS.rot, '#fff', '#ff8a80', '#a8281f'] }[art];
  g.fillStyle = '#000'; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  g.fillStyle = f[0]; g.fillRect(x, y, w, h);
  g.fillStyle = f[2]; g.fillRect(x, y, w, 4); g.fillRect(x, y, 4, h);
  g.fillStyle = f[3]; g.fillRect(x, y + h - 4, w, 4); g.fillRect(x + w - 4, y, 4, h);
  g.fillStyle = f[1]; g.font = `${schrift}px ${PIXEL}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + h / 2 + 1); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}

/* ---------- Klickbare Dinge ---------- */
export const klickbar = [];
export function klick(obj, name, aktion, o = {}) {
  obj.userData.klick = { name, aktion, ...o };
  obj.traverse(c => { if (c.isMesh && !klickbar.includes(c)) { c.userData.wurzel = obj; klickbar.push(c); } });
  return obj;
}
export function entklick(obj) { obj.traverse(c => { const i = klickbar.indexOf(c); if (i >= 0) klickbar.splice(i, 1); }); delete obj.userData.klick; }

/* ---------- Ton: Synthesizer, Rauschen, räumliche Dauerklänge ---------- */
export const Ton = {
  ctx: null, haupt: null, rausch: null,
  an() {
    if (!this.ctx) try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.haupt = this.ctx.createGain(); this.haupt.gain.value = .8; this.haupt.connect(this.ctx.destination);
      const b = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.rausch = b;
    } catch (e) {}
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  t(f, d, typ = 'square', v = .07, f2 = null, s = 0) { if (!this.ctx) return; const t = this.ctx.currentTime + s, o = this.ctx.createOscillator(), a = this.ctx.createGain(); o.type = typ; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .006); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(a).connect(this.haupt); o.start(t); o.stop(t + d + .02); },
  r(d, v = .1, fc = 2000, fc2 = 300, s = 0, q = .8, typ = 'lowpass') { if (!this.ctx) return; const t = this.ctx.currentTime + s, src = this.ctx.createBufferSource(); src.buffer = this.rausch; src.loop = true; const fl = this.ctx.createBiquadFilter(); fl.type = typ; fl.Q.value = q; fl.frequency.setValueAtTime(fc, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, fc2), t + d); const a = this.ctx.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .01); a.gain.exponentialRampToValueAtTime(.0008, t + d); src.connect(fl).connect(a).connect(this.haupt); src.start(t, Math.random()); src.stop(t + d + .05); },
  klick() { this.t(1400, .03, 'square', .05); this.t(700, .04, 'triangle', .05, null, .01); },
  hover() { this.t(2200, .015, 'sine', .02); },
  ok() { [523, 659, 784, 1046].forEach((f, i) => this.t(f, .12, 'square', .06, null, i * .07)); },
  quest() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.t(f, .16, 'square', .07, null, i * .09)); this.t(130, .7, 'triangle', .12); },
  fehler() { this.t(220, .22, 'sawtooth', .07, 110); },
  einrasten() { this.t(1800, .02, 'square', .06); this.r(.05, .1, 5000, 2000, 0, 2); },
  funken() { this.r(.25, .18, 8000, 2000, 0, 1, 'highpass'); for (let i = 0; i < 5; i++) this.t(2000 + Math.random() * 3000, .02, 'square', .03, null, i * .03); },
  zack() { this.r(.4, .35, 6000, 400, 0, 1); this.t(90, .3, 'sawtooth', .15, 40); },
  papier() { this.r(.35, .12, 3000, 900, 0, .5, 'bandpass'); },
  schritt() { this.t(80, .08, 'sine', .15, 50); this.r(.06, .05, 900, 300); },
  summ(an) { this.t(an ? 110 : 220, .5, 'sawtooth', .05, an ? 220 : 70); },
  /* Dauerklang an einer Position im Raum (Motoren, Brummen) */
  dauer(pos, art = 'motor', laut = .25) {
    if (!this.ctx) return null;
    const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.5; p.maxDistance = 40; p.rolloffFactor = 1.2;
    p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z;
    const g = this.ctx.createGain(); g.gain.value = laut; g.connect(p).connect(this.haupt);
    const quellen = [];
    if (art === 'motor') { for (const [f, v] of [[50, .5], [100, .25], [150, .12]]) { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f + Math.random() * 3; const a = this.ctx.createGain(); a.gain.value = v * .3; const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 400; o.connect(fl).connect(a).connect(g); o.start(); quellen.push(o); } }
    if (art === 'brumm') { const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 100; const a = this.ctx.createGain(); a.gain.value = .2; o.connect(a).connect(g); o.start(); quellen.push(o); }
    if (art === 'rauschen' || art === 'motor') { const s = this.ctx.createBufferSource(); s.buffer = this.rausch; s.loop = true; const fl = this.ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = art === 'motor' ? 700 : 300; fl.Q.value = .7; const a = this.ctx.createGain(); a.gain.value = art === 'motor' ? .15 : .4; s.connect(fl).connect(a).connect(g); s.start(); quellen.push(s); }
    return { gain: g, laut(v) { g.gain.setTargetAtTime(v, Ton.ctx.currentTime, .3); }, stop() { quellen.forEach(q => { try { q.stop(); } catch (e) {} }); g.disconnect(); } };
  },
  hoerer() { if (!this.ctx) return; const l = this.ctx.listener, p = new THREE.Vector3(), q = new THREE.Quaternion(); kamera.getWorldPosition(p); kamera.getWorldQuaternion(q); const v = new THREE.Vector3(0, 0, -1).applyQuaternion(q), u = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = v.x; l.forwardY.value = v.y; l.forwardZ.value = v.z; l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z; } }
};

/* ---------- Effekte: Funken, Staub, Blitz ---------- */
const MAXF = 600;
const fGeo = new THREE.BufferGeometry(), fPos = new Float32Array(MAXF * 3), fCol = new Float32Array(MAXF * 3);
fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3)); fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
const fMat = new THREE.PointsMaterial({ size: .012, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
const fPunkte = new THREE.Points(fGeo, fMat); fPunkte.frustumCulled = false; scene.add(fPunkte);
const funkenL = [];
export function funken(pos, n = 30, o = {}) {
  const { farbe = [1, .8, .3], kraft = 1.2, schwer = 4, leben = .6, staub = false } = o;
  for (let i = 0; i < n; i++) {
    if (funkenL.length >= MAXF) funkenL.shift();
    const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, v = kraft * (.3 + Math.random() * .7);
    funkenL.push({ p: pos.clone(), v: new THREE.Vector3(Math.cos(a) * Math.cos(b) * v, Math.abs(Math.sin(b)) * v * (staub ? .3 : 1) + (staub ? .1 : .3), Math.sin(a) * Math.cos(b) * v), l: leben * (.5 + Math.random() * .5), l0: leben, farbe, schwer, staub });
  }
}
function funkenUpdate(dt) {
  for (let i = funkenL.length - 1; i >= 0; i--) { const f = funkenL[i]; f.l -= dt; if (f.l <= 0) { funkenL.splice(i, 1); continue; } f.v.y -= f.schwer * dt; f.v.multiplyScalar(f.staub ? 1 - 2 * dt : 1 - .5 * dt); f.p.addScaledVector(f.v, dt); }
  for (let i = 0; i < MAXF; i++) {
    const f = funkenL[i];
    if (f) { fPos[i * 3] = f.p.x; fPos[i * 3 + 1] = f.p.y; fPos[i * 3 + 2] = f.p.z; const k = f.l / f.l0; fCol[i * 3] = f.farbe[0] * k; fCol[i * 3 + 1] = f.farbe[1] * k * k; fCol[i * 3 + 2] = f.farbe[2] * k * k; }
    else { fPos[i * 3 + 1] = -99; }
  }
  fGeo.attributes.position.needsUpdate = true; fGeo.attributes.color.needsUpdate = true;
}
/* kurzes Aufleuchten eines Objekts */
const blitze = [];
export function aufleuchten(obj, farbe = 0xffffaa, dauer = .25) { obj.traverse(c => { if (c.isMesh && c.material && c.material.emissive) blitze.push({ m: c.material, t: dauer, d: dauer, f: new THREE.Color(farbe), alt: c.material.emissive.clone() }); }); }
function blitzeUpdate(dt) { for (let i = blitze.length - 1; i >= 0; i--) { const b = blitze[i]; b.t -= dt; const k = Math.max(0, b.t / b.d); b.m.emissive.copy(b.alt).lerp(b.f, k); if (b.t <= 0) { b.m.emissive.copy(b.alt); blitze.splice(i, 1); } } }

/* ---------- Überblendung & Augenlider (am Kopf) ---------- */
const blende = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 1, depthTest: false, depthWrite: false }));
blende.position.z = -.12; blende.renderOrder = 999; kamera.add(blende);
const lidO = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ color: 0x000000, depthTest: false, depthWrite: false })), lidU = lidO.clone();
lidO.position.set(0, 1, -.11); lidU.position.set(0, -1, -.11); lidO.renderOrder = lidU.renderOrder = 998; kamera.add(lidO); kamera.add(lidU);
let blendeZiel = 1, lidAuf = 0, lidZiel = 0;
export const sicht = {
  blende(z, s = .6) { blendeZiel = z; this.bt = s; return warte(s + .05); }, bt: .6,
  augen(z) { lidZiel = z; },
  async aufwachen() { blendeZiel = 0; this.bt = .3; lidZiel = 0; lidAuf = 0; await warte(.6); for (const [z, d] of [[.35, .7], [.05, .25], [.6, .6], [.1, .2], [1, .9]]) { lidZiel = z; await warte(d); } }
};
function sichtUpdate(dt) {
  const o = blende.material.opacity; blende.material.opacity = o + clamp(blendeZiel - o, -dt / sicht.bt, dt / sicht.bt); blende.visible = blende.material.opacity > .003;
  lidAuf += (lidZiel - lidAuf) * Math.min(1, dt * 6);
  const k = lidAuf; lidO.position.y = 1 + k * .2; lidU.position.y = -lidO.position.y; lidO.visible = lidU.visible = k < .999;
}

/* ---------- Ablauf-Helfer ---------- */
const warter = [];
export const bis = fn => new Promise(res => warter.push({ fn, res }));
export const warte = s => { const ende = zeit() + s; return bis(() => zeit() >= ende); };

/* ---------- Aufgaben-HUD (am Kopf, unten) ---------- */
const hud = panel(.5, .1, 720); hud.mesh.position.set(0, -.25, -.7); hud.mesh.material.depthTest = false; hud.mesh.renderOrder = 990; kamera.add(hud.mesh);
let hudText = null, hudKopf = '', hudPuls = 0;
export function aufgabe(text, kopf = 'AUFGABE') {
  hudText = text; hudKopf = kopf; hudPuls = 1; const { g, w, h } = hud; g.clearRect(0, 0, w, h);
  if (!text) { hud.auf(); return; }
  g.fillStyle = 'rgba(6,34,63,.88)'; g.fillRect(0, 0, w, h); g.fillStyle = CSS.gelb; g.fillRect(0, 0, 10, h);
  g.fillStyle = CSS.gelb; g.font = `14px ${PIXEL}`; g.fillText(kopf, 26, 34);
  g.fillStyle = '#fff'; let gr = 38, z = umbruch(g, text, w - 50); g.font = `${gr}px ${TEXT}`; z = umbruch(g, text, w - 50); if (z.length > 2) { gr = 30; g.font = `${gr}px ${TEXT}`; z = umbruch(g, text, w - 50); } z.slice(0, 3).forEach((l, i) => g.fillText(l, 26, (z.length > 2 ? 70 : 80) + i * (gr + 2)));
  hud.auf();
}
/* Fortschrittsanzeige: Quest-Liste oben links im Sichtfeld */
const qp = panel(.19, .17, 360); qp.mesh.position.set(-.5, .29, -.72); qp.mesh.material.depthTest = false; qp.mesh.renderOrder = 990; kamera.add(qp.mesh);
export const Quests = {
  liste: [], titel: '',
  zeigen(an) { qp.mesh.visible = an; },
  setzen(titel, liste) { this.titel = titel; this.liste = liste.map(t => ({ t, fertig: false })); this.mal(); },
  fertig(i) { if (this.liste[i] && !this.liste[i].fertig) { this.liste[i].fertig = true; this.mal(); Ton.quest(); toast('QUEST GESCHAFFT!', this.liste[i].t); } },
  mal() {
    const { g, w, h } = qp; g.clearRect(0, 0, w, h); if (!this.liste.length) { qp.auf(); return; }
    g.fillStyle = 'rgba(6,34,63,.82)'; g.fillRect(0, 0, w, h); g.fillStyle = CSS.lime; g.font = `12px ${PIXEL}`; g.fillText(this.titel, 14, 26);
    this.liste.forEach((q, i) => { const y = 58 + i * 46; g.fillStyle = q.fertig ? CSS.gruen : '#33506e'; g.fillRect(14, y - 18, 22, 22); if (q.fertig) { g.fillStyle = '#fff'; g.font = `14px ${PIXEL}`; g.fillText('✓', 17, y); } g.fillStyle = q.fertig ? CSS.gedimmt : '#fff'; g.font = `26px ${TEXT}`; g.fillText(q.t, 46, y); });
    qp.auf();
  }
};
/* Toast: großes Banner kurz vor den Augen */
const tp = panel(.42, .1, 640); tp.mesh.position.set(0, .12, -.65); tp.mesh.material.depthTest = false; tp.mesh.renderOrder = 995; tp.mesh.visible = false; kamera.add(tp.mesh);
let toastT = 0;
export function toast(kopf, text = '', farbe = CSS.gelb) {
  const { g, w, h } = tp; g.clearRect(0, 0, w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = farbe; g.fillRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#1d1d1b'; g.font = `24px ${PIXEL}`; g.textAlign = 'center'; g.fillText(kopf, w / 2, 58); let gr = 34; do { g.font = `${gr}px ${TEXT}`; gr -= 2; } while (gr > 16 && g.measureText(text).width > w - 30); g.fillText(text, w / 2, 112); g.textAlign = 'left';
  tp.auf(); tp.mesh.visible = true; toastT = 2.4;
}

/* ---------- Eingabe: Maus (PC) ---------- */
const ray = new THREE.Raycaster(), maus = new THREE.Vector2(9, 9);
export const blick = { yaw: 0, pitch: -.15, min: -1.25, max: .9 };
let ziehen = null;
/** Werkzeugführung: kontinuierlicher Strahl + Halten (Schweißen, Feilen). PC: Maus halten, Mausrad = Brennerwinkel. VR: Controller/Hand, Kneifen halten. */
export const werkzeug = { modus: false, halt: false, ray: new THREE.Raycaster(), vr: false, quelle: null, winkelPC: 70, rad: 0 };
renderer.domElement.addEventListener('pointerdown', e => { Ton.an(); if (werkzeug.modus && !renderer.xr.isPresenting) werkzeug.halt = true; ziehen = { x: e.clientX, y: e.clientY, bewegt: false, wz: werkzeug.modus }; });
addEventListener('pointerup', () => { werkzeug.halt = false; });
addEventListener('wheel', e => { if (werkzeug.modus) { werkzeug.winkelPC = clamp(werkzeug.winkelPC - Math.sign(e.deltaY) * 3, 20, 110); werkzeug.rad++; } }, { passive: true });
addEventListener('keydown', e => { if (!werkzeug.modus) return; if (e.key === 'w' || e.key === 'ArrowUp') werkzeug.winkelPC = clamp(werkzeug.winkelPC + 3, 20, 110); if (e.key === 's' || e.key === 'ArrowDown') werkzeug.winkelPC = clamp(werkzeug.winkelPC - 3, 20, 110); });
addEventListener('pointermove', e => {
  maus.x = e.clientX / innerWidth * 2 - 1; maus.y = -(e.clientY / innerHeight) * 2 + 1;
  if (ziehen && !renderer.xr.isPresenting) { const dx = e.clientX - ziehen.x, dy = e.clientY - ziehen.y; if (Math.abs(dx) + Math.abs(dy) > 5) ziehen.bewegt = true; if (ziehen.bewegt && !ziehen.wz) { blick.yaw -= dx * .0045; blick.pitch = clamp(blick.pitch - dy * .0045, blick.min, blick.max); ziehen.x = e.clientX; ziehen.y = e.clientY; } }
});
addEventListener('pointerup', () => { if (ziehen && !ziehen.bewegt && !renderer.xr.isPresenting) { ray.setFromCamera(maus, kamera); auswaehlen(ray); } ziehen = null; });
addEventListener('keydown', e => { if (e.key === 'ArrowLeft') blick.yaw += .2; if (e.key === 'ArrowRight') blick.yaw -= .2; });

/* ---------- Eingabe: VR (Controller oder Hände mit Kneifen) ---------- */
const handMat = new THREE.MeshLambertMaterial({ color: 0xf0c6a4 });
const gelenkGeo = new THREE.BoxGeometry(.014, .014, .014);
const tmpM = new THREE.Matrix4();
export const zeiger = [0, 1].map(i => {
  const c = renderer.xr.getController(i); spieler.add(c);
  const linie = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: F.cyan, transparent: true, opacity: .7 }));
  linie.scale.z = 3; c.add(linie);
  const punkt = new THREE.Mesh(new THREE.RingGeometry(.006, .012, 16), new THREE.MeshBasicMaterial({ color: F.gelb, side: THREE.DoubleSide, depthTest: false })); punkt.renderOrder = 997; scene.add(punkt); punkt.visible = false;
  c.addEventListener('selectstart', () => { c.userData.drueckt = true; });
  c.addEventListener('selectend', () => { c.userData.drueckt = false; });
  c.addEventListener('select', () => { Ton.an(); const r = new THREE.Raycaster(); strahl(c, r); auswaehlen(r); });
  c.addEventListener('connected', e => { c.userData.hand = !!(e.data && e.data.hand); c.userData.verbunden = true; });
  c.addEventListener('disconnected', () => { c.userData.verbunden = false; });
  // Hände als Pixel-Würfel je Gelenk (ohne externe Modelle)
  const hand = renderer.xr.getHand(i); spieler.add(hand);
  const gelenke = new THREE.InstancedMesh(gelenkGeo, handMat, 25); gelenke.frustumCulled = false; scene.add(gelenke); gelenke.visible = false;
  return { c, linie, punkt, hand, gelenke, pokeT: 0 };
});
const GELENKE = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', 'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip', 'middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip', 'ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip', 'pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'];
function strahl(c, r) { tmpM.identity().extractRotation(c.matrixWorld); r.ray.origin.setFromMatrixPosition(c.matrixWorld); r.ray.direction.set(0, 0, -1).applyMatrix4(tmpM); }
function treffer(r) { const t = r.intersectObjects(klickbar, false).filter(h => { let o = h.object; while (o) { if (!o.visible) return false; o = o.parent; } return true; }); return t[0] || null; }
function auswaehlen(r) { const t = treffer(r); if (t) aktiviere(t); }
function knopfBlitz(p, kn) {
  const g = p.g, x = Math.max(0, kn.x | 0), y = Math.max(0, kn.y | 0), w = Math.min(p.w - x, kn.w | 0), h = Math.min(p.h - y, kn.h | 0); if (w <= 0 || h <= 0) return;
  const alt = g.getImageData(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x, y, w, h); p.auf(); const v = p.v;
  setTimeout(() => { if (p.v === v) { g.putImageData(alt, x, y); p.auf(); } }, 140);
}
function aktiviere(t) {
  const w = t.object.userData.wurzel; if (!w || !w.userData.klick) return;
  const k = w.userData.klick;
  if (w.userData.panel && w.userData.panel.knoepfe.length && t.uv) { const p = w.userData.panel, x = t.uv.x * p.w, y = (1 - t.uv.y) * p.h; const kn = p.knoepfe.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6); if (kn) { Ton.klick(); knopfBlitz(p, kn); kn.aktion(kn); return; } if (!k.aktion) return; }
  if (k.aktion) { Ton.klick(); k.aktion(t); }
}
/* Stupsen mit dem Zeigefinger (Poke) */
const tipP = new THREE.Vector3(), boxT = new THREE.Box3();
function pokePruefen(z, dt) {
  z.pokeT -= dt; if (z.pokeT > 0) return;
  const tip = z.hand.joints && z.hand.joints['index-finger-tip']; if (!tip || !tip.visible) return;
  tip.getWorldPosition(tipP);
  for (const m of klickbar) {
    const w = m.userData.wurzel; if (!w || !w.userData.klick || !w.userData.klick.poke) continue;
    let o = m, sichtbar = true; while (o) { if (!o.visible) { sichtbar = false; break; } o = o.parent; } if (!sichtbar) continue;
    boxT.setFromObject(m).expandByScalar(.012);
    if (boxT.containsPoint(tipP)) {
      z.pokeT = .45;
      if (w.userData.panel) { const n = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld), r = new THREE.Raycaster(tipP.clone().addScaledVector(n, .06), n.clone().negate(), 0, .2); const h = r.intersectObject(m, false)[0]; if (h) aktiviere(h); }
      else { aktiviere({ object: m, point: tipP.clone() }); aufleuchten(w); }
      return;
    }
  }
}
let hover = null;
export const hoverInfo = { name: null, pos: new THREE.Vector3() };
const schild = panel(.36, .06, 480); schild.mesh.visible = false; schild.mesh.renderOrder = 996; schild.mesh.material.depthTest = false; scene.add(schild.mesh);
let schildName = null;
function schildZeigen(text, pos) {
  if (schildName !== text) { schildName = text; const { g, w, h } = schild; g.clearRect(0, 0, w, h); g.font = `18px ${PIXEL}`; const tw = Math.min(w - 10, g.measureText(text).width + 36); const x0 = (w - tw) / 2; g.fillStyle = '#000'; g.fillRect(x0, 0, tw, h); g.fillStyle = CSS.gelb; g.fillRect(x0 + 4, 4, tw - 8, h - 8); g.fillStyle = '#000'; g.textAlign = 'center'; g.fillText(text, w / 2, h / 2 + 8); g.textAlign = 'left'; schild.auf(); }
  schild.mesh.position.copy(pos); schild.mesh.visible = true; schild.mesh.lookAt(kamera.getWorldPosition(new THREE.Vector3()));
}
function leuchten(obj, an) { obj.traverse(c => { if (c.isMesh && c.material && c.material.emissive && !c.userData.festLeuchten) { if (an) { if (!c.userData.e0) c.userData.e0 = c.material.emissive.getHex(); c.material.emissive.setHex(0x3a3a10); } else if (c.userData.e0 !== undefined) { c.material.emissive.setHex(c.userData.e0); } } }); }
const tmpV = new THREE.Vector3();
function werkzeugPruefen() {
  if (!werkzeug.modus) return;
  if (renderer.xr.isPresenting) { const z = zeiger.find(z => z.c.userData.verbunden && z.c.userData.drueckt) || zeiger.slice().reverse().find(z => z.c.userData.verbunden) || zeiger[1]; strahl(z.c, werkzeug.ray); werkzeug.halt = !!z.c.userData.drueckt; werkzeug.vr = true; werkzeug.quelle = z.c; }
  else { werkzeug.ray.setFromCamera(maus, kamera); werkzeug.vr = false; werkzeug.quelle = null; }
}
function hoverPruefen(dt) {
  werkzeugPruefen();
  let t = null;
  if (renderer.xr.isPresenting) {
    for (const z of zeiger) {
      const r = new THREE.Raycaster(); strahl(z.c, r); const h = z.c.userData.verbunden ? treffer(r) : null;
      z.punkt.visible = !!h; z.linie.visible = !!z.c.userData.verbunden;
      if (h) { z.punkt.position.copy(h.point); z.punkt.lookAt(kamera.getWorldPosition(tmpV)); z.linie.scale.z = h.distance; z.linie.material.color.setHex(F.gelb); t = t || h; } else { z.linie.scale.z = 3; z.linie.material.color.setHex(F.cyan); }
      // Hand zeichnen
      const j = z.hand.joints; const sichtbar = j && j['wrist'] && j['wrist'].visible; z.gelenke.visible = !!sichtbar;
      if (sichtbar) { GELENKE.forEach((n, k) => { const g2 = j[n]; if (g2) { g2.updateMatrixWorld(); z.gelenke.setMatrixAt(k, g2.matrixWorld); } }); z.gelenke.instanceMatrix.needsUpdate = true; pokePruefen(z, dt); }
    }
  } else { ray.setFromCamera(maus, kamera); t = treffer(ray); renderer.domElement.style.cursor = t ? 'pointer' : (ziehen ? 'grabbing' : 'grab'); }
  const w = t ? t.object.userData.wurzel : null;
  if (hover && hover !== w) leuchten(hover, false);
  if (w && w !== hover) { leuchten(w, true); Ton.hover(); }
  hover = w;
  const k = w && w.userData.klick;
  if (k && k.name) { w.getWorldPosition(tmpV); tmpV.y += (k.schildHoehe ?? .12); schildZeigen(k.name, tmpV); } else schild.mesh.visible = false;
}

/* ---------- Animations-Registry ---------- */
const jedesBild = new Set();
export const animiere = fn => { jedesBild.add(fn); return () => jedesBild.delete(fn); };
export const tweens = [];
export function tween(dauer, fn, ease = t => t * t * (3 - 2 * t)) { return new Promise(res => tweens.push({ t: 0, dauer, fn, ease, res })); }

/* ---------- Hauptschleife ---------- */
renderer.setAnimationLoop(() => {
  const dt = Math.min(.05, uhr.getDelta());
  for (let i = warter.length - 1; i >= 0; i--) if (warter[i].fn()) { const w = warter.splice(i, 1)[0]; w.res(); }
  for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; tw.t = Math.min(1, tw.t + dt / tw.dauer); tw.fn(tw.ease(tw.t)); if (tw.t >= 1) { tweens.splice(i, 1); tw.res(); } }
  if (!renderer.xr.isPresenting) { kamera.rotation.order = 'YXZ'; kamera.rotation.y = blick.yaw; kamera.rotation.x = blick.pitch; }
  for (const fn of jedesBild) fn(dt, zeit());
  funkenUpdate(dt); blitzeUpdate(dt); sichtUpdate(dt);
  if (toastT > 0) { toastT -= dt; const s = toastT > 2.2 ? 1 + (toastT - 2.2) * 2 : 1; tp.mesh.scale.setScalar(s); if (toastT <= 0) tp.mesh.visible = false; }
  if (hudPuls > 0) { hudPuls -= dt * 2; hud.mesh.scale.setScalar(1 + Math.max(0, hudPuls) * .08); }
  hoverPruefen(dt); Ton.hoerer();
  renderer.render(scene, kamera);
});

/* ---------- VR starten ---------- */
export async function vrStarten(vorhanden) {
  const s = vorhanden || await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
  let raum = 'local-floor'; try { await s.requestReferenceSpace('local-floor'); } catch (e) { raum = 'local'; }
  renderer.xr.setReferenceSpaceType(raum); await renderer.xr.setSession(s);
  try { renderer.xr.setFoveation(.6); } catch (e) {}
  kamera.position.set(0, 0, 0);
  // Sitzhöhe: Welt so verschieben, dass die Augen auf AUGE liegen
  await warte(.6);
  const p = new THREE.Vector3(); renderer.xr.getCamera().getWorldPosition(p);
  if (raum === 'local') spieler.position.y = AUGE - p.y; else if (p.y > .5) spieler.position.y = AUGE - p.y;
  s.addEventListener('end', () => location.reload());
}
export function sitzKalibrieren() { const p = new THREE.Vector3(); renderer.xr.getCamera().getWorldPosition(p); if (renderer.xr.isPresenting && p.y > .3) spieler.position.y += AUGE - p.y; }

window.__kern = { klickbar, Quests, zeiger, blick, sicht, werkzeug, maus };
