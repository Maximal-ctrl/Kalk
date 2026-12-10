/* =========================================================================
   STROM DRAUF! – Spiel 3 · WebXR · Elektroniker/-in für Betriebstechnik
   Ablauf: Begrüßung → Lampe verdrahten → Schaltschrank kennenlernen → Fehlerfall Band 2
   Bedienung VR: Zeigen + Kneifen (Handtracking) oder Controller-Trigger.
   Bedienung PC: Maus ziehen = umsehen, klicken = auswählen.
   ========================================================================= */
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';

const F = { blau: 0x0460ad, cyan: 0x70ceec, nacht: 0x06223f, kalk: 0xf4f2ec, gelb: 0xffd21f, rot: 0xe2453b, gruen: 0x5fb35a, stahl: 0x7d8a93, orange: 0xf59a1e };
const CSS = { blau: '#0460ad', cyan: '#70ceec', nacht: '#06223f', kalk: '#f4f2ec', gelb: '#ffd21f', rot: '#e2453b', gruen: '#5fb35a', dunkel: '#033f73' };
const PIXEL = '"Press Start 2P", monospace', TEXT = '"Jersey 15", system-ui, sans-serif';

/* ---------- Grundgerüst ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fd3ea); scene.fog = new THREE.Fog(0x9fd3ea, 12, 30);
const kamera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, .05, 60);
const spieler = new THREE.Group(); spieler.add(kamera); scene.add(spieler); kamera.position.set(0, 1.6, 0);
addEventListener('resize', () => { kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8579, 1.6));
const sonne = new THREE.DirectionalLight(0xffffff, 1.4); sonne.position.set(3, 6, 2); scene.add(sonne);

/* ---------- Pixel-Texturen ---------- */
function pixelTextur(w, h, mal) { const c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; }
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const bodenTex = pixelTextur(64, 64, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = hash(x, y); g.fillStyle = (x % 32 === 0 || y % 32 === 0) ? '#5d6064' : r > .9 ? '#9a9c9e' : r < .1 ? '#7d8084' : '#8a8d90'; g.fillRect(x, y, 1, 1); } });
bodenTex.wrapS = bodenTex.wrapT = THREE.RepeatWrapping; bodenTex.repeat.set(10, 10);
const wandTex = pixelTextur(32, 32, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = hash(x + 9, y); g.fillStyle = y % 16 === 0 ? '#c9c4b6' : r > .92 ? '#ffffff' : '#e9e6dd'; g.fillRect(x, y, 1, 1); } });
wandTex.wrapS = wandTex.wrapT = THREE.RepeatWrapping; wandTex.repeat.set(8, 2);
const mat = (farbe, o = {}) => new THREE.MeshLambertMaterial({ color: farbe, ...o });
function box(w, h, d, farbe, x = 0, y = 0, z = 0, eltern = scene) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof farbe === 'object' ? farbe : mat(farbe)); m.position.set(x, y, z); eltern.add(m); return m; }
function zyl(r, h, farbe, x = 0, y = 0, z = 0, eltern = scene, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat(farbe)); m.position.set(x, y, z); eltern.add(m); return m; }

/* ---------- Halle ---------- */
const boden = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshLambertMaterial({ map: bodenTex })); boden.rotation.x = -Math.PI / 2; scene.add(boden);
for (const [x, z, ry] of [[0, -6, 0], [-6, 0, Math.PI / 2], [6, 0, -Math.PI / 2], [0, 6, Math.PI]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), new THREE.MeshLambertMaterial({ map: wandTex })); w.position.set(x, 2.25, z); w.rotation.y = ry; scene.add(w); }
box(12, .5, .05, F.blau, 0, 3.2, -5.97);
for (let i = -2; i <= 2; i++) { box(.25, .05, 1.6, 0xfffbe6, i * 2.2, 4.3, -1, new THREE.MeshBasicMaterial({ color: 0xfffbe6 })); }
// Gelbe Sicherheitslinien
for (const [x, z, w, d] of [[0, -3.2, 6, .08], [-3, -1.5, .08, 3.4], [3, -1.5, .08, 3.4]]) box(w, .01, d, F.gelb, x, .006, z);
// Förderband rechts (Fehlerfall)
const band = new THREE.Group(); band.position.set(3.6, 0, -2.6); band.rotation.y = -.5; scene.add(band);
box(3, .08, .7, 0x2d3236, 0, .85, 0, band); box(3.1, .12, .05, F.stahl, 0, .85, .38, band); box(3.1, .12, .05, F.stahl, 0, .85, -.38, band);
const rollen = []; for (let i = -1.4; i <= 1.4; i += .35) { const r = zyl(.06, .66, F.stahl, i, .78, 0, band, 10); r.rotation.x = Math.PI / 2; rollen.push(r); }
for (const x of [-1.3, 1.3]) for (const z of [-.3, .3]) box(.06, .8, .06, F.stahl, x, .4, z, band);
const motor = box(.35, .3, .3, F.blau, 1.6, .9, .55, band); box(.08, .08, .3, F.stahl, 1.6, .9, .35, band);
const bandLampe = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshBasicMaterial({ color: F.rot })); bandLampe.position.set(1.6, 1.15, .55); band.add(bandLampe);
const steine = []; for (let i = 0; i < 9; i++) { const s = box(.14, .1, .14, 0xe6e1d3, -1.4 + i * .33, .95, (hash(i, 2) - .5) * .3, band); s.rotation.y = hash(i, 3) * 3; steine.push(s); }
let bandLaeuft = false;

