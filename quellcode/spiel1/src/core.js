'use strict';
/* ===================== Grundlagen ===================== */
const W = 400, H = 240;
const P = {
  nacht:'#06223f', nacht2:'#0a2f54', nacht3:'#124272', cyan:'#70ceec', cyanH:'#b4e8f7', cyanD:'#3fa9cf',
  kalk:'#f4f2ec', kalkM:'#d9d4c4', kalkD:'#b9b2a0', gelb:'#ffd21f', rot:'#e2453b', gruen:'#5fb35a', gruenH:'#7ad36f',
  schwarz:'#1d1d1b', stahl:'#7d8a93', stahlD:'#4f5a62', stahlH:'#aab6bd', orange:'#f59a1e', himmel:'#8fc8ea', himmelU:'#dcecf1',
  gras:'#6f9a3c', grasD:'#557a2c', erde:'#8a7a5c', fels:'#c8c2b0', felsD:'#a39d8b', felsH:'#e6e1d3', holz:'#8a5a2b', blau:'#0460ad',
  kat:'#f2b81c', katD:'#c98a00', reifen:'#2a2c30', glas:'#9fd3ea', weiss:'#ffffff', braun:'#6b4a2b', grau:'#95a1a5'
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const IST_TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && !matchMedia('(pointer:fine)').matches);

/* ===================== Bühne ===================== */
const cv = document.getElementById('cv');
const cx = cv.getContext('2d');
const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
const g = buf.getContext('2d');
const L = { x: 0, y: 0, s: 1, vw: 1, vh: 1, hoch: false };

function layout() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vw = innerWidth, vh = innerHeight;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  L.vw = vw; L.vh = vh; L.dpr = dpr;
  L.hoch = vh > vw * 1.05;
  L.flach = !L.hoch && vh < 520;
  document.documentElement.classList.toggle('flach', L.flach);
  document.documentElement.classList.toggle('hoch', L.hoch);
  let top, bottom, rechts = 0;
  if (L.hoch) { top = 108; bottom = Math.min(300, vh * 0.42); }
  else if (L.flach) { top = 0; bottom = 0; }
  else { top = 64; bottom = 0; }
  const portraitOben = L.hoch;
  const name = Game.szene && Game.szene.name;
  if (name === 'plan' && !L.hoch) rechts = Math.min(400, vw * .4) + 16;
  if (Game.szene && Game.szene.vollbild) { top = 0; bottom = 0; rechts = 0; }
  const aw = vw - rechts, ah = Math.max(120, vh - top - bottom);
  const s = Math.min(aw / W, ah / H);
  L.s = s; L.w = W * s; L.h = H * s;
  L.x = (aw - L.w) / 2;
  L.y = portraitOben && !(Game.szene && Game.szene.vollbild) ? top : top + (ah - L.h) / 2;
  document.documentElement.style.setProperty('--buehne-unten', (L.y + L.h) + 'px');
  document.documentElement.style.setProperty('--buehne-oben', L.y + 'px');
  UI.platzieren && UI.platzieren();
}

function blit() {
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = Game.szene && Game.szene.rand || P.nacht;
  cx.fillRect(0, 0, cv.width, cv.height);
  cx.imageSmoothingEnabled = false;
  const d = L.dpr;
  cx.drawImage(buf, Math.round(L.x * d), Math.round(L.y * d), Math.round(L.w * d), Math.round(L.h * d));
  // Pixelrahmen
  cx.strokeStyle = '#000'; cx.lineWidth = 3 * d;
  if (!(Game.szene && Game.szene.vollbild)) cx.strokeRect(Math.round(L.x * d) - 1.5 * d, Math.round(L.y * d) - 1.5 * d, Math.round(L.w * d) + 3 * d, Math.round(L.h * d) + 3 * d);
}

