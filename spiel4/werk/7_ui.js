/* ---------- Oberfläche: Panels, Puzzles, Events, Hauptschleife ---------- */
function toast(m) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
toastF = toast;
let panelArt = null;
function zeigen(html, art = 'x') { panelArt = art; $('#panelBox').innerHTML = `<button class="schliessen" onclick="zu()">✕</button>` + html; $('#panel').classList.add('an'); }
function zu() { $('#panel').classList.remove('an'); panelArt = null; puzStop = true; EVENT_WETTER = false; }
$('#panel').addEventListener('pointerdown', e => { if (e.target.id === 'panel' && !panelArt?.startsWith('puz')) zu(); });
const fertigTxt = (ok, txt) => `<p class="mitte ${ok ? 'gut' : 'schlecht'}">${txt}</p>`;
/* ---------- Geräte ---------- */
let geraetMenge = 1;
function panelGeraete(i) {
  klick(); const w = W(), a = anlId(w, i), A = ANLAGEN[a], wirkTxt = ['Gewinn', 'Tempo', 'Gewinn & Anlage billiger'];
  const zeilen = A.g.map(([n, ic], gg) => { const lv = w.g[i][gg], max = lv >= GERAET_MAX; let k = 0, p = 0, gm = w.geld; const ziel = geraetMenge === 0 ? GERAET_MAX : geraetMenge;
    for (let l = lv; l < GERAET_MAX && k < ziel; l++) { const c = geraetKosten(i, gg, l) * (1 - .08 * fo('werkstatt')); if (geraetMenge === 0 && c > gm) break; gm -= c; p += c; k++; }
    if (geraetMenge === 0 && k === 0 && !max) { k = 1; p = preisGeraet(w, i, gg); }
    const ok = !max && w.geld >= p && k > 0, jetzt = geraetWirkung(gg, lv), dann = geraetWirkung(gg, lv + k);
    return `<div class="zeile"><div class="ic gross">${ic}</div><div><b>${n}</b> <span class="tag">Stufe ${lv}/${GERAET_MAX}</span><small>${wirkTxt[gg]} x${zahl(jetzt)} ${max ? '' : `→ <span class="gut">x${zahl(dann)}</span>`}</small><div class="fort"><i style="width:${lv / GERAET_MAX * 100}%"></i></div></div>
      <button class="kauf ${ok ? 'ok' : ''}" ${max ? 'disabled' : ''} onclick="if(geraetKaufen(${i},${gg},${k}))panelGeraete(${i})">${max ? 'MAX' : `+${k}<br>${euro(p)}`}</button></div>`; }).join('');
  zeigen(`<h2>⚙ GERÄTE · ${A.n.toUpperCase()}</h2><p class="fein">Jedes Gerät macht die Anlage dauerhaft besser. Kasse: <b>${euro(w.geld)}</b></p>
    <div class="modi">${[1, 5, 10, 0].map(m => `<button class="${geraetMenge === m ? 'an' : ''}" onclick="geraetMenge=${m};panelGeraete(${i})">${m ? '+' + m : 'MAX'}</button>`).join('')}</div>${zeilen}
    <p class="fein">${A.ic} Anlage: ${w.n[i]} Stück · ${dauer(zyklus(w, i))} pro Durchlauf · ${euro(rateAnl(w, i))}/s</p>`, 'geraete');
}
function panelAzubi(i) {
  klick(); const w = W(), a = anlId(w, i), A = ANLAGEN[a], p = preisAzubi(w, i), ok = w.geld >= p, mid = S.meister[a];
  zeigen(`<h2>👷 AZUBI · ${A.n.toUpperCase()}</h2><div class="karte"><div class="ic gross">🎓</div><div><b>${A.beruf}</b><small>Ausbildung: ${A.jahre}</small><p>${A.t}</p></div></div>
    ${w.az[i] ? `<p class="mitte gut">✔ Eingestellt – die Anlage läuft automatisch, auch offline.</p>` : `<p class="mitte">Mit Azubi läuft die Anlage <b>automatisch</b> – auch wenn Du offline bist.</p><button class="knopf ${ok ? 'gelb' : 'grau'}" onclick="azubiKaufen(${i});panelAzubi(${i})">EINSTELLEN · ${euro(p)}</button>`}
    <h3>🎖 MEISTER/-IN</h3>${mid ? `<div class="karte" style="--r:${SELTEN[MK[mid].s].f}"><div class="ic gross">🎖</div><div><b>${MK[mid].name}</b><small style="color:${SELTEN[MK[mid].s].f}">${SELTEN[MK[mid].s].n} · Karte Stufe ${S.karten[mid]}</small><small>Dauerhaft x${zahl(meisterMult(a))} Gewinn · Akkord x${SELTEN[MK[mid].s].x} für ${SELTEN[MK[mid].s].dauer} s</small></div></div>` : '<p class="fein">Noch kein Meister. Meister/-innen gibt es in Kisten im 🎁 Shop.</p>'}
    <button class="knopf grau" onclick="panelMeister('${a}')">MEISTER WÄHLEN</button>`, 'azubi');
}
function bauenFrage(i) { const w = W(); if (i > 0 && !w.n[i - 1]) return toast('Erst die Anlage davor bauen!'); if (kaufenEins(i)) { cacheLeeren(); fanfare(); konfetti(LW / 2, kartenY(i) + 90, 40); } }
/* ---------- Werk ---------- */
function panelWerk() {
  klick(); const w = W(), d = WD(), b = briefeNeu(w);
  zeigen(`<h2>🏭 ${d.lang.toUpperCase()}</h2><p class="fein">${d.R.fakt}</p>
    <div class="stat"><div>Kasse<b>${euro(w.geld)}</b></div><div>Ertrag<b>${euro(rateWerk(w, false))}/s</b></div><div>Kalkqualität<b>${d.R.q} %</b></div><div>Standortwert<b>x${zahl(d.wert * d.qf)}</b></div></div>
    <h3>📜 MODERNISIEREN</h3><p>Baue das Werk neu und moderner auf: Anlagen, Geräte und Azubis fangen wieder bei null an, dafür bekommst Du <b>Meisterbriefe</b>. Jeder Brief gibt <b>+${(2 + .5 * fo('erbe')).toLocaleString('de-DE')} %</b> Gewinn in <b>allen</b> Werken.</p>
    <div class="stat"><div>Meisterbriefe<b>${zahl(S.briefe)}</b></div><div>Jetzt dazu<b class="${b ? 'gut' : ''}">+${zahl(b)}</b></div></div>
    <button class="knopf ${b >= Math.max(1, S.briefe * .1) ? 'gelb' : 'grau'}" onclick="modernFrage()">MODERNISIEREN (+${zahl(b)} 📜)</button><p class="fein">Tipp: Lohnt sich, wenn Du Deine Briefe damit deutlich erhöhst.</p>`, 'werk');
}
function modernFrage() { const b = briefeNeu(W()); if (b < 1) return toast('Noch keine neuen Meisterbriefe – erst mehr verdienen.'); zeigen(`<h2>📜 WIRKLICH MODERNISIEREN?</h2><p class="mitte">Du bekommst <b>${zahl(b)} Meisterbriefe</b>. Dieses Werk startet neu.</p><button class="knopf gelb" onclick="if(modernisieren()){cacheLeeren();zu();konfetti(LW/2,scrollY+200,90);SHAKE=8;}">JA, MODERNISIEREN</button><button class="knopf grau" onclick="panelWerk()">ZURÜCK</button>`); }
/* ---------- Weltkarte ---------- */
const KONT = [[[-168, 66], [-140, 70], [-100, 72], [-80, 68], [-62, 58], [-55, 50], [-66, 44], [-76, 35], [-81, 25], [-90, 29], [-97, 26], [-97, 18], [-88, 15], [-80, 8], [-84, 10], [-92, 15], [-105, 20], [-112, 30], [-118, 34], [-124, 40], [-124, 48], [-132, 55], [-150, 60], [-165, 60]],
  [[-55, 82], [-30, 83], [-20, 72], [-40, 60], [-52, 64], [-60, 76]], [[-80, 10], [-62, 10], [-50, 0], [-35, -6], [-40, -22], [-48, -28], [-58, -38], [-65, -55], [-72, -50], [-72, -30], [-70, -18], [-80, -5]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [10, 58], [5, 62], [15, 69], [28, 71], [40, 67], [45, 55], [40, 48], [30, 45], [28, 41], [22, 40], [20, 37], [16, 38], [12, 44], [8, 44], [3, 42], [-2, 36]],
  [[-5, 50], [1, 51], [-2, 56], [-6, 58], [-5, 54]], [[-17, 15], [-16, 28], [-6, 36], [10, 37], [20, 32], [32, 31], [34, 28], [43, 12], [51, 12], [42, -2], [40, -15], [35, -25], [20, -35], [17, -29], [12, -17], [13, -6], [9, 4], [-8, 5], [-17, 12]],
  [[28, 41], [36, 36], [35, 31], [44, 13], [56, 24], [60, 22], [66, 25], [73, 20], [78, 8], [83, 18], [92, 22], [98, 16], [104, 1], [108, 12], [110, 20], [122, 30], [122, 40], [130, 43], [142, 47], [140, 55], [162, 60], [180, 66], [180, 72], [140, 75], [100, 78], [70, 73], [60, 68], [45, 55], [40, 48], [30, 45]],
  [[114, -22], [122, -18], [131, -11], [137, -12], [143, -11], [146, -19], [153, -28], [150, -37], [141, -38], [132, -32], [115, -34]], [[130, 31], [136, 34], [141, 38], [142, 44], [140, 40], [134, 33]]];
