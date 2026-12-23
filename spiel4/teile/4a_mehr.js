
/* =====================================================================
   STANDORTE (wie die Kontinente/Minen bei Idle Miner), FORSCHUNG
   (Skill-Baum mit Punkten aus Prestige), TAGESAUFTRÄGE
   ===================================================================== */
const MINE_FELDER = ['sohlen', 'korb', 'lkw', 'oben', 'manager', 'nGekauft', 'barriere', 'barriereFrei', 'prestige', 'gesamtLauf'];
function mineNeu() { return { sohlen: [{ lv: 1, box: 0 }], korb: { lv: 1 }, lkw: { lv: 1 }, oben: 0, manager: [], nGekauft: { sohle: 0, korb: 0, lkw: 0 }, barriere: null, barriereFrei: [], prestige: 0, gesamtLauf: 0 }; }
function mineSnapshot() { const o = {}; for (const f of MINE_FELDER) o[f] = S[f]; return JSON.parse(JSON.stringify(o)); }
function mineWechseln(k) {
  if (k === S.mine || !S.minenFrei[k]) return; S.minen[S.mine] = mineSnapshot(); const m = S.minen[k] || mineNeu(); for (const f of MINE_FELDER) S[f] = m[f]; S.minen[k] = null; S.mine = k;
  RT.arbeiter = []; RT.lkw = []; Object.assign(RT.korb, { y: OBEN - 46, zust: 'oben', last: 0 }); RT.partikel = []; arbeiterAnpassen(); scrollY = 0; fanfare(); toast(`${STANDORTE[k].ic} ${STANDORTE[k].n}`); speichern();
}
function ketteMine(m, k) {
  const hat = (b, i) => m.manager.find(x => x.ort && x.ort.b === b && (b !== 'sohle' || x.ort.i === i)), sup = (b, i) => { const x = hat(b, i); return x && x.s === 3 ? 3 : 1; };
  const mult = prestigeMult(m.prestige) * (boostAktiv() ? 2 : 1) * dauerMult() * STANDORTE[k].mult;
  let so = 0; m.sohlen.forEach((s, i) => { if (hat('sohle', i)) so += sohleRate(i, s.lv) * mult * (1 + .15 * sk('abbau')) * sup('sohle', i); });
  const ko = hat('korb', 0) ? korbDurchsatz(m.korb.lv, m.sohlen.length, mult * (1 + .15 * sk('korb')) * sup('korb', 0)) : 0, lk = hat('lkw', 0) ? lkwDurchsatz(m.lkw.lv, mult * (1 + .15 * sk('lkw')) * sup('lkw', 0)) : 0;
  return Math.min(so, ko, lk);
}
function andereMinenRate() { let r = 0; (S.minen || []).forEach((m, k) => { if (m && k !== S.mine) r += ketteMine(m, k); }); return r; }
function standortFreischalten(k) { const p = STANDORTE[k].kosten; if (S.geld < p || S.minenFrei[k]) return; S.geld -= p; S.minenFrei[k] = true; S.minen[k] = mineNeu(); fanfare(); setTimeout(fanfare, 400); mineWechseln(k); zeigen(`<h2>${STANDORTE[k].ic} NEUER STANDORT!</h2><p class="mitte"><b>${STANDORTE[k].n}</b><br>Hier wird ${STANDORTE[k].gestein} abgebaut – alles ist ${zahl(STANDORTE[k].mult)}-mal so viel wert, kostet aber auch mehr.</p><p class="mitte">Deine anderen Standorte arbeiten mit ihren Managern weiter und bringen Dir Geld.</p><button class="knopf gelb" onclick="zu()">LOS ▶</button>`); }
function kartePanel() {
  klick(); const jetztR = kette(true).min;
  zeigen(`<h2>🗺 STANDORTE</h2><p class="mitte">Alle Standorte mit Managern verdienen gleichzeitig Geld!</p>` + STANDORTE.map((st, k) => { const frei = S.minenFrei[k], aktiv = k === S.mine, m = aktiv ? null : S.minen[k], r = aktiv ? jetztR : m ? ketteMine(m, k) : 0, pr = aktiv ? S.prestige : m ? m.prestige : 0, so = aktiv ? S.sohlen.length : m ? m.sohlen.length : 0;
    return `<div class="ware ${frei ? '' : 'zu'}" style="${aktiv ? 'box-shadow:0 0 0 3px #ffd21f' : ''}"><span class="ic">${st.ic}</span><div><b>${st.n}</b><small>${st.gestein} · Wert x${zahl(st.mult)}${frei ? ` · ${so} Sohlen · ⭐${pr} · ${euro(r)}/s` : ''}</small></div>${aktiv ? '<span class="tag">HIER</span>' : frei ? `<button class="kauf ok" data-mw="${k}">HIN ▶</button>` : `<button class="kauf ${S.geld >= st.kosten ? 'ok' : ''}" data-mf="${k}">${euro(st.kosten)}</button>`}</div>`; }).join('') +
    `<p class="fein">Gesamteinnahmen: ${euro(jetztR + andereMinenRate())}/s</p>`, { art: 'karte' });
  panelBox.querySelectorAll('[data-mw]').forEach(x => x.onclick = () => { mineWechseln(+x.dataset.mw); zu(); });
  panelBox.querySelectorAll('[data-mf]').forEach(x => x.onclick = () => standortFreischalten(+x.dataset.mf));
}

