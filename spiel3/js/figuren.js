/* =========================================================================
   FIGUREN – Ausbilder*innen im Klötzchen-Look mit Mimik, Gesten, Sprechblase
   ========================================================================= */
import { THREE, scene, kamera, box, mat, panel, umbruch, knopfMalen, klick, animiere, bis, zeit, Ton, CSS, PIXEL, TEXT, lerp } from './kern.js';

export function person(o = {}) {
  const { haut = 0xf3cfb0, haar = 0x2b1d14, shirt = 0x0460ad, hose = 0x33475b, helm = null, bart = false, brille = false, weste = false, frisur = 'kurz', name = 'Ausbilder', rolle = '' } = o;
  const g = new THREE.Group(); scene.add(g);
  const torso = new THREE.Group(); torso.position.y = .95; g.add(torso);
  box(.36, .5, .21, shirt, 0, .26, 0, torso);
  if (weste) { box(.375, .36, .225, 0xf59a1e, 0, .3, 0, torso); box(.38, .04, .23, 0xe6e6e6, 0, .26, 0, torso); box(.38, .04, .23, 0xe6e6e6, 0, .38, 0, torso); }
  box(.37, .06, .22, 0x1d1d1b, 0, .02, 0, torso); // Gürtel
  for (const s of [-1, 1]) { const b = box(.15, .9, .17, hose, s * .095, .5, 0, g); b.position.y = .48; box(.16, .08, .24, 0x2a2c30, s * .095, .04, .03, g); }
  // Kopf
  const kopf = new THREE.Group(); kopf.position.y = .58; torso.add(kopf);
  box(.08, .06, .08, haut, 0, -.04, 0, kopf);
  box(.25, .27, .24, haut, 0, .12, 0, kopf);
  const augen = [-.055, .055].map(x => box(.035, .035, .01, 0x1d1d1b, x, .15, .122, kopf));
  augen.forEach(a => box(.012, .012, .005, 0xffffff, .008, .008, .006, a));
  const brauen = [-.055, .055].map(x => box(.05, .012, .01, haar, x, .19, .123, kopf));
  const mund = box(.08, .02, .01, 0x8a3b2e, 0, .055, .122, kopf);
  box(.03, .05, .02, 0xe2ad88, 0, .11, .125, kopf); // Nase
  if (brille) { for (const x of [-.055, .055]) { const r = box(.06, .05, .005, 0x2c3140, x, .15, .126, kopf); r.material.transparent = true; r.material.opacity = .45; } box(.03, .01, .005, 0x2c3140, 0, .16, .127, kopf); }
  if (bart) box(.24, .08, .03, haar, 0, .04, .115, kopf);
  if (helm) { box(.29, .1, .29, helm, 0, .29, 0, kopf); box(.33, .025, .33, helm, 0, .245, .01, kopf); box(.06, .07, .3, new THREE.Color(helm).multiplyScalar(1.1).getHex(), 0, .3, 0, kopf); }
  else if (frisur === 'zopf') { box(.27, .09, .27, haar, 0, .27, -.01, kopf); box(.08, .2, .08, haar, 0, .12, -.16, kopf); }
  else { box(.27, .08, .27, haar, 0, .27, -.01, kopf); box(.27, .14, .05, haar, 0, .19, -.115, kopf); }
  // Arme an Schultergelenken
  const arme = [-1, 1].map(s => {
    const schulter = new THREE.Group(); schulter.position.set(s * .23, .47, 0); torso.add(schulter);
    box(.1, .3, .12, shirt, 0, -.13, 0, schulter);
    const ell = new THREE.Group(); ell.position.y = -.28; schulter.add(ell);
    box(.09, .27, .1, haut, 0, -.13, 0, ell); box(.1, .08, .11, haut, 0, -.29, 0, ell);
    return { schulter, ell };
  });
  // Sprechblase
  const blase = panel(.9, .34, 720); blase.mesh.material.depthTest = false; blase.mesh.renderOrder = 980; scene.add(blase.mesh); blase.mesh.visible = false;
  klick(blase.mesh, null, () => { if (f.redet) f.weiter = true; });
  const f = { g, torso, kopf, arme, mund, augen, brauen, blase, name, rolle, redet: false, weiter: false, geste: null, gesteT: 0, blinzelT: 2 + Math.random() * 3, schaut: true, sprechT: 0, seed: Math.random() * 9, blaseHoehe: 1.55, blaseSeite: -.72, stimme: o.stimme || (o.frisur === 'zopf' ? 'w' : 'm'), stimmlage: o.stimmlage || 1 };
  animiere((dt, t) => {
    // atmen, blinzeln, zum Spieler schauen
    torso.position.y = .95 + Math.sin(t * 1.6) * .004; torso.rotation.z = Math.sin(t * .6 + f.seed) * .025; torso.rotation.y = Math.sin(t * .37 + f.seed) * .04;
    f.blinzelT -= dt; const zu = f.blinzelT < .12; augen.forEach(a => a.scale.y = zu ? .15 : 1); if (f.blinzelT < 0) f.blinzelT = 2.5 + Math.random() * 3;
    const kp = kamera.getWorldPosition(new THREE.Vector3()), gp = g.getWorldPosition(new THREE.Vector3());
    if (f.schaut) { const ziel = Math.atan2(kp.x - gp.x, kp.z - gp.z) - g.rotation.y; kopf.rotation.y = lerp(kopf.rotation.y, THREE.MathUtils.clamp(ziel, -.9, .9), Math.min(1, dt * 4)); kopf.rotation.x = lerp(kopf.rotation.x, -Math.atan2(kp.y - (gp.y + 1.6), Math.hypot(kp.x - gp.x, kp.z - gp.z)) * .5, dt * 3); }
    // Mund beim Sprechen
    if (f.redet) { f.sprechT += dt; mund.scale.y = 1 + Math.abs(Math.sin(f.sprechT * 14)) * 2.2 * (f.sprechT < f.sprechDauer ? 1 : 0); brauen.forEach(b => b.position.y = .19 + Math.abs(Math.sin(f.sprechT * 3)) * .008); } else mund.scale.y = 1;
    // Gesten
    f.gesteT += dt; const [l, r] = arme;
    let lz = .06, rz = -.06, lx = 0, rx = 0, le = 0, re = 0;
    if (f.geste === 'winken') { rz = -2.6; re = Math.sin(f.gesteT * 9) * .5; if (f.gesteT > 2) f.geste = null; }
    else if (f.geste === 'zeigen') { rx = -1.3; rz = -.3; re = -.2; if (f.gesteT > 2.5) f.geste = null; }
    else if (f.geste === 'daumen') { rx = -1.1; re = -1.6; if (f.gesteT > 1.8) f.geste = null; }
    else if (f.geste === 'erklaeren') { rx = -.7 + Math.sin(f.gesteT * 3) * .15; lx = -.6 + Math.cos(f.gesteT * 2.6) * .15; re = -.9; le = -.9; if (f.gesteT > 3) f.geste = null; }
    else if (f.redet) { rx = -.25 + Math.sin(f.sprechT * 2.2) * .12; re = -.4; }
    l.schulter.rotation.z = lerp(l.schulter.rotation.z, lz, dt * 8); r.schulter.rotation.z = lerp(r.schulter.rotation.z, rz, dt * 8);
    l.schulter.rotation.x = lerp(l.schulter.rotation.x, lx, dt * 8); r.schulter.rotation.x = lerp(r.schulter.rotation.x, rx, dt * 8);
    l.ell.rotation.x = lerp(l.ell.rotation.x, le, dt * 8); r.ell.rotation.x = lerp(r.ell.rotation.x, re, dt * 8);
    // Blase über dem Kopf, zum Spieler gedreht
    if (blase.mesh.visible) { const zu = new THREE.Vector3(kp.x - gp.x, 0, kp.z - gp.z).normalize(), rechts = new THREE.Vector3(-zu.z, 0, zu.x); blase.mesh.position.set(gp.x + rechts.x * f.blaseSeite + zu.x * .25, gp.y + f.blaseHoehe, gp.z + rechts.z * f.blaseSeite + zu.z * .25); blase.mesh.lookAt(kp.x, gp.y + f.blaseHoehe, kp.z); const s = blase.mesh.scale.x; blase.mesh.scale.setScalar(lerp(s, 1, dt * 12)); }
  });
  f.geste_ = (n) => { f.geste = n; f.gesteT = 0; };
  return f;
}

