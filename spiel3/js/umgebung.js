/* =========================================================================
   UMGEBUNG – Räume, Möbel, Fenster mit Blick aufs Kalkwerk, Licht
   ========================================================================= */
import { THREE, scene, box, zyl, kugel, mat, matTex, TEX, gruppe, panel, CSS, PIXEL, TEXT, F, hash, animiere } from './kern.js';

export function licht(farbeOben = 0xffffff, farbeUnten = 0x8a8579, staerke = 1.5) {
  const g = gruppe();
  const h = new THREE.HemisphereLight(farbeOben, farbeUnten, staerke); g.add(h);
  const d = new THREE.DirectionalLight(0xfff4e0, 1.2); d.position.set(2.5, 5, 3); g.add(d);
  const d2 = new THREE.DirectionalLight(0xbfd8ff, .35); d2.position.set(-3, 2, -2); g.add(d2);
  return g;
}

/* Blick nach draußen: Laybruch-Terrassen, Schachtöfen, Silos, Förderband */
export function aussicht(eltern, x, y, z, breite = 6, ry = 0) {
  const g = gruppe(x, y, z, eltern); g.rotation.y = ry;
  const himmel = panel(breite * 3, 6, 512); const { g: c, w, h } = himmel;
  const grad = c.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, '#6fb2e0'); grad.addColorStop(.55, '#bfe0ef'); grad.addColorStop(1, '#e6eef0'); c.fillStyle = grad; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,255,255,.75)'; const cx = hash(i) * w, cy = 20 + hash(i, 2) * 60; c.beginPath(); c.ellipse(cx, cy, 40 + hash(i, 3) * 50, 10 + hash(i, 4) * 8, 0, 0, 7); c.fill(); }
  c.fillStyle = '#6f9a6a'; c.beginPath(); c.moveTo(0, h * .62); for (let x = 0; x <= w; x += 16) c.lineTo(x, h * .58 + Math.sin(x * .02) * 14 + Math.sin(x * .07) * 5); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  himmel.auf(); himmel.mesh.position.set(0, 1.6, -9); g.add(himmel.mesh); himmel.mesh.material.side = THREE.FrontSide;
  // Steinbruch-Terrassen
  const fels = [0xd9d3c3, 0xcdc6b5, 0xc4bdab];
  fels.forEach((f, i) => box(breite * 2.2, .5 + i * .2, .8, f, 0, -.2 + i * .45, -8 + i * .9, g));
  // Werk: Schachtöfen (GGR), Silos, Förderband, Leitstand
  const weiss = 0xeceae4, blau = F.blau;
  for (const [ox, hh] of [[-2.2, 3.2], [-1.4, 3.6], [-.6, 3.1]]) { box(.55, hh, .55, weiss, ox, hh / 2 - .3, -6.5, g); box(.65, .2, .65, 0x9aa4aa, ox, hh - .25, -6.5, g); box(.55, .15, .56, blau, ox, hh * .7, -6.5, g); zyl(.06, .8, 0x7d8a93, ox + .15, hh + .1, -6.5, g); }
  for (const ox of [1.2, 1.8, 2.4]) { zyl(.28, 2.6, weiss, ox, 1, -6.2, g, 14); box(.6, .12, .6, blau, ox, 1.8, -6.2, g); }
  const band = box(4.5, .12, .25, 0x5a6066, .2, 1.5, -5.6, g); band.rotation.z = .2;
  box(1.6, 1, 1, 0xd8dbe0, 3.2, .2, -6, g); box(1.7, .1, 1.1, blau, 3.2, .75, -6, g);
  // Dampf aus den Öfen
  const wolken = [];
  for (let i = 0; i < 10; i++) { const k = kugel(.12, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6 }), -1.4, 4, -6.5, g, 8); wolken.push({ k, t: i / 10, x0: [-2.2, -1.4, -.6][i % 3] }); }
  animiere((dt, t) => { for (const w2 of wolken) { w2.t = (w2.t + dt * .08) % 1; w2.k.position.set(w2.x0 + w2.t * .8, 3.6 + w2.t * 1.6, -6.5); w2.k.scale.setScalar(1 + w2.t * 4); w2.k.material.opacity = .55 * (1 - w2.t); } });
  return g;
}

