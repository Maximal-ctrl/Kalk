/* =========================================================================
   SZENE 2 – Lehrwerkstatt Elektro: Übungsbrett, Schaltschrank (5 Regeln), SPS
   ========================================================================= */
import { spieler, THREE, scene, kamera, gruppe, box, zyl, kugel, mat, matTex, TEX, panel, knopfMalen, umbruch, klick, entklick, Ton, tween, warte, bis, sicht, aufgabe, Quests, toast, CSS, PIXEL, TEXT, F, funken, aufleuchten, animiere, zeit, blick } from './kern.js';
import { raum, aussicht, werkbank, werkzeugwand, plakat, licht } from './umgebung.js';
import { person, sag, schweigen } from './figuren.js';

/* ---------- Halle ---------- */
function halle() {
  const welt = gruppe();
  welt.add(licht(0xffffff, 0x7d8a93, 1.55));
  const r = raum({ breite: 14, tiefe: 12, hoehe: 4.2, boden: TEX.fliese([14, 12], 0xb9c2b8, 0xa9b3a8), wand: TEX.wand([8, 3], 0xe9ecec), fenster: [[-4.5, 2.6], [-1.5, 2.6], [1.5, 2.6], [4.5, 2.6]], vorneZ: -5 }); welt.add(r);
  aussicht(welt, 0, .3, -5.4, 14);
  box(14, .35, .05, F.blau, 0, 3.7, -4.88, welt);
  const schild = panel(3.2, .3, 1024); schild.g.fillStyle = CSS.blau; schild.g.fillRect(0, 0, 1024, 96); schild.g.fillStyle = '#fff'; schild.g.font = `34px ${PIXEL}`; schild.g.fillText('LEHRWERKSTATT ELEKTRO', 40, 64); schild.auf(); schild.mesh.position.set(0, 3.25, -4.88); welt.add(schild.mesh);
  // Werkbänke links/rechts mit anderen Azubis
  for (const [x, z, ry] of [[-3.2, -1.8, 0], [-3.2, .6, 0], [3.2, -1.8, 0], [3.2, .6, 0], [-3.2, 3, 0], [3.2, 3, 0]]) werkbank(welt, x, z, ry, 2.2);
  const azubis = [
    person({ shirt: 0x5fb35a, haar: 0x8a5a2a, name: 'Jonas', haut: 0xe8b894 }), person({ shirt: 0xe2453b, haar: 0x1a1210, frisur: 'zopf', name: 'Selin', haut: 0xc98e68 }),
    person({ shirt: 0x0460ad, haar: 0xd9c070, name: 'Tim' })
  ];
  azubis[0].g.position.set(-3.2, 0, -2.4); azubis[1].g.position.set(3.4, 0, -2.4); azubis[2].g.position.set(-3, 0, 0);
  azubis.forEach((a, i) => { welt.add(a.g); a.schaut = false; a.kopf.rotation.x = .5; a.g.rotation.y = 0; animiere((dt, t) => { a.arme[1].schulter.rotation.x = -.9 + Math.sin(t * 2 + i) * .12; a.arme[0].schulter.rotation.x = -.7 + Math.cos(t * 1.7 + i) * .1; }); });
  // Übungswände mit Schaltschränken an der Seitenwand
  for (let i = 0; i < 3; i++) { const g = gruppe(-6.8, 0, -3 + i * 2.6, welt); g.rotation.y = Math.PI / 2; box(2, 2, .05, matTex(TEX.lochwand([4, 4])), 0, 1.3, 0, g); box(.6, .8, .25, 0xd4d7da, -.4, 1.4, .15, g); box(.5, .4, .1, 0xeeeeee, .45, 1.6, .08, g); for (let k = 0; k < 4; k++) box(.04, .08, .05, [0xffffff, 0x0460ad, 0xe2453b, 0x5fb35a][k], .3 + k * .1, 1.2, .08, g); }
  werkzeugwand(welt, 6.85, 1.6, -2, -Math.PI / 2); werkzeugwand(welt, 6.85, 1.6, 1, -Math.PI / 2);
  plakat(welt, 6.88, 1.7, 3.2, -Math.PI / 2, '5 SICHERHEITSREGELN', ['Freischalten', 'Gegen Wiederein-', '  schalten sichern', 'Spannungsfreiheit', '  feststellen', 'Erden, kurzschließen', 'Abdecken'], CSS.gelb);
  // Kabeltrommeln
  for (let i = 0; i < 4; i++) { const t = zyl(.25, .16, [0x6b3f1e, 0x0460ad, 0x1d1d1b, 0x5fb35a][i], -5.8 + i * .55, .25, 4.6, welt, 18); t.rotation.x = Math.PI / 2; zyl(.1, .18, 0xd8c8a8, -5.8 + i * .55, .25, 4.6, welt, 12).rotation.x = Math.PI / 2; }
  // Spinde
  for (let i = 0; i < 6; i++) { box(.5, 1.9, .5, [0x0460ad, 0x1a78c4][i % 2], 2 + i * .52, .95, 5.7, welt); box(.04, .12, .02, 0xc0c6ca, 2.15 + i * .52, 1.1, 5.44, welt); }
  return welt;
}

