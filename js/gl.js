/* NEON RUN – WebGL2 renderer: instancirane mreže, odsjaj puta, bloom, završna obrada */
'use strict';
(function (N) {
  const R = N.R = {};
  let ptex, pcur = null, gl, cv, prog = {}, meshes = {}, hdr = false, atlas, rt = {}, W = 0, H = 0;
  const FL = 20; // broj float-ova po instanci

  R.QUALITY = {
    low: { dpr: 1, msaa: 0, mirror: 0, levels: 3, parts: .4, ab: 0, blur: 0, view: 105, det: 0 },
    medium: { dpr: 1.5, msaa: 0, mirror: 1, levels: 4, parts: .75, ab: 1, blur: 0, view: 135, det: 1 },
    high: { dpr: 2, msaa: 4, mirror: 1, levels: 5, parts: 1, ab: 1, blur: 1, view: 165, det: 2 }
  };
  R.q = R.QUALITY.medium; R.scale = 1;

  /* ── Mreže ── */
  function geo() {
    const G = {};
    const mk = f => { const p = [], n = [], u = [], x = []; f((a, b, c) => { p.push(...a); n.push(...b); u.push(...(c || [0, 0])); return p.length / 3 - 1; }, (...t) => x.push(...t)); return { p, n, u, x }; };
    const faces = [[[0, 0, -1], [1, 0, 0], [0, 1, 0]], [[0, 0, 1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]]];
    const cube = (gr, f) => mk((v, t) => faces.forEach(([nn, a, b]) => { const s = gr.length, id = []; gr.forEach(j => gr.forEach(i => { const P = [0, 1, 2].map(k => nn[k] * .5 + a[k] * i + b[k] * j), q = f(P, nn); id.push(v(q[0], q[1], [i + .5, j + .5])); })); for (let j = 0; j < s - 1; j++) for (let i = 0; i < s - 1; i++) { const k = j * s + i; t(id[k], id[k + s], id[k + 1], id[k + 1], id[k + s], id[k + s + 1]); } }));
    G.box = cube([-.5, .5], (P, n) => [P, n]);
    const r = .17, c = .5 - r; G.rbox = cube([-.5, -.43, -c, c, .43, .5], P => { const I = P.map(q => N.clamp(q, -c, c)), d = P.map((q, i) => q - I[i]), l = Math.hypot(...d) || 1, n = d.map(q => q / l); return [I.map((q, i) => q + n[i] * r), n]; });
    const lathe = (pts, seg) => mk((v, t) => { const s = pts.length; for (let i = 0; i <= seg; i++) { const a = i / seg * 6.28318, ca = Math.cos(a), sa = Math.sin(a); pts.forEach(([y, rr, ny, nr]) => v([ca * rr, y, sa * rr], [ca * nr, ny, sa * nr], [i / seg, y + .5])); } for (let i = 0; i < seg; i++) for (let j = 0; j < s - 1; j++) { const k = i * s + j; t(k, k + 1, k + s, k + s, k + 1, k + s + 1); } });
    const sp = []; for (let i = 0; i <= 10; i++) { const a = -1.5708 + i / 10 * 3.14159; sp.push([Math.sin(a) * .5, Math.cos(a) * .5, Math.sin(a), Math.cos(a)]); } G.sphere = lathe(sp, 16);
    G.cyl = lathe([[-.5, 0, -1, 0], [-.5, .5, -1, 0], [-.5, .5, 0, 1], [.5, .5, 0, 1], [.5, .5, 1, 0], [.5, 0, 1, 0]], 14);
    G.cone = lathe([[-.5, 0, -1, 0], [-.5, .5, -1, 0], [-.5, .5, .45, .9], [.5, 0, .45, .9]], 12);
    G.torus = mk((v, t) => { const A = 28, B = 8, rr = .045; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const a = i / A * 6.28318, b = j / B * 6.28318, cx = Math.cos(b), q = .5 - rr + cx * rr; v([Math.cos(a) * q, Math.sin(a) * q, Math.sin(b) * rr], [Math.cos(a) * cx, Math.sin(a) * cx, Math.sin(b)], [i / A, j / B]); } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const k = i * (B + 1) + j; t(k, k + B + 1, k + 1, k + 1, k + B + 1, k + B + 2); } });
    const flat = tris => mk((v, t) => tris.forEach(([a, b, c]) => { const e = b.map((q, i) => q - a[i]), f = c.map((q, i) => q - a[i]); let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const m = [0, 1, 2].map(i => (a[i] + b[i] + c[i]) / 3); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { n = n.map(q => -q);[b, c] = [c, b]; } const l = Math.hypot(...n) || 1; n = n.map(q => q / l); t(v(a, n, [0, 0]), v(b, n, [1, 0]), v(c, n, [.5, 1])); }));
    const o = [[.5, 0, 0], [0, 0, .5], [-.5, 0, 0], [0, 0, -.5]], T = [0, .5, 0], Bt = [0, -.5, 0]; G.octa = flat(o.flatMap((a, i) => [[a, o[(i + 1) % 4], T], [a, o[(i + 1) % 4], Bt]]));
    const s = [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5]], P = [0, .5, 0]; G.pyr = flat(s.map((a, i) => [a, s[(i + 1) % 4], P]).concat([[s[0], s[1], s[2]], [s[0], s[2], s[3]]]));
    const f1 = [[-.5, -.5, -.5], [.5, -.5, -.5], [0, .5, -.5]], f2 = f1.map(q => [q[0], q[1], .5]); G.prism = flat([f1, f2, ...[0, 1, 2].flatMap(i => { const j = (i + 1) % 3; return [[f1[i], f1[j], f2[j]], [f1[i], f2[j], f2[i]]]; })]);
    G.quad = mk((v, t) => { const n = [0, 0, -1]; const a = v([-.5, -.5, 0], n, [0, 0]), b = v([.5, -.5, 0], n, [1, 0]), c2 = v([.5, .5, 0], n, [1, 1]), d = v([-.5, .5, 0], n, [0, 1]); t(a, d, b, b, d, c2); });
    G.floor = mk((v, t) => { const n = [0, 1, 0]; const S2 = 8; for (let i = 0; i <= S2; i++) { v([-.5, 0, i / S2 - .5], n, [0, i / S2]); v([.5, 0, i / S2 - .5], n, [1, i / S2]); } for (let i = 0; i < S2; i++) { const k = i * 2; t(k, k + 2, k + 1, k + 1, k + 2, k + 3); } });
    // dugačke mreže podeljene po dužini: prate krivinu staze
    G.lbox = mk((v, t) => { const S3 = 8, F = [[[1, 0, 0], .5, -.5, .5, .5], [[-1, 0, 0], -.5, .5, -.5, -.5], [[0, 1, 0], -.5, .5, .5, .5], [[0, -1, 0], .5, -.5, -.5, -.5]]; F.forEach(([n, x0, y0, x1, y1]) => { for (let i = 0; i <= S3; i++) { const z = i / S3 - .5; v([x0, y0, z], n, [0, i / S3]); const q = v([x1, y1, z], n, [1, i / S3]) - 1; if (i) t(q - 2, q, q - 1, q - 1, q, q + 1); } }); for (const z of [-.5, .5]) { const n = [0, 0, z * 2], a = v([-.5, -.5, z], n, [0, 0]), b = v([.5, -.5, z], n, [1, 0]), c2 = v([.5, .5, z], n, [1, 1]), d = v([-.5, .5, z], n, [0, 1]); t(a, d, b, b, d, c2); } });
    G.pipe = mk((v, t) => { const A = 8, B = 6; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * 6.28318, c2 = Math.cos(a), s2 = Math.sin(a); v([c2 * .5, s2 * .5, j / B - .5], [c2, s2, 0], [i / A, j / B]); } for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; t(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } });
    G.vault = mk((v, t) => { const A = 14, B = 5; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * 3.14159, c2 = Math.cos(a), s2 = Math.sin(a); v([c2 * .5, s2 * .5, j / B - .5], [-c2, -s2, 0], [i / A, j / B]); } for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; t(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } }); // unutrašnjost tunela
    return G;
  }

  function compile(name, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Šejder ' + name + ': ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Program ' + name + ': ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    prog[name] = { p, u };
  }

  /* Dve grupe instanci: op = neprovidno, ad = sabirna svetlost (redosled nije bitan) */
  class Batch {
    constructor(mesh) { this.mesh = mesh; this.f = new Float32Array(FL * 64); this.n = 0; this.cap = 0; this.vao = null; }
    room(k) { const need = (this.n + k) * FL; if (need > this.f.length) { const g = new Float32Array(Math.max(need, this.f.length * 2)); g.set(this.f); this.f = g; } }
  }
  const mkSet = () => { const s = {}; Object.keys(meshes).forEach(k => { s[k] = new Batch(k); }); return s; };

  function build() {
    hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    const S = N.SHADERS; prog = {};
    compile('op', S.VS, S.OPAQUE); compile('ad', S.VS, S.ADD); compile('road', S.ROADV, S.ROADF); compile('sten', S.ROADV, S.STEN); compile('sky', S.FSQ, S.SKY); compile('down', S.FSQ, S.DOWN); compile('up', S.FSQ, S.UP); compile('comp', S.FSQ, S.COMP);
    const G = geo(); meshes = {};
    Object.entries(G).forEach(([k, g]) => {
      const n = g.p.length / 3, v = new Float32Array(n * 8); for (let i = 0; i < n; i++) { v.set(g.p.slice(i * 3, i * 3 + 3), i * 8); v.set(g.n.slice(i * 3, i * 3 + 3), i * 8 + 3); v.set(g.u.slice(i * 2, i * 2 + 2), i * 8 + 6); }
      // ujednači orijentaciju trouglova prema normalama
      for (let i = 0; i < g.x.length; i += 3) { const [a, b, c] = g.x.slice(i, i + 3).map(q => g.p.slice(q * 3, q * 3 + 3)), e = b.map((q, j) => q - a[j]), f = c.map((q, j) => q - a[j]), nn = g.n.slice(g.x[i] * 3, g.x[i] * 3 + 3); if ((e[1] * f[2] - e[2] * f[1]) * nn[0] + (e[2] * f[0] - e[0] * f[2]) * nn[1] + (e[0] * f[1] - e[1] * f[0]) * nn[2] < 0) { const t = g.x[i + 1]; g.x[i + 1] = g.x[i + 2]; g.x[i + 2] = t; } }
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      const ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.x), gl.STATIC_DRAW);
      meshes[k] = { vb, ib, count: g.x.length };
    });
    R.op = mkSet(); R.ad = mkSet(); R.sop = mkSet(); R.sad = mkSet(); R.road = { floor: new Batch('floor') };
    R.flat = N.Path.buffer(); new N.Path().fill(0, R.flat); R.path = R.path || R.flat;
    R.empty = gl.createVertexArray(); gl.bindVertexArray(null);
    makeAtlas(); rt = {}; W = 0;
  }

  /* Atlas ikona, kana natpisa i reklama – iscrtava se u hodu, bez spoljnih slika */
  function makeAtlas() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 2048); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineCap = x.lineJoin = 'round';
    const at = (t, f) => { x.save(); x.beginPath(); x.rect((t % 8) * 128, Math.floor(t / 8) * 128, 128, 128); x.clip(); x.translate((t % 8) * 128 + 64, Math.floor(t / 8) * 128 + 64); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 9; f(); x.restore(); };
    const path = (pts, close = true, fill = false) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (close) x.closePath(); fill ? x.fill() : x.stroke(); };
    const text = (s, f) => { x.font = f; x.fillText(s, 0, 4); };
    at(0, () => { x.beginPath(); x.moveTo(0, -44); x.lineTo(36, -30); x.quadraticCurveTo(38, 22, 0, 46); x.quadraticCurveTo(-38, 22, -36, -30); x.closePath(); x.stroke(); });
    at(1, () => { x.beginPath(); x.arc(0, 0, 40, 0, 7); x.stroke(); path([[0, -22], [0, 2], [16, 12]], false); });
    at(2, () => text('×2', '900 68px Arial'));
    at(3, () => { x.lineWidth = 20; x.beginPath(); x.moveTo(-28, -34); x.lineTo(-28, 6); x.arc(0, 6, 28, Math.PI, 0, true); x.lineTo(28, -34); x.stroke(); x.fillStyle = '#000'; x.fillRect(-42, -24, 84, 7); });
    at(4, () => path([[12, -46], [-26, 8], [-2, 8], [-12, 46], [28, -10], [4, -10]], true, true));
    at(5, () => { for (const [a, b] of [[-18, -18], [20, -4], [-8, 26]]) { x.beginPath(); x.arc(a, b, 17, 0, 7); x.stroke(); } });
    at(6, () => { for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.lineWidth = 7; path([[0, 0], [0, -44]], false); path([[-12, -36], [0, -24], [12, -36]], false); x.restore(); } });
    at(7, () => { text('+2', '900 62px Arial'); });
    at(8, () => { path([[-36, 14], [0, -18], [36, 14]], false); path([[-36, 40], [0, 8], [36, 40]], false); });
    at(9, () => { path([[-36, -14], [0, 18], [36, -14]], false); path([[-36, -40], [0, -8], [36, -40]], false); });
    at(10, () => { path([[-30, -30], [30, 30]], false); path([[30, -30], [-30, 30]], false); });
    at(11, () => { x.beginPath(); x.arc(0, 4, 36, 0, 7); x.stroke(); path([[0, -14], [0, 4], [14, 4]], false); path([[-10, -46], [10, -46]], false); });
    at(12, () => { x.strokeRect(-24, -32, 48, 72); path([[-10, -44], [10, -44]], false); x.fillRect(-14, -6, 28, 36); });
    at(13, () => { x.beginPath(); x.arc(0, 0, 38, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 16, 0, 7); x.fill(); });
    at(14, () => path([[0, -42], [34, -10], [0, 44], [-34, -10]]));
    at(15, () => { x.beginPath(); x.arc(0, 0, 40, 0, 7); x.stroke(); path([[-12, 18], [-12, -18], [12, 18], [12, -18]], false); });
    [...'ネオン走夜光桜電東速未来酒寿龍星'].forEach((k, i) => at(16 + i, () => { x.shadowColor = '#fff'; x.shadowBlur = 10; text(k, '700 96px "Yu Gothic","Hiragino Sans","Noto Sans CJK JP",sans-serif'); }));
    ['NEON', 'RUN', 'SPEED', '2157', 'HELIOS', 'CYBER', 'SYNTH', 'OPEN', 'RAMEN', 'BAR', 'HOTEL', 'DREAM', 'KAFANA', 'ARCADE', 'NO SIGNAL', 'EXIT', 'METRO', 'DANGER', 'LAVA', 'POLAR', 'SAKURA', 'GRID 01', 'ZONA 7', 'O2', 'VULKAN', '−71°C', 'SECTOR', 'BIOLAB', 'TAXI', 'KLUB', 'DOK 4', 'ERROR'].forEach((s, i) => {
      const t = i < 16 ? 32 + i * 2 : 80 + (i - 16) * 2, X = (t % 8) * 128, Y = Math.floor(t / 8) * 128; x.save(); x.translate(X, Y); x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(6, 10, 244, 108); x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(12, 16, 232, 96); x.fillStyle = '#fff'; let fs = 74; do { x.font = `900 ${fs--}px Oxanium,"Arial Black",Arial`; } while (x.measureText(s).width > 208); x.fillText(s, 128, 68); x.restore();
    });
    for (let i = 0; i < 6; i++) at(64 + i, () => { x.lineWidth = 6; x.strokeRect(-46, -46, 92, 92); text(String(i + 1), '900 84px Arial'); });
    at(70, () => { for (const q of [-26, 6, 38]) path([[q - 14, -34], [q + 14, 0], [q - 14, 34]], false); });
    at(71, () => { for (const q of [-38, -6, 26]) path([[q + 14, -34], [q - 14, 0], [q + 14, 34]], false); });
    at(72, () => { x.fillRect(-30, -6, 60, 48); x.beginPath(); x.arc(0, -8, 20, Math.PI, 0); x.stroke(); x.fillStyle = '#000'; x.fillRect(-5, 8, 10, 20); });
    at(73, () => { x.strokeRect(-34, -26, 68, 56); x.fillRect(-20, -10, 12, 14); x.fillRect(8, -10, 12, 14); path([[0, -28], [0, -46]], false); path([[-16, 18], [16, 18]], false); });
    at(74, () => { path([[-28, 46], [-28, -44]], false); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) if ((a + b) % 2 === 0) x.fillRect(-24 + a * 15, -44 + b * 15, 15, 15); });
    at(75, () => { x.lineWidth = 13; path([[-34, 2], [-8, 28], [36, -26]], false); });
    at(76, () => { path([[0, -46], [46, 36], [-46, 36]]); x.fillRect(-5, -16, 10, 28); x.fillRect(-5, 18, 10, 10); });
    at(77, () => { x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); for (let a = 0; a < 3; a++) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 48, a * 2.094 - .5, a * 2.094 + .5); x.closePath(); x.fill(); } });
    at(78, () => { x.font = '900 112px Arial'; x.fillText('?', 0, 6); });
    at(79, () => path([[0, -46], [44, 34], [-44, 34]], true, false));
    /* moći sa staze (112–120) i oznake grana L / D (121, 122) */
    at(112, () => { x.beginPath(); x.ellipse(-20, 0, 14, 38, 0, 0, 7); x.stroke(); path([[2, 0], [42, 0]], false); path([[26, -18], [44, 0], [26, 18]], false); });
    at(113, () => { x.beginPath(); x.arc(0, 0, 44, 0, 7); x.lineWidth = 6; x.stroke(); path([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i * .6283 - 1.571, r = i % 2 ? 13 : 32; return [Math.cos(a) * r, Math.sin(a) * r]; }), true, true); });
    at(114, () => { path([[16, -48], [-28, 6], [-4, 6], [-16, 48], [30, -12], [6, -12]], true, true); });
    at(115, () => { x.beginPath(); x.arc(0, 0, 24, 0, 7); x.fill(); for (let i = 0; i < 8; i++) { const a = i * .7854; path([[Math.cos(a) * 24, Math.sin(a) * 24], [Math.cos(a) * 44, Math.sin(a) * 44]], false); } x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); });
    at(116, () => { x.lineWidth = 7; path([[0, -46], [38, -22], [38, 22], [0, 46], [-38, 22], [-38, -22]]); for (let i = 0; i < 3; i++) { const a = i * 1.0472 + .5236; path([[Math.cos(a) * 28, Math.sin(a) * 28], [-Math.cos(a) * 28, -Math.sin(a) * 28]], false); } });
    at(117, () => { x.beginPath(); x.arc(0, 0, 42, 0, 7); x.stroke(); x.lineWidth = 7; path([[0, -24], [20, -14], [18, 10], [0, 26], [-18, 10], [-20, -14]]); });
    at(118, () => { x.fillRect(-44, -34, 58, 14); x.fillRect(-20, -12, 62, 14); x.fillRect(-40, 10, 44, 14); x.fillRect(-10, 32, 50, 10); x.fillRect(26, -34, 14, 14); x.fillRect(-44, -10, 12, 10); });
    at(119, () => { path([[-40, -16], [34, -16]], false); path([[18, -34], [38, -16], [18, 2]], false); path([[40, 20], [-34, 20]], false); path([[-18, 2], [-38, 20], [-18, 38]], false); });
    at(120, () => { path([[-2, -30], [-40, 0], [-2, 30]], true, true); path([[40, -30], [2, 0], [40, 30]], true, true); });
    at(121, () => text('L', '900 104px Arial')); at(122, () => text('D', '900 104px Arial'));
    ptex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ptex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, NN, 9); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); pcur = null;
    atlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  R.init = canvas => {
    cv = canvas; gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', desynchronized: false });
    if (!gl) return false;
    R.gl = gl; build();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); R.lost = true; console.warn('[gl] kontekst izgubljen, čekam povratak'); });
    cv.addEventListener('webglcontextrestored', () => { build(); R.lost = false; N.emit('glRestored'); });
    return true;
  };

  /* ── Mete za iscrtavanje ── */
  function tex(w, h, f) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (f) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; }
  const fbo = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
  function free(o) { if (!o) return;[o.tex, ...(o.lv || []).map(l => l.t)].forEach(t => t && gl.deleteTexture(t));[o.fb, o.ms, ...(o.lv || []).map(l => l.fb)].forEach(f => f && gl.deleteFramebuffer(f));[o.dep, o.mc].forEach(b => b && gl.deleteRenderbuffer(b)); }
  R.resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, R.q.dpr) * R.scale, w = Math.max(2, Math.round(cv.clientWidth * dpr)), h = Math.max(2, Math.round(cv.clientHeight * dpr));
    if (w === W && h === H && rt.q === R.q) return; W = cv.width = w; H = cv.height = h; free(rt); rt = { q: R.q, lv: [] };
    const make = f => {
      rt.tex = tex(w, h, f); rt.fb = fbo(rt.tex); rt.dep = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rt.dep);
      const ms = Math.min(R.q.msaa, gl.getParameter(gl.MAX_SAMPLES));
      if (ms > 1) { gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH24_STENCIL8, w, h); rt.mc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rt.mc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, f ? gl.RGBA16F : gl.RGBA8, w, h); rt.ms = fbo(); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rt.mc); }
      else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, rt.dep);
      return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    };
    if (!make(hdr)) { free(rt); rt = { q: R.q, lv: [] }; hdr = false; make(false); }
    let a = w, b = h; for (let i = 0; i < R.q.levels; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); const t = tex(a, b, hdr); rt.lv.push({ t, fb: fbo(t), w: a, h: b }); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  R.size = () => [W, H];

  /* ── Kamera ── zadaje se u ravnim koordinatama staze, pa se savije zajedno sa stazom. Baza: +x desno, +y gore, +z napred */
  const cam = R.cam = { x: 0, y: 4, z: -7, tx: 0, ty: 1, tz: 8, f: 1.5, roll: 0, up: 1, b: 0 }, VP = new Float32Array(16), NN = N.Path.NN, B0 = { p: [0, 0, 0], X: [1, 0, 0], Y: [0, 1, 0] }, B1 = { p: [0, 0, 0], X: [1, 0, 0], Y: [0, 1, 0] };
  const Vw = { r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1], e: [0, 0, 0], A: 1, B: 1, hor: 0 };
  R.off = 0; // grana na koju se trenutno crta: −512, 0 ili +512
  R.bend = (x, y, z, o, sg = 0) => { // isto što i bend() u šejderu
    const P = R.path, a = P.a, u = (z - P.z0) / 4, c = N.clamp(u, 1, NN - 2), k = Math.min(Math.floor(c + .5), NN - 2), f = c - k + .5, w = [.5 * (1 - f) * (1 - f), .5 + f - f * f, .5 * f * f], q = o.q || (o.q = new Float32Array(12)); q.fill(0);
    const m = P.two ? Math.min(1, Math.abs(sg)) : 0; // kamera dok prelazi na granu: mešavina ose i te grane
    for (const [t, g] of m ? [[3, 1 - m], [sg < 0 ? 0 : 6, m]] : [[3, 1]]) if (g) for (let j = 0; j < 3; j++) for (let v = 0; v < 3; v++) for (let i = 0; i < 4; i++) q[v * 4 + i] += a[((t + v) * NN + k - 1 + j) * 4 + i] * w[j] * g;
    let l = Math.hypot(q[4], q[5], q[6]) || 1; const X = o.X, Y = o.Y; X[0] = q[4] / l; X[1] = q[5] / l; X[2] = q[6] / l; l = Math.hypot(q[8], q[9], q[10]) || 1; Y[0] = q[8] / l; Y[1] = q[9] / l; Y[2] = q[10] / l;
    const px = x + sg * q[3], py = y + sg * q[7], pz = (u - c) * 4, Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
    for (let i = 0; i < 3; i++) o.p[i] = q[i] + X[i] * px + Y[i] * py + Z[i] * pz; return o;
  };
  R.camera = (asp = W / H, A0 = cam.f / asp, C0 = cam.f) => {
    R.bend(cam.x, cam.y, cam.z, B0, cam.b); R.bend(cam.tx, cam.ty, cam.tz, B1, cam.b); const E = B0.p, up = [0, 1, 2].map(i => N.lerp(i === 1 ? 1 : 0, B0.Y[i] * .5 + B1.Y[i] * .5, cam.up));
    let fx = B1.p[0] - E[0], fy = B1.p[1] - E[1], fz = B1.p[2] - E[2], l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l;
    let rx = up[1] * fz - up[2] * fy, ry = up[2] * fx - up[0] * fz, rz = up[0] * fy - up[1] * fx; l = Math.hypot(rx, ry, rz) || 1; rx /= l; ry /= l; rz /= l; const ux = fy * rz - fz * ry, uy = fz * rx - fx * rz, uz = fx * ry - fy * rx; // u = f × r
    const c = Math.cos(cam.roll), s = Math.sin(cam.roll), r2 = Vw.r = [rx * c + ux * s, ry * c + uy * s, rz * c + uz * s], u2 = Vw.u = [ux * c - rx * s, uy * c - ry * s, uz * c - rz * s];
    const A = A0, B = C0, n = .3, f = 520, C = (f + n) / (f - n), D = -2 * f * n / (f - n), dt = (a, b, d) => -(a * E[0] + b * E[1] + d * E[2]); Vw.f = [fx, fy, fz]; Vw.e = E; Vw.A = A; Vw.B = B;
    const rows = [[r2[0] * A, r2[1] * A, r2[2] * A, dt(...r2) * A], [u2[0] * B, u2[1] * B, u2[2] * B, dt(...u2) * B], [fx * C, fy * C, fz * C, dt(fx, fy, fz) * C + D], [fx, fy, fz, dt(fx, fy, fz)]];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) VP[j * 4 + i] = rows[i][j];
    const h = Math.hypot(fx, fz) || 1, gx = fx / h, gz = fz / h; Vw.hor = N.clamp((gx * u2[0] + gz * u2[2]) * B / Math.max(.2, gx * fx + gz * fz), -1.2, 1.2);
  };
  // mesto na stazi → CSS pikseli (za tekst iznad scene)
  const BP = { p: [0, 0, 0], X: [1, 0, 0], Y: [0, 1, 0] };
  R.project = (x0, y0, z0, out, br = 0) => { const [x, y, z] = R.bend(x0, y0, z0, BP, br).p, w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; out.x = ((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * .5 + .5) * cv.clientWidth; out.y = (.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * .5) * cv.clientHeight; out.w = w; return out; };

  /* ── Dodavanje instanci ── */
  R.clear = () => { for (const k in R.op) { R.op[k].n = 0; R.ad[k].n = 0; R.sop[k].n = 0; R.sad[k].n = 0; } R.road.floor.n = 0; R.off = 0; };
  // položaj centra, veličina, rotacija oko Y (i Z), boja [r,g,b], alfa, sjaj, materijal, p, q
  R.put = (set, mesh, x, y, z, sx, sy, sz, ry, c, a, emi, mat = 0, p = 0, q = 0, rz = 0) => {
    const b = set[mesh === 'box' && sz > 5 ? 'lbox' : mesh]; if ((b.n + 1) * FL > b.f.length) b.room(1); const f = b.f, o = b.n++ * FL;
    if (ry === 0 && rz === 0) { f[o] = sx; f[o + 1] = 0; f[o + 2] = 0; f[o + 4] = 0; f[o + 5] = sy; f[o + 6] = 0; f[o + 8] = 0; f[o + 9] = 0; f[o + 10] = sz; }
    else { const cy = Math.cos(ry), sn = Math.sin(ry), cz = Math.cos(rz), s2 = Math.sin(rz); f[o] = cy * cz * sx; f[o + 1] = -cy * s2 * sy; f[o + 2] = sn * sz; f[o + 4] = s2 * sx; f[o + 5] = cz * sy; f[o + 6] = 0; f[o + 8] = -sn * cz * sx; f[o + 9] = sn * s2 * sy; f[o + 10] = cy * sz; }
    f[o + 3] = x + R.off; f[o + 7] = y; f[o + 11] = z; f[o + 12] = c[0]; f[o + 13] = c[1]; f[o + 14] = c[2]; f[o + 15] = a; f[o + 16] = emi; f[o + 17] = mat; f[o + 18] = p; f[o + 19] = q;
  };
  R.putM = (set, mesh, m, sx, sy, sz, c, a, emi, mat = 0, p = 0, q = 0) => {
    const b = set[mesh]; if ((b.n + 1) * FL > b.f.length) b.room(1); const f = b.f, o = b.n++ * FL;
    for (let r = 0; r < 3; r++) { const k = r * 4; f[o + k] = m[k] * sx; f[o + k + 1] = m[k + 1] * sy; f[o + k + 2] = m[k + 2] * sz; f[o + k + 3] = m[k + 3]; } f[o + 3] += R.off;
    f[o + 12] = c[0]; f[o + 13] = c[1]; f[o + 14] = c[2]; f[o + 15] = a; f[o + 16] = emi; f[o + 17] = mat; f[o + 18] = p; f[o + 19] = q;
  };
  // već spremljen niz instanci (delovi okoline) pomeren po z; u oštroj krivini (k) izostavlja ono što bi upalo u centar kruga
  R.copy = (set, mesh, src, n, dz, k = 0) => { const b = set[mesh]; b.room(n); let o = b.n * FL; const f = b.f; if (Math.abs(k) < .009) { f.set(n * FL === src.length ? src : src.subarray(0, n * FL), o); for (let i = 0; i < n; i++) f[o + i * FL + 11] += dz; b.n += n; return; } for (let i = 0; i < n; i++) { const j = i * FL; if (src[j + 3] * k > .62) continue; for (let q = 0; q < FL; q++) f[o + q] = src[j + q]; f[o + 11] += dz; o += FL; b.n++; } };
  /* Okolina jedne strane velikog račvanja: ka drugoj strani (unutra) staje samo ono što ne zadire u nju. s: −1/+1, room: m do sredine procepa */
  R.copyBr = (set, mesh, src, n, dz, k, s, room) => { const b = set[mesh]; b.room(n); let o = b.n * FL; const f = b.f; for (let i = 0; i < n; i++) { const j = i * FL, x = src[j + 3]; if (Math.abs(k) >= .009 && x * k > .62) continue; if (room < 60 && x * s - (Math.abs(src[j]) + Math.abs(src[j + 1]) + Math.abs(src[j + 2])) * .5 < -room) continue; for (let q = 0; q < FL; q++) f[o + q] = src[j + q]; f[o + 3] += s * 512; f[o + 11] += dz; o += FL; b.n++; } };
  R.FL = FL; R.mkSet = mkSet;

  /* Hijerarhija transformacija za likove i mašine */
  R.Stack = class {
    constructor() { this.m = new Float32Array(12); this.s = []; this.i = 0; this.id(); }
    id() { this.m.fill(0); this.m[0] = this.m[5] = this.m[10] = 1; this.i = 0; return this; }
    push() { if (!this.s[this.i]) this.s[this.i] = new Float32Array(12); this.s[this.i++].set(this.m); return this; }
    pop() { this.m.set(this.s[--this.i]); return this; }
    t(x, y, z) { const m = this.m; for (let r = 0; r < 12; r += 4) m[r + 3] += m[r] * x + m[r + 1] * y + m[r + 2] * z; return this; }
    _r(a, i, j) { const c = Math.cos(a), s = Math.sin(a), m = this.m; for (let r = 0; r < 12; r += 4) { const p = m[r + i], q = m[r + j]; m[r + i] = p * c + q * s; m[r + j] = q * c - p * s; } return this; }
    rx(a) { return this._r(a, 1, 2); } ry(a) { return this._r(-a, 0, 2); } rz(a) { return this._r(a, 0, 1); }
    sc(k) { const m = this.m; for (let r = 0; r < 12; r += 4) { m[r] *= k; m[r + 1] *= k; m[r + 2] *= k; } return this; }
  };

  /* ── Iscrtavanje ── */
  function upload(set) { for (const k in set) { const b = set[k]; if (!b.n) continue; const M = meshes[k]; if (!b.vao) { b.vao = gl.createVertexArray(); gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, M.vb); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 32, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.ib); b.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.ib); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, FL * 4, i * 16); gl.vertexAttribDivisor(3 + i, 1); } gl.bindVertexArray(null); }
    gl.bindBuffer(gl.ARRAY_BUFFER, b.ib); if (b.cap < b.f.length) { b.cap = b.f.length; gl.bufferData(gl.ARRAY_BUFFER, b.cap * 4, gl.DYNAMIC_DRAW); } else gl.bufferData(gl.ARRAY_BUFFER, b.cap * 4, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.f, 0, b.n * FL); } }
  function draw(set) { for (const k in set) { const b = set[k]; if (!b.n) continue; gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, meshes[k].count, gl.UNSIGNED_SHORT, 0, b.n); } }
  const v3 = (u, a) => { if (u) gl.uniform3f(u, a[0], a[1], a[2]); };
  function common(P, e, mir) { const u = P.u; gl.useProgram(P.p); if (u.uPt) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ptex); if (pcur !== R.path || R.path.dirty) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NN, 9, gl.RGBA, gl.FLOAT, R.path.a); pcur = R.path; R.path.dirty = false; } gl.uniform1i(u.uPt, 2); gl.uniform1f(u.uZ0, R.path.z0); gl.activeTexture(gl.TEXTURE0); } if (u.uUp) gl.uniform1f(u.uUp, 0); if (u.uCamB) gl.uniform1f(u.uCamB, cam.b); if (u.uGy) gl.uniform1f(u.uGy, e.gy === undefined ? -1e4 : e.gy); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, VP); if (u.uMirror) gl.uniform1f(u.uMirror, mir); if (u.uCam) gl.uniform3f(u.uCam, cam.x, cam.y * (mir < 0 ? -1 : 1), cam.z); v3(u.uFog, e.fog); v3(u.uAmb, e.amb); v3(u.uGround, e.ground); v3(u.uLeft, e.left); v3(u.uRight, e.right); v3(u.uKey, e.key); v3(u.uWinA, e.winA); v3(u.uWinB, e.winB); if (u.uFogD) gl.uniform1f(u.uFogD, e.fogD); if (u.uT) gl.uniform1f(u.uT, e.t); if (u.uThumb) gl.uniform1f(u.uThumb, e.thumb || 0); if (u.uAtlas) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(u.uAtlas, 0); } }
  function scene(e, mir) {
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(mir < 0 ? gl.CCW : gl.CW);
    gl.depthMask(true); gl.disable(gl.BLEND); common(prog.op, e, mir); draw(R.op); if (mir > 0 || R.q.mirror > 0 && R.q.det > 1) { gl.uniform1f(prog.op.u.uUp, 1); draw(R.sop); }
    if (mir < 0) lights(e, mir);
  }
  function lights(e, mir) { gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); common(prog.ad, e, mir); draw(R.ad); gl.uniform1f(prog.ad.u.uUp, 1); draw(R.sad); gl.depthMask(true); gl.disable(gl.BLEND); }
  function roadPass(e, mirror) { const P = prog.road, u = P.u; common(P, e, 1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.uniform1f(u.uDist, ((e.dist % 2880) + 2880) % 2880); gl.uniform1f(u.uMir, mirror); gl.uniform1f(u.uPulse, e.pulse); gl.uniform1f(u.uHot, e.hot); v3(u.uTint, e.tint); draw(R.road); gl.disable(gl.BLEND); }

  function backdrop(e) { const P = prog.sky, u = P.u, O = N.View && N.View.org || { x: 0, z: 0, h: 0 }; common(P, e, 1); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); v3(u.uR, Vw.r); v3(u.uU, Vw.u); v3(u.uF, Vw.f); v3(u.uEye, Vw.e); gl.uniform2f(u.uTan, 1 / Vw.A, 1 / Vw.B); gl.uniform3f(u.uOrg, O.x, O.z, O.h); gl.uniform1f(u.uHd, O.h); gl.uniform1f(u.uGA, e.gA === undefined ? -20 : e.gA); gl.uniform1f(u.uGB, e.gB === undefined ? -20 : e.gB); gl.uniform1f(u.uMix, e.mix); gl.uniform1i(u.uA, e.skyA); gl.uniform1i(u.uB, e.skyB); v3(u.uFog2, e.fog); gl.bindVertexArray(R.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  /* Retrovizor: mali kadar unazad dok nešto juri igrača. e.rear = [levo, dole, širina, visina] u udelima ekrana */
  function rear(e) {
    const q = e.rear, x = Math.round(q[0] * W), y = Math.round(q[1] * H), w = Math.round(q[2] * W), h = Math.round(q[3] * H), k = Object.assign({}, cam); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.viewport(x, y, w, h); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    Object.assign(cam, { x: cam.tx * .5, y: 2.5, z: 4.6, tx: cam.tx * .3, ty: 2.9, tz: -9, roll: 0 }); R.camera(w / h, 2 * h / w, 2); backdrop(e); roadPass(e, 0); scene(e, 1); lights(e, 1); Object.assign(cam, k); R.camera(); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, W, H);
  }

  R.frame = e => {
    if (R.lost) return; R.resize(); R.camera(); upload(R.op); upload(R.ad); upload(R.sop); upload(R.sad); upload(R.road);
    const main = rt.ms || rt.fb; gl.bindFramebuffer(gl.FRAMEBUFFER, main); gl.viewport(0, 0, W, H); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    /* nebo i tlo */
    const hor = Vw.hor, mir = R.q.mirror && !e.noRoad ? 1 : 0; let P, u; backdrop(e);
    /* odsjaj samo tamo gde je površina staze, pa staza preko njega */
    if (mir) {
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.colorMask(false, false, false, false); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); common(prog.sten, e, 1); draw(R.road);
      gl.colorMask(true, true, true, true); gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); scene(e, -1); gl.disable(gl.STENCIL_TEST);
    }
    if (!e.noRoad) roadPass(e, mir);
    scene(e, 1); lights(e, 1);
    if (e.rear) rear(e);
    if (rt.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rt.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, rt.ms); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_STENCIL_ATTACHMENT]); }
    /* bloom */
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(R.empty); gl.activeTexture(gl.TEXTURE0);
    P = prog.down; gl.useProgram(P.p); gl.uniform1i(P.u.uTex, 0); let src = rt.tex, sw = W, sh = H;
    rt.lv.forEach((l, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, l.fb); gl.viewport(0, 0, l.w, l.h); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform2f(P.u.uPx, (i ? 1 : .5) / sw, (i ? 1 : .5) / sh); gl.uniform1f(P.u.uTh, i ? 0 : hdr ? .75 : .6); gl.drawArrays(gl.TRIANGLES, 0, 3); src = l.t; sw = l.w; sh = l.h; });
    P = prog.up; gl.useProgram(P.p); gl.uniform1i(P.u.uTex, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = rt.lv.length - 1; i > 0; i--) { const a = rt.lv[i], b = rt.lv[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(P.u.uPx, 1 / a.w, 1 / a.h); gl.uniform1f(P.u.uK, .85); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND);
    /* završna obrada */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); P = prog.comp; u = P.u; gl.useProgram(P.p); gl.bindTexture(gl.TEXTURE_2D, rt.tex); gl.uniform1i(u.uTex, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rt.lv[0].t); gl.uniform1i(u.uBloom, 1); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(u.uAb, R.q.ab ? e.ab : 0); gl.uniform1f(u.uT, e.t); gl.uniform1f(u.uVig, .75); gl.uniform1f(u.uSpeed, R.q.blur ? e.blur : 0); gl.uniform1f(u.uBl, hdr ? .42 : .55); gl.uniform1f(u.uSat, e.sat); gl.uniform1f(u.uGl, e.gl || 0); gl.uniform1f(u.uHor, hor); v3(u.uFl, e.flash); v3(u.uEdge, e.edge); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  };

  /* Slika lika za kolekciju: iscrta se u malu teksturu i pročita kao 2D canvas */
  R.thumb = (w, h, e, fill) => {
    if (R.lost) return null;
    const keep = Object.assign({}, cam), pth = R.path, t = tex(w, h, false), f = fbo(t), d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    R.path = R.flat; R.clear(); fill(cam); R.camera(w / h); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); upload(R.op); upload(R.ad); gl.bindFramebuffer(gl.FRAMEBUFFER, f); scene(e, 1); lights(e, 1);
    const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); gl.deleteRenderbuffer(d); Object.assign(cam, keep); R.path = pth; R.clear();
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const s = ((h - 1 - y) * w + i) * 4, o = (y * w + i) * 4, a = px[s + 3]; if (!a) continue; for (let k = 0; k < 3; k++) im.data[o + k] = Math.min(255, px[s + k] * 255 / a); im.data[o + 3] = a; }
    x.putImageData(im, 0, 0); return c;
  };
  R.stats = () => { let i = 0; let d = 0; for (const q of [R.op, R.ad, R.sop, R.sad, R.road]) for (const k in q) { i += q[k].n; if (q[k].n) d++; } return { inst: i, draws: d, w: W, h: H, hdr }; };
})(window.NR);
