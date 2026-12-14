/* =========================================================================
   SZENE 3 – Raus ins Werk: Produktionshalle mit Trommeltrockner, Förderbändern,
   Motoren (Raumklang) und zwei Elektro-Störungen
   ========================================================================= */
import { THREE, scene, spieler, kamera, gruppe, box, zyl, kugel, mat, matTex, TEX, pixelTextur, panel, knopfMalen, umbruch, klick, entklick, Ton, tween, warte, bis, sicht, aufgabe, Quests, toast, CSS, PIXEL, TEXT, F, funken, aufleuchten, animiere, zeit, blick, hash } from './kern.js';
import { aussicht, licht } from './umgebung.js';
import { person, sag } from './figuren.js';

/* ---------- Bausteine ---------- */
function gurtTextur() {
  return pixelTextur(32, 32, (g, w, h) => { g.fillStyle = '#2a2c2e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = '#3a3d40'; g.fillRect(x, 0, 2, h); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(240,236,224,.35)'; g.fillRect(hash(i) * w | 0, hash(i, 1) * h | 0, 2, 1); } }, [6, 1]);
}
const brockenGeo = new THREE.DodecahedronGeometry(.09, 0), brockenMat = mat(0xeae6da);
/** Förderband von a nach b (Bandoberkante), mit Gurt, Tragrollen, Stützen, Kopfantrieb und Material */
export function foerderband(eltern, a, b, breite = .8, name = 'BAND') {
  const d = b.clone().sub(a), L = d.length(), g = gruppe(a.x, a.y, a.z, eltern);
  g.rotation.order = 'YZX'; g.rotation.y = Math.atan2(-d.z, d.x); g.rotation.z = Math.asin(d.y / L);
  const tex = gurtTextur(); tex.repeat.set(L / 1.2, 1);
  const gurt = box(L, .03, breite, matTex(tex), L / 2, 0, 0, g); gurt.userData.festLeuchten = true;
  box(L, .04, breite * .9, 0x2a2c2e, L / 2, -.16, 0, g);
  for (const s of [-1, 1]) { box(L, .14, .05, F.blau, L / 2, -.08, s * (breite / 2 + .05), g); box(L, .03, .06, 0xffd21f, L / 2, .02, s * (breite / 2 + .06), g); }
  const rollen = [];
  for (let x = .5; x < L - .3; x += 1.1) { const r = zyl(.05, breite * .95, 0xb0b8be, x, -.06, 0, g, 10); r.rotation.x = Math.PI / 2; rollen.push(r); }
  for (const x of [0, L]) { const t = zyl(.16, breite + .02, 0x5a6066, x, -.08, 0, g, 16); t.rotation.x = Math.PI / 2; rollen.push(t); }
  // Stützen bis zum Boden (Weltkoordinaten)
  for (let x = 1; x < L; x += 3) { const p = new THREE.Vector3(x, 0, 0).applyEuler(g.rotation).add(a); for (const s of [-1, 1]) { const q = new THREE.Vector3(0, 0, s * (breite / 2 + .08)).applyEuler(new THREE.Euler(0, g.rotation.y, 0)); box(.08, p.y - .1, .08, F.stahlD, p.x + q.x, (p.y - .1) / 2, p.z + q.z, eltern); } }
  // Kopfantrieb: Getriebemotor am Ende b
  const antrieb = gruppe(L, -.08, -(breite / 2 + .25), g);
  box(.3, .3, .3, 0x3a4048, 0, 0, 0, antrieb); const m = zyl(.14, .42, F.blau, .0, 0, -.32, antrieb, 16); m.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const r = box(.3, .01, .4, 0x0a50a0, 0, 0, -.32, antrieb); r.rotation.z = i * Math.PI / 6; }
  const luefter = box(.03, .22, .02, 0xffd21f, 0, 0, -.55, antrieb);
  // Material
  const n = Math.floor(L * 3.2), brocken = new THREE.InstancedMesh(brockenGeo, brockenMat, n); g.add(brocken);
  const lage = Array.from({ length: n }, (_, i) => ({ x: (i / n) * L, z: (hash(i, 7) - .5) * breite * .55, r: hash(i, 9) * 6, s: .6 + hash(i, 3) * .8 }));
  const dm = new THREE.Object3D();
  const B = { g, L, gurt, tex, rollen, luefter, brocken, lage, laeuft: true, v: 0, versatz: 0, ton: null, name, antrieb, materialAn: true };
  B.ton = Ton.dauer(new THREE.Vector3(L, 0, 0).applyEuler(g.rotation).add(a), 'motor', .3);
  animiere(dt => {
    B.v += ((B.laeuft ? 1.1 : 0) - B.v) * Math.min(1, dt * (B.laeuft ? 1.2 : 3));
    tex.offset.x -= B.v * dt / 1.2 * (L / 1.2) / (L / 1.2); rollen.forEach(r => r.rotation.y -= B.v * dt * 12); luefter.rotation.z += B.v * dt * 30;
    if (B.ton) B.ton.laut(B.v / 1.1 * .3); gurt.position.z = B.versatz;
    for (let i = 0; i < n; i++) { const l = lage[i]; l.x = (l.x + B.v * dt) % L; dm.position.set(l.x, .07, l.z + B.versatz); dm.rotation.set(l.r, l.r * 2, 0); dm.scale.setScalar(B.materialAn ? l.s : 0); dm.updateMatrix(); brocken.setMatrixAt(i, dm.matrix); }
    brocken.instanceMatrix.needsUpdate = true;
  });
  return B;
}

export function trommeltrockner(eltern, x, y, z, L = 9, r = 1.4) {
  const g = gruppe(x, y, z, eltern);
  const trommel = gruppe(0, 0, 0, g);
  const mantel = zyl(r, L, matTex(TEX.metall([6, 2], 0xa8a39a)), 0, 0, 0, trommel, 28); mantel.rotation.z = Math.PI / 2;
  for (const xr of [-L * .32, L * .32]) { const ring = zyl(r + .12, .35, 0x5a6066, xr, 0, 0, trommel, 28); ring.rotation.z = Math.PI / 2; }
  const zahn = zyl(r + .2, .2, 0x3a4048, L * .1, 0, 0, trommel, 36); zahn.rotation.z = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const s = box(L * .96, .06, .12, 0x8a857c, 0, 0, 0, trommel); s.position.set(0, Math.cos(i / 12 * Math.PI * 2) * (r + .01), Math.sin(i / 12 * Math.PI * 2) * (r + .01)); s.rotation.x = i / 12 * Math.PI * 2; }
  // Laufrollen und Fundament
  for (const xr of [-L * .32, L * .32]) for (const sd of [-1, 1]) { const lr = zyl(.3, .4, 0x3a4048, xr, -r - .15, sd * r * .6, g, 14); lr.rotation.z = Math.PI / 2; const fh = y - r - .45; box(.6, fh, .7, 0xb8b4aa, xr, -y + fh / 2, sd * r * .6, g); }
  // Brennerkopf mit Flamme
  const kopf = gruppe(-L / 2 - .6, 0, 0, g); box(1.2, 3.4, 3.2, 0xd4d0c6, 0, .2, 0, kopf); box(1.25, .3, 3.25, F.blau, 0, 1.8, 0, kopf);
  const brenner = zyl(.35, 1.2, 0x5a6066, -.9, 0, 0, kopf, 14); brenner.rotation.z = Math.PI / 2;
  const glut = new THREE.Mesh(new THREE.CircleGeometry(.5, 16), new THREE.MeshBasicMaterial({ color: 0xff7a20 })); glut.position.set(.62, 0, 0); glut.rotation.y = Math.PI / 2; kopf.add(glut);
  const licht = new THREE.PointLight(0xff8a30, 3, 7); licht.position.set(1.2, 0, 0); kopf.add(licht);
  // Austrag mit Schurre
  const aus = gruppe(L / 2 + .7, -.2, 0, g); box(1.4, 3.6, 3, 0xd4d0c6, 0, 0, 0, aus); box(1.45, .3, 3.05, F.blau, 0, 1.6, 0, aus);
  const rohr = zyl(.4, 5, 0x9aa4aa, 0, 4, 0, aus, 14);
  // Antrieb
  const motor = gruppe(L * .1, -r - .5, r + .9, g); box(.8, .6, .6, 0x3a4048, 0, 0, 0, motor); const mz = zyl(.3, .9, F.blau, .85, 0, 0, motor, 16); mz.rotation.z = Math.PI / 2;
  const ton = Ton.dauer(new THREE.Vector3(x, y, z), 'rauschen', .35), ton2 = Ton.dauer(new THREE.Vector3(x + L * .1, y - r, z + r), 'motor', .25);
  // Dampf aus dem Abgasrohr
  const dampf = []; for (let i = 0; i < 12; i++) dampf.push({ k: kugel(.35, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4, depthWrite: false }), 0, 0, 0, aus, 8), t: i / 12 });
  animiere((dt, t) => { trommel.rotation.x += dt * .35; licht.intensity = 2.5 + Math.sin(t * 23) * .5 + Math.sin(t * 7) * .4; glut.material.color.setHSL(.07 + Math.sin(t * 11) * .01, 1, .55);
    for (const w of dampf) { w.t = (w.t + dt * .12) % 1; w.k.position.set(w.t * 1.5, 6.5 + w.t * 4, Math.sin(w.t * 5) * .4); w.k.scale.setScalar(.6 + w.t * 3); w.k.material.opacity = .35 * (1 - w.t); } });
  return { g, ton, ton2 };
}

