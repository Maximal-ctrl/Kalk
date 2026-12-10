/* ===================== Daten ===================== */
const KARRIERE = 'https://www.schaeferkalk.de/de/karriere';
const BERUFE = [
  { id: 'anlagenfuehrer', titel: 'Maschinen- und Anlagenführer/-in', kurz: 'Du überwachst und steuerst die Anlagen, in denen aus Kalkstein fertige Produkte werden, und behebst Störungen im laufenden Betrieb.', dauer: '2 Jahre', url: KARRIERE + '/ausbildung/maschinen-und-anlagenfuehrer-mwd' },
  { id: 'industriemechanik', titel: 'Industriemechaniker/-in', kurz: 'Du hältst Maschinen und Anlagen in Schuss, setzt Teile instand und baust auch ganze Anlagen neu, von der Werkstatt über die Öfen bis in den Steinbruch.', dauer: '3,5 Jahre', url: KARRIERE + '/ausbildung/industriemechaniker-mwd' },
  { id: 'elektronik', titel: 'Elektroniker/-in für Betriebstechnik', kurz: 'Du montierst Anlagenteile, nimmst sie in Betrieb und programmierst die Steuerungen, die in der Produktion laufen.', dauer: '3,5 Jahre', url: KARRIERE + '/ausbildung/elektroniker-fuer-betriebstechnik-mwd' },
  { id: 'labor', titel: 'Chemielaborant/-in', kurz: 'Du prüfst und analysierst die Qualität der Produkte im Labor.', dauer: '3,5 Jahre', url: KARRIERE + '/ausbildung/chemielaborant-mwd' },
  { id: 'kaufmann', titel: 'Industriekaufmann/-frau', kurz: 'Du begleitest den kaufmännischen Weg vom Kalkstein bis zum beladenen Lkw, etwa in Vertrieb, Logistik oder Einkauf.', dauer: '3 Jahre', url: KARRIERE + '/ausbildung/industriekaufleute-mwd' }
];
const beruf = id => BERUFE.find(b => b.id === id) || BERUFE[0];

const STATIONEN = [
  { id: 'sprengen', nr: 1, titel: 'Bohren und Sprengen', kurz: 'Plane die Bohrlöcher, bohre und lade, sperr den Sprengbereich ab und spreng die Wand.', beruf: 'industriemechanik', code: '1', fundort: 'Sprengprotokoll', ziel: 170, limit: 280, npc: 'anke', ort: [58, 34],
    fakt: 'Zünden darf im Steinbruch nur, wer als Sprengberechtigte/r ausgebildet ist. Vorher wird der Sperrbereich geräumt und das Warnsignal gegeben.' },
  { id: 'bagger', nr: 2, titel: 'Bagger und Laden', kurz: 'Belade den SKW mit dem Hydraulikbagger: voll, gleichmäßig und ohne Risiko für den Fahrer.', beruf: 'anlagenfuehrer', code: '8', fundort: 'Ladeanzeige', ziel: 100, limit: 170, npc: 'bernd', ort: [96, 90],
    fakt: 'Steine, die zu groß für den Brecher sind, heißen im Steinbruch Knäpper. Sie werden aussortiert, bevor sie den Brecher verstopfen.' },
  { id: 'skw', nr: 3, titel: 'SKW-Fahrt', kurz: 'Bring den vollen SKW, unseren großen Muldenkipper, die Rampe hoch und kipp die Ladung an der Kippstelle ab.', beruf: 'anlagenfuehrer', code: '6', fundort: 'Anzeige an der Kippstelle', ziel: 120, limit: 190, npc: 'bernd', ort: [150, 62],
    fakt: 'Ein SKW wie dieser wiegt leer rund 45 Tonnen. Voll beladen sind es rund 110 Tonnen, deshalb ist der Bremsweg so lang.' },
  { id: 'band', nr: 4, titel: 'Brecher und Förderband', kurz: 'Fahr die Bandanlage in der richtigen Reihenfolge an, behebe eine Störung sicher und halte das Band gleichmäßig voll.', beruf: 'elektronik', code: '0', fundort: 'Schaltschrank', ziel: 90, limit: 160, npc: 'mia', ort: [214, 84],
    fakt: 'Wer an einer Anlage arbeitet, hängt sein eigenes Schloss an den Hauptschalter. Erst wenn alle Schlösser ab sind, kann sie wieder laufen.' },
  { id: 'werkstatt', nr: 5, titel: 'Ein Herz schweißen', kurz: 'Zeig in der Lehrwerkstatt, dass Deine Naht hält, und schweiß ein Herz aus Stahlblech.', beruf: 'industriemechanik', code: '♥', fundort: 'Werkstück', ziel: 75, limit: 125, npc: 'dirk', ort: [150, 178],
    fakt: 'Der Lichtbogen beim Schweißen wird mehrere tausend Grad heiß und ist so hell, dass er ohne Schweißhelm die Augen verletzt.' },
  { id: 'labor', nr: 6, titel: 'Labor: Kalkprobe', kurz: 'Prüf eine Probe Branntkalk aus dem Ofen und sag dem Leitstand, was zu tun ist.', beruf: 'labor', code: '9', fundort: 'Prüfbericht', ziel: 95, limit: 160, npc: 'aylin', ort: [226, 184],
    fakt: 'Im Ofen wird aus Kalkstein Branntkalk, dabei entweicht CO₂. Kommt Branntkalk an Wasser, wird er zu Löschkalk und dabei richtig heiß.' },
  { id: 'leitstand', nr: 7, titel: 'Leitstand: Ofen fahren', kurz: 'Stell den Kalkofen nach dem Laborbefund neu ein und halt ihn im grünen Bereich.', beruf: 'anlagenfuehrer', code: '9', fundort: 'Monitor', ziel: 85, limit: 140, npc: 'olaf', ort: [290, 100],
    fakt: 'Kalkstein wird bei rund 900 bis 1.200 Grad gebrannt. Aus 100 kg Kalkstein werden dabei nur rund 56 kg Branntkalk, der Rest geht als CO₂ weg.' },
  { id: 'verladung', nr: 8, titel: 'Verladung: 24 t PCC', kurz: 'Stell den Silo-Lkw richtig unter die Verladung und füll genau 24 Tonnen PCC ein.', beruf: 'kaufmann', code: '%', fundort: 'Lieferschein', ziel: 85, limit: 140, npc: 'kemal', ort: [338, 148],
    fakt: 'PCC heißt gefälltes Calciumcarbonat. Es steckt zum Beispiel in Papier, Farben, Kunststoffen und Lebensmitteln.' }
];
const ZEICHEN = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '♥', '%', '▲', '●', '■', '★', '◆', '✚'];
const LOESUNG = STATIONEN.map(s => s.code);
const ST_IMPL = {};

