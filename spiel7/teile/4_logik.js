
/* =========================================================================
   SPIELZUSTAND, FAHRPHYSIK, ARBEITEN, HOF-STATIONEN, HELFER, AUFTRÄGE
   ========================================================================= */
const SP = { geld: 2500, auftrag: 0, verkauft: 0, verkaufStart: 0, zeit: 0, woche: 1, ernte: 0, meldT: 0, aktiv: false, tipps: {} };
const STAND = { traktor: { x: 23, z: -32, psi: Math.PI }, drescher: { x: 36.5, z: -30.5, psi: Math.PI } };
const F = { x: STAND.traktor.x, z: STAND.traktor.z, psi: Math.PI, v: 0, lenk: 0, hebel: 0, richtung: 1, fz: 'traktor', geraet: 'grubber', arbeit: false, hub: 1, kalk: 0, saat: 0, tank: 0, pitch: 0, roll: 0, y: 0, hupe: 0, abtanken: false, drehzahl: 800 };
let lenkradWinkel = 0, SCHUETTELN = 1;
const FZ_DATEN = { traktor: { L: 2.75, zb: -2.75, tA: .98, tB: .86, vMax: 40 / 3.6, vR: 12 / 3.6, acc: 2.0, lenkMax: .62, punkte: [[-1.25, .9], [1.25, .9], [-1.25, -1.6], [1.25, -1.6], [-.6, -4.15], [.6, -4.15], [0, -4.2]] },
  drescher: { L: 3.8, zb: 3.8, tA: 1.55, tB: 1.28, vMax: 25 / 3.6, vR: 8 / 3.6, acc: 1.3, lenkMax: .58, punkte: [[-1.75, -.6], [1.75, -.6], [-1.75, 6.2], [1.75, 6.2], [-3.75, -4.5], [3.75, -4.5], [0, -4.6], [-3.75, -3.0], [3.75, -3.0]] } };