/* ---------- Klickbare Dinge ---------- */
const klickbar = [];
function klick(obj, name, aktion, o = {}) { obj.userData.klick = { name, aktion, ...o }; obj.traverse(c => { if (c.isMesh) { c.userData.wurzel = obj; klickbar.push(c); } }); return obj; }
function entklick(obj) { obj.traverse(c => { const i = klickbar.indexOf(c); if (i >= 0) klickbar.splice(i, 1); }); }

/* ---------- Text-Panels (Canvas → Textur) ---------- */
function panel(bm, hm, px = 512) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * hm / bm);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(bm, hm), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  return { mesh, c, g: c.getContext('2d'), auf() { tex.needsUpdate = true; } };
}
function umbruch(g, text, maxB) { const w = text.split(' '), z = []; let l = ''; for (const x of w) { const t = l ? l + ' ' + x : x; if (g.measureText(t).width > maxB && l) { z.push(l); l = x; } else l = t; } if (l) z.push(l); return z; }
function rahmen(g, w, h, farbe = CSS.nacht, rand = CSS.cyan) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = farbe; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = rand; g.fillRect(6, 6, w - 12, 8); }

/* Sprechpanel über Mia */
const rede = panel(1.3, .5, 640); scene.add(rede.mesh);
let redeKnopf = null;
function redeZeichnen(name, text, knopf) {
  const { g, c } = rede, w = c.width, h = c.height;
  g.clearRect(0, 0, w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = CSS.kalk; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = CSS.blau; g.fillRect(6, 6, w - 12, 6);
  g.fillStyle = CSS.blau; g.font = `14px ${PIXEL}`; g.fillText(name, 22, 38);
  g.fillStyle = CSS.nacht; g.font = `34px ${TEXT}`; umbruch(g, text, w - 44).slice(0, 4).forEach((z, i) => g.fillText(z, 22, 80 + i * 36));
  if (knopf) { g.fillStyle = '#000'; g.fillRect(w - 214, h - 64, 196, 50); g.fillStyle = CSS.cyan; g.fillRect(w - 210, h - 60, 188, 42); g.fillStyle = CSS.dunkel; g.font = `14px ${PIXEL}`; g.fillText(knopf, w - 196, h - 32); }
  rede.auf();
}
/* Aufgaben-Leiste (immer im Blick, am Kopf befestigt) */
const ziel = panel(.6, .09, 640); ziel.mesh.position.set(0, -.32, -.9); kamera.add(ziel.mesh);
function zielSetzen(t) { const { g, c } = ziel; g.clearRect(0, 0, c.width, c.height); if (!t) { ziel.auf(); return; } g.fillStyle = '#000000cc'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = CSS.gelb; g.fillRect(0, 0, 8, c.height); g.fillStyle = '#fff'; g.font = `30px ${TEXT}`; g.fillText('🎯 ' + t, 20, 62); ziel.auf(); }
/* Hover-Schild */
const schild = panel(.5, .08, 512); schild.mesh.visible = false; scene.add(schild.mesh);
function schildZeigen(text, pos) { const { g, c } = schild; g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = CSS.gelb; g.fillRect(4, 4, c.width - 8, c.height - 8); g.fillStyle = '#000'; g.font = `16px ${PIXEL}`; g.textAlign = 'center'; g.fillText(text, c.width / 2, 52); g.textAlign = 'left'; schild.auf(); schild.mesh.position.copy(pos); schild.mesh.visible = true; }

/* ---------- Mia ---------- */
const mia = new THREE.Group(); mia.position.set(-1.1, 0, -1.9); scene.add(mia);
box(.34, .5, .2, F.blau, 0, 1.15, 0, mia); box(.36, .06, .22, 0xe6e6e6, 0, 1.2, 0, mia);
box(.14, .72, .16, 0x33475b, -.09, .45, 0, mia); box(.14, .72, .16, 0x33475b, .09, .45, 0, mia);
const kopf = box(.24, .26, .24, 0xf3cfb0, 0, 1.55, 0, mia); box(.27, .1, .27, 0x1a78c4, 0, 1.71, 0, mia); box(.3, .03, .3, 0x1a78c4, 0, 1.66, 0, mia);
box(.04, .04, .01, 0x1d1d1b, -.05, 1.57, .121, mia); box(.04, .04, .01, 0x1d1d1b, .05, 1.57, .121, mia); box(.08, .02, .01, 0x8a3b2e, 0, 1.49, .121, mia);
box(.08, .3, .08, 0x2b1d14, .13, 1.45, -.1, mia);
const armL = box(.08, .45, .1, F.blau, -.22, 1.12, 0, mia), armR = box(.08, .45, .1, F.blau, .22, 1.12, 0, mia);
rede.mesh.position.set(-1.1, 2.15, -1.75);

/* ---------- Ablauf-Helfer ---------- */
const warter = [];
const bis = fn => new Promise(res => warter.push({ fn, res }));
const warte = s => { const ende = uhr.getElapsedTime() + s; return bis(() => uhr.getElapsedTime() >= ende); };
let weiterGedrueckt = false;
async function sag(text, { knopf = null, dauer = null, name = 'MIA · AZUBI ELEKTRONIK' } = {}) {
  redeZeichnen(name, text, knopf || 'WEITER ▶'); weiterGedrueckt = false; redeKnopf = true; sprechT = 0;
  const d = dauer ?? Math.min(6, 1.8 + text.length * .045);
  const t0 = uhr.getElapsedTime();
  await bis(() => weiterGedrueckt || (!knopf && uhr.getElapsedTime() - t0 > d));
  redeKnopf = null; Ton.klick();
}
klick(rede.mesh, 'WEITER', () => { if (redeKnopf) weiterGedrueckt = true; });
let sprechT = 99;

/* ---------- Ton (kleiner Synthesizer) ---------- */
const Ton = {
  ctx: null, an() { if (!this.ctx) try { this.ctx = new AudioContext(); } catch (e) {} if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  t(f, d, typ = 'square', v = .08, f2 = null, s = 0) { if (!this.ctx) return; const t = this.ctx.currentTime + s, o = this.ctx.createOscillator(), a = this.ctx.createGain(); o.type = typ; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(this.ctx.destination); o.start(t); o.stop(t + d + .02); },
  klick() { this.t(900, .04, 'square', .05); }, ok() { [523, 659, 784].forEach((f, i) => this.t(f, .12, 'square', .07, null, i * .08)); },
  fehler() { this.t(220, .25, 'sawtooth', .08, 110); }, summ(an) { this.t(an ? 120 : 200, .4, 'sawtooth', .06, an ? 240 : 80); }
};

/* ---------- Eingabe: Maus (PC) ---------- */
const ray = new THREE.Raycaster(), maus = new THREE.Vector2();
let yaw = 0, pitch = -.12, ziehen = null;
renderer.domElement.addEventListener('pointerdown', e => { Ton.an(); ziehen = { x: e.clientX, y: e.clientY, bewegt: false }; });
addEventListener('pointermove', e => {
  maus.x = e.clientX / innerWidth * 2 - 1; maus.y = -(e.clientY / innerHeight) * 2 + 1;
  if (ziehen && !renderer.xr.isPresenting) { const dx = e.clientX - ziehen.x, dy = e.clientY - ziehen.y; if (Math.abs(dx) + Math.abs(dy) > 4) ziehen.bewegt = true; yaw -= dx * .004; pitch = Math.max(-1.2, Math.min(1, pitch - dy * .004)); ziehen.x = e.clientX; ziehen.y = e.clientY; }
});
addEventListener('pointerup', () => { if (ziehen && !ziehen.bewegt && !renderer.xr.isPresenting) { ray.setFromCamera(maus, kamera); auswaehlen(ray); } ziehen = null; });

/* ---------- Eingabe: VR (Controller oder Hände mit Kneifgeste) ---------- */
const handFabrik = new XRHandModelFactory();
const zeiger = [0, 1].map(i => {
  const c = renderer.xr.getController(i); spieler.add(c);
  const linie = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: F.cyan }));
  linie.scale.z = 4; c.add(linie);
  const punkt = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), new THREE.MeshBasicMaterial({ color: F.gelb })); scene.add(punkt); punkt.visible = false;
  c.addEventListener('select', () => { Ton.an(); const r = new THREE.Raycaster(); strahl(c, r); auswaehlen(r); });
  const hand = renderer.xr.getHand(i); hand.add(handFabrik.createHandModel(hand, 'mesh')); spieler.add(hand);
  return { c, linie, punkt };
});
const tmpM = new THREE.Matrix4();
function strahl(c, r) { tmpM.identity().extractRotation(c.matrixWorld); r.ray.origin.setFromMatrixPosition(c.matrixWorld); r.ray.direction.set(0, 0, -1).applyMatrix4(tmpM); }
let hover = null;
function treffer(r) { const t = r.intersectObjects(klickbar, false).filter(h => h.object.visible); return t[0] || null; }
function auswaehlen(r) { const t = treffer(r); if (!t) return; const w = t.object.userData.wurzel; if (w && w.userData.klick && w.userData.klick.aktion) { Ton.klick(); w.userData.klick.aktion(t); } }
function hoverPruefen() {
  let t = null;
  if (renderer.xr.isPresenting) { for (const z of zeiger) { const r = new THREE.Raycaster(); strahl(z.c, r); const h = treffer(r); z.punkt.visible = !!h; if (h) { z.punkt.position.copy(h.point); z.linie.scale.z = h.distance; t = t || h; } else z.linie.scale.z = 4; } }
  else { ray.setFromCamera(maus, kamera); t = treffer(ray); renderer.domElement.style.cursor = t ? 'pointer' : 'grab'; }
  const w = t ? t.object.userData.wurzel : null;
  if (hover && hover !== w) leuchten(hover, false);
  hover = w;
  if (w) { leuchten(w, true); const k = w.userData.klick; if (k.name && k.name !== 'WEITER') { const p = new THREE.Vector3(); w.getWorldPosition(p); p.y += (k.schildHoehe ?? .14); schildZeigen(k.name, p); schild.mesh.lookAt(kamera.getWorldPosition(new THREE.Vector3())); } else schild.mesh.visible = false; }
  else schild.mesh.visible = false;
}
function leuchten(obj, an) { obj.traverse(c => { if (c.isMesh && c.material && c.material.emissive && !c.userData.gewaehlt) c.material.emissive.setHex(an ? 0x333300 : 0); }); }

