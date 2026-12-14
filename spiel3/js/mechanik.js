/* =========================================================================
   INDUSTRIEMECHANIK: Metall-Lehrwerkstatt (Anreißen + Körnen, Feilen auf Maß,
   MAG-Schweißen mit Live-HUD) und Einsatz im Werk (Gurtschieflauf, Lagerschaden)
   ========================================================================= */
import { THREE, scene, kamera, spieler, gruppe, box, zyl, kugel, mat, matTex, TEX, panel, knopfMalen, umbruch, klick, entklick, Ton, tween, warte, bis, sicht, aufgabe, Quests, toast, CSS, PIXEL, TEXT, F, funken, aufleuchten, animiere, zeit, blick, hash, clamp, lerp, werkzeug, renderer } from './kern.js';
import { raum, aussicht, werkbank, werkzeugwand, plakat, licht } from './umgebung.js';
import { person, sag } from './figuren.js';
import { halle, foerderband, trommeltrockner } from './anlage.js';

const sterneVon = f => f === 0 ? 3 : f <= 2 ? 2 : 1;
const V = () => new THREE.Vector3();

/* ---------- Metall-Lehrwerkstatt ---------- */
function werkstatt() {
  const welt = gruppe();
  welt.add(licht(0xffffff, 0x7d8a93, 1.5));
  const r = raum({ breite: 14, tiefe: 12, hoehe: 4.4, boden: TEX.beton([10, 8], 0xa4a6a2), wand: TEX.wand([8, 3], 0xe6e8e4), fenster: [[-4.5, 2.6], [-1.5, 2.6], [1.5, 2.6], [4.5, 2.6]], vorneZ: -5 }); welt.add(r);
  aussicht(welt, 0, .3, -5.4, 14);
  box(14, .35, .05, F.blau, 0, 3.8, -4.88, welt);
  const schild = panel(3.2, .3, 1024); schild.g.fillStyle = CSS.blau; schild.g.fillRect(0, 0, 1024, 96); schild.g.fillStyle = '#fff'; schild.g.font = `34px ${PIXEL}`; schild.g.fillText('LEHRWERKSTATT METALL', 50, 64); schild.auf(); schild.mesh.position.set(0, 3.3, -4.88); welt.add(schild.mesh);
  for (const [x, z] of [[-3.2, -1.8], [-3.2, .6], [3.2, -1.8], [3.2, .6], [-3.2, 3], [3.2, 3]]) werkbank(welt, x, z, 0, 2.2, true);
  // Säulenbohrmaschine
  const bm = gruppe(-6, 0, -3.6, welt); box(.5, .08, .5, 0x3a4048, 0, .04, 0, bm); zyl(.05, 1.8, 0xc0c6ca, 0, .95, -.12, bm, 10); box(.32, .3, .45, 0x2f7d4a, 0, 1.75, 0, bm); box(.25, .04, .25, 0x5a6066, 0, .85, .05, bm); zyl(.015, .12, 0xd8dde0, 0, 1.52, .1, bm, 6);
  // Drehmaschine
  const dm = gruppe(-5.6, 0, 1.6, welt); dm.rotation.y = Math.PI / 2; box(1.9, .8, .5, 0x2f7d4a, 0, .4, 0, dm); box(1.9, .08, .3, 0xc0c6ca, 0, .84, 0, dm); box(.45, .45, .45, 0x2f7d4a, -.75, 1.05, 0, dm); const fut = zyl(.1, .1, 0x9aa4aa, -.47, 1.05, 0, dm, 12); fut.rotation.z = Math.PI / 2; box(.2, .2, .3, 0x2f7d4a, .7, .98, 0, dm);
  // Schweißkabinen mit Vorhang
  for (let i = 0; i < 2; i++) { const k = gruppe(5.4, 0, -3.5 + i * 2.3, welt); for (const s of [-1, 1]) box(1.8, 2, .04, new THREE.MeshLambertMaterial({ color: 0xff7a1a, transparent: true, opacity: .75 }), 0, 1.15, s * .95, k); box(.04, 2.1, 1.9, 0x5a6066, .9, 1.1, 0, k); box(.8, .05, .6, 0x5a6066, 0, .85, 0, k); }
  werkzeugwand(welt, -6.85, 1.6, -.5, Math.PI / 2);
  plakat(welt, -6.88, 1.7, 3.4, Math.PI / 2, 'SICHER ARBEITEN', ['Schutzbrille auf!', 'Keine Handschuhe', '  an der Bohrmaschine', 'Lange Haare', '  zusammenbinden', 'Schweißhelm beim', '  Schweißen'], CSS.gelb);
  // Materialregal
  for (let i = 0; i < 5; i++) box(1.8, .04, .4, F.blau, 2.4, .4 + i * .42, 5.6, welt);
  for (let i = 0; i < 9; i++) box(1.7, .025, .03, 0x8a9096, 2.4, .45 + (i % 4) * .42, 5.5 - (i % 3) * .1, welt);
  // Azubis
  const azubis = [person({ shirt: 0xe2453b, haar: 0x2a1a10, name: 'Lea', frisur: 'zopf', haut: 0xe8b894 }), person({ shirt: 0x5fb35a, haar: 0x1a1210, name: 'Mert', haut: 0xb98060 })];
  azubis[0].g.position.set(-3.2, 0, -2.4); azubis[1].g.position.set(3.4, 0, .1);
  azubis.forEach((a, i) => { welt.add(a.g); a.schaut = false; a.kopf.rotation.x = .5; animiere((dt, t) => { a.arme[1].schulter.rotation.x = -1 + Math.sin(t * 5 + i) * .25; a.arme[0].schulter.rotation.x = -.8; }); });
  return welt;
}

/* Kleines Werkzeug-Panel */
function werkzeugPanel(eltern, x, y, z, ry, knoepfe, titel) {
  const p = panel(.44, .3, 560); p.mesh.position.set(x, y, z); p.mesh.rotation.order = 'YXZ'; p.mesh.rotation.set(-.35, ry, 0); eltern.add(p.mesh);
  p.zustand = {};
  p.malen = (info = '') => {
    const { g, w, h } = p; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = CSS.nacht; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = CSS.gelb; g.font = `16px ${PIXEL}`; g.fillText(titel, 20, 38);
    g.fillStyle = '#fff'; g.font = `26px ${TEXT}`; umbruch(g, info, w - 40).slice(0, 2).forEach((z, i) => g.fillText(z, 20, 78 + i * 30));
    p.knoepfe = [];
    knoepfe.forEach((k, i) => { const bx = 20 + (i % 2) * 264, by = 150 + Math.floor(i / 2) * 84, aktiv = k.aktiv && k.aktiv(); knopfMalen(g, bx, by, 250, 72, k.text, aktiv ? 'gelb' : (k.art || 'blau'), 15); p.knoepfe.push({ x: bx, y: by, w: 250, h: 72, aktion: k.aktion }); });
    p.auf();
  };
  klick(p.mesh, null, null, { poke: true });
  return p;
}

/* =========================================================================
   Ablauf Lehrwerkstatt Metall
   ========================================================================= */
