
/* =====================================================================
   OBERFLÄCHE: Kopfzeile, Panels (Upgrade, Manager, Shop, Prestige),
   Glücksrad, Boost, Offline-Ertrag, Tagesbonus, Tutorial
   ===================================================================== */
const panel = $('#panel'), panelBox = $('#panelBox');
let panelOffen = null; // { art, b, i } – wird regelmäßig neu gezeichnet
function zu() { panel.classList.remove('an'); panelOffen = null; }
window.zu = zu;
panel.addEventListener('pointerdown', e => { if (e.target === panel) zu(); });
function zeigen(html, art) { panelBox.innerHTML = html; panel.classList.add('an'); panelOffen = art || null; }
const toastQ = []; let toastAn = false;
function toast(t) { toastQ.push(t); if (!toastAn) toastWeiter(); }
function toastWeiter() { const t = toastQ.shift(); if (!t) { toastAn = false; return; } toastAn = true; const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); setTimeout(toastWeiter, toastQ.length > 2 ? 800 : 1500); }
function zeigeFakt(i) { const f = FAKTEN[(i - 1 + FAKTEN.length) % FAKTEN.length]; zeigen(`<h2>⛏ SOHLE ${i + 1} GEBAUT!</h2><p class="gr" style="font-size:12px">Abbau hier: ${euro(sohleRate(i, 1) * gMult())}/s auf Stufe 1</p><div class="fakt">💡 <b>Wusstest Du?</b> ${f}</div><p>Tipp: Stell eine/n Manager/-in ein, dann läuft die Sohle von allein.</p><button class="knopf gelb" onclick="zu()">WEITER ▶</button>`); }

/* ---------- Münzen fliegen in die Kasse ---------- */
let muenzT = 0;
function muenzFlug(wx, wy, n) {
  const now = performance.now(); if (now - muenzT < 500 || document.hidden) return; muenzT = now; const c = cv.getBoundingClientRect(), x = c.left + wx * SK, y = c.top + (wy - scrollY) * SK; if (y < c.top || y > c.bottom) return; const z = $('#geld').getBoundingClientRect();
  for (let k = 0; k < n; k++) { const d = document.createElement('div'); d.className = 'muenze'; d.style.left = (x + (Math.random() - .5) * 30) + 'px'; d.style.top = (y + (Math.random() - .5) * 16) + 'px'; document.body.appendChild(d);
    requestAnimationFrame(() => { d.style.transitionDelay = (k * 60) + 'ms'; d.style.transform = `translate(${z.left + 30 - parseFloat(d.style.left)}px,${z.top + 10 - parseFloat(d.style.top)}px) scale(.6)`; d.style.opacity = '.2'; }); setTimeout(() => d.remove(), 900 + k * 60); }
  setTimeout(() => { const g2 = $('#geld'); g2.classList.add('puls'); setTimeout(() => g2.classList.remove('puls'), 120); }, 750);
}
let geldAnzeige = 0;
/* ---------- Kopfzeile ---------- */
function kopf() {
  geldAnzeige += (S.geld - geldAnzeige) * .35; if (Math.abs(S.geld - geldAnzeige) < Math.max(1, S.geld * 1e-4) || S.geld < geldAnzeige) geldAnzeige = S.geld; $('#geld').textContent = euro(geldAnzeige); const k = kette(true); const ges = k.min + andereMinenRate(); $('#rate').textContent = ges > 0 ? `${euro(ges)}/s` : 'Tippen!';
  $('#dia').textContent = S.dia; const b = $('#boostBtn'); const rest = (S.boostBis - jetzt()) / 1000;
  b.classList.toggle('aktiv', rest > 0); b.innerHTML = rest > 0 ? `⚡x2<small>${dauer(rest)}</small>` : `⚡BOOST<small>${S.boostLadung > 0 ? S.boostLadung + ' frei' : 'laden …'}</small>`;
  const rad = $('#radBtn'), frei = jetzt() >= S.radAb; rad.classList.toggle('bereit', frei); rad.innerHTML = frei ? '🎡<small>GRATIS!</small>' : `🎡<small>${dauer((S.radAb - jetzt()) / 1000)}</small>`;
  $('#pMehr').classList.toggle('an', prestigeMoeglich() || auftragOffen()); $('#pForschung').classList.toggle('an', SKILLS.some(s => sk(s.id) < s.max && (S.sp || 0) >= skillPreis(sk(s.id)))); $('#pKarte').classList.toggle('an', STANDORTE.some((st, k) => !S.minenFrei[k] && S.geld >= st.kosten)); $('#pManager').classList.toggle('an', ['sohle', 'korb', 'lkw'].some((b, _) => S.geld >= preisManager(b)) && (S.sohlen.some((x, i) => !mgrAn('sohle', i)) || !mgrAn('korb', 0) || !mgrAn('lkw', 0)));
}
const ORT_NAME = (b, i) => b === 'sohle' ? `Sohle ${i + 1}` : b === 'korb' ? 'Förderkorb' : 'Transport (LKW)';