/* =========================================================================
   Station A: Lampe verdrahten
   ========================================================================= */
const brett = new THREE.Group(); brett.position.set(0, 1.25, -1.05); brett.rotation.x = -.35; scene.add(brett); brett.visible = false;
box(.9, .6, .03, 0xd9c79e, 0, 0, 0, brett);
const tisch = box(1.2, .06, .7, 0x8a6a4a, 0, .85, -1.15); tisch.visible = false; const tischBeine = []; for (const x of [-.55, .55]) for (const z of [-.3, .3]) { const b = box(.05, .85, .05, 0x5a4a3a, x, .42, -1.15 + z); b.visible = false; tischBeine.push(b); }
const KLEMMEN = {};
function klemme(id, label, x, y, farbe) {
  const k = box(.045, .045, .03, farbe, x, y, .03, brett);
  const p = panel(.09, .03, 128); p.g.fillStyle = '#000'; p.g.font = `22px ${PIXEL}`; p.g.textAlign = 'center'; p.g.fillText(label, 64, 32); p.auf(); p.mesh.position.set(x, y - .045, .017); brett.add(p.mesh);
  KLEMMEN[id] = k; klick(k, label, () => klemmeWaehlen(id), { schildHoehe: .1 }); return k;
}
// Einspeisung L / N, Taster S1, Lampe H1
box(.12, .3, .04, 0x2a2c30, -.34, 0, .02, brett);
klemme('L', 'L', -.34, .08, 0x8a5a2a); klemme('N', 'N', -.34, -.02, F.blau); klemme('PE', 'PE', -.34, -.12, 0x6fbf3a);
const taster = box(.12, .12, .05, 0xf4f2ec, 0, .12, .03, brett); const tasterKnopf = zyl(.035, .03, F.gruen, 0, .12, .07, brett, 14); tasterKnopf.rotation.x = Math.PI / 2;
klemme('S13', '13', -.04, .02, 0xb0b0b0); klemme('S14', '14', .04, .02, 0xb0b0b0);
const lampeFuss = zyl(.06, .05, 0x2a2c30, .3, .12, .04, brett, 14); lampeFuss.rotation.x = Math.PI / 2;
const lampeGlas = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 10), new THREE.MeshLambertMaterial({ color: 0xcccccc, emissive: 0x000000 })); lampeGlas.position.set(.3, .12, .09); brett.add(lampeGlas);
const lampeLicht = new THREE.PointLight(0xffe28a, 0, 1.5); lampeLicht.position.set(.3, .12, .15); brett.add(lampeLicht);
klemme('X1', 'X1', .26, .02, 0xb0b0b0); klemme('X2', 'X2', .34, .02, 0xb0b0b0);
const brettTitel = panel(.86, .07, 640); brettTitel.g.fillStyle = CSS.nacht; brettTitel.g.fillRect(0, 0, 640, 52); brettTitel.g.fillStyle = CSS.gelb; brettTitel.g.font = `18px ${PIXEL}`; brettTitel.g.fillText('ÜBUNGSBRETT: TASTER S1 → LAMPE H1', 18, 34); brettTitel.auf(); brettTitel.mesh.position.set(0, .26, .017); brett.add(brettTitel.mesh);
let gewaehlt = null; const kabel = [];
const RICHTIG = [['L', 'S13'], ['S14', 'X1'], ['X2', 'N']];
function klemmeWaehlen(id) {
  if (!brett.visible || verdrahtungFertig) return;
  if (!gewaehlt) { gewaehlt = id; KLEMMEN[id].userData.gewaehlt = true; KLEMMEN[id].material.emissive.setHex(0x886600); return; }
  if (gewaehlt === id) { KLEMMEN[id].userData.gewaehlt = false; KLEMMEN[id].material.emissive.setHex(0); gewaehlt = null; return; }
  const a = gewaehlt, b = id; KLEMMEN[a].userData.gewaehlt = false; KLEMMEN[a].material.emissive.setHex(0); gewaehlt = null;
  const vorhanden = kabel.findIndex(k => (k.a === a && k.b === b) || (k.a === b && k.b === a));
  if (vorhanden >= 0) { brett.remove(kabel[vorhanden].mesh); kabel.splice(vorhanden, 1); return; }
  const pa = KLEMMEN[a].position, pb = KLEMMEN[b].position, mitte = pa.clone().add(pb).multiplyScalar(.5); mitte.z += .07; mitte.y -= .04;
  const farbe = [a, b].includes('N') ? F.blau : [a, b].includes('PE') ? 0x6fbf3a : 0x6b3f1e;
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pa.clone().setZ(.05), mitte, pb.clone().setZ(.05)]), 20, .007, 6), mat(farbe)); brett.add(m);
  kabel.push({ a, b, mesh: m }); Ton.t(600, .05);
}
const verbunden = (a, b) => kabel.some(k => (k.a === a && k.b === b) || (k.a === b && k.b === a));
let verdrahtungFertig = false, lampeAn = false;
function lampe(an) { lampeAn = an; lampeGlas.material.color.setHex(an ? 0xfff2b0 : 0xcccccc); lampeGlas.material.emissive.setHex(an ? 0xffd040 : 0); lampeLicht.intensity = an ? 2.5 : 0; }
klick(taster, 'TASTER S1', () => tasterDruck());
klick(tasterKnopf, 'TASTER S1', () => tasterDruck());
let tasterZaehl = 0;
function tasterDruck() {
  if (!brett.visible) return; tasterKnopf.position.z = .06; setTimeout(() => tasterKnopf.position.z = .07, 150);
  const ok = RICHTIG.every(([a, b]) => verbunden(a, b)) && kabel.length === 3;
  if (verdrahtungFertig || ok) { verdrahtungFertig = true; lampe(true); Ton.ok(); tasterZaehl++; setTimeout(() => lampe(false), 900); }
  else { Ton.fehler(); fehlerZahl++; hinweis = 'falsch'; }
}

