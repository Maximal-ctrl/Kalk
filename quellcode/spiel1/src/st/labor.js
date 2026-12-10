/* PSA-Auswahl, von Werkstatt und Labor gemeinsam genutzt */
function psaZeichnen(dinge, gewaehlt, t, zeichne) {
  R(10, 26, 380, 190, '#e9eef2'); R(10, 26, 380, 4, '#c9d3dc');
  dinge.forEach((d, i) => {
    const n = dinge.length, spalten = n > 4 ? 3 : n, gx = 70 + (i % spalten) * (260 / (spalten - 1 || 1)), gy = 70 + Math.floor(i / spalten) * 80, an = gewaehlt.has(d.id);
    d.gx = gx; d.gy = gy;
    R(gx - 50, gy - 32, 100, 66, an ? '#2f6a42' : '#00000022'); if (an) rahmen(gx - 50, gy - 32, 100, 66, P.gruenH);
    zeichne(d.id, gx, gy - 6);
    T(d.name, gx, gy + 20, an ? '#fff' : P.nacht, 1, 'c'); if (!IST_TOUCH) T(String(i + 1), gx - 44, gy - 28, P.blau);
  });
  T(gewaehlt.size + ' / 3', 200, 222, P.nacht, 2, 'c');
}

ST_IMPL.labor = api => {
  const DINGE = [
    { id: 'schutzbrille', name: 'Schutzbrille', gut: true },
    { id: 'sonnenbrille', name: 'Sonnenbrille', gut: false, nein: 'Branntkalk und Augen vertragen sich nicht. Die Schutzbrille schließt dicht, die Sonnenbrille nicht.' },
    { id: 'kittel', name: 'Laborkittel', gut: true },
    { id: 'wolle', name: 'Wollhandschuhe', gut: false, nein: 'Die saugen sich voll, und dann hast Du den Kalk direkt auf der Haut.' },
    { id: 'nitril', name: 'Nitrilhandschuhe', gut: true }
  ];
  const TAU = 69.3;
  const s = {
    t: 0, phase: 'psa', gewaehlt: new Set(), co2: 0, co2Laeuft: false, co2Fertig: false, schiff: 300,
    gramm: 0, wiegeAktionen: 0, wasser: false, simT: 0, temp: 20, kurve: [], gestoppt: false, stoppT: 0, bericht: false
  };
  function waehle(i) { const d = DINGE[i]; if (!d || s.gewaehlt.has(d.id)) return; if (!d.gut) { api.fehler(d.nein); return; } s.gewaehlt.add(d.id); Snd.ok(); }
  function einschieben() { if (s.phase !== 'co2' || s.co2Laeuft || s.co2Fertig) return; s.co2Laeuft = true; Snd.ton(400, .3, 'sine', .05, 600); }
  function wiege(a) {
    if (s.phase !== 'wiegen') return;
    s.wiegeAktionen++;
    if (a === 'spatel') { s.gramm += rnd(9.2, 10.8); Snd.ton(700, .04); }
    if (a === 'prise') { s.gramm += .5; Snd.tick(); }
    if (a === 'zurueck') { s.gramm = Math.max(0, s.gramm - 2); Snd.tick(); }
    s.gramm = Math.round(s.gramm * 10) / 10;
    if (a === 'fertig') {
      if (Math.abs(s.gramm - 150) <= .5) { s.wiegenOk = true; Snd.ok(); }
      else if (s.gramm < 150) api.fehler(`${s.gramm.toFixed(1).replace('.', ',')} Gramm sind noch zu wenig. Ein halbes Gramm daneben ist erlaubt, mehr nicht.`);
      else api.fehler(`${s.gramm.toFixed(1).replace('.', ',')} Gramm sind zu viel. Leg mit „Zurück“ 2 Gramm zurück.`);
    }
  }
  function stopp() {
    if (s.phase !== 'wasser' || !s.wasser || s.gestoppt) return;
    s.gestoppt = true; s.stoppT = s.temp; Snd.piep(1);
  }
  /* ---------- 3D ---------- */
  let S3 = null;
  function welt3d() {
    if (!S3) {
      const w = new D3.Knoten(), b = new D3.Bau('seite');
      b.quader(-80, -60, 110, 480, 240, 130, '#dfe7ec');
      for (let x = -60; x < 460; x += 48) b.quader(x, 0, 106, x + 30, 60, 110, '#9fd3ea').quader(x - 1, -1, 105, x + 31, 0, 110, '#c9d3dc');
      b.quader(-80, 140, -40, 480, 148, 100, '#f4f6f8', { oben: '#ffffff', vorne: '#e9eef2' }).quader(-80, 148, -40, 480, 240, 100, '#c9d3dc');
      for (let x = -40; x < 440; x += 60) b.quader(x, 150, -40.5, x + 56, 238, -40, '#d5dde4');
      b.quader(330, 60, 70, 400, 140, 100, '#c9d3dc').quader(334, 64, 69.5, 396, 136, 70, '#9fd3ea');
      w.dazu(D3.knoten(b));
      const ana = D3.knoten(new D3.Bau('seite').quader(140, 70, 0, 250, 140, 40, '#c9cdd1', { oben: '#e9eef2' }));
      const waage3 = D3.knoten(new D3.Bau('seite').quader(30, 150, 0, 120, 200, 30, '#e9eef2', { oben: '#ffffff' }));
      const geraete = D3.knoten(new D3.Bau('seite').quader(206, 96, 0, 250, 186, 34, '#c9cdd1', { oben: '#9aa3aa' }).quader(282, 40, 0, 358, 70, 16, '#20242a').quader(282, 108, 0, 392, 178, 16, '#20242a').quader(312, 70, 6, 318, 108, 10, '#3a3d42'));
      w.dazu(ana, geraete, waage3);
      S3 = { w, ana, geraete, waage3, kam: D3.kamera('seite', { radius: 270, amb: .6 }) };
    }
    S3.ana.pos = s.phase !== 'co2' && s.phase !== 'psa' ? [-116, -46, 0] : [0, 0, 0];
    S3.ana.sichtbar = s.phase !== 'psa';
    S3.waage3.sichtbar = s.phase !== 'psa' && s.phase !== 'co2'; S3.geraete.sichtbar = ['wasser', 'befund', 'bericht'].includes(s.phase);
    g.clearRect(0, 0, W, H);
    if (!D3.render(S3.w, S3.kam)) return false;
    g.drawImage(D3.canvas, 0, 0);
    return true;
  }
  return {
    _s: s,
    uebernahmeText: 'Ich mach die Messung schnell zu Ende, schau Dir die Kurve an.',
    async uebernahme() { s.co2Fertig = true; s.co2 = 6.8; s.gramm = 150; s.wasser = true; s.gestoppt = true; s.simT = 90; s.temp = 60; s.bericht = true; s.phase = 'bericht'; },
    async ablauf() {
      await api.sag('Hi, ich bin Aylin! Wir checken, wie gut der Kalk gebrannt ist.', { mehr: 'Hallo, ich bin Aylin. Die Probe vom Ofen ist gerade gekommen, jetzt schauen wir, wie gut der Kalk gebrannt ist.' });
      await api.sag('Zwei Tests: CO₂ messen, dann der Wassertest.', { mehr: 'Dafür machen wir zwei Tests. Am Analysator messen wir, wie viel CO₂ noch im Kalk steckt. Danach kommt der Wassertest: Er zeigt, wie schnell der Kalk mit Wasser reagiert und dabei heiß wird.' });
      await api.sag('Erst Schutzausrüstung, Branntkalk wird mit Wasser heiß!', { mehr: 'Vorher ziehst Du Deine Schutzausrüstung an, denn Branntkalk wird heiß, sobald er Wasser abbekommt.' });
      api.aufgabe('Auf dem Tisch liegen fünf Teile. Klick die drei an, die Dich im Labor schützen, oder drück ihre Zahl.', 'Auf dem Tisch liegen fünf Teile. Tipp die drei an, die Dich im Labor schützen.', 'Denk an Deine Haut, Deine Augen und Deine Hände.');
      await api.bis(() => s.gewaehlt.size === 3);
      s.phase = 'co2'; api.fortschritt(.15);
      await api.sag('Der Analysator misst das CO₂. Erlaubt: höchstens 4 Prozent.', { mehr: 'Das ist der Analysator. In seinem Ofen wird die Probe bis zu 1.000 Grad heiß, und er misst das CO₂, das dabei noch herauskommt. Je mehr CO₂ noch drin steckt, desto weniger ist der Kalk durchgebrannt. Erlaubt sind höchstens 4 Prozent.' });
      api.knoepfe([{ key: 'e', label: 'Einschieben', taste: 'E', cls: 'gelb' }]);
      api.aufgabe('Die Probe liegt schon im Schiffchen. Schieb sie in den Ofen: Drück E, klick auf „Einschieben“ oder zieh das Schiffchen nach links.', 'Die Probe liegt schon im Schiffchen. Tipp auf „Einschieben“ oder zieh das Schiffchen nach links.');
      await api.bis(() => s.co2Fertig);
      api.knoepfe([]); UI.aufgabe(null);
      await api.sag('6,8 Prozent, zu viel! Merk Dir den Wert.', { mehr: '6,8 Prozent, erlaubt sind höchstens 4. Merk Dir den Wert, den brauchen wir gleich noch.' });
      s.phase = 'wiegen'; api.fortschritt(.35);
      await api.sag('Wieg genau 150 Gramm Kalk ab.', { mehr: 'Jetzt der Wassertest. Dafür wiegst Du genau 150 Gramm Kalk ab, die Waage zeigt Dir das Gewicht. Ein halbes Gramm daneben ist erlaubt.' });
      api.knoepfe([{ key: '1', label: 'Spatel voll', taste: '1' }, { key: '2', label: 'Prise', taste: '2' }, { key: '3', label: 'Zurück', taste: '3' }, { key: 'e', label: 'Fertig', taste: 'E', cls: 'gelb' }]);
      api.aufgabe('Ein voller Spatel bringt ungefähr 10 Gramm. Kurz vor dem Ziel nimmst Du die Prise, die gibt nur ein halbes Gramm dazu. Zu viel erwischt? Dann legst Du 2 Gramm zurück. Steht die Waage bei 150, drückst Du „Fertig“.', null, 'Ein halbes Gramm daneben ist erlaubt. Zwischen 149,5 und 150,5 passt es.');
      await api.bis(() => s.wiegenOk);
      api.knoepfe([]); s.phase = 'wasser'; api.fortschritt(.55);
      await api.sag('Kalk ins Wasser, und es wird heiß. Das heißt Löschen.', { mehr: 'In diesem Gefäß sind 600 Gramm Wasser mit genau 20 Grad. Es hält die Wärme wie eine Thermoskanne. Wenn der Kalk ins Wasser kommt, wird es heiß. Das nennt man Löschen.' });
      await api.sag('Stopp die Uhr genau bei 60 Grad!', { mehr: 'Wir messen, wie lange es bis 60 Grad dauert. Die Stoppuhr läuft dafür im Zeitraffer, kurz vor 60 Grad wird sie langsamer.' });
      api.knoepfe([{ key: 'e', label: 'Kalk ins Wasser', taste: 'E', cls: 'gelb' }]);
      api.aufgabe('Gib jetzt den Kalk ins Wasser, dann läuft die Uhr los: E oder „Kalk ins Wasser“.', 'Tipp auf „Kalk ins Wasser“, dann läuft die Uhr los.');
      await api.bis(() => s.wasser);
      api.knoepfe([{ key: 's', label: 'Stopp', taste: 'S', cls: 'rot' }]);
      api.aufgabe('Behalt das Thermometer im Blick und drück S oder „Stopp“, sobald es 60 Grad zeigt.', 'Behalt das Thermometer im Blick und tipp auf „Stopp“, sobald es 60 Grad zeigt.');
      await api.bis(() => s.gestoppt);
      api.knoepfe([]); UI.aufgabe(null);
      const daneben = s.stoppT - 60;
      if (daneben < -1.5) await api.sag('Zu früh, aber die Kurve hat mitgeschrieben.', { mehr: 'Das war zu früh, das Thermometer zeigte noch keine 60 Grad. Das Messgerät schreibt die Kurve aber weiter mit, daraus lesen wir die Zeit ab.' });
      else if (daneben > 1.5) await api.sag('Zu spät, aber die Kurve hat mitgeschrieben.', { mehr: 'Da war es schon über 60 Grad. Das Messgerät hat die Kurve aber mitgeschrieben, daraus lesen wir die Zeit ab.' });
      else await api.sag('Punktgenau gestoppt!');
      await api.bis(() => s.simT >= 100);
      await api.sag('Anderthalb Minuten bis 60 Grad: nicht überbrannt.', { mehr: 'Bis 60 Grad hat es anderthalb Minuten gedauert. Der Kalk reagiert schnell, überbrannt ist er also nicht.' });
      s.phase = 'befund'; api.fortschritt(.8);
      await api.sag('Jetzt sag dem Leitstand, was mit dem Ofen los ist.', { mehr: 'Beide Messwerte stehen noch an den Geräten. Jetzt sagst Du dem Leitstand, was mit dem Ofen los ist.' });
      let richtig = false;
      while (!richtig) {
        const w = await api.wahl('Was sagst Du dem Leitstand?', ['Im Kern steckt noch Kalkstein. Der Ofen braucht mehr Energie.', 'Der Kalk ist überbrannt. Der Ofen braucht weniger Energie.', 'Alles im grünen Bereich, nichts ändern.']);
        if (w === 0) richtig = true;
        else api.fehler(w === 1 ? 'Überbrannter Kalk reagiert langsam. Deiner war schnell bei 60 Grad, und das viele CO₂ zeigt: Er ist nicht ganz durchgebrannt.' : '6,8 Prozent liegen deutlich über der Grenze von 4. So darf der Kalk nicht raus.');
      }
      Snd.ok(); s.bericht = true; s.phase = 'bericht';
      await api.sag('Genau! Die 9 ist Dein Code-Teil.', { mehr: 'Genau so. Der Bericht geht an den Leitstand. Unten auf dem Prüfbericht steht Dein Code-Teil, die 9.' });
      api.knoepfe([{ key: 'e', label: 'Abschicken', taste: 'E', cls: 'gelb' }]);
      api.aufgabe('Schick den Prüfbericht ab: E oder „Abschicken“.', 'Tipp auf „Abschicken“.');
      await api.bis(() => In.press('e'));
      Snd.stempel();
      const q = 1 - api.rt.fehler * .1 - clamp(Math.abs(daneben) - 1.5, 0, 10) * .03 - clamp(s.wiegeAktionen - 22, 0, 20) * .01;
      api.fertig({ geschafft: true, qualitaet: clamp(q, .15, 1) });
    },
    taste(k) {
      if (s.phase === 'psa' && /^[1-5]$/.test(k)) waehle(+k - 1);
      if (In.virt.has(k)) return;
      if (s.phase === 'co2' && k === 'e') einschieben();
      if (s.phase === 'wiegen') { if (k === '1') wiege('spatel'); if (k === '2') wiege('prise'); if (k === '3') wiege('zurueck'); if (k === 'e') wiege('fertig'); }
      if (s.phase === 'wasser' && k === 'e' && !s.wasser) { s.wasser = true; Snd.zisch(.6); }
      if (s.phase === 'wasser' && k === 's') stopp();
    },
    zeiger(art, x, y) {
      if (s.phase === 'psa' && art === 'runter') DINGE.forEach((d, i) => { if (d.gx && Math.abs(x - d.gx) < 50 && Math.abs(y - d.gy) < 34) waehle(i); });
      if (s.phase === 'co2') {
        if (art === 'runter' && Math.abs(x - s.schiff) < 20 && Math.abs(y - 120) < 14) s.zieh = true;
        if (art === 'zieh' && s.zieh && !s.co2Laeuft) { s.schiff = clamp(x, 214, 300); if (s.schiff < 222) einschieben(); }
        if (art === 'hoch') { s.zieh = false; if (!s.co2Laeuft) s.schiff = 300; }
      }
      if (s.phase === 'wasser' && art === 'runter' && s.wasser && Math.hypot(x - 320, y - 70) < 26) stopp();
    },
    update(dt, tot) {
      s.t += dt;
      if (s.co2Laeuft && !s.co2Fertig) { s.schiff = Math.max(214, s.schiff - dt * 120); s.co2 = Math.min(6.8, s.co2 + dt * 2.2); if (s.co2 >= 6.8) { s.co2Fertig = true; Snd.piep(2); } }
      if (tot) return;
      if (In.virt.size) {
        if (s.phase === 'co2' && In.press('e')) einschieben();
        if (s.phase === 'wiegen') { if (In.press('1')) wiege('spatel'); if (In.press('2')) wiege('prise'); if (In.press('3')) wiege('zurueck'); if (In.press('e')) wiege('fertig'); }
        if (s.phase === 'wasser' && In.press('e') && !s.wasser) { s.wasser = true; Snd.zisch(.6); }
        if (s.phase === 'wasser' && In.press('s')) stopp();
      }
      if (s.wasser && s.simT < 110) {
        const tempo = s.temp > 52 && s.temp < 62 ? 3.2 : 14;
        s.simT += dt * tempo; s.temp = 20 + 55 * (1 - Math.exp(-s.simT / TAU));
        if (s.kurve.length === 0 || s.simT - s.kurve[s.kurve.length - 1][0] > 1) s.kurve.push([s.simT, s.temp]);
        if (Math.random() < .3) Teilchen.neu(rnd(214, 242), 96, rnd(-3, 3), rnd(-14, -6), '#ffffff', 1.2, { gr: 2, schwer: -3, wachs: 2 });
      }
    },
    draw() {
      const d3 = D3.laeuft && welt3d();
      if (!d3) { R(0, 0, W, H, '#dfe7ec'); for (let x = 0; x < W; x += 24) R(x, 0, 1, 140, '#cfd9e0'); R(0, 140, W, 100, '#f4f6f8'); R(0, 140, W, 4, '#c9d3dc'); }
      if (s.phase === 'psa') { psaZeichnen(DINGE, s.gewaehlt, s.t, zeichneLab); return; }
      // Analysator (nach dem CO2-Test nach links oben verschoben)
      g.save(); if (s.phase !== 'co2') g.translate(-116, -46);
      R(140, 70, 110, 70, '#000'); R(142, 72, 106, 66, '#c9cdd1'); R(142, 72, 106, 5, P.blau); T('CO2-ANALYSATOR', 195, 80, '#2c3140', 1, 'c');
      R(152, 104, 64, 26, '#20242a'); R(154, 106, 60, 22, s.co2Laeuft ? '#ff7a2a' : '#3a3d42');
      R(222, 88, 22, 12, '#0b1a12'); T(s.co2 ? s.co2.toFixed(1).replace('.', ',') + '%' : '--', 233, 91, s.co2 > 4 ? '#ff5a4a' : '#5fd35a', 1, 'c');
      if (!s.co2Fertig || s.phase === 'co2') { R(s.schiff - 12, 116, 24, 8, '#d9d4c4'); R(s.schiff - 10, 113, 20, 4, '#f4f2ec'); }
      if (s.phase === 'co2' && !s.co2Laeuft) { pfeilRunter(s.schiff, 108, s.t); T('← EINSCHIEBEN', 300, 104, P.blau, 1, 'c'); }
      g.restore();
      if (s.phase === 'co2') return;
      // Waage
      R(30, 150, 90, 50, '#000'); R(32, 152, 86, 46, '#e9eef2'); R(40, 156, 70, 4, '#9aa3aa'); R(48, 160, 54, 10, '#c9cdd1');
      if (s.gramm > 0) { R(56, 152 - Math.min(10, s.gramm / 15), 38, Math.min(10, s.gramm / 15) + 4, '#f4f2ec'); }
      R(42, 178, 66, 16, '#0b1a12'); const gr = s.gramm.toFixed(1).replace('.', ',') + ' G';
      T(gr, 75, 183, Math.abs(s.gramm - 150) <= .5 ? '#5fd35a' : s.gramm > 150.5 ? '#ff5a4a' : P.kalk, 1, 'c');
      T('ZIEL 150 G', 75, 204, P.blau, 1, 'c');
      if (s.phase === 'wiegen') { balken(130, 180, 100, 6, s.gramm / 170, Math.abs(s.gramm - 150) <= .5 ? '#5fd35a' : P.gelb, 149.5 / 170, 150.5 / 170 + .01); return; }
      // Dewar + Thermometer
      R(206, 96, 44, 90, '#000'); R(208, 98, 40, 86, '#c9cdd1'); R(212, 110, 32, 70, '#9fd3ea'); if (s.wasser) dither(212, 110, 32, 70, '#ffffff', .25);
      R(230, 50, 4, 80, '#f4f2ec'); const th = clamp((s.temp - 10) / 70, 0, 1) * 70; R(231, 125 - th, 2, th + 4, '#e2453b'); kreis(232, 130, 4, '#e2453b');
      for (let v = 20; v <= 80; v += 10) { const yy = 125 - (v - 10) / 70 * 70; R(235, yy, 3, 1, '#2c3140'); T(String(v), 240, yy - 2, v === 60 ? '#c0392b' : '#2c3140'); }
      R(282, 40, 76, 30, '#000'); R(284, 42, 72, 26, '#0b1a12'); T(s.temp.toFixed(1).replace('.', ',') + '°C', 320, 46, Math.abs(s.temp - 60) < 1.5 ? '#5fd35a' : P.kalk, 1, 'c');
      const mm = Math.floor(s.simT / 60), ss = Math.floor(s.simT % 60); T(mm + ':' + String(ss).padStart(2, '0') + ' MIN', 320, 58, P.gelb, 1, 'c');
      if (s.phase === 'wasser' && s.wasser && !s.gestoppt) { kreis(320, 92, 14, '#000'); kreis(320, 92, 12, P.rot); T('STOPP', 320, 90, '#fff', 1, 'c'); }
      // Kurve
      R(282, 108, 110, 70, '#000'); R(284, 110, 106, 66, '#0b1a12');
      R(284, 110 + 66 - (60 - 10) / 70 * 66, 106, 1, '#c0392b');
      for (const [tt, te] of s.kurve) PX(284 + tt / 110 * 106, 110 + 66 - (te - 10) / 70 * 66, '#5fd35a');
      if (s.gestoppt) { const x = 284 + clamp(s.simT, 0, 110) / 110 * 106; if (s.simT >= 100) { R(284 + 90 / 110 * 106, 110, 1, 66, P.gelb); T('1:30', 284 + 90 / 110 * 106, 112, P.gelb, 1, 'c'); } }
      if (s.bericht) {
        R(60, 20, 170, 200, '#000'); R(62, 22, 166, 196, '#f7f3e6');
        T('PRÜFBERICHT', 145, 30, '#2c3140', 1, 'c');
        T('PROBE: OFEN', 72, 48, '#2c3140'); T('CO2-REST: 6,8 %', 72, 60, '#c0392b'); T('GRENZE: 4 %', 72, 70, '#2c3140'); T('60 °C NACH: 1:30 MIN', 72, 82, '#2c3140');
        T('BEFUND:', 72, 100, '#2c3140'); T('KERN NICHT DURCHGEBRANNT', 72, 110, '#2c3140'); T('OFEN: MEHR ENERGIE', 72, 120, '#2c3140');
        T('CODE-TEIL', 145, 160, '#2c3140', 1, 'c'); T('9', 145, 172, '#c0392b', 5, 'c');
      }
    }
  };
  function zeichneLab(id, x, y) {
    if (id === 'schutzbrille') { R(x - 16, y - 6, 32, 12, '#2c3140'); R(x - 13, y - 4, 11, 8, '#cfe8f5'); R(x + 2, y - 4, 11, 8, '#cfe8f5'); R(x - 20, y - 2, 4, 3, '#2c3140'); R(x + 16, y - 2, 4, 3, '#2c3140'); }
    if (id === 'sonnenbrille') { R(x - 14, y - 4, 12, 8, '#1d1d1b'); R(x + 2, y - 4, 12, 8, '#1d1d1b'); R(x - 2, y - 3, 4, 2, '#c9a46a'); R(x - 18, y - 4, 4, 2, '#c9a46a'); R(x + 14, y - 4, 4, 2, '#c9a46a'); }
    if (id === 'kittel') { R(x - 12, y - 14, 24, 28, '#ffffff'); R(x - 20, y - 14, 8, 22, '#ffffff'); R(x + 12, y - 14, 8, 22, '#ffffff'); R(x - 1, y - 14, 2, 28, '#c9d3dc'); R(x - 6, y - 16, 12, 3, '#c9d3dc'); }
    if (id === 'wolle') { for (const o of [-9, 9]) { R(x + o - 6, y - 6, 12, 18, '#7a3fa0'); R(x + o - 6, y - 12, 3, 8, '#7a3fa0'); R(x + o - 2, y - 14, 3, 9, '#7a3fa0'); R(x + o + 2, y - 12, 3, 7, '#7a3fa0'); } }
    if (id === 'nitril') { for (const o of [-9, 9]) { R(x + o - 6, y - 6, 12, 18, '#3f7fd0'); R(x + o - 6, y - 12, 3, 8, '#3f7fd0'); R(x + o - 2, y - 14, 3, 9, '#3f7fd0'); R(x + o + 2, y - 12, 3, 7, '#3f7fd0'); } }
  }
};
