
/* =========================================================================
   PARTIKEL, VORHANG, ANZEIGEN, MENÜS, HÄNDE, TASTATUR, TON, HAUPTSCHLEIFE
   ========================================================================= */
const PN = 1400, pPos = new Float32Array(PN * 3).fill(-999), pVel = new Float32Array(PN * 3), pLeb = new Float32Array(PN), pCol = new Float32Array(PN * 3); let pI = 0;
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const pPunkte = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 1.1, map: pTex, vertexColors: true, transparent: true, opacity: .6, depthWrite: false })); pPunkte.frustumCulled = false; scene.add(pPunkte);
const pFarbe = new THREE.Color();
function partikel(x, y, z, vx, vy, vz, farbe, leben) { pI = (pI + 1) % PN; pPos.set([x, y, z], pI * 3); pVel.set([vx, vy, vz], pI * 3); pLeb[pI] = leben; pFarbe.setHex(farbe); pCol.set([pFarbe.r, pFarbe.g, pFarbe.b], pI * 3); }
function partikelTick(dt) { for (let i = 0; i < PN; i++) { if (pLeb[i] <= 0) { if (pPos[i * 3 + 1] > -900) pPos[i * 3 + 1] = -999; continue; } pLeb[i] -= dt; const k = i * 3; pVel[k + 1] -= .6 * dt; for (let a = 0; a < 3; a++) { pVel[k + a] *= 1 - dt * .8; pPos[k + a] += pVel[k + a] * dt; } } pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true; }
// Schwarzblende (z. B. beim Fahrzeugwechsel und Vorspulen)
const vorhangMesh = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false })); vorhangMesh.renderOrder = 1000; kamera.add(vorhangMesh);
let vorhangT = 0, vorhangD = 1; function vorhang(d) { vorhangT = vorhangD = d; }