/* ---------- Forschung ---------- */
const SKILLS = [
  { id: 'abbau', ic: '⛏', n: 'Bohrtechnik', t: 'Abbau aller Sohlen +15 %', max: 10 }, { id: 'korb', ic: '🛗', n: 'Seilwinde', t: 'Ladung des Förderkorbs +15 %', max: 10 },
  { id: 'lkw', ic: '🚛', n: 'Größere Mulden', t: 'Ladung der LKW +15 %', max: 10 }, { id: 'rabatt', ic: '🏷', n: 'Einkauf', t: 'Alle Upgrades −4 %', max: 10 },
  { id: 'offline', ic: '🌙', n: 'Nachtschicht-Plan', t: '+30 min Offline-Ertrag', max: 8 }, { id: 'faehig', ic: '⚡', n: 'Teamführung', t: 'Manager-Fähigkeiten +15 % länger', max: 6 },
  { id: 'mgr', ic: '👔', n: 'Ausbildungszentrum', t: 'Manager −8 % günstiger', max: 5 }, { id: 'dia', ic: '💎', n: 'Kalk-Kristalle', t: '+2 💎 bei jedem Prestige', max: 5 }
];
const skillPreis = lv => lv < 3 ? 1 : lv < 6 ? 2 : 3;
function forschungPanel() {
  klick(); S.skill = S.skill || {};
  zeigen(`<h2>🔬 FORSCHUNG</h2><p class="mitte">Forschungspunkte: <b style="color:#ffd21f">${S.sp || 0}</b></p><p class="fein">Punkte gibt es bei jedem Prestige (Prestige 1 = 1 Punkt, Prestige 2 = 2 Punkte …) und für Tagesaufträge. Forschung gilt für alle Standorte und bleibt für immer.</p>` +
    SKILLS.map(s => { const lv = sk(s.id), voll = lv >= s.max, p = skillPreis(lv); return `<div class="ware"><span class="ic">${s.ic}</span><div><b>${s.n} ${lv}/${s.max}</b><small>${s.t}</small><div class="fort" style="height:6px"><i style="width:${lv / s.max * 100}%"></i></div></div><button class="kauf ${!voll && (S.sp || 0) >= p ? 'ok' : ''}" data-sk="${s.id}" ${voll ? 'disabled' : ''}>${voll ? 'MAX' : p + ' 🔬'}</button></div>`; }).join(''), { art: 'forschung' });
  panelBox.querySelectorAll('[data-sk]').forEach(x => x.onclick = () => { const s = SKILLS.find(q => q.id === x.dataset.sk), lv = sk(s.id), p = skillPreis(lv); if (lv >= s.max || (S.sp || 0) < p) return ton(160, .15, 'sawtooth', .04); S.sp -= p; S.skill[s.id] = lv + 1; fanfare(); forschungPanel(); });
}

