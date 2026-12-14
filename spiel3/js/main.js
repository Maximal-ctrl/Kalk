/* =========================================================================
   STROM DRAUF! – Spiel 3 · VR-Praktikum bei Schaefer Kalk
   Ablauf: Augen auf → Berufswahl → Lehrwerkstatt → (Anlage) → Zeugnis
   ========================================================================= */
import { spieler, THREE, scene, kamera, renderer, gruppe, panel, knopfMalen, klick, entklick, Ton, sicht, aufgabe, Quests, warte, bis, CSS, PIXEL, TEXT, vrStarten, blick, funken, umbruch } from './kern.js';
import { praktikum } from './praktikum.js';
import { elektro } from './elektro.js';
import { anlage } from './anlage.js';
import { mechanik, werkEinsatz, schweissen } from './mechanik.js';
import { spsEditor } from './sps.js';
import { person, Stimme } from './figuren.js';
import { licht } from './umgebung.js';

scene.background = new THREE.Color(0x9fd3ea); blick.pitch = -.08; scene.fog = new THREE.Fog(0xc8dce6, 14, 40);

async function zeugnis(beruf, ergebnis) {
  const welt = gruppe(); welt.add(licht(0xffffff, 0x445566, 1.2));
  scene.background = new THREE.Color(0x06223f);
  const p = panel(1.1, .78, 1100); p.mesh.position.set(0, 1.22, -.9); scene.add(p.mesh);
  const sterne = ergebnis.reduce((n, e) => n + e.sterne, 0), max = ergebnis.length * 3;
  const { g, w, h } = p;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = CSS.nacht; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = CSS.gelb; g.fillRect(8, 8, w - 16, 10);
  g.fillStyle = CSS.lime; g.font = `30px ${PIXEL}`; g.fillText('PRAKTIKUMSZEUGNIS', 40, 80);
  g.fillStyle = CSS.cyan; g.font = `16px ${PIXEL}`; g.fillText(beruf === 'elektro' ? 'ELEKTRONIKER/-IN FÜR BETRIEBSTECHNIK' : 'INDUSTRIEMECHANIKER/-IN', 40, 120);
  ergebnis.forEach((e, i) => { g.fillStyle = '#fff'; g.font = `36px ${TEXT}`; g.fillText(e.quest, 60, 180 + i * 46); g.fillStyle = CSS.gelb; g.font = `28px ${PIXEL}`; g.fillText('★'.repeat(e.sterne) + '☆'.repeat(3 - e.sterne), 640, 180 + i * 46); });
  const y0 = 200 + ergebnis.length * 46;
  g.fillStyle = CSS.lime; g.font = `22px ${PIXEL}`; g.fillText(`${sterne} VON ${max} STERNEN`, 60, y0 + 20);
  g.fillStyle = CSS.gedimmt; g.font = `32px ${TEXT}`; umbruch(g, beruf === 'elektro' ? 'Elektroniker*innen bei Schaefer Kalk montieren Anlagen, programmieren Steuerungen und finden Fehler. Ausbildung: 3,5 Jahre im Werk Hahnstätten.' : 'Industriemechaniker*innen halten Maschinen am Laufen, bauen Teile und schweißen. Ausbildung: 3,5 Jahre.', w - 120).forEach((z, i) => g.fillText(z, 60, y0 + 70 + i * 36));
  p.knoepfe = [];
  knopfMalen(g, 60, h - 110, 330, 70, 'NOCHMAL', 'cyan', 20); p.knoepfe.push({ x: 60, y: h - 110, w: 330, h: 70, aktion: () => location.reload() });
  knopfMalen(g, 430, h - 110, 600, 70, 'ANDEREN BERUF TESTEN', 'gelb', 18); p.knoepfe.push({ x: 430, y: h - 110, w: 600, h: 70, aktion: () => location.reload() });
  p.auf(); klick(p.mesh, null, null, { poke: true });
  Quests.setzen('', []); aufgabe(null);
  blick.pitch = 0; await sicht.blende(0, .8);
  Ton.quest(); funken(new THREE.Vector3(0, 1.6, -1), 80, { farbe: [1, .85, .3], kraft: 1.2 });
}