let kartenRegion = 'de';
function panelKarte() {
  klick(); zeigen(`<h2>🗺 WELTKARTE</h2><p class="fein">Eröffne Werke in anderen Ländern – klein, mittel oder groß. Besserer Kalk bringt mehr Geld. Jedes Werk hat eine eigene Kasse.</p><canvas id="weltkarte" width="720" height="380"></canvas><div id="regionInfo"></div><h3>🏭 DEINE WERKE</h3><div id="werkListe"></div>`, 'karte');
  karteMalen(); regionInfo(); werkListe();
  $('#weltkarte').onclick = e => { const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 720, y = (e.clientY - r.top) / r.height * 380; let best = null, bd = 1e9;
    for (const R of REGIONEN) { const [px, py] = proj(R.lo, R.la), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = R; } } if (best && bd < 60) { kartenRegion = best.id; klick(); karteMalen(); regionInfo(); } };
}
const proj = (lo, la) => [(lo + 180) / 360 * 720, (80 - la) / 140 * 380];
function karteMalen() {
  const c = $('#weltkarte'); if (!c) return; const x = c.getContext('2d'), Tx = texturen(REGIONEN[0]);
  const og = x.createLinearGradient(0, 0, 0, 380); og.addColorStop(0, '#0b3d6b'); og.addColorStop(1, '#06223f'); x.fillStyle = og; x.fillRect(0, 0, 720, 380);
  x.strokeStyle = 'rgba(255,255,255,.06)'; for (let lo = -180; lo <= 180; lo += 30) { const [px] = proj(lo, 0); x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 380); x.stroke(); } for (let la = -60; la <= 80; la += 20) { const [, py] = proj(0, la); x.beginPath(); x.moveTo(0, py); x.lineTo(720, py); x.stroke(); }
  for (const K of KONT) { x.beginPath(); K.forEach(([lo, la], k) => { const [px, py] = proj(lo, la); k ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 10; x.fillStyle = '#5f8a4c'; x.fill(); x.restore(); x.save(); x.clip(); x.globalAlpha = .55; x.fillStyle = x.createPattern(Tx.gras, 'repeat'); x.fillRect(0, 0, 720, 380); x.restore(); x.strokeStyle = 'rgba(230,240,200,.6)'; x.lineWidth = 1.5; x.stroke(); }
  for (const R of REGIONEN) { const [px, py] = proj(R.lo, R.la), sel = R.id === kartenRegion, besitz = ['k', 'm', 'g'].filter(gr => S.werke[`${R.id}-${gr}`]).length, aktiv = S.aktiv.startsWith(R.id);
    if (sel) { const gr = x.createRadialGradient(px, py, 2, px, py, 34); gr.addColorStop(0, 'rgba(255,210,31,.6)'); gr.addColorStop(1, 'rgba(255,210,31,0)'); x.fillStyle = gr; x.fillRect(px - 34, py - 34, 68, 68); }
    ['k', 'm', 'g'].forEach((gr, k) => { x.beginPath(); x.arc(px, py, 9 + k * 4, -Math.PI / 2 + k * 2.1, -Math.PI / 2 + k * 2.1 + 1.9); x.strokeStyle = S.werke[`${R.id}-${gr}`] ? '#ffd21f' : 'rgba(255,255,255,.3)'; x.lineWidth = 3; x.stroke(); });
    x.fillStyle = R.q >= 95 ? '#3cff6a' : R.q >= 90 ? '#ffe36a' : '#ff9a4a'; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); x.strokeStyle = aktiv ? '#fff' : '#000'; x.lineWidth = 2; x.stroke();
    if (sel || besitz) { x.font = `700 ${sel ? 20 : 15}px "Barlow Condensed",sans-serif`; x.textAlign = 'center'; const ty = py + (R.la > 45 ? -22 : 30); x.fillStyle = '#000'; x.fillText(R.n, px + 1, ty + 1); x.fillStyle = sel ? '#ffd21f' : '#fff'; x.fillText(R.n, px, ty); } }
}
function regionInfo() {
  const R = RK[kartenRegion]; const zeilen = ['k', 'm', 'g'].map(gr => { const key = `${R.id}-${gr}`, d = WK[key], hat = S.werke[key], ok = W().geld >= d.kosten;
    return `<div class="zeile ${hat ? '' : ''}"><div class="ic gross">${gr === 'k' ? '🏠' : gr === 'm' ? '🏭' : '🏰'}</div><div><b>Werk ${d.G.n}</b> <span class="tag">${d.G.anl.length} Anlagen</span><small>Standortwert x${zahl(d.wert * d.qf)}${hat ? ` · ${euro(rateWerk(hat, false))}/s` : ''}</small></div>
      ${hat ? (S.aktiv === key ? '<span class="tag gruen">HIER</span>' : `<button class="kauf ok" onclick="werkWechseln('${key}');cacheLeeren();scrollY=0;zu()">HINGEHEN</button>`) : `<button class="kauf ${ok ? 'ok' : ''}" onclick="if(werkKaufen('${key}')){cacheLeeren();scrollY=0;zu();neuesWerkPopup('${key}')}else toast('Zu wenig Geld in der Kasse dieses Werks')">ERÖFFNEN<br>${euro(d.kosten)}</button>`}</div>`; }).join('');
  $('#regionInfo').innerHTML = `<div class="karte"><div class="ic gross">📍</div><div><b>${R.ort} · ${R.n}</b><small>${R.gestein} · Kalkqualität <b style="color:${R.q >= 95 ? '#7dff9a' : R.q >= 90 ? '#ffe36a' : '#ffad6a'}">${R.q} % CaCO₃</b></small><div class="qual"><i style="width:${(R.q - 80) / 20 * 100}%"></i></div><small>${R.fakt}</small></div></div>${zeilen}<p class="fein">Bezahlt wird aus der Kasse des Werks, in dem Du gerade bist (${euro(W().geld)}).</p>`;
}
function werkListe() { $('#werkListe').innerHTML = Object.values(S.werke).map(w => { const d = WD(w); return `<div class="zeile" onclick="werkWechseln('${w.key}');cacheLeeren();scrollY=0;zu()"><div class="ic">${PK[w.produkt].ic}</div><div><b>${d.n}</b>${w.key === S.aktiv ? ' <span class="tag gruen">HIER</span>' : ''}<small>${euro(rateWerk(w, false))}/s · Kasse ${euro(w.geld)} · ${w.az.filter(Boolean).length}/${w.n.length} Azubis</small></div><span>▶</span></div>`; }).join(''); }
function neuesWerkPopup(key) { const d = WK[key]; konfetti(LW / 2, 200, 80); zeigen(`<h2>🏭 NEUES WERK!</h2><p class="gr">${d.R.ort}</p><p class="mitte">${d.R.n} · Werk ${d.G.n} · ${d.G.anl.length} Anlagen</p><p class="mitte">${d.R.gestein} mit <b>${d.R.q} % CaCO₃</b></p><p class="fakt">${d.R.fakt}</p><p class="fein">Das Werk startet mit eigener Kasse bei null – baue es von vorne auf. Alle Werke mit Azubis verdienen gleichzeitig.</p><button class="knopf gelb" onclick="zu()">LOS GEHT'S ▶</button>`); }
/* ---------- Börse ---------- */
function panelBoerse() {
  klick(); const w = W(), d = WD(), t = Date.now() / 1000;
  const L = PRODUKTE.map((p, k) => { const mgl = produktMoeglich(w, p), pr = produktPreis(p, d), tr = kurs(k) - kurs(k, t - 600), akt = w.produkt === p.id;
    return `<div class="zeile ${mgl ? '' : 'zu'} ${akt ? 'aktiv' : ''}"><div class="ic gross">${p.ic}</div><div><b>${p.n}</b> <span class="tag ${tr > 0 ? 'gruen' : 'rot'}">${tr > 0 ? '▲' : '▼'} Kurs ${kurs(k).toFixed(2).replace('.', ',')}</span><small>${p.t}</small><canvas class="spark" id="sp${k}" width="300" height="50"></canvas>
      <small>Preis hier: <b class="${pr >= produktFaktor(w) ? 'gut' : ''}">x${pr.toFixed(2).replace('.', ',')}</b> (Qualität x${qualPreis(p, d.R.q).toFixed(2).replace('.', ',')})${mgl ? '' : ` · braucht ${ANLAGEN[p.braucht].n}${d.G.anl.includes(p.braucht) ? '' : ' (nur in größeren Werken)'}`}</small></div>
      ${akt ? '<span class="tag gelb">AKTIV</span>' : `<button class="kauf ${mgl ? 'ok' : ''}" ${mgl ? '' : 'disabled'} onclick="produktWaehlen('${p.id}');panelBoerse();toast('🔀 Umrüsten auf ${p.n} …')">WECHSELN</button>`}</div>`; }).join('');
  zeigen(`<h2>📈 KALKBÖRSE</h2><p class="fein">Die Kurse ändern sich ständig. Wechsle das Produkt, wenn ein anderes mehr bringt. Umrüsten dauert ${Math.round(20 * (1 - .2 * fo('umruest')))} s, in der Zeit steht das Werk still.${S.projekte.p10 ? ' 🤖 Der Automatik-Händler wechselt für Dich.' : ''}</p>${L}`, 'boerse');
  PRODUKTE.forEach((p, k) => { const c = $('#sp' + k); if (!c) return; const x = c.getContext('2d'), N = 72, P = []; for (let q = 0; q <= N; q++) P.push(kurs(k, t - (N - q) * 100)); const F = fo('prognose') ? [0, 1, 2, 3, 4, 5, 6].map(q => kurs(k, t + q * 100)) : [];
    const all = P.concat(F), mn = Math.min(...all) - .05, mx = Math.max(...all) + .05, X = q => q / (N + F.length) * 300, Y = v => 46 - (v - mn) / (mx - mn) * 42;
    x.strokeStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(0, Y(1)); x.lineTo(300, Y(1)); x.stroke();
    const gr = x.createLinearGradient(0, 0, 0, 50); gr.addColorStop(0, 'rgba(112,206,236,.45)'); gr.addColorStop(1, 'rgba(112,206,236,0)'); x.beginPath(); P.forEach((v, q) => q ? x.lineTo(X(q), Y(v)) : x.moveTo(X(q), Y(v))); x.lineTo(X(N), 50); x.lineTo(0, 50); x.fillStyle = gr; x.fill();
    x.beginPath(); P.forEach((v, q) => q ? x.lineTo(X(q), Y(v)) : x.moveTo(X(q), Y(v))); x.strokeStyle = '#70ceec'; x.lineWidth = 2; x.stroke();
    if (F.length) { x.setLineDash([4, 4]); x.beginPath(); F.forEach((v, q) => q ? x.lineTo(X(N + q), Y(v)) : x.moveTo(X(N), Y(P[N]))); x.strokeStyle = '#ffd21f'; x.stroke(); x.setLineDash([]); } });
}
/* ---------- Aufträge & Großprojekte ---------- */
function panelAuftraege() {
  klick(); auftraegeAuffuellen();
  const A = S.auftraege.map((a, k) => { if (!a) return `<div class="zeile zu"><div class="ic">⏳</div><div><b>Neuer Auftrag kommt gleich …</b><small>${dauer(Math.max(0, (S.auftragAb - Date.now()) / 1000))}</small></div></div>`;
    const q = Math.min(1, a.ist / a.ziel), rest = (a.bis - Date.now()) / 1000, p = PK[a.prod];
    return `<div class="zeile ${a.gross ? 'gross' : ''}"><div class="ic gross">${a.ic}</div><div><b>${a.kunde}${a.gross ? ' · GROSSAUFTRAG' : ''}</b><small>Liefere ${p.ic} <b>${p.n}</b> für ${euro(a.ziel)} · noch ${dauer(rest)}</small><div class="fort"><i style="width:${q * 100}%"></i></div><small>Lohn: ${euro(a.lohn)} + ${a.dia} 💎${a.kiste ? ' + ' + KISTEN.find(k => k.id === a.kiste).ic : ''}</small><small class="fein2">${a.text}</small></div>
      ${a.fertig ? `<button class="kauf ok" onclick="const r=auftragAbholen(${k});if(r){konfetti(LW/2,scrollY+150,60);toast('+'+euro(r.lohn));}panelAuftraege()">ABHOLEN</button>` : `<span class="tag">${Math.floor(q * 100)} %</span>`}</div>`; }).join('');
  const P = naechstesProjekt(), fertig = PROJEKTE.filter(p => S.projekte[p.id]);
  let pr = ''; if (S.projekt) { const X = PROJEKTE.find(p => p.id === S.projekt.id), rest = (S.projekt.bis - Date.now()) / 1000, q = 1 - rest / (X.min * 60), sp = projektSofortPreis();
    pr = `<div class="zeile gross"><div class="ic gross">${X.ic}</div><div><b>${X.n}</b> <span class="tag">im Bau</span><small>${X.t}</small><div class="fort"><i style="width:${q * 100}%"></i></div><small>Fertig in ${dauer(rest)} – auch wenn Du offline bist</small></div><button class="kauf ${S.dia >= sp ? 'ok' : ''}" onclick="if(S.dia>=${sp}){S.dia-=${sp};S.projekt.bis=Date.now();projektFertigPruefen();panelAuftraege()}else toast('Zu wenig 💎')">SOFORT<br>${sp} 💎</button></div>`; }
  else if (P) { const ok = W().geld >= P.kosten; pr = `<div class="zeile gross"><div class="ic gross">${P.ic}</div><div><b>${P.n}</b><small>${P.t}</small><small>Bauzeit ${dauer(P.min * 60)} · Kosten ${euro(P.kosten)}</small></div><button class="kauf ${ok ? 'ok' : ''}" onclick="if(projektStarten()){konfetti(LW/2,scrollY+150,40);panelAuftraege()}else toast('Zu wenig Geld in dieser Kasse')">BAUEN</button></div>`; }
  else pr = '<p class="mitte gut">🌍 Alle Großprojekte gebaut – Du bist ein Weltkonzern!</p>';
  const keineA = !S.auftraege.length ? '<p class="mitte fein">Kundenaufträge gibt es, sobald Dein Werk einen Brecher hat.</p>' : '';
  zeigen(`<h2>📦 KUNDENAUFTRÄGE</h2>${keineA}<p class="fein">Aufträge laufen über das Produkt, das ein Werk gerade herstellt. Wechsle an der 📈 Börse passend um!</p>${A}
    <h3>🏗 GROSSPROJEKTE (${fertig.length}/${PROJEKTE.length})</h3><p class="fein">Bauen in Echtzeit – von Minuten bis zu 6 Stunden. Jedes Projekt wirkt dauerhaft in allen Werken.</p>${pr}
    <div class="chips">${fertig.map(p => `<span class="tag gruen">${p.ic} ${p.n}</span>`).join('')}</div>`, 'auftraege');
}
/* ---------- Forschung ---------- */
function panelForschung() {
  klick(); zeigen(`<h2>🔬 FORSCHUNG</h2><p class="fein">Gilt für alle Werke. Bezahlt mit Geld aus der aktuellen Kasse (${euro(W().geld)}) oder mit 💎.</p>` + FORSCHUNG.map(f => { const lv = fo(f.id), max = lv >= f.max, p = preisForschung(f), ok = !max && (f.w === 'geld' ? W().geld >= p : S.dia >= p);
    return `<div class="zeile"><div class="ic gross">${f.ic}</div><div><b>${f.n}</b> <span class="tag">${lv}/${f.max}</span><small>${f.t}</small><div class="fort"><i style="width:${lv / f.max * 100}%"></i></div></div><button class="kauf ${ok ? 'ok' : ''}" ${max ? 'disabled' : ''} onclick="forschen('${f.id}')">${max ? 'MAX' : f.w === 'geld' ? euro(p) : p + ' 💎'}</button></div>`; }).join(''), 'forschung');
}
function forschen(id) { const f = FK[id], p = preisForschung(f); if (fo(id) >= f.max) return; if (f.w === 'geld') { if (W().geld < p) return toast('Zu wenig Geld'); W().geld -= p; } else { if (S.dia < p) return toast('Zu wenig 💎'); S.dia -= p; } S.forschung[id] = fo(id) + 1; fanfare(); panelForschung(); }
/* ---------- Shop, Meister, Rad, Boost ---------- */
function panelShop() {
  klick(); const radFrei = Date.now() >= S.radAb;
  zeigen(`<h2>🎁 SHOP</h2><div class="stat"><div>💎 Diamanten<b>${S.dia}</b></div><div>📜 Meisterbriefe<b>${zahl(S.briefe)}</b></div></div>
    <h3>MEISTER-KISTEN</h3>${KISTEN.map(k => `<div class="zeile"><div class="ic gross">${k.ic}</div><div><b>${k.n}</b><small>${k.k} Karte${k.k > 1 ? 'n' : ''} · Legendär ${(k.ch[3] * 100).toLocaleString('de-DE')} % · Episch ${(k.ch[2] * 100).toLocaleString('de-DE')} %</small></div><button class="kauf ${S.dia >= k.preis ? 'ok' : ''}" onclick="kisteOeffnen('${k.id}')">${k.preis} 💎</button></div>`).join('')}
    <button class="knopf grau" onclick="panelMeister()">🎖 MEINE MEISTER (${Object.keys(S.karten).length}/${MEISTER.length})</button>
    <h3>EXTRAS</h3><div class="zeile"><div class="ic gross">🎡</div><div><b>Glücksrad</b><small>${radFrei ? 'Gratis-Dreh bereit!' : 'Gratis in ' + dauer((S.radAb - Date.now()) / 1000)}</small></div><button class="kauf ok" onclick="radPanel()">${radFrei ? 'GRATIS' : '5 💎'}</button></div>
    <div class="zeile"><div class="ic gross">⚡</div><div><b>Boost x2</b><small>${S.boostLadung} Gratis-Ladungen · je 20 min doppelter Gewinn</small></div><button class="kauf ok" onclick="boostPanel()">ÖFFNEN</button></div>
    <div class="zeile"><div class="ic gross">🧠</div><div><b>Kalk-Quiz</b><small>Richtige Antwort = 2 💎 (heute ${S.quizTag === heute() ? S.quizN : 0}/5)</small></div><button class="kauf ok" onclick="quizStart()">QUIZ</button></div>
    <h3>🏆 ERFOLGE (${Object.keys(S.erfolge).length}/${ERFOLGE.length})</h3><div class="erfolge">${ERFOLGE.map(e => `<div class="${S.erfolge[e.id] ? 'hat' : ''}" title="${e.n}">${e.ic}<small>${e.n}</small></div>`).join('')}</div>
    <h3>EINSTELLUNGEN</h3><button class="knopf grau" onclick="S.ton=!S.ton;panelShop()">TON: ${S.ton ? 'AN' : 'AUS'}</button>
    <p class="fein"><a href="klassisch.html">Erste Version</a> · <a href="mine.html">Kalk-Mine</a> · <a href="../index.html">Alle Spiele</a></p>
    <button class="knopf" style="background:#7a1d18;color:#fff" onclick="if(confirm('Wirklich alles löschen?')){localStorage.removeItem(SPEICHER);location.reload()}">SPIELSTAND LÖSCHEN</button>`, 'shop');
}
function panelMeister(filter) {
  const L = Object.keys(ANLAGEN).filter(a => !filter || a === filter).map(a => { const eig = MEISTER.filter(m => m.a === a && S.karten[m.id]);
    return `<h3>${ANLAGEN[a].ic} ${ANLAGEN[a].n.toUpperCase()}</h3>${eig.length ? eig.map(m => `<div class="zeile" style="--r:${SELTEN[m.s].f}"><div class="ic gross">🎖</div><div><b>${m.name}</b><small style="color:${SELTEN[m.s].f}">${SELTEN[m.s].n} · Stufe ${S.karten[m.id]}/5 · x${zahl(SELTEN[m.s].mult * (1 + .25 * (S.karten[m.id] - 1)))}</small></div>${S.meister[a] === m.id ? '<span class="tag gelb">IM EINSATZ</span>' : `<button class="kauf ok" onclick="S.meister['${a}']='${m.id}';panelMeister(${filter ? `'${filter}'` : ''})">EINSETZEN</button>`}</div>`).join('') : '<p class="fein">Noch keine Karte – öffne Kisten!</p>'}`; }).join('');
  zeigen(`<h2>🎖 MEISTER/-INNEN</h2><p class="fein">Meister wirken in allen Werken auf ihre Anlage. Doppelte Karten machen sie stärker.</p>${L}`, 'meister');
}
const RAD = [{ n: '5 min Ertrag', f: '#3cc46a', fn: () => { const b = Math.max(500, rateWerk(W(), false) * 300); verdienen(b); return euro(b); } }, { n: '2 💎', f: '#70ceec', fn: () => { S.dia += 2; return '2 💎'; } },
  { n: 'Holzkiste', f: '#b07840', fn: () => { setTimeout(() => kisteOeffnen('holz', true), 900); return '📦 Holzkiste'; } }, { n: '30 min Ertrag', f: '#2a9e4c', fn: () => { const b = Math.max(3000, rateWerk(W(), false) * 1800); verdienen(b); return euro(b); } },
  { n: '5 💎', f: '#3a8fd8', fn: () => { S.dia += 5; return '5 💎'; } }, { n: 'Boost', f: '#ffd21f', fn: () => { S.boostBis = Math.max(Date.now(), S.boostBis) + 10 * 60e3; return '⚡ 10 min Boost'; } },
  { n: 'Stahlkiste', f: '#8a96a3', fn: () => { setTimeout(() => kisteOeffnen('eisen', true), 900); return '🧰 Stahlkiste'; } }, { n: '15 💎', f: '#d08cff', fn: () => { S.dia += 15; return '15 💎'; } }];