/* ---------- Terminal (Karte, Tempo, Füllstand, Auftrag) ---------- */
const KARTE = { x0: -195, z0: -175, s: .76 }, kx = x => 345 + (x - KARTE.x0) * KARTE.s, kz = z => 64 + (z - KARTE.z0) * KARTE.s;
const karteBg = document.createElement('canvas'); karteBg.width = 320; karteBg.height = 300;
function karteBgMalen() { const g = karteBg.getContext('2d'), ox = -345, oz = -64; g.fillStyle = '#5d7a3e'; g.fillRect(0, 0, 320, 300); g.save(); g.translate(ox, oz); g.strokeStyle = '#b9ae94'; g.lineCap = 'round'; for (const w of [...WEGE, STRASSE]) { g.lineWidth = Math.max(2, w.b * KARTE.s); g.strokeStyle = w === STRASSE ? '#4a4d52' : '#b9ae94'; g.beginPath(); w.p.forEach(([x, z], i) => i ? g.lineTo(kx(x), kz(z)) : g.moveTo(kx(x), kz(z))); g.stroke(); } g.fillStyle = '#a7a397'; g.fillRect(kx(HOF.x0), kz(HOF.z0), (HOF.x1 - HOF.x0) * KARTE.s, (HOF.z1 - HOF.z0) * KARTE.s); g.fillStyle = '#7fae4f'; g.fillRect(kx(WEIDE.x0), kz(WEIDE.z0), (WEIDE.x1 - WEIDE.x0) * KARTE.s, (WEIDE.z1 - WEIDE.z0) * KARTE.s); g.restore(); }
function terminalMalen() {
  const g = terminal.g, w = terminal.w, h = terminal.h, W = werkzeug();
  g.fillStyle = '#0c1912'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4a2b'; g.fillRect(0, 0, w, 48); g.fillStyle = '#fff'; g.font = `22px ${PIXEL}`; g.textAlign = 'left'; g.fillText('KALK-HOF', 14, 34); g.textAlign = 'right'; g.fillStyle = SP.geld < 0 ? '#ff8a7a' : '#ffd21f'; g.fillText(euro(SP.geld), w - 14, 34);
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `64px ${PIXEL}`; g.fillText(kmh(F.v), 16, 128); g.font = `26px ${TEXT}`; g.fillStyle = '#9fb8a6'; g.fillText('km/h', kmh(F.v) > 9 ? 152 : 88, 126);
  const vMax = (F.richtung > 0 ? FZ_DATEN[F.fz].vMax : FZ_DATEN[F.fz].vR), soll = F.hebel > 0 ? Math.round(F.hebel * Math.min(vMax, F.arbeit && W ? W.vMax : 99) * 3.6) : 0;
  g.font = `28px ${TEXT}`; g.fillStyle = F.richtung > 0 ? '#5cff8a' : '#ff7a6a'; g.fillText(F.richtung > 0 ? '▲ VORWÄRTS' : '▼ RÜCKWÄRTS', 16, 166); g.fillStyle = '#cfe0d4'; g.fillText(F.hebel < -.05 ? 'BREMSE' : `Tempomat: ${soll} km/h`, 16, 198);
  g.fillStyle = '#fff'; g.font = `30px ${TEXT}`; g.fillText(F.fz === 'drescher' ? 'Mähdrescher' : `Traktor + ${W ? W.name : 'kein Gerät'}`, 16, 240);
  g.fillStyle = F.arbeit ? (arbeitAktiv > 0 ? '#5cff8a' : '#ffd21f') : '#9fb8a6'; g.fillText(F.arbeit ? (arbeitAktiv > 0 ? '● ARBEITET' : '● BEREIT (aufs Feld!)') : (F.fz === 'drescher' ? '○ Schneidwerk aus' : '○ angehoben'), 16, 272);
  let fl = null; if (F.fz === 'drescher') fl = ['Korntank', F.tank, DRESCH.tank, '#e0c060']; else if (F.geraet === 'kalk') fl = ['Düngekalk', F.kalk, GERAETE.kalk.fass, '#f4f2ec']; else if (F.geraet === 'saat') fl = ['Saatgut', F.saat, GERAETE.saat.fass, '#c8a050'];
  if (fl) { g.fillStyle = '#cfe0d4'; g.font = `26px ${TEXT}`; g.fillText(`${fl[0]}: ${fl[1].toFixed(fl[2] < 2 ? 2 : 1)} / ${fl[2]} t`, 16, 306); g.fillStyle = '#26332b'; g.fillRect(16, 316, 300, 20); g.fillStyle = fl[3]; g.fillRect(16, 316, 300 * klemm(fl[1] / fl[2], 0, 1), 20); }
  const c = feldBei(F.x, F.z, 3); g.fillStyle = '#fff'; g.font = `26px ${TEXT}`; g.fillText(c ? `${c.lang}: ${feldText(c)}` : amHof() ? 'Hof' : 'unterwegs', 16, 370); if (c) { const s = feldStat(c); g.fillStyle = '#9fb8a6'; g.fillText(`Kalk ${Math.round(s.kalk * 100)} % · ${c.n * 4 / 10000 | 0},${Math.round(c.n * 4 / 1000) % 10} ha`, 16, 398); }
  if (HELFER.an) { g.fillStyle = '#70ceec'; g.fillText(`Helfer: ${HELFER.f.name}${HELFER.pause ? ' (wartet)' : ''}`, 16, 426); }
  // Karte
  g.drawImage(karteBg, 345, 64); g.save(); g.beginPath(); g.rect(345, 64, 320, 300); g.clip();
  for (const f of FELDER) g.drawImage(f.cv, kx(f.x0), kz(f.z0), f.cols * ZELLE * KARTE.s, f.rows * ZELLE * KARTE.s);
  for (const f of FELDER) { const s = feldStat(f); if (s.gesaet + s.reif > .3) { g.fillStyle = s.reif > s.gesaet ? 'rgba(240,200,90,.75)' : `rgba(100,170,60,${.3 + s.wachs * .5})`; g.fillRect(kx(f.x0), kz(f.z0), f.cols * ZELLE * KARTE.s, f.rows * ZELLE * KARTE.s); } g.fillStyle = '#fff'; g.font = `18px ${PIXEL}`; g.textAlign = 'center'; g.fillText(f.i + 1, kx((f.x0 + f.x1) / 2), kz((f.z0 + f.z1) / 2) + 8); g.textAlign = 'left'; }
  if (markierung.visible) { g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(kx(markierung.position.x), kz(markierung.position.z), 7 + Math.sin(SP.zeit * 5) * 2, 0, 7); g.fill(); }
  if (HELFER.an) { g.fillStyle = '#70ceec'; g.beginPath(); g.arc(kx(HELFER.x), kz(HELFER.z), 6, 0, 7); g.fill(); }
  const anderer = STAND[F.fz === 'traktor' ? 'drescher' : 'traktor']; g.fillStyle = '#d8e8f0'; g.fillRect(kx(anderer.x) - 4, kz(anderer.z) - 4, 8, 8);
  g.translate(kx(F.x), kz(F.z)); g.rotate(-F.psi); g.fillStyle = '#ff4a2a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.strokeStyle = '#2b5a37'; g.lineWidth = 3; g.strokeRect(345, 64, 320, 300);
  // Auftrag
  g.fillStyle = '#1f4a2b'; g.fillRect(0, h - 96, w, 96); g.fillStyle = '#ffd21f'; g.font = `24px ${TEXT}`; zeilen(g, 'Auftrag: ' + AUFTRAEGE[SP.auftrag].text, w - 28).slice(0, 3).forEach((l, i) => g.fillText(l, 14, h - 66 + i * 27));
  terminal.auf();
}
function kombiMalen() { const g = kombi.g; g.fillStyle = '#0c1210'; g.fillRect(0, 0, kombi.w, kombi.h); g.fillStyle = '#9fffb8'; g.font = `70px ${PIXEL}`; g.textAlign = 'right'; g.fillText(kmh(F.v), 250, 130); g.font = `30px ${PIXEL}`; g.fillStyle = F.richtung > 0 ? '#5cff8a' : '#ff7a6a'; g.textAlign = 'left'; g.fillText(F.richtung > 0 ? 'V' : 'R', 280, 80); g.fillStyle = F.arbeit ? '#ffd21f' : '#445'; g.fillText('▼', 280, 140); g.fillStyle = '#9fb8a6'; g.font = `22px ${PIXEL}`; g.fillText('KM/H', 40, 180); kombi.auf(); }