/* ===================== Zeichnen ===================== */
function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function PX(x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
function rahmen(x, y, w, h, c) { R(x, y, w, 1, c); R(x, y + h - 1, w, 1, c); R(x, y, 1, h, c); R(x + w - 1, y, 1, h, c); }
function kreis(x, y, r, c) { g.fillStyle = c; for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))); g.fillRect(Math.round(x - w), Math.round(y + dy), w * 2 + 1, 1); } }
function linie(x0, y0, x1, y1, c, d = 1) {
  g.fillStyle = c; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) { const t = i / n; g.fillRect(Math.round(x0 + (x1 - x0) * t - (d - 1) / 2), Math.round(y0 + (y1 - y0) * t - (d - 1) / 2), d, d); }
}
function poly(pts, c) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); }
function hell(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r * f), 0, 255); gg = clamp(Math.round(gg * f), 0, 255); b = clamp(Math.round(b * f), 0, 255);
  return '#' + ((1 << 24) | (r << 16) | (gg << 8) | b).toString(16).slice(1);
}
function himmel(yBis = 120, t = 0) {
  const n = 8; for (let i = 0; i < n; i++) R(0, i * yBis / n, W, yBis / n + 1, mix(P.himmel, P.himmelU, i / (n - 1)));
  // Wolken
  for (let i = 0; i < 4; i++) { const x = ((i * 117 + t * 4) % (W + 80)) - 40, y = 14 + (i * 23) % 40; wolke(x, y); }
}
function wolke(x, y) { R(x, y + 3, 30, 5, '#fbfcfc'); R(x + 5, y, 16, 4, '#fbfcfc'); R(x + 18, y + 1, 8, 3, '#fbfcfc'); R(x + 2, y + 8, 26, 1, '#d2dde3'); }
function mix(a, b, t) {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const r = Math.round(lerp(A >> 16 & 255, B >> 16 & 255, t)), gg = Math.round(lerp(A >> 8 & 255, B >> 8 & 255, t)), bl = Math.round(lerp(A & 255, B & 255, t));
  return '#' + ((1 << 24) | (r << 16) | (gg << 8) | bl).toString(16).slice(1);
}
function dither(x, y, w, h, c, dichte = .5) { g.fillStyle = c; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const b = BAYER[(i & 3) + ((j & 3) << 2)]; if (b < dichte) g.fillRect(x + i, y + j, 1, 1); } }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

/* 3×5-Pixelschrift */
const FONT = {A:[2,5,7,5,5],B:[6,5,6,5,6],C:[3,4,4,4,3],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[3,4,5,5,3],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[6,5,5,5,5],O:[2,5,5,5,2],P:[6,5,6,4,4],Q:[2,5,5,6,3],R:[6,5,6,5,5],S:[3,4,2,1,6],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],
  '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[6,1,2,4,7],'3':[6,1,2,1,6],'4':[5,5,7,1,1],'5':[7,4,6,1,6],'6':[3,4,7,5,7],'7':[7,1,2,2,2],'8':[7,5,7,5,7],'9':[7,5,7,1,6],
  'Ä':[5,2,5,7,5],'Ö':[5,0,7,5,7],'Ü':[5,0,5,5,7],' ':[0,0,0,0,0],'.':[0,0,0,0,2],',':[0,0,0,2,4],':':[0,2,0,2,0],'-':[0,0,7,0,0],'+':[0,2,7,2,0],'%':[5,1,2,4,5],'/':[1,1,2,4,4],'!':[2,2,2,0,2],'?':[6,1,2,0,2],'(':[1,2,2,2,1],')':[4,2,2,2,4],'°':[2,5,2,0,0],'<':[1,2,4,2,1],'>':[4,2,1,2,4],'=':[0,7,0,7,0],'♥':[0,5,7,7,2],'·':[0,0,2,0,0],'×':[0,5,2,5,0],'▲':[0,2,7,7,0],'●':[0,2,7,2,0],'■':[0,7,7,7,0],'★':[2,7,2,5,0],'◆':[2,7,7,2,0],'✚':[2,2,7,2,2],'#':[5,7,5,7,5],"'":[2,2,0,0,0],'_':[0,0,0,0,7],'↑':[2,7,2,2,2],'↓':[2,2,2,7,2],'→':[0,2,7,2,0],'←':[0,2,7,2,0]};
function textBreite(s, sc = 1) { return Math.max(0, String(s).length * 4 * sc - sc); }
function T(s, x, y, c = P.kalk, sc = 1, align = 'l', schatten = null) {
  s = String(s).toUpperCase().replace(/ß/g, 'SS').replace(/₂/g, '2');
  const w = textBreite(s, sc);
  if (align === 'c') x -= w / 2; else if (align === 'r') x -= w;
  x = Math.round(x); y = Math.round(y);
  if (schatten) T(s, x + sc, y + sc, schatten, sc, 'l');
  g.fillStyle = c;
  for (let i = 0; i < s.length; i++) {
    const gl = FONT[s[i]] || FONT['?'];
    for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if (gl[r] & (4 >> b)) g.fillRect(x + i * 4 * sc + b * sc, y + r * sc, sc, sc);
  }
  return w;
}
function schild(s, x, y, bg = P.nacht, fg = P.kalk, sc = 1) {
  const w = textBreite(s, sc) + 6 * sc, h = 5 * sc + 6;
  R(x - w / 2 - 1, y - 1, w + 2, h + 2, '#000'); R(x - w / 2, y, w, h, bg);
  T(s, x, y + 3, fg, sc, 'c');
  return { x: x - w / 2, y, w, h };
}
function balken(x, y, w, h, wert, farbe, gruenVon, gruenBis) {
  R(x - 1, y - 1, w + 2, h + 2, '#000'); R(x, y, w, h, P.nacht2);
  if (gruenVon != null) R(x + w * gruenVon, y, w * (gruenBis - gruenVon), h, '#2f6a42');
  R(x, y, w * clamp(wert, 0, 1), h, farbe);
}
function pfeilRunter(x, y, t, c = P.gelb) {
  const o = Math.floor(t * 3) % 2 ? 2 : 0;
  R(x - 1 - 3, y - 7 + o - 1, 9, 6, '#000');
  for (let i = 0; i < 4; i++) R(x - 3 + i, y - 7 + o + i, 7 - i * 2, 1, c);
  R(x - 1, y - 11 + o, 3, 4, c);
}