/* =========================================================================
   Station B + C: Schaltschrank (Kennenlernen und Fehlerfall)
   ========================================================================= */
const schrank = new THREE.Group(); schrank.position.set(0, 0, -1.35); scene.add(schrank); schrank.visible = false;
box(1, 1.9, .4, 0xd4d7da, 0, .95, -.2, schrank); box(.94, 1.84, .02, 0xeef0f1, 0, .95, -.0, schrank).material = mat(0xb9bec2);
const innen = new THREE.Group(); schrank.add(innen);
box(.9, .03, .03, F.stahl, 0, 1.45, .02, innen); box(.9, .03, .03, F.stahl, 0, 1.05, .02, innen); box(.9, .03, .03, F.stahl, 0, .65, .02, innen);
const TEILE = {};
function teil(id, name, w, h, farbe, x, y, info) { const m = box(w, h, .08, farbe, x, y, .07, innen); TEILE[id] = m; klick(m, name, () => teilGewaehlt(id), { info, schildHoehe: h / 2 + .06 }); return m; }
const sicherungen = ['F1', 'F2', 'F3'].map((id, i) => { const m = teil(id, 'SICHERUNG ' + id, .07, .14, 0xf4f2ec, -.36 + i * .09, 1.45, 'schützt Leitungen vor zu viel Strom'); box(.03, .03, .02, F.blau, 0, .03, .05, m); return m; });
teil('Q0', 'HAUPTSCHALTER Q0', .2, .2, 0xf4f2ec, .3, 1.45, 'schaltet den ganzen Schrank frei');
const q0Griff = box(.06, .16, .04, F.rot, 0, 0, .06, TEILE.Q0); box(.18, .04, .02, F.gelb, 0, 0, .045, TEILE.Q0);
teil('K1', 'SCHÜTZ K1', .1, .14, 0x3a3f44, -.25, 1.05, 'schaltet den Motor mit viel Strom');
teil('A1', 'SPS A1', .34, .16, 0x5a6066, .15, 1.05, 'der Computer, der die Anlage steuert');
const ledA1 = []; for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.015, .015, .01), new THREE.MeshBasicMaterial({ color: F.gruen })); l.position.set(-.12 + i * .03, .05, .045); TEILE.A1.add(l); ledA1.push(l); }
teil('X', 'KLEMMLEISTE X', .7, .08, 0xb0b5ba, 0, .65, 'hier kommen die Kabel von draußen an');
const schloss = box(.06, .08, .03, F.rot, .3, 1.29, .1, schrank); schloss.visible = false;
const schrankTitel = panel(.6, .07, 512); schrankTitel.g.fillStyle = CSS.gelb; schrankTitel.g.fillRect(0, 0, 512, 60); schrankTitel.g.fillStyle = '#000'; schrankTitel.g.font = `16px ${PIXEL}`; schrankTitel.g.fillText('⚡ SCHALTSCHRANK BAND 2', 16, 38); schrankTitel.auf(); schrankTitel.mesh.position.set(0, 1.83, .03); schrank.add(schrankTitel.mesh);
// Messgerät (Multimeter) neben dem Schrank
const messer = panel(.26, .34, 256); messer.mesh.position.set(.72, 1.25, -1.1); messer.mesh.rotation.y = -.4; scene.add(messer.mesh); messer.mesh.visible = false;
function messerZeigen(wert, gut) { const { g } = messer; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 335); g.fillStyle = CSS.gelb; g.fillRect(8, 8, 240, 319); g.fillStyle = '#1d2a1d'; g.fillRect(24, 40, 208, 90); g.fillStyle = gut == null ? '#7fdc7f' : gut ? '#7fdc7f' : '#ff7a6a'; g.font = `30px ${PIXEL}`; g.textAlign = 'center'; g.fillText(wert, 128, 100); g.fillStyle = '#000'; g.font = `12px ${PIXEL}`; g.fillText('MULTIMETER', 128, 30); g.fillText('Ω DURCHGANG', 128, 170); g.beginPath(); g.arc(128, 250, 48, 0, 7); g.fillStyle = '#333'; g.fill(); g.textAlign = 'left'; messer.auf(); }
// Ersatzsicherung
const ersatz = box(.07, .14, .07, 0xf4f2ec, -.62, 1.0, -1.05); ersatz.visible = false; box(.03, .03, .02, F.blau, 0, .03, .04, ersatz);
let ersatzInHand = false;