/* ---------- Übungsbrett ---------- */
const ADER = { braun: 0x6b3f1e, schwarz: 0x1d1d1b, blau: 0x1f5fb0, gruengelb: 0x6fbf3a };
function uebungsbrett(eltern) {
  const brett = gruppe(0, 1.04, -.74, eltern); brett.rotation.x = -.32;
  box(.86, .54, .025, matTex(TEX.holz([2, 1], 0xd9c79e)), 0, 0, 0, brett);
  box(.88, .02, .04, 0x7d8a93, 0, .25, .01, brett); box(.88, .02, .04, 0x7d8a93, 0, -.25, .01, brett);
  const titel = panel(.8, .05, 800); titel.g.fillStyle = CSS.nacht; titel.g.fillRect(0, 0, 800, 50); titel.g.fillStyle = CSS.gelb; titel.g.font = `20px ${PIXEL}`; titel.g.fillText('ÜBUNGSBRETT 1 · LAMPE ÜBER TASTER', 18, 34); titel.auf(); titel.mesh.position.set(0, .225, .015); brett.add(titel.mesh);
  const K = {};
  function klemme(id, label, x, y, farbe = 0xa0a4a8) {
    const k = box(.036, .036, .028, farbe, x, y, .028, brett); box(.016, .016, .005, 0x5a6066, 0, 0, .016, k);
    const p = panel(.07, .024, 140); p.g.fillStyle = '#fff'; p.g.fillRect(0, 0, 140, 48); p.g.fillStyle = '#000'; p.g.font = `20px ${PIXEL}`; p.g.textAlign = 'center'; p.g.fillText(label, 70, 34); p.auf(); p.mesh.position.set(x, y - .036, .016); brett.add(p.mesh);
    K[id] = k; k.userData.id = id; return k;
  }
  // X1: Einspeisung
  box(.08, .2, .02, 0x2a2c30, -.34, .07, .018, brett);
  klemme('L', 'L', -.34, .13, 0x8a5a2a); klemme('N', 'N', -.34, .06, 0x1f5fb0); klemme('PE', 'PE', -.34, -.01, 0x6fbf3a);
  const einsp = panel(.1, .03, 160); einsp.g.fillStyle = CSS.rot; einsp.g.fillRect(0, 0, 160, 48); einsp.g.fillStyle = '#fff'; einsp.g.font = `16px ${PIXEL}`; einsp.g.fillText('230 V ~', 14, 32); einsp.auf(); einsp.mesh.position.set(-.34, .19, .02); brett.add(einsp.mesh);
  // F1: Leitungsschutzschalter
  box(.05, .12, .05, 0xf4f2ec, -.17, .09, .035, brett);
  const hebel = box(.018, .035, .02, 0x1d5fb0, -.17, .085, .065, brett);
  klemme('F1a', 'F1↑', -.17, .19); klemme('F1b', 'F1↓', -.17, -.01);
  // S1: Taster
  box(.09, .09, .05, 0xf4f2ec, .02, .1, .03, brett); const tKnopf = zyl(.024, .025, 0x5fb35a, .02, .1, .065, brett, 14); tKnopf.rotation.x = Math.PI / 2;
  klemme('S13', '13', -.01, .02); klemme('S14', '14', .05, .02);
  // H1: Lampe
  zyl(.05, .03, 0x2a2c30, .24, .1, .04, brett, 16).rotation.x = Math.PI / 2;
  const glas = kugel(.042, new THREE.MeshLambertMaterial({ color: 0xdddddd, emissive: 0 }), .24, .1, .08, brett, 16);
  const lampenLicht = new THREE.PointLight(0xffd070, 0, 1.6); lampenLicht.position.set(.24, .1, .16); brett.add(lampenLicht);
  klemme('X1', 'X1', .19, .02); klemme('X2', 'X2', .25, .02); klemme('HPE', 'PE', .31, .02, 0x6fbf3a);
  // Aderfarben-Auswahl (Kabeltrommeln am Brett)
  const auswahl = gruppe(0, -.17, .03, brett); const spulen = {};
  Object.entries(ADER).forEach(([n, f], i) => { const s = zyl(.028, .04, f, -.18 + i * .12, 0, 0, auswahl, 16); s.rotation.x = Math.PI / 2; zyl(.012, .045, 0xd8c8a8, 0, 0, 0, s, 10); spulen[n] = s; });
  const auswahlTxt = panel(.5, .03, 600); auswahlTxt.mesh.position.set(0, -.215, .02); brett.add(auswahlTxt.mesh);
  return { brett, K, hebel, tKnopf, glas, lampenLicht, spulen, auswahlTxt };
}

