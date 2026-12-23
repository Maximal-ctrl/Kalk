
/* =========================================================================
   FAHRZEUGE: Traktor (Hinterachse = Drehpunkt), Mähdrescher (Vorderachse =
   Drehpunkt, Hinterradlenkung) und drei Anbaugeräte
   ========================================================================= */
const LACK = new THREE.MeshPhongMaterial({ color: 0x2f7d32, specular: 0x506050, shininess: 55 }), LACK_HELL = new THREE.MeshPhongMaterial({ color: 0x3e9a40, specular: 0x506050, shininess: 55 });
const FELGE = new THREE.MeshPhongMaterial({ color: 0xe8c21a, specular: 0x605020, shininess: 40 }), DUNKEL = mat(0x2e3134), SCHW = mat(0x1d1d1b), METALL = new THREE.MeshPhongMaterial({ color: 0x9aa0a6, specular: 0x888888, shininess: 60 });
const stollenTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2e2e2e'; for (let y = 0; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w / 2, y + 10); g.lineTo(w / 2, y + 18); g.lineTo(0, y + 8); g.fill(); g.beginPath(); g.moveTo(w, y + 12); g.lineTo(w / 2, y + 22); g.lineTo(w / 2, y + 30); g.lineTo(w, y + 20); g.fill(); } });
function rad(r, b, p, x, y, z) { const g = gruppe(x, y, z, p); const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, b, 24, 1), [new THREE.MeshLambertMaterial({ map: stollenTex }), SCHW, SCHW]); t.rotation.z = Math.PI / 2; g.add(t); for (const s of [-1, 1]) { const f = zyl(r * .58, .04, FELGE, s * (b / 2 + .005), 0, 0, g, 16); f.rotation.z = Math.PI / 2; const n = zyl(r * .18, .08, DUNKEL, s * (b / 2 + .02), 0, 0, g, 8); n.rotation.z = Math.PI / 2; } return g; }