/* ---------- Menüs: in VR als Tafel in der Kabine, am Bildschirm als Fenster ---------- */
let menuKnoepfe = [], menuGruppe = null, blickZiel = null, blickT = 0;
const ring = new THREE.Mesh(new THREE.RingGeometry(.006, .009, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); ring.position.z = -.5; ring.renderOrder = 999; kamera.add(ring); ring.visible = false;
const menuOffen = () => !!menuGruppe || !$('#menu').hidden;
function menu(titel, zeilenText, knoepfe) {
  menuZu(); if (renderer.xr.isPresenting) { vrMenu(titel, zeilenText, knoepfe); return; }
  const m = $('#menu'); m.hidden = false; $('#menuTitel').textContent = titel; $('#menuText').innerHTML = zeilenText.map(z => `<p>${z}</p>`).join('');
  const b = $('#menuKnoepfe'); b.innerHTML = ''; knoepfe.forEach((k, i) => { const e = document.createElement('button'); e.className = 'k' + (k.farbe ? '' : ' gelb'); if (k.farbe) e.style.background = k.farbe; e.textContent = k.text; e.onclick = () => { ton(1200, .06); menuZu(); k.aktion(); }; b.appendChild(e); if (i === 0) setTimeout(() => e.focus(), 0); });
}
function menuZu() { const m = $('#menu'); if (m) m.hidden = true; vrMenuWeg(); }
function vrMenu(titel, zeilenText, knoepfe) {
  vrMenuWeg(); const g = gruppe(0, 0, 0, KABINE); const p = panel(1.3, 1, 1000); g.add(p.m);
  p.g.fillStyle = '#0c1f14'; p.g.fillRect(0, 0, p.w, p.h); p.g.strokeStyle = '#ffd21f'; p.g.lineWidth = 10; p.g.strokeRect(5, 5, p.w - 10, p.h - 10);
  p.g.fillStyle = '#ffd21f'; p.g.font = `40px ${PIXEL}`; p.g.textAlign = 'center'; p.g.fillText(titel, p.w / 2, 72); p.g.fillStyle = '#fff'; p.g.font = `31px ${TEXT}`; let y = 128; for (const z of zeilenText) for (const l of zeilen(p.g, z.replace(/<[^>]+>/g, ''), p.w - 80)) { if (y > 330) break; p.g.fillText(l, p.w / 2, y); y += 38; } p.auf();
  const n = knoepfe.length, zwei = n > 2;
  menuKnoepfe = knoepfe.map((k, i) => { const b = panel(.56, .13, 440); b.g.fillStyle = k.farbe || '#ffd21f'; b.g.fillRect(0, 0, b.w, b.h); b.g.fillStyle = '#1d1d1b'; b.g.font = `${k.text.length > 14 ? 22 : 27}px ${PIXEL}`; b.g.textAlign = 'center'; b.g.textBaseline = 'middle'; b.g.fillText(k.text, b.w / 2, b.h / 2 + 2); b.auf();
    const reihe = zwei ? Math.floor(i / 2) : 0, spalte = zwei ? i % 2 : i, nr = zwei ? Math.min(2, n - reihe * 2) : n; b.m.position.set((spalte - (nr - 1) / 2) * .62, zwei ? .0 - reihe * .16 : -.2, .01); b.m.userData.aktion = k.aktion; g.add(b.m); return b.m; });
  g.position.set(AUGE.x, AUGE.y + .02, AUGE.z - .52); g.scale.setScalar(.42); g.traverse(o => { if (o.material) { o.material.depthTest = false; o.renderOrder = menuKnoepfe.includes(o) ? 22 : 20; } }); menuGruppe = g; ring.visible = true;
}
function vrMenuWeg() { if (menuGruppe) KABINE.remove(menuGruppe); menuGruppe = null; menuKnoepfe = []; ring.visible = false; blickZiel = null; for (const Z of zeiger) { Z.lin.visible = Z.pkt.visible = false; Z.ziel = null; } }
const ray = new THREE.Raycaster();
function blickTick(dt) {
  if (!menuKnoepfe.length || !renderer.xr.isPresenting) return;
  for (const H of haende) for (const n of SCHLAG_GELENKE) { const q = gelenk(H, n); if (!q) continue; for (const k of menuKnoepfe) { const l = k.worldToLocal(q.clone()); if (Math.abs(l.x) < .3 && Math.abs(l.y) < .075 && l.z < .14 && l.z > -.1) { menuDruck(k); return; } } }
  const xc = renderer.xr.getCamera(), p = new THREE.Vector3(), q = new THREE.Quaternion(); xc.getWorldPosition(p); xc.getWorldQuaternion(q);
  const hover = zeigerTick(); ray.set(p, new THREE.Vector3(0, 0, -1).applyQuaternion(q)); const h = ray.intersectObjects(menuKnoepfe)[0], z = h ? h.object : null;
  menuKnoepfe.forEach(k => k.scale.setScalar(k === z || k === hover ? 1.08 : 1));
  if (z !== blickZiel) { blickZiel = z; blickT = 0; }
  if (z) { blickT += dt; ring.scale.setScalar(1 + blickT * 2); if (blickT > .9) menuDruck(z); } else ring.scale.setScalar(1);
}
const zeiger = [0, 1].map(i => {
  const c = renderer.xr.getController(i); rig.add(c);
  const lin = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0x70ceec, transparent: true, opacity: .85, depthTest: false })); lin.renderOrder = 30; lin.visible = false; c.add(lin);
  const pkt = new THREE.Mesh(new THREE.SphereGeometry(.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); pkt.renderOrder = 31; pkt.visible = false; scene.add(pkt);
  const Z = { c, lin, pkt, an: false, ziel: null }; c.addEventListener('connected', () => { Z.an = true; }); c.addEventListener('disconnected', () => { Z.an = false; Z.lin.visible = Z.pkt.visible = false; });
  c.addEventListener('select', () => { const k = Z.ziel || blickZiel || (menuKnoepfe.length === 1 ? menuKnoepfe[0] : null); if (k && menuKnoepfe.includes(k)) menuDruck(k); });
  return Z;
});
const zRay = new THREE.Raycaster(), zPos = new THREE.Vector3(), zRicht = new THREE.Vector3(), zQ = new THREE.Quaternion();
function zeigerTick() { let hover = null; for (const Z of zeiger) { Z.ziel = null; if (!menuKnoepfe.length || !Z.an) { Z.lin.visible = Z.pkt.visible = false; continue; } Z.c.getWorldPosition(zPos); Z.c.getWorldQuaternion(zQ); zRicht.set(0, 0, -1).applyQuaternion(zQ); zRay.set(zPos, zRicht); const h = zRay.intersectObjects([...menuKnoepfe, menuGruppe.children[0]])[0]; Z.lin.visible = true; Z.lin.scale.z = h ? h.distance / rig.scale.z : 1.2; if (h) { Z.pkt.visible = true; Z.pkt.position.copy(h.point); if (menuKnoepfe.includes(h.object)) { Z.ziel = h.object; hover = h.object; } } else Z.pkt.visible = false; Z.lin.material.color.setHex(Z.ziel ? 0xffd21f : 0x70ceec); } return hover; }
function menuDruck(k) { const a = k.userData.aktion; vrMenuWeg(); ton(1200, .08); ton(1600, .06); a(); }