/* ---------- Schaltschrank ---------- */
function schaltschrank(eltern) {
  const s = gruppe(0, 0, -1.02, eltern);
  box(.95, 1.7, .36, 0xd4d7da, 0, .95, -.18, s); box(.97, .08, .38, 0x9aa4aa, 0, .06, -.18, s);
  box(.9, 1.6, .02, 0xb7bcc0, 0, .95, -.005, s); // Montageplatte
  const tuer = gruppe(-.475, 0, 0, s); box(.95, 1.68, .025, 0xd8dbde, .475, .95, .01, tuer); tuer.rotation.y = -1.9; // offen
  const warn = panel(.12, .1, 128); warn.g.fillStyle = CSS.gelb; warn.g.beginPath(); warn.g.moveTo(64, 6); warn.g.lineTo(122, 106); warn.g.lineTo(6, 106); warn.g.fill(); warn.g.fillStyle = '#000'; warn.g.font = `60px ${PIXEL}`; warn.g.textAlign = 'center'; warn.g.fillText('⚡', 64, 96); warn.auf(); warn.mesh.position.set(.475, 1.5, .025); tuer.add(warn.mesh);
  const titel = panel(.6, .06, 512); titel.g.fillStyle = CSS.gelb; titel.g.fillRect(0, 0, 512, 52); titel.g.fillStyle = '#000'; titel.g.font = `18px ${PIXEL}`; titel.g.fillText('=A1 SCHULUNGSSCHRANK', 16, 34); titel.auf(); titel.mesh.position.set(0, 1.71, .01); s.add(titel.mesh);
  for (const y of [1.45, 1.1, .75]) box(.82, .03, .03, 0x9aa4aa, 0, y, .015, s);
  const T = {};
  function teil(id, name, w, h, f, x, y) { const m = box(w, h, .07, f, x, y, .05, s); T[id] = m; m.userData.name = name; return m; }
  ['F1', 'F2', 'F3'].forEach((id, i) => { const m = teil(id, 'SICHERUNG ' + id, .06, .12, 0xf4f2ec, -.34 + i * .075, 1.45); box(.03, .028, .02, 0x1d5fb0, 0, .02, .045, m); });
  const q0 = teil('Q0', 'HAUPTSCHALTER Q0', .17, .17, 0xf4f2ec, .3, 1.45); const q0Griff = box(.05, .14, .04, F.rot, 0, 0, .055, q0); box(.15, .035, .02, F.gelb, 0, 0, .04, q0);
  teil('K1', 'SCHÜTZ K1', .09, .12, 0x3a3f44, -.3, 1.1); teil('Q1', 'MOTORSCHUTZ Q1', .09, .12, 0x2a5f8f, -.16, 1.1);
  const sps = teil('A1', 'SPS A1 · ANTIPPEN', .32, .15, 0x5a6066, .17, 1.1); const leds = []; for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.014, .014, .01), new THREE.MeshBasicMaterial({ color: F.gruen })); l.position.set(-.12 + i * .03, .045, .04); sps.add(l); leds.push(l); }
  const spsSchild = panel(.1, .03, 160); spsSchild.g.fillStyle = '#0d8a5a'; spsSchild.g.fillRect(0, 0, 160, 48); spsSchild.g.fillStyle = '#fff'; spsSchild.g.font = `16px ${PIXEL}`; spsSchild.g.fillText('SPS', 50, 32); spsSchild.auf(); spsSchild.mesh.position.set(.1, -.035, .04); sps.add(spsSchild.mesh);
  ['L1', 'L2', 'L3'].forEach((id, i) => { const m = teil(id, 'KLEMME ' + id, .05, .07, [0x6b3f1e, 0x1d1d1b, 0x8a9096][i], -.15 + i * .07, .75); box(.02, .02, .01, 0xc0c6ca, 0, .02, .04, m); });
  teil('X', 'KLEMMLEISTE X1', .3, .07, 0xa0a4a8, .22, .75);
  // Kabelkanäle
  box(.06, 1.4, .06, 0x8a9096, -.42, .95, .04, s); box(.06, 1.4, .06, 0x8a9096, .42, .95, .04, s); box(.8, .05, .06, 0x8a9096, 0, 1.28, .04, s); box(.8, .05, .06, 0x8a9096, 0, .92, .04, s);
  const schloss = gruppe(.3, 1.3, .12, s); box(.05, .06, .025, F.rot, 0, 0, 0, schloss); const bug = new THREE.Mesh(new THREE.TorusGeometry(.017, .005, 6, 12, Math.PI), mat(0xc0c6ca)); bug.position.y = .03; schloss.add(bug); schloss.visible = false;
  const tag = panel(.12, .08, 200); tag.g.fillStyle = CSS.rot; tag.g.fillRect(0, 0, 200, 133); tag.g.fillStyle = '#fff'; tag.g.font = `13px ${PIXEL}`; ['NICHT', 'SCHALTEN!', 'ES WIRD', 'GEARBEITET'].forEach((z, i) => tag.g.fillText(z, 12, 28 + i * 28)); tag.auf(); tag.mesh.position.set(.3, 1.2, .13); s.add(tag.mesh); tag.mesh.visible = false;
  // Erdungsgarnitur und Abdeckung (erscheinen im Schrank)
  const erdung = gruppe(0, .75, .13, s); erdung.visible = false; for (let i = 0; i < 3; i++) { box(.03, .03, .03, 0x6fbf3a, -.15 + i * .07, .0, 0, erdung); } box(.2, .012, .012, 0x6fbf3a, -.08, -.04, 0, erdung); box(.012, .2, .012, 0x6fbf3a, .02, -.14, 0, erdung);
  const abdeck = box(.34, .2, .01, new THREE.MeshLambertMaterial({ color: 0xf59a1e, transparent: true, opacity: .55 }), .22, .76, .14, s); abdeck.visible = false;
  // Motor M1 neben dem Schrank
  const motor = gruppe(.82, 0, -.85, eltern);
  box(.36, .7, .36, 0x3a4048, 0, .35, 0, motor);
  const mk = zyl(.12, .26, 0x0460ad, 0, .85, 0, motor, 18); mk.rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const r = box(.27, .01, .24, 0x0a50a0, 0, .85, 0, motor); r.rotation.x = i * Math.PI / 6; }
  const welle = zyl(.02, .14, 0xc0c6ca, -.2, .85, 0, motor, 10); welle.rotation.z = Math.PI / 2;
  const luefter = box(.01, .2, .04, 0xffd21f, -.27, .85, 0, motor);
  const motorSchild = panel(.2, .06, 256); motorSchild.g.fillStyle = '#fff'; motorSchild.g.fillRect(0, 0, 256, 77); motorSchild.g.fillStyle = '#000'; motorSchild.g.font = `18px ${PIXEL}`; motorSchild.g.fillText('M1 · 400 V', 14, 32); motorSchild.g.font = `24px ${TEXT}`; motorSchild.g.fillText('Lüfter Band-Prüfstand', 14, 64); motorSchild.auf(); motorSchild.mesh.position.set(0, .55, .185); motor.add(motorSchild.mesh);
  // Werkzeugtablett vor dem Schrank
  const tablett = gruppe(-.55, .86, -.3, eltern); box(.34, .04, .5, 0x2a2c30, 0, 0, 0, tablett); box(.36, .7, .04, 0x3a4048, 0, -.43, 0, tablett);
  const W = {};
  W.pruefer = gruppe(0, .05, -.15, tablett); box(.03, .12, .03, F.gelb, 0, .04, 0, W.pruefer); box(.025, .03, .02, 0x1d1d1b, 0, .09, 0, W.pruefer); W.pruefer.rotation.z = 1.4;
  W.multi = gruppe(0, .04, .0, tablett); box(.08, .02, .12, F.gelb, 0, 0, 0, W.multi); box(.06, .005, .04, 0x1d2a1d, 0, .012, -.02, W.multi);
  W.ersatz = gruppe(-.08, .06, .16, tablett); box(.05, .1, .05, 0xf4f2ec, 0, 0, 0, W.ersatz); box(.025, .025, .015, 0x1d5fb0, 0, .02, .03, W.ersatz);
  W.erdung = gruppe(.09, .04, .16, tablett); for (let i = 0; i < 3; i++) box(.025, .025, .025, 0x6fbf3a, -.03 + i * .03, 0, 0, W.erdung);
  W.abdeck = gruppe(.0, .03, .22, tablett); box(.12, .01, .08, new THREE.MeshLambertMaterial({ color: 0xf59a1e, transparent: true, opacity: .7 }), 0, 0, 0, W.abdeck);
  // Messgerät-Anzeige
  const messer = panel(.22, .26, 256); messer.mesh.position.set(-.6, 1.25, -.5); messer.mesh.rotation.y = .6; eltern.add(messer.mesh); messer.mesh.visible = false;
  return { s, T, q0Griff, leds, schloss, tag, erdung, abdeck, motor, luefter, welle, W, messer, tablett, sps };
}

/* =========================================================================
   Ablauf Elektro
   ========================================================================= */