/* ---------- Upgrade-Panel ---------- */
function werteSohle(i, lv) { return [['Abbau', euro(sohleRate(i, lv) * gMult()) + '/s'], ['Arbeiter', arbeiter(lv)], ['Nächster Meilenstein', (MS_SOHLE.find(x => x > lv) ? 'Stufe ' + MS_SOHLE.find(x => x > lv) + ' (x2)' : 'alle erreicht')]]; }
function werteKorb(lv) { return [['Ladung', euro(korbLast(lv) * gMult())], ['Tempo', 'x' + korbTempo(lv).toFixed(2).replace('.', ',')], ['Durchsatz', euro(korbDurchsatz(lv, S.sohlen.length, gMult())) + '/s']]; }
function werteLkw(lv) { return [['LKW', lkwAnzahl(lv)], ['Ladung je LKW', euro(lkwLast(lv) * gMult())], ['Tempo', 'x' + lkwTempo(lv).toFixed(2).replace('.', ',')], ['Durchsatz', euro(lkwDurchsatz(lv, gMult())) + '/s']]; }
function upgradePanel(b, i) {
  klick(); const info = kaufInfo(b, i), lv = info.lv, neu = lv + info.n, w = b === 'sohle' ? [werteSohle(i, lv), werteSohle(i, neu)] : b === 'korb' ? [werteKorb(lv), werteKorb(neu)] : [werteLkw(lv), werteLkw(neu)];
  const k = kette(false), eng = k.min === k.so ? 'Sohlen' : k.min === k.ko ? 'Förderkorb' : 'Transport', red = kostenFaktor(b, i) < 1;
  zeigen(`<h2>${b === 'sohle' ? '⛏' : b === 'korb' ? '🛗' : '🚛'} ${ORT_NAME(b, i).toUpperCase()}</h2><p class="mitte">Stufe <b>${lv}</b> → <b style="color:#5cff8a">${neu}</b> ${red ? '<span class="tag">🏷 RABATT AKTIV</span>' : ''}</p>
    <table class="werte">${w[0].map((z, k) => `<tr><td>${z[0]}</td><td>${z[1]}</td><td>${w[1][k][1] !== z[1] ? `<b>→ ${w[1][k][1]}</b>` : ''}</td></tr>`).join('')}</table>
    <div class="modi">${[1, 10, 50, 'ms', 'max'].map(m => `<button class="${kaufModus === m ? 'an' : ''}" data-m="${m}">${m === 'ms' ? 'NÄCHSTER ⭐' : m === 'max' ? 'MAX' : 'x' + m}</button>`).join('')}</div>
    <button class="knopf ${S.geld >= info.k && info.n ? 'gruen' : 'grau'}" id="upKauf">${info.n ? `UPGRADE x${info.n} · ${euro(info.k)}` : 'MAXIMALE STUFE'}</button>
    <p class="fein">Engpass gerade: <b>${eng}</b> · Sohlen ${euro(k.so)}/s · Korb ${euro(k.ko)}/s · LKW ${euro(k.lk)}/s</p>`, { art: 'up', b, i });
  panelBox.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { const m = x.dataset.m; kaufModus = isNaN(+m) ? m : +m; upgradePanel(b, i); });
  $('#upKauf').onclick = () => { if (kaufen(b, i)) { tutorialWeiter(4); upgradePanel(b, i); } };
}

/* ---------- Manager ---------- */
function managerKarte(m, knoepfe) { const R = RANG[m.s], now = jetzt(); return `<div class="mk" style="--rang:${R.f}"><img src="${portrait(m).toDataURL()}" alt=""><div><b>${m.name}</b> <span style="color:${R.f}">${R.n}</span><small>${m.beruf}</small><small>${FAEHIG_IC[m.typ]} ${FAEHIG_TEXT[m.typ](R)} · ${R.dauer} s · Pause ${R.cd / 60} min${now < m.bis ? ` · <b style="color:#ffd21f">AKTIV ${dauer((m.bis - now) / 1000)}</b>` : now < m.cd ? ` · ⏳ ${dauer((m.cd - now) / 1000)}` : ''}</small></div><div class="mkk">${knoepfe}</div></div>`; }
function managerPanel(b, i) {
  klick(); const m = mgrAn(b, i), frei = S.manager.filter(x => x.b === b && !x.ort), p = preisManager(b), now = jetzt();
  let html = `<h2>👔 MANAGER · ${ORT_NAME(b, i).toUpperCase()}</h2>`;
  if (m) { const bereit = now >= m.cd; html += managerKarte(m, '') + `<button class="knopf ${bereit ? 'gelb' : 'grau'}" id="faeBtn" ${bereit ? '' : 'disabled'}>${now < m.bis ? `${FAEHIG_IC[m.typ]} LÄUFT NOCH ${dauer((m.bis - now) / 1000)}` : bereit ? `⚡ FÄHIGKEIT: ${FAEHIG_TEXT[m.typ](RANG[m.s]).toUpperCase()}` : `⏳ BEREIT IN ${dauer((m.cd - now) / 1000)}`}</button><button class="knopf grau klein" id="abBtn">ABZIEHEN</button>`; }
  else html += `<p class="mitte">Ohne Manager/-in läuft hier nur etwas, wenn Du tippst. Mit Manager/-in läuft alles von allein – auch wenn Du offline bist!</p>`;
  html += `<button class="knopf ${S.geld >= p ? 'gruen' : 'grau'}" id="neuBtn">NEU EINSTELLEN · ${euro(p)}</button><p class="fein">Zufällig: Junior 63 % · Senior 30 % · Executive 7 %. Super-Manager gibt es nur in Kisten und im Glücksrad (x3 Dauer-Bonus an ihrem Platz!).</p>`;
  if (frei.length) html += `<h3>FREIE MANAGER (${frei.length})</h3>` + frei.map(x => managerKarte(x, `<button class="kauf ok" data-set="${x.id}">EINSETZEN</button><button class="kauf" data-weg="${x.id}" title="Entlassen">✕</button>`)).join('');
  zeigen(html, { art: 'mgr', b, i });
  const fb = $('#faeBtn'); if (fb) fb.onclick = () => { faehigkeit(m); managerPanel(b, i); };
  const ab = $('#abBtn'); if (ab) ab.onclick = () => { m.ort = null; managerPanel(b, i); };
  $('#neuBtn').onclick = () => { const n = managerKaufen(b); if (n) { managerSetzen(n, m ? (n.s > m.s ? { b, i } : null) : { b, i }); tutorialWeiter(5); toast(`${RANG[n.s].n}: ${n.name} (${n.beruf})`); managerPanel(b, i); } };
  panelBox.querySelectorAll('[data-set]').forEach(x => x.onclick = () => { managerSetzen(S.manager.find(q => q.id === +x.dataset.set), { b, i }); klick(); managerPanel(b, i); });
  panelBox.querySelectorAll('[data-weg]').forEach(x => x.onclick = () => { managerEntlassen(S.manager.find(q => q.id === +x.dataset.weg)); managerPanel(b, i); });
}
function managerListe() {
  const orte = [{ b: 'korb', i: 0 }, { b: 'lkw', i: 0 }, ...S.sohlen.map((_, i) => ({ b: 'sohle', i }))];
  zeigen(`<h2>👔 ALLE MANAGER</h2><p class="mitte">Tipp auf einen Platz zum Einstellen, Tauschen oder für die Fähigkeit.</p>` + orte.map(o => { const m = mgrAn(o.b, o.i); return `<div class="zeileM" data-o="${o.b},${o.i}"><span class="ort">${ORT_NAME(o.b, o.i)}</span>${m ? managerKarte(m, jetzt() >= m.cd ? '<span class="tag">⚡ BEREIT</span>' : '') : '<span class="leer">+ Manager einstellen</span>'}</div>`; }).join('') +
    `<p class="fein">Freie Manager: ${S.manager.filter(m => !m.ort).length} · Eingestellt insgesamt: ${S.stat.angestellt}</p>`, { art: 'liste' });
  panelBox.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { const [b, i] = x.dataset.o.split(','); managerPanel(b, +i); });
}
function alleFaehigkeiten() { let n = 0; for (const m of S.manager) if (m.ort && jetzt() >= m.cd) { faehigkeit(m); n++; } if (!n) toast('Gerade sind keine Fähigkeiten bereit.'); }