/* Fensterwand mit Rahmen, durch die man die Aussicht sieht */
export function fensterwand(eltern, z, breite, hoehe, tex, fenster = [[-1.5, 2.4], [1.5, 2.4]], fy = 1.1, fh = 1.3) {
  const g = gruppe(0, 0, z, eltern);
  // Wand in Streifen um die Fenster herum
  const teile = []; let x = -breite / 2;
  const sortiert = fenster.slice().sort((a, b) => a[0] - b[0]);
  for (const [fx, fw] of sortiert) { const l = fx - fw / 2; if (l > x) teile.push([x, l]); x = fx + fw / 2; }
  if (x < breite / 2) teile.push([x, breite / 2]);
  for (const [a, b] of teile) box(b - a, hoehe, .2, matTex(tex), (a + b) / 2, hoehe / 2, 0, g);
  for (const [fx, fw] of sortiert) {
    box(fw, fy, .2, matTex(tex), fx, fy / 2, 0, g); box(fw, hoehe - fy - fh, .2, matTex(tex), fx, fy + fh + (hoehe - fy - fh) / 2, 0, g);
    box(fw + .08, .08, .28, 0x3a4048, fx, fy, .02, g); box(fw + .08, .08, .28, 0x3a4048, fx, fy + fh, .02, g);
    box(.08, fh, .28, 0x3a4048, fx - fw / 2, fy + fh / 2, .02, g); box(.08, fh, .28, 0x3a4048, fx + fw / 2, fy + fh / 2, .02, g); box(.05, fh, .2, 0x3a4048, fx, fy + fh / 2, .02, g);
    const glas = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .12 })); glas.position.set(fx, fy + fh / 2, 0); g.add(glas);
  }
  return g;
}

/* Raum: Boden, Decke, Wände (eine Fensterwand vorne) */
export function raum({ breite = 10, tiefe = 10, hoehe = 3.4, boden = TEX.fliese([10, 10]), wand = TEX.wand([6, 2]), decke = 0xdfe3e6, fenster = null, vorneZ = -4.5 } = {}) {
  const g = gruppe();
  const b = new THREE.Mesh(new THREE.PlaneGeometry(breite, tiefe), matTex(boden)); b.rotation.x = -Math.PI / 2; b.position.z = vorneZ + tiefe / 2; g.add(b);
  const d = new THREE.Mesh(new THREE.PlaneGeometry(breite, tiefe), mat(decke)); d.rotation.x = Math.PI / 2; d.position.set(0, hoehe, vorneZ + tiefe / 2); g.add(d);
  if (fenster) fensterwand(g, vorneZ, breite, hoehe, wand, fenster);
  else box(breite, hoehe, .2, matTex(wand), 0, hoehe / 2, vorneZ, g);
  box(.2, hoehe, tiefe, matTex(wand), -breite / 2, hoehe / 2, vorneZ + tiefe / 2, g);
  box(.2, hoehe, tiefe, matTex(wand), breite / 2, hoehe / 2, vorneZ + tiefe / 2, g);
  box(breite, hoehe, .2, matTex(wand), 0, hoehe / 2, vorneZ + tiefe, g);
  // Deckenleuchten
  for (let x = -breite / 2 + 1.5; x < breite / 2; x += 2.5) for (let z = vorneZ + 1; z < vorneZ + tiefe; z += 2.2) { box(1.2, .05, .22, new THREE.MeshBasicMaterial({ color: 0xfffbea }), x, hoehe - .03, z, g); box(1.26, .06, .28, 0xbfc5ca, x, hoehe - .01, z, g); }
  // Sockelleiste
  box(breite, .1, .02, 0x5a6066, 0, .05, vorneZ + .11, g);
  return g;
}

