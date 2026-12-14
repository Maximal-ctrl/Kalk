/* =========================================================================
   SPS-Editor: Funktionsplan (FUP) mit Live-Signalfluss, Anlagen-Simulation,
   Bausteinhilfe, Tipp-Knopf und automatischem Testlauf mit Schrittprotokoll
   ========================================================================= */
import { THREE, scene, kamera, renderer, blick, gruppe, box, zyl, mat, F, tween, panel, knopfMalen, klick, entklick, Ton, toast, aufgabe, animiere, warte, bis, CSS, PIXEL, TEXT, funken, Quests, zeit } from './kern.js';
import { sag } from './figuren.js';

const BLOCK = {
  UND: { z: '&', e: 2, info: 'UND (&): Ausgang ist nur 1, wenn ALLE Eingänge 1 sind.', tab: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 1]] },
  ODER: { z: '≥1', e: 2, info: 'ODER (≥1): Ausgang ist 1, sobald MINDESTENS EIN Eingang 1 ist.', tab: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]] },
  NICHT: { z: '1', e: 1, neg: true, info: 'NICHT: dreht das Signal um. Aus 1 wird 0, aus 0 wird 1.', tab: [[0, 1], [1, 0]] },
  DRAHT: { z: '=', e: 1, info: 'DRAHT (=): reicht das Signal einfach durch.', tab: [[0, 0], [1, 1]] }
};
const f = (art, a, b) => !art ? 0 : art === 'UND' ? +(a && b) : art === 'ODER' ? +(a || b) : art === 'NICHT' ? +!a : art === 'DRAHT' ? +!!a : 0;

/* Pfad-Helfer: Liste von Punkten */
const P = (...p) => p;