/* ---------- Tagesaufträge ---------- */
const AUFTRAG_POOL = [
  { typ: 'upgrade', z: [25, 50, 100], t: n => `${n} Upgrades kaufen` }, { typ: 'faehig', z: [2, 3, 5], t: n => `${n} Manager-Fähigkeiten nutzen` }, { typ: 'sohle', z: [1, 2, 3], t: n => `${n} neue Sohle(n) bauen` },
  { typ: 'rad', z: [1, 1, 2], t: n => `${n}-mal das Glücksrad drehen` }, { typ: 'quiz', z: [1, 2, 3], t: n => `${n} Quizfrage(n) richtig` }, { typ: 'tipp', z: [20, 40, 60], t: n => `${n}-mal in der Mine tippen` }, { typ: 'manager', z: [1, 2, 3], t: n => `${n} Manager/-in einstellen` }
];
function auftraegeHeute() {
  const t = heute(); if (S.auftraege && S.auftraege.tag === t) return S.auftraege; let x = [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const r = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
  const pool = [...AUFTRAG_POOL], L = []; for (let k = 0; k < 3; k++) { const p = pool.splice(r() * pool.length | 0, 1)[0], st = r() * 3 | 0; L.push({ typ: p.typ, ziel: p.z[st], txt: p.t(p.z[st]), stand: 0, ab: false, lohn: 4 + st * 3 }); }
  S.auftraege = { tag: t, L, bonus: false }; return S.auftraege;
}
function zaehle(typ, n = 1) { const A = auftraegeHeute(); for (const a of A.L) if (a.typ === typ && !a.ab) a.stand = Math.min(a.ziel, a.stand + n); }
function auftraegeHtml() { const A = auftraegeHeute(); return `<h3>📋 TAGESAUFTRÄGE</h3>` + A.L.map((a, k) => `<div class="ware ${a.ab ? 'zu' : ''}"><span class="ic">${a.ab ? '✅' : '📋'}</span><div><b>${a.txt}</b><div class="fort" style="height:6px"><i style="width:${a.stand / a.ziel * 100}%"></i></div><small>${a.stand}/${a.ziel}</small></div>${a.ab ? '' : `<button class="kauf ${a.stand >= a.ziel ? 'ok' : ''}" data-au="${k}" ${a.stand >= a.ziel ? '' : 'disabled'}>${a.lohn} 💎</button>`}</div>`).join('') + `<p class="fein">${A.L.every(a => a.ab) ? (A.bonus ? '✅ Alle erledigt! Morgen gibt es neue.' : '') : 'Alle drei geschafft = +1 Forschungspunkt!'}</p>`; }
function auftraegeBinden(neu) { panelBox.querySelectorAll('[data-au]').forEach(x => x.onclick = () => { const A = auftraegeHeute(), a = A.L[+x.dataset.au]; if (a.ab || a.stand < a.ziel) return; a.ab = true; S.dia += a.lohn; fanfare(); toast(`✅ +${a.lohn} 💎`); if (A.L.every(q => q.ab) && !A.bonus) { A.bonus = true; S.sp = (S.sp || 0) + 1; toast('🏆 Alle Tagesaufträge: +1 🔬 Forschungspunkt!'); } neu(); }); }
const auftragOffen = () => { const A = auftraegeHeute(); return A.L.some(a => !a.ab && a.stand >= a.ziel); };