const werkzeug = () => F.fz === 'drescher' ? DRESCH : F.geraet ? GERAETE[F.geraet] : null;
const euro = v => Math.round(v).toLocaleString('de-DE') + ' €';
const kmh = v => Math.round(Math.abs(v) * 3.6);
const lokalZuWelt = (x, z, psi, lx, lz) => { const s = Math.sin(psi), c = Math.cos(psi); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
function amHof(x = F.x, z = F.z) { return x > HOF.x0 - 12 && x < HOF.x1 + 12 && z > HOF.z0 - 12 && z < HOF.z1 + 12; }
const inZone = (Z, x = F.x, z = F.z) => (x - Z.x) ** 2 + (z - Z.z) ** 2 < Z.r * Z.r;

/* ---------- Meldungen ---------- */
let funkText = '', funkFarbe = '#ffd21f';
function meldung(text, farbe = '#ffd21f', dauer = 7) {
  funkText = text; funkFarbe = farbe; SP.meldT = dauer; const g = funk.g; g.clearRect(0, 0, funk.w, funk.h); g.fillStyle = 'rgba(8,24,14,.88)'; g.fillRect(0, 0, funk.w, funk.h); g.strokeStyle = farbe; g.lineWidth = 6; g.strokeRect(3, 3, funk.w - 6, funk.h - 6);
  g.fillStyle = farbe; g.font = `34px ${TEXT}`; g.textAlign = 'center'; const z = zeilen(g, text, funk.w - 40).slice(0, 3); z.forEach((l, i) => g.fillText(l, funk.w / 2, funk.h / 2 + 12 + (i - (z.length - 1) / 2) * 36)); funk.auf();
  const pc = $('#pcInfo'); if (pc) { pc.textContent = text; pc.style.color = farbe; }
}
function tipp(k, text) { if (SP.tipps[k]) return; SP.tipps[k] = 1; meldung(text, '#9fe8ff', 9); }
let hinweisT = 0; function hinweis(text) { if (SP.zeit - hinweisT < 4) return; hinweisT = SP.zeit; meldung(text, '#ffb08a', 5); }

/* ---------- Fahrphysik ---------- */
const DYN = []; // bewegliche Hindernisse: abgestellter Zweitwagen, Helfer
function dynBlockiert(x, z) { for (const K of DYN) if (K && (x - K.x) ** 2 + (z - K.z) ** 2 < K.r * K.r) return true; return false; }
function kollidiert(x, z, psi) { const D = FZ_DATEN[F.fz]; for (const [lx, lz] of D.punkte) { const [px, pz] = lokalZuWelt(x, z, psi, lx, lz); if (blockiert(px, pz) || dynBlockiert(px, pz)) return true; } return false; }
let stossT = 0;
function physik(dt) {
  const D = FZ_DATEN[F.fz], W = werkzeug(), arbeitet = F.arbeit && W;
  let vMax = F.richtung > 0 ? D.vMax : D.vR; if (arbeitet) vMax = Math.min(vMax, W.vMax);
  if (F.abtanken) vMax = 0;
  const ziel = F.hebel > 0 ? F.hebel * vMax * F.richtung : 0;
  let a;
  if (F.hebel < -.05) a = -Math.sign(F.v) * Math.min(Math.abs(F.v) / dt, 6.5 * -F.hebel);
  else { const d = ziel - F.v, schneller = Math.abs(ziel) > Math.abs(F.v) && (Math.sign(ziel) === Math.sign(F.v) || Math.abs(F.v) < .05); a = klemm(d / dt, -(schneller ? D.acc : 3.2), schneller ? D.acc : 3.2); }
  if (Math.abs(F.v) > .1 || Math.abs(ziel) > .1) a += -9.81 * Math.sin(F.pitch) * .18 * Math.sign(F.v || ziel);
  F.v += a * dt; if (Math.abs(F.v) < .01 && Math.abs(ziel) < .01) F.v = 0;
  F.lenk = klemm(lenkradWinkel / (Math.PI * 1.25), -1, 1) * D.lenkMax;
  const alt = { x: F.x, z: F.z, psi: F.psi }, warBlockiert = kollidiert(F.x, F.z, F.psi);
  F.psi += F.v * Math.tan(F.lenk) / D.L * dt; F.x += -Math.sin(F.psi) * F.v * dt; F.z += -Math.cos(F.psi) * F.v * dt;
  if (Math.abs(F.x) > GRENZE || Math.abs(F.z) > GRENZE) { Object.assign(F, alt); F.v = 0; F.hebel = Math.min(F.hebel, 0); hinweis('Hier endet Dein Land. Dreh um!'); return; }
  if (!warBlockiert && kollidiert(F.x, F.z, F.psi)) { Object.assign(F, alt); if (Math.abs(F.v) > 1.5 && SP.zeit - stossT > 1) { stossT = SP.zeit; tonStoss(Math.abs(F.v)); F.ruck = Math.min(1, Math.abs(F.v) / 5); } F.v = 0; F.hebel = Math.min(F.hebel, 0); hinweis('Rums! Da ist etwas im Weg. Zurücksetzen (R) und vorbei lenken.'); }
}
function buckel(x, z) { const c = zelleBei(x, z); let a = .03; if (aufWeg(x, z)) a = .012; if (c) a = c.f.zu[c.i] === GEGRUBBERT ? .11 : .06; return (rausch(x * 1.4, z * 1.4) - .5) * a + (rausch(x * .35 + 9, z * .35) - .5) * a * 1.5; }
function federung(dt, t) {
  const D = FZ_DATEN[F.fz], h = (lx, lz) => { const [x, z] = lokalZuWelt(F.x, F.z, F.psi, lx, lz); return hoehe(x, z) + buckel(x, z) * SCHUETTELN; };
  const aL = h(-D.tA, 0), aR = h(D.tA, 0), bL = h(-D.tB, D.zb), bR = h(D.tB, D.zb), hA = (aL + aR) / 2, hB = (bL + bR) / 2;
  const pz = Math.atan((hB - hA) / -D.zb), rz = Math.atan(((aR + bR) - (aL + bL)) / 2 / (D.tA + D.tB)), k = Math.min(1, dt * 12);
  F.pitch += (pz - F.pitch) * k; F.roll += (rz - F.roll) * k; F.y += (hA - F.y) * Math.min(1, dt * 18); if (Math.abs(hA - F.y) > 2) F.y = hA;
  F.ruck = Math.max(0, (F.ruck || 0) - dt * 2);
  const vib = (.0025 + Math.min(.006, Math.abs(F.v) * .0012)) * SCHUETTELN, root = F.fz === 'traktor' ? TRAKTOR : DRESCHER;
  root.position.set(F.x, F.y + Math.sin(t * 37) * vib + Math.sin(t * 23) * vib * .6, F.z); root.rotation.set(F.pitch + Math.sin(t * 9) * (F.ruck || 0) * .03, F.psi, F.roll);
  // Räder drehen, Lenkung zeigen
  const R = F.fz === 'traktor' ? T_RAEDER : D_RAEDER; for (const r of R) r.g.rotation.x -= F.v / r.r * dt;
  for (const st of root.userData.lenk) st.rotation.y = F.fz === 'traktor' ? F.lenk : -F.lenk;
}
function standSetzen(root, s, art) { const D = FZ_DATEN[art], h = (lx, lz) => { const [x, z] = lokalZuWelt(s.x, s.z, s.psi, lx, lz); return hoehe(x, z); }; const hA = (h(-D.tA, 0) + h(D.tA, 0)) / 2, hB = (h(-D.tB, D.zb) + h(D.tB, D.zb)) / 2; root.position.set(s.x, hA, s.z); root.rotation.set(Math.atan((hB - hA) / -D.zb), s.psi, 0); }
function zweitwagenHindernis() { const art = F.fz === 'traktor' ? 'drescher' : 'traktor', s = STAND[art]; const pts = art === 'drescher' ? [[0, -3.6, 3.7], [0, 2.4, 2.6]] : [[0, -1.6, 2.2]]; DYN[0] = null; DYN[1] = null; pts.forEach(([lx, lz, r], i) => { const [x, z] = lokalZuWelt(s.x, s.z, s.psi, lx, lz); DYN[i] = { x, z, r }; }); }

/* ---------- Geräte und Fahrzeugwechsel ---------- */
const PARK_IDX = { grubber: 3, kalk: 5, saat: 7 };
function geraetParken(k) { const g = geraetGruppen[k], p = PARKPLATZ[k]; scene.add(g); g.position.set(p.x, hoehe(p.x, p.z) + .05, p.z - 1.2); g.rotation.set(0, Math.PI, 0); DYN[PARK_IDX[k]] = { x: p.x - 1.6, z: p.z - 2.4, r: 1.6 }; DYN[PARK_IDX[k] + 1] = { x: p.x + 1.6, z: p.z - 2.4, r: 1.6 }; }
function geraetAnhaengen(k) { for (const q of Object.keys(geraetGruppen)) if (q !== k && geraetGruppen[q].parent === HAKEN) geraetParken(q); if (k) { const g = geraetGruppen[k]; HAKEN.add(g); DYN[PARK_IDX[k]] = DYN[PARK_IDX[k] + 1] = null; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); } F.geraet = k; F.arbeit = false; }
function auffuellen(k, still) {
  const G = GERAETE[k]; if (!G.fass) return true; const feld = k === 'kalk' ? 'kalk' : 'saat', fehlt = G.fass - F[feld]; if (fehlt < .01) return true;
  const kosten = fehlt * G.preis; if (SP.geld < kosten) { const geht = Math.max(0, SP.geld / G.preis); F[feld] += geht; SP.geld -= geht * G.preis; if (!still) meldung(`Nicht genug Geld für eine volle Füllung. Ernte und verkauf erst Weizen!`, '#ffb08a'); return false; }
  F[feld] = G.fass; SP.geld -= kosten; if (!still) meldung(`${G.name} aufgefüllt: ${G.fass} t ${k === 'kalk' ? 'Düngekalk' : 'Saatgut'} für ${euro(kosten)}.`, '#c9e04a'); return true;
}
function geraetWaehlen(k) {
  if (F.fz !== 'traktor') fahrzeugWechseln(true);
  geraetAnhaengen(k); halleGemeldet = true; const G = GERAETE[k]; ton(500, .15, 'square', .05); rauschStoss(.3, .3, 900);
  if (G.fass) auffuellen(k, true);
  meldung(`${G.name} angehängt (${G.breite} m breit). ${k === 'kalk' ? `Trichter: ${F.kalk.toFixed(1)} t Düngekalk.` : k === 'saat' ? `Saatkasten: ${F.saat.toFixed(2)} t Weizen.` : ''} Aufs Feld fahren und ARBEIT drücken.`, '#c9e04a', 9);
}
function fahrzeugWechseln(still) {
  STAND[F.fz] = { x: F.x, z: F.z, psi: F.psi }; standSetzen(F.fz === 'traktor' ? TRAKTOR : DRESCHER, STAND[F.fz], F.fz);
  F.fz = F.fz === 'traktor' ? 'drescher' : 'traktor'; const s = STAND[F.fz]; Object.assign(F, { x: s.x, z: s.z, psi: s.psi, v: 0, hebel: 0, arbeit: false, hub: 1, abtanken: false }); F.y = hoehe(F.x, F.z);
  const root = F.fz === 'traktor' ? TRAKTOR : DRESCHER; root.add(KABINE); KABINE.position.copy(KAB_POS[F.fz]); zweitwagenHindernis(); federung(1, 0); vorhang(1); halleGemeldet = true;
  if (!still) meldung(F.fz === 'drescher' ? 'Du sitzt im Mähdrescher. Schneidwerk 7,4 m. Achtung: Er lenkt mit den Hinterrädern! ARBEIT = Schneidwerk runter.' : `Du sitzt im Traktor. Gerät: ${F.geraet ? GERAETE[F.geraet].name : 'keins'}.`, '#c9e04a', 9);
}
function zumHof() { const s = { traktor: { x: 23, z: -32, psi: Math.PI }, drescher: { x: 36.5, z: -30.5, psi: Math.PI } }[F.fz]; const anderer = STAND[F.fz === 'traktor' ? 'drescher' : 'traktor']; if (Math.hypot(anderer.x - s.x, anderer.z - s.z) < 7) { s.x = 2; s.z = 15; s.psi = Math.PI; } Object.assign(F, { x: s.x, z: s.z, psi: s.psi, v: 0, hebel: 0, arbeit: false, hub: 1 }); F.y = hoehe(F.x, F.z); vorhang(1.2); halleGemeldet = true; meldung('Zurück am Hof.', '#c9e04a'); }
function arbeitUmschalten() {
  const W = werkzeug(); if (!W) { meldung('Kein Gerät angehängt. In der Gerätehalle eins holen.'); return; }
  if (!F.arbeit) {
    if (W === GERAETE.kalk && F.kalk <= .001) { meldung('Der Kalkstreuer ist leer. Fahr zum Kalksilo am Hof!', '#ffb08a'); return; }
    if (W === GERAETE.saat && F.saat <= .0001) { meldung('Kein Saatgut mehr. In der Gerätehalle auffüllen!', '#ffb08a'); return; }
    if (W === DRESCH && F.tank >= DRESCH.tank - .01) { meldung('Der Korntank ist voll! Ab zur Getreide-Annahme.', '#ffb08a'); return; }
    F.arbeit = true; ton(300, .25, 'sawtooth', .05, 500); meldung(`${W.name} ${W === DRESCH ? 'eingeschaltet' : 'abgesenkt und an'}. Höchstens ${Math.round(W.vMax * 3.6)} km/h beim Arbeiten.`, '#c9e04a', 5);
  } else { F.arbeit = false; ton(500, .25, 'sawtooth', .05, 300); meldung(`${W.name} ${W === DRESCH ? 'aus' : 'angehoben'}.`, '#ffd21f', 3); }
}