let quizFrage = null, quizAntwort = null, modus = null, defekt = 'F2', gemessen = new Set();
function teilGewaehlt(id) {
  if (modus === 'quiz') { quizAntwort = id; return; }
  if (modus === 'fehler') fehlerKlick(id);
}

/* =========================================================================
   Ablauf
   ========================================================================= */
let fehlerZahl = 0, hinweis = null, punkte = 0;
const uhr = new THREE.Clock();
async function ablauf() {
  const start = uhr.getElapsedTime();
  zielSetzen('Schau zu Mia (links) und hör zu');
  await sag('Hi, ich bin Mia! Ich lerne Elektronikerin für Betriebstechnik im Kalkwerk.', { dauer: 3.5 });
  await sag('Wir sorgen dafür, dass jede Maschine Strom hat und sicher läuft. Probier es selbst!', { dauer: 3.5 });

  /* --- A: Verdrahten --- */
  tisch.visible = true; tischBeine.forEach(b => b.visible = true); brett.visible = true;
  zielSetzen('Verbinde: L → 13, 14 → X1, X2 → N. Dann Taster drücken');
  await sag('Verdrahte die Lampe: Wähl zwei Klemmen nacheinander, dann liegt ein Kabel dazwischen.', { knopf: 'VERSTANDEN' });
  sag('L ist die Phase, N der Neutralleiter. Der Taster sitzt dazwischen.', { dauer: 4 });
  let alt = 0;
  await bis(() => { if (hinweis === 'falsch') { hinweis = null; sag('Noch nicht ganz. Kabel antippen = Klemmen nochmal wählen löscht es. Tipp: L → 13, 14 → X1, X2 → N.', { dauer: 5 }); } if (kabel.length !== alt) alt = kabel.length; return verdrahtungFertig; });
  punkte += Math.max(200, 500 - fehlerZahl * 80);
  await sag('Es leuchtet! Genau so verdrahtest Du später ganze Anlagen. ✨', { dauer: 3 });

  /* --- B: Schaltschrank kennenlernen --- */
  brett.visible = false; tisch.visible = false; tischBeine.forEach(b => b.visible = false); zielSetzen('Zeig auf die Teile im Schrank');
  schrank.visible = true;
  await sag('Das ist ein Schaltschrank. Zeig auf ein Teil, dann siehst Du seinen Namen.', { dauer: 4 });
  modus = 'quiz';
  const fragen = [['Q0', 'Wo ist der Hauptschalter?'], ['F2', 'Tipp auf Sicherung F2!'], ['A1', 'Und wo ist die SPS, das Gehirn der Anlage?']];
  for (const [id, frage] of fragen) {
    quizAntwort = null; zielSetzen(frage); sag(frage, { dauer: 30 });
    await bis(() => quizAntwort);
    if (quizAntwort === id) { Ton.ok(); punkte += 100; await sag('Richtig! ' + TEILE[id].userData.klick.name + ': ' + TEILE[id].userData.klick.info + '.', { dauer: 3.2 }); }
    else { Ton.fehler(); fehlerZahl++; await sag('Das ist ' + TEILE[quizAntwort].userData.klick.name + '. Versuch es nochmal!', { dauer: 2.5 }); quizAntwort = null; await bis(() => quizAntwort === id || (quizAntwort && (Ton.fehler(), fehlerZahl++, quizAntwort = null))); Ton.ok(); }
  }

  /* --- C: Fehlerfall allein --- */
  modus = null;
  await sag('Achtung, Funk vom Leitstand: Band 2 steht! Ich muss weg, Du schaffst das allein.', { name: 'MIA · FUNK', dauer: 4 });
  mia.visible = false; rede.mesh.position.set(-.9, 1.95, -1.2); rede.mesh.rotation.y = .5;
  bandLampe.material.color.setHex(F.rot); messer.mesh.visible = true; messerZeigen('---'); ersatz.visible = true;
  modus = 'fehler'; schritt = 'aus';
  zielSetzen('1. Hauptschalter Q0 ausschalten');
  sag('Sicherheit zuerst: Schalt die Anlage am Hauptschalter Q0 aus.', { name: 'CHECKLISTE', dauer: 30 });
  await bis(() => schritt === 'fertig');
  punkte += Math.max(300, 800 - fehlerZahl * 50);
  const zeit = Math.round(uhr.getElapsedTime() - start);
  modus = null; mia.visible = true; rede.mesh.position.set(-1.1, 2.15, -1.75); rede.mesh.rotation.y = 0;
  zielSetzen('Geschafft! Band 2 läuft');
  await sag(`Band läuft wieder! ${punkte} Punkte, ${fehlerZahl} Fehler, ${Math.floor(zeit / 60)}:${String(zeit % 60).padStart(2, '0')} Minuten. Stark! ⚡`, { dauer: 5 });
  await sag('Genau das machen Elektroniker*innen: verdrahten, prüfen, Fehler finden. 3,5 Jahre Ausbildung, und jeder Tag ist anders.', { dauer: 6 });
  endePanel(punkte, fehlerZahl, zeit);
}
let schritt = null;
function fehlerKlick(id) {
  if (schritt === 'aus') {
    if (id !== 'Q0') { Ton.fehler(); fehlerZahl++; sag('Erst den Hauptschalter Q0! Nie an Teilen unter Spannung arbeiten.', { name: 'CHECKLISTE', dauer: 30 }); return; }
    q0Griff.rotation.z = Math.PI / 2; ledA1.forEach(l => l.material.color.setHex(0x333333)); Ton.summ(false); Ton.ok();
    schritt = 'schloss'; zielSetzen('2. Dein Schloss an Q0 hängen'); sag('Jetzt Dein eigenes Schloss an den Hauptschalter, damit niemand einschaltet.', { name: 'CHECKLISTE', dauer: 30 }); return;
  }
  if (schritt === 'schloss') {
    if (id !== 'Q0') { Ton.fehler(); fehlerZahl++; return; }
    schloss.visible = true; Ton.ok(); schritt = 'messen'; zielSetzen('3. Miss die Sicherungen F1 bis F3'); sag('Jetzt messen: Tipp nacheinander auf F1, F2 und F3. Das Multimeter zeigt den Durchgang.', { name: 'CHECKLISTE', dauer: 30 }); return;
  }
  if (schritt === 'messen' || schritt === 'tauschen') {
    if (!['F1', 'F2', 'F3'].includes(id)) { Ton.fehler(); fehlerZahl++; return; }
    if (schritt === 'tauschen' && ersatzInHand && id === defekt) {
      TEILE[defekt].material.color.setHex(0xf4f2ec); ersatzInHand = false; ersatz.visible = false; Ton.ok(); messerZeigen('0,1 Ω', true);
      schritt = 'ein'; zielSetzen('5. Schloss ab, Q0 wieder einschalten'); sag('Neue Sicherung sitzt. Schloss ab und Q0 wieder an!', { name: 'CHECKLISTE', dauer: 30 }); return;
    }
    gemessen.add(id); const kaputt = id === defekt && schritt === 'messen';
    messerZeigen(kaputt ? '∞ Ω' : '0,1 Ω', !kaputt); Ton.t(kaputt ? 300 : 1200, .15);
    if (kaputt) { TEILE[id].material.color.setHex(0x8a3b2e); schritt = 'tauschen'; zielSetzen('4. Ersatzsicherung (links) nehmen, dann F2 tauschen'); sag('F2 hat keinen Durchgang, sie ist durchgebrannt! Nimm die Ersatzsicherung links.', { name: 'CHECKLISTE', dauer: 30 }); }
    return;
  }
  if (schritt === 'ein') {
    if (id !== 'Q0') { Ton.fehler(); fehlerZahl++; return; }
    schloss.visible = false; q0Griff.rotation.z = 0; ledA1.forEach(l => l.material.color.setHex(F.gruen)); Ton.summ(true);
    bandLaeuft = true; bandLampe.material.color.setHex(F.gruen); schritt = 'fertig'; Ton.ok();
  }
}
klick(ersatz, 'ERSATZ-SICHERUNG', () => { if (schritt === 'tauschen') { ersatzInHand = true; ersatz.position.set(.6, 1.6, -1.0); Ton.ok(); zielSetzen('4. Jetzt auf F2 tippen zum Tauschen'); } });