export async function mechanik(ergebnis) {
  const welt = werkstatt();
  const dirk = person({ stimmlage: .95, name: 'Dirk', rolle: 'Ausbilder Metall', haut: 0xe0b08a, haar: 0x9a9a9a, brille: true, shirt: 0x5a6066, hose: 0x2a3a4a, bart: true });
  dirk.g.position.set(.85, 0, -1.55); dirk.blaseHoehe = 1.45; dirk.blaseSeite = .5;
  const bank = gruppe(0, 0, 0, welt);
  box(1.5, .05, .7, matTex(TEX.holz([3, 1], 0xc89a62)), 0, .78, -.72, bank); box(1.5, .72, .62, 0x34506b, 0, .38, -.74, bank);
  blick.yaw = 0; blick.pitch = -.55;
  await sicht.blende(0, .8);
  Quests.setzen('METALL', ['Anreißen und Körnen', 'Feilen auf Maß', 'Schweißnaht', 'Einsatz im Werk']);
  await sag(dirk, 'Servus, ich bin Dirk! Bei uns Industriemechaniker*innen zählt jeder Zehntelmillimeter.', { geste: 'winken' });
  let fehler = 0; const falsch = t => { fehler++; Ton.fehler(); sag(dirk, t, { dauer: 3.5 }); };

  /* ----- Quest 1: Anreißen und Körnen ----- */
  const PW = .24, PH = .16; // Blech 240 × 160 mm
  const blech = gruppe(-.06, .81, -.5, bank);
  const pl = box(PW, .006, PH, new THREE.MeshLambertMaterial({ color: 0x2c4f9a }), 0, 0, 0, blech); // blaue Anreißfarbe
  box(PW + .004, .005, PH + .004, 0x8a9096, 0, -.002, 0, blech);
  const mm = (x, z) => new THREE.Vector3(-PW / 2 + x / 1000, .004, -PH / 2 + z / 1000);
  // Maßstäbe oben (x) und links (z) mit anklickbaren Strichen alle 20 mm
  const lineal = (achse) => { const g = gruppe(0, 0, 0, blech); const lang = achse === 'x' ? PW : PH; const b = box(achse === 'x' ? lang + .02 : .03, .004, achse === 'x' ? .03 : lang + .02, 0xd8dde0, achse === 'x' ? 0 : -PW / 2 - .03, .004, achse === 'x' ? -PH / 2 - .03 : 0, g); return g; };
  lineal('x'); lineal('z');
  const ziele = { x: [40, 200], z: [40, 120] }, linien = { x: [], z: [] };
  const linienMat = new THREE.MeshBasicMaterial({ color: 0xe8eef2 });
  async function reissen(achse, wert) {
    const l = achse === 'x' ? box(.0012, .002, PH, linienMat, 0, 0, 0, blech) : box(PW, .002, .0012, linienMat, 0, 0, 0, blech);
    const p = mm(achse === 'x' ? wert : PW * 500, achse === 'z' ? wert : PH * 500); l.position.set(achse === 'x' ? p.x : 0, .0042, achse === 'z' ? p.z : 0);
    Ton.r(.4, .05, 3000, 6000);
    await tween(.45, k => { if (achse === 'x') l.scale.z = k; else l.scale.x = k; });
    return l;
  }
  const striche = [];
  for (const achse of ['x', 'z']) {
    const max = achse === 'x' ? 240 : 160;
    for (let v = 20; v < max; v += 20) {
      const p = mm(achse === 'x' ? v : 0, achse === 'z' ? v : 0);
      const s = box(achse === 'x' ? .004 : .028, .006, achse === 'x' ? .028 : .004, 0x1d1d1b, achse === 'x' ? p.x : -PW / 2 - .03, .008, achse === 'x' ? -PH / 2 - .03 : p.z, blech);
      const lab = panel(.03, .014, 64); lab.g.fillStyle = '#000'; lab.g.font = `30px ${PIXEL}`; lab.g.textAlign = 'center'; lab.g.fillText(String(v), 32, 26); lab.auf(); lab.mesh.rotation.x = -Math.PI / 2; lab.mesh.position.set(achse === 'x' ? p.x : -PW / 2 - .052, .0075, achse === 'x' ? -PH / 2 - .052 : p.z); blech.add(lab.mesh);
      striche.push(s);
      klick(s, `${achse === 'x' ? 'MASSSTAB OBEN' : 'MASSSTAB LINKS'} · ${v} MM`, async () => {
        if (phase !== 'reissen') return;
        if (linien[achse].length >= 2) return Ton.klick();
        if (!ziele[achse].includes(v)) { const l = await reissen(achse, v); l.material = new THREE.MeshBasicMaterial({ color: 0xff7a6a }); falsch(`Falsches Maß! Laut Zeichnung brauchst Du ${achse === 'x' ? '40 und 200' : '40 und 120'} mm. Ich wisch die Linie weg.`); await warte(1.2); l.removeFromParent(); return; }
        if (linien[achse].some(l => l.v === v)) return;
        const l = await reissen(achse, v); l.v = v; linien[achse].push(l); aufleuchten(s);
      }, { poke: true, schildHoehe: .04 });
    }
  }
  // Zeichnung als Plakat auf dem Tisch
  const zeich = panel(.22, .16, 400); zeich.mesh.rotation.x = -Math.PI / 2 + .5; zeich.mesh.position.set(.36, .9, -.55); bank.add(zeich.mesh);
  (() => { const { g, w, h } = zeich; g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f3f8a'; g.lineWidth = 3; g.strokeRect(40, 50, 300, 200); g.fillStyle = '#1f3f8a'; g.font = `18px ${PIXEL}`; g.fillText('ZEICHNUNG A-12', 40, 32); g.font = `22px ${TEXT}`;
    for (const [x, z] of [[40, 40], [200, 40], [40, 120], [200, 120]]) { const px = 40 + x / 240 * 300, pz = 50 + z / 160 * 200; g.beginPath(); g.arc(px, pz, 8, 0, 7); g.stroke(); }
    g.fillText('40', 84, 272); g.fillText('200', 270, 272); g.fillText('40', 6, 108); g.fillText('120', 0, 208); g.fillText('Bohrungen Ø 8 · alle Maße in mm', 40, 292); zeich.auf(); })();
  let phase = 'reissen';
  aufgabe('Maßstab oben: 40 und 200. Links: 40 und 120.', 'QUEST 1 · ANREISSEN');
  await sag(dirk, 'Erst anreißen. Die Zeichnung liegt rechts. Tipp auf die richtigen Striche am Maßstab, dann zieh ich die Linie mit der Reißnadel.', { geste: 'erklaeren', dauer: 6 });
  await bis(() => linien.x.length === 2 && linien.z.length === 2);
  Ton.ok();
  await sag(dirk, 'Sauber! Jetzt körnen: Körner genau auf jedes Kreuz setzen, dann im richtigen Moment mit dem Hammer drauf.', { geste: 'zeigen', dauer: 5 });
  phase = 'koernen';
  // Körner + Hammer
  const koerner = gruppe(0, 0, 0, blech); zyl(.005, .09, 0xc0c6ca, 0, .045, 0, koerner, 8); zyl(.0015, .012, 0x9aa4aa, 0, .004, 0, koerner, 6); koerner.visible = false;
  const hammer = gruppe(0, 0, 0, blech); box(.025, .025, .07, 0x5a6066, 0, .12, 0, hammer); box(.012, .012, .16, 0x8a5a2a, 0, .12, .1, hammer); hammer.visible = false;
  const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 32), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 990; blech.add(ring); ring.visible = false; window.__ring = ring;
  const ziel = new THREE.Mesh(new THREE.RingGeometry(.0085, .0115, 32), new THREE.MeshBasicMaterial({ color: 0x3cff7a, depthTest: false, transparent: true, opacity: .8 })); ziel.rotation.x = -Math.PI / 2; ziel.renderOrder = 989; blech.add(ziel); ziel.visible = false;
  const kreuze = []; for (const x of ziele.x) for (const z of ziele.z) kreuze.push({ x, z, fertig: false, fehler: 0 });
  let aktiv = null, ringT = 0, schlag = 0;
  animiere(dt => { if (aktiv && ring.visible) { ringT += dt; const s = .03 * (1 - (ringT % 1.3) / 1.3) + .002; ring.scale.setScalar(s); ring.material.color.setHex(s > .0085 && s < .0115 ? 0x3cff7a : 0xffd21f); } });
  klick(pl, 'BLECH · KÖRNER ANSETZEN', async t => {
    if (phase !== 'koernen') return;
    const lp = blech.worldToLocal(t.point.clone());
    if (aktiv && ring.visible) { // Hammerschlag
      const s = ring.scale.x, gut = s > .007 && s < .013;
      hammer.visible = true; await tween(.12, k => { hammer.rotation.x = -.9 + k * .9; }); Ton.t(gut ? 1400 : 700, .06, 'square', .12); Ton.r(.05, .1, 2000, 800);
      funken(koerner.getWorldPosition(V()), gut ? 6 : 2, { kraft: .2, leben: .15 });
      if (!gut) { schlag++; if (schlag > 2) { fehler++; schlag = 0; } sag(dirk, s > .013 ? 'Zu früh! Warte, bis der Ring auf dem grünen Kreis ist.' : 'Zu spät, der Ring war schon durch.', { dauer: 2.5 }); return; }
      const punkt = kugel(.0028, new THREE.MeshBasicMaterial({ color: 0x0a0a0a }), koerner.position.x, .0035, koerner.position.z, blech, 8); punkt.scale.y = .3;
      aktiv.fertig = true; ring.visible = false; ziel.visible = false; koerner.visible = false; setTimeout(() => hammer.visible = false, 250); aktiv = null; schlag = 0; Ton.einrasten();
      return;
    }
    // Körner ansetzen: nächstes Kreuz suchen
    const naechstes = kreuze.filter(k => !k.fertig).map(k => ({ k, d: mm(k.x, k.z).distanceTo(new THREE.Vector3(lp.x, .004, lp.z)) * 1000 })).sort((a, b) => a.d - b.d)[0];
    if (!naechstes) return;
    if (naechstes.d > 12) return sag(dirk, 'Setz den Körner auf ein Kreuz, wo sich zwei Linien schneiden.', { dauer: 2.5 });
    aktiv = naechstes.k; aktiv.fehler = naechstes.d; koerner.position.set(lp.x, 0, lp.z); koerner.visible = true;
    const zp = mm(aktiv.x, aktiv.z); ring.position.set(lp.x, .006, lp.z); ziel.position.set(lp.x, .0055, lp.z); ring.visible = true; ziel.visible = true; ringT = 0; Ton.t(900, .04);
    if (naechstes.d > 3) toast('UNGENAU', `${naechstes.d.toFixed(1)} mm neben dem Kreuz`, CSS.rot); else toast('GENAU', `${naechstes.d.toFixed(1)} mm`, CSS.gruen);
    aufgabe('Tipp nochmal, wenn der Ring auf Grün ist: Hammer!', 'QUEST 1 · KÖRNEN');
  }, { poke: true, schildHoehe: .06 });
  aufgabe('Tipp auf ein Linienkreuz: Körner ansetzen.', 'QUEST 1 · KÖRNEN');
  await bis(() => kreuze.every(k => k.fertig));
  const genau = kreuze.reduce((s, k) => s + k.fehler, 0) / 4;
  Quests.fertig(0); ergebnis.push({ quest: 'Anreißen und Körnen', sterne: Math.min(sterneVon(fehler), genau < 1.5 ? 3 : genau < 3 ? 2 : 1) }); fehler = 0;
  dirk.geste_('daumen');
  await sag(dirk, `Vier Körnerpunkte, im Schnitt ${genau.toFixed(1)} Millimeter genau. ${genau < 1.5 ? 'Das ist Profi-Niveau!' : 'Das üben wir noch, aber gut!'}`, { dauer: 4 });
  await sicht.blende(1, .4); blech.removeFromParent(); zeich.mesh.removeFromParent(); striche.forEach(entklick); entklick(pl);

  /* ----- Quest 2: Feilen auf Maß ----- */
  const vise = gruppe(.05, .805, -.64, bank);
  box(.22, .07, .14, 0x2f5f8f, 0, .035, 0, vise); box(.03, .06, .12, 0x2f5f8f, -.07, .1, 0, vise); box(.03, .06, .12, 0x2f5f8f, .07, .1, 0, vise);
  const spindel = zyl(.008, .2, 0xc0c6ca, .17, .1, 0, vise, 8); spindel.rotation.z = Math.PI / 2;
  const S = { soll: 50, ist: 52.6, gemessen: null, feile: 'schrupp', ausschuss: 0 };
  const BASIS = .07; // Block steht 70 mm unten im Schraubstock... sichtbar ab Backenoberkante
  const block = box(.1, 1, .05, matTex(TEX.metall([1, 1], 0xb8bcc0)), 0, 0, 0, vise);
  const oberflaeche = box(.1, .002, .05, new THREE.MeshLambertMaterial({ color: 0xe0e4e8 }), 0, 0, 0, vise);
  function blockMalen() { const hgt = S.ist / 1000; block.scale.y = hgt; block.position.y = .09 + hgt / 2; oberflaeche.position.y = block.position.y + hgt / 2 + .001; }
  blockMalen();
  const feile = gruppe(0, 0, 0, vise); box(.2, .006, .025, 0x4a4f55, 0, 0, 0, feile); box(.09, .025, .03, 0x8a5a2a, -.14, 0, 0, feile); feile.visible = false;
  const flaeche = new THREE.Mesh(new THREE.PlaneGeometry(.6, .3), new THREE.MeshBasicMaterial({ visible: false })); flaeche.rotation.x = -Math.PI / 2; flaeche.position.y = .145; vise.add(flaeche);
  const tp = werkzeugPanel(bank, .4, 1.0, -.48, -.55, [
    { text: 'SCHRUPPFEILE', aktion: () => { S.feile = 'schrupp'; tp.malen(info()); }, aktiv: () => S.feile === 'schrupp' },
    { text: 'SCHLICHTFEILE', aktion: () => { S.feile = 'schlicht'; tp.malen(info()); }, aktiv: () => S.feile === 'schlicht' },
    { text: 'MESSEN', art: 'cyan', aktion: () => messen() },
    { text: 'FERTIG', art: 'gruen', aktion: () => fertig() }
  ], 'FEILEN · SOLL 50,0 ±0,1 MM');
  const info = () => S.gemessen === null ? 'Noch nicht gemessen. Schruppen = viel Abtrag, Schlichten = fein.' : `Messschieber: ${S.gemessen.toFixed(2).replace('.', ',')} mm`;
  tp.malen(info()); window.__feil = S; dirk.blaseHoehe = 1.2;
  const messschieber = gruppe(0, 0, 0, vise); box(.18, .004, .012, 0xc0c6ca, 0, 0, 0, messschieber); box(.004, .04, .012, 0xc0c6ca, -.09, -.02, 0, messschieber); box(.004, .04, .012, 0xc0c6ca, .0, -.02, 0, messschieber); box(.04, .016, .014, F.gelb, .04, .006, 0, messschieber); messschieber.visible = false;
  async function messen() { messschieber.visible = true; messschieber.rotation.z = Math.PI / 2; messschieber.position.set(.07, oberflaeche.position.y - .02, .035); Ton.t(1600, .05); await warte(.5); S.gemessen = S.ist + (hash(zeit() * 100 | 0) - .5) * .02; tp.malen(info()); await warte(1.2); messschieber.visible = false; }
  let q2fertig = false;
  function fertig() {
    if (S.gemessen === null) return falsch('Ohne Messen kein FERTIG! Erst mit dem Messschieber prüfen.');
    if (Math.abs(S.ist - S.soll) <= .1) { q2fertig = true; return; }
    falsch(`Noch ${(S.ist - S.soll).toFixed(2).replace('.', ',')} mm zu viel. Weiterfeilen!`);
  }
  let letzteX = null, hub = 0, rasp = 0;
  const hitV = V();
  const stopFeile = animiere(dt => {
    if (!werkzeug.modus) return;
    const h = werkzeug.ray.intersectObject(flaeche, false)[0];
    if (!h) { feile.visible = false; letzteX = null; return; }
    const lp = vise.worldToLocal(hitV.copy(h.point)); feile.visible = true; feile.position.set(clamp(lp.x, -.15, .15), oberflaeche.position.y + .004 + (werkzeug.halt ? 0 : .02), clamp(lp.z, -.05, .05));
    if (werkzeug.halt && letzteX !== null) { const dx = lp.x - letzteX; if (dx > 0) { hub += dx; rasp -= dt; if (rasp < 0) { rasp = .09; Ton.r(.08, .06, S.feile === 'schrupp' ? 1800 : 3500, 900); } }
      if (hub > .08) { hub = 0; const ab = S.feile === 'schrupp' ? .22 + hash(zeit() * 77 | 0) * .1 : .03 + hash(zeit() * 55 | 0) * .02; S.ist -= ab; S.gemessen = null; blockMalen(); tp.malen(info()); funken(oberflaeche.getWorldPosition(V()), 12, { farbe: [.75, .75, .78], kraft: .25, schwer: true, staub: true, leben: .5 });
        if (S.ist < S.soll - .1) { fehler += 2; S.ausschuss++; Ton.fehler(); sag(dirk, `Oh oh, ${S.ist.toFixed(2).replace('.', ',')} mm, das ist Ausschuss! Hier, neues Rohteil. Tipp: Rechtzeitig messen und am Ende schlichten.`, { dauer: 5.5 }); S.ist = 52.6; blockMalen(); } } }
    if (dxRuckwaerts(lp.x)) hub = Math.max(0, hub - .002);
    letzteX = lp.x;
  });
  function dxRuckwaerts(x) { return letzteX !== null && x < letzteX; }
  blick.pitch = -.5; await sicht.blende(0, .4);
  werkzeug.modus = true;
  aufgabe(renderer.xr.isPresenting ? 'Kneifen und halten, dann die Feile nach vorne über das Werkstück schieben. Immer wieder messen!' : 'Maus gedrückt halten und von links nach rechts über das Werkstück ziehen. Immer wieder messen!', 'QUEST 2 · FEILEN AUF MASS');
  await sag(dirk, 'Das Werkstück muss genau 50 Millimeter hoch werden, plus minus ein Zehntel. Gefeilt wird nur auf dem Hinweg!', { geste: 'erklaeren', dauer: 6 });
  await bis(() => q2fertig);
  werkzeug.modus = false; stopFeile();
  Quests.fertig(1); ergebnis.push({ quest: 'Feilen auf Maß', sterne: sterneVon(fehler) }); fehler = 0;
  dirk.geste_('daumen');
  await sag(dirk, `${S.ist.toFixed(2).replace('.', ',')} Millimeter, perfekt im Maß! Jetzt wird’s heiß: ab in die Schweißkabine.`, { dauer: 4 });
  await sicht.blende(1, .5);
  bank.visible = false; entklick(tp.mesh); tp.mesh.removeFromParent();

  /* ----- Quest 3: MAG-Schweißen mit Live-HUD ----- */
  const ok = await schweissen(welt, dirk, ergebnis, () => fehler++);
  Quests.fertig(2);
  await sag(dirk, 'Jetzt raus ins Werk. Die Kolleg*innen von der Instandhaltung brauchen Dich!', { geste: 'zeigen', dauer: 3.5 });
  await sicht.blende(1, .8);
  welt.removeFromParent(); dirk.g.removeFromParent(); dirk.blase.mesh.removeFromParent();
  await werkEinsatz(ergebnis);
  Quests.fertig(3);
}

