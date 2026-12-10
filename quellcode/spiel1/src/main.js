/* ===================== Silo-Lkw (Seitenansicht), x = Heck ===================== */
function siloLkw(x, y, kipp = 0, rad = 0, plane = '#e6e1d3') {
  // Auflieger
  R(x + 4, y - 14, 92, 4, '#3a3d42');
  g.save(); g.translate(x + 6, y - 14); g.rotate(-kipp);
  R(0, -24, 84, 22, plane); R(0, -24, 84, 3, '#fbfcfc'); R(0, -5, 84, 3, '#c9c4b6');
  kreis(2, -13, 11, plane); kreis(82, -13, 11, plane);
  R(30, -27, 6, 3, '#7d8a93'); R(54, -27, 6, 3, '#7d8a93');
  g.restore();
  for (const rx of [x + 14, x + 24, x + 34]) { kreis(rx, y - 6, 6, P.reifen); kreis(rx, y - 6, 2, '#8a8f95'); }
  // Zugmaschine
  R(x + 96, y - 12, 26, 4, '#3a3d42');
  R(x + 104, y - 36, 20, 24, '#f4f2ec'); R(x + 112, y - 33, 11, 9, P.glas); R(x + 104, y - 14, 20, 3, P.blau);
  R(x + 120, y - 12, 6, 4, '#c9cdd1');
  for (const rx of [x + 100, x + 116]) { kreis(rx, y - 6, 6, P.reifen); kreis(rx, y - 6, 2, '#8a8f95'); PX(rx + Math.cos(rad) * 2, y - 6 + Math.sin(rad) * 2, '#000'); }
}