function endePanel(p, f, z) {
  const e = panel(1.1, .62, 640); e.mesh.position.set(0, 1.55, -1.5); scene.add(e.mesh);
  const { g, c } = e; rahmen(g, c.width, c.height, CSS.nacht, CSS.gelb);
  g.fillStyle = '#c9e04a'; g.font = `24px ${PIXEL}`; g.fillText('STROM DRAUF!', 30, 70);
  g.fillStyle = '#fff'; g.font = `34px ${TEXT}`; g.fillText(`${p} Punkte · ${f} Fehler · ${Math.floor(z / 60)}:${String(z % 60).padStart(2, '0')} Min`, 30, 130);
  g.fillStyle = CSS.cyan; g.font = `30px ${TEXT}`; umbruch(g, 'Passt zu Dir: Elektroniker/-in für Betriebstechnik. Du montierst Anlagen, programmierst Steuerungen und findest Fehler.', c.width - 60).forEach((l, i) => g.fillText(l, 30, 190 + i * 34));
  g.fillStyle = '#000'; g.fillRect(30, c.height - 90, 270, 60); g.fillStyle = CSS.cyan; g.fillRect(34, c.height - 86, 262, 52); g.fillStyle = CSS.dunkel; g.font = `16px ${PIXEL}`; g.fillText('NOCHMAL', 90, c.height - 52);
  e.auf(); klick(e.mesh, 'NOCHMAL', () => location.reload());
}

