/* NEON RUN – prostorna putanja staze.
   Igra i dalje računa u ravnim koordinatama (traka x, visina y, pređeni put z), pa sudari i kontrole ostaju isti.
   Putanja svakom metru puta daje mesto i nagib u prostoru: krivine, usponi, spirale, okretanje, račvanje. */
'use strict';
(function (N) {
  const ST = 4, NN = 60, BACK = 15; // razmak čvorova (m), broj čvorova u kadru, koliko ih je iza trkača
  const sin = Math.sin, cos = Math.cos, PI = Math.PI;
  N.Path = class {
    constructor() { this.a = []; this.B = []; this.o = -40; for (let i = -40; i <= 2; i++) this.a.push({ x: 0, y: 0, z: i * ST, h: 0, p: 0, r: 0, k: 0 }); this.tmp = {}; }
    get end() { return (this.o + this.a.length - 1) * ST; }
    push(k, p, r) { const q = this.a[this.a.length - 1], h = q.h + k * ST, m = (q.h + h) / 2, pm = (q.p + p) / 2; this.a.push({ x: q.x + sin(m) * cos(pm) * ST, y: q.y + sin(pm) * ST, z: q.z + cos(m) * cos(pm) * ST, h, p, r, k }); }
    /* f(u, L) -> [zakrivljenost, nagib, okretanje]; visina se blago vraća ka nuli da staza ne odluta */
    extend(z0, z1, f) { const L = Math.max(8, z1 - z0); while (this.end < z1) { const u = N.clamp((this.end + ST - z0) / L, 0, 1), q = f(u, L), y = this.a[this.a.length - 1].y; this.push(N.clamp(q[0], -.03, .03), q[1] + N.clamp(-y * .0022, -.07, .07), q[2]); } }
    /* Veliko račvanje: dve grane kreću iz istog čvora u suprotnim smerovima i vraćaju se u isti čvor, pod istim uglom.
       Smer je neparna funkcija oko sredine, pa se bočni pomak i visina tačno poništavaju; osa između njih je prava. */
    split(z0, z1) {
      const i0 = Math.ceil(z0 / ST), i1 = Math.floor(z1 / ST) - 1, n = i1 - i0; if (this.o + this.a.length - 1 > i0) this.a.length = i0 - this.o + 1; while (this.end < i0 * ST) this.push(0, 0, 0);
      const s = this.a[this.a.length - 1], A = Math.min(1.02, .024 * n * ST / (2 * PI)), P = .15, g = { i0, i1, n: [[], []] }; let C = 0;
      const w = u => sin(2 * PI * u) * N.smooth(u / .1) * N.smooth((1 - u) / .1);
      const w2 = u => sin(2 * PI * u) * N.smooth((u - .05) / .12) * N.smooth((.95 - u) / .12);
      for (const b of [-1, 1]) { const L = g.n[b < 0 ? 0 : 1]; let q = { x: s.x, y: s.y, z: s.z, h: s.h, p: 0, r: 0, k: 0 }; L.push(q); for (let i = 1; i <= n; i++) { const h = s.h + b * A * w(i / n), p = -b * P * w2(i / n), m = (q.h + h) / 2, pm = (q.p + p) / 2, k = (h - q.h) / ST; q = { x: q.x + sin(m) * cos(pm) * ST, y: q.y + sin(pm) * ST, z: q.z + cos(m) * cos(pm) * ST, h, p, r: bank(k), k }; L.push(q); } C = Math.hypot(q.x - s.x, q.z - s.z); }
      for (let i = 1; i <= n; i++) { const d = C * i / n; this.a.push({ x: s.x + sin(s.h) * d, y: s.y, z: s.z + cos(s.h) * d, h: s.h, p: 0, r: 0, k: 0 }); } this.B.push(g); return g;
    }
    grand(i) { for (const g of this.B) if (i > g.i0 && i < g.i1) return g; return null; }
    /* Razmak (m) od ose do puta jedne grane na mestu d: od njega zavisi koliko okoline staje između dve staze */
    apart(d) { const i = Math.round(d / ST), g = this.grand(i); if (!g) return 0; const a = g.n[0][i - g.i0], b = g.n[1][i - g.i0]; return Math.hypot(a.x - b.x, a.z - b.z) / 2; }
    node(i, out, br = 0) { // posle kraja staze: pravo napred
      if (br && this.B.length) { const g = this.grand(i); if (g) return g.n[br < 0 ? 0 : 1][i - g.i0]; }
      const j = i - this.o, n = this.a.length; if (j < 0) return this.a[0]; if (j < n) return this.a[j]; const q = this.a[n - 1], d = (j - n + 1) * ST; out.x = q.x + sin(q.h) * cos(q.p) * d; out.y = q.y + sin(q.p) * d; out.z = q.z + cos(q.h) * cos(q.p) * d; out.h = q.h; out.p = q.p; out.r = q.r; out.k = 0; return out;
    }
    at(d, out, br = 0) { const u = d / ST, i = Math.floor(u + .5), f = u - i + .5, w = [.5 * (1 - f) * (1 - f), .5 + f - f * f, .5 * f * f]; out.x = out.y = out.z = out.h = out.p = out.r = out.k = 0; for (let j = 0; j < 3; j++) { const q = this.node(i - 1 + j, this.tmp, br); for (const c of ['x', 'y', 'z', 'h', 'p', 'r', 'k']) out[c] += q[c] * w[j]; } return out; }
    curv(d, br = 0) { return this.node(Math.round(d / ST), this.tmp, br).k; }
    /* Popuni niz za grafičku karticu: tri tabele (leva grana, osa, desna grana) od po 3 × NN vektora
       (mesto+razmak grana, desno+visina grana, gore+smer). Bez velikog račvanja sve tri su iste. br: grana na kojoj je trkač. */
    fill(d, P, spread, roll, br = 0) {
      const o = this.org = this.at(d, this.org || {}, br), i0 = Math.floor(d / ST) - BACK, cH = cos(o.h), sH = sin(o.h); P.z0 = i0 * ST - d; P.dirty = true; const f = P.a, two = P.two = this.B.some(g => g.i1 > i0 && g.i0 < i0 + NN);
      for (let b = -1; b < 2; b++) { const T = (b + 1) * NN * 12; if (b && !two) continue; for (let i = 0; i < NN; i++) {
        const q = this.node(i0 + i, this.tmp, b), s = (i0 + i) * ST, dx = q.x - o.x, dz = q.z - o.z, a = q.h - o.h, ro = q.r + (roll ? roll(s) : 0), ca = cos(a), sa = sin(a), cp = cos(q.p), sp = sin(q.p), cr = cos(ro), sr = sin(ro), g = spread ? spread(s) : null;
        let k = T + i * 4; f[k] = dx * cH - dz * sH; f[k + 1] = q.y - o.y; f[k + 2] = dx * sH + dz * cH; f[k + 3] = g ? g[0] : 0;
        const ux = -sa * sp, uy = cp, uz = -ca * sp; k += NN * 4; f[k] = ca * cr + ux * sr; f[k + 1] = uy * sr; f[k + 2] = -sa * cr + uz * sr; f[k + 3] = g ? g[1] : 0;
        k += NN * 4; f[k] = ux * cr - ca * sr; f[k + 1] = uy * cr; f[k + 2] = uz * cr + sa * sr; f[k + 3] = a;
      } }
      if (!two) { f.copyWithin(0, NN * 12, NN * 24); f.copyWithin(NN * 24, NN * 12, NN * 24); }
    }
    trim(d) { const n = Math.floor(d / ST) - 130 - this.o; if (n > 60) { this.a.splice(0, n); this.o += n; } if (this.B.length && this.B[0].i1 < this.o) this.B.shift(); }
  };
  N.Path.NN = NN; N.Path.ST = ST;
  N.Path.buffer = () => ({ a: new Float32Array(NN * 36), z0: -BACK * ST, dirty: true, two: false });

  /* ── Oblici: imenovane deonice putanje. m = ogledalo (±1) ── */
  const tz = u => N.smooth(u / .22) * N.smooth((1 - u) / .22) / .78, D = PI / 180, bank = k => N.clamp(-k * 13, -.36, .36);
  N.SHAPES = {
    straight: () => () => [0, 0, 0],
    curve: (deg, m, p = 0) => (u, L) => { const k = deg * D * m / L * tz(u); return [k, p * tz(u) * .78, bank(k)]; },
    s: (deg, m, p = 0) => (u, L) => { const k = deg * D * m / L * PI * sin(2 * PI * u); return [k, p * sin(PI * u), bank(k)]; },
    zig: (deg, m, n = 3) => (u, L) => { const k = deg * D * m / L * n * 2 * sin(2 * PI * n * u) * N.smooth(u / .1) * N.smooth((1 - u) / .1); return [k, 0, bank(k) * 1.2]; },
    climb: (p, m, deg = 0) => (u, L) => { const k = deg * D * m / L * tz(u); return [k, p * tz(u) * .78, bank(k)]; },
    hill: (p, m, deg = 0) => (u, L) => { const k = deg * D * m / L * tz(u); return [k, p * sin(2 * PI * u), bank(k)]; },
    wave: (p, m, n = 2) => (u, L) => [sin(2 * PI * u) * .004 * m, p * sin(2 * PI * n * u), 0],
    spiral: (deg, m, p = -.1) => (u, L) => { const e = N.smooth(u / .12) * N.smooth((1 - u) / .12) / .88, k = deg * D * m / L * e; return [k, p * e * .88, bank(k)]; },
    cork: (n, m) => (u, L) => [0, .05 * sin(2 * PI * u), 2 * PI * n * m * N.smooth(u)],
    bank: (a, m, deg = 40) => (u, L) => [deg * D * m / L * tz(u), 0, -a * m * tz(u) * .78],
    lift: p => u => [0, p * sin(PI * u) ** 2, 0]
  };
})(window.NR);