/* ===================== Waage (Finale) ===================== */
const Waage = {
  name: 'waage', t: 0, x: 150, faehrt: false, eingabe: [],
  starten() { Game.wechsel(this); },
  betreten() {
    UI.zeigen('#hud', true); UI.zeigen('#kopf', false); UI.zeigen('#plan', false);
    this.t = 0; this.x = 140; this.faehrt = false; this.eingabe = [];
    UI.sprich('uwe', 'Moin! Ich bin Uwe, ich fahr den Lkw. Gib mir die Freigabe, dann bin ich weg.', { warten: false, dauer: 4 });
    this.fenster();
  },
  fenster() {
    const tasten = ZEICHEN.map(z => `<button class="taste" data-z="${z}">${z}</button>`).join('');
    const f = UI.fenster(`<h2 class="ue">Freigabe an der Waage</h2>
      <p class="text">Gib die Code-Teile von Deinem Laufzettel ein, immer dem Weg des Steins nach.</p>
      <div class="slots">${Array.from({ length: 8 }, () => '<span></span>').join('')}</div>
      <div class="tasten">${tasten}</div>
      <div class="reihe"><button class="knopf zweit" id="loe">Löschen</button><button class="knopf" id="pruef">Prüfen<kbd class="nur-rechner">Enter</kbd></button></div>
      <p class="fein nur-rechner">Tastatur geht auch: Ziffern, % und H für ♥, Rücktaste löscht.</p>
      <button class="knopf zweit klein" id="zettelHilfe">Laufzettel ansehen</button>`, { unten: true });
    f.querySelectorAll('.taste').forEach(b => b.onclick = () => this.tippe(b.dataset.z));
    f.querySelector('#loe').onclick = () => { this.eingabe.pop(); Snd.klick(); this.zeigeSlots(); };
    f.querySelector('#pruef').onclick = () => this.pruefe();
    f.querySelector('#zettelHilfe').onclick = () => {
      Snd.klick();
      const z = STATIONEN.map(s => `${s.nr}. ${s.titel}: <b class="px">${Game.ergebnisse[s.id] ? esc(s.code) : '?'}</b>`).join('<br>');
      UI.sprich('uwe', 'Auf Deinem Laufzettel steht: ' + STATIONEN.map(s => s.nr + ' → ' + (Game.ergebnisse[s.id] ? s.code : '?')).join(', '), { warten: false, dauer: 7 });
    };
    Game.fensterEsc = () => { UI.fensterZu(); Plan.starten(); };
    this.zeigeSlots();
  },
  zeigeSlots() { const sl = document.querySelectorAll('.slots span'); sl.forEach((s, i) => { s.textContent = this.eingabe[i] || ''; s.className = this.eingabe[i] ? 'da' : ''; }); },
  tippe(z) { if (this.eingabe.length >= 8) return; this.eingabe.push(z); Snd.tick(); this.zeigeSlots(); if (this.eingabe.length === 8) setTimeout(() => this.pruefe(), 250); },
  pruefe() {
    if (this.faehrt) return;
    const ok = this.eingabe.join('') === LOESUNG.join('');
    if (!ok) {
      Snd.fehler(); const s = $('.slots'); s.classList.remove('falsch'); void s.offsetWidth; s.classList.add('falsch');
      UI.sprich('uwe', 'Das passt noch nicht. Folge dem Stein: Wo hat sein Tag angefangen?', { warten: false, fehler: true });
      this.eingabe = []; setTimeout(() => this.zeigeSlots(), 400); return;
    }
    Snd.fanfare();
    const f = UI.fenster(`<h2 class="ue" style="color:#bed730">Freigabe erteilt</h2>
      <div class="code-gross" style="font-size:30px">1860 ♥ 99 %</div>
      <p class="text">1860 wurde SCHAEFER KALK gegründet. Das Herz steht für alle, die hier mit anpacken, und der Kalkstein aus Hahnstätten besteht zu rund 99 Prozent aus Calciumcarbonat.</p>
      <button class="knopf gelb" id="abf">Lkw losschicken<kbd class="nur-rechner">Enter</kbd></button>`, { unten: true });
    const los = () => { UI.fensterZu(); this.abfahrt(); };
    f.querySelector('#abf').onclick = los; Game.fensterEsc = los;
  },
  async abfahrt() {
    this.faehrt = true; Game.uhrLaeuft = false; this.endUhr = Game.uhrzeit(); this.puenktlich = Game.modus === 'erkunden' || Game.rest >= 0;
    const m = Snd.motor(); m.setze(.8, .08);
    setTimeout(() => m.stop(), 3800);
    await UI.sprich('olaf', 'Hier Leitstand. Lkw ist raus, danke für Deine Hilfe heute.', { funk: true, knopf: 'Zur Auswertung' });
    Ergebnis.starten();
  },
  taste(k, e) {
    if (!UI.fensterOffen() || this.faehrt) return;
    const map = { h: '♥', '%': '%' };
    if (/^[0-9]$/.test(k) || map[k]) { if (!$('.slots')) return; this.tippe(map[k] || k); }
    if (k === 'backspace' && $('.slots')) { this.eingabe.pop(); this.zeigeSlots(); }
    if (k === 'enter' && $('.slots') && document.activeElement?.tagName !== 'BUTTON') this.pruefe();
  },
  update(dt) { this.t += dt; if (this.faehrt) { this.x += dt * 70 * Math.min(1, (this.t % 100) * .3 + .2); if (Math.random() < .5) Teilchen.neu(this.x + 2, 214, rnd(-20, -5), rnd(-5, -1), '#cfd3dc', 1, { gr: 2, schwer: -3, wachs: 3 }); } Teilchen.update(dt); },
  draw() {
    if (D3.laeuft) {
      if (!this.s3) {
        const w = new D3.Knoten(), b = new D3.Bau('seite');
        b.prisma([[-60, 100], [100, 84], [260, 96], [470, 86], [470, 130], [-60, 130]], 160, 180, '#6f9a3c');
        for (let i = 0; i < 3; i++) { b.zylinder(-10 + i * 26, 40, 110, 9, 180, 'y', '#f4f2ec', 10); b.zylinder(-10 + i * 26, 34, 110, 11, 6, 'y', '#b9b2a0', 10); }
        b.quader(-80, 120, 60, 480, 220, 100, '#d9d4c4', { oben: P.blau }); for (let x = -40; x < 460; x += 12) b.quader(x, 130, 59.6, x + 6, 136, 60, '#9fd3ea');
        b.quader(-80, 220, -80, 480, 260, 60, '#8a8579', { oben: '#9a948a' });
        b.quader(110, 212, -6, 280, 216, 30, '#7d8a93', { oben: '#9aa3aa' });
        b.quader(300, 170, 0, 340, 210, 30, '#f4f2ec', { oben: P.blau }).quader(306, 180, -.4, 320, 190, 0, P.glas);
        b.quader(296, 150, 0, 348, 164, 6, '#000').quader(352, 196, 4, 356, 216, 8, '#3a3d42');
        Bauteile.figurSeite(b, 330, 214, -8, { helm: '#e2453b', weste: '#3c4a56' });
        w.dazu(D3.knoten(b));
        const lkw = Modelle.siloSeite(); w.dazu(lkw.wurzel);
        this.s3 = { w, lkw, kam: D3.kamera('seite', { radius: 280 }) };
      }
      this.s3.lkw.wurzel.pos = [this.x, 220, 2]; for (const r of this.s3.lkw.raeder) r.rot = [0, 0, this.x * .2];
      zeichne3D(this.s3.w, this.s3.kam, () => himmel(130, this.t), () => {
        for (let i = 0; i < 3; i++) rauch(36 + i * 26, 2, this.t + i);
        R(298, 152, 48, 10, '#0b1a12'); T(this.faehrt ? '0 KG' : '40.120 KG', 322, 155, '#5fd35a', 1, 'c'); T('WAAGE', 320, 196, P.blau, 1, 'c');
        const auf = this.faehrt ? Math.min(1, this.t) : 0;
        g.save(); g.translate(354, 198); g.rotate(-auf * 1.4); for (let i = 0; i < 6; i++) R(i * 8, -2, 8, 4, i % 2 ? '#fff' : P.rot); g.restore();
        Teilchen.draw();
      });
      return;
    }
    himmel(130, this.t);
    for (let i = 0; i < 3; i++) { const x = 30 + i * 26; R(x, 40, 18, 110, '#f4f2ec'); R(x + 13, 40, 5, 110, '#d9d4c4'); rauch(x + 9, 34, this.t + i); }
    R(0, 120, W, 40, '#d9d4c4'); for (let x = 6; x < W; x += 12) R(x, 130, 6, 6, '#9fd3ea');
    R(0, 160, W, 80, '#8a8579'); dither(0, 160, W, 80, '#7a766b', .25);
    // Waagenplattform + Häuschen
    R(110, 214, 170, 6, '#4f5a62'); R(112, 212, 166, 3, '#7d8a93');
    R(300, 170, 40, 40, '#f4f2ec'); R(300, 170, 40, 4, P.blau); R(306, 180, 14, 10, P.glas); T('WAAGE', 320, 196, P.blau, 1, 'c');
    R(296, 150, 52, 14, '#000'); R(298, 152, 48, 10, '#0b1a12');
    T(this.faehrt ? '0 KG' : '40.120 KG', 322, 155, '#5fd35a', 1, 'c');
    // Schranke
    const auf = this.faehrt ? Math.min(1, this.t) : 0; R(352, 196, 4, 24, '#3a3d42');
    g.save(); g.translate(354, 198); g.rotate(-auf * 1.4); for (let i = 0; i < 6; i++) R(i * 8, -2, 8, 4, i % 2 ? '#fff' : P.rot); g.restore();
    siloLkw(this.x, 220, 0, this.x * .2);
    Teilchen.draw();
  }
};