/* ---------- Boost ---------- */
const BOOST_MIN = 20, BOOST_LADEN = 30 * 60e3, BOOST_MAX_H = 4;
function boostPanel() {
  klick(); const rest = Math.max(0, (S.boostBis - jetzt()) / 1000);
  zeigen(`<h2>⚡ BOOST x2</h2><p class="mitte">Alle Einnahmen verdoppelt. ${rest > 0 ? `Noch <b>${dauer(rest)}</b>.` : ''}</p>
    <button class="knopf ${S.boostLadung > 0 ? 'gelb' : 'grau'}" id="bFrei" ${S.boostLadung > 0 ? '' : 'disabled'}>GRATIS +${BOOST_MIN} MIN (${S.boostLadung}/3 Ladungen)</button><p class="fein">${S.boostLadung < 3 ? `Nächste Ladung in ${dauer((S.boostAb - jetzt()) / 1000)}` : 'Alle Ladungen voll'} · höchstens ${BOOST_MAX_H} h am Stück</p>
    <button class="knopf ${S.dia >= 10 ? 'cyan' : 'grau'}" id="bDia">+2 STUNDEN · 10 💎</button><button class="knopf grau" onclick="zu()">SCHLIESSEN</button>`, { art: 'boost' });
  $('#bFrei').onclick = () => { if (S.boostLadung <= 0) return; if (S.boostLadung === 3) S.boostAb = jetzt() + BOOST_LADEN; S.boostLadung--; boostPlus(BOOST_MIN * 60); boostPanel(); };
  $('#bDia').onclick = () => { if (S.dia < 10) return; S.dia -= 10; boostPlus(7200); boostPanel(); };
}
function boostPlus(sek) { S.boostBis = Math.min(jetzt() + BOOST_MAX_H * 3600e3, Math.max(jetzt(), S.boostBis) + sek * 1000); fanfare(); toast(`⚡ Boost x2: ${dauer((S.boostBis - jetzt()) / 1000)}`); }
function boostLaden() { if (S.boostLadung < 3 && jetzt() >= S.boostAb) { S.boostLadung++; S.boostAb = jetzt() + BOOST_LADEN; } }

/* ---------- Glücksrad ---------- */
const RAD = [{ t: '5 💎', f: '#70ceec', w: 22, a: () => { S.dia += 5; } }, { t: '⚡ 30 min', f: '#ffd21f', w: 18, a: () => boostPlus(1800) }, { t: '10 min Ertrag', f: '#3cc46a', w: 20, a: () => verdienen(Math.max(500, kette(false).min * 600)) }, { t: '15 💎', f: '#5ab4f0', w: 10, a: () => { S.dia += 15; } },
  { t: '1 h Ertrag', f: '#2aa456', w: 10, a: () => verdienen(Math.max(3000, kette(false).min * 3600)) }, { t: 'Manager', f: '#d08cff', w: 12, a: () => { const b = ['sohle', 'korb', 'lkw'][Math.random() * 3 | 0], m = managerNeu(b, Math.random() < .1 ? 3 : Math.random() < .35 ? 2 : 1); S.manager.push(m); S.stat.angestellt++; toast(`👔 ${RANG[m.s].n}-Manager/-in ${m.name} für ${b === 'sohle' ? 'Sohlen' : b === 'korb' ? 'Förderkorb' : 'Transport'}! (Manager-Liste)`); } },
  { t: '50 💎', f: '#e2453b', w: 3, a: () => { S.dia += 50; } }, { t: '⚡ 2 h', f: '#ff8a3c', w: 5, a: () => boostPlus(7200) }];