/* ---------- Arbeiten auf dem Feld ---------- */
let arbeitAktiv = 0;
function arbeitTick(dt) {
  const W = werkzeug(); arbeitAktiv = Math.max(0, arbeitAktiv - dt);
  F.hub += klemm((F.arbeit ? 0 : 1) - F.hub, -dt * 1.6, dt * 1.6);
  if (F.fz === 'traktor') { HAKEN.position.y = .5 + F.hub * .45; HAKEN.rotation.x = -F.hub * .06; }
  else schneidwerk.position.y = F.hub * .5;
  if (!W || !F.arbeit || F.hub > .2 || F.v < .25) return;
  const lz = W === DRESCH ? W.arbeitZ : .95 + W.arbeitZ, n = Math.ceil(W.breite), getroffen = new Set(); let neu = 0, ernte = 0, zuFrueh = 0, stoppel = 0;
  for (let k = 0; k < n; k++) { const lx = -W.breite / 2 + (k + .5) * W.breite / n; for (const dz of W === GERAETE.kalk ? [-2, 0, 2] : [0]) { const [x, z] = lokalZuWelt(F.x, F.z, F.psi, lx, lz + dz), c = zelleBei(x, z); if (!c) continue; const key = c.f.i * 1e5 + c.i; if (getroffen.has(key)) continue; getroffen.add(key);
    const s = c.f.zu[c.i]; if (W.op === 'ernten' && s === GESAET) zuFrueh++; if (W.op === 'saeen' && s === STOPPEL) stoppel++;
    const r = bearbeiten(c.f, c.i, W.op); if (r) { neu++; if (W.op === 'ernten') ernte += r; } } }
  if (getroffen.size) arbeitAktiv = .3;
  if (W.op === 'kalken' && neu) { F.kalk -= neu * W.verbrauch; if (F.kalk <= 0) { F.kalk = 0; F.arbeit = false; meldung('Kalkstreuer leer! Fahr zum Kalksilo am Hof (mit dem Kalkstreuer reinfahren und anhalten).', '#ffb08a', 9); } }
  if (W.op === 'saeen' && neu) { F.saat -= neu * W.verbrauch; if (F.saat <= 0) { F.saat = 0; F.arbeit = false; meldung('Saatgut alle! In der Gerätehalle die Sämaschine neu wählen = auffüllen.', '#ffb08a', 9); } }
  if (W.op === 'ernten' && ernte) { F.tank += ernte; SP.ernte += ernte; if (F.tank >= DRESCH.tank) { F.tank = DRESCH.tank; F.arbeit = false; meldung('Korntank voll (9 t)! Fahr zur Getreide-Annahme am Hof und halte dort an.', '#ffb08a', 10); } }
  if (zuFrueh && !neu) hinweis('Der Weizen ist noch nicht reif. Warte oder spul im MENÜ die Zeit vor.');
  if (stoppel && !neu) hinweis('Hier liegen noch Stoppeln. Erst grubbern, dann säen!');
  if (neu) { if (W.op === 'kalken') tipp('kalk', 'Düngekalk hebt den pH-Wert: Saurer Boden wird besser, die Pflanzen nehmen mehr Nährstoffe auf. Mehr Ertrag!'); if (W.op === 'grubbern') tipp('grub', 'Der Grubber lockert den Boden und arbeitet die Stoppeln ein. Danach kalken und säen.'); }
  // Partikel
  if (getroffen.size && W.op === 'kalken') for (let i = 0; i < 6; i++) { const [x, z] = lokalZuWelt(F.x, F.z, F.psi, (Math.random() - .5) * 2, 2.9); const a = Math.random() * Math.PI - Math.PI / 2 + F.psi, sp = 5 + Math.random() * 5; partikel(x, F.y + .9, z, Math.sin(a) * sp * (Math.random() < .5 ? 1 : -1) * .5 - Math.sin(F.psi) * -2, 1 + Math.random(), Math.cos(F.psi) * 3 + (Math.random() - .5) * 3, 0xf6f4ee, 1.6 + Math.random()); }
  else if (getroffen.size && Math.random() < .7) { const [x, z] = lokalZuWelt(F.x, F.z, F.psi, (Math.random() - .5) * W.breite, W === DRESCH ? 6.4 : lz + .6); partikel(x, F.y + (W === DRESCH ? 1.6 : .3), z, (Math.random() - .5), .6 + Math.random(), (Math.random() - .5), W === DRESCH ? 0xd8c070 : W.staub, 1.8); }
}