/* ===================== Partikel ===================== */
const Teilchen = {
  liste: [],
  neu(x, y, vx, vy, farbe, leben = 1, opt = {}) { if (this.liste.length > 900) this.liste.shift(); this.liste.push({ x, y, vx, vy, farbe, leben, max: leben, gr: opt.gr || 1, schwer: opt.schwer ?? 60, boden: opt.boden ?? null, wachs: opt.wachs || 0 }); },
  staub(x, y, n = 10, farbe = P.kalkM, kraft = 20) { for (let i = 0; i < n; i++) this.neu(x + rnd(-3, 3), y + rnd(-2, 2), rnd(-kraft, kraft), rnd(-kraft, kraft * .3), farbe, rnd(.6, 1.4), { gr: ri(1, 3), schwer: -6, wachs: 2 }); },
  update(dt) {
    for (const p of this.liste) { p.leben -= dt; p.vy += p.schwer * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.gr += p.wachs * dt; if (p.boden != null && p.y > p.boden) { p.y = p.boden; p.vy *= -.25; p.vx *= .6; } }
    this.liste = this.liste.filter(p => p.leben > 0);
  },
  draw() { for (const p of this.liste) { const a = p.leben / p.max; if (a < .5 && BAYER[(Math.round(p.x) & 3) + ((Math.round(p.y) & 3) << 2)] > a * 2) continue; R(p.x - p.gr / 2, p.y - p.gr / 2, p.gr, p.gr, p.farbe); } },
  leeren() { this.liste = []; }
};

/* ===================== Eingabe ===================== */
const KEYMAP = { arrowup:'w', arrowdown:'s', arrowleft:'a', arrowright:'d', ' ':'space', spacebar:'space' };
const In = {
  keys: new Set(), hit: new Set(), virt: new Set(), los: new Set(),
  joy: { x: 0, y: 0, an: false, id: null, sx: 0, sy: 0 }, joyErlaubt: false,
  ptr: { x: 0, y: 0, unten: false, id: null },
  down(k) { return this.keys.has(k) || this.virt.has(k); },
  press(k) { return this.hit.has(k); },
  released(k) { return this.los.has(k); },
  achse() {
    let x = (this.down('d') ? 1 : 0) - (this.down('a') ? 1 : 0), y = (this.down('s') ? 1 : 0) - (this.down('w') ? 1 : 0);
    if (this.joy.an) { x += this.joy.x; y += this.joy.y; }
    return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
  },
  ende() { this.hit.clear(); this.los.clear(); },
  stage(cxp, cyp) { return { x: (cxp - L.x) / L.s, y: (cyp - L.y) / L.s }; }
};
function keyName(e) { const k = e.key.toLowerCase(); return KEYMAP[k] || k; }
addEventListener('keydown', e => {
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  const k = keyName(e);
  if (['space', 'w', 'a', 's', 'd'].includes(k) || e.key.startsWith('Arrow')) e.preventDefault();
  Snd.entsperren();
  if (!e.repeat) { In.hit.add(k); UI.taste(k, e); }
  In.keys.add(k);
});
addEventListener('keyup', e => { const k = keyName(e); In.keys.delete(k); In.los.add(k); });
addEventListener('blur', () => { In.keys.clear(); In.virt.clear(); In.joy.an = false; });