/* ---------- Schweißkabine ---------- */
export async function schweissen(welt, dirk, ergebnis, fehlerPlus) {
  const kabine = gruppe(0, 0, 0, welt);
  for (const s of [-1, 1]) box(.04, 2.1, 2.2, new THREE.MeshLambertMaterial({ color: 0xff7a1a, transparent: true, opacity: .8 }), s * 1.1, 1.05, -.6, kabine);
  box(2.2, 2.1, .04, new THREE.MeshLambertMaterial({ color: 0xff7a1a, transparent: true, opacity: .8 }), 0, 1.05, -1.7, kabine);
  // Schweißtisch (Lochraster)
  box(1.2, .05, .7, matTex(TEX.lochwand([4, 2])), 0, .8, -.7, kabine); box(1.1, .76, .04, 0x3a4048, 0, .38, -.4, kabine);
  // Schweißgerät mit Drahtvorschub
  const geraet = gruppe(-.85, 0, -.9, kabine); box(.4, .7, .6, F.blau, 0, .35, 0, geraet); box(.3, .15, .02, 0x1d2a1d, 0, .55, .31, geraet); zyl(.12, .08, 0xe2453b, .1, .85, 0, geraet, 14).rotation.z = Math.PI / 2;
  const anz = panel(.26, .1, 300); anz.g.fillStyle = '#1d2a1d'; anz.g.fillRect(0, 0, 300, 115); anz.g.fillStyle = '#7fdc7f'; anz.g.font = `22px ${PIXEL}`; anz.g.fillText('22,5 V', 20, 46); anz.g.fillText('180 A', 20, 92); anz.auf(); anz.mesh.position.set(0, .55, .32); geraet.add(anz.mesh);
  const gas = zyl(.1, 1.3, 0x5a8a6a, -.85, .65, -1.4, kabine, 12);
  const ventil = gruppe(-.85, 1.36, -1.4, kabine); zyl(.03, .08, 0xc0c6ca, 0, 0, 0, ventil, 10); const rad = zyl(.05, .015, 0x1d1d1b, 0, .05, 0, ventil, 12); const mano = zyl(.035, .02, 0xf4f2ec, .07, .0, 0, ventil, 12); mano.rotation.z = Math.PI / 2;
  // Masseklemme am Kabel neben dem Tisch
  const masse = gruppe(.5, .84, -.5, kabine); box(.06, .025, .03, 0x1d1d1b, 0, 0, 0, masse); box(.03, .02, .035, 0xc8a050, .04, 0, 0, masse);
  // Werkstücke: zwei Bleche, Stoß entlang x
  const NL = .22, stueck = gruppe(0, .83, -.62, kabine);
  for (const s of [-1, 1]) box(NL + .04, .008, .07, matTex(TEX.metall([2, 1], 0x9aa0a6)), 0, 0, s * .0365, stueck);
  const spalt = box(NL + .04, .006, .002, 0x1d1d1b, 0, 0, 0, stueck);
  const start = new THREE.Mesh(new THREE.RingGeometry(.006, .009, 20), new THREE.MeshBasicMaterial({ color: 0x3cff7a, depthTest: false })); start.rotation.x = -Math.PI / 2; start.position.set(-NL / 2, .006, 0); start.renderOrder = 989; stueck.add(start);
  const ebene = new THREE.Mesh(new THREE.PlaneGeometry(.8, .5), new THREE.MeshBasicMaterial({ visible: false })); ebene.rotation.x = -Math.PI / 2; ebene.position.y = .004; stueck.add(ebene);
  // Brenner
  const brenner = gruppe(0, 0, 0, scene); const duese = zyl(.008, .05, 0xc8a050, 0, .025, 0, brenner, 10); const hals = zyl(.011, .14, 0x2a2c30, 0, .11, 0, brenner, 10); const griff = box(.03, .09, .035, 0x1d5fb0, 0, .2, 0, brenner); brenner.visible = false;
  const bogen = new THREE.PointLight(0xbfe4ff, 0, 3); scene.add(bogen);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(200,230,255,.8)'); r.addColorStop(1, 'rgba(120,180,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const bogenKern = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); bogenKern.scale.setScalar(.07); bogenKern.renderOrder = 1003; scene.add(bogenKern); bogenKern.visible = false;
  // Schweißhelm-Abdunklung
  const helm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x041a08, transparent: true, opacity: 0, depthTest: false })); helm.position.z = -.12; helm.renderOrder = 1000; kamera.add(helm);
  // Live-HUD (wie im VR-Schweißsimulator)
  const hud = panel(.26, .15, 520); hud.mesh.position.set(.3, .17, -.6); hud.mesh.material.depthTest = false; hud.mesh.renderOrder = 1001; kamera.add(hud.mesh);
  const bereiche = { winkel: [60, 80, 30, 110, '°'], vorschub: [6, 14, 0, 26, ' mm/s'], lage: [-3, 3, -10, 10, ' mm'], abstand: [8, 16, 0, 30, ' mm'] };
  const werte = { winkel: 70, vorschub: 0, lage: 0, abstand: 12 };
  const proz = { winkel: [0, 0], vorschub: [0, 0], lage: [0, 0], abstand: [0, 0] };
  function hudMalen(fortschritt, an) {
    const { g, w, h } = hud; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(4,12,20,.82)'; g.fillRect(0, 0, w, h);
    g.fillStyle = an ? '#ffb020' : CSS.cyan; g.font = `16px ${PIXEL}`; g.fillText(an ? '● LICHTBOGEN' : 'MAG-SCHWEISSEN', 14, 26);
    g.fillStyle = '#3cff7a'; g.fillRect(w - 150, 12, 136 * fortschritt, 16); g.strokeStyle = '#fff'; g.strokeRect(w - 150, 12, 136, 16);
    const zeilen = renderer.xr.isPresenting ? ['winkel', 'vorschub', 'lage', 'abstand'] : ['winkel', 'vorschub', 'lage'];
    zeilen.forEach((k, i) => {
      const [lo, hi, min, max, einh] = bereiche[k], y = 50 + i * 58, x0 = 150, bw = w - x0 - 20, wert = werte[k];
      const gut = wert >= lo && wert <= hi;
      g.fillStyle = '#dfe8ee'; g.font = `14px ${PIXEL}`; g.fillText(k.toUpperCase(), 14, y + 20);
      g.fillStyle = '#26313a'; g.fillRect(x0, y + 6, bw, 18); g.fillStyle = '#1f7a3a'; g.fillRect(x0 + (lo - min) / (max - min) * bw, y + 6, (hi - lo) / (max - min) * bw, 18);
      const mx = x0 + clamp((wert - min) / (max - min), 0, 1) * bw; g.fillStyle = gut ? '#3cff7a' : '#ff5a4a'; g.fillRect(mx - 4, y, 8, 30);
      g.fillStyle = gut ? '#3cff7a' : '#ff9a8a'; g.font = `24px ${TEXT}`; g.fillText(`${Math.round(wert)}${einh}`, 14, y + 44);
      const pc = proz[k][1] ? Math.round(proz[k][0] / proz[k][1] * 100) : 0; g.fillStyle = '#9aa6b0'; g.fillText(`${pc}%`, w - 60, y + 44);
    });
    hud.auf();
  }
  hudMalen(0, false);
  window.__mech = { stueck, NL };
  let versuch = 0, fertig = false, bewertung = null;
  const raupen = [];
  async function durchgang() {
    raupen.forEach(r => r.removeFromParent()); raupen.length = 0; Object.values(proz).forEach(p => { p[0] = 0; p[1] = 0; });
    const BINS = 44, bins = new Array(BINS).fill(null);
    let letzt = null, letztT = 0, legeX = -1, glueh = 0, hudT = 0;
    const tipW = V(), tipL = V(), dir = V(), nUp = new THREE.Vector3(0, 1, 0);
    const ton = Ton.dauer(stueck.getWorldPosition(V()), 'rauschen', 0);
    let drift = 0;
    werkzeug.modus = true; werkzeug.winkelPC = 70;
    const stop = animiere((dt, t) => {
      // Brennerspitze und Richtung bestimmen
      let hatSpitze = false;
      if (werkzeug.vr && werkzeug.quelle) {
        const q = werkzeug.quelle; q.getWorldPosition(tipW); dir.set(0, 0, -1).transformDirection(q.matrixWorld);
        tipW.addScaledVector(dir, .02); hatSpitze = true; tipL.copy(tipW); stueck.worldToLocal(tipL);
        werte.abstand = Math.max(0, (tipL.y - .004) * 1000); werte.winkel = 90 - THREE.MathUtils.radToDeg(Math.acos(clamp(-dir.y, -1, 1)));
        brenner.position.copy(tipW); brenner.quaternion.setFromUnitVectors(nUp, dir.clone().negate());
      } else {
        const h = werkzeug.ray.intersectObject(ebene, false)[0];
        if (h) { hatSpitze = true; tipL.copy(stueck.worldToLocal(h.point.clone())); tipL.y = .004 + .012; tipW.copy(stueck.localToWorld(tipL.clone())); }
        drift += (Math.sin(t * .7) * .6 + Math.sin(t * 1.9) * .4) * dt * 14; werte.winkel = clamp(werkzeug.winkelPC + drift, 20, 110); werte.abstand = 12;
        if (werkzeug.rad) { drift *= .5; werkzeug.rad = 0; }
        const neig = THREE.MathUtils.degToRad(90 - werte.winkel); dir.set(Math.sin(neig), -Math.cos(neig), 0);
        brenner.position.copy(tipW); brenner.quaternion.setFromUnitVectors(nUp, dir.clone().negate());
      }
      brenner.visible = hatSpitze;
      const an = hatSpitze && werkzeug.halt && werte.abstand < 30 && Math.abs(tipL.z) < .03 && tipL.x > -NL / 2 - .01 && tipL.x < NL / 2 + .01;
      // Vorschub (mm/s entlang der Naht)
      if (letzt !== null && dt > 0) { const v = (tipL.x - letzt) * 1000 / dt; werte.vorschub = lerp(werte.vorschub, Math.max(0, v), Math.min(1, dt * 6)); }
      letzt = hatSpitze ? tipL.x : null;
      werte.lage = tipL.z * 1000;
      helm.material.opacity = an ? .62 : Math.max(0, helm.material.opacity - dt * 2); if (an) bogenKern.scale.setScalar(.05 + hash(t * 500 | 0) * .05);
      bogen.intensity = an ? 6 + Math.sin(t * 60) * 2 + hash(t * 1000 | 0) * 3 : 0; bogen.position.copy(tipW).y += .01; bogenKern.visible = an; bogenKern.position.copy(tipW).y -= .01;
      if (ton) ton.laut(an ? .28 : 0);
      if (an) {
        glueh += dt; if (hash(t * 977 | 0) > .6) funken(tipW.clone().setY(tipW.y - .012), 3, { farbe: [1, .8, .4], kraft: .5, leben: .35, schwer: true });
        if (hash(t * 313 | 0) > .93) Ton.funken && Ton.funken();
        for (const k of Object.keys(werte)) { const [lo, hi] = bereiche[k]; proz[k][1]++; if (werte[k] >= lo && werte[k] <= hi) proz[k][0]++; }
        // Raupe legen, alle 2,5 mm
        if (tipL.x - legeX > .0025 || legeX < -1 + .5 && false) {
          legeX = tipL.x;
          const schnell = werte.vorschub > bereiche.vorschub[1], langsam = werte.vorschub < bereiche.vorschub[0];
          const breite = langsam ? .011 : schnell ? .005 : .008, hoehe = langsam ? .0045 : schnell ? .0018 : .003;
          const r = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 6), new THREE.MeshLambertMaterial({ color: 0x8a8a8a, emissive: 0xffffff, transparent: true })); r.renderOrder = 1002;
          r.scale.set(.006, hoehe * 2, breite); r.position.set(tipL.x, .004, tipL.z + (hash(raupen.length) - .5) * .0008); r.rotation.y = (hash(raupen.length, 3) - .5) * .2; r.userData.t0 = zeit(); stueck.add(r); raupen.push(r);
          const bi = Math.floor((tipL.x + NL / 2) / NL * BINS);
          if (bi >= 0 && bi < BINS) { const gut = Object.keys(bereiche).filter(k => renderer.xr.isPresenting || k !== 'abstand').every(k => werte[k] >= bereiche[k][0] && werte[k] <= bereiche[k][1]); const auf = Math.abs(werte.lage) <= 6; if (auf) bins[bi] = bins[bi] === true ? true : gut; }
        }
      } else glueh = 0;
      // Abkühlen der Raupe: weiß → orange → rot → grau
      for (const r of raupen) { const a = zeit() - r.userData.t0; if (a < 4.5) { const c = r.material.emissive; if (a < .4) c.setRGB(1, .95, .7); else if (a < 1.5) c.setRGB(1, .55 - (a - .4) * .3, .1); else c.setRGB(Math.max(0, .8 - (a - 1.5) * .3), Math.max(0, .2 - (a - 1.5) * .1), 0); } else if (!r.userData.kalt) { r.userData.kalt = true; r.material.emissive.setHex(0); r.material.color.setHex(0x6e6a64); } }
      const voll = bins.filter(b => b !== null).length / BINS;
      if ((hudT -= dt) < 0) { hudT = 1 / 12; hudMalen(voll, an); }
      if (voll >= .9 && !an && !bewertung) bewertung = { voll, gut: bins.filter(b => b === true).length / BINS };
    });
    aufgabe(renderer.xr.isPresenting ? 'Kneifen und halten, dann gleichmäßig vom grünen Kreis die Naht entlang. Achte aufs HUD!' : 'Maus halten und langsam nach rechts fahren. W/S oder Mausrad: Winkel. Am Ende loslassen.', 'QUEST 3 · SCHWEISSNAHT');
    await bis(() => bewertung);
    stop(); ton && ton.stop(); werkzeug.modus = false; brenner.visible = false; bogen.intensity = 0; bogenKern.visible = false; helm.material.opacity = 0;
    return bewertung;
  }
  blick.yaw = 0; blick.pitch = -.62;
  dirk.g.position.set(.75, 0, -1.25);
  await sicht.blende(0, .5);
  await sag(dirk, 'MAG-Schweißen: Metall-Aktivgas. Vorher zwei Handgriffe, sonst klappt gar nichts.', { geste: 'erklaeren', dauer: 4 });
  let gasAuf = false, masseDran = false;
  klick(rad, 'GASFLASCHE · VENTIL', () => { if (gasAuf) return; gasAuf = true; Ton.r(.6, .05, 3000, 1500); tween(.6, k => { rad.rotation.y = k * 4; }); sag(dirk, 'Gas auf! Das Schutzgas schützt die Schmelze vor der Luft, sonst wird die Naht porös.', { dauer: 4 }); }, { poke: true, schildHoehe: .15 });
  klick(masse.children[0], 'MASSEKLEMME', () => { if (masseDran) return; masseDran = true; Ton.einrasten(); tween(.5, k => { masse.position.set(.5 - k * .36, .84, -.5 - k * .12); }); sag(dirk, 'Masse dran. Ohne Masseklemme schließt sich der Stromkreis nicht und es gibt keinen Lichtbogen.', { dauer: 4 }); }, { poke: true, schildHoehe: .1 });
  aufgabe('Dreh das Ventil der Gasflasche auf (links hinten) und klemm die Masseklemme ans Werkstück (rechts).', 'QUEST 3 · VORBEREITEN');
  await bis(() => gasAuf && masseDran);
  entklick(rad); entklick(masse.children[0]);
  await warte(1);
  await sag(dirk, 'Jetzt Helm runter, das Licht ist heller als die Sonne!', { dauer: 3 });
  await sag(dirk, 'Das HUD zeigt Dir live Winkel, Vorschub und Lage. Alles im grünen Bereich, dann wird die Naht schön gleichmäßig.', { dauer: 5.5 });
  for (;;) {
    bewertung = null; const b = await durchgang(); versuch++;
    const pc = Object.fromEntries(Object.entries(proz).map(([k, p]) => [k, p[1] ? p[0] / p[1] : 0]));
    const gesamt = Math.round(b.gut * 100);
    toast(gesamt >= 70 ? 'NAHT BESTANDEN' : 'NAHT ZU UNGLEICHMÄSSIG', `Qualität ${gesamt} % · W ${Math.round(pc.winkel * 100)} · V ${Math.round(pc.vorschub * 100)} · L ${Math.round(pc.lage * 100)}`, gesamt >= 70 ? CSS.gruen : CSS.rot);
    if (gesamt >= 70 || versuch >= 3) { ergebnis.push({ quest: 'Schweißnaht', sterne: gesamt >= 85 ? 3 : gesamt >= 70 ? 2 : 1 }); await sag(dirk, gesamt >= 85 ? `${gesamt} Prozent! Die Naht könnte ich so in die Prüfung geben.` : gesamt >= 70 ? `${gesamt} Prozent, bestanden! Mit etwas Übung wird die Raupe noch gleichmäßiger.` : 'Schweißen braucht Übung, das schafft keiner beim ersten Mal. Gut gemacht, dass Du drangeblieben bist!', { geste: 'daumen', dauer: 4.5 }); break; }
    fehlerPlus();
    const schwach = Object.entries(pc).filter(([k]) => renderer.xr.isPresenting || k !== 'abstand').sort((a, b) => a[1] - b[1])[0][0];
    await sag(dirk, { winkel: 'Achte auf den Winkel, der Brenner kippt Dir weg. Zwischen 60 und 80 Grad halten.', vorschub: 'Dein Vorschub schwankt. Gleichmäßig fahren, nicht zu schnell und nicht stehen bleiben.', lage: 'Du bist neben die Fuge gerutscht. Immer genau auf dem Spalt bleiben.', abstand: 'Der Abstand passt nicht. Etwa einen Zentimeter über dem Blech bleiben.' }[schwach] + ' Neue Bleche, nochmal!', { dauer: 5 });
  }
  aufgabe(null); hud.mesh.removeFromParent(); helm.removeFromParent(); brenner.removeFromParent(); bogen.removeFromParent(); bogenKern.removeFromParent();
  await warte(1.5);
  kabine.removeFromParent();
  return true;
}