if (WINTER) RAD.splice(5, 1, { t: '🎅 Nordpol', f: '#f4f4f4', w: 7, a: () => { const b = ['sohle', 'korb', 'lkw'][Math.random() * 3 | 0], m = managerNeu(b, 3); m.winter = true; m.name = ['Nikolaus', 'Rudi', 'Frosti', 'Eisbär-Ella', 'Schneeflocke'][Math.random() * 5 | 0]; S.manager.push(m); S.stat.angestellt++; toast(`🎅 Super-Manager ${m.name} vom Nordpol! (Manager-Liste)`); } });
let radWinkel = 0, radDreht = false;
function radPanel() {
  klick(); const frei = jetzt() >= S.radAb;
  zeigen(`<h2>${WINTER ? '❄ WINTER-GLÜCKSRAD' : '🎡 GLÜCKSRAD'}</h2>${WINTER ? '<p class="mitte">Dreh das frostige Rad für einen Nordpol-Manager!</p>' : ''}<canvas id="radCv" width="300" height="300" style="display:block;margin:0 auto;max-width:80vw"></canvas>
    <button class="knopf ${frei ? 'gelb' : 'grau'}" id="radDreh" ${frei ? '' : 'disabled'}>${frei ? 'GRATIS DREHEN!' : `NÄCHSTE GRATIS-RUNDE IN ${dauer((S.radAb - jetzt()) / 1000)}`}</button><button class="knopf ${S.dia >= 8 ? 'cyan' : 'grau'}" id="radKauf">DREHEN · 8 💎</button><p class="fein">Alle 4 Stunden einmal gratis.</p>`, { art: 'rad' });
  radMalen(); $('#radDreh').onclick = () => { if (jetzt() < S.radAb || radDreht) return; S.radAb = jetzt() + 4 * 3600e3; drehen(); }; $('#radKauf').onclick = () => { if (S.dia < 8 || radDreht) return; S.dia -= 8; drehen(); };
}
function radMalen() { const c = $('#radCv'); if (!c) return; const q = c.getContext('2d'), n = RAD.length, sum = RAD.reduce((a, r) => a + 1, 0); q.clearRect(0, 0, 300, 300); q.save(); q.translate(150, 150); q.rotate(radWinkel);
  RAD.forEach((r, k) => { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2; q.fillStyle = r.f; q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, 140, a0, a1); q.fill(); q.strokeStyle = '#000'; q.lineWidth = 3; q.stroke(); q.save(); q.rotate((a0 + a1) / 2); q.fillStyle = '#1d1d1b'; q.font = '11px "Press Start 2P", monospace'; q.textAlign = 'right'; q.fillText(r.t, 128, 4); q.restore(); });
  q.restore(); q.fillStyle = '#000'; q.beginPath(); q.arc(150, 150, 20, 0, 7); q.fill(); q.fillStyle = '#ffd21f'; q.beginPath(); q.arc(150, 150, 16, 0, 7); q.fill(); q.fillStyle = '#e2453b'; q.beginPath(); q.moveTo(286, 150); q.lineTo(300, 140); q.lineTo(300, 160); q.fill(); }
function drehen() {
  radDreht = true; S.stat.raeder++; zaehle('rad'); const ges = RAD.reduce((a, r) => a + r.w, 0); let z = Math.random() * ges, k = 0; while (z > RAD[k].w) { z -= RAD[k].w; k++; }
  const n = RAD.length, ziel = -((k + .5) / n) * Math.PI * 2 + Math.PI * 2 * 6 - (radWinkel % (Math.PI * 2)) + (Math.random() - .5) * .3 / n * 6, start = radWinkel, t0 = performance.now(), T = 4200;
  const lauf = now => { const f = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - f, 4); radWinkel = start + ziel * e; radMalen(); if (Math.floor(e * 40) !== lauf.l) { lauf.l = Math.floor(e * 40); ton(500 + lauf.l * 10, .02, 'square', .02); } if (f < 1) requestAnimationFrame(lauf); else { radDreht = false; RAD[k].a(); fanfare(); toast('🎡 Gewonnen: ' + RAD[k].t); speichern(); if (panelOffen && panelOffen.art === 'rad') radPanel(); } };
  requestAnimationFrame(lauf);
}