/* ---------- Hof-Stationen ---------- */
let halleGemeldet = true, annahmeErl = 0;
function stationenTick(dt) {
  const still = Math.abs(F.v) < .4;
  if (inZone(ZONEN.halle)) { if (still && !halleGemeldet && !menuOffen()) { halleGemeldet = true; halleMenu(); } } else halleGemeldet = false;
  // Getreide verkaufen
  if (F.fz === 'drescher' && F.tank > 0 && inZone(ZONEN.annahme) && still) {
    if (!F.abtanken) { F.abtanken = true; F.arbeit = false; annahmeErl = 0; meldung('Abtanken … Der Weizen läuft in die Annahme.', '#c9e04a'); }
    const t = Math.min(F.tank, dt * 1.5), erl = t * DRESCH.preis; F.tank -= t; SP.geld += erl; SP.verkauft += t; annahmeErl += erl; if (Math.random() < .8) partikel(-29 + Math.random(), HOF_Y + 1.5, 13 + Math.random(), 0, -1, 0, 0xe0c060, .9);
    if (F.tank <= 1e-4) { F.tank = 0; F.abtanken = false; meldung(`Verkauft! +${euro(annahmeErl)} (Preis: ${DRESCH.preis} €/t). Kontostand: ${euro(SP.geld)}`, '#c9e04a', 9); ton(1200, .1, 'sine', .08); ton(1600, .15, 'sine', .06); speichern(); }
  } else if (F.abtanken) { F.abtanken = false; if (annahmeErl > 0) meldung(`Abtanken unterbrochen. +${euro(annahmeErl)}`, '#c9e04a'); }
  if (abtankRohr) abtankRohr.rotation.y += klemm((F.abtanken && F.fz === 'drescher' ? -Math.PI / 2 : 0) - abtankRohr.rotation.y, -dt, dt);
  // Kalk nachfüllen
  if (F.fz === 'traktor' && F.geraet === 'kalk' && inZone(ZONEN.kalk) && still && F.kalk < GERAETE.kalk.fass - .01) {
    const t = Math.min(GERAETE.kalk.fass - F.kalk, dt * .8), k = t * GERAETE.kalk.preis; if (SP.geld >= k) { F.kalk += t; SP.geld -= k; if (Math.random() < .6) partikel(36 + (Math.random() - .5), HOF_Y + 3.5, 20 + (Math.random() - .5), 0, -2, 0, 0xf6f4ee, 1.2); if (F.kalk >= GERAETE.kalk.fass - .01) meldung('Kalkstreuer voll: 3 t Düngekalk von Schaefer Kalk. Ab aufs Feld!', '#c9e04a'); } else hinweis('Nicht genug Geld für Düngekalk.');
  }
}

