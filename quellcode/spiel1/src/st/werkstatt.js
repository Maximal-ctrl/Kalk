ST_IMPL.werkstatt = api => {
  const DINGE = [
    { id: 'helm', name: 'Schweißhelm', gut: true },
    { id: 'taucher', name: 'Taucherbrille', gut: false, nein: 'Die hilft im Freibad. Gegen den Lichtbogen brauchst Du den Schweißhelm.' },
    { id: 'leder', name: 'Lederhandschuhe', gut: true },
    { id: 'strick', name: 'Strickhandschuhe', gut: false, nein: 'Die fangen bei Funken Feuer. Nimm die aus Leder.' },
    { id: 'jacke', name: 'Schweißerjacke', gut: true },
    { id: 'shirt', name: 'T-Shirt', gut: false, nein: 'Im T-Shirt holst Du Dir Brandflecken auf den Armen. Nimm die Schweißerjacke.' }
  ];
  const MX = 200, MY = 112, SK = 4.1;
  const herz = t => [MX + 16 * Math.sin(t) ** 3 * SK, MY - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * SK];
  const s = {
    t: 0, phase: 'psa', gewaehlt: new Set(), amp: 70, ampOk: false, drehW: null, hefte: [false, false],
    haelfte: 0, fort: 0, naht: [[], []], zeigerAn: false, px: 0, py: 0, tempo: 0, abst: 0, gut: 0, proben: 0, kbTempo: 1, zitter: 0, glut: 0,
    fertig: false, letzteMeldung: -9
  };
  const ringe = [[...herz(Math.PI)], [...herz(0.0001)]];
  const surr = Snd.brumm();
  const haelfteParam = (h, f) => h === 0 ? Math.PI + f * Math.PI : Math.PI - f * Math.PI;
  function waehle(i) {
    const d = DINGE[i]; if (s.gewaehlt.has(d.id)) return;
    if (!d.gut) { api.fehler(d.nein); return; }
    s.gewaehlt.add(d.id); Snd.ok();
  }
  function uebernehmen() {
    const a = s.amp;
    if (a < 100) { api.fehler('Das ist zu wenig Strom. Die Naht verbindet die Teile dann nicht richtig, das nennt man Bindefehler.'); return; }
    if (a > 160) { api.fehler('Das ist zu viel Strom. Das Blech wird zu heiß, und Du brennst Kerben oder ein Loch hinein.'); return; }
    if (a < 110 || a > 150) { api.kurz('Das geht gerade noch. Im grünen Bereich wird die Naht aber schöner.'); s.ampQ = .7; }
    else { api.kurz('Passt genau für das Blech.'); s.ampQ = 1; }
    s.ampOk = true; Snd.ok();
  }
  function heften(i) { if (s.hefte[i]) return; s.hefte[i] = true; Snd.zisch(.25); for (let k = 0; k < 14; k++) Teilchen.neu(ringe[i][0], ringe[i][1], rnd(-60, 60), rnd(-80, 10), k % 2 ? '#ffd21f' : '#fff6c8', .5, { gr: 1, schwer: 200 }); }
  function nahtSchritt(dt, df, abstand) {
    // df = Fortschritt in diesem Frame (0..1 je Hälfte)
    const tempo = df / dt; // Hälften pro Sekunde
    s.tempo = lerp(s.tempo, tempo, .2); s.abst = lerp(s.abst, abstand, .3);
    if (df <= 1e-5) { s.glut += dt; if (s.glut > 1.3 && s.t - s.letzteMeldung > 4) { s.letzteMeldung = s.t; api.fehler('Zu lange auf einer Stelle. Das Blech wird zu heiß und läuft durch.'); const [x, y] = herz(haelfteParam(s.haelfte, s.fort)); s.naht[s.haelfte].push({ x, y, d: 4, ok: false }); } return; }
    s.glut = 0;
    s.fort = Math.min(1, s.fort + df); if (s.fort > .985) s.fort = 1;
    const [x, y] = herz(haelfteParam(s.haelfte, s.fort));
    const zielT = .16; // ~6 s je Hälfte
    const tq = s.tempo / zielT;
    const gut = tq > .55 && tq < 1.6 && s.abst < 6;
    s.proben++; if (gut) s.gut++;
    s.naht[s.haelfte].push({ x: x + rnd(-.5, .5), y: y + rnd(-.5, .5), d: tq > 1.6 ? 1 : tq < .55 ? 3 : 2, ok: gut, ab: s.abst > 6 });
    if (tq > 2 && s.t - s.letzteMeldung > 4) { s.letzteMeldung = s.t; api.fehler('Schnell warst Du, aber die Naht wird zu dünn. Lass Dir mehr Zeit.'); }
    if (s.abst > 9 && s.t - s.letzteMeldung > 4) { s.letzteMeldung = s.t; api.fehler('Daneben ist auch geschweißt, nur hält es da nichts zusammen.'); }
    for (let k = 0; k < 3; k++) Teilchen.neu(x, y, rnd(-70, 70), rnd(-90, 0), k % 2 ? '#ffd21f' : '#fff6c8', rnd(.2, .5), { gr: 1, schwer: 260 });
  }
  /* ---------- 3D ---------- */
  let S3 = null;
  function welt3d() {
    if (!S3) {
      const w = new D3.Knoten(), b = new D3.Bau('seite');
      b.quader(-80, -60, 110, 480, 240, 130, '#6b7781');
      for (let x = -60; x < 460; x += 36) b.quader(x, -60, 104, x + 3, 240, 110, '#5d6a73');
      b.quader(-80, 150, -80, 480, 260, 130, '#4f5a62', { oben: '#5a656d' });
      for (let i = 0; i < 6; i++) b.quader(-60 + i * 16, 10, 60, -50 + i * 16, 150, 100, i % 2 ? '#2f5a3a' : '#3a6a46');
      for (let i = 0; i < 6; i++) b.quader(330 + i * 16, 10, 60, 340 + i * 16, 150, 100, i % 2 ? '#2f5a3a' : '#3a6a46');
      b.quader(70, 196, 0, 330, 204, 70, '#3a3d42', { oben: '#55595e' }).quader(76, 204, 6, 84, 240, 14, '#2a2c30').quader(316, 204, 6, 324, 240, 14, '#2a2c30').quader(76, 204, 56, 84, 240, 64, '#2a2c30').quader(316, 204, 56, 324, 240, 64, '#2a2c30');
      b.quader(30, 120, 20, 66, 196, 50, '#0460ad', { oben: '#1a78c4' }).quader(24, 190, 14, 72, 196, 56, '#3a3d42');
      Bauteile.figurSeite(b, 350, 210, 8, { helm: '#0460ad', weste: '#34506b' });
      w.dazu(D3.knoten(b));
      const blech = D3.knoten(new D3.Bau('seite').quader(110, 34, 0, 290, 198, 3, '#9aa3aa', { oben: '#c9cdd1' }).quader(120, 198, 4, 280, 204, 30, '#55595e'));
      w.dazu(blech);
      S3 = { w, blech, kam: D3.kamera('seite', { radius: 270, amb: .55 }) };
    }
    S3.blech.sichtbar = s.phase !== 'psa' && s.phase !== 'strom';
    g.clearRect(0, 0, W, H);
    if (!D3.render(S3.w, S3.kam)) return false;
    g.drawImage(D3.canvas, 0, 0);
    if (s.phase !== 'psa' && s.phase !== 'strom') dither(110, 34, 180, 164, '#8a9399', .12);
    return true;
  }
  return {
    _s: s,
    uebernahmeText: 'Lass mich mal, ich mach die Naht zu Ende. Schau genau hin.',
    async uebernahme() { s.phase = 'naht'; for (const h of [0, 1]) for (let f = s.naht[h].length ? s.fort : 0; f <= 1; f += .02) { const [x, y] = herz(haelfteParam(h, f)); s.naht[h].push({ x, y, d: 2, ok: true }); } s.fertig = true; },
    aufraeumen() { surr.stop(); },
    async ablauf() {
      await api.sag('Hi, ich bin Dirk, Ausbilder! Heute schweißt Du ein Herz.', { mehr: 'Ich bin Dirk, Ausbilder hier in der Lehrwerkstatt. Der Halter vom Band ist schon bei uns. Bevor Du da ranmusst, zeigst Du mir am Übungsblech, dass Deine Naht hält.' });
      await api.sag('Erst die Schutzausrüstung: drei von sechs Sachen.', { mehr: 'Heute ist ein Herz dran. Ich bleib die ganze Zeit neben Dir. Auf dem Tisch liegen sechs Sachen. Drei davon brauchst Du, damit Dir beim Schweißen nichts passiert.' });
      api.aufgabe('Klick die drei Teile an, die Dich beim Schweißen schützen. Die Zahlen 1 bis 6 auf der Tastatur gehen auch.', 'Tipp die drei Teile an, die Dich beim Schweißen schützen.', 'Denk an Augen, Hände und Arme. Der Lichtbogen ist grell, und es fliegen Funken.');
      await api.bis(() => s.gewaehlt.size === 3);
      api.fortschritt(.2); s.phase = 'strom';
      await api.sag('Am Drehrad stellst Du den Strom ein. Nicht zu wenig, nicht zu viel.', { mehr: 'Das ist unser Schweißgerät. Mit dem großen Drehrad stellst Du ein, wie viel Strom fließt. Mit zu wenig verbindet sich die Naht nicht, mit zu viel brennst Du ein Loch hinein.' });
      api.knoepfe([{ key: 'a', label: '−', taste: 'A' }, { key: 'd', label: '+', taste: 'D' }, { key: 'e', label: 'Übernehmen', taste: 'E', cls: 'gelb' }]);
      api.aufgabe('Für dieses Blech passt alles zwischen 110 und 150 Ampere. Halt die Maustaste auf dem Drehrad und dreh im Kreis, oder nimm A und D. Passt der Wert, drück E.', 'Für dieses Blech passt alles zwischen 110 und 150 Ampere. Leg den Finger aufs Drehrad und dreh es im Kreis, bis die Anzeige grün ist. Dann tipp auf Übernehmen.', 'Im Uhrzeigersinn wird es mehr, andersherum weniger.');
      await api.bis(() => s.ampOk);
      api.knoepfe([{ key: 'e', label: 'Heften', taste: 'E' }]); s.phase = 'heften'; api.fortschritt(.4);
      await api.sag('Erst zwei Heftpunkte, dann verrutscht nichts.', { mehr: 'Bevor Du die Naht ziehst, heftest Du das Herz mit zwei kurzen Punkten fest. Dann verrutscht nichts, wenn das Blech heiß wird.' });
      api.aufgabe('Klick auf die zwei blauen Ringe, unten an der Spitze und oben in der Mitte. Mit E geht es auch.', 'Tipp auf die zwei blauen Ringe, unten an der Spitze und oben in der Mitte.', 'Die Ringe liegen auf dem Herzen: einer unten an der Spitze, einer oben in der Kerbe.');
      await api.bis(() => s.hefte[0] && s.hefte[1]);
      s.phase = 'naht'; api.fortschritt(.55);
      await api.sag('Jetzt die Naht: links von der Spitze zur Mitte, dann rechts.', { mehr: 'Jetzt kommt die Naht. Du fährst die Kontur entlang, erst die linke Hälfte von der Spitze bis zur Mitte, dann die rechte. Die Anzeige zeigt Dein Tempo und wie weit Du von der Naht weg bist.' });
      api.knoepfe([{ key: 'space', label: 'Schweißen', taste: 'Leertaste', cls: 'gelb' }, { key: 's', label: 'Langsamer', taste: 'S' }, { key: 'w', label: 'Schneller', taste: 'W' }]);
      api.aufgabe('Halt die Leertaste, dann folgt der Brenner der Kontur. Mit W wirst Du schneller, mit S langsamer. Mit der Maus geht es auch: Maustaste auf dem gelben Ring halten und die Kontur entlangziehen.', 'Setz den Finger auf den gelben Ring und zieh ihn gleichmäßig die Kontur entlang. Oder halt „Schweißen“ gedrückt.', 'Zieh langsam und gleichmäßig. Wird die Anzeige gelb oder rot, pass Dein Tempo an.');
      await api.bis(() => s.fort >= 1);
      s.haelfte = 1; s.fort = 0; s.zeigerAn = false; Snd.ok();
      api.kurz('Die linke Hälfte hält. Setz jetzt unten an der Spitze wieder an und zieh die rechte Hälfte.');
      await api.bis(() => s.fort >= 1);
      api.knoepfe([]); UI.aufgabe(null); s.fertig = true; surr.setze(0);
      const q = s.proben ? s.gut / s.proben : .5;
      await api.sag(q > .8 ? 'Saubere Naht. Die würde ich so abnehmen.' : q > .55 ? 'Hält. Ein paar Stellen sind noch dünn, das kommt mit Übung.' : 'Zusammen ist es. Wir üben das noch ein paar Mal, dann wird es schön.');
      await api.sag('Das Herz ist Dein Code-Teil!', { mehr: 'Das Herz kommt als Code-Teil auf Deinen Laufzettel.' });
      api.fertig({ geschafft: true, qualitaet: clamp(q * .75 + (s.ampQ || .7) * .25 - api.rt.fehler * .05, .15, 1) });
    },
    taste(k) {
      if (s.phase === 'psa' && /^[1-6]$/.test(k)) waehle(+k - 1);
      if (s.phase === 'strom' && k === 'e' && !In.virt.has('e')) uebernehmen();
      if (s.phase === 'heften' && k === 'e' && !In.virt.has('e')) heften(s.hefte[0] ? 1 : 0);
    },
    zeiger(art, x, y) {
      if (s.phase === 'psa' && art === 'runter') DINGE.forEach((d, i) => { const gx = 70 + (i % 3) * 130, gy = 70 + Math.floor(i / 3) * 80; if (Math.abs(x - gx) < 50 && Math.abs(y - gy) < 34) waehle(i); });
      if (s.phase === 'strom') {
        const w = Math.atan2(y - 140, x - 120);
        if (art === 'runter' && Math.hypot(x - 120, y - 140) < 50) s.drehW = w;
        else if (art === 'zieh' && s.drehW != null) { let d = w - s.drehW; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; s.amp = clamp(s.amp + d * 40, 40, 250); s.drehW = w; if (Math.random() < .3) Snd.tick(); }
        else if (art === 'hoch') s.drehW = null;
        if (art === 'runter' && x > 250 && x < 350 && y > 170 && y < 200) uebernehmen();
      }
      if (s.phase === 'heften' && art === 'runter') ringe.forEach((r, i) => { if (Math.hypot(x - r[0], y - r[1]) < 14) heften(i); });
      if (s.phase === 'naht' && !s.fertig) {
        if (art === 'runter') { const [hx, hy] = herz(haelfteParam(s.haelfte, s.fort)); if (Math.hypot(x - hx, y - hy) < 18) { s.zeigerAn = true; s.px = x; s.py = y; } }
        if (art === 'zieh' && s.zeigerAn) { s.px = x; s.py = y; }
        if (art === 'hoch') s.zeigerAn = false;
      }
    },
    update(dt, tot) {
      s.t += dt;
      if (tot) { surr.setze(0); return; }
      if (s.phase === 'strom') {
        if (In.down('a')) s.amp = clamp(s.amp - 50 * dt, 40, 250);
        if (In.down('d')) s.amp = clamp(s.amp + 50 * dt, 40, 250);
        if (In.press('e') && In.virt.has('e')) uebernehmen();
      }
      if (s.phase === 'heften' && In.press('e') && In.virt.has('e')) heften(s.hefte[0] ? 1 : 0);
      if (s.phase === 'naht' && !s.fertig) {
        let df = 0, ab = 0, aktiv = false;
        if (s.zeigerAn) {
          aktiv = true;
          // nächster Punkt voraus suchen
          let best = s.fort, bd = 1e9;
          for (let f = s.fort; f <= Math.min(1, s.fort + .12); f += .004) { const [hx, hy] = herz(haelfteParam(s.haelfte, f)); const d = Math.hypot(s.px - hx, s.py - hy); if (d < bd) { bd = d; best = f; } }
          df = Math.max(0, best - s.fort); ab = bd;
        } else if (In.down('space')) {
          aktiv = true;
          if (In.down('w')) s.kbTempo = Math.min(2.4, s.kbTempo + dt * 1.2);
          if (In.down('s')) s.kbTempo = Math.max(.2, s.kbTempo - dt * 1.2);
          s.zitter += dt; s.kbTempo += Math.sin(s.zitter * 1.7) * dt * .5 + Math.sin(s.zitter * 4.3) * dt * .25;
          s.kbTempo = clamp(s.kbTempo, .2, 2.4);
          df = .16 * s.kbTempo * dt; ab = 0;
        }
        if (aktiv) nahtSchritt(dt, df, ab);
        surr.setze(aktiv ? .1 : 0, 2400);
      } else surr.setze(0);
    },
    draw() {
      const d3 = D3.laeuft && welt3d();
      // Werkstatt-Hintergrund
      if (!d3) { R(0, 0, W, H, '#6b7781'); for (let y = 0; y < 150; y += 20) R(0, y, W, 1, '#5d6a73'); }
      if (!d3) { R(0, 150, W, 90, '#4f5a62'); }
      if (s.phase === 'psa') {
        R(10, 26, 380, 190, '#8a5a2b'); R(10, 26, 380, 4, '#a8733c');
        DINGE.forEach((d, i) => {
          const gx = 70 + (i % 3) * 130, gy = 70 + Math.floor(i / 3) * 80, an = s.gewaehlt.has(d.id);
          R(gx - 50, gy - 32, 100, 66, an ? '#2f6a42' : '#00000033'); if (an) rahmen(gx - 50, gy - 32, 100, 66, P.gruenH);
          zeichneDing(d.id, gx, gy - 6);
          T(d.name, gx, gy + 20, P.kalk, 1, 'c', '#000'); if (!IST_TOUCH) T(String(i + 1), gx - 44, gy - 28, P.gelb);
        });
        T(s.gewaehlt.size + ' / 3', 200, 222, P.kalk, 2, 'c');
        return;
      }
      // Schweißtisch
      if (!d3) { R(80, 26, 240, 180, '#3a3d42'); R(84, 30, 232, 172, '#55595e'); for (let x = 90; x < 316; x += 16) R(x, 30, 1, 172, '#4a4f55'); }
      if (s.phase === 'strom') {
        R(40, 60, 170, 150, '#000'); R(42, 62, 166, 146, P.blau); R(42, 62, 166, 6, P.blau); T('SCHWEISSGERÄT', 125, 70, '#fff', 1, 'c');
        R(150, 84, 50, 26, '#0b1a12'); const a = Math.round(s.amp), gr = a >= 110 && a <= 150, ge = a >= 100 && a <= 160;
        T(a + ' A', 175, 93, gr ? '#5fd35a' : ge ? P.gelb : '#ff5a4a', 1, 'c');
        kreis(120, 140, 34, '#20242a'); kreis(120, 140, 30, '#3a3d42');
        const w = (s.amp - 40) / 210 * Math.PI * 1.6 - Math.PI * 1.3;
        R(120 + Math.cos(w) * 22 - 3, 140 + Math.sin(w) * 22 - 3, 6, 6, P.gelb); kreis(120, 140, 8, '#55595e');
        for (let i = 0; i <= 10; i++) { const ww = i / 10 * Math.PI * 1.6 - Math.PI * 1.3, v = 40 + i * 21; R(120 + Math.cos(ww) * 37, 140 + Math.sin(ww) * 37, 2, 2, v >= 110 && v <= 150 ? '#5fd35a' : '#c9cdd1'); }
        balken(230, 120, 140, 10, (s.amp - 40) / 210, gr ? '#5fd35a' : ge ? P.gelb : P.rot, (110 - 40) / 210, (150 - 40) / 210);
        T('40', 230, 134, P.kalk); T('250 A', 370, 134, P.kalk, 1, 'r'); T('110–150 A', 300, 108, '#5fd35a', 1, 'c');
        R(250, 172, 100, 26, '#000'); R(252, 174, 96, 22, P.gelb); T('ÜBERNEHMEN', 300, 182, '#000', 1, 'c');
        if (!s.drehW && Math.floor(s.t * 2) % 2) { T('↻', 120, 98, P.gelb, 2, 'c'); }
        return;
      }
      // Blech + Herz
      if (!d3) { R(110, 34, 180, 164, '#9aa3aa'); R(110, 34, 180, 3, '#c9cdd1'); dither(110, 34, 180, 164, '#8a9399', .2); }
      for (let i = 0; i <= 120; i++) { const [x, y] = herz(i / 120 * Math.PI * 2); PX(x, y, '#5d666d'); }
      if (s.phase === 'heften') ringe.forEach((r, i) => { if (!s.hefte[i]) { const p = Math.floor(s.t * 3) % 2; kreis(r[0], r[1], 7 + p, P.cyan); kreis(r[0], r[1], 5 + p, '#9aa3aa'); } });
      for (let i = 0; i < 2; i++) if (s.hefte[i]) { kreis(ringe[i][0], ringe[i][1], 3, '#6b5a40'); PX(ringe[i][0], ringe[i][1], '#c9a46a'); }
      for (const h of s.naht) for (const p of h) { const c = p.ab ? '#7a6a50' : p.ok ? '#c9a46a' : p.d === 3 ? '#4a2a1a' : '#a89070'; R(p.x - p.d / 2, p.y - p.d / 2, p.d, p.d, c); }
      if (s.phase === 'naht' && !s.fertig) {
        const [hx, hy] = herz(haelfteParam(s.haelfte, s.fort));
        const aktiv = s.zeigerAn || In.down('space');
        if (aktiv) { kreis(hx, hy, 4, '#ffffff'); kreis(hx, hy, 2, '#fffbe0'); g.globalAlpha = .18; kreis(hx, hy, 18, '#bfe8ff'); g.globalAlpha = 1; }
        else { const p = Math.floor(s.t * 3) % 2; kreis(hx, hy, 8 + p, P.gelb); kreis(hx, hy, 6 + p, '#9aa3aa'); pfeilRunter(hx, hy - 10, s.t); }
        // Anzeige
        const x = 300, y = 40; R(x - 2, y - 2, 94, 54, '#000'); R(x, y, 90, 50, P.nacht);
        const tq = s.tempo / .16;
        T('TEMPO', x + 4, y + 4, P.cyan); balken(x + 4, y + 12, 82, 6, tq / 2.4, tq > .55 && tq < 1.6 ? '#5fd35a' : tq > 1.6 ? P.rot : P.gelb, .55 / 2.4, 1.6 / 2.4);
        T('ABSTAND', x + 4, y + 24, P.cyan); balken(x + 4, y + 32, 82, 6, 1 - clamp(s.abst / 12, 0, 1), s.abst < 6 ? '#5fd35a' : s.abst < 9 ? P.gelb : P.rot, .5, 1);
        T(s.haelfte === 0 ? 'LINKS' : 'RECHTS', x + 45, y + 42, P.kalk, 1, 'c');
      }
      if (s.fertig) { const pk = []; for (let i = 0; i < 40; i++) { const [hx, hy] = herz(i / 40 * Math.PI * 2 + .0001); pk.push([200 + (hx - 200) * .3, 108 + (hy - 112) * .3]); } poly(pk, '#000'); poly(pk.map(([x, y]) => [200 + (x - 200) * .85, 108 + (y - 108) * .85]), '#c0392b'); }
      // Dirk
      if (!d3) { figur(350, 210, { helm: '#0460ad', weste: '#34506b' }); }
    }
  };
  function zeichneDing(id, x, y) {
    if (id === 'helm') { R(x - 14, y - 14, 28, 26, '#20242a'); R(x - 9, y - 6, 18, 8, '#3d6b3a'); R(x - 14, y - 14, 28, 3, '#3a3d42'); }
    if (id === 'taucher') { R(x - 16, y - 6, 32, 12, '#2a8fc0'); R(x - 13, y - 4, 26, 8, P.glas); R(x - 20, y - 2, 4, 3, '#2a8fc0'); R(x + 16, y - 2, 4, 3, '#2a8fc0'); R(x - 1, y - 8, 2, 16, '#ffd21f'); }
    if (id === 'leder') { for (const o of [-9, 9]) { R(x + o - 6, y - 6, 12, 18, '#b0793a'); R(x + o - 6, y - 12, 3, 8, '#b0793a'); R(x + o - 2, y - 14, 3, 9, '#b0793a'); R(x + o + 2, y - 12, 3, 7, '#b0793a'); R(x + o - 6, y + 8, 12, 4, '#8a5a2b'); } }
    if (id === 'strick') { for (const o of [-9, 9]) { R(x + o - 6, y - 6, 12, 18, '#c0392b'); R(x + o - 6, y - 12, 3, 8, '#c0392b'); R(x + o - 2, y - 14, 3, 9, '#c0392b'); R(x + o + 2, y - 12, 3, 7, '#c0392b'); for (let i = 0; i < 4; i++) R(x + o - 6, y - 4 + i * 4, 12, 1, '#fff'); } }
    if (id === 'jacke') { R(x - 12, y - 12, 24, 26, '#5a4a32'); R(x - 20, y - 12, 8, 20, '#5a4a32'); R(x + 12, y - 12, 8, 20, '#5a4a32'); R(x - 1, y - 12, 2, 26, '#3a2e1e'); R(x - 6, y - 14, 12, 3, '#3a2e1e'); }
    if (id === 'shirt') { R(x - 11, y - 10, 22, 24, '#f4f2ec'); R(x - 18, y - 10, 7, 9, '#f4f2ec'); R(x + 11, y - 10, 7, 9, '#f4f2ec'); R(x - 4, y - 10, 8, 3, '#c9c4b6'); T(':)', x, y, '#0460ad', 1, 'c'); }
  }
};