/* ===================== Spielstand ===================== */
const Game = {
  szene: null, modus: 'schicht', ergebnisse: {}, schicht: 900, rest: 900, uhrLaeuft: false, funkGesagt: {}, auswahl: 0, startZeit: 0, spielzeit: 0,
  neu(erkunden) {
    this.modus = erkunden ? 'erkunden' : 'schicht';
    this.ergebnisse = {}; this.rest = this.schicht; this.funkGesagt = {}; this.auswahl = 0; this.spielzeit = 0; this.uhrLaeuft = false;
    this.zettelAnzeigen(); this.uhrAnzeigen();
  },
  fertigAnzahl() { return STATIONEN.filter(s => this.ergebnisse[s.id]).length; },
  offen(i) { return this.modus === 'erkunden' || i === 0 || !!this.ergebnisse[STATIONEN[i - 1].id]; },
  naechste() { const i = STATIONEN.findIndex(s => !this.ergebnisse[s.id]); return i < 0 ? 7 : i; },
  uhrzeit() { const vergangen = this.schicht - this.rest; const min = 6 * 60 + vergangen / this.schicht * 8 * 60; return min; },
  uhrText(min) { const h = Math.floor(min / 60), m = Math.floor(min % 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); },
  uhrAnzeigen() {
    const u = $('#uhr'); if (!u) return;
    if (this.modus === 'erkunden') { u.querySelector('b').textContent = '—:—'; u.querySelector('small').textContent = 'ohne Uhr'; u.className = 'rahmen'; return; }
    const min = this.uhrzeit(); u.querySelector('b').textContent = this.uhrText(min);
    if (this.rest > 0) { const s = Math.ceil(this.rest); u.querySelector('small').textContent = 'Abfahrt in ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); u.className = 'rahmen' + (this.rest < 90 ? ' knapp' : ''); }
    else { const s = Math.floor(-this.rest); u.querySelector('small').textContent = 'Überstunden ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); u.className = 'rahmen ueber'; }
  },
  uhrTick(dt) {
    if (this.modus !== 'schicht' || !this.uhrLaeuft || UI.fensterOffen() || document.hidden) return;
    this.rest -= dt; this.spielzeit += dt;
    const min = this.uhrzeit();
    const funk = [[12 * 60, 'Hier Leitstand. Es ist zwölf, um zwei kommt der Lkw dran.'], [13 * 60, 'Noch eine Stunde bis zur Abfahrt.'], [13.5 * 60, 'Noch eine halbe Stunde. Der Fahrer ist schon auf dem Hof.'], [14 * 60, 'Es ist zwei. Der Fahrer wartet und trinkt solange einen Kaffee. Mach in Ruhe fertig.']];
    for (const [t, txt] of funk) if (min >= t && !this.funkGesagt[t]) { this.funkGesagt[t] = 1; if (!UI.blaseWeiter) UI.sprich('olaf', txt, { warten: false, funk: true, dauer: 5 }); }
  },
  zettelAnzeigen(blitzId) {
    const sp = document.querySelectorAll('#zettel span');
    STATIONEN.forEach((s, i) => { const e = this.ergebnisse[s.id]; sp[i].textContent = e ? s.code : ''; sp[i].className = e ? 'da' : ''; if (blitzId === s.id) { void sp[i].offsetWidth; sp[i].classList.add('blitz'); } });
  },
  zettelZeigen() {
    if (this.szene && this.szene.name === 'station') return;
    const zeilen = STATIONEN.map(s => { const e = this.ergebnisse[s.id]; return `<li><span>${s.nr}. ${esc(s.titel)}<br><small class="fein">${e ? (e.uebersprungen ? 'übersprungen' : sterneHtml(e.sterne)) : 'noch offen'}</small></span><b>${e ? esc(s.code) : '·'}</b></li>`; }).join('');
    const f = UI.fenster(`<h2 class="ue">Laufzettel · Erste Schicht</h2><p class="text">Jede Station stempelt Dir einen Code-Teil. Am Ende gibst Du den Code an der Waage ein, immer dem Weg des Steins nach.</p><ul class="liste">${zeilen}</ul><button class="knopf">Schließen</button>`);
    f.querySelector('.knopf').onclick = () => { Snd.klick(); UI.fensterZu(); };
    this.fensterEsc = () => UI.fensterZu();
  },
  menue() {
    const inStation = this.szene && this.szene.name === 'station';
    const f = UI.fenster(`<h2 class="ue">Pause</h2>
      <div class="reihe" style="flex-direction:column">
        <button class="knopf" data-a="weiter">Weiter spielen</button>
        ${inStation ? '<button class="knopf zweit" data-a="neu">Station neu starten</button><button class="knopf zweit" data-a="skip">Station überspringen</button><button class="knopf zweit" data-a="plan">Zum Werksplan</button>' : ''}
        <button class="knopf zweit" data-a="ton">Ton ${Snd.an ? 'aus' : 'an'}</button>
        <button class="knopf zweit" data-a="start">Zum Startbildschirm</button>
      </div><p class="fein">Inoffizieller Fan-Nachbau des Spiels „Steh auf Kalk“. Keine offizielle Seite von SCHAEFER KALK.</p>`);
    f.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      Snd.klick(); const a = b.dataset.a; UI.fensterZu();
      if (a === 'ton') { Snd.setzeAn(!Snd.an); UI.tonAnzeigen(); }
      if (a === 'neu') Station.neuStarten();
      if (a === 'skip') Station.ueberspringen();
      if (a === 'plan') Station.abbrechen(), Plan.starten();
      if (a === 'start') { if (inStation) Station.abbrechen(); Titel.starten(); }
    });
    this.fensterEsc = () => UI.fensterZu();
  },
  wechsel(szene) {
    if (this.szene && this.szene.verlassen) this.szene.verlassen();
    this.szene = szene; Teilchen.leeren(); if (typeof Teile3D !== 'undefined') Teile3D.leeren(); In.joyErlaubt = false; joyHint.style.display = 'none';
    UI.knoepfe([]); UI.aufgabe(null);
    if (szene.betreten) szene.betreten();
    layout(); Blende.start();
  },
  zeiger(art, x, y) { if (UI.fensterOffen()) return; if (this.szene && this.szene.zeiger) this.szene.zeiger(art, x, y); },
  punkte() { return STATIONEN.reduce((s, st) => s + (this.ergebnisse[st.id]?.punkte || 0), 0); },
  empfehlung() {
    const m = new Map();
    STATIONEN.forEach((s, i) => { const e = this.ergebnisse[s.id]; if (!e || e.uebersprungen) return; const w = .7 * e.sterne / 3 + .3 * e.punkte / 1000; const a = m.get(s.beruf) || { summe: 0, anz: 0, reihe: -1 }; a.summe += w; a.anz++; a.reihe = Math.max(a.reihe, i); m.set(s.beruf, a); });
    const l = [...m.entries()].map(([id, a]) => ({ id, wert: a.summe / a.anz, reihe: a.reihe })).sort((a, b) => b.wert - a.wert || b.reihe - a.reihe);
    const erster = beruf(l[0]?.id || 'anlagenfuehrer');
    const zweiter = beruf(l[1]?.id || BERUFE.find(b => b.id !== erster.id).id);
    return { erster, zweiter };
  }
};
function sterneHtml(n, gross = false) { return `<span class="sterne${gross ? ' gross' : ''}">${[0, 1, 2].map(i => `<i class="${i < n ? 'an' : ''}"></i>`).join('')}</span>`; }