/* ===================== Ergebnis ===================== */
const Ergebnis = {
  name: 'ergebnis', t: 0, vollbild: true,
  starten() { Game.wechsel(this); },
  betreten() {
    UI.zeigen('#hud', false); UI.zeigen('#kopf', false);
    const pkt = Game.punkte(), emp = Game.empfehlung(), sz = Game.spielzeit;
    const pue = Game.modus === 'erkunden' ? '—' : Waage.puenktlich ? 'Ja' : 'Nein';
    let beste = []; try { beste = JSON.parse(localStorage.getItem('kalkwerk-liste') || '[]'); } catch (e) {}
    beste.push({ punkte: pkt, datum: new Date().toLocaleDateString('de-DE'), beruf: emp.erster.titel });
    beste.sort((a, b) => b.punkte - a.punkte); beste = beste.slice(0, 5);
    try { localStorage.setItem('kalkwerk-liste', JSON.stringify(beste)); localStorage.setItem('kalkwerk-beste', JSON.stringify(beste[0])); } catch (e) {}
    const zettel = STATIONEN.map(s => { const e = Game.ergebnisse[s.id] || {}; return `<li><span>${s.nr}. ${esc(s.titel)}</span><span>${e.uebersprungen ? '<small class="fein">übersprungen</small>' : sterneHtml(e.sterne || 0)} <b>${esc(s.code)}</b></span></li>`; }).join('');
    const berufe = BERUFE.map(b => `<li class="${b.id === emp.erster.id ? 'empf' : ''}"><a href="${b.url}" target="_blank" rel="noopener">${esc(b.titel)}</a> <small class="fein">${b.dauer}</small><p>${esc(b.kurz)}</p></li>`).join('');
    const liste = beste.map((b, i) => `<li><span>${i + 1}. ${b.punkte} Punkte <small class="fein">${esc(b.datum)}</small></span><small class="fein">${esc(b.beruf)}</small></li>`).join('');
    const f = UI.fenster(`
      <div class="erg-kopf"><div class="logo">KALK<br>WERK</div><div><h2>Deine Schicht</h2><small>${STATIONEN.reduce((n, st) => n + ((Game.ergebnisse[st.id] || {}).sterne || 0), 0)} von 24 Sternen</small></div></div>
      <div class="codezeile">${STATIONEN.map(st => { const e = Game.ergebnisse[st.id]; return e ? `<span class="da">${esc(st.code)}</span>` : '<span></span>'; }).join('')}</div>
      <div class="erg-raster">
        <div style="display:grid;gap:14px">
          <h2 class="ue">${Waage.puenktlich ? 'Der Lkw ist vom Hof. Schicht im Schacht, gut gemacht.' : 'Der Lkw ist vom Hof, mit etwas Verspätung. Uwe hat seinen Kaffee genossen. Schicht im Schacht.'}</h2>
          <div class="zahlen"><div><b>${pkt}</b><small>Punkte</small></div><div><b>${Game.modus === 'erkunden' ? '—' : Math.floor(sz / 60) + ':' + String(Math.floor(sz % 60)).padStart(2, '0')}</b><small>Schichtzeit</small></div><div><b>${pue}</b><small>Pünktlich</small></div></div>
          <ul class="liste">${zettel}</ul>
          <div class="berufe bl-box"><b class="px" style="font-size:11px;color:var(--gelb)">BESTENLISTE${KALK_ONLINE.an ? ' · FÜR ALLE' : ''}</b>
            <div class="name-z"><input id="nm" maxlength="12" autocomplete="off" placeholder="Dein Name" value="${esc((() => { try { return localStorage.getItem('kalkwerk-name') || ''; } catch (e) { return ''; } })())}"><button class="knopf klein gelb" id="eintr">Eintragen</button></div>
            <ol class="liste" id="blListe"><li class="fein">Lädt …</li></ol></div>
        </div>
        <div style="display:grid;gap:14px;align-content:start">
          <div class="beruf"><small>Das könnte Dir liegen</small><b>${esc(emp.erster.titel)}</b><p>${esc(emp.erster.kurz)} Die Ausbildung dauert ${emp.erster.dauer}.</p><p style="margin-top:6px;font-size:14px">Auch interessant für Dich: <b style="font-size:14px">${esc(emp.zweiter.titel)}</b></p><p style="margin-top:6px;font-size:13px;color:#4a5f74">Das ist nur ein Hinweis aus Deiner Schicht. Schau Dir ruhig alle Berufe an.</p></div>
          <details class="berufe" open><summary>Ausbildung bei SCHAEFER KALK</summary><ul>${berufe}</ul><p class="fein" style="margin-top:10px">Nach der Ausbildung unterstützt SCHAEFER KALK auch ein berufsbegleitendes Studium, die Techniker- oder die Meisterschule.</p></details>
          <div class="fakt"><b>PRAKTIKUM</b><p>Ein Praktikum geht das ganze Jahr über, für Schülerinnen, Schüler und Studierende. So lernst Du das Werk in echt kennen. <a href="${KARRIERE}/praktikum" target="_blank" rel="noopener" style="color:var(--blau)">Zur Praktikumsseite ↗</a></p></div>
        </div>
      </div>
      <div class="reihe"><button class="knopf zweit" id="plan2">Zum Werksplan</button><button class="knopf gelb" id="again">Noch mal spielen</button></div>`, { breit: true });
    const sterneGes = STATIONEN.reduce((n, st) => n + ((Game.ergebnisse[st.id] || {}).sterne || 0), 0);
    let eigeneId = null, online = null;
    const lokal = () => { try { return JSON.parse(localStorage.getItem('kalkwerk-namen') || '[]'); } catch (e) { return []; } };
    const zeigen = () => {
      const l = (online || lokal()).slice().sort((a, b) => b.punkte - a.punkte).slice(0, 10);
      $('#blListe').innerHTML = l.length ? l.map((e, i) => `<li style="${e.id === eigeneId ? 'background:#0460ad;padding:2px 6px' : ''}"><span>${i + 1}. ${esc(e.name)} <small class="fein">${e.sterne || 0}★</small></span><b>${e.punkte}</b></li>`).join('') : '<li class="fein">Noch leer. Trag Dich als Erste*r ein!</li>';
    };
    if (KALK_ONLINE.an) KALK_ONLINE.laden('spiel1', 30).then(l => { online = l; zeigen(); }).catch(() => zeigen()); else zeigen();
    f.querySelector('#eintr').onclick = async () => {
      const name = KALK_ONLINE.sauber($('#nm').value); try { localStorage.setItem('kalkwerk-name', name); } catch (e) {}
      const e = { id: 'p' + Date.now(), name, punkte: pkt, sterne: sterneGes };
      const l = lokal(); l.push(e); try { localStorage.setItem('kalkwerk-namen', JSON.stringify(l.sort((a, b) => b.punkte - a.punkte).slice(0, 20))); } catch (x) {}
      eigeneId = e.id; f.querySelector('.name-z').innerHTML = `<p class="hinweis" style="margin:0">Eingetragen als <b>${esc(name)}</b>!</p>`; Snd.ok();
      if (KALK_ONLINE.an) { try { const r = await KALK_ONLINE.eintragen('spiel1', e); if (r) eigeneId = r.id; online = await KALK_ONLINE.laden('spiel1', 30); } catch (x) {} }
      zeigen();
    };
    f.querySelector('#nm').addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') f.querySelector('#eintr').click(); });
    f.querySelector('#again').onclick = () => { Snd.klick(); Titel.starten(); };
    f.querySelector('#plan2').onclick = () => { Snd.klick(); UI.fensterZu(); Plan.starten(); };
    Game.fensterEsc = null;
    Snd.fanfare();
  },
  update(dt) { this.t += dt; Teilchen.update(dt); if (Math.random() < .4) Teilchen.neu(rnd(0, W), -2, rnd(-10, 10), rnd(20, 50), [P.gelb, P.cyan, P.kalk, P.rot, '#bed730'][ri(0, 4)], 4, { gr: 2, schwer: 8 }); },
  draw() { werksplanZeichnen(this.t, -1, -1, Game.ergebnisse); g.globalAlpha = .55; R(0, 0, W, H, P.nacht); g.globalAlpha = 1; Teilchen.draw(); }
};