/* ---------- Helfer: arbeitet ein Feld in Bahnen ab ---------- */
const HELFER = { an: false, f: null, op: null, bahn: 0, pos: 0, dir: 1, x: 0, z: 0, psi: 0, lohn: 0, erloes: 0, pause: false, modelle: {} };
function helferModelle() {
  const t = TRAKTOR.clone(true); { const k = gruppe(0, 1.3, -.42, t); box(1.7, .12, 1.65, LACK, 0, 2.1, -.05, k); for (const [x, z] of [[-.85, -.85], [.85, -.85], [-.85, .75], [.85, .75]]) box(.07, 2.05, .07, SCHW, x, 1.05, z, k); box(1.68, 1.9, 1.55, new THREE.MeshLambertMaterial({ color: 0x8fb8d0, transparent: true, opacity: .35 }), 0, 1.05, -.05, k); box(.4, .5, .3, mat(0xe8b894), 0, 1.6, .15, k); }
  const dr = DRESCHER.clone(true); { const k = gruppe(0, 2.4, -1.42, dr); box(1.7, .12, 1.65, LACK, 0, 2.1, -.05, k); box(1.68, 1.9, 1.55, new THREE.MeshLambertMaterial({ color: 0x8fb8d0, transparent: true, opacity: .35 }), 0, 1.05, -.05, k); }
  const hk = t.children[TRAKTOR.children.indexOf(HAKEN)]; for (const c of [...hk.children]) hk.remove(c);
  HELFER.modelle = { traktor: t, drescher: dr, haken: hk, grubber: geraetGruppen.grubber.clone(true), saat: geraetGruppen.saat.clone(true) };
  for (const m of [t, dr]) { m.visible = false; scene.add(m); }
}
function helferStart(f) {
  const op = naechsteArbeit(f); if (!op) { meldung(`${f.name}: Gerade gibt es nichts zu tun – der Weizen wächst noch.`, '#ffb08a'); return; }
  if (feldBei(F.x, F.z) === f) { meldung('Du bist selbst gerade auf diesem Feld. Such Dir für den Helfer ein anderes aus.', '#ffb08a'); return; }
  Object.assign(HELFER, { an: true, f, op, bahn: 0, pos: 0, dir: 1, lohn: 0, erloes: 0, pause: false });
  const M = HELFER.modelle; for (const k of ['traktor', 'drescher']) M[k].visible = false; const art = op === 'ernten' ? 'drescher' : 'traktor'; M[art].visible = true; for (const c of [...M.haken.children]) M.haken.remove(c); if (op === 'grubbern') M.haken.add(M.grubber); if (op === 'saeen') M.haken.add(M.saat); HELFER.art = art;
  meldung(`Helfer gestartet: ${f.name} ${{ grubbern: 'grubbern', saeen: 'säen', ernten: 'ernten' }[op]}. Lohn: 20 € pro Minute${op === 'saeen' ? ' plus Saatgut' : ''}${op === 'ernten' ? ', der Weizen wird direkt verkauft' : ''}.`, '#c9e04a', 9);
}
function helferStopp(grund) { if (!HELFER.an) return; HELFER.an = false; HELFER.modelle.traktor.visible = HELFER.modelle.drescher.visible = false; DYN[2] = null; meldung(`${grund || 'Helfer beendet.'} Lohn: ${euro(HELFER.lohn)}${HELFER.erloes ? `, Weizen verkauft: +${euro(HELFER.erloes)}` : ''}.`, '#c9e04a', 9); speichern(); }
function helferTick(dt) {
  if (!HELFER.an) return; const H = HELFER, f = H.f, breite = 3, v = H.op === 'ernten' ? 2.6 : 3.6;
  H.x = f.x0 + (Math.min(H.bahn * breite, f.cols - 1) + Math.min(breite, f.cols - H.bahn * breite) / 2) * ZELLE; H.z = H.dir > 0 ? f.z0 + H.pos : f.z1 - H.pos; H.psi = H.dir > 0 ? Math.PI : 0;
  H.pause = Math.hypot(F.x - H.x, F.z - H.z) < 9; if (!H.pause) { H.pos += v * dt; H.lohn += dt * 20 / 60; SP.geld -= dt * 20 / 60; }
  const r = klemm(Math.floor((H.z - f.z0) / ZELLE), 0, f.rows - 1);
  for (let c = H.bahn * breite; c < Math.min(f.cols, H.bahn * breite + breite); c++) { const i = r * f.cols + c, t = bearbeiten(f, i, H.op); if (t) { if (H.op === 'saeen') SP.geld -= GERAETE.saat.verbrauch * GERAETE.saat.preis; if (H.op === 'ernten') { const e = t * DRESCH.preis; SP.geld += e; H.erloes += e; SP.verkauft += t; SP.ernte += t; } } }
  if (H.pos >= f.rows * ZELLE) { H.pos = 0; H.dir *= -1; H.bahn++; if (H.bahn * breite >= f.cols) { helferStopp(`Helfer fertig mit ${f.name}!`); return; } }
  const m = H.modelle[H.art], D = FZ_DATEN[H.art]; m.position.set(H.x, hoehe(H.x, H.z), H.z); m.rotation.set(0, H.psi, 0); const [ox, oz] = lokalZuWelt(H.x, H.z, H.psi, 0, H.art === 'drescher' ? 1 : -1.5); DYN[2] = { x: ox, z: oz, r: H.art === 'drescher' ? 4 : 3 };
  if (Math.random() < .3) { const [x, z] = lokalZuWelt(H.x, H.z, H.psi, (Math.random() - .5) * 5, H.art === 'drescher' ? 6 : 3); partikel(x, hoehe(x, z) + .5, z, 0, .7, 0, H.art === 'drescher' ? 0xd8c070 : 0x7a5a40, 1.6); }
}