/* ---------- Einsatz im Werk: Gurtschieflauf und Lagerschaden ---------- */
export async function werkEinsatz(ergebnis) {
  const welt = halle();
  scene.background = new THREE.Color(0x9fd3ea);
  const tr = trommeltrockner(welt, -10, 2.6, -16, 9, 1.4);
  const b1 = foerderband(welt, new THREE.Vector3(-4.5, 1.0, -16), new THREE.Vector3(6, 1.0, -16), .8, 'BAND 1');
  const b2 = foerderband(welt, new THREE.Vector3(6.6, 1.0, -15.4), new THREE.Vector3(6.6, 3.4, -6), .8, 'BAND 2');
  const b3 = foerderband(welt, new THREE.Vector3(7.2, 3.4, -5.4), new THREE.Vector3(13, 5.4, -15.5), .7, 'BAND 3');
  box(2.6, .1, 2.6, matTex(TEX.lochwand([3, 3])), 7, 3.0, -5.6, welt);
  for (const [x, z] of [[5.8, -4.4], [8.2, -4.4], [5.8, -6.8], [8.2, -6.8]]) box(.12, 3, .12, F.blau, x, 1.5, z, welt);
  const anja = person({ stimme: 'w', name: 'Anja', rolle: 'Meisterin Instandhaltung', haut: 0xe8b894, haar: 0x8a4a2a, frisur: 'zopf', shirt: 0x0460ad, hose: 0x2a3a4a, helm: 0xffffff, weste: true });
  anja.blaseHoehe = 1.55; anja.blaseSeite = .6;
  let fehler = 0; const falsch = t => { fehler++; Ton.fehler(); sag(anja, t, { dauer: 3.8 }); };
  const basisY = spieler.position.y;
  // Laufmarken
  const marken = []; let ort = null;
  function marke(name, x, z, yaw, pitch = -.2) { const m = gruppe(x, .02, z, welt); const ring = new THREE.Mesh(new THREE.RingGeometry(.35, .5, 24), new THREE.MeshBasicMaterial({ color: 0x70ceec, transparent: true, opacity: .85 })); ring.rotation.x = -Math.PI / 2; m.add(ring); const pf = new THREE.Mesh(new THREE.ConeGeometry(.15, .35, 4), new THREE.MeshBasicMaterial({ color: 0x70ceec })); pf.position.y = 1.1; pf.rotation.x = Math.PI; m.add(pf); m.visible = false; const o = { m, pf, name, x, z, yaw, pitch }; marken.push(o); klick(m, 'HIER HIN: ' + name, async () => { if (!m.visible) return; marken.forEach(k => k.m.visible = false); await sicht.blende(1, .3); Ton.schritt(); spieler.position.set(x, basisY, z); spieler.rotation.y = yaw; blick.yaw = 0; blick.pitch = pitch; ort = name; await sicht.blende(0, .35); }, { schildHoehe: 1.5 }); return o; }
  animiere((dt, t) => marken.forEach(o => { if (o.m.visible) { o.pf.position.y = 1.1 + Math.sin(t * 3) * .12; o.pf.rotation.y += dt * 2; } }));
  const mLager = marke('TROMMEL BAND 1', -1.8, -13.8, .535, -.3);
  spieler.position.set(0, basisY, 3); spieler.rotation.y = 0; blick.yaw = 0; blick.pitch = -.05;
  anja.g.position.set(-1.1, 0, 1.4);
  await sicht.blende(0, 1);
  Quests.setzen('INSTANDHALTUNG', ['Gurtschieflauf beheben', 'Lagerschaden finden', 'Lager tauschen']);
  await sag(anja, 'Hi, ich bin Anja aus der Instandhaltung. Gut, dass Du kommst: Band 2 läuft schief!', { geste: 'winken', dauer: 4 });

  /* ----- Gurtschieflauf ----- */
  // Gurt wandert langsam nach rechts (in Laufrichtung gesehen) und schleift am Rahmen
  const G = { ziel: .13, rolle: { links: 0, rechts: 0 }, rep: 'ein', ok: false };
  const kante = V();
  let schleif = 0;
  animiere((dt, t) => {
    const soll = b2.laeuft ? G.ziel : b2.versatz; b2.versatz += (soll - b2.versatz) * Math.min(1, dt * .8);
    if (b2.laeuft && Math.abs(b2.versatz) > .07 && (schleif -= dt) < 0) { schleif = .25; kante.set(5 + hash(t * 99 | 0) * 3, 0, 0); const p = new THREE.Vector3(kante.x, -.0, .45 * Math.sign(b2.versatz)).applyEuler(b2.g.rotation).add(b2.g.position); funken(p, 6, { farbe: [1, .7, .3], kraft: .4, leben: .3 }); Ton.t(1900 + hash(t * 7 | 0) * 600, .12, 'sawtooth', .015); }
  });
  // Tragrollenstation zum Einstellen, auf etwa 1/3 der Bandlänge
  const stationL = 2.2; const sp = new THREE.Vector3(stationL, -.06, 0).applyEuler(b2.g.rotation).add(b2.g.position);
  const station = gruppe(sp.x, sp.y, sp.z, welt); station.rotation.y = b2.g.rotation.y;
  const mStation = marke('TRAGROLLEN BAND 2', sp.x - 2.3, sp.z, -Math.PI / 2, .05);
  const bolzen = {}; for (const [n, s] of [['links', 1], ['rechts', -1]]) { const b = box(.08, .08, .08, F.gelb, 0, -.02, s * .5, station); box(.02, .02, .12, 0xc0c6ca, 0, -.02, s * .5, station).rotation.y = Math.PI / 2; bolzen[n] = b; }
  // Reparaturschalter Band 2
  const rep = gruppe(sp.x - 1.45, 1.1, sp.z - .55, welt); rep.rotation.y = -Math.PI / 2; box(.2, .26, .12, 0xffd21f, 0, 0, 0, rep); const repGriff = box(.05, .14, .05, F.rot, 0, 0, .08, rep); const repSchloss = box(.05, .06, .02, F.rot, 0, -.1, .1, rep); repSchloss.visible = false; box(.06, 1.1, .06, F.stahlD, sp.x - 1.4, .55, sp.z - .55, welt);
  klick(repGriff, 'REPARATURSCHALTER BAND 2', () => {
    if (G.rep === 'ein') { G.rep = 'aus'; b2.laeuft = false; b1.laeuft = false; repGriff.rotation.z = Math.PI / 2; repSchloss.visible = true; Ton.einrasten(); aufgabe('Stell die Tragrolle nach. Tipp auf das Panel an der Rollenstation.', 'GURTSCHIEFLAUF'); }
    else { G.rep = 'ein'; repGriff.rotation.z = 0; repSchloss.visible = false; b2.laeuft = true; b1.laeuft = true; Ton.einrasten(); pruefLauf(); }
  }, { poke: true, schildHoehe: .2 });
  const rp = werkzeugPanel(welt, sp.x - 1.55, 1.35, sp.z + .6, -Math.PI / 2 + .35, [
    { text: 'LINKS ◀ ZURÜCK', aktion: () => verstell('links', -1) }, { text: 'RECHTS ◀ ZURÜCK', aktion: () => verstell('rechts', -1) },
    { text: 'LINKS VOR ▶', aktion: () => verstell('links', 1) }, { text: 'RECHTS VOR ▶', aktion: () => verstell('rechts', 1) }
  ], 'ROLLENSTATION · LAUFRICHTUNG ▶');
  const rpInfo = () => `Links: ${G.rolle.links > 0 ? '+' : ''}${G.rolle.links} · Rechts: ${G.rolle.rechts > 0 ? '+' : ''}${G.rolle.rechts} Schritte`;
  rp.malen(rpInfo());
  function verstell(seite, r) {
    if (G.rep === 'ein') return falsch('Stopp! Am laufenden Band wird nicht geschraubt. Erst Reparaturschalter AUS und abschließen.');
    G.rolle[seite] += r; Ton.einrasten(); aufleuchten(bolzen[seite]);
    // Faustregel: Der Gurt läuft zu der Seite, die zuerst auf die Rolle trifft.
    // Rechte Seite in Laufrichtung vor → Gurt wird nach links gelenkt; linke Seite vor → nach rechts.
    G.ziel = .13 - G.rolle.rechts * .045 + G.rolle.links * .045;
    rp.malen(rpInfo());
    aufgabe('Wenn Du fertig bist: Reparaturschalter wieder EIN und den Lauf beobachten.', 'GURTSCHIEFLAUF');
  }
  let pruefZ = 0;
  async function pruefLauf() {
    const id = ++pruefZ; await warte(3.5); if (id !== pruefZ || G.rep !== 'ein') return;
    if (Math.abs(G.ziel) <= .025) { G.ok = true; return; }
    falsch(G.ziel > 0 ? 'Läuft immer noch nach rechts. Merke: Der Gurt läuft zu der Seite, die zuerst auf die Rolle trifft.' : 'Jetzt läuft er nach links! Etwas zu viel verstellt.');
  }
  b2.versatz = .1;
  await sag(anja, 'Siehst Du die Funken? Der Gurt schleift rechts am Rahmen. Das zerstört ihn in ein paar Tagen.', { geste: 'zeigen', dauer: 4.5 });
  aufgabe('Geh zur Rollenstation an Band 2 (Bodenmarkierung).', 'QUEST · GURTSCHIEFLAUF');
  mStation.m.visible = true;
  await bis(() => ort === 'TRAGROLLEN BAND 2');
  anja.g.position.set(sp.x - 1.1, 0, sp.z - 1.5);
  await sag(anja, 'Faustregel: Der Gurt läuft immer zu der Seite, auf der er zuerst auf die Rolle trifft. Du stellst eine Tragrolle schräg und lenkst ihn so zurück.', { geste: 'erklaeren', dauer: 7 });
  await sag(anja, 'Aber zuerst: Reparaturschalter aus und Dein Schloss dran!', { dauer: 3 });
  aufgabe('Reparaturschalter (gelber Kasten) AUS und abschließen.', 'GURTSCHIEFLAUF');
  await bis(() => G.ok);
  Quests.fertig(0); ergebnis.push({ quest: 'Gurtschieflauf', sterne: sterneVon(fehler) }); fehler = 0;
  anja.geste_('daumen');
  await sag(anja, 'Läuft mittig! Das hast Du gut verstanden. So, und jetzt hörst Du mal genau hin.', { dauer: 4 });
  entklick(rp.mesh); rp.mesh.removeFromParent();

  /* ----- Lagerschaden an der Antriebstrommel Band 1 ----- */
  const kopf = b1.g.position.clone().add(new THREE.Vector3(1.4, 0, 0)); const trommel = zyl(.17, 1.0, 0x5a6066, kopf.x, kopf.y - .08, kopf.z, welt, 16); trommel.rotation.x = Math.PI / 2;
  const lagerGruppe = gruppe(kopf.x, kopf.y - .08, kopf.z, welt); lagerGruppe.rotation.y = b1.g.rotation.y;
  const lager = {}; const LT = { A: { t: 41, ok: true, z: .5 }, B: { t: 79, ok: false, z: -.5 }, C: { t: 46, ok: true, z: -.5, x: .7 } };
  for (const [n, d] of Object.entries(LT)) { const g = gruppe(d.x || 0, 0, d.z, lagerGruppe); box(.16, .12, .14, 0x3a4048, 0, -.04, 0, g); zyl(.06, .12, 0x5a6066, 0, .02, 0, g, 14).rotation.x = Math.PI / 2; box(.22, .02, .14, 0x2a2c30, 0, -.1, 0, g); const nippel = zyl(.008, .03, 0xc8a050, 0, .09, 0, g, 6); g.userData.nippel = nippel; lager[n] = g;
    const lab = panel(.18, .05, 240); lab.g.fillStyle = '#fff'; lab.g.fillRect(0, 0, 240, 66); lab.g.fillStyle = '#000'; lab.g.font = `22px ${PIXEL}`; lab.g.fillText('LAGER ' + n, 26, 44); lab.auf(); lab.mesh.position.set(0, .32, .0); lab.mesh.rotation.y = .5; g.add(lab.mesh); }
  const L = { werkzeug: null, gemessen: new Set(), schritt: 0, rep: 'ein' };
  const anzeige = panel(.3, .14, 400); anzeige.mesh.position.set(-2.94, 1.6, -14.74); anzeige.mesh.rotation.y = .33; welt.add(anzeige.mesh); anzeige.mesh.visible = false;
  function anzeigen(titel, txt, gut) { const { g, w, h } = anzeige; anzeige.mesh.visible = true; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = gut ? '#1d3a26' : '#3a1d1d'; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = CSS.gelb; g.font = `16px ${PIXEL}`; g.fillText(titel, 18, 38); g.fillStyle = gut ? '#7fdc7f' : '#ff8a7a'; g.font = `36px ${TEXT}`; umbruch(g, txt, w - 36).slice(0, 3).forEach((z, i) => g.fillText(z, 18, 86 + i * 38)); anzeige.auf(); }
  const lp = werkzeugPanel(welt, -1.66, 1.45, -15.04, .25, [
    { text: 'STETHOSKOP', aktion: () => { L.werkzeug = 'steth'; lp.malen('Halte das Stethoskop an ein Lager: tipp drauf.'); }, aktiv: () => L.werkzeug === 'steth' },
    { text: 'THERMOMETER', aktion: () => { L.werkzeug = 'thermo'; lp.malen('Miss die Temperatur: tipp auf ein Lager.'); }, aktiv: () => L.werkzeug === 'thermo' },
    { text: 'LAGER B TAUSCHEN', art: 'gelb', aktion: () => tauschStart('B') }, { text: 'LAGER A TAUSCHEN', art: 'gelb', aktion: () => tauschStart('A') }
  ], 'DIAGNOSE · BAND 1');
  lp.malen('Wähl ein Prüfwerkzeug.');
  let mahl = 0;
  animiere((dt, t) => { if (b1.laeuft && L.schritt < 3 && (mahl -= dt) < 0 && ort === 'TROMMEL BAND 1') { mahl = .35 + hash(t * 13 | 0) * .4; Ton.r(.12, .02, 500, 200); } });
  for (const n of ['A', 'B', 'C']) klick(lager[n].children[0], 'LAGER ' + n, () => pruefe(n), { poke: true, schildHoehe: .25 });
  function pruefe(n) {
    if (L.schritt === 1 && n === 'B') return tauschSchritt();
    if (!L.werkzeug) return sag(anja, 'Erst ein Prüfwerkzeug am Panel auswählen.', { dauer: 2.5 });
    const d = LT[n]; L.gemessen.add(L.werkzeug + n);
    if (L.werkzeug === 'steth') { if (d.ok) { Ton.t(120, .8, 'sine', .08); anzeigen('STETHOSKOP · ' + n, 'Gleichmäßiges, leises Summen.', true); } else { for (let i = 0; i < 6; i++) setTimeout(() => Ton.r(.09, .12, 700, 250), i * 120); anzeigen('STETHOSKOP · ' + n, 'Rattern und Mahlen! Da ist was kaputt.', false); } }
    else anzeigen('THERMOMETER · ' + n, `${d.t} °C ${d.t > 70 ? ' · viel zu heiß!' : ' · normal'}`, d.t <= 70);
    Ton.t(1300, .05);
  }
  function tauschStart(n) {
    if (!L.gemessen.has('stethB') && !L.gemessen.has('thermoB')) return falsch('Nicht raten! Erst alle Lager prüfen, mit Stethoskop oder Thermometer.');
    if (n !== 'B') return falsch('Lager A ist kalt und leise, das ist in Ordnung. Schau Dir die Messwerte nochmal an.');
    if (L.schritt > 0) return;
    if (b1.laeuft) return falsch('Das Band läuft noch! Erst den Reparaturschalter von Band 1 aus und abschließen.');
    L.schritt = 1; Quests.fertig(1); aufgabe('Tipp auf Lager B: Schrauben lösen, altes Lager raus, neues rein.', 'LAGER TAUSCHEN');
  }
  // Reparaturschalter Band 1
  const rep1 = gruppe(-2.86, 1.1, -14.11, welt); rep1.rotation.y = .535; box(.2, .26, .12, 0xffd21f, 0, 0, 0, rep1); const rep1G = box(.05, .14, .05, F.rot, 0, 0, .08, rep1); const rep1S = box(.05, .06, .02, F.rot, 0, -.1, .1, rep1); rep1S.visible = false; box(.06, 1.1, .06, F.stahlD, -2.86, .55, -14.16, welt);
  klick(rep1G, 'REPARATURSCHALTER BAND 1', () => {
    if (L.rep === 'ein') { L.rep = 'aus'; b1.laeuft = false; rep1G.rotation.z = Math.PI / 2; rep1S.visible = true; Ton.einrasten(); }
    else if (L.schritt === 0 || L.schritt >= 4) { L.rep = 'ein'; b1.laeuft = true; rep1G.rotation.z = 0; rep1S.visible = false; Ton.einrasten(); if (L.schritt >= 4) L.schritt = 5; }
    else falsch('Erst den Lagertausch fertig machen!');
  }, { poke: true, schildHoehe: .2 });
  async function tauschSchritt() {
    const g = lager.B;
    if (L.schritt === 1) { L.schritt = 1.5; for (let i = 0; i < 4; i++) { Ton.t(500 + i * 40, .08, 'square', .05); await warte(.18); } await tween(.8, k => { g.position.y = k * .35; g.rotation.z = k * .3; }); g.children.forEach(c => c.material && c.material.color && c.material.color.setHex(0x6a4a2a)); await warte(.3); g.position.y = .6; g.rotation.z = 0; g.children.forEach((c, i) => c.material && c.material.color && c.material.color.setHex(i === 0 ? 0x3a4048 : i === 1 ? 0x9aa4aa : 0x2a2c30)); await tween(.8, k => { g.position.y = .6 * (1 - k); }); Ton.einrasten(); L.schritt = 2;
      aufgabe('Neues Lager sitzt. Jetzt abschmieren: Tipp nochmal auf Lager B (Fettpresse).', 'LAGER TAUSCHEN'); await sag(anja, 'Neues Lager sitzt. Ohne Fett läuft es aber nicht lange: abschmieren!', { dauer: 3.5 }); L.schritt = 1; L.fett = true; return; }
  }
  // zweiter Klick auf B nach Tausch = abschmieren
  const altTausch = tauschSchritt;
  async function bKlick() {
    if (L.fett) { L.fett = false; L.schritt = 4; for (let i = 0; i < 3; i++) { Ton.r(.2, .06, 400, 300); funken(lager.B.userData.nippel.getWorldPosition(V()), 4, { farbe: [.9, .75, .2], kraft: .1, schwer: true, leben: .5 }); await warte(.3); } Ton.ok(); LT.B = { t: 38, ok: true }; aufgabe('Reparaturschalter wieder EIN, dann läuft das Band.', 'LAGER TAUSCHEN'); return; }
    return altTausch();
  }
  // Klickziel von B umbiegen
  entklick(lager.B.children[0]); klick(lager.B.children[0], 'LAGER B', () => { if (L.schritt >= 1) return bKlick(); pruefe('B'); }, { poke: true, schildHoehe: .25 });
  await sag(anja, 'Band 1 macht seit gestern komische Geräusche. An der Trommel gibt’s drei Lager: A, B und C. Find raus, welches hinüber ist!', { geste: 'zeigen', dauer: 6 });
  aufgabe('Geh zur Trommel an Band 1 (Bodenmarkierung).', 'QUEST · LAGERSCHADEN');
  mLager.m.visible = true;
  await bis(() => ort === 'TROMMEL BAND 1');
  anja.g.position.set(-2.98, 0, -13.45);
  aufgabe('Wähl Stethoskop oder Thermometer und prüf die Lager A, B und C.', 'QUEST · LAGERSCHADEN');
  await bis(() => L.schritt >= 1);
  await bis(() => L.schritt === 5);
  Quests.fertig(2); ergebnis.push({ quest: 'Lager tauschen', sterne: sterneVon(fehler) });
  anja.geste_('daumen');
  await sag(anja, 'Hör mal: Ruhe! Du hast einen Bandriss und Tage Stillstand verhindert. Willkommen in der Instandhaltung!', { dauer: 5 });
  aufgabe(null);
  await sicht.blende(1, .9);
  [b1, b2, b3].forEach(b => b.ton && b.ton.stop()); tr.ton && tr.ton.stop(); tr.ton2 && tr.ton2.stop();
  welt.removeFromParent(); anja.g.removeFromParent(); anja.blase.mesh.removeFromParent();
  spieler.position.set(0, basisY, 0); spieler.rotation.y = 0;
}