/* ---------- Shop: Truhen und dauerhafte Verbesserungen ---------- */
const TRUHEN = [{ id: 'holz', n: 'Holzkiste', ic: '📦', p: 15, rang: [.75, .22, .03], boost: 0, dia: 0 }, { id: 'eisen', n: 'Eisenkiste', ic: '🧰', p: 40, rang: [.2, .6, .2], boost: 30, dia: 0 }, { id: 'gold', n: 'Goldkiste', ic: '👑', p: 100, rang: [0, .35, .65], boost: 120, dia: 10 }];
function truheOeffnen(T) {
  if (S.dia < T.p) return toast('Zu wenig 💎'); S.dia -= T.p; S.stat.truhen++; const r = Math.random(), s = Math.random() < (T.id === 'gold' ? .12 : T.id === 'eisen' ? .03 : .005) ? 3 : r < T.rang[0] ? 0 : r < T.rang[0] + T.rang[1] ? 1 : 2, b = ['sohle', 'korb', 'lkw'][Math.random() * 3 | 0], m = managerNeu(b, s); S.manager.push(m); S.stat.angestellt++;
  const geld = Math.max(1000, kette(false).min * 1800 * (T.id === 'gold' ? 3 : T.id === 'eisen' ? 2 : 1)); verdienen(geld); if (T.boost) boostPlus(T.boost * 60); if (T.dia) S.dia += T.dia; fanfare();
  zeigen(`<h2>${T.ic} ${T.n.toUpperCase()}</h2>${managerKarte(m, '')}<p class="mitte">+ ${euro(geld)}${T.boost ? ` · ⚡ ${T.boost} min Boost` : ''}${T.dia ? ` · ${T.dia} 💎 zurück` : ''}</p><p class="fein">Neue Manager/-innen findest Du in der Manager-Liste und kannst sie dort einsetzen.</p><button class="knopf gelb" id="trOk">SUPER ▶</button>`, { art: 'truhe' }); $('#trOk').onclick = shopPanel; speichern();
}
const DAUER = [{ id: 'offline', n: 'Nachtschicht', ic: '🌙', t: '+1 h Offline-Ertrag (Start: 3 h)', max: 9, p: s => 10 + s * 8 }, { id: 'tempo', n: 'Bessere Werkzeuge', ic: '🛠', t: 'Alle Einnahmen +10 % (für immer)', max: 20, p: s => 15 + s * 10 }];
const offlineMaxH = () => 3 + (S.dauer && S.dauer.offline || 0) + .5 * sk('offline');
function shopPanel() {
  klick(); S.dauer = S.dauer || {};
  zeigen(`<h2>🎁 SHOP</h2><p class="mitte">Deine Diamanten: <b>${S.dia} 💎</b></p><h3>KISTEN MIT MANAGER/-IN</h3>` + TRUHEN.map(T => `<div class="ware"><span class="ic">${T.ic}</span><div><b>${T.n}</b><small>Senior ${Math.round(T.rang[1] * 100)} % · Executive ${Math.round(T.rang[2] * 100)} % · Super ${T.id === 'gold' ? 12 : T.id === 'eisen' ? 3 : .5} %${T.boost ? ` · ⚡ ${T.boost} min` : ''} · Geldpaket</small></div><button class="kauf ${S.dia >= T.p ? 'ok' : ''}" data-tr="${T.id}">${T.p} 💎</button></div>`).join('') +
    `<h3>FÜR IMMER</h3>` + DAUER.map(d => { const s = S.dauer[d.id] || 0, voll = s >= d.max; return `<div class="ware"><span class="ic">${d.ic}</span><div><b>${d.n} ${s}/${d.max}</b><small>${d.t}</small></div><button class="kauf ${!voll && S.dia >= d.p(s) ? 'ok' : ''}" data-da="${d.id}" ${voll ? 'disabled' : ''}>${voll ? 'MAX' : d.p(s) + ' 💎'}</button></div>`; }).join('') +
    `<p class="fein">💎 gibt es im Glücksrad, beim Tagesbonus, für Erfolge, Prestige und richtige Quiz-Antworten.</p>`, { art: 'shop' });
  panelBox.querySelectorAll('[data-tr]').forEach(x => x.onclick = () => truheOeffnen(TRUHEN.find(T => T.id === x.dataset.tr)));
  panelBox.querySelectorAll('[data-da]').forEach(x => x.onclick = () => { const d = DAUER.find(q => q.id === x.dataset.da), s = S.dauer[d.id] || 0; if (s >= d.max || S.dia < d.p(s)) return; S.dia -= d.p(s); S.dauer[d.id] = s + 1; fanfare(); shopPanel(); });
}
const dauerMult = () => 1 + .1 * ((S.dauer && S.dauer.tempo) || 0);

/* ---------- Prestige ---------- */
function prestigePanel() {
  klick(); const p = S.prestige, k = preisPrestige(), min = prestigeMindestSohlen(p), ok = prestigeMoeglich();
  zeigen(`<h2>⭐ PRESTIGE</h2><p class="mitte">Du baust den Steinbruch neu auf – aber alles bringt dauerhaft mehr!</p>
    <div class="stat"><div>JETZT<b>x${zahl(prestigeMult(p))}</b></div><div>DANACH<b style="color:#5cff8a">x${zahl(prestigeMult(p + 1))}</b></div></div>
    <p>Voraussetzungen:</p><p>${S.sohlen.length >= min ? '✅' : '❌'} ${min} Sohlen gebaut (jetzt ${S.sohlen.length})</p><p>${S.geld >= k ? '✅' : '❌'} ${euro(k)} auf dem Konto</p>
    <div class="fort"><i style="width:${Math.min(100, S.geld / k * 100)}%"></i></div>
    <p class="fein">Zurückgesetzt werden Geld, Sohlen und Stufen. Deine Manager/-innen, 💎 und Shop-Verbesserungen bleiben. Bonus: +${5 + (p + 1) * 2} 💎.</p>
    <button class="knopf ${ok ? 'gelb' : 'grau'}" id="prBtn" ${ok ? '' : 'disabled'}>PRESTIGE ${p + 1} STARTEN</button><p class="fein">Prestige-Stufe: ${p}</p>`, { art: 'prestige' });
  $('#prBtn').onclick = () => { if (!prestigeMoeglich()) return; prestigeMachen(); zeigen(`<h2>⭐ PRESTIGE ${S.prestige}!</h2><p class="gr">x${zahl(prestigeMult(S.prestige))}</p><p class="mitte">Alle Einnahmen sind jetzt ${zahl(prestigeMult(S.prestige))}-mal so hoch. Los geht's!</p><button class="knopf gelb" onclick="zu()">LOS ▶</button>`); };
}