function blaseMalen(f, text, knopf, fortschritt = null) {
  const b = f.blase, { g, w, h } = b; g.clearRect(0, 0, w, h);
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h - 24); g.fillStyle = CSS.kalk; g.fillRect(6, 6, w - 12, h - 36); g.fillStyle = CSS.blau; g.fillRect(6, 6, w - 12, 8);
  // Zipfel
  g.fillStyle = '#000'; g.beginPath(); g.moveTo(w / 2 - 30, h - 30); g.lineTo(w / 2, h); g.lineTo(w / 2 + 30, h - 30); g.fill(); g.fillStyle = CSS.kalk; g.beginPath(); g.moveTo(w / 2 - 20, h - 31); g.lineTo(w / 2, h - 10); g.lineTo(w / 2 + 20, h - 31); g.fill();
  g.fillStyle = CSS.blau; g.font = `16px ${PIXEL}`; g.fillText(f.name.toUpperCase(), 26, 44);
  if (f.rolle) { g.fillStyle = '#3fa9cf'; g.font = `12px ${PIXEL}`; g.fillText(f.rolle.toUpperCase(), 26 + g.measureText(f.name.toUpperCase()).width * 1.35 + 20, 44); }
  g.fillStyle = CSS.nacht; g.font = `42px ${TEXT}`; umbruch(g, text, w - 60).slice(0, 3).forEach((z, i) => g.fillText(z, 26, 96 + i * 42));
  b.knoepfe = [];
  if (knopf) { const kw = 230, kh = 48, kx = w - kw - 22, ky = h - 36 - kh - 16; knopfMalen(g, kx, ky, kw, kh, knopf, 'cyan', 15); b.knoepfe.push({ x: kx, y: ky, w: kw, h: kh, aktion: () => { f.weiter = true; } }); }
  if (fortschritt != null) { g.fillStyle = '#0001'; g.fillRect(26, h - 44, w - 52, 6); g.fillStyle = CSS.blau; g.fillRect(26, h - 44, (w - 52) * (1 - fortschritt), 6); }
  b.auf();
}
/* Sagen: läuft von selbst weiter (Zeitbalken) oder wartet auf einen Knopf */
/* ---------- Sprachausgabe (Web Speech API, falls der Browser deutsche Stimmen hat) ---------- */
export const Stimme = { an: true };
function stimmeWaehlen(art) {
  const alle = (window.speechSynthesis && speechSynthesis.getVoices()) || [], de = alle.filter(v => /^de/i.test(v.lang));
  if (!de.length) return null;
  const weiblich = /anna|katja|petra|hedda|marlene|vicki|helena|female|frau|amala|seraphina|katharina/i, maennlich = /stefan|markus|yannick|hans|conrad|male|mann|killian|florian|jonas|viktor/i;
  return de.find(v => (art === 'w' ? weiblich : maennlich).test(v.name)) || de.find(v => /google/i.test(v.name)) || de[0];
}
if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }
function sprich(f, text) {
  if (!Stimme.an || window.__schnell || !window.speechSynthesis) return null;
  const st = stimmeWaehlen(f.stimme); if (!st) return null;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\*innen/g, 'innen').replace(/\*in\b/g, 'in').replace(/jede\*r/g, 'jeder').replace(/Elektroniker\*/g, 'Elektroniker').replace(/°C/g, ' Grad').replace(/ mm/g, ' Millimeter'));
  u.voice = st; u.lang = st.lang; u.rate = 1.07; u.pitch = f.stimmlage * (f.stimme === 'w' ? 1.1 : .92); u.volume = 1;
  const z = { fertig: false }; u.onend = u.onerror = () => { z.fertig = true; };
  speechSynthesis.speak(u); return z;
}
export function verstummen() { if (window.speechSynthesis) speechSynthesis.cancel(); }