/* ---------- Traktor ---------- */
const TRAKTOR = gruppe(0, 0, 0, scene); TRAKTOR.rotation.order = 'YXZ';
const T_RAEDER = [];
{ const T = TRAKTOR;
  for (const s of [-1, 1]) T_RAEDER.push({ g: rad(.88, .56, T, s * .98, .88, 0), r: .88 });
  T.userData.lenk = [];
  for (const s of [-1, 1]) { const st = gruppe(s * .86, .55, -2.75, T); const w = rad(.55, .38, st, 0, 0, 0); T_RAEDER.push({ g: w, r: .55 }); T.userData.lenk.push(st); box(.5, .08, 1.1, LACK, 0, .62, 0, st); }
  box(.7, .45, 3.7, DUNKEL, 0, .78, -1.5, T); box(.85, .6, 2.1, mat(0x3a3d40), 0, 1.12, -2.3, T);
  box(1.0, .5, 2.25, LACK, 0, 1.5, -2.38, T); { const hg = new THREE.CylinderGeometry(.5, .5, 2.25, 18, 1, false, -Math.PI / 2, Math.PI); hg.rotateX(Math.PI / 2); const hb = new THREE.Mesh(hg, LACK); hb.scale.set(1, .52, 1); hb.position.set(0, 1.75, -2.38); T.add(hb); }
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) box(.02, .05, .55, SCHW, s * .505, 1.38 + i * .07, -3.0, T); box(.02, .03, 2.0, FELGE, s * .505, 1.7, -2.3, T); } box(.9, .62, .06, SCHW, 0, 1.47, -3.52, T);
  for (let i = 0; i < 5; i++) box(.8, .03, .07, METALL, 0, 1.25 + i * .1, -3.56, T);
  for (const s of [-1, 1]) { box(.18, .1, .04, new THREE.MeshBasicMaterial({ color: 0xfff6d0 }), s * .32, 1.75, -3.56, T); }
  box(.85, .55, .5, mat(0x3a3d40), 0, .95, -3.95, T); box(.9, .1, .55, LACK, 0, 1.28, -3.95, T);
  for (const s of [-1, 1]) { box(.62, .1, 1.9, LACK, s * .98, 1.93, 0, T); box(.62, .55, .08, LACK, s * .98, 1.6, -.95, T); box(.62, .55, .08, LACK, s * .98, 1.6, .95, T); box(.1, .1, .1, new THREE.MeshBasicMaterial({ color: 0xff3a2a }), s * .98, 2.0, .98, T); }
  zyl(.06, 1.7, SCHW, .38, 2.55, -1.42, T, 8); zyl(.075, .25, METALL, .38, 3.35, -1.42, T, 8);
  box(1.5, .45, 1.5, mat(0x3a3d40), 0, 1.06, -.42, T); for (const s of [-1, 1]) { box(.35, .05, .25, METALL, s * .62, .55, -.75, T); box(.35, .05, .25, METALL, s * .62, .9, -.75, T); }
  for (const s of [-1, 1]) { const u = box(.08, .08, .9, DUNKEL, s * .38, .5, .7, T); u.rotation.x = .2; } box(.06, .06, .8, DUNKEL, 0, 1.05, .6, T).rotation.x = -.35; box(.9, .12, .2, DUNKEL, 0, .7, 1.0, T);
}
/* ---------- Mähdrescher ---------- */
const DRESCHER = gruppe(0, 0, 0, scene); DRESCHER.rotation.order = 'YXZ';
const D_RAEDER = []; let haspel = null, tankFuellung = null, abtankRohr = null, schneidwerk = null;
{ const D = DRESCHER;
  for (const s of [-1, 1]) D_RAEDER.push({ g: rad(.95, .7, D, s * 1.55, .95, 0), r: .95 });
  D.userData.lenk = []; for (const s of [-1, 1]) { const st = gruppe(s * 1.28, .62, 3.8, D); D_RAEDER.push({ g: rad(.62, .42, st, 0, 0, 0), r: .62 }); D.userData.lenk.push(st); }
  box(2.0, .9, 6.2, DUNKEL, 0, 1.15, 2.4, D); box(2.7, 2.4, 6.3, LACK, 0, 2.55, 2.45, D); box(2.72, .25, 6.32, FELGE, 0, 2.0, 2.45, D);
  for (let i = 0; i < 6; i++) box(.05, 1.6, .5, DUNKEL, 1.36, 2.6, .6 + i * .9, D);
  box(2.6, 1.15, 2.9, LACK_HELL, 0, 4.3, 2.6, D); box(2.4, .1, 2.7, DUNKEL, 0, 3.78, 2.6, D);
  tankFuellung = box(2.3, 1, 2.5, mat(0xe0c060), 0, 3.85, 2.6, D); tankFuellung.scale.y = .01;
  box(1.7, 1.3, .7, DUNKEL, 0, 1.9, 5.9, D); box(1.5, .2, 1.2, LACK, 0, 1.3, 6.2, D).rotation.x = .4;
  box(1.7, 1.0, 1.9, LACK, 0, 1.95, -1.35, D); box(1.3, .9, 2.4, LACK, 0, 1.05, -2.35, D).rotation.x = .32;
  zyl(.08, 1.4, SCHW, .9, 5.3, 4.5, D, 8);
  for (let i = 0; i < 7; i++) box(.4, .04, .2, METALL, -1.1, .5 + i * .28, -.4, D);
  // Abtankrohr (eingeklappt längs am Tank, beim Abtanken nach links ausgeschwenkt)
  abtankRohr = gruppe(-1.25, 4.4, 4.1, D); { const r = zyl(.18, 5.2, LACK, 0, 0, 0, abtankRohr, 10); r.rotation.x = Math.PI / 2; r.position.z = -2.6; const k = zyl(.2, .5, DUNKEL, 0, -.2, -5.2, abtankRohr, 10); }
  // Schneidwerk 7,4 m mit Haspel
  schneidwerk = gruppe(0, 0, -3.65, D); const S = schneidwerk;
  box(7.4, .08, 1.5, METALL, 0, .34, 0, S); box(7.4, .95, .1, LACK, 0, .8, .75, S); box(7.4, .14, .22, DUNKEL, 0, 1.32, .72, S); box(7.4, .06, .1, METALL, 0, .3, -.76, S);
  for (const s of [-1, 1]) { box(.1, .75, 1.6, LACK, s * 3.7, .72, 0, S); const sp = new THREE.Mesh(new THREE.ConeGeometry(.12, .9, 6), LACK); sp.rotation.x = -Math.PI / 2; sp.position.set(s * 3.7, .45, -1.15); S.add(sp); }
  const sch = zyl(.28, 7.1, DUNKEL, 0, .62, .32, S, 12); sch.rotation.z = Math.PI / 2;
  for (let i = 0; i < 14; i++) { const fi = box(.05, .3, .5, METALL, -3.4 + i * .5, .62, .32, S); fi.rotation.x = .8; }
  haspel = gruppe(0, 1.4, -.25, S); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(7.1, .05, .06, mat(0xe2453b), 0, Math.sin(a) * .55, Math.cos(a) * .55, haspel); for (let k = 0; k < 12; k++) box(.02, .25, .02, METALL, -3.4 + k * .62, Math.sin(a) * .55 - .12, Math.cos(a) * .55, haspel); }
  for (const s of [-1, 1]) { const sch = zyl(.58, .04, DUNKEL, s * 3.55, 0, 0, haspel, 12); sch.rotation.z = Math.PI / 2; const arm = box(.08, .08, 1.8, LACK, s * 3.6, 1.45, .55, S); arm.rotation.x = -.25; }
}

