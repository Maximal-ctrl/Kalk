ST_IMPL.band = api => {
  const ANTR = [ // Reihenfolge = Weg des Steins
    { id: 'brecher', name: 'Brecher', taste: '1', sx: 58, sy: 106 },
    { id: 'band1', name: 'Band 1', taste: '2', sx: 150, sy: 104 },
    { id: 'sieb', name: 'Sieb', taste: '3', sx: 246, sy: 50 },
    { id: 'band2', name: 'Band 2', taste: '4', sx: 330, sy: 84 }
  ];
  const B1 = [[92, 160], [222, 86]], B2 = [[270, 96], [398, 116]];
  const s = {
    t: 0, laeuft: { brecher: false, band1: false, sieb: false, band2: false }, phase: 'anfahren',
    schalter: 1, schloss: false, testOk: false, zahn: { x: 150, y: 124, auf: false, zieh: false, inKiste: false }, foto: false, fotoBlitz: -9,
    steine: [], zufuhr: .3, last: 0, gruenZeit: 0, regelZeit: 0, schwall: 0, schwallT: -1, ueberGesagt: false, stoerungen: 0, display: false, metallT: -1
  };
  const brumm = Snd.brumm();
  const pos = (seg, t) => { const [a, b] = seg; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
  const allesLaeuft = () => ANTR.every(a => s.laeuft[a.id]);
  const naechster = () => { for (let i = ANTR.length - 1; i >= 0; i--) if (!s.laeuft[ANTR[i].id]) return i; return -1; };
  function starte(i) {
    const a = ANTR[i];
    if (s.phase === 'gesperrt' || s.phase === 'stoerung') { api.kurz(s.schalter === 0 ? 'Die Anlage ist am Hauptschalter aus.' : 'Erst die Störung beheben.'); return; }
    if (s.phase === 'wieder' && s.schalter === 0) { api.kurz(s.schloss ? 'Erst Dein Schloss ab und den Hauptschalter auf 1.' : 'Erst den Hauptschalter wieder auf 1.'); return; }
    if (s.laeuft[a.id]) { Snd.tick(); return; }
    // Prüfen: läuft alles dahinter?
    for (let j = i + 1; j < ANTR.length; j++) if (!s.laeuft[ANTR[j].id]) {
      s.laeuft[a.id] = true;
      const was = { band2: 'Band 2', sieb: 'Das Sieb', band1: 'Band 1' }[ANTR[j].id];
      api.fehler(`${was} steht noch, aber davor läuft schon etwas und schiebt Stein nach. Der fällt jetzt am Übergang neben das Band. Fang noch mal vom Ende her an.`);
      for (let k = 0; k < 18; k++) Teilchen.neu(a.sx + rnd(-10, 10), a.sy + 30, rnd(-20, 20), rnd(-30, 0), '#e6e1d3', 1.4, { gr: 2, schwer: 200, boden: 222 });
      setTimeout(() => { for (const x of ANTR) s.laeuft[x.id] = false; }, 700);
      return;
    }
    s.laeuft[a.id] = true; Snd.ton(300 + i * 80, .2, 'sawtooth', .05, 520 + i * 80); Snd.ok();
  }
  function schritt() { // E: nächster Schritt am Schaltschrank
    if (s.phase === 'stoerung') { if (s.schalter === 1) klickSchalter(); else if (!s.schloss) klickSchloss(); else klickStart(); }
    else if (s.phase === 'gesperrt') { if (!s.zahn.inKiste) { s.zahn.inKiste = true; s.zahn.x = 200; s.zahn.y = 196; Snd.stempel(); } else if (!s.foto) klickFoto(); }
    else if (s.phase === 'wieder') { if (s.schloss) klickSchloss(); else if (s.schalter === 0) klickSchalter(); else { const n = naechster(); if (n >= 0) starte(n); } }
  }
  function klickSchalter() {
    if (s.phase === 'stoerung') { if (s.schalter === 1) { s.schalter = 0; for (const a of ANTR) s.laeuft[a.id] = false; Snd.ton(200, .1, 'square', .08); } return; }
    if (s.phase === 'wieder') { if (s.schloss) { api.fehler('Der Schalter lässt sich nicht drehen, solange Dein Schloss dran ist. Nimm es zuerst ab.'); return; } if (s.schalter === 0) { s.schalter = 1; Snd.ton(300, .1, 'square', .08); } }
  }
  function klickSchloss() {
    if (s.phase === 'stoerung') { if (s.schalter === 1) { api.fehler('Erst den Hauptschalter auf 0. Dann kommt Dein Schloss dran.'); return; } if (!s.schloss) { s.schloss = true; Snd.stempel(); } return; }
    if (s.phase === 'wieder' && s.schloss) { s.schloss = false; Snd.ton(700, .06); }
  }
  function klickStart() {
    if (s.phase !== 'stoerung') return;
    if (!s.schloss) { api.fehler('Erst Hauptschalter aus und Dein Schloss dran. Dann probierst Du mit Start, ob wirklich nichts anläuft.'); return; }
    s.testOk = true; Snd.ton(150, .25, 'square', .05);
  }
  function klickFoto() { if (s.phase !== 'gesperrt' || !s.zahn.inKiste || s.foto) return; s.foto = true; s.fotoBlitz = s.t; Snd.ton(1500, .05); Snd.krach(.08, .2, 3000, 0, 'highpass'); }
  /* ---------- 3D ---------- */
  let S3 = null;
  function bau3d() {
    const w = new D3.Knoten(), b = new D3.Bau('seite');
    b.quader(-60, -40, 110, 470, 230, 130, '#6b7781', { vorne: '#6b7781' });
    for (let x = -40; x < 460; x += 40) b.quader(x, -40, 104, x + 4, 230, 110, '#5d6a73');
    b.quader(-60, 0, 90, 470, 14, 110, '#7a8791');
    b.quader(-60, 224, -60, 470, 260, 130, '#4f5a62', { oben: '#5a656d' });
    for (let i = 0; i < 30; i++) b.quader((i * 53) % 420, 223.6, -50 + (i * 31) % 170, (i * 53) % 420 + 5, 224, -48 + (i * 31) % 170, '#45505a');
    // Bunker
    b.prisma([[14, 44], [96, 44], [76, 96], [34, 96]], 4, 60, '#7d8a93', 'xy', { mantel: '#6b7781' });
    b.prisma([[22, 60], [88, 60], [80, 52], [30, 52]], 8, 56, '#e6e1d3');
    // Brecherhaus
    b.quader(24, 98, 4, 96, 170, 64, '#c9c4b6', { oben: P.blau }).quader(24, 98, 3.6, 96, 102, 64, P.blau).quader(40, 120, 3.6, 80, 160, 10, '#3a3d42');
    b.quader(24, 170, 4, 96, 224, 64, '#b9b2a0');
    // Band 1 + 2
    for (const [A, Bp] of [[B1[0], B1[1]], [B2[0], B2[1]]]) { Modelle.streifenSeite(b, A[0], A[1] + 2, Bp[0], Bp[1] + 2, 6, 30, 4, '#2a2c30'); Modelle.streifenSeite(b, A[0], A[1] - .5, Bp[0], Bp[1] - .5, 8, 28, 1.5, '#1d1d1b'); }
    for (let i = 0; i < 8; i++) { const [x, y] = pos(B1, i / 7); b.quader(x - 1.5, y + 4, 6, x + 1.5, 224, 9, '#4f5a62').quader(x - 1.5, y + 4, 27, x + 1.5, 224, 30, '#4f5a62'); }
    for (let i = 0; i < 5; i++) { const [x, y] = pos(B2, i / 4); b.quader(x - 1.5, y + 4, 6, x + 1.5, y + 34, 9, '#4f5a62').quader(x - 1.5, y + 4, 27, x + 1.5, y + 34, 30, '#4f5a62'); }
    for (const [x, y] of [B1[0], B1[1], B2[0]]) b.zylinder(x, y + 2, 5, 4, 26, 'z', '#55595e', 8);
    b.quader(226, 96, 6, 232, 224, 30, '#4f5a62').quader(264, 96, 6, 270, 224, 30, '#4f5a62');
    // Metallsuchgerät
    b.quader(112, 104, 4, 116, 132, 32, '#3a3d42').quader(138, 104, 4, 142, 132, 32, '#3a3d42').quader(112, 104, 4, 142, 108, 32, '#3a3d42');
    // Schrottkiste, Schaltschrank
    b.quader(182, 196, 0, 220, 222, 24, '#c0392b', { oben: '#8a2a20' }).quader(184, 198, 2, 218, 200, 22, '#2b2b2b');
    b.quader(304, 140, 0, 396, 224, 26, '#c9cdd1', { oben: '#7d8a93' });
    b.quader(-10, 196, 30, 20, 224, 60, '#ffd21f');
    w.dazu(D3.knoten(b));
    const sieb = D3.knoten(new D3.Bau('seite').quader(-26, -12, 4, 26, 10, 32, '#c9cdd1', { oben: '#4f5a62' }).quader(-24, -10, 3.6, 24, -7, 32, '#4f5a62'));
    const rotor = D3.knoten(new D3.Bau('seite').quader(-12, -2, 2, 12, 2, 6, '#8a8f95').quader(-2, -12, 2, 2, 12, 6, '#8a8f95'));
    rotor.pos = [60, 140, 0];
    w.dazu(sieb);
    S3 = { w, sieb, rotor, kam: D3.kamera('seite', { radius: 270, amb: .55, licht: [.35, .8, .9] }) };
  }
  function welt3d() {
    if (!S3) bau3d();
    S3.sieb.pos = [246, 82 + (s.laeuft.sieb ? Math.sin(s.t * 40) : 0), 0];
    S3.rotor.rot = [0, 0, s.laeuft.brecher ? s.t * 8 : 0];
    g.clearRect(0, 0, W, H);
    if (!D3.render(S3.w, S3.kam)) return false;
    g.drawImage(D3.canvas, 0, 0);
    return true;
  }
  return {
    _s: s,
    uebernahmeText: 'Die Zeit ist um. Den Rest mache ich für Dich fertig.',
    async uebernahme() { for (const a of ANTR) s.laeuft[a.id] = true; s.schalter = 1; s.schloss = false; s.display = true; s.phase = 'ende'; },
    aufraeumen() { brumm.stop(); },
    async ablauf() {
      await api.sag('Hi, ich bin Mia, Azubi Elektronik! Diese Anlage bringt Deinen Stein ins Werk.', { mehr: 'Hi, ich bin Mia und lerne hier Elektronikerin für Betriebstechnik. Dein Stein aus dem SKW liegt jetzt unten im Bunker, und diese Anlage bringt ihn ins Werk.' });
      await api.sag('Brecher macht ihn klein, Band 1 bringt ihn zum Sieb, Band 2 ins Werk.', { mehr: 'Im Brecherhaus wird der Stein zuerst kleingebrochen. Band 1 bringt ihn hoch zum Sieb, dort werden die Steine nach Größe sortiert. Band 2 bringt sie weiter ins Werk.' });
      await api.sag('Wichtig: Immer vom Ende her starten, also zuerst Band 2.', { mehr: 'Gestartet wird immer vom Ende her, also zuerst Band 2. Sonst schiebt ein Band Stein auf eins, das noch steht.' });
      api.aufgabe('Fang an und klick auf das Schild von Band 2. Mit der Taste 4 geht es auch. Dann die anderen Antriebe, immer vom Ende her.', 'Fang an und tipp auf das Schild von Band 2. Dann die anderen Antriebe, immer vom Ende her.', 'Band 2 ist das Ende der Anlage. Sein Schild ist gelb umrahmt.');
      await api.bis(() => allesLaeuft());
      api.fortschritt(.25); UI.aufgabe(null);
      api.kurz('Läuft. Gleich kommt Dein Stein.');
      s.phase = 'laeuft'; s.zufuhr = .45;
      await api.warte(4.5);
      // Störung
      s.phase = 'stoerung'; s.laeuft.band1 = false; s.laeuft.brecher = false; s.zahn.auf = true; s.metallT = s.t; s.stoerungen = 1; Snd.piep(4);
      await api.sag('Alarm! Metall auf dem Gurt, Band 1 steht.', { mehr: 'Das Metallsuchgerät hat angeschlagen und Band 1 gestoppt. Da liegt etwas auf dem Gurt, das dort nicht hingehört.' });
      await api.sag('Erst sichern, dann anfassen: drei Schritte am Schaltschrank.', { mehr: 'Bevor Du an den Gurt fasst, sicherst Du die Anlage. Das machst Du hier am Schaltschrank in drei Schritten.' });
      api.knoepfe([{ key: 'e', label: 'Nächster Schritt', taste: 'E' }]);
      api.aufgabe('Dreh zuerst den Hauptschalter auf 0. Häng dann Dein eigenes Schloss an den Schalter. Drück zum Schluss auf Start: Wenn nichts anläuft, ist die Anlage sicher.', null, 'Klick auf die Schilder am Schaltschrank unten rechts. Mit E geht immer der nächste Schritt.');
      await api.bis(() => s.testOk);
      s.phase = 'gesperrt'; api.fortschritt(.5);
      api.aufgabe('Läuft nicht an, jetzt ist es sicher. Zieh den Zahn mit der Maus vom Band in die rote Schrottkiste oder drück E.', 'Läuft nicht an, jetzt ist es sicher. Zieh den Zahn vom Band in die rote Schrottkiste.', 'Fass den Zahn unter dem gelben Pfeil an und lass ihn erst über der Kiste wieder los.');
      await api.bis(() => s.zahn.inKiste);
      await api.sag('Ein Baggerzahn! Gut, dass der nicht ins Sieb kam.', { mehr: 'Ein Zahn vom Baggerlöffel. Gut, dass der nicht bis ins Sieb gekommen ist.' });
      api.aufgabe('Unter der Trommel oben am Band 1 sitzt der Abstreifer, er kratzt den Gurt sauber. Sein Halter ist gerissen: Klick drauf oder drück E, dann geht ein Foto an die Werkstatt.', 'Unter der Trommel oben am Band 1 sitzt der Abstreifer. Sein Halter ist gerissen: Tipp drauf, dann geht ein Foto an die Werkstatt.');
      await api.bis(() => s.foto);
      await api.sag('Foto ist raus. Jetzt Dein Schloss ab und die Anlage wieder starten.', { mehr: 'Das Foto ist bei der Werkstatt, die kümmert sich um den Halter. Jetzt fährst Du die Anlage wieder an, und dazu nimmst Du zuerst Dein Schloss ab.' });
      s.phase = 'wieder';
      api.aufgabe('Nimm Dein Schloss ab, dreh den Hauptschalter auf 1 und starte die Antriebe wie vorhin vom Ende her. Das blinkende Schild zeigt Dir, wer dran ist.', null, 'Mit E geht immer der nächste Schritt.');
      await api.bis(() => allesLaeuft() && s.schalter === 1);
      api.fortschritt(.7);
      s.phase = 'regeln'; s.zufuhr = .2; s.last = 20;
      api.knoepfe([{ key: 'w', label: 'Mehr Stein', taste: 'W' }, { key: 's', label: 'Weniger', taste: 'S', cls: '' }]);
      await api.sag('Halt das Band im grünen Bereich: 60 bis 90 Prozent.', { mehr: 'Jetzt kommt laufend Stein aus dem Bunker. Wie voll das Band ist, siehst Du an der Anzeige über Band 1. Zwischen 60 und 90 Prozent ist richtig, das ist der grüne Bereich.' });
      api.aufgabe('Am Bunker stellst Du ein, wie viel Stein aufs Band kommt, mit W und S. Bring die Bandlast ins Grüne und halt sie dort.', 'Mit „Mehr Stein“ und „Weniger“ stellst Du am Bunker ein, wie viel Stein aufs Band kommt. Bring die Bandlast ins Grüne und halt sie dort.', 'Das Band braucht einen Moment, bis es auf eine neue Einstellung reagiert.');
      s.regelZeit = 0; s.gruenZeit = 0;
      await api.bis(() => s.regelZeit > 8 || s.last >= 60);
      s.schwallT = s.t + 7;
      api.kurz('Gleich kippt ein SKW in den Bunker, dann kommt kurz viel auf einmal. Halt die Bandlast trotzdem im Grünen.');
      await api.bis(() => s.regelZeit > 32);
      api.knoepfe([]); UI.aufgabe(null);
      s.display = true; s.phase = 'ende'; Snd.stempel();
      const anteil = s.gruenZeit / s.regelZeit;
      await api.sag('Störungen: 0. Die 0 ist Dein Code-Teil!', { mehr: 'Auf dem Display am Schaltschrank steht jetzt „Störungen: 0“. Die 0 ist Dein Code-Teil.' });
      api.fertig({ geschafft: true, qualitaet: clamp(.45 + anteil * .65 - api.rt.fehler * .1, .15, 1) });
    },
    taste(k) {
      const i = ['1', '2', '3', '4'].indexOf(k);
      if (i >= 0 && ['anfahren', 'wieder', 'stoerung', 'gesperrt'].includes(s.phase)) starte(i);
      if (k === 'e' && !In.virt.has('e')) schritt();
    },
    zeiger(art, x, y) {
      const z = s.zahn;
      if (art === 'runter') {
        for (let i = 0; i < 4; i++) { const a = ANTR[i]; if (Math.abs(x - a.sx) < 20 && Math.abs(y - a.sy - 6) < 11) { starte(i); return; } }
        if (x > 312 && x < 346 && y > 150 && y < 186) { klickSchalter(); return; }
        if (x > 348 && x < 372 && y > 150 && y < 186) { klickSchloss(); return; }
        if (x > 312 && x < 346 && y > 190 && y < 212) { klickStart(); return; }
        if (z.auf && !z.inKiste && Math.abs(x - z.x) < 12 && Math.abs(y - z.y) < 12) {
          if (s.phase !== 'gesperrt') { api.fehler('Halt! Erst Hauptschalter aus und Dein Schloss dran. Ein Band, das plötzlich anläuft, zieht Dich mit.'); return; }
          z.zieh = true; return;
        }
        if (Math.hypot(x - 226, y - 98) < 13) klickFoto();
      }
      if (art === 'zieh' && z.zieh) { z.x = x; z.y = y; }
      if (art === 'hoch' && z.zieh) { z.zieh = false; if (x > 182 && x < 220 && y > 180 && y < 222) { z.inKiste = true; z.x = 200; z.y = 196; Snd.stempel(); } else { z.x = 150; z.y = 124; api.kurz('Lass ihn erst über der roten Kiste los.'); } }
    },
    update(dt, tot) {
      s.t += dt;
      if (In.press('e') && In.virt.has('e')) schritt();
      if (s.phase === 'regeln' && !tot) {
        if (In.press('w')) { s.zufuhr = clamp(s.zufuhr + .1, 0, 1); Snd.tick(); }
        if (In.press('s')) { s.zufuhr = clamp(s.zufuhr - .1, 0, 1); Snd.tick(); }
        const schwall = s.schwallT > 0 && s.t > s.schwallT && s.t < s.schwallT + 6 ? 40 : 0;
        if (schwall && !s.schwallAn) { s.schwallAn = true; Snd.rumpeln(1.2); }
        const soll = s.zufuhr * 110 + schwall;
        s.last += (soll - s.last) * dt * .55;
        s.regelZeit += dt; if (s.last >= 60 && s.last <= 90) s.gruenZeit += dt;
        if (s.last > 100 && Math.random() < .5) Teilchen.neu(rnd(100, 210), rnd(100, 150), rnd(-10, 10), rnd(-20, 0), '#e6e1d3', 1.4, { gr: 2, schwer: 200, boden: 224 });
        if (s.last > 100 && !s.ueberGesagt) { s.ueberGesagt = true; api.fehler('Zu viel! Jetzt fällt Stein vom Band. Nimm etwas zurück.'); }
        if (s.last < 100) s.ueberGesagt = s.last > 85 && s.ueberGesagt;
      }
      // Steine auf den Bändern
      const rate = s.phase === 'regeln' ? s.last / 100 : s.phase === 'laeuft' || s.phase === 'ende' ? .6 : 0;
      if (s.laeuft.brecher && s.laeuft.band1 && Math.random() < rate * dt * 14) s.steine.push({ b: 1, t: 0, f: ['#e6e1d3', '#d9d4c4', '#c8c2b0'][ri(0, 2)] });
      for (const st of s.steine) {
        const l = st.b === 1 ? s.laeuft.band1 : s.laeuft.band2; if (!l) continue;
        st.t += dt * (st.b === 1 ? .22 : .3);
        if (st.t >= 1) { if (st.b === 1) { if (s.laeuft.sieb) { st.b = 2; st.t = 0; } else st.t = 1; } else st.weg = true; }
      }
      s.steine = s.steine.filter(x => !x.weg).slice(-160);
      const an = ANTR.filter(a => s.laeuft[a.id]).length;
      brumm.setze(an * .05, 180 + an * 40);
    },
    draw() {
      const d3 = D3.laeuft && welt3d();
      if (!d3) { R(0, 0, W, H, '#5d6a73'); R(0, 0, W, 40, '#7a8791'); }
      if (!d3) { for (let x = 0; x < W; x += 40) R(x, 0, 2, 226, '#6b7781'); }
      if (!d3) { R(0, 224, W, 16, '#4f5a62'); dither(0, 224, W, 16, '#3f4850', .4); }
      // Bunker
      if (!d3) { poly([[14, 44], [96, 44], [76, 96], [34, 96]], '#7d8a93'); poly([[18, 48], [92, 48], [74, 92], [36, 92]], '#55606a'); }
      if (!d3) { poly([[22, 60], [88, 60], [74, 92], [36, 92]], '#e6e1d3'); dither(22, 60, 66, 32, '#c8c2b0', .3); }
      // Brecherhaus
      if (!d3) { R(24, 98, 72, 72, '#c9c4b6'); R(24, 98, 72, 4, P.blau); R(40, 120, 40, 40, '#3a3d42'); }
      const rot = s.laeuft.brecher ? s.t * 8 : 0; for (let i = 0; i < 4; i++) { const w = rot + i * Math.PI / 2; R(60 + Math.cos(w) * 10 - 2, 140 + Math.sin(w) * 10 - 2, 4, 4, '#8a8f95'); } kreis(60, 140, 4, '#6b6f75');
      // Band 1
      if (!d3) { linie(B1[0][0], B1[0][1] + 4, B1[1][0], B1[1][1] + 4, '#2a2c30', 4); linie(B1[0][0], B1[0][1], B1[1][0], B1[1][1], '#1d1d1b', 3); }
      if (!d3) { for (let i = 0; i < 8; i++) { const [x, y] = pos(B1, i / 7); R(x - 1, y + 4, 3, 224 - y - 4, '#4f5a62'); } }
      if (s.laeuft.band1) for (let i = 0; i < 12; i++) { const [x, y] = pos(B1, ((i / 12) + s.t * .22) % 1); PX(x, y + 1, '#4b4f55'); }
      if (!d3) { kreis(B1[1][0], B1[1][1] + 2, 4, '#55595e'); kreis(B1[0][0], B1[0][1] + 2, 4, '#55595e'); }
      // Abstreifer
      R(220, 92, 10, 3, s.foto ? '#8a8f95' : '#c0392b'); if (s.phase === 'gesperrt' && s.zahn.inKiste && !s.foto) { rahmen(212, 86, 26, 16, Math.floor(s.t * 3) % 2 ? P.gelb : '#000'); pfeilRunter(225, 84, s.t); }
      // Sieb
      if (!d3) { g.save(); g.translate(246, 82 + (s.laeuft.sieb ? Math.sin(s.t * 40) : 0)); R(-26, -12, 52, 22, '#c9cdd1'); R(-24, -10, 48, 3, '#4f5a62'); for (let x = -22; x < 22; x += 4) R(x, -4, 2, 10, '#7d8a93'); g.restore(); }
      if (!d3) { R(226, 96, 6, 128, '#4f5a62'); R(264, 96, 6, 128, '#4f5a62'); }
      // Band 2
      if (!d3) { linie(B2[0][0], B2[0][1] + 4, B2[1][0], B2[1][1] + 4, '#2a2c30', 4); linie(B2[0][0], B2[0][1], B2[1][0], B2[1][1], '#1d1d1b', 3); }
      if (!d3) { for (let i = 0; i < 5; i++) { const [x, y] = pos(B2, i / 4); R(x - 1, y + 4, 3, 30, '#4f5a62'); } }
      T('INS WERK →', 360, 128, P.kalk, 1, 'c');
      // Steine
      for (const st of s.steine) { const [x, y] = pos(st.b === 1 ? B1 : B2, st.t); R(x - 1, y - 3, 3, 3, st.f); }
      // Metallsuchgerät
      if (!d3) { R(112, 128, 30, 4, '#3a3d42'); R(112, 108, 4, 22, '#3a3d42'); R(138, 108, 4, 22, '#3a3d42'); R(112, 106, 30, 4, '#3a3d42'); }
      if (s.metallT > 0 && s.phase === 'stoerung' && Math.floor(s.t * 4) % 2) { R(124, 100, 6, 6, P.rot); }
      // Zahn
      const z = s.zahn;
      if (z.auf) { g.save(); g.translate(Math.round(z.x), Math.round(z.y)); R(-5, -3, 10, 6, '#8a8f95'); R(-5, -3, 10, 2, '#c9cdd1'); poly([[5, -3], [10, 0], [5, 3]], '#6b6f75'); g.restore(); if (s.phase === 'gesperrt' && !z.inKiste && !z.zieh) pfeilRunter(z.x, z.y - 8, s.t); }
      // Schrottkiste
      if (!d3) { R(182, 196, 38, 26, '#000'); R(184, 198, 34, 22, '#c0392b'); R(184, 198, 34, 3, '#e2453b'); } T('SCHROTT', 201, 208, '#fff', 1, 'c', '#000');
      // Antriebsschilder
      const nxt = naechster();
      ANTR.forEach((a, i) => {
        const l = s.laeuft[a.id];
        const blink = (s.phase === 'anfahren' || s.phase === 'wieder') && i === nxt && Math.floor(s.t * 3) % 2;
        const st = s.phase === 'stoerung' && a.id === 'band1' ? 'STOPP' : l ? 'LÄUFT' : 'STEHT';
        R(a.sx - 21, a.sy - 1, 42, 16, '#000'); R(a.sx - 20, a.sy, 40, 14, blink ? P.gelb : P.nacht);
        T(a.name, a.sx, a.sy + 2, blink ? '#000' : P.cyan, 1, 'c'); T(st, a.sx, a.sy + 8, l ? P.gruenH : st === 'STOPP' ? '#ff7a6c' : P.grau, 1, 'c');
        if (!IST_TOUCH) T(a.taste, a.sx + 17, a.sy + 2, P.gelb, 1, 'c');
      });
      // Schaltschrank
      R(304, 140, 92, 84, '#000'); R(306, 142, 88, 80, '#c9cdd1'); R(306, 142, 88, 4, '#7d8a93'); T('SCHALTSCHRANK', 350, 148, '#2c3140', 1, 'c');
      // Hauptschalter
      R(312, 156, 34, 30, '#ffd21f'); kreis(329, 171, 11, '#c0392b'); g.save(); g.translate(329, 171); g.rotate(s.schalter ? 0 : -Math.PI / 2); R(-2, -11, 4, 22, '#7a1a14'); g.restore();
      T('1', 341, 158, '#000'); T('0', 314, 158, '#000');
      // Schloss-Öse
      R(350, 156, 20, 30, '#8a8f95'); T('SCHLOSS', 360, 188, '#2c3140', 1, 'c');
      if (s.schloss) { R(354, 168, 12, 10, P.rot); R(356, 162, 2, 7, '#c9cdd1'); R(362, 162, 2, 7, '#c9cdd1'); R(356, 161, 8, 2, '#c9cdd1'); T('DU', 360, 171, '#fff', 1, 'c'); } else { R(357, 160, 6, 8, '#55595e'); }
      // Start
      R(312, 192, 34, 18, '#2f6a42'); T('START', 329, 198, '#fff', 1, 'c');
      if (s.testOk && s.phase === 'gesperrt') T('LÄUFT NICHT AN', 350, 214, '#2f6a42', 1, 'c');
      // Display
      R(350, 192, 40, 18, '#0b1a12'); T(s.display ? 'STÖR: 0' : 'STÖR: ' + s.stoerungen, 370, 198, s.display ? '#5fd35a' : s.stoerungen ? '#ff5a4a' : '#5fd35a', 1, 'c');
      if (s.phase === 'stoerung') { const ziel = s.schalter === 1 ? [312, 156, 34, 30] : !s.schloss ? [350, 156, 20, 30] : [312, 192, 34, 18]; rahmen(ziel[0] - 2, ziel[1] - 2, ziel[2] + 4, ziel[3] + 4, Math.floor(s.t * 3) % 2 ? P.gelb : '#000'); }
      if (s.phase === 'wieder') { const ziel = s.schloss ? [350, 156, 20, 30] : s.schalter === 0 ? [312, 156, 34, 30] : null; if (ziel) rahmen(ziel[0] - 2, ziel[1] - 2, ziel[2] + 4, ziel[3] + 4, Math.floor(s.t * 3) % 2 ? P.gelb : '#000'); }
      // Bandlast-Anzeige
      if (s.phase === 'regeln' || s.phase === 'ende') {
        const x = 120, y = 52, w = 120;
        R(x - 2, y - 2, w + 4, 34, '#000'); R(x, y, w, 30, P.nacht);
        const l = Math.round(s.last), farbe = l >= 60 && l <= 90 ? '#7ad36f' : l > 90 ? '#ff7a6c' : P.gelb;
        T('BANDLAST', x + 4, y + 3, P.cyan); T(l + '%', x + w - 4, y + 3, farbe, 1, 'r');
        R(x + 4, y + 11, w * .6 - 4, 6, '#c99a1e'); R(x + w * .6, y + 11, w * .3, 6, '#3f9a46'); R(x + w * .9, y + 11, w * .1 - 4, 6, '#c33b31');
        R(x + 4 + clamp(s.last / 100, 0, 1) * (w - 8) - 1, y + 9, 3, 10, '#fff');
        T('BUNKER ' + Math.round(s.zufuhr * 100) + '%', x + w / 2, y + 22, P.gedimmt || '#b9cde0', 1, 'c');
        if (s.schwallT > 0 && s.t > s.schwallT && s.t < s.schwallT + 6) T('SKW KIPPT!', 55, 36, P.gelb, 1, 'c');
      }
      if (s.t - s.fotoBlitz < .15) R(0, 0, W, H, '#ffffff');
    }
  };
};