const joyEl = el('div'); joyEl.id = 'joy'; joyEl.innerHTML = '<i></i>'; document.body.appendChild(joyEl);
const joyHint = el('div'); joyHint.id = 'joyHint'; joyHint.innerHTML = '<span></span>'; document.body.appendChild(joyHint);
cv.addEventListener('pointerdown', e => {
  Snd.entsperren();
  if (In.joyErlaubt && e.pointerType !== 'mouse' && e.clientX < innerWidth * .55 && !In.joy.an) {
    In.joy = { an: true, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: 0, y: 0 };
    joyEl.style.left = e.clientX + 'px'; joyEl.style.top = e.clientY + 'px'; joyEl.style.display = 'block'; joyEl.firstChild.style.transform = '';
    joyHint.style.display = 'none';
    cv.setPointerCapture(e.pointerId); return;
  }
  In.ptr.id = e.pointerId; In.ptr.unten = true;
  const p = In.stage(e.clientX, e.clientY); In.ptr.x = p.x; In.ptr.y = p.y;
  cv.setPointerCapture(e.pointerId);
  Game.zeiger('runter', p.x, p.y);
});
cv.addEventListener('pointermove', e => {
  if (In.joy.an && e.pointerId === In.joy.id) {
    const dx = e.clientX - In.joy.sx, dy = e.clientY - In.joy.sy, m = 44, d = Math.hypot(dx, dy), f = d > m ? m / d : 1;
    In.joy.x = clamp(dx / m, -1, 1); In.joy.y = clamp(dy / m, -1, 1);
    if (Math.abs(In.joy.x) < .18) In.joy.x = 0; if (Math.abs(In.joy.y) < .18) In.joy.y = 0;
    joyEl.firstChild.style.transform = `translate(${dx * f}px,${dy * f}px)`; return;
  }
  const p = In.stage(e.clientX, e.clientY); In.ptr.x = p.x; In.ptr.y = p.y;
  Game.zeiger('zieh', p.x, p.y);
});
const ptrUp = e => {
  if (In.joy.an && e.pointerId === In.joy.id) { In.joy = { an: false, x: 0, y: 0 }; joyEl.style.display = 'none'; return; }
  if (e.pointerId !== In.ptr.id) return;
  In.ptr.unten = false; In.ptr.id = null;
  const p = In.stage(e.clientX, e.clientY);
  Game.zeiger('hoch', p.x, p.y);
};
cv.addEventListener('pointerup', ptrUp); cv.addEventListener('pointercancel', ptrUp);
cv.addEventListener('contextmenu', e => e.preventDefault());

/* ===================== Ton (WebAudio-Synth) ===================== */
const Snd = {
  ctx: null, an: true, master: null, rausch: null,
  entsperren() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      this.ctx = new A(); this.master = this.ctx.createGain(); this.master.gain.value = this.an ? .55 : 0; this.master.connect(this.ctx.destination);
      const n = this.ctx.sampleRate * 1.5, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.rausch = b;
    } catch (e) { this.ctx = null; }
  },
  setzeAn(v) { this.an = v; if (this.master) this.master.gain.value = v ? .55 : 0; try { localStorage.setItem('kalkwerk-ton', v ? '1' : '0'); } catch (e) {} },
  ton(f, d = .1, typ = 'square', v = .07, zu = null, verz = 0) {
    if (!this.ctx || !this.an) return; const c = this.ctx, t = c.currentTime + verz, o = c.createOscillator(), gn = c.createGain();
    o.type = typ; o.frequency.setValueAtTime(f, t); if (zu) o.frequency.exponentialRampToValueAtTime(zu, t + d);
    gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(gn).connect(this.master); o.start(t); o.stop(t + d + .02);
  },
  krach(d = .4, v = .3, f = 800, verz = 0, typ = 'lowpass') {
    if (!this.ctx || !this.an || !this.rausch) return; const c = this.ctx, t = c.currentTime + verz, s = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain();
    s.buffer = this.rausch; fl.type = typ; fl.frequency.value = f; gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(fl).connect(gn).connect(this.master); s.start(t, Math.random()); s.stop(t + d + .05);
  },
  klick() { this.ton(880, .04, 'square', .05); },
  tick() { this.ton(1320, .03, 'square', .035); },
  ok() { this.ton(660, .08, 'square', .06); this.ton(990, .12, 'square', .06, null, .08); },
  fehler() { this.ton(220, .18, 'sawtooth', .06); this.ton(160, .22, 'sawtooth', .06, null, .12); },
  stempel() { this.krach(.12, .35, 500); this.ton(140, .1, 'square', .08); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.ton(f, .16, 'square', .06, null, i * .11)); this.ton(1047, .4, 'triangle', .07, null, .45); },
  boom() { this.krach(2.2, .9, 380); this.krach(1.2, .6, 1800, .05); this.ton(60, 1.2, 'sine', .5, 30); },
  rumpeln(d = .5) { this.krach(d, .25, 220); },
  piep(n = 1) { for (let i = 0; i < n; i++) this.ton(1200, .07, 'square', .05, null, i * .14); },
  hupe(d = 1.2) { this.ton(330, d, 'sawtooth', .08); this.ton(415, d, 'sawtooth', .06); },
  zisch(d = .3) { this.krach(d, .12, 3000, 0, 'highpass'); },
  motor() {
    if (!this.ctx) return { setze() {}, stop() {} };
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), gn = c.createGain(), fl = c.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 45; o2.frequency.value = 22; fl.type = 'lowpass'; fl.frequency.value = 400; gn.gain.value = 0;
    o.connect(fl); o2.connect(fl); fl.connect(gn).connect(this.master); o.start(); o2.start();
    return {
      setze(last, laut = .07) { const t = c.currentTime; o.frequency.setTargetAtTime(40 + last * 55, t, .1); o2.frequency.setTargetAtTime(20 + last * 27, t, .1); fl.frequency.setTargetAtTime(300 + last * 600, t, .1); gn.gain.setTargetAtTime(laut * (.5 + last * .5), t, .1); },
      stop() { const t = c.currentTime; gn.gain.setTargetAtTime(0, t, .08); setTimeout(() => { try { o.stop(); o2.stop(); } catch (e) {} }, 400); }
    };
  },
  brumm() {
    if (!this.ctx) return { setze() {}, stop() {} };
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain();
    s.buffer = this.rausch; s.loop = true; fl.type = 'bandpass'; fl.frequency.value = 300; fl.Q.value = 1.2; gn.gain.value = 0;
    s.connect(fl).connect(gn).connect(this.master); s.start();
    return { setze(v, f = 300) { const t = c.currentTime; gn.gain.setTargetAtTime(v, t, .1); fl.frequency.setTargetAtTime(f, t, .1); }, stop() { gn.gain.setTargetAtTime(0, c.currentTime, .08); setTimeout(() => { try { s.stop(); } catch (e) {} }, 400); } };
  }
};
try { Snd.an = localStorage.getItem('kalkwerk-ton') !== '0'; } catch (e) {}

