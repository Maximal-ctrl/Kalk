ST_IMPL.leitstand = api => {
  const s = {
    t: 0, phase: 'intro', brenn: 52, temp: 925, verlauf: [], gruen: 0, regel: 0, feucht: 0, feuchtT: -1, alarm: false, alarmT: -1, alarmQuitt: false,
    ueberT: 0, ueberGesagt: -9, fertig: false, co2: 6.8
  };
  const brumm = Snd.brumm();
  const sollTemp = () => 640 + s.brenn * 5.6 - s.feucht;
  const co2Rest = t => clamp(6.8 - (t - 925) * .034, .3, 6.8);
  /* ---------- 3D ---------- */
  let S3 = null;
  function welt3d() {
    if (!S3) {
      const w = new D3.Knoten(), b = new D3.Bau('seite');
      b.quader(-80, -60, 110, 480, 240, 130, '#1b2a3a');
      for (let x = -60; x < 460; x += 70) b.quader(x, 0, 104, x + 60, 80, 110, '#3a5f86').quader(x + 28, 0, 103, x + 31, 80, 104, '#1b2a3a');
      b.quader(-80, 200, -60, 480, 260, 130, '#22364a', { oben: '#2a4058' });
      b.quader(-80, 196, -20, 480, 204, 40, '#2f4a63', { oben: '#3a5878' }).quader(-80, 204, -18, 480, 240, 30, '#1b2a3a');
      for (const [x, y, ww, hh] of [[14, 18, 110, 170], [134, 16, 254, 114], [134, 134, 128, 56], [264, 134, 124, 28], [298, 164, 90, 26]]) b.quader(x, y, 1, x + ww, y + hh, 12, '#0a1622', { oben: '#2a3d52' });
      for (let i = 0; i < 6; i++) b.quader(150 + i * 36, 192, -14, 170 + i * 36, 196, 4, ['#c0392b', '#5fb35a', '#ffd21f', '#70ceec', '#5fb35a', '#c0392b'][i]);
      Bauteile.figurSeite(b, 24, 236, -8, { helm: '#9a9a9a', weste: '#0460ad' });
      w.dazu(D3.knoten(b));
      S3 = { w, kam: D3.kamera('seite', { radius: 270, amb: .5, ambF: [.6, .7, 1] }) };
    }
    g.clearRect(0, 0, W, H);
    if (!D3.render(S3.w, S3.kam)) return false;
    g.drawImage(D3.canvas, 0, 0);
    return true;
  }
  return {
    _s: s,
    uebernahmeText: 'Lass mich mal ran, ich fahr den Ofen in den grünen Bereich. Schau Dir an, wie ich es mache.',
    async uebernahme() { s.brenn = 75; s.temp = 1050; s.fertig = true; s.phase = 'ende'; },
    aufraeumen() { brumm.stop(); },
    async ablauf() {
      await api.sag('Olaf hier, Leitstand. Das Labor sagt: Ofen zu kalt.', { mehr: 'Hier Olaf, Meister im Leitstand. Von hier aus fahren wir alle Öfen im Werk. Das Labor hat gerade Deinen Bericht geschickt.' });
      await api.sag('Dreh den Brennstoff hoch: Ziel 1.000 bis 1.100 Grad.', { mehr: '6,8 Prozent CO₂ im Kalk, also nicht durchgebrannt. Der Ofen ist zu kalt. Du drehst jetzt die Brennstoffzufuhr hoch, bis die Brennzone im grünen Bereich ist: 1.000 bis 1.100 Grad.' });
      await api.sag('Achtung, der Ofen reagiert träge. Nicht überdrehen!', { mehr: 'Aber Vorsicht: Der Ofen ist träge. Bis eine Änderung in der Brennzone ankommt, dauert es. Und zu heiß ist auch nicht gut, dann wird der Kalk überbrannt.' });
      s.phase = 'regeln';
      api.knoepfe([{ key: 'w', label: 'Mehr Brennstoff', taste: 'W' }, { key: 's', label: 'Weniger', taste: 'S' }]);
      api.aufgabe('Stell mit W und S die Brennstoffzufuhr ein. Bring die Temperatur der Brennzone in den grünen Bereich und halt sie dort.', 'Stell mit „Mehr Brennstoff“ und „Weniger“ die Zufuhr ein. Bring die Temperatur der Brennzone in den grünen Bereich und halt sie dort.', 'Die gestrichelte Linie zeigt, wohin die Temperatur gerade läuft.');
      await api.bis(() => s.temp >= 1000);
      api.fortschritt(.35);
      api.kurz('Gut, die Brennzone ist im Grünen. Jetzt halten.');
      s.feuchtT = s.t + 6;
      await api.bis(() => s.t > s.feuchtT);
      Snd.piep(2);
      api.kurz('Achtung, vom Steinbruch kommt nasser Stein. Der kühlt den Ofen ab. Gegensteuern!');
      s.feucht = 75;
      await api.warte(9);
      s.feucht = 0;
      s.alarmT = s.t + 5;
      await api.bis(() => s.t > s.alarmT);
      s.alarm = true; s.alarmStart = s.t; Snd.piep(5);
      api.knoepfe([{ key: 'w', label: 'Mehr Brennstoff', taste: 'W' }, { key: 's', label: 'Weniger', taste: 'S' }, { key: 'e', label: 'Quittieren', taste: 'E', cls: 'rot' }]);
      api.aufgabe('Ein Alarm blinkt rot: Kühlluftgebläse 2. Quittier ihn mit E, damit die Instandhaltung Bescheid bekommt. Dann weiter regeln.', 'Ein Alarm blinkt rot. Tipp auf „Quittieren“, damit die Instandhaltung Bescheid bekommt. Dann weiter regeln.');
      await api.bis(() => s.alarmQuitt);
      api.knoepfe([{ key: 'w', label: 'Mehr Brennstoff', taste: 'W' }, { key: 's', label: 'Weniger', taste: 'S' }]);
      api.funk('Instandhaltung hier, wir schauen uns das Gebläse an. Danke für die Meldung.', 'mia');
      api.aufgabe('Halt die Brennzone im grünen Bereich, bis der Balken „Im Grünen“ voll ist.', 'Halt die Brennzone im grünen Bereich, bis der Balken „Im Grünen“ voll ist.');
      await api.bis(() => s.gruen >= 22);
      api.knoepfe([]); UI.aufgabe(null); s.fertig = true; s.phase = 'ende'; Snd.ok();
      await api.sag('Sauber! Die 9 ist Dein Code-Teil.', { mehr: 'Sauber gefahren. Der Kalk kommt jetzt gut durchgebrannt aus dem Ofen. Auf dem Monitor steht „Ofen 9: CO₂-Rest im Soll“. Die 9 ist Dein Code-Teil.' });
      api.fertig({ geschafft: true, qualitaet: clamp(s.gruen / Math.max(1, s.regel) * 1.2 - api.rt.fehler * .1, .15, 1) });
    },
    taste(k) { if (k === 'e' && s.alarm && !s.alarmQuitt && !In.virt.has('e')) { s.alarmQuitt = true; s.alarm = false; Snd.ok(); } },
    zeiger(art, x, y) { if (art === 'runter' && s.alarm && x > 300 && y > 150 && y < 200) { s.alarmQuitt = true; s.alarm = false; Snd.ok(); } },
    update(dt, tot) {
      s.t += dt;
      if (!tot && s.phase === 'regeln') {
        if (In.down('w')) s.brenn = clamp(s.brenn + dt * 14, 0, 100);
        if (In.down('s')) s.brenn = clamp(s.brenn - dt * 14, 0, 100);
        if (In.press('e') && In.virt.has('e') && s.alarm) { s.alarmQuitt = true; s.alarm = false; Snd.ok(); }
        if (s.alarm && s.t - s.alarmStart > 10 && !s.alarmGemeckert) { s.alarmGemeckert = true; api.fehler('Der Alarm blinkt schon eine ganze Weile. Erst quittieren, dann weitermachen.'); }
      }
      if (s.phase === 'regeln' || s.phase === 'ende') {
        const soll = sollTemp() + Math.sin(s.t * .7) * 6;
        s.temp += (soll - s.temp) * dt * .16;
      }
      if (s.phase === 'regeln' && !tot && s.temp >= 1000 - 0) {
        s.regel += dt; if (s.temp >= 1000 && s.temp <= 1100) s.gruen += dt;
        if (s.temp > 1110) { s.ueberT += dt; if (s.ueberT > 2 && s.t - s.ueberGesagt > 7) { s.ueberGesagt = s.t; api.fehler('Zu heiß! Jetzt wird der Kalk überbrannt und reagiert nachher zu langsam. Nimm Brennstoff zurück.'); } } else s.ueberT = 0;
      }
      s.co2 = co2Rest(s.temp);
      if (s.t - (s.letztP || 0) > .25) { s.letztP = s.t; s.verlauf.push(s.temp); if (s.verlauf.length > 120) s.verlauf.shift(); }
      brumm.setze(.03 + s.brenn / 100 * .07, 120 + s.brenn * 3);
    },
    draw() {
      const d3 = D3.laeuft && welt3d();
      if (!d3) { R(0, 0, W, H, '#0d1b2a'); R(0, 190, W, 50, '#1b2a3a'); R(0, 190, W, 3, '#2a3d52'); }
      // Ofen-Schema
      R(14, 18, 110, 170, '#000'); R(16, 20, 106, 166, '#06223f'); T('SCHACHTOFEN 9', 69, 24, P.cyan, 1, 'c');
      R(52, 36, 34, 140, '#3a3d42'); R(56, 40, 26, 132, '#55595e');
      const z = clamp((s.temp - 850) / 300, 0, 1);
      for (let y = 0; y < 132; y += 4) { const zone = y > 50 && y < 92; const f = zone ? mix('#7a3a1a', '#ffd21f', z) : y <= 50 ? mix('#55595e', '#8a6a4a', z * .6) : '#8a8f95'; R(57, 40 + y, 24, 3, f); }
      T('VORWÄRMEN', 104, 50, '#b9cde0', 1, 'c'); T('BRENN-', 104, 104, P.gelb, 1, 'c'); T('ZONE', 104, 111, P.gelb, 1, 'c'); T('KÜHLEN', 104, 150, '#9fd3ea', 1, 'c');
      // Flammen
      if (s.brenn > 5) for (let i = 0; i < 3; i++) { const fx = 46 + i * 0, fy = 100 + i * 6; R(fx - 4, fy, 4, 2, Math.floor(s.t * 10 + i) % 2 ? P.orange : P.gelb); R(88, fy, 4, 2, Math.floor(s.t * 10 + i + 1) % 2 ? P.orange : P.gelb); }
      // Trend
      const gx = 136, gy = 18, gw = 250, gh = 110;
      R(gx - 2, gy - 2, gw + 4, gh + 4, '#000'); R(gx, gy, gw, gh, '#06223f');
      const yv = v => gy + gh - (v - 850) / 350 * gh;
      R(gx, yv(1100), gw, yv(1000) - yv(1100), '#123a2a');
      T('1100', gx + 2, yv(1100) - 6, '#5fd35a'); T('1000', gx + 2, yv(1000) + 1, '#5fd35a');
      for (let i = 1; i < s.verlauf.length; i++) { const x0 = gx + (i - 1) / 120 * gw, x1 = gx + i / 120 * gw; linie(x0, clamp(yv(s.verlauf[i - 1]), gy, gy + gh - 1), x1, clamp(yv(s.verlauf[i]), gy, gy + gh - 1), s.verlauf[i] > 1100 ? '#ff5a4a' : s.verlauf[i] >= 1000 ? '#5fd35a' : P.gelb); }
      // Ziel (gestrichelt)
      const ziel = clamp(yv(sollTemp()), gy, gy + gh - 1); for (let x = gx; x < gx + gw; x += 6) R(x, ziel, 3, 1, P.cyan);
      T('BRENNZONE', gx + gw - 4, gy + 4, P.cyan, 1, 'r');
      T(Math.round(s.temp) + ' °C', gx + gw - 4, gy + 12, s.temp > 1100 ? '#ff5a4a' : s.temp >= 1000 ? '#5fd35a' : P.gelb, 2, 'r');
      // Werte
      const wx = 136, wy = 136;
      R(wx - 2, wy - 2, 124, 52, '#000'); R(wx, wy, 120, 48, '#06223f');
      T('BRENNSTOFF', wx + 4, wy + 4, P.cyan); T(Math.round(s.brenn) + ' %', wx + 116, wy + 4, P.kalk, 1, 'r'); balken(wx + 4, wy + 12, 112, 6, s.brenn / 100, P.orange);
      T('CO2-REST', wx + 4, wy + 24, P.cyan); T(s.co2.toFixed(1).replace('.', ',') + ' %', wx + 116, wy + 24, s.co2 <= 4 && s.co2 > 1 ? '#5fd35a' : s.co2 <= 1 ? P.gelb : '#ff5a4a', 1, 'r');
      T(s.co2 <= 1 ? 'ÜBERBRANNT?' : s.co2 <= 4 ? 'IM SOLL' : 'ZU ROH', wx + 4, wy + 34, s.co2 <= 4 && s.co2 > 1 ? '#5fd35a' : P.gelb);
      // Im Grünen
      R(266, 136, 120, 24, '#000'); R(268, 138, 116, 20, '#06223f'); T('IM GRÜNEN', 272, 141, P.cyan); balken(272, 150, 108, 5, s.gruen / 22, '#5fd35a');
      // Alarm
      R(300, 166, 86, 22, '#000');
      if (s.alarm) { R(302, 168, 82, 18, Math.floor(s.t * 4) % 2 ? '#c0392b' : '#7a1a14'); T('ALARM GEBLÄSE 2', 343, 171, '#fff', 1, 'c'); T('QUITTIEREN', 343, 179, P.gelb, 1, 'c'); }
      else { R(302, 168, 82, 18, '#12301f'); T(s.alarmQuitt ? 'QUITTIERT' : 'KEINE ALARME', 343, 175, '#5fd35a', 1, 'c'); }
      if (s.feucht > 0) T('NASSER STEIN!', 200, 206, Math.floor(s.t * 3) % 2 ? P.gelb : '#ff7a2a', 1, 'c');
      if (s.fertig) { R(140, 60, 180, 50, '#000'); R(142, 62, 176, 46, '#06223f'); T('OFEN 9', 230, 68, P.kalk, 2, 'c'); T('CO2-REST IM SOLL', 230, 84, '#5fd35a', 1, 'c'); T('9', 300, 72, P.gelb, 4, 'c'); }
      // Olaf am Pult
      if (!d3) { R(0, 200, W, 40, '#22364a'); R(0, 200, W, 2, '#2f4a63'); }
      if (!d3) { figur(24, 236, { helm: '#9a9a9a', weste: '#0460ad' }); }
    }
  };
};