const RAD_W = [22, 20, 14, 12, 12, 10, 6, 4];
function radPanel() {
  const frei = Date.now() >= S.radAb; zeigen(`<h2>🎡 GLÜCKSRAD</h2><div class="rad"><canvas id="radC" width="300" height="300"></canvas><i class="zeiger">▼</i></div><button class="knopf gelb" id="drehen">${frei ? 'GRATIS DREHEN' : 'DREHEN · 5 💎'}</button><p class="fein">Gratis alle 4 Stunden.</p>`, 'rad');
  const c = $('#radC'), x = c.getContext('2d'); RAD.forEach((s, k) => { const a0 = k / 8 * Math.PI * 2 - Math.PI / 2, a1 = a0 + Math.PI / 4; x.beginPath(); x.moveTo(150, 150); x.arc(150, 150, 146, a0, a1); x.fillStyle = s.f; x.fill(); x.strokeStyle = '#000'; x.lineWidth = 3; x.stroke(); x.save(); x.translate(150, 150); x.rotate(a0 + Math.PI / 8); x.fillStyle = '#000'; x.font = '700 17px "Barlow Condensed",sans-serif'; x.textAlign = 'right'; x.fillText(s.n, 136, 6); x.restore(); });
  x.fillStyle = '#222'; x.beginPath(); x.arc(150, 150, 16, 0, 7); x.fill();
  $('#drehen').onclick = () => { if (!frei) { if (S.dia < 5) return toast('Zu wenig 💎'); S.dia -= 5; } else S.radAb = Date.now() + 4 * 3600e3; $('#drehen').disabled = true;
    let r = Math.random() * 100, k = 0; while (r > RAD_W[k]) { r -= RAD_W[k]; k++; } const ziel = 360 * 6 + (360 - (k * 45 + 22.5)); c.style.transition = 'transform 3.2s cubic-bezier(.15,.8,.2,1)'; c.style.transform = `rotate(${ziel}deg)`;
    let t = 0; const tick = setInterval(() => { ton(700 + Math.random() * 300, .02); if (++t > 26) clearInterval(tick); }, 110);
    setTimeout(() => { const g2 = RAD[k].fn(); fanfare(); konfetti(LW / 2, scrollY + 160, 70); toast('🎡 Gewonnen: ' + g2); speichern(); setTimeout(() => { if (panelArt === 'rad') zu(); }, 1200); }, 3400); };
}
function boostPanel() { boostLaden(); zeigen(`<h2>⚡ BOOST</h2><p class="gr">x2</p><p class="mitte">Doppelter Gewinn in <b>allen Werken</b> für 20 Minuten.</p>${boostAktiv() ? `<p class="mitte gut">Aktiv: noch ${dauer((S.boostBis - Date.now()) / 1000)}</p>` : ''}
  <button class="knopf gelb" ${S.boostLadung ? '' : 'disabled'} onclick="boostStarten();boostPanel()">GRATIS-LADUNG (${S.boostLadung}/3)</button><button class="knopf cyan" onclick="boostStarten(true);boostPanel()">+20 MIN · 5 💎</button><p class="fein">Eine Gratis-Ladung kommt alle 30 Minuten zurück.</p>`, 'boost'); }
