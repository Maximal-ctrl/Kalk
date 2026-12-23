
/* =========================================================================
   START: Welt in Schritten bauen (Ladebalken), Spielstand laden, VR / PC
   ========================================================================= */
let weltFertig = false, geladen = false;
const welt = (async () => {
  const pause = () => new Promise(r => setTimeout(r, 0)), info = t => { const el = $('#ladeInfo'); if (el) el.textContent = t; const l = $('#ladenText2'); if (l) l.textContent = t; };
  geladen = laden(); if (!geladen) feldStartZustand();
  const schritte = [['Gelände', bodenBauen], ['Feldwege', wegeBauen], ['Felder', () => FELDER.forEach(feldBauen)], ['Hof', hofBauen], ['Kühe', kueheBauen], ['Wald und Hecken', baeumePflanzen], ['Wiesen', grasStreuen], ['Kalkwerk am Horizont', fernBauen]];
  for (let i = 0; i < schritte.length; i++) { info(`Der Hof wird gebaut … ${Math.round(i / schritte.length * 100)} % (${schritte[i][0]})`); await pause(); schritte[i][1](); }
  zusammenfassen(HOFGRUPPE);
  zusammenfassen(TRAKTOR, new Set([...TRAKTOR.userData.lenk, ...T_RAEDER.map(r => r.g), HAKEN]));
  zusammenfassen(DRESCHER, new Set([...DRESCHER.userData.lenk, ...D_RAEDER.map(r => r.g), schneidwerk, abtankRohr, tankFuellung]));
  zusammenfassen(schneidwerk, new Set([haspel])); zusammenfassen(haspel); for (const r of [...T_RAEDER, ...D_RAEDER]) zusammenfassen(r.g);
  for (const q of [TRAKTOR, DRESCHER]) q.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
  helferModelle(); karteBgMalen();
  // Fahrzeuge und Geräte hinstellen
  for (const k of Object.keys(geraetGruppen)) geraetParken(k); geraetAnhaengen(F.geraet);
  const aktiv = F.fz; STAND[aktiv] = { x: F.x, z: F.z, psi: F.psi }; for (const art of ['traktor', 'drescher']) standSetzen(art === 'traktor' ? TRAKTOR : DRESCHER, STAND[art], art);
  (aktiv === 'traktor' ? TRAKTOR : DRESCHER).add(KABINE); KABINE.position.copy(KAB_POS[aktiv]); zweitwagenHindernis(); F.y = hoehe(F.x, F.z); federung(1, 0);
  meldung(AUFTRAEGE[SP.auftrag].text, '#ffd21f', 1); terminalMalen(); kombiMalen(); await pause();
  renderer.setAnimationLoop(() => schritt()); weltFertig = true; info('Bereit!');
  if (geladen) { const sb = $('#stand'); if (sb) { sb.hidden = false; sb.textContent = `Spielstand gefunden: ${euro(SP.geld)}, Woche ${SP.woche}, ${SP.ernte.toFixed(1)} t geerntet. Es geht da weiter.`; } }
})();
function losGehts() { SP.aktiv = true; halleGemeldet = inZone(ZONEN.halle); meldung((SP.auftrag === 0 && !geladen ? 'Willkommen auf dem Kalk-Hof! ' : 'Weiter geht’s! ') + AUFTRAEGE[SP.auftrag].text, '#ffd21f', 14); }
async function vrLos(sitzung) {
  try { const s = sitzung || await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
    tonStart(); SCHUETTELN = +$('#schuetteln').value; qualitaetSetzen($('#grafik').value, true); sitzhoeheSetzen();
    if (!weltFertig) { $('#vrInfo').textContent = 'VR läuft – der Hof wird noch gebaut …'; await welt; }
    let raum = 'local-floor'; try { await s.requestReferenceSpace('local-floor'); } catch (e) { raum = 'local'; }
    renderer.xr.setReferenceSpaceType(raum); await renderer.xr.setSession(s);
    s.addEventListener('end', () => { if (window.__vrFrei) window.__vrFrei(); $('#start').hidden = false; SP.aktiv = false; vrMenuWeg(); kamera.position.copy(AUGE); speichern(); });
    $('#start').hidden = true; $('#menu').hidden = true; if (window.__ladenAus) window.__ladenAus();
    setTimeout(() => { sitzEinstellen(); vrMenu('KALK-HOF', ['Willkommen, Landwirt/-in! Lenkrad greifen (Faust), Fahrhebel rechts nach vorn = Tempo (bleibt stehen), zurückziehen = Bremse.', 'Taster: V/R Richtung · ARBEIT Gerät an · STOPP · MENÜ', 'Auftrag: ' + AUFTRAEGE[SP.auftrag].text], [{ text: 'LOS GEHT’S', aktion: losGehts }, { text: 'SITZ ANPASSEN', farbe: '#70ceec', aktion: () => { sitzEinstellen(); losGehts(); } }]); }, 600);
  } catch (e) { $('#vrInfo').textContent = 'VR konnte nicht starten: ' + e.message; if (window.__ladenFehler) window.__ladenFehler('VR konnte nicht starten: ' + e.message); }
}
window.__vrStart = () => vrLos(null);
window.__vrSessionDa = () => vrLos(window.__xrSession);
if (window.__xrSession) window.__vrSessionDa();
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!window.__xrSession) $('#vrInfo').textContent = ok ? 'VR-Brille erkannt. Setz Dich hin und tipp auf „In VR starten“!' : 'Keine VR-Brille erkannt. Du kannst am Bildschirm spielen.'; }).catch(() => {});
else $('#vrInfo').textContent = 'Dieser Browser kann kein WebXR. Am Bildschirm geht es trotzdem.';
async function pcStart() { if (window.__ladenAn) window.__ladenAn('Spiel startet …'); if (!weltFertig) await welt; if (window.__ladenAus) window.__ladenAus(); tonStart(); sitzhoeheSetzen(); SCHUETTELN = +$('#schuetteln').value; qualitaetSetzen($('#grafik').value, false); $('#start').hidden = true; $('#pcHud').hidden = false; if (matchMedia('(pointer:coarse)').matches) $('#touch').hidden = false; losGehts(); }
$('#pcBtn').onclick = pcStart;
{ const b = $('#neuBtn'); let sicher = false; b.onclick = () => { if (!sicher) { sicher = true; b.textContent = 'Wirklich alles löschen? Nochmal tippen!'; setTimeout(() => { sicher = false; b.textContent = 'Neues Spiel (Spielstand löschen)'; }, 4000); return; } neuesSpiel(); }; }
$('#menuZu').onclick = () => menuZu();
addEventListener('pagehide', () => { if (SP.aktiv) speichern(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && SP.aktiv) speichern(); });
window.__hof = { F, SP, FELDER, STAND, HELFER, AUFTRAEGE, schritt, bearbeiten, feldStat, zelleBei, arbeitUmschalten, geraetWaehlen, fahrzeugWechseln, zeitVorspulen, zumHof, helferStart, hauptMenu, halleMenu, helferMenu, speichern, laden, richtungSetzen, hoehe, blockiert,
  get lenk() { return lenkradWinkel; }, set lenk(v) { lenkradWinkel = v; }, dbg: { scene, renderer, THREE, kamera, rig, KABINE, TRAKTOR, DRESCHER, vrMenu, menuKnoepfe: () => menuKnoepfe, blick, qualitaetSetzen, get ansicht() { return ANSICHT; }, set ansicht(v) { ANSICHT = v; } } };
