/* ---------- Prozedurale Texturen (Fels, Kies, Beton, Blech …) ---------- */
function zufall(seed) { let s = (seed >>> 0) || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function rauschFeld(seed, per) { // kachelbares Wertrauschen
  const r = zufall(seed * 7919 + 13), G = new Float32Array(per * per); for (let i = 0; i < G.length; i++) G[i] = r();
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = ((xi % per) + per) % per, b = ((yi % per) + per) % per, a1 = (a + 1) % per, b1 = (b + 1) % per;
    const v00 = G[b * per + a], v10 = G[b * per + a1], v01 = G[b1 * per + a], v11 = G[b1 * per + a1];
    return (v00 + (v10 - v00) * sx) * (1 - sy) + (v01 + (v11 - v01) * sx) * sy; };
}
function fbmGen(seed, per, okt = 5) { const F = []; for (let o = 0; o < okt; o++) F.push(rauschFeld(seed + o * 101, per << o)); return (x, y) => { let v = 0, a = .5, s = 0; for (let o = 0; o < okt; o++) { v += F[o](x * (1 << o), y * (1 << o)) * a; s += a; a *= .5; } return v / s; }; }
function leinwand(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
const clamp = (v, a = 0, b = 255) => v < a ? a : v > b ? b : v;
function pixelTextur(w, h, fn) { const c = leinwand(w, h), x = c.getContext('2d'), d = x.createImageData(c.width, c.height), p = d.data; let k = 0;
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const f = fn(i, j); p[k++] = clamp(f[0]); p[k++] = clamp(f[1]); p[k++] = clamp(f[2]); p[k++] = f[3] == null ? 255 : clamp(f[3]); } x.putImageData(d, 0, 0); return c; }
const TEX = {};
function texturen(R) {
  const key = R.id; if (TEX[key]) return TEX[key]; const T = {}, [fr, fg, fb] = R.fels, [br, bg, bb] = R.boden;
  const N = fbmGen(11, 8, 5), N2 = fbmGen(23, 32, 3), N3 = fbmGen(37, 4, 4);
  T.kies = pixelTextur(128, 128, (i, j) => { const n = N(i / 16, j / 16), s = N2(i / 4, j / 4), k = (s > .62 ? 30 : s < .35 ? -34 : 0) + (n - .5) * 50; return [fr * .82 + k, fg * .8 + k, fb * .78 + k]; });
  T.fels = pixelTextur(128, 128, (i, j) => { const n = N(i / 32, j / 16), s = N2(i / 6, j / 3), sch = Math.sin(j * .32 + n * 8) * 12; const k = (n - .5) * 70 + (s - .5) * 26 + sch; return [fr + k, fg + k * .97, fb + k * .9]; });
  T.gras = pixelTextur(128, 128, (i, j) => { const n = N(i / 16, j / 16), s = N2(i / 2, j / 6); const k = (n - .5) * 60 + (s - .5) * 50; return [br * .8 + k * .6, bg * .9 + k, bb * .7 + k * .4]; });
  T.beton = pixelTextur(128, 128, (i, j) => { const n = N(i / 32, j / 32), s = N2(i / 2, j / 2), f = N3(i / 32, j / 32); const k = (n - .5) * 30 + (s - .5) * 14 - (f > .66 ? 18 : 0); return [182 + k, 180 + k, 174 + k]; });
  T.blech = pixelTextur(64, 64, (i, j) => { const n = N(i / 8, j / 64), w = Math.sin(i / 64 * Math.PI * 2 * 8) * 22; const k = w + (n - .5) * 24; return [150 + k, 160 + k, 168 + k]; });
  T.rost = pixelTextur(128, 128, (i, j) => { const n = N(i / 16, j / 16), s = N2(i / 3, j / 3); const a = n > .58 ? (n - .58) * 500 * s : 0; return [130 + s * 40, 70 + s * 20, 30, a]; });
  T.asphalt = pixelTextur(64, 64, (i, j) => { const s = N2(i / 2, j / 2), n = N(i / 8, j / 8); const k = (s - .5) * 30 + (n - .5) * 20; return [62 + k, 62 + k, 66 + k]; });
  T.wasser = pixelTextur(128, 64, (i, j) => { const n = N(i / 32, j / 4); const k = (n - .5) * 50; return [60 + k, 120 + k, 150 + k]; });
  T.staub = pixelTextur(64, 64, (i, j) => { const dx = i - 32, dy = j - 32, d = Math.sqrt(dx * dx + dy * dy) / 32, n = N(i / 8, j / 8); const a = Math.max(0, 1 - d) ** 1.6 * (150 + n * 105); return [fr * .95, fg * .93, fb * .9, a]; });
  T.rauch = pixelTextur(64, 64, (i, j) => { const dx = i - 32, dy = j - 32, d = Math.sqrt(dx * dx + dy * dy) / 32, n = N(i / 8, j / 8); const a = Math.max(0, 1 - d) ** 1.4 * (120 + n * 135); return [236, 236, 238, a]; });
  T.ctx = null; TEX[key] = T; return T;
}
// Felswand mit Schichtung und Licht von oben links (Relief-Schattierung)
function felswand(w, h, R, seed = 1, dunkel = 0) {
  const N = fbmGen(seed, 4, 6), N2 = fbmGen(seed + 9, 16, 3), sx = 4 / w, [fr, fg, fb] = R.fels;
  return pixelTextur(w, h, (i, j) => {
    const x = i * sx, y = j * sx * 1.6, n = N(x, y), nx = N(x + .02, y), ny = N(x, y + .02), bump = (n - nx) * 26 + (n - ny) * 34;
    const sch = Math.sin(j / h * 22 + n * 9) * .5 + .5, riss = N2(x * 2, y * .5) > .74 ? -30 : 0, fein = (N2(x * 6, y * 6) - .5) * 26;
    const l = .78 + bump * .9 + sch * .14 - dunkel + (j / h) * -.12; const k = riss + fein;
    return [fr * l + k, fg * l + k * .95, fb * l + k * .9];
  });
}
// Hilfen für Formen
function zylinder(g, x, y, w, h, farbe, hell = 1) {
  const gr = g.createLinearGradient(x, 0, x + w, 0); const [r, gg, b] = farbe;
  const f = (k) => `rgb(${clamp(r * k * hell)},${clamp(gg * k * hell)},${clamp(b * k * hell)})`;
  gr.addColorStop(0, f(.45)); gr.addColorStop(.25, f(1.05)); gr.addColorStop(.4, f(1.2)); gr.addColorStop(.75, f(.8)); gr.addColorStop(1, f(.4)); g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function quader(g, x, y, w, h, farbe, tiefe = 0) {
  const [r, gg, b] = farbe, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgb(${r * 1.08},${gg * 1.08},${b * 1.08})`); gr.addColorStop(1, `rgb(${r * .8},${gg * .8},${b * .8})`);
  g.fillStyle = gr; g.fillRect(x, y, w, h); if (tiefe) { g.fillStyle = `rgb(${r * .6},${gg * .6},${b * .6})`; g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w + tiefe, y - tiefe * .6); g.lineTo(x + w + tiefe, y + h - tiefe * .6); g.lineTo(x + w, y + h); g.fill();
    g.fillStyle = `rgb(${clamp(r * 1.2)},${clamp(gg * 1.2)},${clamp(b * 1.2)})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + tiefe, y - tiefe * .6); g.lineTo(x + w + tiefe, y - tiefe * .6); g.lineTo(x + w, y); g.fill(); }
}
let MSKALA = .4;
function muster(g, tex, x, y, w, h, alpha = 1, op, sk = MSKALA) { g.save(); g.globalAlpha = alpha; if (op) g.globalCompositeOperation = op; const p = g.createPattern(tex, 'repeat'); try { p.setTransform(new DOMMatrix().scale(sk)); } catch (e) {} g.fillStyle = p; g.fillRect(x, y, w, h); g.restore(); }
function schatten(g, x, y, rx, ry, a = .35) { const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, 7); g.fill(); g.restore(); }
function halde(g, x, y, w, h, T, farbe) { // Schüttkegel
  g.save(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * .42, y - h * 1.05, x + w * .5, y - h); g.quadraticCurveTo(x + w * .58, y - h * 1.05, x + w, y); g.closePath(); g.clip();
  muster(g, T.kies, x, y - h, w, h); if (farbe) { g.fillStyle = farbe; g.globalCompositeOperation = 'multiply'; g.fillRect(x, y - h, w, h); g.globalCompositeOperation = 'source-over'; }
  const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = gr; g.fillRect(x, y - h, w, h); g.restore();
}
function baeume(g, x0, x1, y, n, seed, dunkel = 1, groesse = 1) {
  const r = zufall(seed); for (let k = 0; k < n; k++) { const x = x0 + r() * (x1 - x0), s = (6 + r() * 9) * groesse, yy = y + r() * 4;
    const gr = g.createRadialGradient(x - s * .3, yy - s * 1.2, 1, x, yy - s, s * 1.3); gr.addColorStop(0, `rgb(${70 * dunkel},${118 * dunkel},${58 * dunkel})`); gr.addColorStop(1, `rgb(${24 * dunkel},${54 * dunkel},${30 * dunkel})`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, yy - s, s * .75, s * 1.05, 0, 0, 7); g.fill(); }
}
function himmel(g, w, h, R, nacht = 0) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, R.himmel[0]); gr.addColorStop(1, R.himmel[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
function wolken(g, w, h, seed, t = 0) { const r = zufall(seed); g.save(); for (let k = 0; k < 6; k++) { const x = ((r() * w * 1.4 + t * (4 + r() * 4)) % (w * 1.4)) - w * .2, y = r() * h * .6 + 4, s = 14 + r() * 22;
  for (let q = 0; q < 5; q++) { const gx = x + (q - 2) * s * .55, gy = y + Math.sin(q * 2.1) * s * .2, gr = g.createRadialGradient(gx, gy, 0, gx, gy, s * .7); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(gx - s, gy - s, s * 2, s * 2); } } g.restore(); }
function huegel(g, w, y, h, farbe, seed, zack = .5) { const r = zufall(seed); g.fillStyle = farbe; g.beginPath(); g.moveTo(0, y + h); let yy = y + r() * h * .5; for (let x = 0; x <= w + 10; x += 10) { yy += (r() - .5) * h * zack; yy = Math.max(y, Math.min(y + h * .8, yy)); g.lineTo(x, yy); } g.lineTo(w, y + h); g.closePath(); g.fill(); }