/* ---------- Aufträge ---------- */
const F1 = FELDER[0], st = f => feldStat(f);
const AUFTRAEGE = [
  { text: 'Fahr aus der Halle zu Feld 1 (gleich östlich vom Hof). Auf dem Feld ARBEIT drücken und den Boden grubbern.', ziel: () => feldMitte(F1), fertig: () => st(F1).stoppel < .08 },
  { text: 'Klasse! Fahr in die Gerätehalle und nimm den Kalkstreuer (Menü kommt beim Anhalten in der Halle).', ziel: () => ZONEN.halle, fertig: () => F.fz === 'traktor' && F.geraet === 'kalk' },
  { text: 'Streu Düngekalk von Schaefer Kalk auf Feld 1. Gekalkter Boden bringt mehr Ertrag. Leer? Zum Kalksilo am Hof.', ziel: () => feldMitte(F1), fertig: () => st(F1).kalk > .85 },
  { text: 'Hol in der Gerätehalle die Sämaschine.', ziel: () => ZONEN.halle, fertig: () => F.fz === 'traktor' && F.geraet === 'saat' },
  { text: 'Säe Weizen auf Feld 1.', ziel: () => feldMitte(F1), fertig: () => st(F1).gesaet + st(F1).reif > .9 },
  { text: 'Der Weizen wächst! Warte, oder spul im MENÜ die Zeit vor. Tipp: Feld 2 (Langer Acker, westlich) ist schon erntereif!', ziel: () => null, fertig: () => st(F1).reif > .85 },
  { text: 'Erntezeit! MENÜ → FAHRZEUG WECHSELN, dann mit dem Mähdrescher Feld 1 ernten.', ziel: () => feldMitte(F1), fertig: () => st(F1).reif < .08 && st(F1).gesaet < .08 && SP.ernte > 1 },
  { text: 'Fahr mit dem Mähdrescher zur Getreide-Annahme am Hof (bei den Silos) und halte an. So verkaufst Du den Weizen.', ziel: () => ZONEN.annahme, start: () => { SP.verkaufStart = SP.verkauft; }, fertig: () => SP.verkauft > SP.verkaufStart + .5 && F.tank < .01 },
  { text: 'Geschafft, Du bist Landwirt/-in! Jetzt alle 4 Felder bewirtschaften. Ziel: 10.000 € auf dem Konto. Helfer gibt es im MENÜ.', ziel: () => null, fertig: () => SP.geld >= 10000 },
  { text: 'Stark! Nächstes Ziel: 25.000 €. Kalk nicht vergessen – ungekalkte Felder bringen viel weniger.', ziel: () => null, fertig: () => SP.geld >= 25000 },
  { text: 'Profi! Ziel: 50.000 €.', ziel: () => null, fertig: () => SP.geld >= 50000 },
  { text: 'Unglaublich, 50.000 €! Du hast den Hof im Griff. Spiel einfach weiter.', ziel: () => null, fertig: () => false },
];
let auftragT = 0;
function auftragTick(dt) {
  auftragT -= dt; if (auftragT > 0) return; auftragT = .5;
  const A = AUFTRAEGE[SP.auftrag]; if (A && A.fertig()) { SP.auftrag = Math.min(AUFTRAEGE.length - 1, SP.auftrag + 1); const N = AUFTRAEGE[SP.auftrag]; if (N.start) N.start(); ton(880, .12, 'sine', .08); setTimeout(() => ton(1320, .18, 'sine', .07), 120); meldung('✔ ' + N.text, '#c9e04a', 14); speichern(); }
  const z = AUFTRAEGE[SP.auftrag].ziel(); markierung.visible = !!z && Math.hypot(F.x - z.x, F.z - z.z) > 12; if (z) markierung.position.set(z.x, hoehe(z.x, z.z), z.z);
}
const markierung = gruppe(0, 0, 0, scene); { const k = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 4), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: .9, fog: false })); k.rotation.x = Math.PI; k.position.y = 14; markierung.add(k); markierung.userData.pfeil = k; const s = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: .35, fog: false })); s.position.y = 6; markierung.add(s); }

