/* NEON RUN – prostorna putanja staze.
   Igra i dalje računa u ravnim koordinatama (traka x, visina y, pređeni put z), pa sudari i kontrole ostaju isti.
   Putanja svakom metru puta daje mesto i nagib u prostoru: krivine, usponi, spirale, okretanje, račvanje. */
'use strict';
(function (N) {
  const ST = 4, NN = 60, BACK = 15; // razmak čvorova (m), broj čvorova u kadru, koliko ih je iza trkača
  const sin = Math.sin, cos = Math.cos, PI = Math.PI;
  N.Path = class {
    constructor() { this.a = []; this.o = -40; for (let i = -40; i <= 2; i++) this.a.push({ x: 0, y: 0, z: i * ST, h: 0, p: 0, r: 0, k: 0 }); this.tmp = {}; }
    get end() { return (this.o + this.a.length - 1) * ST; }
    push(k, p, r) { const q = this.a[this.a.length - 1], h = q.h + k * ST, m = (q.h + h) / 2, pm = (q.p + p) / 2; this.a.push({ x: q.x + sin(m) * cos(pm) * ST, y: q.y + sin(pm) * ST, z: q.z + cos(m) * cos(pm) * ST, h, p, r, k }); }
    /* f(u, L) -> [zakrivljenost, nagib, okretanje]; visina se blago vraća ka nuli da staza ne odluta */
    extend(z0, z1, f) { const L = Math.max(8, z1 - z0); while (this.end < z1) { const u = N.clamp((this.end + ST - z0) / L, 0, 1), q = f(u, L), y = this.a[this.a.length - 1].y; this.push(N.clamp(q[0], -.03, .03), q[1] + N.clamp(-y * .0022, -.07, .07), q[2]); } }
    node(i, out) { // posle kraja staze: pravo napred
      const j = i - this.o, n = this.a.length; if (j < 0) return this.a[0]; if (j < n) return this.a[j]; const q = this.a[n - 1], d = (j - n + 1) * ST; out.x = q.x + sin(q.h) * cos(q.p) * d; out.y = q.y + sin(q.p) * d; out.z = q.z + cos(q.h) * cos(q.p) * d; out.h = q.h; out.p = q.p; out.r = q.r; out.k = 0; return out;
    }
    at(d, out) { const u = d / ST, i = Math.floor(u + .5), f = u - i + .5, w = [.5 * (1 - f) * (1 - f), .5 + f - f * f, .5 * f * f]; out.x = out.y = out.z = out.h = out.p = out.r = out.k = 0; for (let j = 0; j < 3; j++) { const q = this.node(i - 1 + j, this.tmp); for (const c of ['x', 'y', 'z', 'h', 'p', 'r', 'k']) out[c] += q[c] * w[j]; } return out; }
    curv(d) { return this.node(Math.round(d / ST), this.tmp).k; }
    /* Popuni niz za grafičku karticu: 3 × NN vektora (mesto+razmak grana, desno+visina grana, gore+smer) */
    fill(d, P, spread, roll) {
      const o = this.org = this.at(d, this.org || {}), i0 = Math.floor(d / ST) - BACK, cH = cos(o.h), sH = sin(o.h); P.z0 = i0 * ST - d; const f = P.a;
      for (let i = 0; i < NN; i++) {
        const q = this.node(i0 + i, this.tmp), s = (i0 + i) * ST, dx = q.x - o.x, dz = q.z - o.z, a = q.h - o.h, ro = q.r + (roll ? roll(s) : 0), ca = cos(a), sa = sin(a), cp = cos(q.p), sp = sin(q.p), cr = cos(ro), sr = sin(ro), g = spread ? spread(s) : null;
        let k = i * 4; f[k] = dx * cH - dz * sH; f[k + 1] = q.y - o.y; f[k + 2] = dx * sH + dz * cH; f[k + 3] = g ? g[0] : 0;
        const ux = -sa * sp, uy = cp, uz = -ca * sp; k += NN * 4; f[k] = ca * cr + ux * sr; f[k + 1] = uy * sr; f[k + 2] = -sa * cr + uz * sr; f[k + 3] = g ? g[1] : 0;
        k += NN * 4; f[k] = ux * cr - ca * sr; f[k + 1] = uy * cr; f[k + 2] = uz * cr + sa * sr; f[k + 3] = a;
      }
    }
    trim(d) { const n = Math.floor(d / ST) - 130 - this.o; if (n > 60) { this.a.splice(0, n); this.o += n; } }
  };
  N.Path.NN = NN; N.Path.ST = ST;
  N.Path.buffer = () => ({ a: new Float32Array(NN * 12), z0: -BACK * ST });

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