function trapezTextur(r, basis = '#b8c0c6') {
  return pixelTextur(32, 32, (g, w, h) => { g.fillStyle = basis; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 3, 0, 1, h); } }, r);
}

export function halle() {
  const welt = gruppe();
  welt.add(licht(0xffffff, 0x8a8579, 1.25));
  const sonne = new THREE.DirectionalLight(0xfff2dd, 1.1); sonne.position.set(-8, 14, 6); welt.add(sonne);
  const B = 34, T = 30, H = 9;
  box(B, .1, T, matTex(TEX.beton([14, 12], 0x9a9c9e)), 0, -.05, -T / 2 + 6, welt);
  // Gelbe Fahrwege
  for (const x of [-1.6, 1.6]) box(.12, .012, T, 0xffd21f, x, .005, -T / 2 + 6, welt);
  box(B, .012, .12, 0xffd21f, 0, .005, 3.6, welt);
  // Wände aus Trapezblech, Rückwand mit großem Tor zur Aussicht
  const wtex = trapezTextur([B / 2, H / 3]);
  box(B, H, .2, matTex(wtex), 0, H / 2, 6, welt);
  box(.2, H, T, matTex(trapezTextur([T / 2, H / 3])), -B / 2, H / 2, -T / 2 + 6, welt);
  box(.2, H, T, matTex(trapezTextur([T / 2, H / 3])), B / 2, H / 2, -T / 2 + 6, welt);
  const torB = 9, torH = 6.5, zt = -T + 6;
  box((B - torB) / 2, H, .2, matTex(trapezTextur([8, 3])), -(B + torB) / 4, H / 2, zt, welt);
  box((B - torB) / 2, H, .2, matTex(trapezTextur([8, 3])), (B + torB) / 4, H / 2, zt, welt);
  box(torB, H - torH, .2, matTex(trapezTextur([4, 1])), 0, torH + (H - torH) / 2, zt, welt);
  box(torB + .4, .3, .3, matTex(TEX.warn([12, 1])), 0, torH + .15, zt + .1, welt);
  for (const s of [-1, 1]) box(.3, torH, .3, matTex(TEX.warn([1, 10])), s * (torB / 2 + .15), torH / 2, zt + .1, welt);
  const blick_ = aussicht(welt, 0, 0, zt - 1.5, 9); blick_.scale.setScalar(2.2);
  box(B, .2, T, 0x8a9096, 0, H, -T / 2 + 6, welt);
  // Dachträger + Lichtbänder
  for (let z = 5; z > -T + 6; z -= 5) { box(B, .5, .25, F.stahlD, 0, H - .3, z, welt); box(B - 1, .05, 1.2, new THREE.MeshBasicMaterial({ color: 0xe8f4ff }), 0, H - .1, z - 2.5, welt); }
  for (let z = 5; z > -T + 6; z -= 5) for (const x of [-B / 2 + .5, B / 2 - .5]) box(.4, H, .4, F.blau, x, H / 2, z, welt);
  // Hallenleuchten
  for (let z = 3; z > -T + 6; z -= 6) for (const x of [-8, 0, 8]) { box(1.4, .12, .3, 0x3a4048, x, H - 1.3, z, welt); box(1.3, .02, .25, new THREE.MeshBasicMaterial({ color: 0xffffff }), x, H - 1.37, z, welt); }
  // Staub in der Luft
  const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (hash(i) - .5) * 26; pos[i * 3 + 1] = hash(i, 2) * 7; pos[i * 3 + 2] = -hash(i, 3) * 26 + 4; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const staub = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfffaf0, size: .03, transparent: true, opacity: .55, depthWrite: false })); welt.add(staub);
  animiere((dt, t) => { const p = geo.attributes.position.array; for (let i = 0; i < n; i++) { p[i * 3 + 1] += dt * (.05 + hash(i, 5) * .08); p[i * 3] += Math.sin(t * .3 + i) * dt * .05; if (p[i * 3 + 1] > 7) p[i * 3 + 1] = 0; } geo.attributes.position.needsUpdate = true; });
  // Geländer am Fahrweg
  for (let z = 2; z > -14; z -= 2) box(.05, 1.1, .05, 0xffd21f, -2.4, .55, z, welt);
  for (let z = -4; z > -12.5; z -= 2) box(.05, 1.1, .05, 0xffd21f, 2.4, .55, z, welt);
  for (const y of [1.1, .6]) { box(.04, .04, 16, 0xffd21f, -2.4, y, -6, welt); box(.04, .04, 8, 0xffd21f, 2.4, y, -8, welt); }
  // Schilder
  const schild = (txt, x, y, z, ry, farbe = CSS.blau) => { const p = panel(2.4, .45, 900); p.g.fillStyle = farbe; p.g.fillRect(0, 0, 900, 170); p.g.fillStyle = '#fff'; p.g.font = `40px ${PIXEL}`; p.g.fillText(txt, 30, 105); p.auf(); p.mesh.position.set(x, y, z); p.mesh.rotation.y = ry; welt.add(p.mesh); };
  schild('KALKTROCKNUNG', -10, 6.2, -21.85, 0);
  schild('GEHÖRSCHUTZ!', 5, 3, 5.85, Math.PI, '#0d8a5a');
  schild('BAND 2 / BAND 3', 16.85, 4.5, -6, -Math.PI / 2);
  // Silos rechts hinten
  for (const [x, z] of [[11, -18], [14, -18]]) { zyl(1.3, 7, 0xeceae4, x, 3.5, z, welt, 20); zyl(1.32, .3, F.blau, x, 6.2, z, welt, 20); const k = zyl(1.3, 1.2, 0xdad6cc, x, -.0 + .6, z, welt, 20, .25); }
  return welt;
}