export async function elektro(ergebnis) {
  const welt = halle();
  const sven = person({ name: 'Sven', rolle: 'Ausbilder Elektro', haut: 0xe8b894, haar: 0x6b6b6b, brille: true, shirt: 0x0460ad, hose: 0x2a3a4a, bart: true });
  sven.g.position.set(.95, 0, -1.3); sven.blaseHoehe = 1.42; sven.blaseSeite = .55;
  // Werkbank vor dem Spieler
  const bank = gruppe(0, 0, 0, welt);
  box(1.5, .05, .7, matTex(TEX.holz([3, 1], 0xc89a62)), 0, .78, -.72, bank); box(1.5, .72, .62, 0x34506b, 0, .38, -.74, bank);
  const B = uebungsbrett(bank);
  blick.yaw = 0; blick.pitch = -.3;
  await sicht.blende(0, .8);
  Quests.setzen('ELEKTRONIK', ['Lampe verdrahten', '5 Sicherheitsregeln', 'Sicherung tauschen', 'SPS programmieren']);
  await sag(sven, 'Moin! Ich bin Sven, Dein Ausbilder. Hier in der Lehrwerkstatt fängt jede*r Elektroniker*in an.', { geste: 'winken' });
  await sag(sven, 'Erste Aufgabe: Bring die Lampe zum Leuchten. Echte 230 Volt, keine Sorge, ich pass auf.', { geste: 'zeigen' });
  let fehler = 0;

  /* ----- Quest 1: Verdrahten ----- */
  const SOLL = [['L', 'F1a', 'braun'], ['F1b', 'S13', 'braun'], ['S14', 'X1', 'schwarz'], ['X2', 'N', 'blau'], ['PE', 'HPE', 'gruengelb']];
  const kabel = []; let ader = 'braun', gewaehlt = null, f1An = false, gedrueckt = false;
  const fluss = [];
  function auswahlMalen() { const { g, w, h } = B.auswahlTxt; g.clearRect(0, 0, w, h); g.fillStyle = '#000c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `18px ${PIXEL}`; g.fillText('ADER: ' + { braun: 'BRAUN (PHASE)', schwarz: 'SCHWARZ (GESCHALTET)', blau: 'BLAU (NEUTRAL)', gruengelb: 'GRÜN-GELB (SCHUTZ)' }[ader], 14, 26); B.auswahlTxt.auf(); for (const [n, s] of Object.entries(B.spulen)) s.scale.setScalar(n === ader ? 1.35 : 1); }
  auswahlMalen();
  for (const [n, s] of Object.entries(B.spulen)) klick(s, 'ADER ' + n.toUpperCase().replace('GRUENGELB', 'GRÜN-GELB'), () => { ader = n; auswahlMalen(); Ton.einrasten(); }, { poke: true, schildHoehe: .07 });
  const verbunden = (a, b) => kabel.find(k => (k.a === a && k.b === b) || (k.a === b && k.b === a));
  function kabelLegen(a, b) {
    const pa = B.K[a].position.clone().setZ(.05), pb = B.K[b].position.clone().setZ(.05), mitte = pa.clone().add(pb).multiplyScalar(.5); mitte.z += .06; mitte.y -= .05 + Math.abs(pa.x - pb.x) * .1;
    const kurve = new THREE.CatmullRomCurve3([pa, pa.clone().setZ(.08), mitte, pb.clone().setZ(.08), pb]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(kurve, 32, .0055, 8), mat(ADER[ader])); B.brett.add(m);
    const k = { a, b, ader, mesh: m, kurve }; kabel.push(k);
    klick(m, 'KABEL ENTFERNEN', () => { m.removeFromParent(); entklick(m); kabel.splice(kabel.indexOf(k), 1); Ton.t(500, .06); }, { schildHoehe: .05 });
    Ton.einrasten(); funken(B.K[b].getWorldPosition(new THREE.Vector3()), 8, { farbe: [1, .9, .6], kraft: .3, leben: .25 });
    aufleuchten(B.K[a]); aufleuchten(B.K[b]);
  }
  for (const [id, k] of Object.entries(B.K)) klick(k, { L: 'L · PHASE', N: 'N · NEUTRALLEITER', PE: 'PE · SCHUTZLEITER', F1a: 'F1 EINGANG', F1b: 'F1 AUSGANG', S13: 'TASTER S1 · 13', S14: 'TASTER S1 · 14', X1: 'LAMPE H1 · X1', X2: 'LAMPE H1 · X2', HPE: 'LAMPE H1 · PE' }[id], () => {
    if (f1An) { sag(sven, 'Erst den Automaten F1 ausschalten! Nie unter Spannung arbeiten.', { dauer: 3 }); return; }
    if (!gewaehlt) { gewaehlt = id; k.userData.festLeuchten = false; k.material.emissive.setHex(0x886600); k.children[0].material.emissive && k.children[0].material.emissive.setHex(0x886600); return; }
    B.K[gewaehlt].material.emissive.setHex(0);
    if (gewaehlt === id) { gewaehlt = null; return; }
    const a = gewaehlt; gewaehlt = null;
    const v = verbunden(a, id); if (v) { v.mesh.removeFromParent(); entklick(v.mesh); kabel.splice(kabel.indexOf(v), 1); return; }
    kabelLegen(a, id);
    const soll = SOLL.find(([x, y]) => (x === a && y === id) || (y === a && x === id));
    if (soll && soll[2] !== ader) sag(sven, `Passt, aber Profi-Tipp: Hier gehört eine ${soll[2] === 'gruengelb' ? 'grün-gelbe' : soll[2] === 'blau' ? 'blaue' : soll[2] === 'braun' ? 'braune' : 'schwarze'} Ader hin.`, { dauer: 3.5 });
  }, { poke: true, schildHoehe: .07 });
  klick(B.hebel, 'AUTOMAT F1', () => schalteF1(), { poke: true, schildHoehe: .08 });
  klick(B.tKnopf, 'TASTER S1', () => tasterDruck(), { poke: true, schildHoehe: .08 });
  let q1fertig = false;
  function kurzschluss() { return kabel.some(k => { const s = [k.a, k.b]; return s.includes('N') && s.some(x => ['L', 'F1a', 'F1b', 'S13'].includes(x)); }) || verbunden('L', 'PE') || verbunden('F1b', 'PE'); }
  function korrekt() { return SOLL.every(([a, b]) => verbunden(a, b)) && kabel.length === SOLL.length; }
  async function schalteF1() {
    if (f1An) { f1An = false; B.hebel.position.y = .085; Ton.einrasten(); return; }
    f1An = true; B.hebel.position.y = .115; Ton.einrasten();
    if (kurzschluss()) { fehler++; await warte(.15); Ton.zack(); funken(B.K.F1b.getWorldPosition(new THREE.Vector3()), 50, { kraft: 1.4, leben: .7 }); aufleuchten(B.brett, 0xff3300, .4); f1An = false; B.hebel.position.y = .085; sag(sven, 'ZACK! Kurzschluss, der Automat ist rausgeflogen. Genau dafür ist er da. Prüf, wo Phase und Neutralleiter direkt verbunden sind.', { dauer: 5.5 }); }
    else if (kabel.length < 5) sag(sven, `Strom ist drauf. Es fehlen aber noch ${5 - kabel.length} Kabel. Schalt F1 wieder aus, bevor Du weitermachst.`, { dauer: 4 });
    else sag(sven, 'Strom ist drauf. Drück mal den grünen Taster!', { dauer: 3 });
  }
  function tasterDruck() {
    B.tKnopf.position.z = .055; setTimeout(() => B.tKnopf.position.z = .065, 180);
    if (!f1An) { Ton.klick(); sag(sven, 'Ohne Strom passiert nix. Erst den Automaten F1 einschalten.', { dauer: 3 }); return; }
    if (verbunden('S14', 'N')) { fehler++; Ton.zack(); funken(B.K.S14.getWorldPosition(new THREE.Vector3()), 40); f1An = false; B.hebel.position.y = .085; sag(sven, 'Kurzschluss beim Drücken! 14 gehört zur Lampe, nicht an N.', { dauer: 4 }); return; }
    if (korrekt()) { gedrueckt = true; }
    else { fehler++; Ton.fehler(); const fehlt = SOLL.filter(([a, b]) => !verbunden(a, b)).length; sag(sven, `Bleibt dunkel. ${fehlt ? fehlt + ' Verbindung(en) fehlen oder sitzen falsch.' : 'Da ist ein Kabel zu viel.'} Tipp: L → F1 → Taster → Lampe → N, und PE an die Lampe.`, { dauer: 6 }); }
  }
  aufgabe('Wähl eine Ader, dann zwei Klemmen nacheinander. Danach F1 einschalten und Taster drücken.', 'QUEST 1 · LAMPE VERDRAHTEN');
  await sag(sven, 'So geht’s: Aderfarbe unten wählen, dann zwei Klemmen antippen. Zack, Kabel liegt.', { geste: 'erklaeren' });
  sag(sven, 'Weg des Stroms: L über F1 zum Taster, weiter zur Lampe und über N zurück. Und PE schützt Dich.', { dauer: 6 });
  await bis(() => gedrueckt);
  // Lampe an, Stromfluss sichtbar
  B.glas.material.color.setHex(0xfff2b0); B.glas.material.emissive.setHex(0xffc040); B.lampenLicht.intensity = 3;
  const punkte = []; for (const k of kabel) if (k.ader !== 'gruengelb') for (let i = 0; i < 4; i++) { const p = kugel(.006, new THREE.MeshBasicMaterial({ color: 0xffff80 }), 0, 0, 0, B.brett, 6); punkte.push({ p, k, t: i / 4 }); }
  const stopFluss = animiere(dt => { for (const f of punkte) { f.t = (f.t + dt * .6) % 1; f.p.position.copy(f.k.kurve.getPoint(f.k.a === 'X2' || f.k.b === 'N' ? 1 - f.t : f.t)); } });
  Ton.ok(); funken(B.glas.getWorldPosition(new THREE.Vector3()), 30, { farbe: [1, .95, .5], kraft: .5 });
  Quests.fertig(0); sven.geste_('daumen');
  const s1 = fehler === 0 ? 3 : fehler <= 2 ? 2 : 1; ergebnis.push({ quest: 'Lampe verdrahten', sterne: s1 });
  await sag(sven, fehler === 0 ? 'Fehlerfrei! Das war richtig sauber.' : 'Es leuchtet! Und aus den Fehlern hast Du gelernt, genau so geht Ausbildung.', { dauer: 3.5 });
  await sag(sven, 'Jetzt der echte Schrank. Komm mit rüber.', { dauer: 2.5 });
  await sicht.blende(1, .5);
  stopFluss(); bank.removeFromParent(); kabel.forEach(k => entklick(k.mesh)); Object.values(B.K).forEach(entklick); Object.values(B.spulen).forEach(entklick); entklick(B.hebel); entklick(B.tKnopf);

  /* ----- Quest 2: Schaltschrank, 5 Sicherheitsregeln ----- */
  fehler = 0;
  const S = schaltschrank(welt);
  sven.g.position.set(1.2, 0, -1.55); spieler.position.z = .32;
  let brummen = Ton.dauer(new THREE.Vector3(0, 1.1, -1.1), 'brumm', .12);
  let motorTon = Ton.dauer(new THREE.Vector3(.82, .85, -.85), 'motor', .0);
  let motorLaeuft = false, motorDreh = 0;
  animiere(dt => { motorDreh = motorDreh + ((motorLaeuft ? 30 : 0) - motorDreh) * Math.min(1, dt * 1.5); S.luefter.rotation.x += motorDreh * dt; S.welle.rotation.x += motorDreh * dt; if (motorTon) motorTon.laut(motorDreh / 30 * .35); });
  blick.pitch = -.12;
  await sicht.blende(0, .5);
  await sag(sven, 'Der Lüftermotor M1 läuft nicht. Bevor wir reingreifen, gilt immer: die 5 Sicherheitsregeln.', { geste: 'erklaeren' });
  const REGELN = ['1 Freischalten', '2 Gegen Wiedereinschalten sichern', '3 Spannungsfreiheit feststellen', '4 Erden und kurzschließen', '5 Abdecken'];
  let schritt = 0, werkzeug = null, gemessenL = new Set(), gemessenF = new Set(), f2Neu = false;
  const hinweise = ['Regel 1: Dreh den roten Hauptschalter Q0 auf AUS.', 'Regel 2: Häng Dein Schloss und das Schild an Q0. Tipp nochmal auf Q0.', 'Regel 3: Nimm den gelben Spannungsprüfer vom Tablett und prüf L1, L2 und L3.', 'Regel 4: Nimm die grün-gelbe Erdungsgarnitur vom Tablett.', 'Regel 5: Leg die orange Abdeckung vom Tablett über die Klemmen.'];
  const zeigeRegel = () => aufgabe(hinweise[schritt], 'QUEST 2 · ' + REGELN[schritt].toUpperCase());
  zeigeRegel();
  const falsch = txt => { fehler++; Ton.fehler(); sag(sven, txt, { dauer: 3.2 }); };
  function messerZeigen(wert, gut, titel = 'MULTIMETER') { const { g, w, h } = S.messer; S.messer.mesh.visible = true; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = CSS.gelb; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = '#1d2a1d'; g.fillRect(22, 46, w - 44, 92); g.fillStyle = gut ? '#7fdc7f' : '#ff7a6a'; g.font = `30px ${PIXEL}`; g.textAlign = 'center'; g.fillText(wert, w / 2, 106); g.fillStyle = '#000'; g.font = `12px ${PIXEL}`; g.fillText(titel, w / 2, 32); g.beginPath(); g.arc(w / 2, 220, 52, 0, 7); g.fillStyle = '#333'; g.fill(); g.textAlign = 'left'; S.messer.auf(); }
  const nehmen = (n, gr) => { werkzeug = n; Ton.einrasten(); tween(.35, k => { gr.position.y = .05 + k * .12; }); };
  klick(S.W.pruefer, 'SPANNUNGSPRÜFER', () => { if (schritt === 2) { nehmen('pruefer', S.W.pruefer); messerZeigen('--- V', true, 'SPANNUNGSPRÜFER'); } else if (schritt < 2) falsch('Noch nicht, erst die Regeln davor!'); }, { poke: true });
  klick(S.W.erdung, 'ERDUNGSGARNITUR', () => { if (schritt === 3) { Ton.einrasten(); S.W.erdung.visible = false; S.erdung.visible = true; funken(S.erdung.getWorldPosition(new THREE.Vector3()), 10, { kraft: .3 }); schritt++; zeigeRegel(); sag(sven, 'Geerdet und kurzgeschlossen. Falls doch jemand einschaltet, fliegt sofort die Sicherung.', { dauer: 4 }); } else falsch(schritt < 3 ? 'Halt, erst Spannungsfreiheit feststellen!' : 'Ist schon dran.'); }, { poke: true });
  klick(S.W.abdeck, 'ABDECKUNG', () => { if (schritt === 4) { Ton.einrasten(); S.W.abdeck.visible = false; S.abdeck.visible = true; schritt++; } else falsch('Die Abdeckung kommt als Letztes.'); }, { poke: true });
  klick(S.W.multi, 'MULTIMETER', () => { if (schritt === 5) { nehmen('multi', S.W.multi); messerZeigen('--- Ω', true); sag(sven, 'Miss die Sicherungen F1 bis F3. Eine hat keinen Durchgang.', { dauer: 3.5 }); aufgabe('Tipp F1, F2 und F3 an und lies das Multimeter ab.', 'QUEST 3 · FEHLER FINDEN'); } else falsch('Erst die 5 Regeln, dann messen!'); }, { poke: true });
  klick(S.W.ersatz, 'ERSATZSICHERUNG 10 A', () => { if (werkzeug === 'multi' && gemessenF.has('F2')) { nehmen('ersatz', S.W.ersatz); aufgabe('Tipp auf F2, um die Sicherung zu tauschen.', 'QUEST 3 · TAUSCHEN'); } else falsch('Erst messen, welche kaputt ist!'); }, { poke: true });
  for (const [id, m] of Object.entries(S.T)) klick(m, m.userData.name, () => teilKlick(id), { poke: true, schildHoehe: .1 });
  let aufheben = false, spsOffen = false;
  function teilKlick(id) {
    if (aufheben) return aufhebenKlick(id);
    if (spsBereit && id === 'A1') { spsOffen = true; return; }
    if (schritt === 0) { if (id !== 'Q0') return falsch('Regel 1 zuerst: Freischalten am Hauptschalter Q0!'); S.q0Griff.rotation.z = Math.PI / 2; S.leds.forEach(l => l.material.color.setHex(0x333333)); brummen && brummen.laut(0); Ton.summ(false); aufleuchten(S.T.Q0, 0xffff66); schritt++; zeigeRegel(); return; }
    if (schritt === 1) { if (id !== 'Q0') return falsch('Regel 2: Sichern! Schloss an den Hauptschalter Q0.'); S.schloss.visible = true; S.tag.mesh.visible = true; Ton.einrasten(); schritt++; zeigeRegel(); sag(sven, 'Dein Schloss, Dein Schlüssel. Jetzt kann niemand einschalten.', { dauer: 3 }); return; }
    if (schritt === 2) {
      if (werkzeug !== 'pruefer') return falsch('Nimm erst den gelben Spannungsprüfer vom Tablett.');
      if (!['L1', 'L2', 'L3'].includes(id)) return falsch('Prüf die drei Außenleiter L1, L2 und L3.');
      gemessenL.add(id); messerZeigen('0 V', true, 'PRÜFER ' + id); Ton.t(1000, .08); aufleuchten(S.T[id], 0x66ff66);
      if (gemessenL.size === 3) { schritt++; zeigeRegel(); sag(sven, 'Überall 0 Volt, spannungsfrei. Weiter mit Regel 4.', { dauer: 3 }); }
      return;
    }
    if (schritt === 5 && werkzeug === 'multi' && ['F1', 'F2', 'F3'].includes(id)) { gemessenF.add(id); const kaputt = id === 'F2' && !f2Neu; messerZeigen(kaputt ? '∞ Ω' : '0,1 Ω', !kaputt); Ton.t(kaputt ? 300 : 1300, .15); if (kaputt) { S.T.F2.material.color.setHex(0x8a3b2e); sag(sven, 'F2 hat keinen Durchgang: durchgebrannt! Hol die Ersatzsicherung.', { dauer: 3.5 }); } return; }
    if (werkzeug === 'ersatz' && id === 'F2') { f2Neu = true; S.T.F2.material.color.setHex(0xf4f2ec); werkzeug = null; Ton.ok(); funken(S.T.F2.getWorldPosition(new THREE.Vector3()), 14, { kraft: .3 }); return; }
    if (schritt < 5) falsch(hinweise[schritt]);
  }
  await bis(() => schritt === 5);
  Quests.fertig(1); const s2 = fehler === 0 ? 3 : fehler <= 2 ? 2 : 1; ergebnis.push({ quest: '5 Sicherheitsregeln', sterne: s2 }); fehler = 0;
  sven.geste_('daumen');
  await sag(sven, 'Alle 5 Regeln, perfekt! Jetzt ist der Schrank sicher. Nimm das Multimeter und find den Fehler.', { dauer: 4.5 });
  aufgabe('Nimm das Multimeter vom Tablett.', 'QUEST 3 · FEHLER FINDEN');
  await bis(() => f2Neu);
  Quests.fertig(2);
  await sag(sven, 'Neue Sicherung sitzt. Jetzt alles rückwärts: Abdeckung weg, Erdung ab, Schloss ab, einschalten.', { geste: 'erklaeren', dauer: 5 });
  aufheben = true; let rueck = 0;
  const RUECK = [['X', 'Tipp auf die Klemmleiste: Abdeckung entfernen.'], ['L1', 'Tipp auf L1: Erdung abnehmen.'], ['Q0', 'Tipp auf Q0: Schloss abnehmen.'], ['Q0', 'Tipp auf Q0: Hauptschalter EIN!']];
  aufgabe(RUECK[0][1], 'AUFHEBEN · RÜCKWÄRTS');
  function aufhebenKlick(id) {
    const [soll] = RUECK[rueck]; if (id !== soll && !(rueck === 1 && ['L1', 'L2', 'L3'].includes(id))) return falsch(RUECK[rueck][1]);
    if (rueck === 0) S.abdeck.visible = false; if (rueck === 1) S.erdung.visible = false; if (rueck === 2) { S.schloss.visible = false; S.tag.mesh.visible = false; }
    if (rueck === 3) { S.q0Griff.rotation.z = 0; S.leds.forEach(l => l.material.color.setHex(F.gruen)); brummen && brummen.laut(.12); Ton.summ(true); motorLaeuft = true; }
    Ton.einrasten(); rueck++;
    if (rueck < 4) aufgabe(RUECK[rueck][1], 'AUFHEBEN · RÜCKWÄRTS');
  }
  await bis(() => rueck === 4);
  aufheben = false; aufgabe(null);
  const s3 = fehler === 0 ? 3 : fehler <= 2 ? 2 : 1; ergebnis.push({ quest: 'Sicherung tauschen', sterne: s3 }); fehler = 0;
  await sag(sven, 'Er läuft! Hör mal, wie der Lüfter hochdreht.', { geste: 'daumen', dauer: 3 });

  /* ----- Quest 4: SPS programmieren (FUP) ----- */
  motorLaeuft = false;
  await sag(sven, 'Jetzt der Profi-Teil. Der Motor soll per SPS gesteuert werden. Tipp mal auf die SPS im Schrank.', { geste: 'zeigen', dauer: 4.5 });
  var spsBereit = true; aufgabe('Tipp auf die SPS A1 im Schrank (der graue Kasten mit den LEDs).', 'QUEST 4 · SPS');
  await bis(() => spsOffen);
  const ok = await spsEditor(S, sven, v => { motorLaeuft = v; }, () => fehler++);
  Quests.fertig(3); const s4 = fehler === 0 ? 3 : fehler <= 2 ? 2 : 1; ergebnis.push({ quest: 'SPS programmieren', sterne: s4 });
  motorLaeuft = true;
  await sag(sven, 'Selbsthaltung programmiert, wie im echten Werk! Du hast echt Talent.', { geste: 'daumen', dauer: 3.5 });
  await sag(sven, 'Draußen im Werk steuern genau solche SPSen die Förderbänder. Komm, Ralf zeigt Dir jetzt die echte Anlage!', { dauer: 5 });
  aufgabe(null);
  await sicht.blende(1, .8);
  brummen && brummen.stop(); motorTon && motorTon.stop();
  welt.removeFromParent(); S.s.removeFromParent(); S.motor.removeFromParent(); S.tablett.removeFromParent(); S.messer.mesh.removeFromParent();
  sven.g.removeFromParent(); sven.blase.mesh.removeFromParent(); spieler.position.z = 0;
  return ok;
}

/* ---------- SPS-Editor (Funktionsplan, FUP) ---------- */
async function spsEditor(S, sven, motorSetzen, fehlerPlus) {
  const p = panel(1.0, .6, 1100); p.mesh.position.set(-.05, 1.3, -.45); p.mesh.rotation.x = -.12; p.mesh.material.depthTest = false; p.mesh.renderOrder = 985; scene.add(p.mesh); Quests.zeigen(false);
  klick(p.mesh, null, null, { poke: true });
  const { g, w, h } = p;
  const BLOCK = { UND: { n: '&', e: 2 }, ODER: { n: '≥1', e: 2 }, NICHT: { n: '1 o', e: 1 }, DRAHT: { n: '—', e: 1 } };
  const LEVEL = [
    { titel: 'LEVEL 1 · START UND NICHT STOP', text: 'Motor an, wenn START gedrückt UND STOP nicht gedrückt ist.', slots: { s1: { x: 420, y: 330, ein: 1 }, s2: { x: 660, y: 210, ein: 2 } }, eval: (v, I) => { const a = f(v.s1, I.stop), b = f(v.s2, I.start, a); return b; }, test: [[0, 0, 0], [1, 0, 1], [1, 1, 0], [0, 1, 0]], ziel: { s1: 'NICHT', s2: 'UND' } },
    { titel: 'LEVEL 2 · SELBSTHALTUNG', text: 'START kurz tippen, Motor läuft weiter, bis STOP gedrückt wird.', slots: { s3: { x: 420, y: 150, ein: 2 }, s1: { x: 420, y: 340, ein: 1 }, s2: { x: 700, y: 240, ein: 2 } }, eval: (v, I, q) => { const a = f(v.s3, I.start, q), b = f(v.s1, I.stop), c = f(v.s2, a, b); return c; }, test: null }
  ];
  function f(art, a, b) { if (!art) return 0; if (art === 'UND') return a && b ? 1 : 0; if (art === 'ODER') return a || b ? 1 : 0; if (art === 'NICHT') return a ? 0 : 1; if (art === 'DRAHT') return a ? 1 : 0; return 0; }
  let lv = 0, v = {}, palette = 'UND', I = { start: 0, stop: 0 }, q = 0, geloest = false, pruefen = false, meldung = '', startPuls = 0, stopPuls = 0;
  const linie = (pts, an) => { g.strokeStyle = an ? '#3cff7a' : '#55606a'; g.lineWidth = an ? 8 : 6; g.setLineDash(an ? [18, 10] : []); g.lineDashOffset = -zeit() * 80; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.setLineDash([]); };
  function malen() {
    const L = LEVEL[lv];
    g.fillStyle = '#0b1a26'; g.fillRect(0, 0, w, h); g.strokeStyle = '#10283c'; g.lineWidth = 1; for (let x = 0; x < w; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#0d8a5a'; g.fillRect(0, 0, w, 70); g.fillStyle = '#fff'; g.font = `22px ${PIXEL}`; g.fillText('SPS A1 · FUP-EDITOR', 24, 46); g.fillStyle = '#c9ffe0'; g.font = `16px ${PIXEL}`; g.fillText(L.titel, 520, 46);
    g.fillStyle = '#dfe8ee'; g.font = `28px ${TEXT}`; g.fillText(L.text, 24, 106);
    p.knoepfe = [];
    // Eingänge
    const ein = (label, y, wert, id) => { const an = !!wert; knopfMalen(g, 30, y - 32, 200, 64, label, an ? 'gruen' : 'grau', 18); p.knoepfe.push({ x: 30, y: y - 32, w: 200, h: 64, aktion: () => { if (id === 'start') startPuls = lv === 1 ? .7 : (I.start ? 0 : 999); else stopPuls = lv === 1 ? .7 : (I.stop ? 0 : 999); Ton.einrasten(); } }); g.fillStyle = an ? '#3cff7a' : '#8a96a0'; g.font = `14px ${PIXEL}`; g.fillText(an ? '1' : '0', 240, y - 20); };
    const yStart = lv === 1 ? 150 : 210, yStop = lv === 1 ? 340 : 330;
    ein('START', yStart, I.start, 'start'); ein('STOP', yStop, I.stop, 'stop');
    // Werte berechnen
    const wert = {}; const fb = q;
    if (lv === 0) { wert.s1 = f(v.s1, I.stop); wert.s2 = f(v.s2, I.start, wert.s1); }
    else { wert.s3 = f(v.s3, I.start, fb); wert.s1 = f(v.s1, I.stop); wert.s2 = f(v.s2, wert.s3, wert.s1); }
    // Leitungen
    if (lv === 0) { linie([[230, 210], [660, 210]], I.start); linie([[230, 330], [420, 330]], I.stop); linie([[520, 330], [600, 330], [600, 250], [660, 250]], wert.s1); linie([[760, 220], [880, 220]], wert.s2); }
    else { linie([[230, 150], [420, 150]], I.start); linie([[840, 240], [880, 240], [880, 420], [380, 420], [380, 185], [420, 185]], q); linie([[230, 340], [420, 340]], I.stop); linie([[520, 160], [620, 160], [620, 230], [700, 230]], wert.s3); linie([[520, 340], [620, 340], [620, 265], [700, 265]], wert.s1); linie([[800, 240], [880, 240]], wert.s2); }
    // Slots
    for (const [id, s] of Object.entries(L.slots)) {
      const art = v[id]; g.fillStyle = '#000'; g.fillRect(s.x - 4, s.y - 50, 108, 100);
      g.fillStyle = art ? '#f4f2ec' : '#1c3346'; g.fillRect(s.x, s.y - 46, 100, 92);
      if (!art) { g.strokeStyle = CSS.gelb; g.setLineDash([8, 6]); g.lineWidth = 3; g.strokeRect(s.x + 6, s.y - 40, 88, 80); g.setLineDash([]); g.fillStyle = CSS.gelb; g.font = `14px ${PIXEL}`; g.textAlign = 'center'; g.fillText('?', s.x + 50, s.y + 6); g.textAlign = 'left'; }
      else { g.fillStyle = '#1d1d1b'; g.font = `24px ${PIXEL}`; g.textAlign = 'center'; g.fillText(BLOCK[art].n, s.x + 50, s.y + 10); g.textAlign = 'left'; if (wert[id]) { g.fillStyle = '#3cff7a'; g.fillRect(s.x + 84, s.y - 40, 10, 10); } }
      p.knoepfe.push({ x: s.x, y: s.y - 46, w: 100, h: 92, aktion: () => { if (BLOCK[palette].e === 1 && s.ein === 2) { Ton.fehler(); meldung = palette + ' hat nur einen Eingang. Hier kommen zwei Signale an!'; return; } if (BLOCK[palette].e === 2 && s.ein === 1) { Ton.fehler(); meldung = 'Hier kommt nur ein Signal an. Nimm NICHT oder einen Draht.'; return; } v[id] = palette; meldung = ''; Ton.einrasten(); } });
    }
    // Ausgang
    g.fillStyle = '#000'; g.fillRect(880, 180, 190, 110); g.fillStyle = q ? '#3cff7a' : '#33424e'; g.fillRect(884, 184, 182, 102); g.fillStyle = q ? '#0b1a26' : '#9aa6b0'; g.font = `18px ${PIXEL}`; g.fillText('Q0.0', 900, 220); g.fillText('MOTOR', 900, 258); g.font = `14px ${PIXEL}`; g.fillText(q ? 'LÄUFT' : 'AUS', 990, 220);
    // Palette
    g.fillStyle = '#dfe8ee'; g.font = `14px ${PIXEL}`; g.fillText('BAUSTEIN WÄHLEN, DANN IN EIN ? SETZEN:', 24, 488);
    Object.entries(BLOCK).forEach(([n, b], i) => { const x = 24 + i * 170, y = 505; knopfMalen(g, x, y, 150, 70, n === 'DRAHT' ? 'DRAHT' : n, palette === n ? 'gelb' : 'blau', 16); p.knoepfe.push({ x, y, w: 150, h: 70, aktion: () => { palette = n; } }); });
    knopfMalen(g, 760, 505, 300, 70, lv === 0 ? 'PRÜFEN ▶' : 'TESTLAUF ▶', 'cyan', 18); p.knoepfe.push({ x: 760, y: 505, w: 300, h: 70, aktion: () => { pruefen = true; } });
    if (meldung) { g.fillStyle = CSS.gelb; g.fillRect(24, 400, 820, 50); g.fillStyle = '#000'; g.font = `28px ${TEXT}`; g.fillText(meldung, 36, 434); }
    p.auf();
  }
  let malT = 0;
  const stop = animiere(dt => {
    if (startPuls > 0) { startPuls -= dt; I.start = 1; if (startPuls <= 0) I.start = 0; } else I.start = 0;
    if (stopPuls > 0) { stopPuls -= dt; I.stop = 1; if (stopPuls <= 0) I.stop = 0; } else I.stop = 0;
    if (startPuls > 900) I.start = 1; if (stopPuls > 900) I.stop = 1;
    q = LEVEL[lv].eval(v, I, q); motorSetzen(!!q); if ((malT -= dt) < 0) { malT = 1 / 15; malen(); }
  });
  aufgabe('Wähl unten einen Baustein und setz ihn in die gelben Felder. Teste mit START/STOP.', 'QUEST 4 · SPS LEVEL 1');
  await sag(sven, 'Das ist Funktionsplan, kurz FUP. Grüne Leitung heißt Signal 1. Bau: Motor läuft bei START und NICHT STOP.', { geste: 'erklaeren', dauer: 6 });
  for (lv = 0; lv < 2; lv++) {
    v = {}; q = 0; startPuls = stopPuls = 0; meldung = '';
    if (lv === 1) { aufgabe('Tipp-Taster START soll den Motor dauerhaft einschalten, STOP aus. Tipp: Rückführung vom Motor!', 'QUEST 4 · SPS LEVEL 2'); await sag(sven, 'Level 2: Selbsthaltung. Der Motor-Ausgang wird zurückgeführt und hält sich selbst. Welcher Baustein passt oben?', { dauer: 6 }); }
    for (;;) {
      pruefen = false; await bis(() => pruefen);
      // automatischer Test
      let alleOk = true;
      if (lv === 0) {
        for (const [s, st, soll] of LEVEL[0].test) { const r = f(v.s2, s, f(v.s1, st)); if (r !== soll) alleOk = false; }
      } else {
        // Sequenz: Start tippen -> läuft, loslassen -> läuft weiter, Stop -> aus, Stop los -> bleibt aus
        let qq = 0; const step = (s, st) => { qq = LEVEL[1].eval(v, { start: s, stop: st }, qq); return qq; };
        const r = [step(1, 0), step(0, 0), step(0, 1), step(0, 0)]; alleOk = r.join() === '1,1,0,0';
      }
      if (alleOk) break;
      fehlerPlus(); Ton.fehler(); meldung = lv === 0 ? 'Test fehlgeschlagen. STOP soll den Motor sperren: Was dreht ein Signal um?' : 'Nach dem Loslassen von START geht der Motor aus. ODER hält ihn über die Rückführung an!';
    }
    Ton.quest(); funken(p.mesh.getWorldPosition(new THREE.Vector3()), 40, { farbe: [.3, 1, .5], kraft: .7 }); toast('PROGRAMM LÄUFT!', lv === 0 ? 'Level 1 geschafft' : 'Selbsthaltung geschafft', CSS.gruen);
    await warte(1.8);
  }
  stop(); entklick(p.mesh); p.mesh.removeFromParent(); Quests.zeigen(true);
  return true;
}