/* ---------- Anbaugeräte (Ursprung = Anhängepunkt, Gerät liegt in +z hinter dem Traktor) ---------- */
const GERAETE = {
  grubber: { name: 'Grubber', op: 'grubbern', breite: 6, arbeitZ: 1.8, vMax: 13 / 3.6, farbe: '#c9372c', staub: 0x7a5a40 },
  kalk: { name: 'Kalkstreuer', op: 'kalken', breite: 15, arbeitZ: 6, vMax: 18 / 3.6, farbe: '#f4f2ec', fass: 3, preis: 48, verbrauch: .0008, staub: 0xf4f2ec },
  saat: { name: 'Sämaschine', op: 'saeen', breite: 6, arbeitZ: 2.4, vMax: 14 / 3.6, farbe: '#2a5d9a', fass: 1.2, preis: 560, verbrauch: .000075, staub: 0x8a6a50 },
};
const DRESCH = { name: 'Mähdrescher', op: 'ernten', breite: 7.4, arbeitZ: -4.35, vMax: 9 / 3.6, tank: 9, preis: 215 };
const PARKPLATZ = { grubber: { x: 14, z: 2 }, kalk: { x: 23, z: 2 }, saat: { x: 32, z: 2 } };
const ROT = mat(0xc9372c), BLAU = mat(0x2a5d9a), WEISS = new THREE.MeshPhongMaterial({ color: 0xf2f0ea, specular: 0x444444, shininess: 30 });
function dreiPunkt(g, farbe) { for (const s of [-1, 1]) { const a = box(.1, .1, .9, farbe, s * .35, .15, .45, g); a.rotation.y = -s * .25; } box(.08, .5, .08, farbe, 0, .45, .1, g); }
const geraetGruppen = {}; let kalkSpiegel = null, streuScheiben = [], saatSpiegel = null;
{ // Grubber: zwei Zinkenreihen, Nachläufer-Walze
  const g = new THREE.Group(); dreiPunkt(g, ROT);
  box(6, .14, .14, ROT, 0, .72, .95, g); box(6, .14, .14, ROT, 0, .72, 1.65, g); box(.14, .14, 1.4, ROT, 0, .72, 1.3, g); for (const s of [-1, 1]) box(.14, .14, 2.1, ROT, s * 2.95, .72, 1.6, g);
  for (let i = 0; i < 12; i++) { const x = -2.75 + i * .5, z = i % 2 ? .95 : 1.65; const zi = box(.05, .62, .08, ROT, x, .4, z, g); zi.rotation.x = .35; box(.12, .03, .22, METALL, x, .1, z - .18, g); }
  const w = zyl(.27, 5.8, DUNKEL, 0, .28, 2.45, g, 12); w.rotation.z = Math.PI / 2; for (let i = 0; i < 12; i++) { const r = zyl(.3, .04, METALL, -2.75 + i * .5, .28, 2.45, g, 12); r.rotation.z = Math.PI / 2; } for (const s of [-1, 1]) { const a = box(.1, .1, 1, ROT, s * 2.9, .55, 2.05, g); a.rotation.x = -.5; }
  const schild = box(.6, .3, .02, mat(0xffd21f), 0, .95, 1.66, g); geraetGruppen.grubber = g;
}
{ // Kalkstreuer: Trichter mit Düngekalk, zwei Streuscheiben
  const g = new THREE.Group(); dreiPunkt(g, DUNKEL);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.45, .45, 1.2, 4, 1, true), WEISS); tr.rotation.y = Math.PI / 4; tr.position.set(0, 1.45, 1.1); tr.material.side = THREE.DoubleSide; g.add(tr);
  box(2.06, .3, 2.06, WEISS, 0, 2.15, 1.1, g); box(2.1, .12, 2.1, mat(0x0460ad), 0, 2.0, 1.1, g);
  kalkSpiegel = box(1.9, .06, 1.9, mat(0xf8f6f0), 0, 2.1, 1.1, g);
  for (const [a, b] of [[-.8, .4], [.8, .4], [-.8, 1.8], [.8, 1.8]]) box(.08, .9, .08, DUNKEL, a, .75, b, g);
  for (const s of [-1, 1]) { const sch = gruppe(s * .38, .6, 1.85, g); zyl(.34, .03, METALL, 0, 0, 0, sch, 16); for (let i = 0; i < 4; i++) { const f = box(.3, .07, .02, DUNKEL, 0, .04, 0, sch); f.rotation.y = i * Math.PI / 2; f.position.set(Math.cos(i * Math.PI / 2) * .15, .04, -Math.sin(i * Math.PI / 2) * .15); } streuScheiben.push(sch); }
  const sc = panel(1.9, .55, 600); sc.g.fillStyle = '#0460ad'; sc.g.fillRect(0, 0, sc.w, sc.h); sc.g.fillStyle = '#fff'; sc.g.font = `40px ${PIXEL}`; sc.g.textAlign = 'center'; sc.g.fillText('SCHAEFER KALK', sc.w / 2, 70); sc.g.font = `40px ${TEXT}`; sc.g.fillText('Düngekalk', sc.w / 2, 140); sc.auf(); sc.m.material = new THREE.MeshLambertMaterial({ map: sc.t }); sc.m.position.set(0, 1.55, 1.83); sc.m.rotation.x = -.45; g.add(sc.m);
  geraetGruppen.kalk = g;
}
{ // Sämaschine 6 m: Saatkasten, Säschare, Spuranreißer
  const g = new THREE.Group(); dreiPunkt(g, BLAU);
  box(3, .9, 1.0, BLAU, 0, 1.45, 1.1, g); box(3.05, .08, 1.05, DUNKEL, 0, 1.92, 1.1, g); saatSpiegel = box(2.8, .05, .85, mat(0xc8a050), 0, 1.85, 1.1, g);
  box(6, .14, .16, BLAU, 0, .62, 1.9, g); box(6, .1, .1, DUNKEL, 0, .9, 1.6, g);
  for (let i = 0; i < 24; i++) { const x = -2.875 + i * .25; const s = zyl(.16, .03, METALL, x, .2, 2.05 + (i % 2) * .2, g, 12); s.rotation.z = Math.PI / 2; box(.03, .5, .03, SCHW, x, .55, 1.95, g); }
  for (const s of [-1, 1]) { box(.08, .08, .9, BLAU, s * 1.2, 1.0, .55, g); const arm = box(1.6, .06, .06, mat(0xe2453b), s * 3.7, .8, 1.9, g); arm.rotation.z = s * .6; }
  geraetGruppen.saat = g;
}
const HAKEN = gruppe(0, .5, .95, TRAKTOR);
for (const k in geraetGruppen) { const g = geraetGruppen[k]; zusammenfassen(g, new Set([...streuScheiben])); g.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); }