export async function sag(f, text, o = {}) {
  const { knopf = null, dauer = null, geste = null, laut = true } = o;
  f.redet = true; f.weiter = false; f.sprechT = 0; f.sprechDauer = Math.min(4, text.length * .045);
  f.blase.mesh.visible = true; f.blase.mesh.scale.setScalar(.6);
  if (geste) f.geste_(geste);
  const sprache = sprich(f, text);
  if (laut && !sprache) for (let i = 0; i < Math.min(8, text.length / 12); i++) Ton.t(260 + Math.random() * 160, .05, 'triangle', .035, null, i * .09);
  let d = (dauer ?? Math.min(6.5, 1.6 + text.length * .05)) * (window.__schnell || 1);
  if (sprache) { d = Math.max(d, text.length * .062); f.sprechDauer = text.length * .062; }
  const t0 = zeit();
  blaseMalen(f, text, knopf, knopf ? null : 0);
  let letzt = -1;
  await bis(() => {
    if (!knopf) { const k = Math.min(1, (zeit() - t0) / d), s = Math.floor(k * 20); if (s !== letzt) { letzt = s; blaseMalen(f, text, null, k); } }
    return f.weiter || (!knopf && zeit() - t0 > d && (!sprache || sprache.fertig || zeit() - t0 > d + 4));
  });
  if (sprache && f.weiter) verstummen();
  f.redet = false;
}
export function schweigen(f) { f.blase.mesh.visible = false; f.redet = false; }