const WEITER = { text: 'WEITER', farbe: '#70ceec', aktion: () => {} };
function hauptMenu() {
  const fz = F.fz === 'traktor' ? 'MÄHDRESCHER' : 'TRAKTOR', k = [{ text: 'FAHRZEUG: ' + fz, aktion: () => fahrzeugWechseln() }, { text: 'HELFER', aktion: helferMenu }, { text: 'ZEIT VORSPULEN', aktion: zeitVorspulen }];
  if (amHof()) k.push({ text: 'GERÄTEHALLE', aktion: halleMenu }); else k.push({ text: 'ZUM HOF', aktion: zumHof });
  k.push(WEITER);
  menu('KALK-HOF', [`Konto: ${euro(SP.geld)} · Woche ${SP.woche} · geerntet: ${SP.ernte.toFixed(1)} t`, FELDER.map(f => `${f.i + 1}: ${feldText(f)}`).join(' · '), 'Auftrag: ' + AUFTRAEGE[SP.auftrag].text], k);
}
function halleMenu() {
  const k = [{ text: 'GRUBBER', aktion: () => geraetWaehlen('grubber') }, { text: 'KALKSTREUER', aktion: () => geraetWaehlen('kalk') }, { text: 'SÄMASCHINE', aktion: () => geraetWaehlen('saat') }, { text: F.fz === 'traktor' ? 'MÄHDRESCHER' : 'TRAKTOR', aktion: () => fahrzeugWechseln() }, WEITER];
  menu('GERÄTEHALLE', ['Grubber: Boden lockern (6 m) · Kalkstreuer: Düngekalk von Schaefer Kalk (15 m) · Sämaschine: Weizen säen (6 m)', `Füllungen kosten Geld (Kalk ${GERAETE.kalk.preis} €/t, Saatgut ${GERAETE.saat.preis} €/t). Konto: ${euro(SP.geld)}`], k);
}
function helferMenu() {
  if (HELFER.an) { menu('HELFER', [`Dein Helfer ist auf ${HELFER.f.lang}.`, `Lohn bisher: ${euro(HELFER.lohn)}${HELFER.erloes ? ` · Verkauf: +${euro(HELFER.erloes)}` : ''}`], [{ text: 'HELFER STOPPEN', farbe: '#ff8a7a', aktion: () => helferStopp() }, WEITER]); return; }
  const name = { grubbern: 'GRUBBERN', saeen: 'SÄEN', ernten: 'ERNTEN' };
  menu('HELFER ANHEUERN', ['Ein Helfer erledigt den nächsten Arbeitsschritt auf einem Feld (grubbern, säen oder ernten). Lohn: 20 €/Minute.', 'Kalken machst Du selbst – das lohnt sich!'], [...FELDER.map(f => { const op = naechsteArbeit(f); return { text: `${f.name}: ${op ? name[op] : '—'}`, farbe: op ? '#ffd21f' : '#8a9096', aktion: () => helferStart(f) }; }), WEITER]);
}