/* Bayer-Blende zwischen Szenen */
const Blende = { t: 1, start() { this.t = 0; }, draw(dt) { if (this.t >= 1) return; this.t = Math.min(1, this.t + dt * 2.6); const a = 1 - this.t; g.fillStyle = P.nacht; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 4) { const b = BAYER[(x / 4 & 3) + ((y & 3) << 2)]; if (b < a) g.fillRect(x, y, 4, 1); } } };

/* ===================== Landschaft (Titel & Plan) ===================== */
let WAAGE_ORT = [367, 210];
function werksplanZeichnen(t, hervor = -1, auswahl = -1, fertig = {}, ohneMarker = false) {
  if (D3.laeuft) {
    const k = KARTE.kam; k.auge = [10 + Math.sin(t * .12) * 18, 215, 215]; himmel(H, t);
    if (D3.render(KARTE.wurzel, k)) g.drawImage(D3.canvas, 0, 0);
    for (const st of STATIONEN) { const [x, y] = D3.projiziere(k, ...KARTE.ORTE_W[st.id]); st.boden = [x, y]; st.ort = [Math.round(x), Math.round(y - 16)]; }
    const [wx, wy] = D3.projiziere(k, ...KARTE.ORTE_W.waage); WAAGE_ORT = [Math.round(wx), Math.round(wy)];
    const [lx, ly] = D3.projiziere(k, ...KARTE.bruchMitte); schild('LAYBRUCH', lx, ly - 4, P.nacht, P.kalk);
    if (Game.fertigAnzahl() === 8) schild('WAAGE', wx, wy - 14, P.gelb, '#000');
  } else werksplan2d(t);
  if (!ohneMarker) werksplanMarker(t, hervor, auswahl, fertig);
}
function werksplan2d(t) {
  // Grund
  R(0, 0, W, H, '#7fa24a');
  for (let i = 0; i < 700; i++) { const x = (i * 173) % W, y = (i * 97 + (i >> 3) * 13) % H; R(x, y, 2, 1, i % 3 ? '#759a42' : '#8aad55'); }
  // Wald oben/rechts
  for (let i = 0; i < 90; i++) { const x = (i * 97) % 410 - 5, y = (i * 53) % 46 - 6; if (x > 150 && x < 400 && y < 30 || x > 360) baum(x, y + (x > 360 ? (i * 31) % 240 : 0)); }
  // Steinbruch (Laybruch)
  const stufen = [['#e6e1d3', 6, 8, 150, 118], ['#d9d4c4', 14, 18, 134, 100], ['#c8c2b0', 22, 30, 118, 80], ['#bdb6a2', 30, 44, 100, 58]];
  for (const [c, x, y, w, h] of stufen) { R(x, y, w, h, c); R(x, y + h - 2, w, 2, hell(c, .82)); }
  for (let i = 0; i < 160; i++) { const x = 8 + (i * 61) % 146, y = 10 + (i * 37) % 112; R(x, y, 2, 2, i % 2 ? '#c8c2b0' : '#f0ece2'); }
  R(70, 70, 40, 18, '#9fb7c9'); // Tümpel
  // Rampe
  poly([[140, 100], [158, 96], [178, 66], [170, 62]], '#bdb6a2');
  // Straßen
  const str = '#5d5a55';
  R(150, 120, 6, 110, str); R(150, 222, 240, 6, str); R(150, 140, 200, 5, str); R(250, 60, 5, 165, str); R(320, 100, 5, 125, str);
  for (let x = 152; x < 390; x += 10) R(x, 224, 5, 1, '#d8d3c6');
  // Brecher + Bänder
  gebaeude(166, 48, 26, 22, '#d8d0b8', '#8a7a5c');
  linie(190, 60, 226, 86, '#2a2c30', 3); linie(226, 86, 270, 74, '#2a2c30', 3);
  gebaeude(218, 76, 16, 14, '#c9cdd1', '#4f5a62'); // Sieb
  // Werk: Öfen
  for (let i = 0; i < 3; i++) { const x = 270 + i * 14; R(x, 50, 10, 52, '#e6e1d3'); R(x, 50, 10, 3, '#b9b2a0'); R(x + 7, 50, 3, 52, '#c9c4b6'); rauch(x + 5, 46, t + i); }
  gebaeude(262, 98, 56, 18, '#f4f2ec', '#0460ad'); // Leitstand
  // Werkstatt, Labor
  gebaeude(128, 160, 46, 24, '#d9d4c4', '#33475b'); T('WERKSTATT', 151, 188, P.kalk, 1, 'c', '#000');
  gebaeude(206, 168, 40, 22, '#f4f2ec', '#0460ad'); T('LABOR', 226, 193, P.kalk, 1, 'c', '#000');
  // Silos Verladung
  for (let i = 0; i < 3; i++) { R(330 + i * 12, 112, 10, 34, '#e6e1d3'); R(330 + i * 12, 108, 10, 4, '#c9c4b6'); }
  gebaeude(326, 144, 44, 14, '#c9cdd1', '#4f5a62');
  // Waage + Tor
  R(352, 208, 30, 10, '#4f5a62'); R(354, 210, 26, 6, '#7d8a93'); T('WAAGE', 367, 200, P.kalk, 1, 'c', '#000');
  R(384, 216, 2, 16, '#e2453b'); for (let i = 0; i < 4; i++) R(386 + i * 3, 218, 3, 2, i % 2 ? '#fff' : '#e2453b');
  T('LAYBRUCH', 80, 12, P.nacht, 1, 'c');
}
function werksplanMarker(t, hervor, auswahl, fertig) {
  // Marker
  STATIONEN.forEach((s, i) => {
    const [x, y] = s.ort, e = fertig[s.id], offen = Game.offen(i);
    const r = 7, bl = i === hervor && Math.floor(t * 2.5) % 2 === 0;
    if (D3.laeuft && s.boden) { linie(s.boden[0], s.boden[1], x, y, '#000', 1); R(s.boden[0] - 1, s.boden[1] - 1, 3, 3, '#000'); }
    kreis(x, y + 1, r + 2, '#00000066'); kreis(x, y, r + 1, '#000');
    kreis(x, y, r, e ? P.gruen : offen ? (bl ? P.cyanH : P.cyan) : P.grau);
    T(e ? s.code : String(s.nr), x + 1, y - 2, e ? '#fff' : offen ? P.blau : '#3a4247', 1, 'c');
    if (i === auswahl) { rahmen(x - r - 4, y - r - 4, r * 2 + 9, r * 2 + 9, P.gelb); rahmen(x - r - 5, y - r - 5, r * 2 + 11, r * 2 + 11, '#000'); }
    if (i === hervor) pfeilRunter(x, y - r - 3, t);
  });
}
function baum(x, y) { R(x + 2, y + 6, 2, 3, '#5a3a22'); R(x, y + 2, 6, 5, '#3f6e2a'); R(x + 1, y, 4, 3, '#4f8434'); PX(x + 1, y + 2, '#5f9a3e'); }
function gebaeude(x, y, w, h, wand, dach) { R(x + 2, y + 2, w, h, '#00000040'); R(x, y, w, h, wand); R(x, y, w, 3, dach); for (let i = x + 4; i < x + w - 4; i += 7) R(i, y + 7, 3, 3, '#9fd3ea'); }
function rauch(x, y, t) { for (let i = 0; i < 4; i++) { const p = (t * .6 + i / 4) % 1; const r = 2 + p * 4; kreis(x + p * 10, y - p * 26, r, p > .7 ? '#e6eef3' : '#f4f6f8'); } }

