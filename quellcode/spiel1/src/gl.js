/* ===================== Mini-3D-Engine (WebGL2) =====================
   Schräge Parallelprojektion: Die Ebene z=0 (Seitenansicht) bzw. y=0 (Draufsicht)
   liegt deckungsgleich auf den 2D-Bühnenkoordinaten. Dadurch passen Klicks und
   2D-Beschriftungen ohne Umrechnung zu den 3D-Objekten. */
const D3 = (() => {
  const cnv = document.createElement('canvas'); cnv.width = W; cnv.height = H;
  let gl = null;
  try { gl = cnv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: false }); } catch (e) {}
  const ok = !!gl;
  const VS = `#version 300 es
  in vec3 aP; in vec3 aN; in vec3 aC;
  uniform mat4 uM, uV, uL; uniform mat3 uNM;
  out vec3 vC; out vec3 vN; out vec4 vL; out vec3 vW;
  void main(){ vec4 w = uM*vec4(aP,1.0); vC=aC; vN=normalize(uNM*aN); vL=uL*w; vW=w.xyz; gl_Position=uV*w; }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vC; in vec3 vN; in vec4 vL; in vec3 vW;
  uniform vec3 uLD; uniform vec3 uAuge; uniform float uMuster; uniform float uOrtho; uniform vec3 uBlick; uniform vec3 uTint; uniform sampler2DShadow uS; uniform float uAmb; uniform float uSchatten; uniform vec3 uAmbF; uniform vec3 uNebelF; uniform float uNebel;
  out vec4 o;
  void main(){
    vec3 n = normalize(vN); vec3 bl = uOrtho > 0.5 ? uBlick : (vW - uAuge); if(dot(n, bl) > 0.0) n = -n;
    float d = max(dot(n, -uLD), 0.0);
    float t = d > 0.62 ? 1.0 : d > 0.28 ? 0.66 : d > 0.05 ? 0.38 : 0.0;
    float s = 1.0;
    vec2 fp = floor(mod(gl_FragCoord.xy, 4.0));
    float by = (fp.x == 0.0 ? (fp.y == 0.0 ? 0.0 : fp.y == 1.0 ? 12.0 : fp.y == 2.0 ? 3.0 : 15.0) : fp.x == 1.0 ? (fp.y == 0.0 ? 8.0 : fp.y == 1.0 ? 4.0 : fp.y == 2.0 ? 11.0 : 7.0) : fp.x == 2.0 ? (fp.y == 0.0 ? 2.0 : fp.y == 1.0 ? 14.0 : fp.y == 2.0 ? 1.0 : 13.0) : (fp.y == 0.0 ? 10.0 : fp.y == 1.0 ? 6.0 : fp.y == 2.0 ? 9.0 : 5.0)) / 16.0 + 0.03;
    if (uSchatten > 0.5) { vec3 lp = vL.xyz/vL.w*0.5+0.5; if (lp.x>0.0&&lp.x<1.0&&lp.y>0.0&&lp.y<1.0&&lp.z<1.0) {
      float px = 1.0/1024.0; float sum = 0.0;
      sum += texture(uS, vec3(lp.xy + vec2(-px, -px), lp.z-0.0025)); sum += texture(uS, vec3(lp.xy + vec2(px, -px), lp.z-0.0025));
      sum += texture(uS, vec3(lp.xy + vec2(-px, px), lp.z-0.0025)); sum += texture(uS, vec3(lp.xy + vec2(px, px), lp.z-0.0025));
      s = step(by, sum * 0.25); } }
    vec3 farbe = vC;
    if (uMuster > 0.0) {
      vec3 zelle = floor(vW / uMuster);
      float h1 = fract(sin(dot(zelle, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      vec3 grob = floor(vW / (uMuster * 4.0));
      float h2 = fract(sin(dot(grob, vec3(39.346, 11.135, 83.155))) * 24634.6345);
      farbe *= 0.93 + h1 * 0.1 + (h2 > 0.72 ? -0.07 : 0.0);
    }
    vec3 c = farbe*uTint*(uAmb*uAmbF + (1.12-uAmb)*t*mix(0.32,1.0,s));
    if (uNebel > 0.0) { float f = 1.0 - exp(-max(0.0, length(vW - uAuge) - 160.0) * uNebel); f = clamp(floor(f * 5.0 + by) / 5.0, 0.0, 0.85); c = mix(c, uNebelF, f); }
    o = vec4(c, 1.0);
  }`;
  const VSD = `#version 300 es
  in vec3 aP; uniform mat4 uM, uL; void main(){ gl_Position = uL*uM*vec4(aP,1.0); }`;
  const FSD = `#version 300 es
  precision mediump float; out vec4 o; void main(){ o=vec4(1.0); }`;
  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aN'); gl.bindAttribLocation(p, 2, 'aC');
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  let PH, PD, schattenTex, schattenFB; const SM = 1024;
  let laeuft = ok;
  if (ok) {
    try {
      PH = prog(VS, FS); PD = prog(VSD, FSD);
      schattenTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, schattenTex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      schattenFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, schattenFB);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, schattenTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    } catch (e) { console.warn('3D aus:', e); laeuft = false; }
  }
  /* ---------- Mathe ---------- */
  const M = {
    ident() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
    trs(p, r, s) {
      const [cx, cy, cz] = [Math.cos(r[0]), Math.cos(r[1]), Math.cos(r[2])], [sx, sy, sz] = [Math.sin(r[0]), Math.sin(r[1]), Math.sin(r[2])];
      // R = Rz * Ry * Rx
      const m00 = cz * cy, m01 = cz * sy * sx - sz * cx, m02 = cz * sy * cx + sz * sx;
      const m10 = sz * cy, m11 = sz * sy * sx + cz * cx, m12 = sz * sy * cx - cz * sx;
      const m20 = -sy, m21 = cy * sx, m22 = cy * cx;
      return [m00 * s[0], m10 * s[0], m20 * s[0], 0, m01 * s[1], m11 * s[1], m21 * s[1], 0, m02 * s[2], m12 * s[2], m22 * s[2], 0, p[0], p[1], p[2], 1];
    },
    normal(m) { // inverse-transpose der 3x3
      const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g2 = m[2], h = m[6], i = m[10];
      const A = e * i - f * h, B = -(d * i - f * g2), C = d * h - e * g2, det = a * A + b * B + c * C || 1;
      return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g2) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g2) / det, (a * e - b * d) / det];
    },
    persp(fov, asp, n, f) { const t = 1 / Math.tan(fov * Math.PI / 360); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
    look(e, z, up = [0, 1, 0]) { const f = norm([z[0] - e[0], z[1] - e[1], z[2] - e[2]]), s2 = norm(kreuz(f, up)), u = kreuz(s2, f); return [s2[0], u[0], -f[0], 0, s2[1], u[1], -f[1], 0, s2[2], u[2], -f[2], 0, -dot(s2, e), -dot(u, e), dot(f, e), 1]; },
    lookOrtho(ziel, richt, halb, tief) {
      const f = norm(richt), up = Math.abs(f[1]) > .9 ? [0, 0, 1] : [0, 1, 0];
      const s = norm(kreuz(f, up)), u = kreuz(s, f);
      const e = [ziel[0] - f[0] * tief, ziel[1] - f[1] * tief, ziel[2] - f[2] * tief];
      const v = [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, e), -dot(u, e), dot(f, e), 1];
      const n = 1, fa = tief * 2;
      const p = [1 / halb, 0, 0, 0, 0, 1 / halb, 0, 0, 0, 0, -2 / (fa - n), 0, 0, 0, -(fa + n) / (fa - n), 1];
      return M.mul(p, v);
    }
  };
  function kreuz(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function rgb(h) { if (Array.isArray(h)) return h; const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  /* ---------- Bausatz ---------- */
  class Bau {
    constructor(modus = 'seite') { this.p = []; this.n = []; this.c = []; this.modus = modus; }
    flaeche(a, b, c2, d, farbe, nn) {
      const col = rgb(farbe);
      const n = nn || norm(kreuz([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]));
      for (const q of [a, b, c2, a, c2, d]) { this.p.push(...q); this.n.push(...n); this.c.push(...col); }
      return this;
    }
    drei(a, b, c2, farbe) { const col = rgb(farbe), n = norm(kreuz([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]])); for (const q of [a, b, c2]) { this.p.push(...q); this.n.push(...n); this.c.push(...col); } return this; }
    // Quader. farbe = Grundfarbe; f = {oben, unten, vorne, hinten, seite}
    quader(x0, y0, z0, x1, y1, z1, farbe, f = {}) {
      if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
      const s = this.modus === 'seite';
      // Seite: y zeigt nach unten, -z zum Betrachter. Oben: y nach oben, +z zum Betrachter.
      const fy0 = s ? (f.oben || farbe) : (f.unten || hell2(farbe, .7)), fy1 = s ? (f.unten || hell2(farbe, .7)) : (f.oben || farbe);
      const fz0 = s ? (f.vorne || farbe) : (f.hinten || farbe), fz1 = s ? (f.hinten || farbe) : (f.vorne || farbe);
      const fx = f.seite || farbe;
      const P = (x, y, z) => [x, y, z];
      this.flaeche(P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), fz0, [0, 0, -1]);
      this.flaeche(P(x1, y0, z1), P(x0, y0, z1), P(x0, y1, z1), P(x1, y1, z1), fz1, [0, 0, 1]);
      this.flaeche(P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x0, y0, z0), fy0, [0, -1, 0]);
      this.flaeche(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), fy1, [0, 1, 0]);
      this.flaeche(P(x0, y0, z1), P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), fx, [-1, 0, 0]);
      this.flaeche(P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), fx, [1, 0, 0]);
      return this;
    }
    // Zylinder entlang Achse ('x','y','z') ab Mittelpunkt c, Länge l
    zylinder(cx, cy, cz, r, l, achse, farbe, seg = 8, r2 = null, deckel = true) {
      r2 = r2 == null ? r : r2;
      const pt = (w, rr, t) => { const a = Math.cos(w) * rr, b = Math.sin(w) * rr; return achse === 'x' ? [cx + t, cy + a, cz + b] : achse === 'y' ? [cx + a, cy + t, cz + b] : [cx + a, cy + b, cz + t]; };
      const nv = w => { const a = Math.cos(w), b = Math.sin(w); return achse === 'x' ? [0, a, b] : achse === 'y' ? [a, 0, b] : [a, b, 0]; };
      const dk = hell2(farbe, 1.1);
      for (let i = 0; i < seg; i++) {
        const w0 = i / seg * Math.PI * 2 + Math.PI / seg, w1 = (i + 1) / seg * Math.PI * 2 + Math.PI / seg, wm = (w0 + w1) / 2;
        this.flaeche(pt(w0, r, 0), pt(w1, r, 0), pt(w1, r2, l), pt(w0, r2, l), farbe, nv(wm));
        if (deckel) { const m0 = pt(0, 0, 0), m1 = pt(0, 0, l); this.drei(m0, pt(w1, r, 0), pt(w0, r, 0), dk); if (r2 > 0) this.drei(m1, pt(w0, r2, l), pt(w1, r2, l), dk); }
      }
      return this;
    }
    kugel(cx, cy, cz, r, farbe, seg = 6) {
      for (let i = 0; i < seg; i++) for (let j = 0; j < seg; j++) {
        const t0 = i / seg * Math.PI, t1 = (i + 1) / seg * Math.PI, p0 = j / seg * Math.PI * 2, p1 = (j + 1) / seg * Math.PI * 2;
        const v = (t, p) => [cx + r * Math.sin(t) * Math.cos(p), cy + r * Math.cos(t), cz + r * Math.sin(t) * Math.sin(p)];
        const tm = (t0 + t1) / 2, pm = (p0 + p1) / 2;
        this.flaeche(v(t0, p0), v(t0, p1), v(t1, p1), v(t1, p0), farbe, [Math.sin(tm) * Math.cos(pm), Math.cos(tm), Math.sin(tm) * Math.sin(pm)]);
      }
      return this;
    }
    // Polygon (2D-Punkte in der Ebene) entlang der Tiefe extrudieren. ebene 'xy' → z0..z1, 'xz' → y0..y1
    prisma(pts, t0, t1, farbe, ebene = 'xy', f = {}) {
      const P3 = (p, t) => ebene === 'xy' ? [p[0], p[1], t] : [p[0], t, p[1]];
      const tri = ohr(pts);
      const vorn = f.vorne || farbe, hinten = f.hinten || hell2(farbe, .9);
      for (const [a, b, c2] of tri) { this.drei(P3(pts[a], t0), P3(pts[b], t0), P3(pts[c2], t0), vorn); this.drei(P3(pts[a], t1), P3(pts[c2], t1), P3(pts[b], t1), hinten); }
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; this.flaeche(P3(a, t0), P3(b, t0), P3(b, t1), P3(a, t1), f.mantel || farbe); }
      return this;
    }
    leer() { return this.p.length === 0; }
    bauen() {
      if (!laeuft) return null;
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      for (const [i, arr] of [[0, this.p], [1, this.n], [2, this.c]]) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); }
      gl.bindVertexArray(null);
      return { vao, n: this.p.length / 3 };
    }
  }
  function hell2(h, f) { const c = rgb(h); return [Math.min(1, c[0] * f), Math.min(1, c[1] * f), Math.min(1, c[2] * f)]; }
  function ohr(pts) { // Ear-Clipping
    const n = pts.length, idx = [...Array(n).keys()], out = [];
    let flaeche2 = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; flaeche2 += a[0] * b[1] - b[0] * a[1]; }
    const sgn = flaeche2 > 0 ? 1 : -1;
    const konvex = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sgn > 0;
    const drin = (p, a, b, c) => { const d1 = (p[0] - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (p[1] - b[1]), d2 = (p[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (p[1] - c[1]), d3 = (p[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (p[1] - a[1]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
    let sicher = 0;
    while (idx.length > 3 && sicher++ < 500) {
      let ok2 = false;
      for (let i = 0; i < idx.length; i++) {
        const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
        if (!konvex(pts[ia], pts[ib], pts[ic])) continue;
        if (idx.some(j => j !== ia && j !== ib && j !== ic && drin(pts[j], pts[ia], pts[ib], pts[ic]))) continue;
        out.push([ia, ib, ic]); idx.splice(i, 1); ok2 = true; break;
      }
      if (!ok2) break;
    }
    if (idx.length >= 3) for (let i = 1; i < idx.length - 1; i++) out.push([idx[0], idx[i], idx[i + 1]]);
    return out;
  }

  /* ---------- Knoten ---------- */
  class Knoten {
    constructor(mesh = null, name = '') { this.mesh = mesh; this.name = name; this.pos = [0, 0, 0]; this.rot = [0, 0, 0]; this.skal = [1, 1, 1]; this.kinder = []; this.sichtbar = true; this.tint = null; this.schatten = true; }
    dazu(...k) { for (const x of k) if (x) this.kinder.push(x); return this; }
    setze(x, y, z) { this.pos = [x, y, z]; return this; }
  }
  const knoten = (bau, name) => new Knoten(bau && !bau.leer() ? bau.bauen() : null, name);

  /* ---------- Kamera ---------- */
  // Seite: sx = x + kx*z, sy = y - ky*z. Oben: sx = x + kx*h, sy = z - ky*h (Welt: x, h=y nach oben, z)
  function kamera(modus = 'seite', o = {}) {
    const k = { modus, kx: o.kx ?? (modus === 'seite' ? .42 : .12), ky: o.ky ?? (modus === 'seite' ? .3 : .9), x: 0, y: 0, tmin: o.tmin ?? -1500, tmax: o.tmax ?? 1500, licht: o.licht, mitte: o.mitte, radius: o.radius ?? 330, amb: o.amb ?? .5, ambF: o.ambF, auge: o.auge || [0, 100, 100], ziel: o.ziel || [0, 0, 0], fov: o.fov ?? 28, near: o.near ?? 2, far: o.far ?? 2500, muster: o.muster ?? 1.8, nebel: o.nebel ?? 0, nebelF: o.nebelF || [.75, .86, .93] };
    return k;
  }
  function viewMatrix(k) {
    if (k.modus === 'persp') { k._vp = M.mul(M.persp(k.fov, W / H, k.near, k.far), M.look(k.auge, k.ziel)); return k._vp; }
    const A = k.modus === 'seite' ? [1, 0, k.kx] : [1, k.kx, 0];
    const B = k.modus === 'seite' ? [0, 1, -k.ky] : [0, -k.ky, 1];
    const v = kreuz(A, B), vl = Math.hypot(...v);
    const D = [v[0] / vl, v[1] / vl, v[2] / vl]; k._blick = D;
    const sx = 2 / W, sy = -2 / H, sz = 2 / (k.tmax - k.tmin);
    // Spaltenweise (column-major)
    return [A[0] * sx, B[0] * sy, D[0] * sz, 0, A[1] * sx, B[1] * sy, D[1] * sz, 0, A[2] * sx, B[2] * sy, D[2] * sz, 0, -k.x * sx - 1, -k.y * sy + 1, -k.tmin * sz - 1, 1];
  }
  function sammeln(n, eltern, liste) {
    if (!n.sichtbar) return;
    const m = M.mul(eltern, M.trs(n.pos, n.rot, n.skal));
    if (n.mesh) liste.push({ m, mesh: n.mesh, tint: n.tint, schatten: n.schatten });
    for (const c of n.kinder) sammeln(c, m, liste);
  }
  function render(wurzel, k) {
    if (!laeuft || !wurzel) return false;
    const liste = []; sammeln(wurzel, M.ident(), liste);
    const ld = norm(k.licht || (k.modus === 'seite' ? [.55, .9, .7] : [.5, -1, -.55]));
    const mitte = k.mitte || (k.modus === 'persp' ? k.ziel : k.modus === 'seite' ? [k.x + W / 2, k.y + H / 2, 40] : [k.x + W / 2, 0, k.y + H / 2]);
    const L = M.lookOrtho(mitte, ld, k.radius, 900);
    // Schattenpass
    gl.bindFramebuffer(gl.FRAMEBUFFER, schattenFB); gl.viewport(0, 0, SM, SM);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PD.p); gl.uniformMatrix4fv(PD.u.uL, false, L);
    for (const e of liste) { if (!e.schatten) continue; gl.uniformMatrix4fv(PD.u.uM, false, e.m); gl.bindVertexArray(e.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, e.mesh.n); }
    // Hauptpass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PH.p);
    gl.uniformMatrix4fv(PH.u.uV, false, viewMatrix(k)); gl.uniformMatrix4fv(PH.u.uL, false, L);
    gl.uniform3fv(PH.u.uLD, ld); gl.uniform3fv(PH.u.uBlick, k._blick || [0, 0, 1]); gl.uniform1f(PH.u.uOrtho, k.modus === 'persp' ? 0 : 1); gl.uniform3fv(PH.u.uAuge, k.auge); gl.uniform1f(PH.u.uMuster, k.muster || 0); gl.uniform1f(PH.u.uNebel, k.modus === 'persp' ? (k.nebel || 0) : 0); gl.uniform3fv(PH.u.uNebelF, k.nebelF || [.75, .86, .93]); gl.uniform1f(PH.u.uAmb, k.amb); gl.uniform3fv(PH.u.uAmbF, k.ambF || [.78, .84, 1]); gl.uniform1f(PH.u.uSchatten, api.schatten ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, schattenTex); gl.uniform1i(PH.u.uS, 0);
    for (const e of liste) {
      gl.uniformMatrix4fv(PH.u.uM, false, e.m); gl.uniformMatrix3fv(PH.u.uNM, false, M.normal(e.m));
      gl.uniform3fv(PH.u.uTint, e.tint || [1, 1, 1]);
      gl.bindVertexArray(e.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, e.mesh.n);
    }
    gl.bindVertexArray(null);
    return true;
  }
  // Weltpunkt → Bühnenpunkt
  function projiziere(k, x, y, z) {
    if (k.modus === 'persp') { const m = k._vp || viewMatrix(k); const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw <= .01) return [-999, -999, false]; return [(cx / cw + 1) / 2 * W, (1 - cy / cw) / 2 * H, true]; }
    return k.modus === 'seite' ? [x + k.kx * z - k.x, y - k.ky * z - k.y] : [x + k.kx * y - k.x, z - k.ky * y - k.y]; }
  const api = { schatten: true, ok: laeuft, get laeuft() { return laeuft; }, canvas: cnv, Bau, Knoten, knoten, kamera, render, projiziere, rgb, hell2,
    ausschalten() { laeuft = false; } };
  return api;
})();

/* Hilfen für typische Bauteile (Pixel-Look) */
const Bauteile = {
  // Figur in Seitenansicht, Füße bei (0,0,0), y nach unten
  figurSeite(b, x, y, z, { helm = '#ffffff', weste = '#f59a1e', hose = '#33475b', haut = '#e9bb98' } = {}) {
    b.quader(x - 2.5, y - 6, z - 1.5, x - .5, y, z + 1.5, hose); b.quader(x + .5, y - 6, z - 1.5, x + 2.5, y, z + 1.5, hose);
    b.quader(x - 3.5, y - 13, z - 2, x + 3.5, y - 6, z + 2, weste, { vorne: weste });
    b.quader(x - 3.5, y - 10.5, z - 2.1, x + 3.5, y - 9.5, z + 2.1, '#e6e6e6');
    b.quader(x - 2.5, y - 17, z - 2, x + 2.5, y - 13, z + 2, haut);
    b.quader(x - 3, y - 19, z - 2.5, x + 3, y - 16.5, z + 2.5, helm);
    return b;
  },
  figurOben(b, x, z, { helm = '#ffd21f', weste = '#f59a1e' } = {}) {
    b.quader(x - 2.5, 0, z - 1.5, x + 2.5, 6, z + 1.5, '#33475b'); b.quader(x - 3, 6, z - 2, x + 3, 12, z + 2, weste); b.quader(x - 2.5, 12, z - 2, x + 2.5, 15, z + 2, helm);
    return b;
  },
  baumOben(b, x, z, s = 1) { b.zylinder(x, 0, z, 1.2 * s, 5 * s, 'y', '#5a3a22', 5); b.zylinder(x, 4 * s, z, 5 * s, 9 * s, 'y', '#3f6e2a', 6, 0); b.zylinder(x, 8 * s, z, 3.6 * s, 7 * s, 'y', '#4f8434', 6, 0); return b; }
};