/* ---------- Hände (Handtracking): Lenkrad, Fahrhebel, Taster ---------- */
const haende = [0, 1].map(i => { const h = renderer.xr.getHand(i); rig.add(h); return { h, greift: false, ziel: null, a0: 0, z0: 0, h0: 0 }; });
const GELENKE = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', 'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip', 'middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip', 'ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip', 'pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'];
const handMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.009, 8, 6), mat(0xe8b894), 50); handMesh.frustumCulled = false; scene.add(handMesh);
const KNOCHEN = []; for (const f of ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']) { const kette = f === 'thumb' ? ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'] : ['wrist', `${f}-metacarpal`, `${f}-phalanx-proximal`, `${f}-phalanx-intermediate`, `${f}-phalanx-distal`, `${f}-tip`]; for (let i = 0; i < kette.length - 1; i++) KNOCHEN.push([kette[i], kette[i + 1]]); }
const knochenGeo = new THREE.CylinderGeometry(1, 1, 1, 6); knochenGeo.translate(0, .5, 0); const knochenMesh = new THREE.InstancedMesh(knochenGeo, mat(0xe8b894), KNOCHEN.length * 2); knochenMesh.frustumCulled = false; scene.add(knochenMesh);
const handGruen = new THREE.Color(0x4a7a3a), handHaut = new THREE.Color(0xe8b894);
function gelenk(H, n) { const j = H.h.joints && H.h.joints[n]; return j && j.visible !== false ? j.getWorldPosition(new THREE.Vector3()) : null; }
const SCHLAG_GELENKE = ['index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip', 'thumb-tip', 'middle-finger-metacarpal', 'index-finger-phalanx-proximal', 'middle-finger-phalanx-proximal'];
function handGeschlossen(H) { const d = gelenk(H, 'thumb-tip'), z = gelenk(H, 'index-finger-tip'), m = gelenk(H, 'middle-finger-tip'), w = gelenk(H, 'wrist'); if (!d || !z || !w) return false; return d.distanceTo(z) < .03 || (m && m.distanceTo(w) < .1); }
function handPunkt(H) { const a = gelenk(H, 'index-finger-metacarpal'), b = gelenk(H, 'middle-finger-phalanx-proximal'); return a && b ? a.add(b).multiplyScalar(.5) : null; }
function winkelImRad(p) { const l = LENKSAEULE.worldToLocal(p.clone()); return { a: Math.atan2(l.z, l.x), r: Math.hypot(l.x, l.z), y: l.y }; }
let hebelGegriffen = false;
function haendeTick(dt) {
  const deltas = []; hebelGegriffen = false;
  for (const H of haende) {
    const zu = handGeschlossen(H), p = handPunkt(H); if (!p) { H.greift = false; continue; }
    if (!H.greift && zu && !menuKnoepfe.length) { const w = winkelImRad(p), knauf = hebelKnauf.getWorldPosition(new THREE.Vector3());
      if (Math.abs(w.r - .2) < .1 && Math.abs(w.y) < .12) { H.greift = true; H.ziel = 'rad'; H.a0 = w.a; ton(300, .03); }
      else if (p.distanceTo(knauf) < .13) { H.greift = true; H.ziel = 'hebel'; H.z0 = HEBEL_DREH.worldToLocal(p.clone()).z; H.h0 = Math.max(0, F.hebel); ton(300, .03); } }
    else if (H.greift && !zu) H.greift = false;
    if (H.greift && H.ziel === 'rad') { const w = winkelImRad(p); let d = w.a - H.a0; d = Math.atan2(Math.sin(d), Math.cos(d)); deltas.push(-d); H.a0 = w.a; }
    if (H.greift && H.ziel === 'hebel') { const z = HEBEL_DREH.worldToLocal(p.clone()).z; F.hebel = klemm(H.h0 - (z - H.z0) / .09, -1, 1); hebelGegriffen = true; }
    if (!H.greift) for (const t of TASTER) { let drin = false; for (const n of SCHLAG_GELENKE) { const q = gelenk(H, n); if (!q) continue; const l = t.k.worldToLocal(q.clone()); if (Math.abs(l.x) < .06 && Math.abs(l.z) < .075 && l.y < .07 && l.y > -.06) { drin = true; break; } } const key = 'drin' + H.h.id; if (drin && !t[key] && SP.zeit - (t.zuletzt || -9) > .5) { t.zuletzt = SP.zeit; tasterDruck(t.name); } t[key] = drin; }
  }
  if (deltas.length) lenkradWinkel += deltas.reduce((a, b) => a + b, 0) / deltas.length;
  lenkradWinkel = klemm(lenkradWinkel, -Math.PI * 2.5, Math.PI * 2.5);
}
function haendeMalen() {
  let i = 0, j = 0; const o = new THREE.Object3D(), Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  if (renderer.xr.isPresenting) for (const H of haende) { for (const n of GELENKE) { const p = gelenk(H, n); if (!p || i >= 50) continue; o.position.copy(p); o.quaternion.identity(); o.scale.setScalar(n.endsWith('tip') ? .9 : 1.1); o.updateMatrix(); handMesh.setMatrixAt(i, o.matrix); handMesh.setColorAt(i, H.greift ? handGruen : handHaut); i++; }
    for (const [a, b] of KNOCHEN) { const p = gelenk(H, a), q = gelenk(H, b); if (!p || !q) continue; d.subVectors(q, p); const l = d.length(); if (l < 1e-4) continue; o.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); o.position.copy(p); const dick = a === 'wrist' ? .011 : .0085; o.scale.set(dick, l, dick); o.updateMatrix(); knochenMesh.setMatrixAt(j, o.matrix); knochenMesh.setColorAt(j, H.greift ? handGruen : handHaut); j++; } }
  handMesh.count = i; knochenMesh.count = j; handMesh.instanceMatrix.needsUpdate = knochenMesh.instanceMatrix.needsUpdate = true; if (handMesh.instanceColor) handMesh.instanceColor.needsUpdate = true; if (knochenMesh.instanceColor) knochenMesh.instanceColor.needsUpdate = true;
}
function richtungSetzen(r) { if (F.richtung === r) return; F.richtung = r; ton(r > 0 ? 900 : 600, .06); meldung(r > 0 ? 'Vorwärts.' : 'Rückwärts. Schau nach hinten!', '#ffd21f', 3); }
function tasterDruck(n) {
  const t = TASTER.find(x => x.name === n); if (t) { t.k.position.y = -.012; setTimeout(() => t.k.position.y = 0, 160); } ton(700, .04); if (!SP.aktiv) return;
  if (n === 'V') richtungSetzen(1); if (n === 'R') richtungSetzen(-1); if (n === 'ARBEIT') arbeitUmschalten(); if (n === 'STOPP') { F.hebel = -1; meldung('Stopp.', '#ffd21f', 2); }
  if (n === 'HUPE') F.hupe = .5; if (n === 'MENU') { if (menuOffen()) menuZu(); else hauptMenu(); } if (n === 'SITZ') { sitzEinstellen(); meldung('Sitz eingestellt.'); } if (n === 'LICHT') lichtUmschalten();
}
// Arbeitsscheinwerfer
const LICHTER = []; for (const [x, z, ry] of [[-.6, -.85, 0], [.6, -.85, 0], [0, .75, Math.PI]]) { const L = new THREE.SpotLight(0xfff2d8, 0, 60, .6, .5, 1.3); L.position.set(x, 2.15, z); L.target.position.set(x * 3, -3, z + (ry ? 18 : -18)); KABINE.add(L, L.target); L.visible = false; LICHTER.push(L); }
let LICHT_AN = false; function lichtUmschalten() { LICHT_AN = !LICHT_AN; for (const L of LICHTER) { L.visible = LICHT_AN; L.intensity = LICHT_AN ? 120 : 0; } const t = TASTER.find(x => x.name === 'LICHT'); if (t) t.k.material.emissive = new THREE.Color(LICHT_AN ? 0x666600 : 0); ton(LICHT_AN ? 1500 : 1000, .04, 'square', .03); }