/* ===================== Titel ===================== */
const Titel = {
  name: 'titel', t: 0, rand: P.nacht, vollbild: true,
  starten() { Game.wechsel(this); },
  betreten() {
    UI.zeigen('#hud', false); UI.zeigen('#kopf', false); UI.zeigen('#plan', false);
    let best = null; try { best = JSON.parse(localStorage.getItem('kalkwerk-beste') || 'null'); } catch (e) {}
    const f = UI.fenster(`
      <h1 class="wort">STEH AUF KALK</h1>
      <p class="sub">Deine erste Schicht bei SCHAEFER KALK</p>
      <p class="hinweis">Eigene Version des Ausbildungsspiels, gebaut zum Testen und Verbessern.</p>
      <p class="text">In rund 15 Minuten erlebst Du eine Schicht im Kalkwerk Hahnstätten und packst an acht Stationen selbst mit an, vom Bohren und Sprengen im Steinbruch bis zur Verladung. Dabei sammelst Du den Code, mit dem um 14 Uhr ein Lkw das Werk verlassen darf. Am Ende siehst Du, welcher Beruf zu Dir passen könnte.</p>
      <button class="knopf gross" id="los">Schicht starten<kbd class="nur-rechner">Enter</kbd></button>
      <button class="knopf zweit gross" id="erk">Werk erkunden</button>
      <p class="notiz">Mit „Werk erkunden“ sind alle Stationen sofort offen, und die Uhr läuft nicht.</p>
      <div class="fuss2"><p>${IST_TOUCH ? 'Am Handy am besten quer halten.' : 'Am Rechner mit Maus und Tastatur.'}${best ? ` Deine Bestleistung: <b>${best.punkte} Punkte</b>.` : ''}</p><div class="hashtag">#ICH<b>STEH AUF KALK</b></div></div>`, { unten: true, klasse: 'titelkarte' });
    const los = erk => { Snd.entsperren(); Snd.ok(); Game.neu(erk); UI.fensterZu(); if (erk) Plan.starten(0); else { Game.uhrLaeuft = true; Station.starten(STATIONEN[0]); setTimeout(() => UI.sprich('olaf', 'Moin! Um 14 Uhr muss ein Lkw raus. Sammel an 8 Stationen den Code. Los geht’s!', { warten: false, funk: true, dauer: 4 }), 400); } };
    f.querySelector('#los').onclick = () => los(false);
    f.querySelector('#erk').onclick = () => los(true);
    this.fensterEsc = null;
  },
  update(dt) { this.t += dt; },
  draw() {
    const t = this.t;
    if (D3.laeuft && typeof KARTE !== 'undefined') {
      const k = KARTE.kam, w = t * .045, r = 300;
      k.auge = [40 + Math.sin(w) * r, 175, -15 + Math.cos(w) * r]; himmel(H, t);
      if (D3.render(KARTE.wurzel, k)) g.drawImage(D3.canvas, 0, 0);
      return;
    }
    if (D3.laeuft) {
      const ts = titelSzene(), x = ((t * 22) % (W + 120)) - 100;
      ts.skw.wurzel.pos[0] = x; for (const r of ts.skw.raeder) r.rot[2] = x * .12;
      zeichne3D(ts.wurzel, ts.kam, () => himmel(130, t), () => { for (let i = 0; i < 3; i++) rauch(297 + i * 26, 14, t + i * .7); });
      Teilchen.update(1 / 60); if (Math.random() < .3) Teilchen.neu(x + 6, 190, rnd(-8, -2), rnd(-6, -2), '#d9d4c4', 1, { gr: 2, schwer: -2, wachs: 2 }); Teilchen.draw();
      return;
    }
    himmel(110, t);
    // Hügel
    for (let x = 0; x < W; x++) { const h = 70 + Math.sin(x * .02) * 10 + Math.sin(x * .05 + 1) * 5; R(x, h, 1, 120, '#6f9a3c'); }
    for (let x = 0; x < W; x += 9) baum(x + Math.sin(x) * 3, 66 + Math.sin(x * .02) * 10);
    // Steinbruchwand
    poly([[0, 92], [160, 80], [230, 96], [230, 240], [0, 240]], '#e6e1d3');
    for (let i = 0; i < 5; i++) { R(0, 104 + i * 22, 230 - i * 6, 3, '#c8c2b0'); dither(0, 107 + i * 22, 230 - i * 6, 19, '#d9d4c4', .35); }
    // Werk rechts
    for (let i = 0; i < 3; i++) { const x = 268 + i * 26; R(x, 40, 18, 110, '#f4f2ec'); R(x + 13, 40, 5, 110, '#d9d4c4'); R(x - 2, 36, 22, 5, '#b9b2a0'); rauch(x + 9, 32, t + i * .7); }
    R(240, 120, 160, 60, '#d9d4c4'); R(240, 120, 160, 4, P.blau);
    for (let x = 246; x < 396; x += 12) R(x, 132, 6, 6, '#9fd3ea');
    R(230, 180, 170, 60, '#8a8579'); R(0, 196, W, 44, '#8a8579'); dither(0, 196, W, 44, '#7a766b', .3);
    // fahrender SKW
    const x = ((t * 22) % (W + 120)) - 100;
    skwSeite(x, 196, 1, 0, true);
    Teilchen.update(1 / 60); if (Math.random() < .3) Teilchen.neu(x + 6, 193, rnd(-8, -2), rnd(-6, -2), '#d9d4c4', 1, { gr: 2, schwer: -2, wachs: 2 });
    Teilchen.draw();
  }
};