async function mechanikBald(ergebnis) {
  const p = panel(1, .5, 1000); p.mesh.position.set(0, 1.2, -1.1); scene.add(p.mesh); scene.background = new THREE.Color(0x06223f);
  const { g, w, h } = p; g.fillStyle = CSS.nacht; g.fillRect(0, 0, w, h); g.fillStyle = CSS.gelb; g.font = `26px ${PIXEL}`; g.fillText('METALLWERKSTATT', 40, 80);
  g.fillStyle = '#fff'; g.font = `38px ${TEXT}`; umbruch(g, 'Dirk baut die Metallwerkstatt gerade auf: Körnen, Feilen und Schweißen kommen noch heute Nacht dazu. Probier so lange die Elektronik!', w - 80).forEach((z, i) => g.fillText(z, 40, 160 + i * 44));
  p.knoepfe = []; knopfMalen(g, 40, h - 100, 420, 64, 'ZUR ELEKTRONIK', 'cyan', 18); let weiter = false; p.knoepfe.push({ x: 40, y: h - 100, w: 420, h: 64, aktion: () => { weiter = true; } });
  p.auf(); klick(p.mesh, null, null, { poke: true });
  await sicht.blende(0, .6); await bis(() => weiter); await sicht.blende(1, .5); entklick(p.mesh); p.mesh.removeFromParent();
  scene.background = new THREE.Color(0x9fd3ea);
  return 'elektro';
}

async function spiel() {
  const ergebnis = [];
  const testSzene = new URLSearchParams(location.search).get('szene');
  if (testSzene) sicht.augen(1);
  if (testSzene === 'sps') { const w = gruppe(); w.add(licht(0xffffff, 0x445566, 1.4)); const d = person({ name: 'Dominik' }); d.g.position.set(.9, 0, -1.4); blick.pitch = -.05; spieler.position.z = .32; await sicht.blende(0, .2); await spsEditor(d, () => {}, () => {}, () => {}, { x: 0, z: -.3 }); return zeugnis('elektro', ergebnis); }
  if (testSzene === 'werk') { await werkEinsatz(ergebnis); return zeugnis('mechanik', ergebnis); }
  if (testSzene === 'anlage') { await anlage(ergebnis); return zeugnis('elektro', ergebnis); }
  if (testSzene === 'schweissen') { const w = gruppe(); w.add(licht(0xffffff, 0x445566, 1.4)); scene.add(w); const d = person({ name: 'Dirk' }); await schweissen(w, d, ergebnis, () => {}); return zeugnis('mechanik', ergebnis); }
  let beruf = await praktikum();
  if (beruf === 'mechanik') await mechanik(ergebnis);
  if (beruf === 'elektro') { await elektro(ergebnis); await anlage(ergebnis); }
  await zeugnis(beruf, ergebnis);
}

/* ---------- Start ---------- */
const vrBtn = document.getElementById('vrBtn'), vrInfo = document.getElementById('vrInfo');
let gestartet = false;
async function los() {
  if (gestartet) return; gestartet = true; Ton.an(); const cb = document.getElementById('stimmeAn'); Stimme.an = !cb || cb.checked;
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  document.getElementById('start').remove();
  spiel().catch(e => { console.error(e); const i = document.createElement('div'); i.style.cssText = 'position:fixed;top:10px;left:10px;background:#e2453b;color:#fff;padding:8px;z-index:9'; i.textContent = 'Fehler: ' + e.message; document.body.appendChild(i); });
}
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!window.__xrSession) vrInfo.textContent = ok ? 'VR-Brille erkannt. Setz Dich hin und tipp auf „In VR starten“!' : 'Keine VR-Brille erkannt. Du kannst am Bildschirm spielen.'; }).catch(() => {});
else vrInfo.textContent = 'Dieser Browser kann kein WebXR. Am Bildschirm geht es trotzdem.';
async function vrMitSitzung(s) { try { Ton.an(); await vrStarten(s); los(); } catch (e) { vrInfo.textContent = 'VR konnte nicht starten: ' + e.message; } }
// Klick nach dem Laden: Sitzung direkt im Klick anfragen
window.__vrStart = () => vrMitSitzung(null);
// Klick vor dem Laden: Sitzung wurde schon angefragt, jetzt übernehmen
window.__vrSessionDa = () => vrMitSitzung(window.__xrSession);
if (window.__xrSession) window.__vrSessionDa();
document.getElementById('pcBtn').onclick = () => { document.getElementById('hinweis').hidden = false; setTimeout(() => document.getElementById('hinweis').hidden = true, 9000); los(); };
window.__vr3 = { scene, kamera, THREE, spieler };
