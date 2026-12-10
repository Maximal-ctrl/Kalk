/* ===================== 3D-Werkskarte Hahnstätten =====================
   Nach Luftbildern abgezeichnet: Koordinaten in Bildpixeln (2360×1640),
   umgerechnet in Welt-Einheiten. Gelände als Höhenraster mit flachen Zellen. */
const KARTE = (() => {
  const S = 4.5, OX = 1180, OZ = 820;
  const w = (px, py) => [(px - OX) / S, (py - OZ) / S];
  const poly = l => l.map(([a, b]) => w(a, b));
  const linie = l => l.map(([a, b]) => w(a, b));
  const BRUCH = poly([[770, 330], [860, 240], [1300, 240], [1440, 330], [1520, 430], [1540, 560], [1500, 700], [1480, 900], [1430, 1000], [1200, 1040], [960, 1020], [870, 900], [810, 720], [780, 500]]);
  const SOHLE = poly([[980, 600], [1100, 520], [1260, 540], [1300, 700], [1280, 860], [1050, 880], [990, 760]]);
  const WERK = poly([[1500, 420], [1640, 470], [1760, 690], [1730, 900], [1710, 1010], [1560, 1030], [1450, 990], [1470, 700]]);
  const SEE_S = poly([[1060, 1160], [1180, 1160], [1200, 1250], [1180, 1420], [1120, 1460], [1060, 1400]]);
  const SEE_W = poly([[1470, 900], [1530, 900], [1550, 960], [1520, 1010], [1475, 985]]);
  const WALD = [
    poly([[900, 1040], [1700, 1030], [1900, 1090], [2060, 1300], [1800, 1320], [1350, 1300], [1220, 1480], [1200, 1640], [880, 1640], [860, 1300]]),
    poly([[1760, 760], [1900, 820], [2100, 1050], [2120, 1300], [2060, 1300], [1900, 1090], [1760, 960]]),
    poly([[700, 300], [760, 300], [780, 1640], [720, 1640]]),
    poly([[1450, 260], [1560, 300], [1700, 480], [1660, 520], [1540, 380]]),
    poly([[1600, 40], [1720, 60], [1760, 200], [1640, 230]])
  ];
  const SOLAR = poly([[1350, 1330], [1500, 1310], [1760, 1330], [1800, 1640], [1330, 1640]]);
  const DORF = poly([[140, 40], [520, 40], [520, 230], [140, 230]]);
  const STRASSEN = [
    { p: linie([[-20, 300], [400, 200], [700, 190], [900, 196], [1250, 210], [1400, 255], [1520, 360], [1620, 500], [1720, 680], [1800, 760], [2000, 860], [2380, 1000]]), b: 4, f: '#55585c' },
    { p: linie([[720, 190], [740, 700], [760, 1100], [775, 1660]]), b: 3, f: '#5d6064' },
    { p: linie([[2380, 650], [2100, 520], [1900, 420], [1700, 300], [1620, 120], [1600, -20]]), b: 2.4, f: '#8a8680' },
    { p: linie([[2200, 1100], [2000, 1180], [1850, 1350], [1780, 1660]]), b: 3, f: '#55585c' }
  ];
  const PISTEN = [
    linie([[760, 360], [790, 700], [820, 960], [900, 1140], [1150, 1190], [1500, 1150], [1720, 1050], [1760, 900]]),
    linie([[1000, 1170], [1050, 1430], [1100, 1500]]),
    linie([[1200, 1250], [1230, 1450], [1300, 1640]]),
    linie([[1500, 1150], [1600, 1100], [1700, 1000]])
  ];
  // Felder links (Flickenteppich) und rechts
  const FELDER = [];
  const fcol = ['#c9c34a', '#2f5a24', '#476f2c', '#a89670', '#d9d36a', '#38612a', '#8f7d5a'];
  let n = 0;
  for (let fx = 0; fx < 700; fx += 120) for (let fy = 240; fy < 1640; fy += 160 + (fx % 3) * 40) { FELDER.push({ r: poly([[fx + 6, fy + 6], [fx + 114, fy + 10], [fx + 112, fy + 150 + (fx % 3) * 40], [fx + 4, fy + 150 + (fx % 3) * 40]]), f: fcol[(n++ * 3) % fcol.length] }); }
  for (const [x0, y0, x1, y1, f] of [[1000, 0, 1360, 200, '#c9c34a'], [700, 0, 1000, 180, '#3a6a2c'], [1800, 0, 2360, 400, '#4f7f34'], [1900, 400, 2360, 700, '#3f6a2a'], [2100, 700, 2360, 1000, '#5a8a3c'], [1880, 1350, 2360, 1640, '#6f9a3c'], [1600, 1300, 1880, 1640, '#c9c34a']]) FELDER.push({ r: poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), f });
  // Gebäude: [px, py, breite, tiefe (px), höhe (Welt), winkel°, farbe, dach]
  const HAEUSER = [
    [795, 250, 110, 55, 9, -5, '#e9ebec', '#f4f5f6'],
    [1440, 340, 60, 30, 7, 35, '#c9cdd1', '#dfe2e5'], [1480, 380, 50, 30, 6, 35, '#c9cdd1', '#dfe2e5'], [1290, 420, 30, 20, 5, 25, '#9aa0a6', '#b5bbc0'],
    [1600, 560, 70, 220, 26, -28, '#dcdcd6', '#eeeeea'], [1660, 640, 60, 180, 32, -28, '#e6e6e0', '#f2f2ee'], [1560, 720, 50, 140, 20, -28, '#d6d6d0', '#e9e9e4'],
    [1630, 820, 90, 70, 18, -28, '#d9d9d3', '#ececE8'], [1700, 780, 50, 120, 14, -28, '#cfcfca', '#e3e3de'], [1540, 640, 40, 60, 40, -28, '#e6e6e0', '#f4f4f0'],
    [1630, 960, 120, 75, 12, -12, '#a8a29a', '#8e8880'], [1520, 1010, 70, 30, 8, -12, '#c9c4bc', '#b8b2aa'],
    [1730, 540, 30, 110, 12, -28, '#9aa0aa', '#7a808a'], [1790, 450, 30, 120, 12, -30, '#9aa0aa', '#7a808a'],
    [1820, 740, 90, 18, 4, -22, '#7a808a', '#5a606a'], [1900, 780, 90, 18, 4, -22, '#7a808a', '#5a606a'], [1990, 820, 90, 18, 4, -22, '#7a808a', '#5a606a'],
    [2150, 1380, 60, 40, 14, -40, '#d6d6d0', '#e9e9e4'], [2250, 1500, 40, 80, 10, -40, '#d6d6d0', '#e9e9e4']
  ];
  const SILOS = [[1650, 700, 14, 46], [1680, 720, 10, 40], [1610, 640, 12, 50], [1700, 600, 8, 34], [1590, 880, 12, 30], [1660, 900, 9, 26]];
  const BAND = [linie([[1720, 980], [1960, 1240], [2150, 1450], [2360, 1620]])];

  function drin(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
  function abstLinie(l, x, z) { let b = 1e9; for (let i = 0; i < l.length - 1; i++) { const [ax, az] = l[i], [bx, bz] = l[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); b = Math.min(b, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return b; }
  const abstRand = (p, x, z) => abstLinie([...p, p[0]], x, z);
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

  function hoehe(x, z) {
    if (drin(BRUCH, x, z)) {
      const d = abstRand(BRUCH, x, z);
      if (drin(SOHLE, x, z)) return -64 - hash(Math.floor(x / 9), Math.floor(z / 9)) * 3;
      return -Math.min(60, Math.floor(d / 6.5) * 7.5);
    }
    if (drin(SEE_S, x, z) || drin(SEE_W, x, z)) return -2;
    return hash(Math.floor(x / 12), Math.floor(z / 12)) * 1.2;
  }
  function farbe(x, z, h) {
    const r = hash(Math.floor(x / 3), Math.floor(z / 3));
    if (drin(BRUCH, x, z)) {
      if (drin(SOHLE, x, z)) return r > .8 ? '#9fae8a' : r > .5 ? '#b9b8a8' : '#c8c6ba';
      const d = abstRand(BRUCH, x, z), m = d % 6.5;
      if (m < 1.6) return '#8e8b84';
      if (m < 3.6) return r > .85 ? '#d0ccc2' : '#eceae4';
      return r > .7 ? '#c9c5bb' : '#dcd9d1';
    }
    for (const s of STRASSEN) if (abstLinie(s.p, x, z) < s.b) return s.f;
    for (const p of PISTEN) if (abstLinie(p, x, z) < 3.2) return r > .8 ? '#d8d5cd' : '#ecebe6';
    if (drin(SEE_S, x, z)) return r > .6 ? '#a8e4ee' : '#8fd8e6';
    if (drin(SEE_W, x, z)) return r > .5 ? '#3fc0c8' : '#30a8b4';
    if (drin(WERK, x, z)) return r > .7 ? '#b9bcbf' : '#cfd1d3';
    if (drin(SOLAR, x, z)) return r > .5 ? '#7f9a54' : '#6c8a44';
    for (const wd of WALD) if (drin(wd, x, z)) return r > .6 ? '#2f5a26' : '#3b6a2e';
    if (drin(DORF, x, z)) return r > .6 ? '#8a8a80' : '#6f8a4a';
    for (const f of FELDER) if (drin(f.r, x, z)) return r > .85 ? D3.hell2(f.f, .9) : f.f;
    return r > .7 ? '#557f36' : '#4c7430';
  }

  function bauen() {
    const wurzel = new D3.Knoten();
    const b = new D3.Bau('oben'), Z = 3;
    const x0 = -262, x1 = 262, z0 = -186, z1 = 186;
    const nx = Math.ceil((x1 - x0) / Z), nz = Math.ceil((z1 - z0) / Z);
    const H = [];
    for (let j = 0; j <= nz; j++) { H[j] = []; for (let i = 0; i <= nx; i++) H[j][i] = hoehe(x0 + i * Z + Z / 2, z0 + j * Z + Z / 2); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * Z, z = z0 + j * Z, h = H[j][i], c = farbe(x + Z / 2, z + Z / 2, h);
      b.flaeche([x, h, z + Z], [x + Z, h, z + Z], [x + Z, h, z], [x, h, z], c, [0, 1, 0]);
      // Seitenwände zu tieferen Nachbarn (Terrassenkanten)
      if (i < nx - 1 && H[j][i + 1] < h - .3) b.flaeche([x + Z, h, z], [x + Z, h, z + Z], [x + Z, H[j][i + 1], z + Z], [x + Z, H[j][i + 1], z], '#9a968c', [1, 0, 0]);
      if (i > 0 && H[j][i - 1] < h - .3) b.flaeche([x, h, z + Z], [x, h, z], [x, H[j][i - 1], z], [x, H[j][i - 1], z + Z], '#a29e94', [-1, 0, 0]);
      if (j < nz - 1 && H[j + 1][i] < h - .3) b.flaeche([x, h, z + Z], [x, H[j + 1][i], z + Z], [x + Z, H[j + 1][i], z + Z], [x + Z, h, z + Z], '#b0aca2', [0, 0, 1]);
      if (j > 0 && H[j - 1][i] < h - .3) b.flaeche([x + Z, h, z], [x + Z, H[j - 1][i], z], [x, H[j - 1][i], z], [x, h, z], '#7e7a72', [0, 0, -1]);
    }
    const boden = D3.knoten(b); boden.schatten = true; wurzel.dazu(boden);
    // Gebäude & Anlagen
    const g2 = new D3.Bau('oben');
    for (const [px, py, bw, bt, h, wg, wand, dach] of HAEUSER) {
      const [cx, cz] = w(px, py), a = wg * Math.PI / 180, hw = bw / S / 2, ht = bt / S / 2, ca = Math.cos(a), sa = Math.sin(a);
      const ecke = (u, v) => [cx + u * ca - v * sa, cz + u * sa + v * ca];
      const p = [ecke(-hw, -ht), ecke(hw, -ht), ecke(hw, ht), ecke(-hw, ht)];
      const gh = hoehe(cx, cz);
      g2.prisma(p, gh, gh + h, wand, 'xz', { hinten: dach, vorne: dach, mantel: wand });
    }
    for (const [px, py, r, h] of SILOS) { const [cx, cz] = w(px, py); g2.zylinder(cx, 0, cz, r / S * 2.2, h, 'y', '#e9e9e4', 10); g2.zylinder(cx, h, cz, r / S * 2.2 + .5, 1.5, 'y', '#c9c9c4', 10); }
    for (const l of BAND) for (let i = 0; i < l.length - 1; i++) Modelle.streifenOben(g2, l[i][0], l[i][1], 6 + i, l[i + 1][0], l[i + 1][1], 6 + i, 2, 1.2, '#8a9a8a');
    // Bäume
    for (let x = x0; x < x1; x += 5.5) for (let z = z0; z < z1; z += 5.5) {
      const jx = x + (hash(x, z) - .5) * 4, jz = z + (hash(z, x) - .5) * 4;
      if (!WALD.some(wd => drin(wd, jx, jz)) || drin(BRUCH, jx, jz)) continue;
      const s = 1 + hash(jx, jz) * .9, hc = hash(jz, jx), c = hc > .66 ? '#2f6a2a' : hc > .33 ? '#3f7a30' : '#4a8838';
      g2.zylinder(jx, hoehe(jx, jz), jz, 2.6 * s, 4.5 * s, 'y', c, 5, .4);
    }
    // Solarfelder
    for (let x = -60; x < 140; x += 5) for (let z = 110; z < 186; z += 7) { if (!drin(SOLAR, x, z) || hash(x, z) < .12) continue; g2.flaeche([x, .6, z + 2.4], [x + 4.4, .6, z + 2.4], [x + 4.4, 2.2, z], [x, 2.2, z], '#2c3442', [0, .8, .6]); }
    // Dorf
    for (let i = 0; i < 26; i++) { const [cx, cz] = w(160 + (i * 137) % 340, 60 + (i * 71) % 160); g2.quader(cx - 2.5, 0, cz - 2, cx + 2.5, 4, cz + 2, '#e9e4da', { oben: i % 3 ? '#8a4a3a' : '#5a5f66' }); }
    wurzel.dazu(D3.knoten(g2));
    return wurzel;
  }
  // Stationen auf der Karte (Bildpixel)
  const ORTE = { sprengen: [1060, 330], bagger: [1150, 700], skw: [1380, 560], band: [1470, 600], werkstatt: [1540, 470], labor: [1730, 560], leitstand: [1640, 700], verladung: [1640, 950], waage: [1760, 690] };
  const ORTE_W = {}; for (const k in ORTE) { const [x, z] = w(...ORTE[k]); ORTE_W[k] = [x, hoehe(x, z), z]; }
  // Draufsicht als Pixel-Plan für die Werksplan-Karte (Ausschnitt Laybruch + Werk)
  let planCache = null;
  function planBild() {
    if (planCache) return planCache;
    const [x0, z0] = w(700, 170), [x1, z1] = w(1840, 1180), B = Math.round(x1 - x0), Hh = Math.round(z1 - z0);
    const c = document.createElement('canvas'); c.width = B; c.height = Hh; const g2 = c.getContext('2d');
    for (let j = 0; j < Hh; j++) for (let i = 0; i < B; i++) {
      const x = x0 + i + .5, z = z0 + j + .5, h = hoehe(x, z), f = farbe(x, z, h);
      const dh = hoehe(x + 1.5, z + 1.5) - h;
      g2.fillStyle = dh < -2 ? D3.hell2(f, .72) : dh > 2 ? D3.hell2(f, 1.08) : f; g2.fillRect(i, j, 1, 1);
    }
    for (const [px, py, bw, bt, hh, wg, wand, dach] of HAEUSER) {
      const [cx, cz] = w(px, py), a = wg * Math.PI / 180, hw = bw / S / 2, ht = bt / S / 2, ca = Math.cos(a), sa = Math.sin(a);
      const ecke = (u, v) => [cx + u * ca - v * sa - x0, cz + u * sa + v * ca - z0];
      const p = [ecke(-hw, -ht), ecke(hw, -ht), ecke(hw, ht), ecke(-hw, ht)];
      const sch = Math.min(6, hh * .25);
      g2.fillStyle = 'rgba(0,0,0,.35)'; g2.beginPath(); p.forEach(([a2, b2], k) => k ? g2.lineTo(a2 + sch, b2 + sch) : g2.moveTo(a2 + sch, b2 + sch)); g2.fill();
      g2.fillStyle = dach; g2.beginPath(); p.forEach(([a2, b2], k) => k ? g2.lineTo(a2, b2) : g2.moveTo(a2, b2)); g2.fill();
      g2.strokeStyle = D3.hell2(dach, .7); g2.lineWidth = 1; g2.stroke();
    }
    for (const [px, py, r] of SILOS) { const [cx, cz] = w(px, py); g2.fillStyle = 'rgba(0,0,0,.35)'; g2.beginPath(); g2.arc(cx - x0 + 3, cz - z0 + 3, r / S * 2.2, 0, 7); g2.fill(); g2.fillStyle = '#f2f2ee'; g2.beginPath(); g2.arc(cx - x0, cz - z0, r / S * 2.2, 0, 7); g2.fill(); g2.strokeStyle = '#9aa0a6'; g2.stroke(); }
    // Bäume als Pixeltupfer
    for (let i = 0; i < B; i += 3) for (let j = 0; j < Hh; j += 3) { const x = x0 + i, z = z0 + j; if (WALD.some(wd => drin(wd, x, z)) && !drin(BRUCH, x, z) && hash(x, z) > .35) { g2.fillStyle = hash(z, x) > .5 ? '#2a5a26' : '#4a8838'; g2.fillRect(i + (hash(x, z) * 2 | 0), j, 2, 2); } }
    const orte = {}; for (const k in ORTE) { const [x, z] = w(...ORTE[k]); orte[k] = [(x - x0) / B, (z - z0) / Hh]; }
    return planCache = { url: c.toDataURL(), b: B, h: Hh, orte };
  }
  let wurzel = null;
  const kam = D3.kamera('persp', { fov: 34, auge: [10, 215, 215], ziel: [40, -30, -15], muster: 1.3, nebel: .0009, nebelF: [.66, .8, .9], amb: .6, licht: [.55, -1, -.35], radius: 300, far: 3000 });
  return {
    get wurzel() { return wurzel || (wurzel = bauen()); }, kam, ORTE_W, planBild,
    bruchMitte: (() => { const [x, z] = w(1120, 650); return [x, -40, z]; })()
  };
})();