/* ---------- Schleife ---------- */
renderer.setAnimationLoop(() => {
  const t = uhr.getElapsedTime(), dt = Math.min(.05, uhr.getDelta());
  for (let i = warter.length - 1; i >= 0; i--) if (warter[i].fn()) { const w = warter.splice(i, 1)[0]; w.res(); }
  if (!renderer.xr.isPresenting) { kamera.rotation.order = 'YXZ'; kamera.rotation.y = yaw; kamera.rotation.x = pitch; }
  // Mia lebt: atmet, schaut zum Spieler, winkt beim Sprechen
  const kp = kamera.getWorldPosition(new THREE.Vector3());
  mia.rotation.y = Math.atan2(kp.x - mia.position.x, kp.z - mia.position.z);
  kopf.position.y = 1.55 + Math.sin(t * 2) * .006; armR.rotation.z = sprechT < 1.2 ? Math.sin(t * 10) * .5 - .3 : 0; sprechT += .016;
  rede.mesh.lookAt(kp.x, rede.mesh.position.y, kp.z);
  if (bandLaeuft) { for (const r of rollen) r.rotation.y += .2; for (const s of steine) { s.position.x += .01; if (s.position.x > 1.5) s.position.x = -1.5; } }
  if (modus === 'fehler' && !bandLaeuft) bandLampe.visible = Math.floor(t * 3) % 2 === 0; else bandLampe.visible = true;
  hoverPruefen();
  renderer.render(scene, kamera);
});