/* ---------- Quiz ---------- */
const heute = () => new Date().toDateString();
function quizFrage(fertig) { const q = QUIZ[Math.random() * QUIZ.length | 0], A = q.a.map((t, k) => ({ t, r: k === 0 })).sort(() => Math.random() - .5);
  zeigen(`<h2>🧠 KALK-QUIZ</h2><p class="mitte frage">${q.f}</p><div class="quiz">${A.map((a, k) => `<button data-r="${a.r ? 1 : 0}">${a.t}</button>`).join('')}</div>`, 'puzq');
  document.querySelectorAll('.quiz button').forEach(b => b.onclick = () => { const r = b.dataset.r === '1'; document.querySelectorAll('.quiz button').forEach(x => { x.disabled = true; if (x.dataset.r === '1') x.classList.add('r'); }); if (!r) b.classList.add('f'); r ? fanfare() : ton(150, .3, 'sawtooth', .05); if (r) S.stat.quiz++; setTimeout(() => fertig(r), 1100); }); }
function quizStart() { if (S.quizTag !== heute()) { S.quizTag = heute(); S.quizN = 0; } if (S.quizN >= 5) return toast('Heute schon 5 Fragen – morgen wieder!'); quizFrage(r => { S.quizN++; if (r) { S.dia += 2; toast('Richtig! +2 💎'); } else toast('Leider falsch.'); panelShop(); }); }
/* ---------- Puzzles: Kabel verbinden, Schalter-Reihenfolge, Druck einstellen ---------- */
let puzStop = false;
const KFARBEN = [['#e2453b', 'Rot'], ['#3a8fd8', 'Blau'], ['#ffd21f', 'Gelb'], ['#3cc46a', 'Grün'], ['#ff8a00', 'Orange'], ['#d08cff', 'Lila']];
function puzzle(typ, stufe, titel, text, fertig) { puzStop = false; ({ kabel: kabelPuzzle, schalter: schalterPuzzle, druck: druckPuzzle })[typ](stufe, titel, text, fertig); }
function kabelPuzzle(stufe, titel, text, fertig) {
  const n = Math.min(6, 2 + stufe), rechts = [...Array(n).keys()].sort(() => Math.random() - .5); let fehler = 0, sel = null, ok = 0; const maxF = 4;
  zeigen(`<h2>${titel}</h2><p class="mitte">${text}</p><p class="fein">Verbinde jedes Kabel mit der Klemme in derselben Farbe. Tippe links, dann rechts – oder ziehe.</p>
    <div class="kabel" id="kab"><svg id="kabSvg"></svg><div class="spalte">${[...Array(n).keys()].map(k => `<button class="kl" data-k="${k}" style="--f:${KFARBEN[k][0]}"><i></i></button>`).join('')}</div><div class="mitteK">⚡</div><div class="spalte">${rechts.map(k => `<button class="kr" data-k="${k}" style="--f:${KFARBEN[k][0]}"><i></i>${KFARBEN[k][1]}</button>`).join('')}</div></div>
    <p class="mitte" id="kabF">Fehler: 0 / ${maxF}</p>`, 'puzk');
  const box = $('#kab'), svg = $('#kabSvg');
  const linie = (a, b, farbe, tmp) => { const r = box.getBoundingClientRect(), A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); const x1 = A.right - r.left - 6, y1 = A.top + A.height / 2 - r.top, x2 = B.left - r.left + 6, y2 = B.top + B.height / 2 - r.top;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${x1},${y1} C${x1 + 50},${y1} ${x2 - 50},${y2} ${x2},${y2}`); p.setAttribute('stroke', farbe); p.setAttribute('stroke-width', '7'); p.setAttribute('fill', 'none'); p.setAttribute('stroke-linecap', 'round'); if (tmp) p.setAttribute('stroke-dasharray', '6 6'); svg.appendChild(p); return p; };
  const versuch = (l, r) => { if (!l || !r || r.classList.contains('fest')) return; if (l.dataset.k === r.dataset.k) { l.classList.add('fest'); r.classList.add('fest'); l.classList.remove('sel'); linie(l, r, KFARBEN[+l.dataset.k][0]); ton(880, .08); ok++; if (ok === n) { fanfare(); setTimeout(() => fertig(true), 600); } }
    else { fehler++; ton(120, .25, 'sawtooth', .06); box.classList.add('wackel'); setTimeout(() => box.classList.remove('wackel'), 400); funken(LW / 2, scrollY + 200, 12); $('#kabF').textContent = `Fehler: ${fehler} / ${maxF} – Funke! Falsche Klemme.`; l.classList.remove('sel'); if (fehler >= maxF) setTimeout(() => fertig(false), 500); } sel = null; };
  box.querySelectorAll('.kl').forEach(b => { b.onpointerdown = e => { if (b.classList.contains('fest')) return; box.querySelectorAll('.kl').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; klick(); }; });
  box.querySelectorAll('.kr').forEach(b => { b.onclick = () => sel && versuch(sel, b); });
  box.onpointerup = e => { if (!sel) return; const el = document.elementFromPoint(e.clientX, e.clientY), r = el && el.closest('.kr'); if (r) versuch(sel, r); };
}
function schalterPuzzle(stufe, titel, text, fertig) {
  const S4 = [['🔌', 'Freischalten', '#e2453b'], ['🔒', 'Sichern', '#3a8fd8'], ['🔍', 'Prüfen', '#3cc46a'], ['⚡', 'Erden', '#ffd21f']], lang = 2 + stufe, folge = Array.from({ length: lang }, () => Math.random() * 4 | 0); let pos = 0, fehler = 0, sperre = true;
  zeigen(`<h2>${titel}</h2><p class="mitte">${text}</p><p class="fein">Merke Dir die Reihenfolge und drücke die Schalter genauso nach (${lang} Schritte).</p><div class="schalter">${S4.map((s, k) => `<button data-k="${k}" style="--f:${s[2]}">${s[0]}<small>${s[1]}</small></button>`).join('')}</div><p class="mitte" id="schS">Schau genau hin …</p>`, 'puzs');
  const B = [...document.querySelectorAll('.schalter button')];
  const zeige = () => { sperre = true; $('#schS').textContent = 'Schau genau hin …'; folge.forEach((k, q) => { setTimeout(() => { if (puzStop) return; B[k].classList.add('leucht'); ton(300 + k * 120, .25, 'triangle', .06); setTimeout(() => B[k].classList.remove('leucht'), 420); }, 700 + q * 650); }); setTimeout(() => { sperre = false; pos = 0; if ($('#schS')) $('#schS').textContent = 'Jetzt Du!'; }, 700 + lang * 650); };
  B.forEach(b => b.onclick = () => { if (sperre) return; const k = +b.dataset.k; b.classList.add('leucht'); setTimeout(() => b.classList.remove('leucht'), 200); ton(300 + k * 120, .15, 'triangle', .06);
    if (k === folge[pos]) { pos++; if (pos === lang) { sperre = true; fanfare(); $('#schS').textContent = '✔ Richtig!'; setTimeout(() => fertig(true), 600); } }
    else { fehler++; ton(120, .3, 'sawtooth', .06); if (fehler >= 3) { sperre = true; setTimeout(() => fertig(false), 400); } else { $('#schS').textContent = `Falsch (${fehler}/3) – nochmal ansehen`; setTimeout(zeige, 800); } } });
  zeige();
}
function druckPuzzle(stufe, titel, text, fertig) {
  const breite = Math.max(.14, .32 - stufe * .05), noetig = 1 + stufe; let treffer = 0, fehler = 0, t = 0, mitte = .3 + Math.random() * .4, letzt = performance.now();
  zeigen(`<h2>${titel}</h2><p class="mitte">${text}</p><p class="fein">Drücke STOPP, wenn die Nadel im grünen Bereich ist (${noetig}× nötig).</p><div class="druck"><div class="skala"><b id="dZone"></b><i id="dNadel"></i></div><div class="lampen">${Array.from({ length: noetig }, () => '<span></span>').join('')}</div></div><button class="knopf gelb" id="dStop">STOPP</button><p class="mitte" id="dS">Fehler: 0 / 3</p>`, 'puzd');
  const setz = () => { $('#dZone').style.left = (mitte - breite / 2) * 100 + '%'; $('#dZone').style.width = breite * 100 + '%'; }; setz();
  const lauf = () => { if (puzStop || !$('#dNadel')) return; const n = performance.now(); t += (n - letzt) / 1000 * (1.1 + stufe * .25); letzt = n; $('#dNadel').style.left = (Math.sin(t * 2) * .5 + .5) * 100 + '%'; requestAnimationFrame(lauf); }; lauf();
  $('#dStop').onclick = () => { const p = Math.sin(t * 2) * .5 + .5; if (Math.abs(p - mitte) <= breite / 2) { document.querySelectorAll('.lampen span')[treffer].classList.add('an'); treffer++; ton(880, .1); mitte = .2 + Math.random() * .6; setz(); if (treffer >= noetig) { puzStop = true; fanfare(); setTimeout(() => fertig(true), 500); } }
    else { fehler++; ton(120, .25, 'sawtooth', .06); $('#dS').textContent = `Daneben! Fehler: ${fehler} / 3`; if (fehler >= 3) { puzStop = true; setTimeout(() => fertig(false), 400); } } };
}
const PUZ = ['kabel', 'schalter', 'druck'], PUZ_TEXT = { kabel: 'Ein Kabel im Schaltschrank hat sich gelöst.', schalter: 'Die Anlage muss nach den 5 Sicherheitsregeln wieder angefahren werden.', druck: 'Der Hydraulikdruck spinnt – stelle ihn neu ein.' };
popupF = (art, x) => {
  if (art === 'stoerung') { const w = W(), i = x, typ = PUZ[(w.stoerArt && w.stoerArt[i]) || 0], st = 1 + (WD().rang >= 6 ? 1 : 0), A = ANLAGEN[anlId(w, i)];
    puzzle(typ, st, `🛠 STÖRUNG · ${A.n.toUpperCase()}`, PUZ_TEXT[typ], ok => { if (ok) { const b = stoerungBeheben(i); konfetti(LW / 2, kartenY(i) + 90, 50); zeigen(`<h2>✔ REPARIERT!</h2><p class="mitte">${A.n} läuft wieder.</p><p class="gr">+${euro(b)}</p><p class="fein">Reparatur-Bonus. Das macht ein/e ${A.beruf} jeden Tag!</p><button class="knopf gelb" onclick="zu()">WEITER ▶</button>`); }
      else zeigen(`<h2>✖ NICHT GESCHAFFT</h2><p class="mitte">Kein Problem – versuch es nochmal, diesmal etwas leichter.</p><button class="knopf gelb" onclick="puzzle('${typ}',0,'🛠 NEUER VERSUCH','${PUZ_TEXT[typ]}',ok=>{if(ok){stoerungBeheben(${i});zu();toast('✔ Repariert!')}else zu()})">NOCHMAL</button><button class="knopf grau" onclick="zu()">SPÄTER</button>`); }); }
  if (art === 'kiste') { const html = x.map(({ m, alt }) => `<div class="kk" style="--r:${SELTEN[m.s].f}"><div class="ic gross">🎖</div><b>${m.name}</b><small style="color:${SELTEN[m.s].f}">${SELTEN[m.s].n}</small><small>${ANLAGEN[m.a].ic} ${ANLAGEN[m.a].n} · ${alt ? `Stufe ${S.karten[m.id]}` : 'NEU!'}</small></div>`).join('');
    konfetti(LW / 2, scrollY + 160, 60); zeigen(`<h2>🎁 KISTE GEÖFFNET</h2><div class="kisten">${html}</div><p class="fein">Bessere Karten werden automatisch eingesetzt.</p><button class="knopf gelb" onclick="zu()">SUPER ▶</button>`); }
};
/* ---------- Events (je heftiger, desto schwerer das Puzzle) ---------- */
function evBonus(sek) { const b = Math.max(100, rateWerk(W(), false) * sek); verdienen(b); return b; }
let evMult = { m: 1, bis: 0 };
const EVENTS = [
  { ic: '⛈', n: 'UNWETTER!', heft: 3, puz: 'kabel', t: 'Ein schweres Gewitter zieht über das Werk. Sichere die Stromversorgung, bevor der Blitz einschlägt!', ok: () => `Strom gesichert! +${euro(evBonus(240))}`, nein: () => { evMult = { m: .6, bis: Date.now() + 180e3 }; return '3 Minuten nur 60 % Leistung.'; }, wetter: true },
  { ic: '⚡', n: 'STROMAUSFALL', heft: 2, puz: 'kabel', t: 'Im Umspannwerk ist eine Sicherung geflogen. Verbinde die Leitungen neu!', ok: () => `Strom ist wieder da! +${euro(evBonus(150))}`, nein: () => { evMult = { m: .5, bis: Date.now() + 90e3 }; return '90 Sekunden halbe Leistung.'; } },
  { ic: '🪨', n: 'FELSRUTSCH', heft: 3, puz: 'druck', t: 'An der oberen Sohle rutscht Gestein nach. Halte den Hydraulikdruck der Stützen stabil!', ok: () => `Sohle gesichert! +${euro(evBonus(240))} und 2 💎`, nein: () => { evMult = { m: .7, bis: Date.now() + 150e3 }; return 'Aufräumen kostet Zeit: 70 % Leistung.'; }, dia: 2 },
  { ic: '💧', n: 'ROHRBRUCH', heft: 2, puz: 'druck', t: 'In der Wasserleitung ist der Druck zu hoch. Stelle das Ventil richtig ein!', ok: () => `Leitung dicht! +${euro(evBonus(120))}`, nein: () => { evMult = { m: .75, bis: Date.now() + 90e3 }; return 'Kurz 75 % Leistung.'; } },
  { ic: '🦺', n: 'SICHERHEITSKONTROLLE', heft: 2, puz: 'schalter', t: 'Die Berufsgenossenschaft prüft, ob die 5 Sicherheitsregeln eingehalten werden.', ok: () => 'Bestanden! +3 💎', nein: () => 'Nachschulung – nächstes Mal klappt es!', dia: 3 },
  { ic: '🔧', n: 'WARTUNG FÄLLIG', heft: 1, puz: 'schalter', t: 'Der Brecher braucht neue Brechbacken. Fahre die Anlage sicher herunter.', ok: () => `Gewartet! +${euro(evBonus(90))}`, nein: () => 'Wartung verschoben.' },
  { ic: '📞', n: 'GROSSKUNDE RUFT AN', heft: 1, puz: 'quiz', t: 'Ein Stahlwerk will wissen, ob Du Dich mit Kalk auskennst.', ok: () => { evMult = { m: 2, bis: Date.now() + 120e3 }; return '2 Minuten doppelter Gewinn!'; }, nein: () => 'Der Kunde bestellt woanders.' },
  { ic: '🏫', n: 'SCHULKLASSE ZU BESUCH', heft: 1, puz: 'quiz', t: 'Eine 9. Klasse besucht das Werk und stellt eine Frage. Weißt Du die Antwort?', ok: () => 'Die Klasse ist begeistert! +3 💎', nein: () => 'Macht nichts – Lernen gehört dazu.', dia: 3 },
  { ic: '📦', n: 'LIEFERUNG AM TOR', heft: 0, t: 'Der Kalk-Verband schickt eine Holzkiste als Geschenk!', geschenk: 'holz' }
];
function eventStarten() {
  if (panelArt || S.tutorial < 4) return; const e = EVENTS[Math.random() * EVENTS.length | 0]; S.stat.events++; if (e.wetter) { EVENT_WETTER = true; BLITZ = .9; SHAKE = 6; rauschTon(1.2, .15, 300); }
  const ende = ok => { EVENT_WETTER = false; const msg = ok ? e.ok() : e.nein(); if (ok && e.dia) S.dia += e.dia; if (ok) konfetti(LW / 2, scrollY + 150, 50); zeigen(`<h2>${e.ic} ${ok ? 'GESCHAFFT!' : 'SCHADE'}</h2><p class="mitte">${msg}</p><button class="knopf gelb" onclick="zu()">WEITER ▶</button>`); };
  const st = ['Leicht', 'Leicht', 'Mittel', 'Heftig'][e.heft];
  zeigen(`<h2>${e.ic} ${e.n}</h2><p class="mitte">${e.t}</p>${e.heft ? `<p class="mitte"><span class="tag ${e.heft >= 3 ? 'rot' : e.heft >= 2 ? 'gelb' : 'gruen'}">${st}</span></p>` : ''}<button class="knopf gelb" id="evLos">${e.geschenk ? 'ÖFFNEN' : 'LOS GEHT\'S'}</button>`, 'puzev');
  $('#evLos').onclick = () => { if (e.geschenk) { zu(); return kisteOeffnen(e.geschenk, true); } if (e.puz === 'quiz') return quizFrage(ende); puzzle(e.puz, e.heft, `${e.ic} ${e.n}`, e.t, ende); if (e.wetter) EVENT_WETTER = true; };
}
/* ---------- Erfolge ---------- */
const anzW = () => Object.keys(S.werke).length, maxN = () => Math.max(...Object.values(S.werke).flatMap(w => w.n));
const ERFOLGE = [
  { id: 'start', ic: '⛏', n: 'Erste Sprengung', d: 1, t: () => S.stat.tipp >= 1 }, { id: 'tipp', ic: '💥', n: '500 Sprengungen', d: 3, t: () => S.stat.tipp >= 500 },
  { id: 'az1', ic: '👷', n: 'Erste/n Azubi eingestellt', d: 2, t: () => Object.values(S.werke).some(w => w.az.some(Boolean)) }, { id: 'azAlle', ic: '🎓', n: 'Alle Anlagen mit Azubi', d: 5, t: () => Object.values(S.werke).some(w => w.az.every(Boolean)) },
  { id: 'n100', ic: '💯', n: '100 Anlagen einer Sorte', d: 3, t: () => maxN() >= 100 }, { id: 'n500', ic: '🏗', n: '500 Anlagen einer Sorte', d: 8, t: () => maxN() >= 500 }, { id: 'n1000', ic: '🏰', n: '1.000 Anlagen einer Sorte', d: 15, t: () => maxN() >= 1000 },
  { id: 'g10', ic: '⚙', n: '10 Geräte-Upgrades', d: 2, t: () => S.stat.geraete >= 10 }, { id: 'g100', ic: '🔩', n: '100 Geräte-Upgrades', d: 6, t: () => S.stat.geraete >= 100 }, { id: 'g500', ic: '🤖', n: '500 Geräte-Upgrades', d: 15, t: () => S.stat.geraete >= 500 },
  { id: 'w2', ic: '🏭', n: 'Zweites Werk', d: 3, t: () => anzW() >= 2 }, { id: 'w6', ic: '🌍', n: '6 Werke', d: 6, t: () => anzW() >= 6 }, { id: 'w12', ic: '✈', n: '12 Werke', d: 10, t: () => anzW() >= 12 }, { id: 'w36', ic: '👑', n: 'Alle 36 Werke', d: 50, t: () => anzW() >= 36 },
  { id: 'ausland', ic: '🗺', n: 'Werk im Ausland', d: 3, t: () => Object.keys(S.werke).some(k => !k.startsWith('de')) }, { id: 'gross', ic: '🏰', n: 'Großes Werk eröffnet', d: 5, t: () => Object.keys(S.werke).some(k => k.endsWith('-g')) },
  { id: 'au', ic: '🐨', n: 'Werk in Australien', d: 10, t: () => Object.keys(S.werke).some(k => k.startsWith('au')) },
  { id: 'st1', ic: '🛠', n: 'Erste Störung repariert', d: 2, t: () => S.stat.stoer >= 1 }, { id: 'st25', ic: '🧰', n: '25 Störungen repariert', d: 8, t: () => S.stat.stoer >= 25 },
  { id: 'ev10', ic: '⛈', n: '10 Events erlebt', d: 5, t: () => S.stat.events >= 10 }, { id: 'lkw', ic: '🚛', n: 'Goldenen LKW erwischt', d: 2, t: () => S.stat.lkw >= 1 }, { id: 'lkw25', ic: '🏆', n: '25 goldene LKW', d: 8, t: () => S.stat.lkw >= 25 },
  { id: 'au1', ic: '📦', n: 'Erster Kundenauftrag', d: 2, t: () => S.stat.auftrag >= 1 }, { id: 'au25', ic: '🤝', n: '25 Kundenaufträge', d: 10, t: () => S.stat.auftrag >= 25 },
  { id: 'wechsel', ic: '📈', n: '10-mal Produkt gewechselt', d: 4, t: () => S.stat.wechsel >= 10 }, { id: 'pcc', ic: '✨', n: 'PCC hergestellt', d: 6, t: () => Object.values(S.werke).some(w => w.produkt === 'pcc') },
  { id: 'pr1', ic: '🏗', n: 'Erstes Großprojekt', d: 3, t: () => S.stat.projekte >= 1 }, { id: 'pr9', ic: '🏛', n: '9 Großprojekte', d: 10, t: () => S.stat.projekte >= 9 }, { id: 'pr18', ic: '🌍', n: 'Alle Großprojekte', d: 40, t: () => S.stat.projekte >= 18 },
  { id: 'mod', ic: '📜', n: 'Werk modernisiert', d: 5, t: () => S.stat.modern >= 1 }, { id: 'kiste', ic: '🎁', n: '10 Kisten geöffnet', d: 5, t: () => S.stat.kisten >= 10 }, { id: 'leg', ic: '🌟', n: 'Legendäre Karte', d: 10, t: () => Object.keys(S.karten).some(id => MK[id] && MK[id].s === 3) },
  { id: 'quiz', ic: '🧠', n: '10 Quizfragen richtig', d: 5, t: () => S.stat.quiz >= 10 }, { id: 'mio', ic: '💰', n: '1 Million verdient', d: 2, t: () => S.gesamt >= 1e6 }, { id: 'bio', ic: '💎', n: '1 Billion verdient', d: 5, t: () => S.gesamt >= 1e12 }, { id: 'quad', ic: '🚀', n: '1 Quadrillion verdient', d: 10, t: () => S.gesamt >= 1e24 }
];
function erfolgePruefen() { for (const e of ERFOLGE) if (!S.erfolge[e.id] && e.t()) { S.erfolge[e.id] = 1; S.dia += e.d; fanfare(); toast(`🏆 ${e.n} · +${e.d} 💎`); } }
/* ---------- Tutorial ---------- */
const TUT = ['👆 Tippe auf den Steinbruch – die SKW holen Kalkstein!', '💰 Kaufe mit KAUFEN mehr Abbau-Kapazität.', '👷 Stelle eine/n Azubi ein – dann läuft alles automatisch.', '⚙ Öffne die GERÄTE und rüste die Maschinen auf!'];
function tutorialWeiter(n) { if (S.tutorial === n - 1) { S.tutorial = n; tutorialZeigen(); } }
function tutorialZeigen() { const t = $('#tipp'); if (S.tutorial < TUT.length) { t.textContent = TUT[S.tutorial]; t.style.display = 'block'; } else t.style.display = 'none'; }
function tutorialHand() { if (S.tutorial >= 4) return; const y = kartenY(0), P = [[200, y + 120], [LW - 64, y + SH + 40], [44, y + SH + 40], [LW - 50, y + 22]][S.tutorial], b = Math.sin(TT * 6) * 6; g.save(); g.translate(0, -scrollY); g.strokeStyle = '#ffd21f'; g.lineWidth = 3; g.beginPath(); g.arc(P[0], P[1], 22 + b, 0, ARC); g.stroke(); txt('👆', P[0] + 6, P[1] + 22 + b, 28, '#fff', 'center', false); g.restore(); }
/* ---------- Kopfzeile ---------- */
let geldAnz = 0;
function kopf() {
  const w = W(), z = w.geld; geldAnz = geldAnz + (z - geldAnz) * .35; if (Math.abs(z - geldAnz) < Math.max(1, z * 1e-4)) geldAnz = z;
  $('#geld').textContent = euro(geldAnz); const r = rateWerk(w, false); $('#rate').textContent = `${euro(r)}/s${anzW() > 1 ? ` · alle Werke ${euro(rateGesamt())}/s` : ''}${boostAktiv() ? ' · ⚡x2' : ''}${evMult.m !== 1 && Date.now() < evMult.bis ? (evMult.m > 1 ? ' · 📞x2' : ' · ⚠ gestört') : ''}`;
  $('#dia').textContent = S.dia; $('#radBtn').classList.toggle('bereit', Date.now() >= S.radAb); const b = $('#boostBtn'); b.classList.toggle('aktiv', boostAktiv()); b.innerHTML = boostAktiv() ? `⚡${Math.ceil((S.boostBis - Date.now()) / 60e3)}m` : `⚡${S.boostLadung}`;
  $('#modusBtn').textContent = MODI[S.modus];
  $('#pKarte').classList.toggle('an', WERKE.some(d => !S.werke[d.key] && d.kosten <= w.geld)); $('#pAuftraege').classList.toggle('an', S.auftraege.some(a => a && a.fertig) || (!S.projekt && naechstesProjekt() && naechstesProjekt().kosten <= w.geld));
  $('#pForschung').classList.toggle('an', FORSCHUNG.some(f => fo(f.id) < f.max && (f.w === 'geld' ? w.geld >= preisForschung(f) : S.dia >= preisForschung(f)))); $('#pShop').classList.toggle('an', Date.now() >= S.radAb);
  EVENT_MULT = Date.now() < evMult.bis ? evMult.m : 1;
}
function oeffne(t) { ({ werk: () => { zu(); scrollY = 0; }, karte: panelKarte, boerse: panelBoerse, auftraege: panelAuftraege, forschung: panelForschung, shop: panelShop })[t](); }
document.querySelectorAll('nav button').forEach(b => b.onclick = () => oeffne(b.dataset.t));
$('#radBtn').onclick = radPanel; $('#boostBtn').onclick = boostPanel; $('#diaBox').onclick = panelShop;
$('#modusBtn').onclick = () => { S.modus = (S.modus + 1) % MODI.length; klick(); kopf(); };
$('#besteBtn').onclick = () => { const n = besteUpgrades(); if (n) { toast(`⚡ ${n} Upgrades gekauft`); cacheLeeren(); } else toast('Gerade nichts bezahlbar'); };
/* ---------- Effekte aus der Logik ---------- */
effektF = (art, i, b) => {
  const y = i != null ? kartenY(i) : scrollY + 100;
  if (art === 'fertig') { if (b && i !== undefined && (!W().az[i] || zyklus(W(), i) > .9)) textFX(8 + CW / 2 + (Math.random() - .5) * 120, y + 60, '+' + euro(b), '#ffe36a', 15); }
  if (art === 'spreng') { const x = 60 + Math.random() * 260, yy = y + 50 + Math.random() * 60; staubWolke(x, yy, 14, 16, -20); steine(x, yy, 10, 60); SHAKE = Math.max(SHAKE, 4); BLITZ = Math.max(BLITZ, .12); rauschTon(.5, .14, 400); textFX(x, yy - 10, '+' + euro(b), '#fff', 14); }
  if (art === 'meilen') { konfetti(LW / 2, y + 100, 60); SHAKE = 5; }
  if (art === 'geraet') { funken(LW - 60, y + 30, 14); }
  if (art === 'azubi') { konfetti(44, y + SH + 30, 40); }
  if (art === 'stoer') { SHAKE = 6; }
  if (art === 'repariert') { textFX(LW / 2, y + 90, '+' + euro(b), '#7dff9a', 18); }
  if (art === 'projekt') { konfetti(LW / 2, scrollY + 150, 100); SHAKE = 8; }
};
/* ---------- Start-Popups ---------- */
function startPopups() {
  const L = [];
  const o = offlineErtrag(); if (o) L.push(() => zeigen(`<h2>🌙 WILLKOMMEN ZURÜCK</h2><p class="mitte">Deine Azubis haben ${dauer(o.weg)} weitergearbeitet (max. ${dauer(offlineMax())}).</p><p class="gr">+${euro(o.b)}</p><p class="fein">Verteilt auf alle Werke mit Azubis.</p><button class="knopf gelb" onclick="weiterPopup()">EINSAMMELN</button>`));
  if (S.bonusTag !== heute()) { const gestern = new Date(Date.now() - 864e5).toDateString(); S.serie = S.bonusTag === gestern ? S.serie % 7 + 1 : 1; S.bonusTag = heute(); const k = S.serie - 1, G = ['2 💎', '10 min Ertrag', '3 💎', '📦 Holzkiste', '5 💎', '⚡ Boost-Ladung', '🧰 Stahlkiste'];
    L.push(() => { zeigen(`<h2>📅 TAGESBONUS</h2><p class="mitte">Tag ${S.serie} von 7 – komm jeden Tag wieder!</p><div class="tage">${G.map((x, q) => `<div class="${q < k ? 'hat' : q === k ? 'heute' : ''}">Tag ${q + 1}<b>${x}</b></div>`).join('')}</div><button class="knopf gelb" id="bonusOk">ABHOLEN</button>`);
      $('#bonusOk').onclick = () => { [() => S.dia += 2, () => verdienen(Math.max(200, rateWerk(W(), false) * 600)), () => S.dia += 3, () => setTimeout(() => kisteOeffnen('holz', true), 300), () => S.dia += 5, () => S.boostLadung = Math.min(3, S.boostLadung + 1), () => setTimeout(() => kisteOeffnen('eisen', true), 300)][k](); fanfare(); weiterPopup(); }; }); }
  if (S.uebernahmeText) { const t = S.uebernahmeText; delete S.uebernahmeText; L.push(() => zeigen(`<h2>🎁 ÜBERNOMMEN</h2><p class="mitte">Willkommen bei <b>Kalkwerk Welt</b>! Wir haben übernommen: ${t}.</p><button class="knopf gelb" onclick="weiterPopup()">DANKE ▶</button>`)); }
  startListe = L; weiterPopup();
}
let startListe = [];
function weiterPopup() { const f = startListe.shift(); if (f) f(); else zu(); }
/* ---------- Hauptschleife ---------- */
let sek = 0, speichT = 0, evT = 0;
function schleife(jetzt) {
  let dt = (jetzt - letzteZeit) / 1000; letzteZeit = jetzt; if (dt > 5) { const o = offlineErtrag(); if (o) toast(`🌙 +${euro(o.b)} während Du weg warst`); dt = .016; } dt = Math.min(dt, .1); TT += dt;
  for (const w of Object.values(S.werke)) tickWerk(w, dt, w.key === S.aktiv);
  stoerungTick(dt); scrollen(dt); sek += dt; speichT += dt;
  if (sek > .25) { sek = 0; kopf(); projektFertigPruefen(); boostLaden(); auftraegeAuffuellen(); erfolgePruefen(); autoHaendler();
    if (!GL.an && Date.now() > GL.ab && S.tutorial >= 2) { GL.an = true; GL.x = -60; GL.ab = Date.now() + (180 + Math.random() * 240) * 1e3 / (1 + .08 * fo('logistik')); }
    if (Date.now() > S.eventAb) { S.eventAb = Date.now() + (240 + Math.random() * 300) * 1e3; eventStarten(); }
    if (panelArt === 'auftraege' && Math.random() < .3) panelAuftraege(); }
  if (speichT > 8) { speichT = 0; S.zeit = Date.now(); speichern(); }
  zeichnen(dt); tutorialHand(); requestAnimationFrame(schleife);
}
window.addEventListener('resize', groesse); document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); else { S.zeit = S.zeit || Date.now(); } }); window.addEventListener('pagehide', speichern);
groesse(); tutorialZeigen(); startPopups(); requestAnimationFrame(t => { letzteZeit = t; schleife(t); });
window.__welt = { S, W, kaufen, tippen, geraetKaufen, azubiKaufen, werkKaufen, eventStarten, puzzle, besteUpgrades, popupF, EVENTS };