const LEVEL = [
  {
    titel: 'LEVEL 1 · START UND NICHT STOP', halten: true, kurz: 'Motor M1 läuft, solange START gedrückt ist UND STOP NICHT gedrückt ist. Tipp die Taster an, um sie zu halten oder loszulassen.',
    ein: [{ id: 'start', name: 'START', adr: 'I0.0', y: 280 }, { id: 'stop', name: 'STOP', adr: 'I0.1', y: 410 }],
    aus: [{ id: 'q0', name: 'MOTOR M1', adr: 'Q0.0', y: 330 }],
    slots: { a: { x: 400, y: 410, ein: [410] }, b: { x: 700, y: 330, ein: [310, 350] } },
    rechne(v, I) { const W = {}; W.a = f(v.a, I.stop); W.b = f(v.b, I.start, W.a); return { W, Q: { q0: W.b } }; },
    linien: (I, W) => [[P([240, 280], [620, 280], [620, 310], [700, 310]), I.start], [P([240, 410], [400, 410]), I.stop], [P([510, 410], [660, 410], [660, 350], [700, 350]), W.a], [P([810, 330], [960, 330]), W.b]],
    tests: [{ I: { start: 0, stop: 0 }, soll: { q0: 0 }, txt: 'nichts' }, { I: { start: 1, stop: 0 }, soll: { q0: 1 }, txt: 'START' }, { I: { start: 1, stop: 1 }, soll: { q0: 0 }, txt: 'START+STOP' }, { I: { start: 0, stop: 1 }, soll: { q0: 0 }, txt: 'STOP' }],
    loesung: { a: 'NICHT', b: 'UND' }, sim: 'motor'
  },
  {
    titel: 'LEVEL 2 · SELBSTHALTUNG', kurz: 'START nur kurz antippen: Der Motor soll weiterlaufen, bis STOP kommt. Der Ausgang wird zurückgeführt!',
    ein: [{ id: 'start', name: 'START', adr: 'I0.0', y: 250 }, { id: 'stop', name: 'STOP', adr: 'I0.1', y: 420 }],
    aus: [{ id: 'q0', name: 'MOTOR M1', adr: 'Q0.0', y: 330 }],
    slots: { c: { x: 420, y: 230, ein: [210, 250] }, a: { x: 420, y: 420, ein: [420] }, b: { x: 720, y: 330, ein: [310, 350] } },
    rechne(v, I, Q) { const W = {}; W.c = f(v.c, Q.q0, I.start); W.a = f(v.a, I.stop); W.b = f(v.b, W.c, W.a); return { W, Q: { q0: W.b } }; },
    linien: (I, W, Q) => [[P([240, 250], [420, 250]), I.start], [P([900, 330], [900, 160], [390, 160], [390, 210], [420, 210]), Q.q0], [P([240, 420], [420, 420]), I.stop], [P([530, 230], [640, 230], [640, 310], [720, 310]), W.c], [P([530, 420], [660, 420], [660, 350], [720, 350]), W.a], [P([830, 330], [960, 330]), W.b]],
    tests: [{ I: { start: 1, stop: 0 }, soll: { q0: 1 }, txt: 'START tippen' }, { I: { start: 0, stop: 0 }, soll: { q0: 1 }, txt: 'loslassen' }, { I: { start: 0, stop: 1 }, soll: { q0: 0 }, txt: 'STOP' }, { I: { start: 0, stop: 0 }, soll: { q0: 0 }, txt: 'loslassen' }, { I: { start: 1, stop: 1 }, soll: { q0: 0 }, txt: 'beide' }],
    loesung: { c: 'ODER', a: 'NICHT', b: 'UND' }, sim: 'motor'
  },
  {
    titel: 'LEVEL 3 · BAND MIT LICHTSCHRANKE', kurz: 'Das Band bringt Kisten. Erreicht eine Kiste die Lichtschranke B1, stoppt das Band und Lampe H1 leuchtet.',
    ein: [{ id: 'start', name: 'START', adr: 'I0.0', y: 215 }, { id: 'stop', name: 'STOP', adr: 'I0.1', y: 300 }, { id: 'b1', name: 'B1 LICHT', adr: 'I0.2', y: 430, sensor: true }],
    aus: [{ id: 'q0', name: 'BAND', adr: 'Q0.0', y: 330 }, { id: 'h1', name: 'LAMPE H1', adr: 'Q0.1', y: 470 }],
    slots: { c: { x: 360, y: 195, ein: [180, 215] }, a: { x: 360, y: 300, ein: [300], fest: 'NICHT' }, b: { x: 560, y: 245, ein: [230, 265], fest: 'UND' }, d: { x: 560, y: 430, ein: [430] }, e: { x: 760, y: 330, ein: [310, 350] }, h: { x: 760, y: 470, ein: [470] } },
    rechne(v, I, Q) { const W = {}; W.c = f(v.c, Q.q0, I.start); W.a = f(v.a, I.stop); W.b = f(v.b, W.c, W.a); W.d = f(v.d, I.b1); W.e = f(v.e, W.b, W.d); W.h = f(v.h, I.b1); return { W, Q: { q0: W.e, h1: W.h } }; },
    linien: (I, W, Q) => [[P([900, 330], [900, 150], [330, 150], [330, 180], [360, 180]), Q.q0], [P([240, 215], [360, 215]), I.start], [P([240, 300], [360, 300]), I.stop], [P([240, 430], [560, 430]), I.b1], [P([480, 430], [480, 470], [760, 470]), I.b1],
      [P([470, 195], [520, 195], [520, 230], [560, 230]), W.c], [P([470, 300], [520, 300], [520, 265], [560, 265]), W.a], [P([670, 245], [720, 245], [720, 310], [760, 310]), W.b], [P([670, 430], [720, 430], [720, 350], [760, 350]), W.d], [P([870, 330], [960, 330]), W.e], [P([870, 470], [960, 470]), W.h]],
    tests: [{ I: { start: 1, stop: 0, b1: 0 }, soll: { q0: 1, h1: 0 }, txt: 'START' }, { I: { start: 0, stop: 0, b1: 0 }, soll: { q0: 1, h1: 0 }, txt: 'läuft' }, { I: { start: 0, stop: 0, b1: 1 }, soll: { q0: 0, h1: 1 }, txt: 'Kiste da' }, { I: { start: 0, stop: 0, b1: 0 }, soll: { q0: 0, h1: 0 }, txt: 'Kiste weg' }, { I: { start: 1, stop: 0, b1: 0 }, soll: { q0: 1, h1: 0 }, txt: 'START' }, { I: { start: 0, stop: 1, b1: 0 }, soll: { q0: 0, h1: 0 }, txt: 'STOP' }],
    loesung: { c: 'ODER', d: 'NICHT', e: 'UND', h: 'DRAHT' }, sim: 'band'
  }
];