/* ---------- Start ---------- */
const vrBtn = document.getElementById('vrBtn'), vrInfo = document.getElementById('vrInfo');
let gestartet = false;
async function los() { if (gestartet) return; gestartet = true; Ton.an(); await document.fonts.ready; document.getElementById('start').remove(); ablauf(); }
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => {
  vrInfo.textContent = ok ? 'VR-Brille erkannt. Bereit!' : 'Keine VR-Brille erkannt. Du kannst am Bildschirm spielen.';
  vrBtn.disabled = !ok;
}).catch(() => vrInfo.textContent = 'VR nicht verfügbar.');
else vrInfo.textContent = 'Dieser Browser kann kein WebXR. Am Bildschirm geht es trotzdem.';
vrBtn.onclick = async () => {
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    renderer.xr.setReferenceSpaceType('local-floor'); await renderer.xr.setSession(s); kamera.position.set(0, 0, 0); los();
  } catch (e) { vrInfo.textContent = 'VR konnte nicht starten: ' + e.message; }
};
document.getElementById('pcBtn').onclick = () => { document.getElementById('hinweis').hidden = false; setTimeout(() => document.getElementById('hinweis').hidden = true, 8000); los(); };
window.__vr = { scene, kamera, klickbar, TEILE, KLEMMEN, klemmeWaehlen, tasterDruck, fehlerKlick, get schritt() { return schritt; } };
void VRButton;