/* ---------- Tastatur, Maus, Touch ---------- */
const tasten = {};
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); if (!tasten[k]) einmal(k); tasten[k] = true; });
addEventListener('keyup', e => { tasten[e.key.toLowerCase()] = false; });
function einmal(k) {
  if (!SP.aktiv) return; if (k === 'escape') { if (menuOffen()) menuZu(); else hauptMenu(); return; } if (menuOffen() && k !== 'm') return;
  if (k === 'e') arbeitUmschalten(); if (k === 'm') { if (menuOffen()) menuZu(); else hauptMenu(); } if (k === 'v') richtungSetzen(1); if (k === 'r') richtungSetzen(-1); if (k === 'h') F.hupe = .5; if (k === 'c') ansichtWechseln(); if (k === 'l') lichtUmschalten(); if (k === 'f') fahrzeugWechseln(); if (k === 'g' && amHof()) halleMenu();
}
let blick = { yaw: 0, pitch: -.15 }, ziehen = null;
renderer.domElement.addEventListener('pointerdown', e => { ziehen = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { ziehen = null; });
addEventListener('pointermove', e => { if (!ziehen || renderer.xr.isPresenting) return; blick.yaw -= (e.clientX - ziehen.x) * .004; blick.pitch = klemm(blick.pitch - (e.clientY - ziehen.y) * .004, -1.2, .7); ziehen = { x: e.clientX, y: e.clientY }; });
const touchKnopf = {}; document.querySelectorAll('[data-t]').forEach(b => { const k = b.dataset.t; b.addEventListener('pointerdown', e => { e.stopPropagation(); touchKnopf[k] = true; if (k === 'arbeit') einmal('e'); if (k === 'menu') einmal('m'); if (k === 'vor') einmal('v'); if (k === 'rueck') einmal('r'); if (k === 'cam') einmal('c'); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { touchKnopf[k] = false; }); });
function eingabe(dt) {
  if (window.__auto) { const a = window.__auto(F); lenkradWinkel = a.lenk; F.hebel = a.hebel; return; }
  if (renderer.xr.isPresenting) { haendeTick(dt); if (!hebelGegriffen && F.hebel < 0) F.hebel = Math.min(0, F.hebel + dt * 2.5); return; }
  if (menuOffen()) return;
  const links = tasten.a || tasten.arrowleft || touchKnopf.l, rechts = tasten.d || tasten.arrowright || touchKnopf.r;
  if (links) lenkradWinkel += 4 * dt; if (rechts) lenkradWinkel -= 4 * dt; if (!links && !rechts) lenkradWinkel *= Math.pow(.2, dt);
  lenkradWinkel = klemm(lenkradWinkel, -Math.PI * 2.5, Math.PI * 2.5);
  const gas = tasten.w || tasten.arrowup || touchKnopf.plus, brems = tasten.s || tasten.arrowdown || touchKnopf.minus, stopp = tasten[' '] || touchKnopf.stopp;
  if (stopp) F.hebel = -1; else if (gas) F.hebel = Math.min(1, Math.max(0, F.hebel) + dt * .55); else if (brems) F.hebel = F.hebel > .02 ? Math.max(0, F.hebel - dt * .8) : Math.max(-1, F.hebel - dt * 2); else if (F.hebel < 0) F.hebel = Math.min(0, F.hebel + dt * 3);
}
let ANSICHT = 0; const ansichtPos = new THREE.Vector3(0, 1e5, 0), ansichtZiel = new THREE.Vector3();
function ansichtWechseln() { if (renderer.xr.isPresenting) return; ANSICHT = (ANSICHT + 1) % 3; ansichtPos.set(0, 1e5, 0); meldung(['Ansicht: Kabine (Maus ziehen = umsehen)', 'Ansicht: hinter dem Fahrzeug', 'Ansicht: von schräg oben'][ANSICHT], '#9fe8ff', 3); }
addEventListener('wheel', e => { if (renderer.xr.isPresenting || ANSICHT) return; kamera.fov = klemm(kamera.fov + Math.sign(e.deltaY) * 4, 45, 95); kamera.updateProjectionMatrix(); }, { passive: true });

/* ---------- Ton: Diesel, Arbeitsgeräusch, Vögel, Hupe ---------- */
let AC = null, motorOsc = [], motorG = null, motorF = null, arbeitG = null, arbeitF = null, hupeG = null, windG = null, vogelT = 3, pieperT = 0;
function tonStart() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); const master = AC.createGain(); master.gain.value = .9; master.connect(AC.destination);
    motorG = AC.createGain(); motorG.gain.value = 0; motorF = AC.createBiquadFilter(); motorF.type = 'lowpass'; motorF.frequency.value = 400; motorF.Q.value = 2; motorF.connect(motorG).connect(master);
    for (const [typ, mul, vol] of [['sawtooth', 1, .5], ['square', .5, .35], ['sawtooth', 2.01, .15]]) { const o = AC.createOscillator(); o.type = typ; const g = AC.createGain(); g.gain.value = vol; o.connect(g).connect(motorF); o.start(); motorOsc.push({ o, mul }); }
    const len = AC.sampleRate * 2, b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = Math.random() * 2 - 1;
    const q = AC.createBufferSource(); q.buffer = b; q.loop = true; arbeitF = AC.createBiquadFilter(); arbeitF.type = 'bandpass'; arbeitF.frequency.value = 500; arbeitF.Q.value = .7; arbeitG = AC.createGain(); arbeitG.gain.value = 0; q.connect(arbeitF).connect(arbeitG).connect(master); q.start();
    const ws = AC.createBufferSource(); ws.buffer = b; ws.loop = true; const wf = AC.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 350; windG = AC.createGain(); windG.gain.value = .04; ws.connect(wf).connect(windG).connect(master); ws.start();
    hupeG = AC.createGain(); hupeG.gain.value = 0; hupeG.connect(master); for (const f of [370, 466]) { const o = AC.createOscillator(); o.type = 'square'; o.frequency.value = f; const g = AC.createGain(); g.gain.value = .08; o.connect(g).connect(hupeG); o.start(); }
  } catch (e) {}
}
function ton(f, d = .08, typ = 'square', vol = .05, gleit) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = typ; o.frequency.setValueAtTime(f, t); if (gleit) o.frequency.exponentialRampToValueAtTime(gleit, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
function rauschStoss(d, vol, f) { if (!AC) return; const len = AC.sampleRate * d, b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5); const s = AC.createBufferSource(); s.buffer = b; const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; const g = AC.createGain(); g.gain.value = vol; s.connect(fl).connect(g).connect(AC.destination); s.start(); }
const tonStoss = w => { rauschStoss(.4, Math.min(.8, w * .12), 500); ton(70, .3, 'sine', Math.min(.4, w * .06), 40); };
function vogel() { if (!AC) return; const t = AC.currentTime, n = 2 + Math.floor(Math.random() * 4), f0 = 2400 + Math.random() * 1800; for (let i = 0; i < n; i++) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t + i * .13); o.frequency.exponentialRampToValueAtTime(f0 * (1.3 + Math.random() * .4), t + i * .13 + .08); g.gain.setValueAtTime(0, t + i * .13); g.gain.linearRampToValueAtTime(.025, t + i * .13 + .02); g.gain.linearRampToValueAtTime(0, t + i * .13 + .1); o.connect(g).connect(AC.destination); o.start(t + i * .13); o.stop(t + i * .13 + .12); } }
function tonTick(dt) {
  if (!AC || !motorG) return; const t = AC.currentTime, W = werkzeug(), last = F.arbeit && arbeitAktiv > 0 ? 1 : 0, dresch = F.fz === 'drescher';
  F.drehzahl += ((dresch && F.arbeit ? 1900 : 800) + Math.abs(F.v) * 95 + Math.max(0, F.hebel) * 500 + last * 300 - F.drehzahl) * Math.min(1, dt * 3);
  for (const m of motorOsc) m.o.frequency.setTargetAtTime(F.drehzahl / 60 * (dresch ? 2.4 : 3) * m.mul, t, .05);
  motorG.gain.setTargetAtTime(SP.aktiv ? .09 + Math.max(0, F.hebel) * .08 + last * .06 : 0, t, .1); motorF.frequency.setTargetAtTime(220 + F.drehzahl * .3 + last * 300, t, .1);
  const ag = !SP.aktiv ? 0 : F.abtanken ? .25 : dresch && F.arbeit ? .22 + last * .12 : last ? (W === GERAETE.kalk ? .18 : .2) : 0; arbeitG.gain.setTargetAtTime(ag, t, .15); arbeitF.frequency.setTargetAtTime(F.abtanken ? 1400 : dresch ? 900 : W === GERAETE.kalk ? 2400 : 320, t, .2);
  windG.gain.setTargetAtTime(.03 + Math.min(.06, Math.abs(F.v) * .005), t, .3);
  hupeG.gain.setTargetAtTime(F.hupe > 0 ? .6 : 0, t, .02); F.hupe = Math.max(0, F.hupe - dt);
  vogelT -= dt; if (vogelT < 0) { vogelT = 2 + Math.random() * 6; vogel(); }
  if (dresch && F.v < -.2) { pieperT -= dt; if (pieperT <= 0) { pieperT = 1; ton(1050, .4, 'square', .04); } }
}