/* ---------- Erfolge, Quiz, Einstellungen ---------- */
const ERFOLGE = [
  { id: 's5', n: '5 Sohlen gebaut', d: 5, t: () => S.sohlen.length >= 5 }, { id: 's10', n: '10 Sohlen gebaut', d: 10, t: () => S.sohlen.length >= 10 }, { id: 's20', n: '20 Sohlen gebaut', d: 25, t: () => S.sohlen.length >= 20 }, { id: 's30', n: 'Alle 30 Sohlen', d: 60, t: () => S.sohlen.length >= 30 },
  { id: 'g6', n: '1 Mio € verdient', d: 5, t: () => S.gesamt >= 1e6 }, { id: 'g9', n: '1 Mrd € verdient', d: 10, t: () => S.gesamt >= 1e9 }, { id: 'g12', n: '1 Bio € verdient', d: 15, t: () => S.gesamt >= 1e12 }, { id: 'g18', n: '1 Trio € verdient', d: 30, t: () => S.gesamt >= 1e18 },
  { id: 'm3', n: '3 Manager/-innen', d: 5, t: () => S.manager.length >= 3 }, { id: 'm10', n: '10 Manager/-innen', d: 10, t: () => S.manager.length >= 10 }, { id: 'ex', n: 'Executive gefunden', d: 10, t: () => S.manager.some(m => m.s === 2) },
  { id: 'p1', n: 'Erstes Prestige', d: 15, t: () => S.prestige >= 1 }, { id: 'p3', n: 'Prestige 3', d: 25, t: () => S.prestige >= 3 }, { id: 'p5', n: 'Prestige 5', d: 40, t: () => S.prestige >= 5 },
  { id: 'l100', n: 'Eine Sohle auf Stufe 100', d: 8, t: () => S.sohlen.some(s => s.lv >= 100) }, { id: 'k200', n: 'Förderkorb Stufe 200', d: 10, t: () => S.korb.lv >= 200 }, { id: 'f10', n: '10 Fähigkeiten genutzt', d: 5, t: () => S.stat.faehig >= 10 }, { id: 'r5', n: '5-mal Glücksrad', d: 5, t: () => S.stat.raeder >= 5 }, { id: 'q5', n: '5 Quizfragen richtig', d: 10, t: () => S.stat.quiz >= 5 }, { id: 'st2', n: 'Zweiter Standort', d: 20, t: () => S.minenFrei.filter(Boolean).length >= 2 }, { id: 'st4', n: 'Alle 4 Standorte', d: 60, t: () => S.minenFrei.filter(Boolean).length >= 4 }, { id: 'sup', n: 'Super-Manager gefunden', d: 15, t: () => S.manager.some(m => m.s === 3) || (S.minen || []).some(m => m && m.manager.some(x => x.s === 3)) }, { id: 'fo10', n: '10 Forschungen', d: 15, t: () => Object.values(S.skill || {}).reduce((a, b) => a + b, 0) >= 10 }
];
function erfolgePruefen() { for (const e of ERFOLGE) if (!S.erfolge[e.id] && e.t()) { S.erfolge[e.id] = true; S.dia += e.d; fanfare(); toast(`🏆 ${e.n}: +${e.d} 💎`); } }
const QUIZ = [
  { f: 'Woraus besteht Kalkstein hauptsächlich?', a: ['Calciumcarbonat', 'Quarz', 'Eisenoxid'] }, { f: 'Was entsteht beim Brennen von Kalkstein?', a: ['Branntkalk', 'Zement', 'Glas'] },
  { f: 'Welches Gas entweicht beim Kalkbrennen?', a: ['Kohlendioxid (CO₂)', 'Sauerstoff', 'Wasserstoff'] }, { f: 'Was entsteht, wenn man Branntkalk mit Wasser löscht?', a: ['Kalkhydrat (Löschkalk)', 'Kalkstein', 'Salz'] },
  { f: 'Wofür braucht ein Stahlwerk Kalk?', a: ['Er bindet Schwefel und Phosphor in der Schlacke', 'Als Brennstoff', 'Zum Färben'] }, { f: 'Warum streut man Düngekalk aufs Feld?', a: ['Er macht saure Böden besser', 'Er färbt die Pflanzen', 'Er hält Vögel fern'] },
  { f: 'Was gehört im Steinbruch zur Schutzausrüstung?', a: ['Helm, Sicherheitsschuhe, Warnweste', 'Badelatschen', 'Nur Sonnenbrille'] }, { f: 'Was tust Du, bevor Du an einer Maschine arbeitest?', a: ['Abschalten und gegen Wiedereinschalten sichern', 'Schneller arbeiten', 'Nur kurz reinfassen'] },
  { f: 'Wie lange dauert die Ausbildung zum Elektroniker für Betriebstechnik?', a: ['3,5 Jahre', '1 Jahr', '6 Jahre'] }, { f: 'Wie heißen die Etagen im Steinbruch?', a: ['Sohlen', 'Decks', 'Stockwerke'] },
  { f: 'Was macht eine SPS?', a: ['Sie steuert Maschinen und Abläufe', 'Sie misst nur Temperatur', 'Sie zählt Geld'] }, { f: 'Wie heißt Branntkalk chemisch?', a: ['Calciumoxid', 'Natriumchlorid', 'Calciumsulfat'] }
];
function quiz(titel, text, richtig, falsch) {
  const q = QUIZ[Math.random() * QUIZ.length | 0], reihe = q.a.map((t, i) => ({ t, r: i === 0 })).sort(() => Math.random() - .5);
  zeigen(`<h2>🧠 ${titel}</h2><p class="mitte">${text}</p><p class="mitte" style="color:#fff;font-size:20px">${q.f}</p><div class="quiz">${reihe.map((x, i) => `<button data-q="${i}">${x.t}</button>`).join('')}</div>`, { art: 'quiz' });
  panelBox.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const x = reihe[+b.dataset.q]; panelBox.querySelectorAll('[data-q]').forEach((b2, k) => { b2.disabled = true; if (reihe[k].r) b2.classList.add('r'); }); if (x.r) { S.stat.quiz++; zaehle('quiz'); fanfare(); setTimeout(richtig, 900); } else { b.classList.add('f'); ton(160, .3, 'sawtooth', .05); setTimeout(falsch, 1300); } });
}
function mehrPanel() {
  klick(); const fertig = Object.keys(S.erfolge).length;
  zeigen(auftraegeHtml() + `<button class="knopf ${prestigeMoeglich() ? 'gelb' : 'grau'}" id="prOpen">⭐ PRESTIGE (${S.prestige})</button><h2 style="margin-top:16px">🏆 ERFOLGE ${fertig}/${ERFOLGE.length}</h2>` + ERFOLGE.map(e => `<div class="ware ${S.erfolge[e.id] ? '' : 'zu'}"><span class="ic">${S.erfolge[e.id] ? '🏆' : '🔒'}</span><div><b>${e.n}</b><small>${S.erfolge[e.id] ? 'Geschafft!' : 'Belohnung ' + e.d + ' 💎'}</small></div><span></span></div>`).join('') +
    `<h3>STATISTIK</h3><p>Umsatz gesamt: ${euro(S.gesamt)} · Prestige: ${S.prestige} · Sohlen gebaut: ${S.stat.gebaut} · Manager eingestellt: ${S.stat.angestellt} · Fähigkeiten: ${S.stat.faehig} · Glücksrad: ${S.stat.raeder} · Kisten: ${S.stat.truhen}</p>
    <button class="knopf cyan" id="qBtn">🧠 KALK-QUIZ (+2 💎)</button><button class="knopf grau" id="tonBtn">${S.ton ? '🔊 TON AN' : '🔇 TON AUS'}</button><button class="knopf grau klein" id="tutBtn">ANLEITUNG NOCHMAL</button>
    <p class="fein"><a href="https://www.schaeferkalk.de/de/karriere" target="_blank" rel="noopener">Echte Ausbildung bei Schaefer Kalk</a> · <a href="../">Alle Spiele</a> · <a href="klassisch.html">Alte Version</a></p><button class="knopf grau klein" id="resetBtn" style="background:#5a2020">SPIELSTAND LÖSCHEN</button>`, { art: 'mehr' });
  auftraegeBinden(mehrPanel); $('#prOpen').onclick = prestigePanel;
  $('#qBtn').onclick = () => { if (S.quizTag === heute() && (S.quizHeute || 0) >= 5) return toast('Heute schon 5 Fragen – morgen gibt es neue!'); quiz('KALK-QUIZ', 'Richtig = +2 💎 (5 Fragen pro Tag)', () => { if (S.quizTag !== heute()) { S.quizTag = heute(); S.quizHeute = 0; } S.quizHeute++; S.dia += 2; toast('Richtig! +2 💎'); mehrPanel(); }, () => { toast('Leider falsch.'); mehrPanel(); }); };
  $('#tonBtn').onclick = () => { S.ton = !S.ton; mehrPanel(); }; $('#tutBtn').onclick = () => { S.tutorial = 0; zu(); tutorialStart(); };
  $('#resetBtn').onclick = () => zeigen(`<h2>ALLES LÖSCHEN?</h2><p class="mitte">Dein ganzer Fortschritt geht verloren.</p><button class="knopf" style="background:#e2453b;color:#fff" id="ja">JA, LÖSCHEN</button><button class="knopf grau" onclick="zu()">ABBRECHEN</button>`) || ($('#ja').onclick = () => { localStorage.removeItem(SPEICHER); location.reload(); });
}