/* ===================== Hauptschleife ===================== */
let letzte = performance.now();
const TEMPO = Math.max(1, Math.min(8, +new URLSearchParams(location.search).get('tempo') || 1));
function schleife(jetzt) {
  const dt = Math.min(.05, (jetzt - letzte) / 1000); letzte = jetzt;
  const s = Game.szene;
  if (s) { for (let i = 0; i < TEMPO; i++) { s.update && s.update(dt); if (i === 0 && TEMPO > 1) In.ende(); } s.draw && s.draw(); }
  Blende.draw(dt);
  blit();
  In.ende();
  Game.uhrAnzeigen();
  requestAnimationFrame(schleife);
}
function start() {
  UI.init();
  addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 200));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { In.keys.clear(); In.virt.clear(); } });
  const q = new URLSearchParams(location.search);
  if (q.has('2d')) D3.ausschalten();
  if (q.get('station')) { Game.neu(true); const d = STATIONEN.find(s => s.id === q.get('station')); if (d) Station.starten(d); }
  else if (q.has('waage')) { Game.neu(true); STATIONEN.forEach(s => Game.ergebnisse[s.id] = { geschafft: true, punkte: 800, sterne: 2, zeit: 60 }); Game.zettelAnzeigen(); Waage.starten(); }
  else Titel.starten();
  layout();
  const l = $('.lade'); if (l) l.remove();
  requestAnimationFrame(schleife);
}
window.__spiel = { Game, Station, Plan, Waage, Ergebnis, Titel, In, UI, STATIONEN };
start();