/* ---------- Fahrerkabine (wird zwischen Traktor und Mähdrescher umgesetzt) ---------- */
const KABINE = new THREE.Group();
const KAB_POS = { traktor: new THREE.Vector3(0, 1.3, -.42), drescher: new THREE.Vector3(0, 2.4, -1.42) };
const glas = new THREE.MeshLambertMaterial({ color: 0x9cc8e0, transparent: true, opacity: .12, depthWrite: false }); glas.userData.teilbar = true;
const strukturTex = (basis, staerke, linien) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = basis; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v < .5 ? `rgba(0,0,0,${staerke})` : `rgba(255,255,255,${staerke * .6})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } if (linien) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (let y = 0; y < h; y += linien) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } } }, [3, 3]);
const M_KUNST = new THREE.MeshLambertMaterial({ map: strukturTex('#3a3e42', .12) }), M_KUNST_H = new THREE.MeshLambertMaterial({ map: strukturTex('#8a8e90', .1) }), M_STOFF = new THREE.MeshLambertMaterial({ map: strukturTex('#2f4a36', .18, 16) }), M_MATTE = new THREE.MeshLambertMaterial({ map: strukturTex('#1a1b1c', .25, 10) }), M_LEDER = new THREE.MeshLambertMaterial({ map: strukturTex('#141516', .2) }), M_HIMMEL = new THREE.MeshLambertMaterial({ map: strukturTex('#c4c2bc', .06) });
for (const m of [M_KUNST, M_KUNST_H, M_STOFF, M_MATTE, M_LEDER, M_HIMMEL]) m.userData.teilbar = true;
{ const K = KABINE; const W = .85, V = -.85, H = .75;
  box(1.7, .1, 1.6, M_MATTE, 0, 0, -.05, K);
  box(1.78, .12, 1.68, LACK, 0, 2.1, -.05, K); box(1.62, .04, 1.5, M_HIMMEL, 0, 2.03, -.05, K); box(1.5, .06, .3, LACK, 0, 2.18, V - .15, K);
  for (const [x, z] of [[-W, V], [W, V], [-W, H], [W, H]]) box(.07, 2.05, .07, SCHW, x, 1.05, z, K);
  box(1.7, 1.95, .02, glas, 0, 1.05, V, K); box(1.7, 1.6, .02, glas, 0, 1.25, H, K); box(.02, 1.95, 1.6, glas, -W, 1.05, -.05, K); box(.02, 1.95, 1.6, glas, W, 1.05, -.05, K);
  box(1.7, .45, .05, M_KUNST_H, 0, .22, H - .02, K); box(.05, .35, 1.5, M_KUNST_H, -W + .03, .18, -.05, K); box(.05, .35, 1.5, M_KUNST_H, W - .03, .18, -.05, K);
  for (const x of [-.4, .4]) { const w = box(.02, .7, .015, 0x111111, x, .7, V - .02, K); w.rotation.z = x < 0 ? -1.1 : -1.25; }
  box(.6, .02, .26, M_KUNST_H, -.1, 1.93, V + .2, K).rotation.x = .25; box(.7, .14, .35, M_KUNST, .45, 1.96, V + .3, K); box(.18, .05, .12, 0x1d1d1b, .45, 1.88, V + .2, K); box(.05, .02, .02, 0x5cff8a, .4, 1.86, V + .27, K);
  for (const x of [-.55, .55]) zyl(.08, .08, 0xff9a20, x, 2.22, V + .1, K, 10);
}
const SITZ = gruppe(0, .1, .3, KABINE); box(.52, .13, .5, M_STOFF, 0, .42, 0, SITZ); box(.52, .72, .13, M_STOFF, 0, .85, .27, SITZ); box(.32, .18, .1, M_STOFF, 0, 1.3, .29, SITZ); zyl(.11, .3, 0x1d1d1b, 0, .18, 0, SITZ, 10); box(.12, .1, .55, M_KUNST, .34, .66, -.02, SITZ); box(.1, .08, .4, M_KUNST, -.34, .66, .02, SITZ);
const AUGE = new THREE.Vector3(0, 1.42, .14), AUGE_Y0 = 1.42;
function sitzhoeheSetzen() { const el = $('#sitzhoehe'); AUGE.y = AUGE_Y0 + (el ? +el.value : 0); }
const ARMATUR = gruppe(0, .8, -.62, KABINE); box(1.5, .3, .35, M_KUNST, 0, 0, 0, ARMATUR); ARMATUR.rotation.x = .3;
const LENKSAEULE = gruppe(0, .98, -.3, KABINE); LENKSAEULE.rotation.x = .9; zyl(.035, .5, 0x1d1d1b, 0, -.22, 0, LENKSAEULE, 8);
const kombi = panel(.2, .1, 400); kombi.m.position.set(0, -.08, -.06); kombi.m.rotation.x = -Math.PI / 2 - .25; LENKSAEULE.add(kombi.m);
const LENKRAD = gruppe(0, 0, 0, LENKSAEULE);
{ const kr = new THREE.Mesh(new THREE.TorusGeometry(.2, .022, 12, 40), M_LEDER); kr.rotation.x = Math.PI / 2; LENKRAD.add(kr); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 2, sp = box(.18, .02, .03, 0x3a3a3a, Math.cos(a) * .1, 0, Math.sin(a) * .1, LENKRAD); sp.rotation.y = -a; } zyl(.06, .05, 0x1d1d1b, 0, .02, 0, LENKRAD, 16); zyl(.035, .052, 0x2f7d32, 0, .03, 0, LENKRAD, 16); const kn = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), mat(0xe2453b)); kn.position.set(.2, .03, 0); LENKRAD.add(kn); }
// Fahrhebel rechts auf der Armlehne
const HEBEL_DREH = gruppe(.42, .78, .06, KABINE); box(.13, .1, .32, M_KUNST, 0, -.05, 0, HEBEL_DREH);
const HEBEL = gruppe(0, 0, 0, HEBEL_DREH); zyl(.016, .2, 0x9aa4aa, 0, .1, 0, HEBEL, 8); const hebelKnauf = new THREE.Mesh(new THREE.SphereGeometry(.042, 12, 8), mat(0x2f7d32)); hebelKnauf.scale.set(1, 1.3, 1); hebelKnauf.position.y = .22; HEBEL.add(hebelKnauf);
// Terminal rechts vorn (Karte, Füllstand, Auftrag)
const terminal = panel(.34, .255, 680); terminal.m.position.set(.56, 1.2, -.5); terminal.m.rotation.set(-.15, -.62, 0); KABINE.add(terminal.m); { const r = box(.37, .285, .03, 0x111111, 0, 0, -.017, terminal.m); r.material = new THREE.MeshBasicMaterial({ color: 0x111111 }); zyl(.015, .35, 0x1d1d1b, .56, 1.0, -.48, KABINE, 6); }
const funk = panel(.6, .11, 900); funk.m.position.set(0, 1.86, -.78); funk.m.rotation.x = .2; KABINE.add(funk.m);
// Taster links und rechts neben dem Lenkrad
const TASTER = [];
const KONSOLE = [-1, 1].map(s => { const g = gruppe(s * .5, .96, -.34, KABINE); g.rotation.set(.55, -s * .35, 0); box(.46, .05, .17, 0x3c4046, 0, -.035, 0, g); box(.05, .45, .05, 0x2a2c30, 0, -.27, .02, g); return g; });
function taster(name, text, farbe, seite, x) { const t = gruppe(x, 0, 0, KONSOLE[seite]); const k = box(.095, .035, .12, farbe, 0, 0, 0, t); const p = panel(.095, .12, 200); p.g.fillStyle = '#1d1d1b'; p.g.font = `${text.length > 3 ? 28 : text.length > 2 ? 38 : 70}px ${PIXEL}`; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; p.g.fillText(text, 100, 128); p.auf(); p.m.rotation.x = -Math.PI / 2; p.m.position.set(0, .018, 0); k.add(p.m); TASTER.push({ name, k, t, farbe }); return k; }
taster('V', 'V', 0x3cc46a, 0, -.165); taster('R', 'R', 0xe2453b, 0, -.055); taster('LICHT', 'LICHT', 0xf0f0e0, 0, .055); taster('SITZ', 'SITZ', 0x8a9096, 0, .165);
taster('ARBEIT', 'ARBEIT', 0xffd21f, 1, -.165); taster('STOPP', 'STOPP', 0xff7a5a, 1, -.055); taster('HUPE', 'HUPE', 0x70ceec, 1, .055); taster('MENU', 'MENÜ', 0xffffff, 1, .165);
const rig = gruppe(0, 0, 0, KABINE); rig.add(kamera);
function sitzEinstellen() { if (renderer.xr.isPresenting) { const k = kamera.position; rig.position.set(AUGE.x - k.x, AUGE.y - k.y, AUGE.z - k.z); } else { rig.position.set(0, 0, 0); kamera.position.copy(AUGE); } }
zusammenfassen(KABINE, new Set([LENKSAEULE, HEBEL_DREH, ...KONSOLE, rig, terminal.m, funk.m])); zusammenfassen(LENKRAD); zusammenfassen(LENKSAEULE, new Set([LENKRAD, kombi.m])); for (const K of KONSOLE) zusammenfassen(K, new Set(TASTER.map(t => t.t)));
for (const q of [TRAKTOR, DRESCHER]) q.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