/* ===================== Figuren & Porträts ===================== */
const NPC = {
  olaf:  { name: 'Olaf', kopf: 'Olaf · Meister im Leitstand', haut: '#e8b894', haar: '#9a9a9a', frisur: 'kurz', brille: true, shirt: '#0460ad' },
  anke:  { name: 'Anke', kopf: 'Anke · Sprengberechtigte', haut: '#f0c6a4', haar: '#c8792e', frisur: 'zopf', helm: '#ffffff', shirt: '#f59a1e' },
  bernd: { name: 'Bernd', kopf: 'Bernd · Abteilung Förderung', haut: '#d9a07a', haar: '#5a3a22', frisur: 'kurz', bart: 'voll', helm: '#ffd21f', shirt: '#f59a1e' },
  mia:   { name: 'Mia', kopf: 'Mia · Azubi Elektronikerin für Betriebstechnik', haut: '#f3cfb0', haar: '#2b1d14', frisur: 'zopf', helm: '#1a78c4', shirt: '#0460ad' },
  dirk:  { name: 'Dirk', kopf: 'Dirk · Ausbilder in der Lehrwerkstatt', haut: '#e2ad88', haar: '#6b6b6b', frisur: 'kurz', bart: 'schnurr', brille: true, kappe: '#0460ad', shirt: '#34506b' },
  aylin: { name: 'Aylin', kopf: 'Aylin · Chemielaborantin', haut: '#c98e68', haar: '#1a1210', frisur: 'lang', brille: true, shirt: '#ffffff' },
  kemal: { name: 'Kemal', kopf: 'Kemal · Schichtführer Verladung', haut: '#c58a62', haar: '#1e1612', frisur: 'kurz', bart: 'voll', helm: '#ffffff', shirt: '#f59a1e' },
  uwe:   { name: 'Uwe', kopf: 'Uwe · Fahrer', haut: '#e6b08c', haar: '#cfcfcf', frisur: 'glatze', bart: 'voll', kappe: '#e2453b', shirt: '#3c4a56' },
  du:    { name: 'Du', kopf: 'Du', haut: '#e9bb98', haar: '#6b4426', frisur: 'kurz', helm: '#ffffff', shirt: '#f59a1e' }
};
const portraitCache = {};
function portrait(id) {
  if (portraitCache[id]) return portraitCache[id];
  const n = NPC[id], c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const r = (a, b, cc, d, f) => { x.fillStyle = f; x.fillRect(a, b, cc - a + 1, d - b + 1); };
  r(0, 0, 31, 31, '#9fd3ea'); r(0, 22, 31, 31, '#8cc2dc');
  // Schultern
  r(4, 26, 27, 31, n.shirt); r(6, 25, 25, 25, n.shirt);
  if (n.shirt === '#f59a1e') { r(4, 28, 27, 28, '#e6e6e6'); r(4, 29, 27, 29, '#bdbdbd'); }
  if (n.shirt === '#ffffff') { r(14, 25, 17, 31, '#d8dde2'); }
  const sk = n.haut, skD = hell(sk, .86);
  r(13, 21, 18, 25, skD);
  for (let y = 6; y <= 22; y++) { const t = (y - 14) / 8.5, w = Math.round(7 * Math.sqrt(Math.max(0, 1 - t * t))); if (w > 0) r(16 - w, y, 15 + w, y, sk); }
  r(8, 12, 8, 16, skD); r(23, 12, 23, 16, skD);
  const hr = n.haar;
  if (n.frisur !== 'glatze') {
    for (let xx = 8; xx <= 23; xx++) r(xx, 5 + ((xx >> 1) & 1), xx, 8 + ((xx >> 1) & 1), hr);
    r(8, 8, 9, 13, hr); r(22, 8, 23, 13, hr);
  }
  if (n.frisur === 'lang') { r(6, 9, 8, 24, hr); r(23, 9, 25, 24, hr); }
  if (n.frisur === 'zopf') { r(23, 11, 25, 15, hr); r(24, 16, 26, 22, hell(hr, .85)); }
  // Augen
  r(12, 13, 13, 14, '#1d1d1b'); r(18, 13, 19, 14, '#1d1d1b');
  r(11, 11, 13, 11, hell(hr, .8)); r(18, 11, 20, 11, hell(hr, .8));
  if (n.brille) { const b = '#2c3140'; r(10, 12, 14, 12, b); r(10, 15, 14, 15, b); r(10, 12, 10, 15, b); r(14, 12, 14, 15, b); r(17, 12, 21, 12, b); r(17, 15, 21, 15, b); r(17, 12, 17, 15, b); r(21, 12, 21, 15, b); r(15, 13, 16, 13, b); }
  r(15, 15, 16, 17, skD);
  if (n.bart === 'voll') { for (let y = 17; y <= 22; y++) for (let xx = 9; xx <= 22; xx++) if ((xx + y) % 2 === 0 && Math.abs(xx - 15.5) < 7 - (y - 17) * .5) r(xx, y, xx, y, hell(hr, .9)); }
  if (n.bart === 'schnurr') r(12, 18, 19, 18, hell(hr, .9));
  r(14, 19, 17, 19, '#8a3b2e'); r(13, 18, 13, 18, '#8a3b2e'); r(18, 18, 18, 18, '#8a3b2e');
  if (n.helm) { r(8, 3, 23, 8, n.helm); r(10, 1, 21, 2, n.helm); r(6, 8, 25, 9, hell(n.helm, .8)); r(14, 1, 17, 8, hell(n.helm, 1.08)); }
  if (n.kappe) { r(9, 3, 22, 8, n.kappe); r(8, 8, 26, 9, hell(n.kappe, .75)); }
  return portraitCache[id] = c.toDataURL();
}