/* ---------- Grafikstufe ---------- */
let QUALI = 'normal';
function qualitaetSetzen(q, vr) {
  if (q === 'auto') q = vr ? 'normal' : 'hoch'; QUALI = q; sonne.castShadow = q === 'hoch';
  if (baumKronen) { const k = q === 'schnell' ? .45 : q === 'normal' ? .7 : 1; baumKronen.count = baumStaemme.count = Math.floor(baumKronen.userData.max * k); tannen.count = Math.floor(tannen.userData.max * k); }
  if (GRAS) GRAS.count = Math.floor(GRAS.userData.max * (q === 'schnell' ? 0 : q === 'normal' ? .45 : 1));
  renderer.setPixelRatio(q === 'schnell' ? 1 : Math.min(2, devicePixelRatio));
  try { renderer.xr.setFramebufferScaleFactor(q === 'schnell' ? .85 : q === 'hoch' ? 1.15 : 1); } catch (e) {}
  try { renderer.xr.setFoveation(q === 'schnell' ? 1 : q === 'normal' ? .7 : .35); } catch (e) {}
  scene.fog.near = q === 'schnell' ? 260 : 380; scene.fog.far = q === 'schnell' ? 1500 : 2300;
}

/* ---------- Hauptschleife ---------- */
const uhr = new THREE.Clock(); let simZeit = 0, leerlaufT = 0, terminalT = 0, kombiT = 0, speicherT = 20;
const kamW = new THREE.Vector3();
function schritt(dtFest, ohneBild) {
  const dt = dtFest || Math.min(.05, uhr.getDelta());
  if (!dtFest && !renderer.xr.isPresenting && !$('#start').hidden) { leerlaufT += dt; if (leerlaufT < 1.5) return; leerlaufT = 0; }
  simZeit += dt; const t = simZeit;
  if (SP.aktiv) { SP.zeit += dt; eingabe(dt); physik(dt); arbeitTick(dt); stationenTick(dt); helferTick(dt); auftragTick(dt); wachsTick(dt); speicherT -= dt; if (speicherT < 0) { speicherT = 20; speichern(); } }
  federung(dt, t); felderHochladen(dt); kueheTick(dt); partikelTick(dt);
  // Welt
  kamera.getWorldPosition(kamW); himmel.position.copy(kamW);
  sonne.position.set(F.x + SONNE_RICHT.x * 250, F.y + SONNE_RICHT.y * 250, F.z + SONNE_RICHT.z * 250); sonne.target.position.set(F.x, F.y, F.z);
  for (const w of wolken) { w.position.x += dt * 4; if (w.position.x > 1800) w.position.x -= 3600; }
  for (const r of rotoren) r.rot.rotation.z += dt * r.s * .9;
  for (const d of dampf) { d.t = (d.t + dt * .04) % 1; d.m.position.set(d.q.x + d.t * 30, d.q.y + d.t * 60, d.q.z); d.m.scale.setScalar(18 + d.t * 50); d.m.material.opacity = .5 * (1 - d.t); }
  if (markierung.visible) { markierung.userData.pfeil.position.y = 14 + Math.sin(t * 3) * 1.2; markierung.userData.pfeil.rotation.y += dt * 2; }
  // Bedienelemente und Geräte bewegen
  LENKRAD.rotation.y = lenkradWinkel; HEBEL.rotation.x = -F.hebel * .4;
  if (haspel) haspel.rotation.x -= dt * (F.fz === 'drescher' && F.arbeit ? 4 : 0);
  for (const s of streuScheiben) s.rotation.y += dt * (F.geraet === 'kalk' && F.arbeit && F.fz === 'traktor' ? 25 : 0);
  tankFuellung.scale.y = Math.max(.01, F.tank / DRESCH.tank); tankFuellung.position.y = 3.35 + tankFuellung.scale.y * .5;
  kalkSpiegel.position.y = 1.05 + F.kalk / GERAETE.kalk.fass * 1.05; kalkSpiegel.scale.set(.35 + .65 * F.kalk / GERAETE.kalk.fass, 1, .35 + .65 * F.kalk / GERAETE.kalk.fass); kalkSpiegel.visible = F.kalk > .01;
  saatSpiegel.position.y = 1.05 + F.saat / GERAETE.saat.fass * .8; saatSpiegel.visible = F.saat > .001;
  if (vorhangT > 0) { vorhangT -= dt; vorhangMesh.material.opacity = klemm(vorhangT / vorhangD * 1.6, 0, 1); vorhangMesh.visible = true; } else vorhangMesh.visible = false;
  // Kamera am Bildschirm
  if (!renderer.xr.isPresenting) {
    if (ANSICHT === 0) { kamera.position.copy(AUGE); kamera.rotation.set(blick.pitch, blick.yaw, 0, 'YXZ'); }
    else { const vx = -Math.sin(F.psi), vz = -Math.cos(F.psi), ab = ANSICHT === 1 ? 17 : 30, ho = ANSICHT === 1 ? 7 : 20; let ab2 = ab; for (let d = 6; d <= ab; d += 1) if (blockiert(F.x - vx * d, F.z - vz * d)) { ab2 = Math.max(5, d - 2); break; } ansichtZiel.set(F.x - vx * ab2, F.y + ho * (ab2 < ab ? 1.6 : 1), F.z - vz * ab2); const hb = hoehe(ansichtZiel.x, ansichtZiel.z) + 2; if (ansichtZiel.y < hb) ansichtZiel.y = hb; ansichtPos.lerp(ansichtZiel, Math.min(1, dt * 3)); if (ansichtPos.distanceTo(ansichtZiel) > 60) ansichtPos.copy(ansichtZiel); rig.updateMatrixWorld(true); kamera.position.copy(rig.worldToLocal(ansichtPos.clone())); kamera.updateMatrixWorld(true); kamera.lookAt(F.x + vx * 6, F.y + 1.5, F.z + vz * 6); }
  }
  haendeMalen(); blickTick(dt);
  terminalT -= dt; if (terminalT <= 0) { terminalT = .25; terminalMalen(); } kombiT -= dt; if (kombiT <= 0) { kombiT = .1; kombiMalen(); }
  if (SP.meldT > 0) SP.meldT -= dt; funk.m.visible = SP.meldT > 0 && !menuGruppe && renderer.xr.isPresenting;
  if (ohneBild) return;
  renderer.render(scene, kamera);
}