/* ---------- Zeit vorspulen ---------- */
function zeitVorspulen() {
  vorhang(2.2); SP.woche++; const vorher = FELDER.map(f => feldStat(f).reif); wachsTick(0, .5); for (const f of FELDER) { f.statDirty = true; f.cropDirty = true; }
  const reif = FELDER.filter((f, i) => feldStat(f).reif > .5 && vorher[i] <= .5).map(f => f.name);
  meldung(`Eine Woche später (Woche ${SP.woche}). ${reif.length ? reif.join(', ') + ' ist jetzt erntereif!' : 'Der Weizen ist gewachsen.'}`, '#c9e04a', 9); speichern();
}

/* ---------- Spielstand ---------- */
const SPEICHER = 'kalkhof-v1';
function speichern() {
  try { const d = { sp: { geld: SP.geld, auftrag: SP.auftrag, verkauft: SP.verkauft, verkaufStart: SP.verkaufStart, woche: SP.woche, ernte: SP.ernte, tipps: SP.tipps }, f: { fz: F.fz, geraet: F.geraet, kalk: F.kalk, saat: F.saat, tank: F.tank, x: F.x, z: F.z, psi: F.psi }, stand: STAND,
      felder: FELDER.map(f => { let s = ''; for (let i = 0; i < f.n; i++) s += String.fromCharCode(48 + f.zu[i] * 2 + f.kalk[i], 48 + Math.round(f.wachs[i] * 40)); return s; }) };
    localStorage.setItem(SPEICHER, JSON.stringify(d)); } catch (e) {}
}
function feldStartZustand() {
  for (const f of FELDER) { f.zu.fill(STOPPEL); f.kalk.fill(0); f.wachs.fill(0); }
  const f2 = FELDER[1]; f2.zu.fill(REIF); f2.kalk.fill(1); f2.wachs.fill(1); for (let i = 0; i < f2.n; i++) if (hash(i, 77) < .12 && (i % f2.cols) < 8) f2.kalk[i] = 0;
  const f4 = FELDER[3]; f4.zu.fill(GESAET); f4.kalk.fill(1); f4.wachs.fill(.3);
}
function laden() {
  try { const d = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); if (!d || !d.felder || d.felder.length !== FELDER.length) return false;
    FELDER.forEach((f, k) => { const s = d.felder[k]; if (!s || s.length !== f.n * 2) throw new Error('kaputt'); for (let i = 0; i < f.n; i++) { const a = s.charCodeAt(i * 2) - 48, b = s.charCodeAt(i * 2 + 1) - 48; f.zu[i] = klemm(a >> 1, 0, 3); f.kalk[i] = a & 1; f.wachs[i] = klemm(b / 40, 0, 1); } });
    Object.assign(SP, d.sp); Object.assign(STAND, d.stand || {}); const q = d.f; F.fz = q.fz === 'drescher' ? 'drescher' : 'traktor'; F.geraet = GERAETE[q.geraet] ? q.geraet : null; F.kalk = +q.kalk || 0; F.saat = +q.saat || 0; F.tank = +q.tank || 0;
    if (isFinite(q.x) && isFinite(q.z)) { F.x = q.x; F.z = q.z; F.psi = q.psi || 0; } return true;
  } catch (e) { return false; }
}
function neuesSpiel() { try { localStorage.removeItem(SPEICHER); } catch (e) {} location.reload(); }
