ST_IMPL.verladung = api => {
  const BODEN = 200, ROHR_X = 196, DOM_OFF = 46; // Domdeckel liegt 46 px hinter dem Heck des Aufliegers
  const s = {
    t: 0, phase: 'intro', lx: 30, lv: 0, rohr: 0, schieber: false, netto: 0, fluss: 0, nachlauf: 0, staubT: -9,
    fertigGemeldet: false, schein: false, rad: 0, abfahrt: false
  };
  const motor = Snd.motor(), rausch = Snd.brumm();
  const domX = () => s.lx + 6 + DOM_OFF;
  const versatz = () => domX() - ROHR_X; // <0: Lkw muss vor, >0: zurück
  const rohrUnten = () => s.rohr >= .98;
  function schieberUm() {
    if (s.phase !== 'fuellen') return;
    if (!s.schieber) {
      if (!rohrUnten()) { api.fehler('Erst das Rohr ganz runter auf den Domdeckel. Sonst staubt das PCC über den ganzen Platz.'); s.staubT = s.t; return; }
      s.schieber = true; Snd.ton(300, .15, 'sawtooth', .05, 200);
    } else { s.schieber = false; s.nachlauf = .35 + s.fluss * .18; Snd.ton(200, .15, 'sawtooth', .05, 300); }
  }
  /* ---------- 3D ---------- */
  let S3 = null;
  function welt3d() {
    if (!S3) {
      const w = new D3.Knoten(), b = new D3.Bau('seite');
      b.prisma([[-60, 100], [80, 86], [200, 92], [330, 80], [470, 90], [470, 130], [-60, 130]], 150, 170, '#6f9a3c');
      b.quader(-80, 110, 120, 480, BODEN, 150, '#d9d4c4', { oben: '#e6e1d3' });
      for (let x = -40; x < 460; x += 14) b.quader(x, 122, 119, x + 6, 128, 120, '#9fd3ea');
      b.quader(140, -40, 0, 260, 70, 60, '#e6e1d3', { oben: '#f4f2ec' }).quader(150, 10, -.4, 250, 14, 0, P.blau);
      b.quader(150, 70, 4, 158, BODEN, 12, '#7d8a93').quader(242, 70, 4, 250, BODEN, 12, '#7d8a93').quader(150, 70, 44, 158, BODEN, 52, '#7d8a93').quader(242, 70, 44, 250, BODEN, 52, '#7d8a93');
      b.quader(150, 70, 2, 250, 84, 56, '#c9cdd1', { oben: '#e9eef2' });
      b.quader(-80, BODEN, -70, 480, 260, 150, '#8a8579', { oben: '#9a948a' }).quader(60, BODEN - .5, -4, 330, BODEN, 30, '#4f5a62');
      b.quader(296, 118, 4, 396, 172, 14, '#20242a').quader(340, 172, 6, 346, BODEN, 12, '#3a3d42');
      b.quader(270, 64, 4, 292, 108, 12, '#20242a').quader(279, 108, 6, 283, BODEN, 10, '#3a3d42');
      Bauteile.figurSeite(b, 118, BODEN, -6, { helm: '#ffffff' });
      w.dazu(D3.knoten(b));
      const rb = new D3.Bau('seite').zylinder(0, 0, 0, 7, 80, 'y', '#4f5a62', 10); for (let y = 2; y < 80; y += 5) rb.zylinder(0, y, 0, 7.4, 1, 'y', '#3a3d42', 10, null, false); const rohr = D3.knoten(rb);
      const kopf = D3.knoten(new D3.Bau('seite').zylinder(0, 0, 0, 9, 5, 'y', '#3a3d42', 10));
      const lkw = Modelle.siloSeite();
      w.dazu(rohr, kopf, lkw.wurzel);
      S3 = { w, rohr, kopf, lkw, kam: D3.kamera('seite', { radius: 270 }) };
    }
    const lang = 18 + s.rohr * 58;
    S3.rohr.pos = [ROHR_X, 84 + lang - 80, 6]; S3.kopf.pos = [ROHR_X, 84 + lang - 4, 6];
    S3.lkw.wurzel.pos = [s.lx, BODEN, -2]; for (const r of S3.lkw.raeder) r.rot = [0, 0, s.rad];
    g.clearRect(0, 0, W, H); himmel(110, s.t);
    if (!D3.render(S3.w, S3.kam)) return false;
    g.drawImage(D3.canvas, 0, 0);
    return true;
  }
  return {
    _s: s,
    uebernahmeText: 'Lass mal, ich mach den Rest. Schau zu, wie es geht.',
    async uebernahme() { s.lx = ROHR_X - 6 - DOM_OFF; s.netto = 24; s.rohr = 0; s.schein = true; s.phase = 'ende'; },
    aufraeumen() { motor.stop(); rausch.stop(); },
    async ablauf() {
      await api.sag('Moin, Kemal hier! Uwe braucht 24 Tonnen PCC.', { mehr: 'Moin, ich bin Kemal, Schichtführer in der Verladung. Uwe ist mit seinem Silo-Lkw da und soll um 14 Uhr mit 24 Tonnen PCC vom Hof.' });
      await api.sag('Moin! Sag mir, wann ich halten soll.', { mehr: 'Moin! Ich bin Uwe. Sag mir einfach, wann ich stehen bleiben soll.',  npc: 'uwe' });
      await api.sag('Erst den Deckel genau unters Rohr. Die Ampel hilft.', { mehr: 'Zuerst muss der Domdeckel oben auf dem Silo genau unter dem Verladerohr stehen. Die Ampel an der Verladung zeigt Dir, ob er noch vor oder zurück muss.' });
      s.phase = 'rangieren';
      api.knoepfe([{ key: 'w', label: 'Vor', taste: 'W' }, { key: 's', label: 'Zurück', taste: 'S' }]);
      api.aufgabe('Lass Uwe mit W vorfahren und mit S zurücksetzen. Halt an, sobald die Ampel grün zeigt und der Pfeil über dem Domdeckel steht.', 'Halt „Vor“ gedrückt, damit Uwe vorfährt, und „Zurück“ zum Zurücksetzen. Halt an, sobald die Ampel grün zeigt.', 'Grün heißt: Der Domdeckel steht höchstens einen halben Meter neben dem Rohr.');
      await api.bis(() => Math.abs(versatz()) <= 2 && Math.abs(s.lv) < .5);
      api.knoepfe([]); Snd.ok(); s.phase = 'rohr'; api.fortschritt(.3);
      api.kurz('Stopp, steht! Motor aus, Handbremse rein.', 'uwe');
      await api.warte(1.2);
      api.knoepfe([{ key: 's', label: 'Rohr runter', taste: 'S' }]);
      api.aufgabe('Senk das Verladerohr mit S, bis es dicht auf dem Domdeckel sitzt.', 'Halt „Rohr runter“, bis das Verladerohr dicht auf dem Domdeckel sitzt.');
      await api.bis(() => rohrUnten());
      s.phase = 'fuellen'; Snd.ok(); api.fortschritt(.45);
      await api.sag('Dicht! Schieber auf, die Waage zählt mit.', { mehr: 'Sitzt dicht. Jetzt öffnest Du den Schieber, dann läuft das PCC ins Silo. Die Waage unter dem Lkw zeigt Dir, wie viel schon drin ist.' });
      await api.sag('Tipp: Kurz vor 24 Tonnen zumachen, es läuft noch nach.', { mehr: 'Ein Tipp: Wenn Du den Schieber schließt, läuft noch etwas nach. Mach also kurz vor 24 Tonnen zu.' });
      api.knoepfe([{ key: 'e', label: 'Schieber', taste: 'E', cls: 'gelb' }, { key: 'f', label: 'Fertig', taste: 'F' }]);
      api.aufgabe('Öffne und schließe den Schieber mit E. Ziel sind 24 Tonnen, höchstens 0,3 daneben. Passt es, meldest Du mit F: Fertig.', 'Öffne und schließe den Schieber mit dem Knopf „Schieber“. Ziel sind 24 Tonnen. Passt es, tippst Du auf „Fertig“.', 'Nach dem Schließen läuft noch etwa eine halbe Tonne nach.');
      await api.bis(() => s.fertigGemeldet);
      api.knoepfe([{ key: 'w', label: 'Rohr hoch', taste: 'W' }]); s.phase = 'hoch'; api.fortschritt(.8);
      api.aufgabe('Zieh das Verladerohr mit W wieder ganz hoch, damit Uwe losfahren kann.', 'Halt „Rohr hoch“, bis das Verladerohr ganz oben ist.');
      await api.bis(() => s.rohr <= .02);
      api.knoepfe([]); UI.aufgabe(null);
      s.schein = true; Snd.stempel();
      const d = Math.abs(s.netto - 24);
      await api.sag(`Auf dem Lieferschein steht ${s.netto.toFixed(1).replace('.', ',')} Tonnen PCC. ${d <= .3 ? 'Ladung zu 100 Prozent wie bestellt.' : 'Nicht ganz genau, aber der Kunde nimmt es.'} Das Prozentzeichen ist Dein Code-Teil.`);
      await api.sag('Danke! Ich fahr zur Waage.', { mehr: 'Danke Dir! Dann fahr ich mal rüber zur Waage, da brauch ich noch Deine Freigabe.',  npc: 'uwe' });
      const q = (d <= .15 ? 1 : d <= .3 ? .9 : d <= .6 ? .65 : .4) - api.rt.fehler * .08;
      api.fertig({ geschafft: true, qualitaet: clamp(q, .15, 1) });
    },
    taste(k) {
      if (In.virt.has(k)) return;
      if (k === 'e') schieberUm();
      if (k === 'f' && s.phase === 'fuellen') this.fertig();
    },
    fertig() {
      if (s.schieber || s.nachlauf > .01) { api.kurz('Warte, es läuft noch. Erst Schieber zu und warten, bis die Waage steht.'); return; }
      if (s.netto < 23.7) { api.fehler(`Erst ${s.netto.toFixed(1).replace('.', ',')} Tonnen. Da fehlt noch etwas, mach den Schieber noch mal kurz auf.`); return; }
      if (s.netto > 24.3) { api.fehler(`${s.netto.toFixed(1).replace('.', ',')} Tonnen, das ist mehr als bestellt. Zu viel geht nicht zurück, das merken wir uns fürs nächste Mal.`); }
      s.fertigGemeldet = true; Snd.ok();
    },
    update(dt, tot) {
      s.t += dt;
      if (!tot && s.phase === 'rangieren') {
        const a = In.down('w') ? 1 : In.down('s') ? -1 : 0;
        s.lv = lerp(s.lv, a * 14, dt * 2.5);
        s.lx += s.lv * dt; s.lx = clamp(s.lx, -40, 260);
      } else s.lv = lerp(s.lv, 0, dt * 4);
      s.rad += s.lv * dt * .4;
      if (!tot && s.phase === 'rohr' && In.down('s')) s.rohr = Math.min(1, s.rohr + dt * .5);
      if (!tot && s.phase === 'hoch' && In.down('w')) s.rohr = Math.max(0, s.rohr - dt * .6);
      if (!tot && s.phase === 'fuellen') {
        if (In.press('e') && In.virt.has('e')) schieberUm();
        if (In.press('f') && In.virt.has('f')) this.fertig();
        s.fluss = lerp(s.fluss, s.schieber ? 1.6 : 0, dt * 3);
        if (!s.schieber && s.nachlauf > 0) { const x = Math.min(s.nachlauf, dt * .5); s.nachlauf -= x; s.netto += x; }
        if (s.schieber) s.netto += s.fluss * dt;
        if (s.netto > 25 && !s.vollGesagt) { s.vollGesagt = true; api.fehler('Das Silo ist voll, Schieber zu!'); }
      }
      motor.setze(Math.abs(s.lv) / 14, .05);
      rausch.setze(s.schieber || s.nachlauf > .01 ? .08 : 0, 600);
    },
    draw() {
      const d3 = D3.laeuft && welt3d();
      if (!d3) { himmel(110, s.t); }
      // Verladeanlage
      if (!d3) { R(140, 0, 120, 70, '#e6e1d3'); R(140, 0, 120, 4, '#c9c4b6'); R(150, 10, 100, 4, P.blau); T('PCC', 200, 30, P.blau, 2, 'c'); }
      if (!d3) { R(150, 70, 8, BODEN - 70, '#7d8a93'); R(242, 70, 8, BODEN - 70, '#7d8a93'); R(150, 70, 100, 14, '#c9cdd1'); }
      if (!d3) { R(0, 110, W, BODEN - 110, '#d9d4c4'); dither(0, 110, W, BODEN - 110, '#c9c4b6', .15); R(140, 110, 120, BODEN - 110, '#00000018'); }
      // Rohr
      const lang = 18 + s.rohr * 58;
      if (!d3) { R(ROHR_X - 7, 84, 14, lang, '#4f5a62'); for (let y = 86; y < 84 + lang; y += 5) R(ROHR_X - 7, y, 14, 1, '#3a3d42'); }
      R(ROHR_X - 9, 84 + lang - 4, 18, 5, '#3a3d42');
      if ((s.schieber || s.nachlauf > .01) && rohrUnten()) for (let i = 0; i < 2; i++) Teilchen.neu(ROHR_X + rnd(-3, 3), 84 + lang + 2, rnd(-2, 2), rnd(10, 30), '#ffffff', .2, { gr: 1, schwer: 0 });
      if (s.t - s.staubT < 1.5) for (let i = 0; i < 4; i++) Teilchen.neu(ROHR_X + rnd(-10, 10), 84 + lang, rnd(-30, 30), rnd(-10, 20), '#f4f6f8', 1, { gr: 3, schwer: -10, wachs: 6 });
      // Boden + Waage
      if (!d3) { R(0, BODEN, W, H - BODEN, '#8a8579'); R(60, BODEN, 270, 4, '#4f5a62'); }
      // Lkw
      if (!d3) { siloLkw(s.lx, BODEN, 0, s.rad); }
      // Domdeckel
      R(domX() - 5, BODEN - 41, 10, 3, '#55595e');
      if (s.phase === 'rangieren') {
        const v = versatz(), ok = Math.abs(v) <= 2;
        R(272, 66, 18, 40, '#000'); R(274, 68, 14, 36, '#20242a');
        kreis(281, 76, 4, !ok && v < 0 ? P.gelb : '#3a3a1a'); kreis(281, 86, 4, ok ? '#5fff5a' : '#164a1a'); kreis(281, 96, 4, !ok && v > 0 ? '#ff3a2a' : '#5a1a16');
        T(ok ? 'STOPP' : v < 0 ? 'VOR' : 'ZURÜCK', 281, 108, ok ? '#5fd35a' : P.gelb, 1, 'c');
        pfeilRunter(ROHR_X, BODEN - 56, s.t, ok ? '#5fd35a' : P.cyan);
        R(ROHR_X, BODEN - 70, 1, 4, P.cyan);
      }
      // Waagen-Display
      R(300, 120, 92, 50, '#000'); R(302, 122, 88, 46, '#0b1a12');
      T('NETTO', 306, 126, P.cyan); T(s.netto.toFixed(2).replace('.', ',') + ' T', 386, 136, Math.abs(s.netto - 24) <= .3 ? '#5fd35a' : s.netto > 24.3 ? '#ff5a4a' : P.kalk, 2, 'r');
      T('ZIEL 24,00 T', 306, 152, P.gelb); balken(306, 160, 80, 4, s.netto / 26, Math.abs(s.netto - 24) <= .3 ? '#5fd35a' : P.gelb, 23.7 / 26, 24.3 / 26);
      if (s.phase === 'fuellen' || s.phase === 'rohr') { T('SCHIEBER ' + (s.schieber ? 'AUF' : 'ZU'), 256, 92, s.schieber ? '#5fd35a' : P.kalk, 1, 'l'); }
      if (s.phase === 'rohr' || s.phase === 'fuellen') T(rohrUnten() ? 'ROHR DICHT' : 'ROHR ' + Math.round(s.rohr * 100) + '%', 256, 100, rohrUnten() ? '#5fd35a' : P.gelb, 1, 'l');
      if (!d3) { figur(118, BODEN, { helm: '#ffffff' }); }
      if (s.schein) {
        R(70, 30, 160, 150, '#000'); R(72, 32, 156, 146, '#f7f3e6');
        T('LIEFERSCHEIN', 150, 40, '#2c3140', 1, 'c'); T('WARE: PCC (LOSE)', 82, 58, '#2c3140'); T('MENGE: ' + s.netto.toFixed(1).replace('.', ',') + ' T', 82, 68, '#2c3140'); T('FAHRER: UWE', 82, 78, '#2c3140'); T('ABHOLUNG: 14:00', 82, 88, '#2c3140');
        T('LADUNG', 120, 120, '#2c3140', 2, 'c'); T('%', 190, 112, '#c0392b', 5, 'c');
      }
    }
  };
};