/* ---------- Tagesbonus, Offline ---------- */
function heute() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
const BONUS = [3, 4, 5, 6, 8, 10, 20];
function tagesbonus() {
  if (S.bonusTag === heute()) return false; const gestern = new Date(Date.now() - 864e5), gs = `${gestern.getFullYear()}-${gestern.getMonth() + 1}-${gestern.getDate()}`; S.serie = S.bonusTag === gs ? S.serie + 1 : 1; const tag = (S.serie - 1) % 7;
  zeigen(`<h2>📅 TAGESBONUS</h2><p class="mitte">Serie: <b>${S.serie}</b> ${S.serie === 1 ? 'Tag' : 'Tage'} am Stück</p><div class="tage">${BONUS.map((b, k) => `<div class="${k < tag ? 'weg' : k === tag ? 'heute' : ''}">Tag ${k + 1}<b>${b}💎</b></div>`).join('')}</div><button class="knopf gelb" id="boAb">${BONUS[tag]} 💎 ABHOLEN</button>`, { art: 'bonus' });
  $('#boAb').onclick = () => { S.bonusTag = heute(); S.dia += BONUS[tag]; fanfare(); zu(); speichern(); setTimeout(naechstesPopup, 300); }; return true;
}
let offlineBetrag = 0;
function offlineZeigen() {
  if (offlineBetrag <= 0) return false; const b = offlineBetrag; offlineBetrag = 0;
  zeigen(`<h2>🌙 WÄHREND DU WEG WARST</h2><p class="mitte">Deine Manager/-innen haben weitergearbeitet:</p><p class="gr">+${euro(b)}</p><button class="knopf gelb" id="ofQ">🧠 QUIZ: VERDOPPELN</button><button class="knopf grau" id="ofOk">ABHOLEN</button><p class="fein">Höchstens ${offlineMaxH()} Stunden (mehr im Shop).</p>`, { art: 'offline' });
  $('#ofOk').onclick = () => { zu(); setTimeout(naechstesPopup, 300); }; $('#ofQ').onclick = () => quiz('VERDOPPELN', `Richtig = noch einmal +${euro(b)}`, () => { verdienen(b); toast(`Verdoppelt! +${euro(b)}`); zu(); setTimeout(naechstesPopup, 300); }, () => { toast('Schade! Der Ertrag bleibt Dir trotzdem.'); zu(); setTimeout(naechstesPopup, 300); }); return true;
}
const popups = []; function naechstesPopup() { while (popups.length) { const f = popups.shift(); if (f()) return; } }