/* SKW (Muldenkipper) in Seitenansicht. x = hinteres Ende, y = Bodenlinie */
function skwSeite(x, y, s = 1, kipp = 0, voll = false, rad = 0) {
  const k = P.kat, kD = P.katD;
  // Rahmen
  R(x + 6 * s, y - 16 * s, 70 * s, 5 * s, '#3a3d42');
  // Mulde (kippbar um hinteres Ende)
  g.save(); g.translate(x + 4 * s, y - 15 * s); g.rotate(-kipp);
  poly([[0, 0], [56 * s, 0], [62 * s, -16 * s], [-2 * s, -18 * s]], kD);
  poly([[2 * s, -2 * s], [54 * s, -2 * s], [59 * s, -15 * s], [0, -16 * s]], k);
  for (let i = 1; i < 5; i++) R(i * 11 * s, -15 * s, 2 * s, 13 * s, kD);
  if (voll) { poly([[0, -16 * s], [59 * s, -15 * s], [50 * s, -22 * s], [26 * s, -25 * s], [8 * s, -21 * s]], '#e6e1d3'); PX(20 * s, -21 * s, '#c8c2b0'); }
  R(56 * s, -22 * s, 10 * s, 4 * s, kD); // Schutzdach
  g.restore();
  // Kabine
  R(x + 62 * s, y - 30 * s, 14 * s, 14 * s, k); R(x + 65 * s, y - 28 * s, 9 * s, 6 * s, P.glas); R(x + 70 * s, y - 16 * s, 12 * s, 5 * s, kD);
  // Räder
  for (const rx of [x + 16 * s, x + 66 * s]) { kreis(rx, y - 8 * s, 8 * s, P.reifen); kreis(rx, y - 8 * s, 4 * s, '#6b6f75'); const a = rad; PX(rx + Math.cos(a) * 3 * s, y - 8 * s + Math.sin(a) * 3 * s, '#2a2c30'); }
}

/* ===================== Intro (Funk vom Leitstand) ===================== */
const Intro = {
  name: 'intro', t: 0,
  starten() { Game.wechsel(this); },
  async betreten() {
    UI.zeigen('#hud', true); UI.zeigen('#kopf', false); UI.zeigen('#plan', false);
    this.t = 0;
    await UI.sprich('olaf', 'Guten Morgen, hier ist der Leitstand. Schön, dass Du heute dabei bist.', { funk: true });
    await UI.sprich('olaf', 'Um 14 Uhr holt ein Lkw 24 Tonnen PCC ab. Raus darf er erst, wenn jede Station ihre Freigabe gegeben hat.', { funk: true });
    await UI.sprich('olaf', 'Jede Station stempelt Dir einen Code-Teil auf Deinen Laufzettel. Am Ende gibst Du den ganzen Code an der Waage ein.', { funk: true });
    await UI.sprich('olaf', 'Das ist Dein Laufzettel, oben neben der Uhr. Tipp drauf, wenn Du nachsehen willst, was noch fehlt.', { funk: true });
    await UI.sprich('olaf', "Los geht's im Laybruch, da wird heute gesprengt. Helm, Schutzbrille und Warnweste hast Du ja schon an.", { funk: true, knopf: 'Zum Werksplan' });
    Game.uhrLaeuft = true;
    Plan.starten();
  },
  update(dt) { this.t += dt; },
  draw() { werksplanZeichnen(this.t, -1, -1, {}); g.globalAlpha = .4; R(0, 0, W, H, P.nacht); g.globalAlpha = 1; }
};