/* ===================== Oberfläche ===================== */
const UI = {
  root: null,
  init() {
    const hud = el('div', 'ui versteckt'); hud.id = 'hud';
    hud.innerHTML = `<div id="uhr" class="rahmen"><b>06:00</b><small>Abfahrt 14:00</small></div>
      <button id="zettel" class="rahmen" aria-label="Laufzettel">${Array.from({ length: 8 }, () => '<span></span>').join('')}</button>
      <button id="tonBtn" class="rahmen" aria-label="Ton an oder aus">♪</button><button id="menuBtn" class="rahmen" aria-label="Menü">☰</button>`;
    document.body.appendChild(hud);
    const kopf = el('div', 'ui rahmen versteckt'); kopf.id = 'kopf'; kopf.innerHTML = '<div><b></b><small></small></div><span id="kopfUhr">0:00</span>';
    document.body.appendChild(kopf);
    const an = el('div', 'ui versteckt'); an.id = 'an'; an.innerHTML = '<div class="an-kopf"><span>SO GEHT’S</span><span class="an-nr"></span></div><p></p><div class="hilfe versteckt"></div>';
    document.body.appendChild(an);
    const bl = el('div', 'ui versteckt'); bl.id = 'blase'; bl.innerHTML = '<img alt=""><div class="inh"><div class="kopfzeile"><div class="wer"></div><div class="dots"></div></div><div class="txt"></div><div class="zeitbar"><i></i></div><div class="fuss"><button class="knopf klein mehr" type="button">Mehr erfahren</button><button class="knopf klein weiter">Weiter<kbd class="nur-rechner">Enter</kbd></button></div></div>';
    document.body.appendChild(bl);
    const ak = el('div', 'ui'); ak.id = 'aktionen'; document.body.appendChild(ak);
    const pl = el('div', 'ui rahmen versteckt'); pl.id = 'plan'; document.body.appendChild(pl);
    const inof = el('div', 'inoffiziell', 'Inoffizieller Fan-Nachbau'); document.body.appendChild(inof);
    const dreh = el('div', '', 'Tipp: Handy quer halten, dann wird alles größer.'); dreh.id = 'drehen'; document.body.appendChild(dreh);
    $('#zettel').onclick = () => { Snd.klick(); Game.zettelZeigen(); };
    $('#tonBtn').onclick = () => { Snd.entsperren(); Snd.setzeAn(!Snd.an); UI.tonAnzeigen(); };
    $('#menuBtn').onclick = () => { Snd.klick(); Game.menue(); };
    bl.addEventListener('click', e => { if (UI.blaseWeiter) UI.blaseWeiter(); });
    this.tonAnzeigen();
  },
  tonAnzeigen() { $('#tonBtn').textContent = Snd.an ? '♪' : '×'; $('#tonBtn').style.color = Snd.an ? 'var(--cyan)' : 'var(--grau)'; },
  platzieren() {
    const an = $('#an'), bl = $('#blase'), ak = $('#aktionen'), kopf = $('#kopf');
    if (!an) return;
    const unten = L.y + L.h;
    const kopfH = kopf.classList.contains('versteckt') ? 56 : 104;
    document.documentElement.style.setProperty('--blaseTop', (L.hoch ? unten + 10 : kopfH + 6) + 'px');
    if (L.hoch) {
      an.style.top = (unten + 10) + 'px'; an.style.bottom = '';
      ak.style.bottom = 'calc(12px + var(--unten))';
      bl.style.bottom = 'calc(10px + var(--unten))'; bl.style.top = '';
    } else {
      an.style.top = (kopfH + 6) + 'px';
      ak.style.bottom = 'calc(14px + var(--unten))';
      bl.style.bottom = 'calc(12px + var(--unten))'; bl.style.top = '';
    }
  },
  zeigen(id, an = true) { const e = typeof id === 'string' ? $(id) : id; if (e) e.classList.toggle('versteckt', !an); },
  /* Sprechblase */
  blaseWeiter: null, blaseTimer: 0, tippTimer: 0,
  blockiert: false, nachher: null,
  sprich(npc, text, opt = {}) {
    const { warten = true, funk = false, fehler = false, dauer = 0, knopf = 'Weiter' } = opt;
    // Kurze Meldungen dürfen einen laufenden Dialog nicht abwürgen: sie kommen danach.
    if (!warten && this.blockiert) { this.nachher = [npc, text, opt]; return Promise.resolve(); }
    if (warten && this.blockiert && this.blaseAbbrechen) this.blaseAbbrechen();
    const bl = $('#blase'), n = NPC[npc] || NPC.olaf;
    clearInterval(this.tippTimer); clearTimeout(this.blaseTimer);
    bl.querySelector('img').src = portrait(npc);
    const titelZ = opt.titel || (Game.szene && Game.szene.name === 'station' && Station.def ? Station.def.titel : '');
    bl.querySelector('.wer').innerHTML = (titelZ ? `<span class="st">${esc(titelZ)}</span>` : '') + `<span class="rolle">${esc(n.kopf)}${funk ? ' · Funk' : ''}</span>`;
    const dz = bl.querySelector('.dots'); dz.innerHTML = opt.dots ? Array.from({ length: opt.dots[1] }, (_, k) => `<i class="${k < opt.dots[0] ? 'war' : k === opt.dots[0] ? 'jetzt' : ''}"></i>`).join('') : '';
    bl.querySelector('.fuss .weiter').firstChild.textContent = knopf;
    const auto = warten && !!opt.auto; bl.classList.toggle('auto', auto); bl.classList.remove('lang');
    const mehrB = bl.querySelector('.mehr'); mehrB.style.display = warten && opt.mehr ? '' : 'none';
    bl.classList.toggle('kurz', !warten); bl.classList.toggle('fehler', fehler); bl.classList.toggle('oben', warten && !L.flach); document.body.classList.toggle('dialog', warten);
    bl.classList.remove('versteckt');
    const txt = bl.querySelector('.txt'); let i = 0; txt.textContent = '';
    const voll = () => { clearInterval(this.tippTimer); txt.textContent = text; i = text.length; };
    this.tippTimer = setInterval(() => { i += 2; txt.textContent = text.slice(0, i); if (i % 6 === 0) Snd.ton(500 + Math.random() * 300, .02, 'square', .015); if (i >= text.length) voll(); }, 22);
    if (funk) Snd.zisch(.15);
    return new Promise(res => {
      const zu = () => {
        clearInterval(this.tippTimer); bl.classList.add('versteckt'); this.blaseWeiter = null; if (warten) document.body.classList.remove('dialog');
        if (warten) { this.blockiert = false; this.blaseAbbrechen = null; const n = this.nachher; this.nachher = null; if (n) setTimeout(() => { if (!this.blockiert) this.sprich(...n); }, 60); }
        res();
      };
      if (warten) {
        let autoT = 0; const zu2 = () => { clearTimeout(autoT); zu(); };
        this.blockiert = true; this.blaseAbbrechen = zu2;
        this.blaseWeiter = () => { if (i < text.length) { voll(); return; } Snd.klick(); zu2(); };
        if (auto) {
          const d = clamp(1 + text.length * .055, 2, 5) + text.length / 2 * .022;
          const bar = bl.querySelector('.zeitbar i'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = `zeitbar ${d}s linear forwards`;
          autoT = setTimeout(() => { if (!bl.classList.contains('lang')) zu2(); }, d * 1000);
        }
        mehrB.onclick = e => { e.stopPropagation(); clearTimeout(autoT); voll(); bl.classList.add('lang', 'auto-aus'); txt.textContent = opt.mehr; Snd.klick(); };
      } else {
        this.blaseWeiter = null;
        const d = dauer || clamp(text.length / 14, 2.6, 7);
        this.blaseTimer = setTimeout(zu, d * 1000);
      }
    });
  },
  blaseZu() { document.body.classList.remove('dialog'); clearInterval(this.tippTimer); clearTimeout(this.blaseTimer); $('#blase').classList.add('versteckt'); this.blaseWeiter = null; this.blockiert = false; this.nachher = null; const a = this.blaseAbbrechen; this.blaseAbbrechen = null; if (a) a(); },
  /* Anleitung */
  anHilfeT: 0,
  aufgabe(text, hilfe = null, nr = '') {
    const an = $('#an');
    if (!text) { an.classList.add('versteckt'); clearTimeout(this.anHilfeT); return; }
    an.querySelector('p').textContent = text; an.querySelector('.an-nr').textContent = nr;
    const h = an.querySelector('.hilfe'); h.classList.add('versteckt');
    clearTimeout(this.anHilfeT);
    if (hilfe) this.anHilfeT = setTimeout(() => { h.textContent = hilfe; h.classList.remove('versteckt'); Snd.tick(); }, 13000);
    an.classList.remove('versteckt', 'neu'); void an.offsetWidth; an.classList.add('neu');
    this.platzieren();
  },
  /* Aktionsknöpfe */
  knoepfe(liste) {
    const ak = $('#aktionen'); ak.innerHTML = ''; In.virt.clear();
    for (const k of liste || []) {
      const b = el('button', 'aktion ' + (k.cls || ''));
      b.innerHTML = esc(k.label) + (k.taste ? `<kbd class="nur-rechner">${esc(k.taste)}</kbd>` : '');
      b.dataset.key = k.key;
      const an = e => { e.preventDefault(); Snd.entsperren(); In.virt.add(k.key); In.hit.add(k.key); b.classList.add('an'); try { b.setPointerCapture(e.pointerId); } catch (x) {} };
      const aus = () => { if (In.virt.has(k.key)) { In.virt.delete(k.key); In.los.add(k.key); } b.classList.remove('an'); };
      b.addEventListener('pointerdown', an); b.addEventListener('pointerup', aus); b.addEventListener('pointercancel', aus); b.addEventListener('lostpointercapture', aus);
      b.addEventListener('contextmenu', e => e.preventDefault());
      ak.appendChild(b);
    }
  },
  knopfStatus(key, { aus, label } = {}) { const b = $(`#aktionen [data-key="${key}"]`); if (!b) return; if (aus != null) b.classList.toggle('aus', aus); if (label) b.firstChild.textContent = label; },
  /* Overlay-Fenster */
  fenster(html, { breit = false, unten = false, klasse = '' } = {}) {
    UI.fensterZu();
    const h = el('div', 'huelle' + (unten ? ' unten' : '')); h.id = 'huelle';
    const f = el('div', 'fenster rahmen ' + (breit ? 'breit ' : '') + klasse, html);
    h.appendChild(f); document.body.appendChild(h);
    const k = f.querySelector('.knopf'); if (k && !IST_TOUCH) setTimeout(() => k.focus({ preventScroll: true }), 50);
    return f;
  },
  fensterZu() { const h = $('#huelle'); if (h) h.remove(); },
  fensterOffen() { return !!$('#huelle'); },
  taste(k, e) {
    if (k === 'enter' && UI.blaseWeiter) { UI.blaseWeiter(); e.preventDefault(); return; }
    if (UI.fensterOffen() && /^[1-9]$/.test(k)) { const b = document.querySelector(`#huelle [data-i="${+k - 1}"]`); if (b) { b.click(); return; } }
    if (k === 'escape') { if (UI.fensterOffen() && Game.fensterEsc) Game.fensterEsc(); else if (Game.szene && Game.szene.name === 'station') Game.menue(); }
    if (Game.szene && Game.szene.taste) Game.szene.taste(k, e);
  }
};
