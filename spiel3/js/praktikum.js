/* =========================================================================
   SZENE 1 – Augen auf: Praktikum im Büro, Berufswahl auf dem Blatt
   ========================================================================= */
import { blick, THREE, scene, gruppe, box, mat, matTex, TEX, panel, knopfMalen, klick, entklick, Ton, tween, warte, bis, sicht, aufgabe, CSS, PIXEL, TEXT, F, funken, aufleuchten, AUGE } from './kern.js';
import { raum, aussicht, tisch, stuhl, licht, plakat } from './umgebung.js';
import { person, sag, schweigen } from './figuren.js';

export async function praktikum() {
  const welt = gruppe();
  welt.add(licht());
  const r = raum({ breite: 7, tiefe: 6, hoehe: 3, boden: TEX.holz([6, 6], 0x8a6a4a), wand: TEX.wand([4, 2], 0xeef0ee), fenster: [[-1.6, 2], [1.6, 2]], vorneZ: -3 }); welt.add(r);
  aussicht(welt, 0, 0, -3.4, 7);
  // Schreibtisch vor dem Spieler (Augenhöhe 1,2 m, Tischplatte 0,74 m)
  const t = tisch(welt, 0, 0, -.62, 1.5, .8);
  box(.34, .02, .24, 0x2a2c30, -.5, .76, -.75, welt); box(.3, .2, .02, 0x1d2a36, -.5, .87, -.86, welt); // Laptop
  box(.08, .1, .08, 0xffffff, .55, .79, -.8, welt); box(.06, .005, .06, 0x6b3f1e, .55, .845, -.8, welt); // Kaffeebecher
  box(.2, .01, .28, 0xf4f2ec, .45, .75, -.5, welt).rotation.y = .3;
  stuhl(welt, 0, -1.3, Math.PI);
  // Regal, Pflanze, Plakate
  box(.4, 1.8, 1.2, 0x8a6a4a, -3.2, .9, -1.4, welt); for (let i = 0; i < 4; i++) box(.36, .02, 1.16, 0x6a5038, -3.18, .3 + i * .45, -1.4, welt);
  for (let i = 0; i < 12; i++) box(.2, .3, .05, [0x0460ad, 0xe2453b, 0xffd21f, 0x5fb35a][i % 4], -3.1, .48 + Math.floor(i / 6) * .45, -1.9 + (i % 6) * .17, welt);
  box(.3, .35, .3, 0x6a5038, 2.9, .17, -2.4, welt); for (let i = 0; i < 6; i++) { const b = box(.08, .5, .02, 0x4e8a3a, 2.9, .55, -2.4, welt); b.rotation.set(Math.sin(i) * .4, i, Math.cos(i) * .3); }
  plakat(welt, 3.38, 1.6, .2, -Math.PI / 2, 'AUSBILDUNG', ['Elektronik', 'Industriemechanik', 'Chemielabor', 'Anlagenführung'], CSS.cyan);
  // Ausbildungsleiterin gegenüber
  const lena = person({ stimmlage: .88, name: 'Herr Ax', rolle: 'Ausbildungsleitung', haut: 0xe0b08a, haar: 0x3a2a1a, brille: true, shirt: 0xf4f2ec, hose: 0x2a3a4a });
  lena.g.position.set(.35, 0, -1.6); lena.blaseHoehe = 1.5; lena.blaseSeite = .62;
  // Ablauf
  aufgabe(null);
  await sicht.aufwachen();
  await sag(lena, 'Guten Morgen! Ich bin Herr Ax, der Ausbildungsleiter. Willkommen zu Deinem Praktikumstag bei Schaefer Kalk!', { geste: 'winken' });
  await sag(lena, 'Heute schnupperst Du in einen echten Ausbildungsberuf rein. Ich hab Dir was mitgebracht.', { geste: 'erklaeren' });
  // Blatt gleitet über den Tisch zum Spieler
  const blatt = panel(.42, .3, 840); const { g, w, h } = blatt;
  const BERUFE = [
    { id: 'elektro', titel: 'Elektroniker/-in', unter: 'Strom und SPS', farbe: 'cyan', frei: true },
    { id: 'mechanik', titel: 'Industriemechaniker/-in', unter: 'Metall und Schweißen', farbe: 'gelb', frei: true },
    { id: 'p1', titel: 'Platzhalter 1', unter: 'kommt bald', farbe: 'grau', frei: false },
    { id: 'p2', titel: 'Platzhalter 2', unter: 'kommt bald', farbe: 'grau', frei: false }
  ];
  let wahl = null, hoverId = null;
  function malen() {
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(0,0,0,${.012 + Math.random() * .01})`; g.fillRect(0, y, w, 1); }
    g.fillStyle = CSS.blau; g.fillRect(0, 0, w, 90); g.fillStyle = '#fff'; g.font = `24px ${PIXEL}`; g.fillText('PRAKTIKUMSPLAN', 34, 58);
    g.fillStyle = '#c9e04a'; g.font = `14px ${PIXEL}`; g.fillText('SCHAEFER KALK · HAHNSTÄTTEN', w - 440, 56);
    g.fillStyle = '#1d1d1b'; g.font = `34px ${TEXT}`; g.fillText('Welchen Beruf willst Du Dir heute anschauen?', 34, 140);
    blatt.knoepfe = [];
    BERUFE.forEach((b, i) => {
      const x = 34 + (i % 2) * 392, y = 170 + Math.floor(i / 2) * 200, bw = 370, bh = 180;
      g.fillStyle = '#000'; g.fillRect(x - 4, y - 4, bw + 8, bh + 8);
      const f = { cyan: CSS.cyan, gelb: CSS.gelb, grau: '#c8cdd1' }[b.farbe];
      g.fillStyle = hoverId === b.id ? '#fff' : f; g.fillRect(x, y, bw, bh);
      g.fillStyle = '#1d1d1b'; g.font = `20px ${PIXEL}`; g.fillText(b.titel.length > 18 ? b.titel.slice(0, 18) : b.titel, x + 20, y + 54);
      if (b.titel.length > 18) g.fillText(b.titel.slice(18), x + 20, y + 84);
      g.font = `30px ${TEXT}`; g.fillStyle = '#33475b'; g.fillText(b.unter, x + 20, y + 130);
      if (!b.frei) { g.fillStyle = '#5d6b76'; g.font = `14px ${PIXEL}`; g.fillText('🔒 BALD', x + bw - 130, y + 160); }
      else { g.fillStyle = CSS.blau; g.font = `14px ${PIXEL}`; g.fillText('ANTIPPEN ▶', x + bw - 160, y + 160); }
      if (wahl === b.id) { g.save(); g.translate(x + bw - 100, y + 90); g.rotate(-.25); g.strokeStyle = CSS.rot; g.lineWidth = 8; g.strokeRect(-90, -40, 180, 80); g.fillStyle = CSS.rot; g.font = `20px ${PIXEL}`; g.textAlign = 'center'; g.fillText('GEWÄHLT', 0, 10); g.restore(); }
      blatt.knoepfe.push({ x, y, w: bw, h: bh, aktion: () => { if (wahl) return; if (!b.frei) { Ton.fehler(); sag(lena, 'Den Beruf bauen wir gerade noch auf. Nimm einen der oberen beiden!', { dauer: 3.5 }); return; } wahl = b.id; } });
    });
    blatt.auf();
  }
  malen();
  blatt.mesh.rotation.x = -Math.PI / 2 + .55; blatt.mesh.position.set(.25, .9, -1.2); blatt.mesh.rotation.z = .5; welt.add(blatt.mesh);
  klick(blatt.mesh, null, null, { poke: true });
  Ton.papier();
  lena.geste_('zeigen');
  const p0 = blick.pitch; tween(1.4, k => { blatt.mesh.visible && (blick.pitch = p0 + (-.62 - p0) * k * k * (3 - 2 * k)); });
  await tween(1.2, k => { blatt.mesh.position.set(.25 * (1 - k), .78 + Math.sin(k * Math.PI) * .12, -1.2 + k * .72); blatt.mesh.rotation.z = .5 * (1 - k); });
  Ton.papier();
  aufgabe('Tipp auf dem Blatt auf einen Beruf (zeigen + kneifen oder antippen).', 'BERUFSWAHL');
  await sag(lena, 'Schau aufs Blatt und tipp den Beruf an, den Du Dir anschauen willst.', { dauer: 4 });
  await bis(() => { return !!wahl; });
  malen(); Ton.zack(); funken(new THREE.Vector3(0, .82, -.48), 12, { farbe: [1, .3, .3], kraft: .4, leben: .4 });
  aufgabe(null);
  const b = BERUFE.find(x => x.id === wahl);
  await sag(lena, wahl === 'elektro' ? 'Elektronik, starke Wahl! Dominik aus der Lehrwerkstatt wartet schon auf Dich.' : 'Industriemechanik, cool! Dirk aus der Metallwerkstatt holt Dich gleich ab.', { geste: 'daumen', dauer: 3.5 });
  schweigen(lena);
  await sicht.blende(1, .8);
  welt.removeFromParent(); entklick(blatt.mesh); lena.g.removeFromParent(); lena.blase.mesh.removeFromParent();
  return b.id;
}