/* Vor-Ort-Schaltschrank mit Bedienpanel (HMI) */
function steuerung(eltern, x, z, ry) {
  const s = gruppe(x, 0, z, eltern); s.rotation.y = ry;
  box(1.6, 2, .5, 0xd4d7da, 0, 1, -.25, s); box(1.62, .1, .52, 0x9aa4aa, 0, .05, -.25, s);
  box(1.5, 1.9, .02, 0xb7bcc0, 0, 1.02, .01, s);
  const titel = panel(1, .08, 600); titel.g.fillStyle = CSS.gelb; titel.g.fillRect(0, 0, 600, 48); titel.g.fillStyle = '#000'; titel.g.font = `20px ${PIXEL}`; titel.g.fillText('+V2 BANDSTEUERUNG', 20, 34); titel.auf(); titel.mesh.position.set(0, 1.92, .02); s.add(titel.mesh);
  for (const y of [1.55, 1.2]) box(1.3, .03, .03, 0x9aa4aa, 0, y, .03, s);
  const q = {};
  ['Q1', 'Q2', 'Q3', 'Q4'].forEach((id, i) => { const m = box(.12, .16, .09, 0x2a5f8f, -.5 + i * .17, 1.55, .07, s); const knebel = box(.03, .1, .03, 0x1d1d1b, 0, 0, .06, m); const fahne = box(.06, .03, .02, 0x5fb35a, 0, .065, .05, m); q[id] = { m, knebel, fahne };
    const p = panel(.12, .035, 160); p.g.fillStyle = '#fff'; p.g.fillRect(0, 0, 160, 48); p.g.fillStyle = '#000'; p.g.font = `22px ${PIXEL}`; p.g.textAlign = 'center'; p.g.fillText(id, 80, 34); p.auf(); p.mesh.position.set(-.5 + i * .17, 1.44, .04); s.add(p.mesh); });
  for (let i = 0; i < 6; i++) box(.08, .12, .08, 0x3a3f44, -.5 + i * .14, 1.2, .06, s);
  const hmi = panel(.62, .4, 700); hmi.mesh.position.set(.38, 1.18, .07); s.add(hmi.mesh); box(.68, .46, .04, 0x1d1d1b, .38, 1.18, .04, s);
  const leuchte = gruppe(.7, 2.1, -.25, s); zyl(.06, .1, 0x3a3f44, 0, 0, 0, leuchte, 10); const kuppel = zyl(.08, .16, new THREE.MeshLambertMaterial({ color: 0xff3020, emissive: 0x000000, transparent: true, opacity: .85 }), 0, .13, 0, leuchte, 12);
  const rl = new THREE.PointLight(0xff2010, 0, 5); rl.position.set(0, .2, .2); leuchte.add(rl);
  return { s, q, hmi, kuppel, rl };
}