/* ---------- Tutorial ---------- */
const TUT = [
  () => { const y = sohleY(0) + 70; scrollY = Math.max(0, y - 220); return [300, y + 30, 'Tipp auf die Sohle:\nDie Arbeiter bauen Kalk ab!']; },
  () => [38, BODEN - 40, 'Jetzt den Förderkorb antippen:\nEr holt den Kalk nach oben.'],
  () => [320, BODEN - 60, 'Tipp aufs Werk: Die LKW\nbringen den Kalk zum Verkauf.'],
  () => { const y = sohleY(0) + 46; scrollY = Math.max(0, y - 260); return [168, y + 10, 'Super! Mit dem gelben Knopf\nverbesserst Du die Sohle.']; },
  () => { const y = sohleY(0) + 50; return [226, y + 14, 'Stell eine/n Manager/-in ein:\ndann läuft es von allein!']; },
];
function tutorialWeiter(schritt) { if (S.tutorial !== schritt - 1) return; S.tutorial = schritt; if (S.tutorial >= TUT.length) { tutZiel = null; if (schritt === TUT.length) { toast('🎉 Geschafft! Bau neue Sohlen und stell für alles Manager ein.'); S.dia += 5; } return; } tutZiel = TUT[S.tutorial](); }
function tutorialStart() { if (S.tutorial < TUT.length) tutZiel = TUT[S.tutorial](); }

/* ---------- Navigation ---------- */
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { const t = b.dataset.t; if (t === 'mine') { zu(); scrollY = 0; } else if (t === 'manager') managerListe(); else if (t === 'shop') shopPanel(); else if (t === 'karte') kartePanel(); else if (t === 'forschung') forschungPanel(); else mehrPanel(); });
$('#boostBtn').onclick = boostPanel; $('#radBtn').onclick = radPanel; $('#faeAlle').onclick = alleFaehigkeiten;
$('#runter').onclick = () => { scrollV = 0; scrollY = maxScroll(); };
function render() { if (!panelOffen) return; const a = panelOffen; if (a.art === 'up') upgradePanel(a.b, a.i); }

/* ---------- Hauptschleife ---------- */
let letzt = performance.now(), uiT = 0, speichT = 0, langT = 0, simT = 0;
function schleife(now) {
  let dt = (now - letzt) / 1000; letzt = now;
  if (dt > 5) { vorspulen(dt); dt = .05; }
  dt = Math.min(dt, .1); simT += dt;
  tick(dt); scrollTick(dt); zeichnen(simT);
  uiT += dt; if (uiT > .2) { uiT = 0; kopf(); if (panelOffen && (panelOffen.art === 'mgr' || panelOffen.art === 'up') && !panelBox.matches(':hover') && !zug) { /* Werte frisch halten */ const a = panelOffen; if (a.art === 'up') { const info = kaufInfo(a.b, a.i), b = $('#upKauf'); if (b) { b.className = 'knopf ' + (S.geld >= info.k && info.n ? 'gruen' : 'grau'); b.textContent = info.n ? `UPGRADE x${info.n} · ${euro(info.k)}` : 'MAXIMALE STUFE'; } } } const fa = $('#faeAlle'); fa.style.display = S.manager.some(m => m.ort && jetzt() >= m.cd) ? 'block' : 'none'; $('#runter').style.display = scrollY < maxScroll() - 300 && S.geld >= preisSohleBauen(S.sohlen.length) && S.sohlen.length < MAX_SOHLEN ? 'block' : 'none'; }
  langT += dt; if (langT > 1) { langT = 0; erfolgePruefen(); boostLaden(); const ar = andereMinenRate(); if (ar > 0) verdienen(ar); }
  speichT += dt; if (speichT > 5) { speichT = 0; speichern(); }
  requestAnimationFrame(schleife);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); });
addEventListener('pagehide', speichern);

/* ---------- Start ---------- */
groesse(); arbeiterAnpassen();
{ const weg = Math.min(offlineMaxH() * 3600, (Date.now() - S.zeit) / 1000); if (weg > 60) offlineBetrag = vorspulen(weg); }
if (S.altBonus) { popups.push(() => { zeigen(`<h2>🎉 NEUE VERSION!</h2><p class="mitte">Der Kalkwerk-Tycoon ist jetzt ein richtiger Steinbruch zum Ausbauen. Als Dankeschön bekommst Du Deine alten Kristalle als <b>${S.altBonus} 💎</b> gutgeschrieben!</p><button class="knopf gelb" onclick="zu();setTimeout(naechstesPopup,300)">SUPER ▶</button>`); S.altBonus = 0; return true; }); }
popups.push(offlineZeigen, tagesbonus); if (WINTER && !S.winterInfo) popups.push(() => { S.winterInfo = true; zeigen(`<h2>❄ WINTER-EVENT</h2><p class="mitte">Es schneit im Steinbruch! Im <b>Winter-Glücksrad</b> wartet jetzt ein Super-Manager vom Nordpol. Dreh alle 4 Stunden gratis!</p><button class="knopf gelb" id="wiOk">ZUM GLÜCKSRAD ▶</button>`); $('#wiOk').onclick = () => { zu(); setTimeout(radPanel, 200); }; return true; }); naechstesPopup();
tutorialStart(); requestAnimationFrame(schleife);
window.__mine = { get S() { return S; }, RT, kaufen, kette, sohleBauenKauf, managerKaufen, managerSetzen, faehigkeit, prestigeMachen, verdienen, tick, zeichnen, vorspulen, drehen, truheOeffnen, TRUHEN, get scrollY() { return scrollY; }, set scrollY(v) { scrollY = v; }, maxScroll };