/* Tisch mit Holzplatte */
export function tisch(eltern, x, y, z, w = 1.4, d = .75, h = .74, farbe = 0xb08a62) {
  const g = gruppe(x, y, z, eltern);
  box(w, .04, d, matTex(TEX.holz([2, 1], farbe)), 0, h, 0, g);
  box(w - .02, .02, d - .02, 0x6a5038, 0, h - .03, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.05, h - .02, .05, 0x3a4048, sx * (w / 2 - .06), (h - .02) / 2, sz * (d / 2 - .06), g);
  return g;
}
/* Werkbank mit Schraubstock und Schubladen */
export function werkbank(eltern, x, z, ry = 0, w = 1.8, mitSchraubstock = true) {
  const g = gruppe(x, 0, z, eltern); g.rotation.y = ry;
  box(w, .05, .75, matTex(TEX.holz([3, 1], 0xc89a62)), 0, .86, 0, g);
  box(w, .8, .7, 0x34506b, 0, .43, 0, g);
  for (let i = 0; i < 3; i++) { box(.5, .2, .02, 0x4a6a8a, -w / 2 + .35, .7 - i * .24, .36, g); box(.12, .025, .03, 0xc0c6ca, -w / 2 + .35, .7 - i * .24, .38, g); }
  if (mitSchraubstock) { box(.16, .1, .2, 0x2f5f8f, w / 2 - .25, .94, .2, g); box(.17, .06, .05, 0x2f5f8f, w / 2 - .25, .97, .32, g); zyl(.012, .2, 0xc0c6ca, w / 2 - .25, .95, .38, g, 8).rotation.x = Math.PI / 2; }
  return g;
}
/* Werkzeugwand mit Silhouetten */
export function werkzeugwand(eltern, x, y, z, ry = 0) {
  const g = gruppe(x, y, z, eltern); g.rotation.y = ry;
  box(2, 1, .03, matTex(TEX.lochwand([4, 2])), 0, 0, 0, g);
  const werkz = [[-0.8, .2, .06, .35, 0xe2453b], [-.6, .15, .05, .3, 0xffd21f], [-.4, .2, .04, .4, 0x2a2c30], [-.15, .1, .2, .05, 0x7d8a93], [.15, .25, .05, .28, 0xe2453b], [.35, .2, .05, .3, 0x0460ad], [.6, .1, .22, .14, 0xffd21f], [.85, .2, .04, .35, 0x2a2c30]];
  for (const [wx, wy, ww, wh, f] of werkz) { box(ww, wh, .03, f, wx, wy, .03, g); box(ww + .02, wh + .02, .005, 0x3a3226, wx, wy, .016, g); }
  box(2, .05, .06, 0x7d8a93, 0, -.35, .04, g);
  return g;
}
/* Wandplakat */
export function plakat(eltern, x, y, z, ry, titel, zeilen, farbe = CSS.gelb) {
  const p = panel(.7, .95, 420); const { g, w, h } = p;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f2ec'; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = farbe; g.fillRect(6, 6, w - 12, 80);
  g.fillStyle = '#1d1d1b'; g.font = `18px ${PIXEL}`; g.fillText(titel, 22, 54);
  zeilen.forEach((z, i) => { g.fillStyle = CSS.blau; g.font = `16px ${PIXEL}`; g.fillText(String(i + 1), 22, 140 + i * 82); g.fillStyle = '#1d1d1b'; g.font = `30px ${TEXT}`; g.fillText(z, 58, 142 + i * 82); });
  p.auf(); p.mesh.position.set(x, y, z); p.mesh.rotation.y = ry; eltern.add(p.mesh); return p;
}
/* Stuhl */
export function stuhl(eltern, x, z, ry = 0) { const g = gruppe(x, 0, z, eltern); g.rotation.y = ry; box(.45, .05, .45, 0x1a3a5a, 0, .46, 0, g); box(.45, .45, .05, 0x1a3a5a, 0, .7, .2, g); zyl(.03, .44, 0x3a4048, 0, .22, 0, g, 8); box(.5, .03, .06, 0x3a4048, 0, .02, 0, g); box(.06, .03, .5, 0x3a4048, 0, .02, 0, g); return g; }