/* =========================================================================
   Ablauf Anlage
   ========================================================================= */
export async function anlage(ergebnis) {
  const welt = halle();
  scene.background = new THREE.Color(0x9fd3ea);
  const tr = trommeltrockner(welt, -10, 2.6, -16, 9, 1.4);
  const b1 = foerderband(welt, new THREE.Vector3(-4.5, 1.0, -16), new THREE.Vector3(6, 1.0, -16), .8, 'BAND 1');
  const b2 = foerderband(welt, new THREE.Vector3(6.6, 1.0, -15.4), new THREE.Vector3(6.6, 3.4, -6), .8, 'BAND 2');
  const b3 = foerderband(welt, new THREE.Vector3(7.2, 3.4, -5.4), new THREE.Vector3(13, 5.4, -15.5), .7, 'BAND 3');
  // Bühne am Übergabepunkt Band 2 → Band 3
  box(2.6, .1, 2.6, matTex(TEX.lochwand([3, 3])), 7, 3.0, -5.6, welt);
  for (const [x, z] of [[5.8, -4.4], [8.2, -4.4], [5.8, -6.8], [8.2, -6.8]]) box(.12, 3, .12, F.blau, x, 1.5, z, welt);
  const st = steuerung(welt, 3.4, -2.2, -Math.PI / 2 + .25);
  // Ralf, Elektromeister mit Helm und Warnweste
  const ralf = person({ stimmlage: .82, name: 'Ralf', rolle: 'Elektromeister', haut: 0xd9a882, haar: 0x3a2a1a, shirt: 0x0460ad, hose: 0x2a3a4a, helm: 0xffffff, weste: true, bart: true });
  ralf.blaseHoehe = 1.55; ralf.blaseSeite = .6;

  /* Laufpunkte: Spieler sitzt, wird per Bodenmarkierung versetzt */
  const ziele = [];
  function marker(name, x, z, yaw, pitch = -.15, hoch = 0) {
    const m = gruppe(x, hoch + .02, z, welt); const ring = new THREE.Mesh(new THREE.RingGeometry(.35, .5, 24), new THREE.MeshBasicMaterial({ color: 0x70ceec, transparent: true, opacity: .85 })); ring.rotation.x = -Math.PI / 2; m.add(ring);
    const pfeil = new THREE.Mesh(new THREE.ConeGeometry(.15, .35, 4), new THREE.MeshBasicMaterial({ color: 0x70ceec })); pfeil.position.y = 1.1; pfeil.rotation.x = Math.PI; m.add(pfeil);
    const z_ = { m, x, z, yaw, pitch, hoch, name, ring, pfeil, aktiv: false }; ziele.push(z_);
    klick(m, 'HIER HIN: ' + name, () => { if (z_.aktiv) gehe(z_); }, { schildHoehe: 1.5 }); m.visible = false;
    return z_;
  }
  animiere((dt, t) => ziele.forEach(z => { if (z.m.visible) { z.pfeil.position.y = 1.1 + Math.sin(t * 3) * .12; z.pfeil.rotation.y += dt * 2; z.ring.scale.setScalar(1 + Math.sin(t * 4) * .08); } }));
  let ort = null; const basisY = spieler.position.y;
  async function gehe(z) { ziele.forEach(o => { o.aktiv = false; o.m.visible = false; }); await sicht.blende(1, .3); Ton.schritt && Ton.schritt(); spieler.position.set(z.x, basisY + z.hoch, z.z); spieler.rotation.y = z.yaw; blick.yaw = 0; blick.pitch = z.pitch; ort = z.name; await sicht.blende(0, .35); }
  const zeigeZiel = z => { z.aktiv = true; z.m.visible = true; };
  const M = {
    start: marker('EINGANG', 0, 3, 0),
    schrank: marker('SCHALTSCHRANK', 2.04, -1.85, -1.32),
    kopf2: marker('BANDANFANG BAND 2', 5.1, -13.6, -.7, -.2),
    buehne: marker('BÜHNE BAND 3', 7.0, -4.4, -.73, -.65, 3.05)
  };
  // Position + Blick zum Start
  spieler.position.set(0, spieler.position.y, 3); spieler.rotation.y = 0; blick.yaw = 0; blick.pitch = -.05;
  ralf.g.position.set(-1.1, 0, 1.4);
  await sicht.blende(0, 1);
  Quests.setzen('IM WERK', ['Band 2 wieder starten', 'Drehzahlwächter justieren']);
  Ton.t(880, .2, 'square', .04);
  await sag(ralf, 'Willkommen in der Kalktrocknung! Ich bin Ralf. Hier drin ist’s laut, darum: Helm auf, Gehörschutz rein.', { geste: 'winken' });
  await sag(ralf, 'Links dreht der Trommeltrockner. Der Kalk wird bei über 100 Grad getrocknet und dann über die Bänder ins Silo gefahren.', { geste: 'zeigen' });

  /* ----- Störung 1: Motorschutz Band 2 ausgelöst ----- */
  let fehler = 0; const falsch = t => { fehler++; Ton.fehler(); sag(ralf, t, { dauer: 3.5 }); };
  // Ein Kalkbrocken klemmt an der Umlenktrommel von Band 2
  const klemmer = gruppe(0, 0, 0, b2.g); const stein = new THREE.Mesh(new THREE.DodecahedronGeometry(.22, 0), mat(0xd9d3c3)); stein.position.set(.15, .12, .1); stein.scale.set(1.2, .9, 1); klemmer.add(stein); klemmer.visible = false;
  // Reparaturschalter am Antrieb von Band 2 (unten am Bandanfang)
  const rep = gruppe(5.45, 1.25, -14.2, welt); rep.rotation.y = -.85; box(.2, .26, .12, 0xffd21f, 0, 0, 0, rep); const repGriff = box(.05, .14, .05, F.rot, 0, 0, .08, rep); box(.16, .04, .02, 0xffd21f, 0, 0, .07, rep);
  const repSchloss = gruppe(0, -.1, .1, rep); box(.05, .06, .02, F.rot, 0, 0, 0, repSchloss); repSchloss.visible = false;
  const repTxt = panel(.2, .05, 260); repTxt.g.fillStyle = '#fff'; repTxt.g.fillRect(0, 0, 260, 64); repTxt.g.fillStyle = '#000'; repTxt.g.font = `18px ${PIXEL}`; repTxt.g.fillText('REP-SCHALTER', 10, 40); repTxt.auf(); repTxt.mesh.position.set(0, .2, .07); rep.add(repTxt.mesh);
  box(.06, 1.25, .06, F.stahlD, 5.45, .62, -14.25, welt);
  let alarm = false, alarmTon = 0;
  animiere((dt, t) => { const an = alarm && Math.sin(t * 9) > 0; st.kuppel.material.emissive.setHex(an ? 0xff2010 : 0); st.rl.intensity = an ? 3 : 0; if (alarm && (alarmTon -= dt) < 0) { alarmTon = 1.4; Ton.t(620, .35, 'square', .05); Ton.t(480, .35, 'square', .05, null, .4); } });
  const S = { q3: 'ein', rep: 'ein', stein: true, quittiert: false, b2: true, b3fehler: false, spalt: 12, fest: false };
  function hmiMalen() {
    const { g, w, h } = st.hmi; g.fillStyle = '#0b1a26'; g.fillRect(0, 0, w, h); g.fillStyle = '#0d8a5a'; g.fillRect(0, 0, w, 56); g.fillStyle = '#fff'; g.font = `20px ${PIXEL}`; g.fillText('BANDANLAGE', 18, 38);
    const zeile = (txt, y, farbe) => { g.fillStyle = farbe; g.fillRect(14, y - 30, w - 28, 44); g.fillStyle = '#000'; g.font = `28px ${TEXT}`; g.fillText(txt, 26, y); };
    [b1, b2, b3].forEach((b, i) => { g.fillStyle = b.laeuft ? '#3cff7a' : '#ff5a4a'; g.beginPath(); g.arc(40 + i * 220, 100, 14, 0, 7); g.fill(); g.fillStyle = '#dfe8ee'; g.font = `16px ${PIXEL}`; g.fillText(b.name, 62 + i * 220, 106); });
    let y = 170;
    if (!S.b2) zeile(S.q3 === 'aus' ? '! STÖRUNG BAND 2: MOTORSCHUTZ Q3' : 'BAND 2 BEREIT · QUITTIEREN', y, S.q3 === 'aus' ? '#ff7a6a' : '#ffd21f'), y += 54;
    if (S.b3fehler) zeile('! BAND 3: DREHZAHLWÄCHTER B7 KEIN SIGNAL', y, '#ff7a6a'), y += 54;
    if (S.b2 && !S.b3fehler) zeile('ALLE BÄNDER IN BETRIEB', y, '#3cff7a');
    st.hmi.knoepfe = [];
    knopfMalen(g, 18, h - 96, 300, 80, 'QUITTIEREN', 'gelb', 18); st.hmi.knoepfe.push({ x: 18, y: h - 96, w: 300, h: 80, aktion: () => hmiQuitt() });
    knopfMalen(g, 340, h - 96, 340, 80, 'BAND START', 'gruen', 18); st.hmi.knoepfe.push({ x: 340, y: h - 96, w: 340, h: 80, aktion: () => hmiStart() });
    st.hmi.auf();
  }
  klick(st.hmi.mesh, null, null, { poke: true });
  const hmiTimer = animiere((() => { let t = 0; return dt => { if ((t -= dt) < 0) { t = .5; hmiMalen(); } }; })());
  let start2 = false, quitt3 = false;
  function hmiQuitt() {
    Ton.klick();
    if (!S.b2 && S.q3 === 'aus') return falsch('Quittieren bringt nix, solange Q3 ausgelöst ist. Erst die Ursache!');
    if (!S.b2 && S.q3 === 'ein') { S.quittiert = true; Ton.ok(); return; }
    if (S.b3fehler) { if (!S.fest) return falsch('Der Fehler steht noch an: Der Sensor bekommt kein Signal.'); S.b3fehler = false; alarm = false; b3.laeuft = true; quitt3 = true; Ton.ok(); }
  }
  function hmiStart() {
    Ton.klick();
    if (S.b2) return;
    if (S.q3 === 'aus') return falsch('Geht nicht: Q3 ist ausgelöst.');
    if (S.rep === 'aus') return falsch('Der Reparaturschalter ist noch aus!');
    if (!S.quittiert) return falsch('Erst die Störung quittieren.');
    S.b2 = true; b2.laeuft = true; b1.laeuft = true; alarm = false; start2 = true; Ton.summ && Ton.summ(true);
  }
  // Q-Schalter im Schrank
  for (const [id, o] of Object.entries(st.q)) klick(o.m, 'MOTORSCHUTZ ' + id, () => {
    if (id !== 'Q3') return Ton.klick();
    if (S.q3 === 'ein') return;
    if (S.stein) return falsch('Stopp! Wenn Du einfach wieder einschaltest, fliegt er gleich wieder raus. Erst die Ursache finden!');
    S.q3 = 'ein'; o.knebel.rotation.z = 0; o.fahne.material.color.setHex(0x5fb35a); Ton.einrasten(); aufgabe('Am Bedienpanel: QUITTIEREN, dann BAND START.', 'BAND 2 · WIEDER STARTEN');
  }, { poke: true, schildHoehe: .14 });
  klick(repGriff, 'REPARATURSCHALTER BAND 2', () => {
    if (S.rep === 'ein') { S.rep = 'aus'; repGriff.rotation.z = Math.PI / 2; repSchloss.visible = true; Ton.einrasten(); aufgabe('Jetzt ist das Band sicher. Zieh den Brocken raus.', 'BAND 2 · URSACHE'); sag(ralf, 'Genau! Ausgeschaltet und mit Deinem Schloss gesichert. Jetzt darfst Du rein.', { dauer: 3.2 }); }
    else if (!S.stein) { S.rep = 'ein'; repGriff.rotation.z = 0; repSchloss.visible = false; Ton.einrasten(); zeigeZiel(M.schrank); aufgabe('Zurück zum Schaltschrank (Bodenmarkierung) und Q3 wieder einschalten.', 'BAND 2 · WIEDER STARTEN'); }
    else falsch('Erst den Brocken entfernen, dann wieder einschalten.');
  }, { poke: true, schildHoehe: .2 });
  klick(stein, 'KALKBROCKEN', async () => {
    if (S.rep === 'ein') return falsch('Halt! Niemals in ein Band greifen, das nur steht. Erst den Reparaturschalter AUS und abschließen!');
    if (!S.stein) return; S.stein = false; Ton.t(180, .25, 'square', .08);
    funken(stein.getWorldPosition(new THREE.Vector3()), 30, { farbe: [.95, .93, .88], kraft: .6, staub: true, schwer: true });
    await tween(.7, k => { stein.position.y = .12 + k * .5; stein.position.z = .1 + k * .8; stein.rotation.x = k * 3; }); klemmer.visible = false; entklick(stein);
    aufgabe('Reparaturschalter wieder einschalten.', 'BAND 2 · URSACHE');
  }, { poke: true, schildHoehe: .35 });

  // Störung auslösen: Band 2 bleibt mit einem Ruck stehen
  await warte(.6);
  klemmer.visible = true; b2.laeuft = false; b1.laeuft = false; S.b2 = false; S.q3 = 'aus'; st.q.Q3.knebel.rotation.z = -.8; st.q.Q3.fahne.material.color.setHex(0xe2453b); alarm = true;
  Ton.zack(); Ton.t(90, .6, 'sawtooth', .1);
  ralf.geste_('zeigen');
  await sag(ralf, 'Oh! Hörst Du das? Band 2 und Band 1 sind stehengeblieben. Die Rundumleuchte am Schaltschrank blinkt.', { dauer: 4.5 });
  await sag(ralf, 'Das ist jetzt Deine Störung. Geh zum Schaltschrank und schau aufs Panel.', { dauer: 3.5 });
  aufgabe('Tipp auf die blaue Bodenmarkierung am Schaltschrank.', 'QUEST · BAND 2 STEHT');
  zeigeZiel(M.schrank);
  await bis(() => ort === 'SCHALTSCHRANK');
  ralf.g.position.set(2.9, 0, -3.4);
  await sag(ralf, 'Q3, der Motorschutzschalter von Band 2, hat ausgelöst. Der Motor war überlastet. Warum wohl?', { geste: 'erklaeren', dauer: 4 });
  aufgabe('Nicht einfach wieder einschalten! Geh zum Bandanfang von Band 2 und such die Ursache.', 'BAND 2 · URSACHE');
  zeigeZiel(M.kopf2);
  await bis(() => ort === 'BANDANFANG BAND 2');
  ralf.g.position.set(5.25, 0, -15.1);
  await sag(ralf, 'Da! Ein Kalkbrocken klemmt an der Umlenktrommel. Deshalb ist der Motor überlastet. Aber nicht reinfassen, erst den Reparaturschalter!', { geste: 'zeigen', dauer: 5 });
  aufgabe('Reparaturschalter (gelber Kasten) AUS und abschließen.', 'BAND 2 · URSACHE');
  await bis(() => ort === 'SCHALTSCHRANK');
  ralf.g.position.set(2.9, 0, -3.4);
  await bis(() => start2);
  Quests.fertig(0); ergebnis.push({ quest: 'Band 2 Störung', sterne: fehler === 0 ? 3 : fehler <= 2 ? 2 : 1 }); fehler = 0;
  ralf.geste_('daumen');
  await sag(ralf, 'Läuft wieder! Und Du hast die Ursache gesucht statt blind einzuschalten. So arbeiten Profis.', { dauer: 4 });

  /* ----- Störung 2: Drehzahlwächter an Band 3 verstellt ----- */
  // Impulsscheibe an der Umlenktrommel von Band 3, Sensor B7 daneben
  const sensorOrt = gruppe(7.2, 3.4, -5.4, welt); sensorOrt.rotation.y = b3.g.rotation.y;
  const scheibe = zyl(.16, .02, 0xc0c6ca, 0, -.08, .5, sensorOrt, 6); scheibe.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const n = box(.05, .05, .03, 0x3a4048, Math.cos(i * Math.PI / 3) * .13, -.08 + Math.sin(i * Math.PI / 3) * .13, .52, sensorOrt); n.userData.i = i; }
  const halter = box(.04, .3, .04, F.stahlD, .32, -.08, .6, sensorOrt);
  const sensor = gruppe(.32, -.08, .6, sensorOrt); const sk = zyl(.025, .14, 0x9aa4aa, 0, 0, 0, sensor, 10); sk.rotation.z = Math.PI / 2; const led = kugel(.014, new THREE.MeshBasicMaterial({ color: 0x331100 }), .075, 0, 0, sensor, 8);
  const sp = panel(.42, .28, 520); sp.mesh.position.set(.75, .25, .55); sp.mesh.rotation.y = -.5; sensorOrt.add(sp.mesh); sp.mesh.visible = false;
  let pulsPhase = 0;
  function sensorAbstand() { sensor.position.x = .17 + S.spalt * .012; }
  sensorAbstand();
  animiere(dt => { if (b3.v > .05 || true) pulsPhase += dt * 4 * Math.max(.3, b3.v + .3); scheibe.rotation.z = -pulsPhase; const signal = S.spalt <= 4 && S.spalt >= 2 && Math.sin(pulsPhase * 6) > 0; led.material.color.setHex(signal ? 0xffc020 : 0x331100); });
  function spMalen() {
    const { g, w, h } = sp; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = CSS.nacht; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = CSS.gelb; g.font = `16px ${PIXEL}`; g.fillText('B7 DREHZAHLWÄCHTER', 22, 40);
    g.fillStyle = '#fff'; g.font = `34px ${TEXT}`; g.fillText(`Abstand: ${S.spalt} mm   (Soll 2–4 mm)`, 22, 90);
    const ok = S.spalt >= 2 && S.spalt <= 4; g.fillStyle = ok ? '#3cff7a' : '#ff7a6a'; g.font = `28px ${TEXT}`; g.fillText(ok ? 'LED blinkt: Signal da!' : 'LED aus: kein Signal', 22, 130);
    sp.knoepfe = [];
    knopfMalen(g, 22, 160, 150, 70, '◀ NÄHER', 'cyan', 16); sp.knoepfe.push({ x: 22, y: 160, w: 150, h: 70, aktion: () => verstellen(-2) });
    knopfMalen(g, 184, 160, 150, 70, 'WEG ▶', 'cyan', 16); sp.knoepfe.push({ x: 184, y: 160, w: 150, h: 70, aktion: () => verstellen(2) });
    knopfMalen(g, 346, 160, 152, 70, 'FEST', 'gelb', 16); sp.knoepfe.push({ x: 346, y: 160, w: 152, h: 70, aktion: () => festziehen() });
    sp.auf();
  }
  function verstellen(d) { if (S.fest) return; S.spalt = Math.max(0, Math.min(14, S.spalt + d)); sensorAbstand(); Ton.einrasten();
    if (S.spalt === 0) { fehler++; Ton.zack(); funken(sensor.getWorldPosition(new THREE.Vector3()), 25, { kraft: .5 }); S.spalt = 2; sensorAbstand(); sag(ralf, 'KRRRK! Der Sensor schleift an der Scheibe. Ein kleines Stück Luft muss bleiben.', { dauer: 3.5 }); }
    spMalen(); }
  function festziehen() { if (S.fest) return; if (S.spalt < 2 || S.spalt > 4) return falsch('So bekommt der Sensor kein Signal. Erst den Abstand einstellen, bis die LED blinkt.'); S.fest = true; Ton.ok(); aufleuchten(sensor, 0x66ff66); sp.mesh.visible = false; zeigeZiel(M.schrank); aufgabe('Sensor sitzt! Zurück zum Schaltschrank und die Störung quittieren.', 'BAND 3 · QUITTIEREN'); }
  klick(sp.mesh, null, null, { poke: true });
  klick(sensor, 'DREHZAHLWÄCHTER B7', () => { if (!S.b3fehler || S.fest) return; sp.mesh.visible = true; spMalen(); }, { poke: true, schildHoehe: .12 });

  await warte(2.5);
  b3.laeuft = false; S.b3fehler = true; alarm = true; b3.materialAn = true;
  Ton.t(300, .4, 'square', .06);
  await sag(ralf, 'Nächste Meldung: Band 3, Drehzahlwächter B7 kein Signal. Der Sensor prüft, ob das Band wirklich dreht.', { geste: 'zeigen', dauer: 5 });
  await sag(ralf, 'Ich tipp auf eine lose Halterung, da vibriert ja alles. Geh rauf auf die Bühne und schau Dir den Sensor an.', { dauer: 4.5 });
  aufgabe('Geh zur Bühne an Band 3 (Bodenmarkierung) und tipp auf den Sensor B7.', 'QUEST · SENSOR');
  zeigeZiel(M.buehne);
  // Zum Justieren läuft die Trommel im Tippbetrieb langsam
  await bis(() => ort === 'BÜHNE BAND 3');
  b3.laeuft = false;
  ralf.g.position.set(8.1, 3.05, -4.2);
  await sag(ralf, 'Siehst Du? Der Sensor ist zu weit weg von der Impulsscheibe. Stell ihn auf 2 bis 4 Millimeter.', { geste: 'erklaeren', dauer: 4.5 });
  aufgabe('Tipp auf den Sensor, stell den Abstand ein und zieh ihn fest.', 'BAND 3 · SENSOR JUSTIEREN');
  await bis(() => S.fest);
  await bis(() => ort === 'SCHALTSCHRANK');
  ralf.g.position.set(2.9, 0, -3.4);
  await bis(() => quitt3);
  Quests.fertig(1); ergebnis.push({ quest: 'Sensor justieren', sterne: fehler === 0 ? 3 : fehler <= 2 ? 2 : 1 });
  aufgabe(null);
  ralf.geste_('daumen');
  await sag(ralf, 'Alle Bänder laufen, der Kalk geht wieder ins Silo. Zwei Störungen an einem Tag, Respekt!', { dauer: 4 });
  await sag(ralf, 'Genau das machen unsere Elektroniker*innen jeden Tag. Komm, ich bring Dich zurück.', { dauer: 3.5 });
  await sicht.blende(1, .9);
  hmiTimer();
  [b1, b2, b3].forEach(b => b.ton && b.ton.stop()); tr.ton && tr.ton.stop(); tr.ton2 && tr.ton2.stop();
  welt.removeFromParent(); ralf.g.removeFromParent(); ralf.blase.mesh.removeFromParent();
  spieler.position.set(0, basisY, 0); spieler.rotation.y = 0;
}