/* ===================== Werksplan ===================== */
const Plan = {
  name: 'plan', t: 0,
  starten(auswahl) { if (auswahl != null) Game.auswahl = auswahl; else Game.auswahl = Game.naechste(); Game.wechsel(this); },
  betreten() {
    UI.zeigen('#hud', true); UI.zeigen('#kopf', false); UI.zeigen('#plan', true);
    this.karte(); this.panel();
    if (!this.resize) { this.resize = () => { if (Game.szene === this) this.layout(); }; addEventListener('resize', this.resize); }
    if (Game.fertigAnzahl() === 8 && !this.waageGesagt) { this.waageGesagt = true; UI.sprich('olaf', 'Alle Teile da. Ab zur Waage!', { warten: false, funk: true }); }
  },
  verlassen() { UI.zeigen('#plan', false); const k = $('#plankarte'); if (k) k.remove(); },
  karte() {
    let k = $('#plankarte'); if (k) k.remove();
    const pb = KARTE.planBild();
    k = el('div', ''); k.id = 'plankarte'; k.innerHTML = `<img alt="Werksplan" src="${pb.url}">`;
    const lab = (txt, ort) => { const d = el('div', 'lab', txt); d.style.left = ort[0] * 100 + '%'; d.style.top = ort[1] * 100 + '%'; k.appendChild(d); };
    lab('LAYBRUCH', [.37, .45]);
    STATIONEN.forEach((st, i) => {
      const o = pb.orte[st.id], e = Game.ergebnisse[st.id], offen = Game.offen(i);
      const m = el('button', 'mk' + (e && !e.uebersprungen ? ' fertig' : '') + (!offen ? ' zu' : '') + (i === Game.auswahl ? ' wahl' : '') + (i === Game.naechste() && !e ? ' naechste' : ''), e ? st.code : String(st.nr));
      m.style.left = o[0] * 100 + '%'; m.style.top = o[1] * 100 + '%'; m.title = st.titel;
      m.onclick = () => { Game.auswahl = i; Snd.klick(); this.karte(); this.panel(); };
      k.appendChild(m);
    });
    if (Game.fertigAnzahl() === 8) { const o = pb.orte.waage, m = el('button', 'mk waage', 'WAAGE'); m.style.left = o[0] * 100 + '%'; m.style.top = o[1] * 100 + '%'; m.onclick = () => { Snd.ok(); Waage.starten(); }; k.appendChild(m); }
    document.body.appendChild(k); this.pb = pb; this.layout();
  },
  layout() {
    const k = $('#plankarte'), p = $('#plan'); if (!k || !p) return;
    const pr = p.getBoundingClientRect(), vb = innerWidth, vh = innerHeight, ar = this.pb.b / this.pb.h;
    const hoch = matchMedia('(orientation:portrait)').matches;
    let x0 = 16, y0 = 64, x1 = hoch ? vb - 16 : pr.left - 28, y1 = hoch ? pr.top - 22 : vh - 24;
    let w = x1 - x0, h = w / ar; if (h > y1 - y0) { h = y1 - y0; w = h * ar; }
    k.style.width = Math.round(w) + 'px'; k.style.height = Math.round(h) + 'px';
    k.style.left = Math.round(x0 + (x1 - x0 - w) / 2) + 'px'; k.style.top = Math.round(y0 + (y1 - y0 - h) / 2) + 'px';
  },
  panel() {
    const p = $('#plan'), i = Game.auswahl, s = STATIONEN[i], e = Game.ergebnisse[s.id], offen = Game.offen(i), alle = Game.fertigAnzahl() === 8;
    const n = NPC[s.npc], b = beruf(s.beruf);
    p.innerHTML = `
      ${alle ? `<div class="hinweis" style="color:#c9e04a;box-shadow:inset 4px 0 0 #c9e04a;background:#c9e04a1a">Alle Code-Teile sind auf Deinem Laufzettel.</div><button class="knopf gelb gross" id="zurWaage">Zur Waage<kbd class="nur-rechner">W</kbd></button>` : ''}
      <p class="passt">Passt zu: ${esc(b.titel)}</p>
      <h3 class="steck-t">${esc(s.titel)}</h3>
      <p class="dauer">etwa ${String(Math.round(s.ziel / 60 * 2) / 2).replace('.', ',')} Minuten${e ? ' · ' + (e.uebersprungen ? 'übersprungen' : sterneHtml(e.sterne) + ' ' + e.punkte + ' Punkte') : ''}</p>
      <p class="text">${esc(s.kurz)}</p>
      <div class="wer"><img src="${portrait(s.npc)}" alt=""><span>${esc(n.kopf)}</span></div>
      ${offen ? `<button class="knopf gross ${e ? 'zweit' : ''}" id="losBtn">${e ? 'Noch mal spielen' : 'Zur Station fahren'}<kbd class="nur-rechner">Enter</kbd></button>` : `<p class="hinweis">Erst Station ${s.nr - 1} schaffen. Die nächste blinkt auf der Karte.</p>`}
      <div class="extra"><div class="z"><b><span class="tag">EXTRA</span>Freie Fahrt im Laybruch</b><button class="knopf klein" id="freiBtn">Frei fahren</button></div><p>Fahr ohne Aufgabe mit dem Muldenkipper durch den Laybruch. Zum Werksplan kommst Du jederzeit zurück.</p></div>
      <p class="fein">${IST_TOUCH ? 'Tipp auf eine Nummer auf der Karte.' : 'Wähl mit Klick oder den Tasten 1 bis 8, Enter fährt los.'}</p>`;
    const l = $('#losBtn'); if (l) l.onclick = () => this.los();
    const w = $('#zurWaage'); if (w) w.onclick = () => { Snd.ok(); Waage.starten(); };
    $('#freiBtn').onclick = () => { Snd.ok(); Station.starten({ ...STATIONEN[2], titel: 'Freie Fahrt im Laybruch', frei: true, limit: 1e9, ziel: 1e9 }); };
    requestAnimationFrame(() => this.layout());
  },
  los() { const i = Game.auswahl; if (!Game.offen(i)) { Snd.fehler(); return; } Snd.ok(); Station.starten(STATIONEN[i]); },
  taste(k) {
    if (UI.fensterOffen() || UI.blaseWeiter) return;
    if (/^[1-8]$/.test(k)) { Game.auswahl = +k - 1; Snd.klick(); this.karte(); this.panel(); }
    if (k === 'enter') this.los();
    if (k === 'a' || k === 'd') { Game.auswahl = (Game.auswahl + (k === 'd' ? 1 : 7)) % 8; Snd.klick(); this.karte(); this.panel(); }
    if (k === 'w' && Game.fertigAnzahl() === 8) Waage.starten();
  },
  zeiger() {},
  update(dt) { this.t += dt; Game.uhrTick(dt); },
  draw() { werksplanZeichnen(this.t, -1, -1, Game.ergebnisse, true); g.globalAlpha = .25; R(0, 0, W, H, P.nacht); g.globalAlpha = 1; }
};