export async function spsEditor(sprecher, motorSetzen, fehlerPlus, ioSetzen = () => {}, ort = { x: 0, z: -.3 }) {
  // Programmierwagen mit Industrie-Panel-PC, per Kabel an die SPS angeschlossen
  const wagen = gruppe(ort.x + 1.4, 0, ort.z, scene);
  box(.84, .035, .5, 0x3a4048, 0, .72, 0, wagen); box(.8, .02, .46, 0x5a6066, 0, .2, 0, wagen);
  for (const [x, z] of [[-.38, -.2], [.38, -.2], [-.38, .2], [.38, .2]]) { box(.035, .72, .035, 0x9aa4aa, x, .36, z, wagen); const r = zyl(.035, .03, 0x1d1d1b, x, .035, z, wagen, 10); r.rotation.z = Math.PI / 2; }
  box(.06, .24, .06, 0x2a2c30, 0, .86, -.12, wagen);
  const bildschirm = gruppe(0, 1.0, -.05, wagen); bildschirm.rotation.x = -.32;
  box(.78, .57, .035, 0x1d1d1b, 0, 0, -.022, bildschirm); box(.1, .02, .02, 0x3cc46a, .3, -.27, .0, bildschirm);
  const tastatur = box(.5, .015, .17, 0x2a2c30, 0, .745, .14, wagen); tastatur.rotation.x = .05;
  const kabelKurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-.3, .75, -.2), new THREE.Vector3(-.5, .3, -.3), new THREE.Vector3(-.45, .2, -.6), new THREE.Vector3(-.2, 1.0, -.75)]);
  const kabel = new THREE.Mesh(new THREE.TubeGeometry(kabelKurve, 24, .006, 6), mat(0x0d8a5a)); wagen.add(kabel);
  const p = panel(.72, .51, 1200); p.mesh.position.z = .0; bildschirm.add(p.mesh); Quests.zeigen(false);
  Ton.t(300, .3, 'sine', .04, 200); await tween(.9, k => { wagen.position.x = ort.x + 1.4 * (1 - k); });
  // Am Bildschirm: Blick auf den Monitor, etwas heranzoomen
  const fovAlt = kamera.fov, amPC = !renderer.xr.isPresenting;
  if (amPC) { const yA = blick.yaw, pA = blick.pitch; tween(.6, k => { kamera.fov = fovAlt + (52 - fovAlt) * k; kamera.updateProjectionMatrix(); blick.yaw = yA * (1 - k); blick.pitch = pA + (-.3 - pA) * k; }); }
  klick(p.mesh, null, null, { poke: true });
  const { g, w, h } = p;
  let lv = 0, v = {}, palette = null, Q = {}, I = {}, puls = {}, halt = {}, meldung = '', meldFarbe = CSS.gelb, test = null, geloest = false, tippGenutzt = 0;
  // Simulation Level 3
  const sim = { kisten: [{ x: 0 }], wegT: 0, neuT: 0, fallen: 0, dreh: 0 };
  function levelStart() {
    const L = LEVEL[lv]; v = {}; for (const [id, s] of Object.entries(L.slots)) if (s.fest) v[id] = s.fest;
    Q = Object.fromEntries(L.aus.map(a => [a.id, 0])); I = Object.fromEntries(L.ein.map(e => [e.id, 0])); puls = {}; halt = {}; palette = null; test = null; geloest = false; meldung = ''; sim.kisten = [{ x: 0 }]; sim.wegT = 0; sim.fallen = 0;
  }
  levelStart();
  window.__sps = { get v() { return v; }, get lv() { return lv; }, get test() { return test; }, setzeLv(n) { lv = n; } };

  const linie = (pts, an) => {
    g.lineCap = 'square'; g.strokeStyle = '#000'; g.lineWidth = 12; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    g.strokeStyle = an ? '#3cff7a' : '#4a5864'; g.lineWidth = 7; g.stroke();
    if (an) { g.strokeStyle = '#d8ffe4'; g.lineWidth = 3; g.setLineDash([10, 22]); g.lineDashOffset = -zeit() * 90; g.stroke(); g.setLineDash([]); }
  };
  function malen() {
    const L = LEVEL[lv];
    const { W } = L.rechne(v, I, Q);
    // Hintergrund mit Raster
    g.fillStyle = '#0b1a26'; g.fillRect(0, 0, w, h); g.strokeStyle = '#112a3e'; g.lineWidth = 1;
    for (let x = 0; x < w; x += 30) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x, 520); g.stroke(); } for (let y = 64; y < 520; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // Kopfzeile
    g.fillStyle = '#0d8a5a'; g.fillRect(0, 0, w, 64); g.fillStyle = '#fff'; g.font = `23px ${PIXEL}`; g.fillText('SPS A1 · FUP', 20, 42);
    g.fillStyle = '#c9ffe0'; g.font = `19px ${PIXEL}`; g.fillText(L.titel, 300, 42);
    for (let i = 0; i < 3; i++) { g.fillStyle = i < lv ? CSS.gelb : i === lv ? '#fff' : '#2c6a50'; g.fillRect(w - 110 + i * 32, 24, 22, 22); }
    g.fillStyle = '#dfe8ee'; g.font = `27px ${TEXT}`; zeilen(L.kurz, w - 40).slice(0, 2).forEach((z, i) => g.fillText(z, 20, 96 + i * 28));
    p.knoepfe = [];
    // Leitungen zuerst
    for (const [pts, an] of L.linien(I, W, Q)) linie(pts, an);
    // Eingänge
    for (const e of L.ein) {
      const an = !!I[e.id], x = 24, y = e.y - 36;
      if (e.sensor) { g.fillStyle = '#000'; g.fillRect(x - 4, y - 4, 218, 80); g.fillStyle = an ? '#ff9a3c' : '#26313a'; g.fillRect(x, y, 210, 72); g.fillStyle = an ? '#1d1d1b' : '#9aa6b0'; g.font = `17px ${PIXEL}`; g.fillText(e.name, x + 12, y + 30); g.font = `15px ${PIXEL}`; g.fillText('SENSOR · ' + (an ? '1' : '0'), x + 12, y + 56); }
      else { knopfMalen(g, x, y, 210, 72, '', an ? 'gruen' : 'grau', 14); g.fillStyle = an ? '#fff' : '#1d1d1b'; g.font = `19px ${PIXEL}`; g.fillText(e.name, x + 14, y + 32); g.font = `15px ${PIXEL}`; g.fillText(e.adr + ' · ' + (an ? '1' : '0'), x + 14, y + 56);
        p.knoepfe.push({ x, y, w: 210, h: 72, aktion: () => { if (test) return; if (L.halten) halt[e.id] = !halt[e.id]; else puls[e.id] = .9; Ton.einrasten(); } }); }
    }
    // Bausteine / Slots
    for (const [id, s] of Object.entries(L.slots)) {
      const art = v[id], an = !!W[id], x = s.x, y = s.y - 48, bw = 110, bh = 96;
      g.fillStyle = '#000'; g.fillRect(x - 4, y - 4, bw + 8, bh + 8);
      if (!art) { g.fillStyle = palette ? '#24445e' : '#1c3346'; g.fillRect(x, y, bw, bh); g.strokeStyle = CSS.gelb; g.setLineDash([8, 6]); g.lineWidth = 3; g.strokeRect(x + 6, y + 6, bw - 12, bh - 12); g.setLineDash([]); g.fillStyle = CSS.gelb; g.font = `22px ${PIXEL}`; g.textAlign = 'center'; g.fillText('?', x + bw / 2, y + 60); g.textAlign = 'left'; }
      else {
        g.fillStyle = s.fest ? '#c8ccd0' : '#f4f2ec'; g.fillRect(x, y, bw, bh); g.fillStyle = an ? '#3cff7a' : '#8a96a0'; g.fillRect(x, y, bw, 8);
        g.fillStyle = '#1d1d1b'; g.font = `28px ${PIXEL}`; g.textAlign = 'center'; g.fillText(BLOCK[art].z, x + bw / 2, y + 64); g.textAlign = 'left';
        if (BLOCK[art].neg) { g.beginPath(); g.arc(x + bw + 2, s.y, 9, 0, 7); g.fillStyle = '#f4f2ec'; g.fill(); g.strokeStyle = '#000'; g.lineWidth = 3; g.stroke(); }
        g.font = `17px ${PIXEL}`; g.fillStyle = '#5a6066'; g.fillText(s.fest ? 'FEST' : art, x + 6, y + bh - 8);
      }
      if (!s.fest) p.knoepfe.push({ x, y, w: bw, h: bh, aktion: () => slotTippen(id, s) });
    }
    // Ausgänge
    for (const a of L.aus) {
      const an = !!Q[a.id], x = 960, y = a.y - 44;
      g.fillStyle = '#000'; g.fillRect(x - 4, y - 4, 222, 96); g.fillStyle = an ? '#3cff7a' : '#33424e'; g.fillRect(x, y, 214, 88);
      g.fillStyle = an ? '#0b1a26' : '#9aa6b0'; g.font = `17px ${PIXEL}`; g.fillText(a.adr, x + 12, y + 28); g.fillText(a.name, x + 12, y + 56); g.font = `15px ${PIXEL}`; g.fillText(an ? 'AN' : 'AUS', x + 12, y + 78);
    }
    // Simulationsstreifen
    simMalen(L);
    // Palette + Info
    g.fillStyle = '#0f2232'; g.fillRect(0, 676, w, h - 676);
    Object.entries(BLOCK).forEach(([n, b], i) => { const x = 18 + i * 150, y = 690; knopfMalen(g, x, y, 136, 76, '', palette === n ? 'gelb' : 'blau', 14); g.fillStyle = palette === n ? '#1d1d1b' : '#fff'; g.font = `26px ${PIXEL}`; g.textAlign = 'center'; g.fillText(b.z, x + 68, y + 40); g.font = `17px ${PIXEL}`; g.fillText(n, x + 68, y + 64); g.textAlign = 'left';
      p.knoepfe.push({ x, y, w: 136, h: 76, aktion: () => { palette = palette === n ? null : n; meldung = ''; } }); });
    // Info zum gewählten Baustein mit Wahrheitstabelle
    const ix = 18, iy = 780;
    g.fillStyle = '#9fc6dc'; g.font = `22px ${TEXT}`;
    if (meldung) { g.fillStyle = meldFarbe; g.fillRect(ix - 6, iy - 2, 610, 62); g.fillStyle = '#000'; g.font = `22px ${TEXT}`; zeilen(meldung, 590).slice(0, 2).forEach((z, i) => g.fillText(z, ix, iy + 24 + i * 24)); }
    else if (palette) { zeilen(BLOCK[palette].info, 420).slice(0, 2).forEach((z, i) => g.fillText(z, ix, iy + 22 + i * 24)); const tab = BLOCK[palette].tab; g.font = `15px ${PIXEL}`; tab.forEach((r, k) => { g.fillStyle = r[r.length - 1] ? '#3cff7a' : '#6a7884'; g.fillText(r.slice(0, -1).join(' ') + ' → ' + r[r.length - 1], 450 + (k % 2) * 82, iy + 20 + Math.floor(k / 2) * 22); }); }
    else zeilen('Erst einen Baustein oben wählen, dann ein gelbes ? antippen.', 600).forEach((z, i) => g.fillText(z, ix, iy + 22 + i * 24));
    knopfMalen(g, 640, 690, 170, 76, 'TIPP', 'cyan', 19); p.knoepfe.push({ x: 640, y: 690, w: 170, h: 76, aktion: () => tipp() });
    knopfMalen(g, 830, 690, 350, 150, test ? 'TEST LÄUFT …' : 'PRÜFEN ▶', test ? 'grau' : 'gruen', 24); p.knoepfe.push({ x: 830, y: 690, w: 350, h: 150, aktion: () => { if (!test) testStarten(); } });
    knopfMalen(g, 640, 776, 170, 64, 'LEEREN', 'grau', 16); p.knoepfe.push({ x: 640, y: 776, w: 170, h: 64, aktion: () => { if (test) return; for (const [id, s] of Object.entries(L.slots)) if (!s.fest) delete v[id]; Ton.klick(); } });
    p.auf();
  }
  function zeilen(t, max) { const out = []; let z = ''; for (const wort of t.split(' ')) { const n = z ? z + ' ' + wort : wort; if (g.measureText(n).width > max && z) { out.push(z); z = wort; } else z = n; } if (z) out.push(z); return out; }

  function simMalen(L) {
    const y0 = 530, hh = 140; g.fillStyle = '#081420'; g.fillRect(0, y0, w, hh); g.strokeStyle = '#1d3a52'; g.lineWidth = 2; g.strokeRect(1, y0, w - 2, hh);
    g.fillStyle = '#5a7a90'; g.font = `15px ${PIXEL}`; g.fillText(test ? 'TESTLAUF' : 'ANLAGE · LIVE', 14, y0 + 22);
    if (test && test.laden > 0) { g.fillStyle = '#ffd21f'; g.font = `19px ${PIXEL}`; g.fillText('PROGRAMM WIRD IN DIE SPS GELADEN …', 40, y0 + 62); g.fillStyle = '#000'; g.fillRect(40, y0 + 84, w - 80, 26); g.fillStyle = '#3cff7a'; g.fillRect(44, y0 + 88, (w - 88) * (1 - test.laden / 1.2), 18); g.fillStyle = '#9aa6b0'; g.font = `15px ${PIXEL}`; g.fillText('CPU: STOP', w - 200, y0 + 62); return; }
    if (test) {
      L.tests.forEach((t, i) => { const x = 14 + i * 196, y = y0 + 36, erg = test.erg[i];
        g.fillStyle = erg == null ? (i === test.i ? '#24445e' : '#17283a') : erg ? '#1f6a3a' : '#7a2a24'; g.fillRect(x, y, 186, 92);
        g.fillStyle = '#fff'; g.font = `22px ${TEXT}`; g.fillText(`${i + 1}. ${t.txt}`.slice(0, 16), x + 8, y + 22);
        g.font = `20px ${TEXT}`; g.fillStyle = '#cfe0ea'; g.fillText(Object.entries(t.soll).map(([k, s]) => `${k.toUpperCase()}=${s}`).join(' '), x + 8, y + 52);
        g.font = `22px ${PIXEL}`; g.fillStyle = '#fff'; if (erg != null) g.fillText(erg ? '✓' : '✗', x + 150, y + 80); });
      return;
    }
    if (L.sim === 'motor') {
      const cx = 160, cy = y0 + 78; sim.dreh += (Q.q0 ? .35 : 0);
      g.fillStyle = '#2a5a9a'; g.fillRect(cx - 70, cy - 40, 140, 80); g.fillStyle = '#1d3a6a'; for (let i = 0; i < 6; i++) g.fillRect(cx - 66 + i * 23, cy - 40, 10, 80);
      g.save(); g.translate(cx + 110, cy); g.rotate(sim.dreh); g.fillStyle = CSS.gelb; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillRect(-6, 0, 12, 40); } g.restore();
      g.fillStyle = Q.q0 ? '#3cff7a' : '#9aa6b0'; g.font = `19px ${PIXEL}`; g.fillText(Q.q0 ? 'LÜFTER M1 LÄUFT' : 'LÜFTER M1 STEHT', 340, cy + 6);
      g.fillStyle = '#9fc6dc'; g.font = `22px ${TEXT}`; g.fillText('Tipp links auf START und STOP, um Dein Programm auszuprobieren.', 340, cy + 40);
    } else {
      const bx = 60, bw = 760, by = y0 + 96;
      g.fillStyle = '#2a2c2e'; g.fillRect(bx, by, bw, 14); g.fillStyle = '#4a5058'; for (let x = 0; x < bw; x += 24) g.fillRect(bx + ((x + (sim.dreh * 40) % 24) % bw), by + 4, 10, 6);
      g.fillStyle = '#0460ad'; g.fillRect(bx, by + 14, bw, 8);
      // Lichtschranke
      const lx = bx + bw - 60; g.fillStyle = '#5a6066'; g.fillRect(lx - 6, by - 70, 12, 70); g.fillRect(lx - 6, by + 22, 12, 20);
      g.strokeStyle = I.b1 ? '#ff5a4a' : 'rgba(255,90,74,.35)'; g.lineWidth = 3; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(lx, by - 66); g.lineTo(lx, by); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#ff9a3c'; g.font = `15px ${PIXEL}`; g.fillText('B1', lx + 12, by - 50);
      for (const k of sim.kisten) { const x = bx + k.x * (bw - 40); g.fillStyle = '#c89a62'; g.fillRect(x, by - 44 + (k.fall || 0), 44, 44); g.strokeStyle = '#7a5a32'; g.lineWidth = 3; g.strokeRect(x, by - 44 + (k.fall || 0), 44, 44); g.beginPath(); g.moveTo(x, by - 22 + (k.fall || 0)); g.lineTo(x + 44, by - 22 + (k.fall || 0)); g.stroke(); }
      // Lampe H1
      g.beginPath(); g.arc(930, y0 + 70, 26, 0, 7); g.fillStyle = Q.h1 ? '#ffd21f' : '#3a3f44'; g.fill(); if (Q.h1) { g.fillStyle = 'rgba(255,210,31,.25)'; g.beginPath(); g.arc(930, y0 + 70, 44, 0, 7); g.fill(); }
      g.fillStyle = '#9aa6b0'; g.font = `15px ${PIXEL}`; g.fillText('H1', 970, y0 + 76); g.fillText(sim.fallen ? `${sim.fallen}× RUNTERGEFALLEN` : 'BAND ' + (Q.q0 ? 'LÄUFT' : 'STEHT'), 1010, y0 + 76);
    }
  }
  function slotTippen(id, s) {
    if (test) return;
    if (!palette) { if (v[id]) { delete v[id]; Ton.klick(); meldung = 'Baustein entfernt.'; meldFarbe = CSS.cyan; } else { meldung = 'Wähl zuerst unten einen Baustein aus.'; meldFarbe = CSS.gelb; Ton.fehler(); } return; }
    const b = BLOCK[palette];
    if (b.e !== s.ein.length) { Ton.fehler(); meldFarbe = CSS.gelb; meldung = s.ein.length === 2 ? `Hier kommen ZWEI Signale an. ${palette} hat nur einen Eingang: Nimm UND oder ODER.` : `Hier kommt nur EIN Signal an. ${palette} braucht zwei: Nimm NICHT oder DRAHT.`; return; }
    v[id] = palette; meldung = ''; Ton.einrasten();
  }
  function tipp() {
    if (test) return; const L = LEVEL[lv];
    const falsch = Object.entries(L.loesung).find(([id, b]) => v[id] !== b); if (!falsch) { meldung = 'Alles richtig gesetzt! Drück auf PRÜFEN.'; meldFarbe = '#3cff7a'; return; }
    v[falsch[0]] = falsch[1]; tippGenutzt++; fehlerPlus(); Ton.t(700, .1); meldung = `Tipp: Im markierten Feld gehört ${falsch[1]} hin.`; meldFarbe = CSS.cyan;
  }
  function testStarten() {
    const L = LEVEL[lv]; const leer = Object.keys(L.slots).filter(id => !v[id]);
    if (leer.length) { meldung = `Noch ${leer.length} leere${leer.length > 1 ? '' : 's'} Feld${leer.length > 1 ? 'er' : ''}. Erst alle ? füllen!`; meldFarbe = CSS.gelb; Ton.fehler(); return; }
    test = { i: 0, t: 0, erg: [], laden: 1.2, Q: Object.fromEntries(L.aus.map(a => [a.id, 0])) }; meldung = ''; Ton.t(500, .08); for (const k of [0, 1, 2]) setTimeout(() => Ton.t(700 + k * 200, .05), 300 + k * 300);
  }
  let malT = 0;
  const stop = animiere(dt => {
    const L = LEVEL[lv];
    if (test && test.laden > 0) { test.laden -= dt; Q = Object.fromEntries(L.aus.map(a => [a.id, 0])); }
    else if (test) {
      test.t += dt;
      if (test.t > .75) { test.t = 0; const t = L.tests[test.i];
        I = { ...t.I }; for (let k = 0; k < 3; k++) test.Q = L.rechne(v, I, test.Q).Q; Q = { ...test.Q };
        const ok = Object.entries(t.soll).every(([k, s]) => Q[k] === s); test.erg[test.i] = ok; Ton.t(ok ? 1200 : 300, .09, ok ? 'triangle' : 'square', .05);
        test.i++;
        if (!ok || test.i >= L.tests.length) { const alle = ok && test.erg.every(Boolean); setTimeout(() => testEnde(alle, test && test.erg.findIndex(e => !e)), 900); test.i = Math.min(test.i, L.tests.length - 1); test.t = -99; }
      }
    } else {
      for (const e of L.ein) if (!e.sensor) { if (L.halten) I[e.id] = halt[e.id] ? 1 : 0; else if (puls[e.id] > 0) { puls[e.id] -= dt; I[e.id] = 1; } else I[e.id] = 0; }
      if (L.sim === 'band') {
        sim.dreh += Q.q0 ? dt * 3 : 0;
        for (const k of sim.kisten) { if (k.fall) { k.fall += dt * 160; continue; } if (Q.q0) k.x += dt * .14; if (k.x > 1.02) k.fall = 1; }
        const ende = sim.kisten.find(k => !k.fall && k.x > .86 && k.x < 1.02); I.b1 = ende ? 1 : 0;
        if (sim.kisten.some(k => k.fall > 90)) { sim.kisten = sim.kisten.filter(k => !(k.fall > 90)); sim.fallen++; Ton.t(120, .3, 'square', .08); meldung = 'Oje, die Kiste ist runtergefallen! Das Band hat an der Lichtschranke nicht angehalten.'; meldFarbe = CSS.gelb; }
        if (ende && !Q.q0) { sim.wegT += dt; if (sim.wegT > 2) { sim.kisten = sim.kisten.filter(k => k !== ende); sim.wegT = 0; } } else sim.wegT = 0;
        if (!sim.kisten.some(k => !k.fall && k.x < .3)) { sim.neuT += dt; if (sim.neuT > .8) { sim.kisten.push({ x: 0 }); sim.neuT = 0; } }
      }
      Q = L.rechne(v, I, Q).Q;
    }
    motorSetzen(!!Q.q0); ioSetzen(I, Q, !(test && test.laden > 0));
    if ((malT -= dt) < 0) { malT = 1 / 15; malen(); }
  });
  async function testEnde(ok, fehlerIndex) {
    const L = LEVEL[lv];
    if (ok) { geloest = true; Ton.quest(); funken(p.mesh.getWorldPosition(new THREE.Vector3()), 50, { farbe: [.3, 1, .5], kraft: .8 }); toast('PROGRAMM LÄUFT!', `${L.titel.split('·')[0].trim()} geschafft`, CSS.gruen); return; }
    fehlerPlus(); Ton.fehler(); const t = L.tests[fehlerIndex] || L.tests[0];
    meldung = `Schritt ${fehlerIndex + 1} (${t.txt}) falsch: Soll ${Object.entries(t.soll).map(([k, s]) => k.toUpperCase() + '=' + s).join(', ')}. Schau Dir die grünen Leitungen an!`; meldFarbe = '#ff9a8a';
    test = null; Q = Object.fromEntries(L.aus.map(a => [a.id, 0]));
  }
  // Ablauf über die drei Level
  const intro = [
    'Das ist Funktionsplan, kurz FUP. Links die Taster, rechts der Motor. Grün heißt Signal 1. Setz die passenden Bausteine in die gelben Felder.',
    'Level 2: Selbsthaltung! Der Motor-Ausgang wird oben zurückgeführt. So merkt sich die SPS, dass der Motor laufen soll.',
    'Letztes Level, wie im echten Werk: Ein Band mit Lichtschranke. Kommt eine Kiste an, muss das Band sofort stoppen, sonst fällt sie runter!'
  ];
  const startLv = +(new URLSearchParams(location.search).get('lv') || 0);
  for (lv = startLv; lv < LEVEL.length; lv++) {
    levelStart();
    aufgabe(null);
    sag(sprecher, intro[lv], { geste: 'erklaeren', dauer: 7 });
    await bis(() => geloest);
    await warte(1.6);
    if (lv < LEVEL.length - 1) toast('NÄCHSTES LEVEL', LEVEL[lv + 1].titel, CSS.cyan);
  }
  stop(); entklick(p.mesh); Quests.zeigen(true); ioSetzen({}, { q0: 1 }, true);
  if (amPC) tween(.6, k => { kamera.fov = 52 + (fovAlt - 52) * k; kamera.updateProjectionMatrix(); blick.pitch = -.3 + .18 * k; });
  await tween(.9, k => { wagen.position.x = ort.x + 1.4 * k; }); wagen.removeFromParent();
  return { tipps: tippGenutzt };
}