/* ===================== Station (Rahmen für alle Minispiele) ===================== */
const ABBRUCH = { abbruch: true };
const Station = {
  name: 'station', def: null, rt: null, t: 0,
  starten(def) { this.def = def; Game.wechsel(this); },
  betreten() {
    const def = this.def;
    UI.zeigen('#hud', true); UI.zeigen('#plan', false); UI.zeigen('#kopf', true);
    const dh = $('#drehen'); if (dh) { dh.classList.add('an'); clearTimeout(this.drehT); this.drehT = setTimeout(() => dh.classList.remove('an'), 6000); }
    $('#kopf b').textContent = def.titel; $('#kopf small').textContent = def.frei ? 'Extra · ohne Uhr' : 'Passt zu: ' + beruf(def.beruf).titel;
    this.rt = { immer: 0, zeit: 0, fehler: 0, dialog: 0, warter: [], tot: false, fertig: false, uebernahmeLaeuft: false, fortschritt: 0 };
    const rt = this.rt;
    const api = this.api = {
      def, rt, touch: IST_TOUCH,
      get t() { return rt.zeit; },
      sag: (text, o = {}) => { if (rt.tot) return Promise.reject(ABBRUCH); rt.dialog++; const nr = rt.sagNr = (rt.sagNr || 0) + 1; const ges = Math.max(nr, rt.sagGes || nr); return UI.sprich(o.npc || def.npc, text, { dots: ges <= 16 ? [nr - 1, ges] : null, auto: true, ...o }).then(() => { rt.dialog--; if (rt.tot) throw ABBRUCH; }); },
      funk: (text, npc) => UI.sprich(npc || 'olaf', text, { warten: false, funk: true }),
      kurz: (text, npc) => { if (!rt.tot) UI.sprich(npc || def.npc, text, { warten: false }); },
      fehler: (text, npc) => { rt.fehler++; (rt.fehlerTexte = rt.fehlerTexte || []).push(text); Snd.fehler(); if (!rt.tot) UI.sprich(npc || def.npc, text, { warten: false, fehler: true }); },
      aufgabe: (rechner, touch, hilfe) => UI.aufgabe(IST_TOUCH && touch ? touch : rechner, hilfe),
      bis: fn => new Promise((res, rej) => { if (rt.tot) return rej(ABBRUCH); if (fn()) return res(); rt.warter.push({ fn, res, rej }); }),
      warte: s => { const ende = rt.immer + s; return api.bis(() => rt.immer >= ende); },
      knoepfe: l => UI.knoepfe(l), knopf: (k, o) => UI.knopfStatus(k, o),
      joystick: an => { In.joyErlaubt = an && IST_TOUCH; joyHint.style.display = an && IST_TOUCH ? 'grid' : 'none'; if (an) { joyHint.style.left = (innerWidth * .2 - 50) + 'px'; joyHint.style.top = Math.min(innerHeight - 130, L.y + L.h + 30) + 'px'; } },
      fortschritt: v => { if (v > (rt.fortschritt || 0) + .08 && v < 1 && !rt.tot) { const lob = ['Stark!', 'Nice, weiter so!', 'Sauber gemacht!', 'Läuft bei Dir!', 'Genau so!', 'Top!']; UI.sprich(def.npc, lob[Math.floor(Math.random() * lob.length)], { warten: false, dauer: 1.6 }); } rt.fortschritt = v; },
      wahl: (frage, optionen) => new Promise((res, rej) => {
        if (rt.tot) return rej(ABBRUCH);
        const f = UI.fenster(`<h2 class="ue">${esc(frage)}</h2>${optionen.map((o, i) => `<button class="knopf zweit" data-i="${i}" style="text-transform:none;font-family:var(--schrift);font-weight:600;font-size:16px;text-align:left">${i + 1}. ${esc(o)}</button>`).join('')}<p class="fein nur-rechner">Die Zahlen 1 bis ${optionen.length} gehen auch.</p>`);
        f.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { Snd.klick(); UI.fensterZu(); if (rt.tot) rej(ABBRUCH); else res(+b.dataset.i); });
        Game.fensterEsc = null;
      }),
      fertig: res => this.fertig(res)
    };
    this.impl = ST_IMPL[def.id](api);
    try { rt.sagGes = (this.impl.ablauf.toString().match(/api\.sag\(/g) || []).length; } catch (e) {}
    this.t = 0;
    const lauf = async () => {
      try { await this.impl.ablauf(); }
      catch (e) { if (e !== ABBRUCH) { console.error(e); } }
    };
    lauf();
  },
  verlassen() { this.toeten(); UI.zeigen('#kopf', false); UI.blaseZu(); In.joyErlaubt = false; if (this.impl && this.impl.aufraeumen) this.impl.aufraeumen(); },
  toeten() { const rt = this.rt; if (!rt || rt.tot) return; rt.tot = true; for (const w of rt.warter) w.rej(ABBRUCH); rt.warter = []; UI.blaseZu(); UI.aufgabe(null); UI.knoepfe([]); },
  abbrechen() { this.toeten(); },
  neuStarten() { const d = this.def; this.toeten(); if (this.impl && this.impl.aufraeumen) this.impl.aufraeumen(); this.impl = null; this.starten(d); },
  ueberspringen() {
    const d = this.def; this.toeten();
    if (!Game.ergebnisse[d.id]) Game.ergebnisse[d.id] = { geschafft: false, punkte: 0, sterne: 0, uebersprungen: true, zeit: 0 };
    Game.zettelAnzeigen(d.id); Plan.starten(Math.min(7, STATIONEN.indexOf(d) + 1));
  },
  async zeitUm() {
    const rt = this.rt; if (rt.uebernahmeLaeuft || rt.fertig) return;
    rt.uebernahmeLaeuft = true;
    for (const w of rt.warter) w.rej(ABBRUCH); rt.warter = [];
    rt.tot = true; UI.aufgabe(null); UI.knoepfe([]);
    await UI.sprich(this.def.npc, this.impl.uebernahmeText || 'Die Zeit ist um. Lass mich mal ran, den Rest mache ich für Dich fertig.');
    if (this.impl.uebernahme) await this.impl.uebernahme();
    this.fertig({ geschafft: false, qualitaet: rt.fortschritt * .5, erzwungen: true });
  },
  fertig(res) {
    const rt = this.rt, d = this.def; if (rt.fertig) return; rt.fertig = true;
    if (!res.erzwungen) { rt.tot = true; for (const w of rt.warter) w.rej(ABBRUCH); rt.warter = []; }
    UI.aufgabe(null); UI.knoepfe([]); In.joyErlaubt = false; joyHint.style.display = 'none';
    const q = clamp(res.qualitaet ?? 1, 0, 1);
    const n = clamp((d.limit - rt.zeit) / Math.max(1, d.limit - d.ziel), 0, 1);
    let sterne = res.geschafft ? (q >= .8 ? 3 : q >= .5 ? 2 : 1) : 0;
    const punkte = Math.round(400 * (res.geschafft ? 1 : 0) + 400 * q + 200 * (res.geschafft ? n : 0));
    const neu = { geschafft: !!res.geschafft, punkte, sterne, zeit: rt.zeit, qualitaet: q };
    const alt = Game.ergebnisse[d.id];
    const besser = !alt || alt.uebersprungen || neu.punkte > alt.punkte;
    if (besser) Game.ergebnisse[d.id] = neu;
    Game.zettelAnzeigen(d.id);
    const txt = ['Diesmal hat das Team übernommen. Den Code-Teil bekommst Du trotzdem.', 'Ein Stern. Geschafft ist geschafft, beim nächsten Mal holst Du mehr raus.', 'Zwei Sterne. Gut gemacht, mit etwas Übung wird es noch runder.', 'Drei Sterne. Sauberer geht es kaum.'][sterne];
    setTimeout(() => {
      Snd.stempel(); if (sterne >= 2) Snd.fanfare();
      const f = UI.fenster(`
        <p class="unter">Station ${d.nr} · ${esc(d.titel)}</p>
        ${sterneHtml(sterne, true)}
        <p class="text" style="text-align:center">${txt}</p>
        <div class="code-gross">${esc(d.code)}</div>
        <p class="text" style="text-align:center;font-size:15px">Code-Teil ${esc(d.code)} ist auf Deinem Laufzettel. Fundort: ${esc(d.fundort)}.</p>
        <div class="zahlen"><div><b>${punkte}</b><small>Punkte</small></div><div><b>${Math.floor(rt.zeit / 60)}:${String(Math.floor(rt.zeit % 60)).padStart(2, '0')}</b><small>Zeit</small></div><div><b>${rt.fehler}</b><small>Hinweise</small></div></div>
        ${!besser ? '<p class="fein" style="text-align:center">Dein früherer Versuch war besser und bleibt stehen.</p>' : ''}
        <div class="fakt"><b>ECHT JETZT?</b><p>${esc(d.fakt)}</p></div>
        <button class="knopf gross" id="weiter">${Game.fertigAnzahl() === 8 ? 'Ab zur Waage ▶' : 'Nächste Station ▶'}<kbd class="nur-rechner">Enter</kbd></button>
        <div class="reihe"><button class="knopf zweit klein" id="nochmal">Noch mal</button><button class="knopf zweit klein" id="plan">Werksplan</button></div>`);
      const weiter = () => { Snd.klick(); UI.fensterZu(); if (Game.fertigAnzahl() === 8) { Waage.starten(); return; } const n = Game.naechste(); if (n != null && Game.offen(n) && !Game.ergebnisse[STATIONEN[n].id]) Station.starten(STATIONEN[n]); else Plan.starten(); };
      f.querySelector('#weiter').onclick = weiter; Game.fensterEsc = weiter;
      f.querySelector('#plan').onclick = () => { Snd.klick(); UI.fensterZu(); Plan.starten(Math.min(7, STATIONEN.indexOf(d) + 1)); };
      f.querySelector('#nochmal').onclick = () => { Snd.klick(); UI.fensterZu(); this.starten(d); };
    }, 700);
  },
  taste(k, e) { if (this.impl && this.impl.taste && !UI.fensterOffen()) this.impl.taste(k, e); },
  zeiger(art, x, y) { if (this.impl && this.impl.zeiger && this.rt && !this.rt.tot) this.impl.zeiger(art, x, y); },
  update(dt) {
    const rt = this.rt; if (!rt) return;
    Game.uhrTick(dt);
    if (!UI.fensterOffen()) {
      this.t += dt; rt.immer += dt; Teilchen.update(dt);
      if (rt.dialog === 0 && !rt.fertig && !rt.uebernahmeLaeuft) rt.zeit += dt;
      if (this.impl && this.impl.update) this.impl.update(dt, rt.tot && !rt.uebernahmeLaeuft);
      if (rt.warter.length) { const w = rt.warter; rt.warter = []; for (const x of w) { if (x.fn()) x.res(); else rt.warter.push(x); } }
      if (!rt.fertig && rt.zeit > this.def.limit) this.zeitUm();
    }
    const rest = Math.max(0, this.def.limit - rt.zeit), ku = $('#kopfUhr');
    ku.textContent = this.def.frei ? 'FREI' : Math.floor(rest / 60) + ':' + String(Math.floor(rest % 60)).padStart(2, '0');
    ku.className = rest < 20 ? 'knapp' : '';
  },
  draw() { if (this.impl) this.impl.draw(this.t); if (!this.impl || !this.impl.eigeneTeilchen) Teilchen.draw(); }
};
