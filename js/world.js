/* NEON RUN – okruženja: šest svetova građenih po segmentima od 24 m, keširanih kao gotovi nizovi instanci */
'use strict';
(function (N) {
  const Wo = N.World = {}, LEN = 24; let R, rec, lo, hi, r, St;
  const sin = Math.sin, cos = Math.cos;
  const inR = z => z >= lo && z < hi;
  // b: neprovidno, a: svetlost; položaj z je relativan na početak segmenta
  const b = (m, x, y, z, sx, sy, sz, c, mat = 0, emi = 0, p = 0, q = 0, ry = 0, rz = 0) => { if (inR(z)) R.put(rec.op, m, x, y, z, sx, sy, sz, ry, c, 1, emi, mat, p, q, rz); };
  const a = (m, x, y, z, sx, sy, sz, c, al, mat = 0, p = 0, q = 0, ry = 0, rz = 0) => { if (inR(z)) R.put(rec.ad, m, x, y, z, sx, sy, sz, ry, c, al, 1, mat, p, q, rz); };
  const tube = (x, y, z, rad, len, c, mat = 0, emi = 0) => { if (!inR(z)) return; St.id().t(x, y, z).rx(1.5708); R.putM(rec.op, 'cyl', St.m, rad * 2, len, rad * 2, c, 1, emi, mat, 0); };
  const tilt = (m, x, y, z, rx, ry, rz, sx, sy, sz, c, mat = 0, emi = 0, p = 0) => { if (!inR(z)) return; St.id().t(x, y, z).ry(ry).rx(rx).rz(rz); R.putM(rec.op, m, St.m, sx, sy, sz, c, 1, emi, mat, p); };
  const sign = (x, y, z, w, h, tile, span, c, al = 1.3) => { a('quad', x, y, z, w, h, 1, c, al, 3, tile, span); };
  const AD = () => 32 + r.int(0, 15) * 2, DARK = [.07, .07, .10];
  const HUES = { 0: ['#22e6ff', '#ff2fa0', '#ffd23e', '#7a5cff', '#4dff9a'], 3: ['#ff3d7f', '#ffce5a', '#ff7ad0', '#6be7ff', '#ff5a3c'] };
  const hue = w => N.rgb(r.pick(HUES[w] || HUES[0]));

  const BUILD = [
    function mega() {
      for (const s of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          const w = r.range(7, 11), h = r.range(13, 34), z = k * 12 + 6, x = s * (6.6 + w / 2), sd = r.next() * 90, c = [r.range(.10, .2), r.range(.09, .15), r.range(.2, .32)];
          b('box', x, h / 2, z, w, h, 10.6, c, 1, 0, sd, r.chance(.4) ? .8 : 0); if (r.chance(.6)) b('box', x + s * .6, h + 2, z, w * .6, 4, 7, c, 1, 0, sd + 3);
          b('box', s * 6.5, 1.7, z, .3, 3.4, 9.6, DARK, 2, 0, sd); b('box', s * 6.42, 3.5, z, .24, .12, 9.8, hue(0), 0, 1.5);
          if (r.chance(.5)) { b('cyl', x, h + 6, z, .12, 6, .12, DARK); b('sphere', x, h + 9, z, .4, .4, .4, [1, .1, .15], 0, 2.4); }
          if (r.chance(.75)) { const y = r.range(5, 10), W = r.range(3, 4.2), c2 = hue(0); sign(s * (6.4 - W / 2 + .3), y, z - 5.2, W, W * .5, AD(), 2, c2); b('box', s * 6.3, y, z - 5.15, .25, .12, .12, DARK); a('quad', s * (6.4 - W / 2), y, z - 5.1, W * 2, W * 1.5, 1, c2, .13, 1); }
          if (r.chance(.35)) { const y = r.range(6, 14); b('box', s * 6.5, y, z, .1, 5, 5, [.02, .02, .03]); b('box', s * 6.42, y, z, .08, 4.6, 4.6, hue(0), 0, r.range(.35, .7)); b('box', s * 6.38, y, z, .1, .5, 4.7, DARK); }
        }
        const x = s * 4.35; b('cyl', x, 2.6, 3, .12, 5.2, .12, [.12, .13, .18], 2); b('box', x - s * .7, 5.2, 3, 1.6, .1, .16, [.12, .13, .18]); b('box', x - s * 1.2, 5.12, 3, .7, .06, .14, s < 0 ? [.4, .95, 1] : [1, .45, .8], 0, 2.4); a('quad', x - s * 1.2, 4.9, 3, 2.6, 2.6, 1, s < 0 ? [.2, .8, 1] : [1, .3, .7], .5, 1);
        if (r.chance(.6)) { const z = r.range(8, 20); b('rbox', s * 5.6, .9, z, .9, 1.8, 1.1, [.2, .1, .3], 2, 0, 3); b('box', s * 5.12, 1.05, z, .04, 1.1, .8, hue(0), 0, 1); }
        b('box', s * (28 + r.range(0, 14)), 26, 12, r.range(11, 17), r.range(38, 66), 16, [.08, .06, .17], 1, 0, r.next() * 90, r.chance(.5) ? .5 : 0);
      }
      if (r.chance(.33)) { b('box', 0, 12.2, 13, 26, 2.6, 3, [.12, .1, .2], 1, 0, r.next() * 50); for (const y of [10.9, 13.5]) b('box', 0, y, 11.45, 26, .1, .1, y < 11 ? [1, .2, .65] : [.15, .9, 1], 0, 1.8); }
      for (let i = 0; i < 2; i++) b('box', 0, r.range(8, 11), r.range(0, 24), 15, .04, .04, [.02, .02, .03]);
    },
    function under() {
      const wall = [.16, .18, .19];
      for (const s of [-1, 1]) {
        b('box', s * 7.6, 3.6, 12, .8, 7.6, 24, wall, 2, 0, 1); b('box', s * 5.6, .28, 12, 3.2, .56, 24, [.12, .13, .14], 2, 0, 4); b('box', s * 4.02, .5, 12, .08, .1, 24, s < 0 ? [.1, 1, .8] : [1, .55, .12], 0, 1.4);
        b('box', s * 7.1, 5.1, 12, .12, .14, 24, s < 0 ? [.15, 1, .85] : [1, .6, .2], 0, 1.7); tube(s * 6.8, 6.3, 12, .22, 24, [.32, .2, .12], 2); tube(s * 6.9, 5.7, 12, .12, 24, [.15, .3, .3], 2); tube(s * 7, 1.6, 12, .1, 24, [.2, .2, .2], 2);
        for (let k = 0; k < 4; k++) { const z = k * 6 + 1; b('box', s * 6.8, 3.6, z, .7, 7.4, .55, [.1, .11, .12], 2, 0, 2); tilt('box', s * 5.9, 7.3, z, 0, 0, s * .8, 2.6, .5, .55, [.1, .11, .12], 2); b('box', s * 6.42, 2.8, z, .06, 3.4, .12, k % 2 ? [1, .55, .15] : [.15, 1, .8], 0, 1.5); }
        const z = r.range(3, 21); if (r.chance(.45)) { b('box', s * 7.15, 2.6, z, .1, 3, 3.4, [.02, .02, .02]); b('box', s * 7.1, 2.6, z, .06, 2.6, 3, [1, .45, .1], 0, .35); for (let i = 0; i < 4; i++) b('box', s * 7.04, 1.6 + i * .65, z, .06, .1, 3, DARK); }
        else { b('rbox', s * 6.2, 1.3, z, 1, 1.5, 1.6, [.3, .2, .1], 2, 0, 5); b('box', s * 5.66, 1.5, z, .05, .3, .9, [.2, 1, .8], 0, 1.6); }
        if (r.chance(.5)) sign(s * 5.2, 4.3, r.range(2, 22), 2, 1, r.chance(.5) ? 62 : 38, 2, s < 0 ? [.2, 1, .8] : [1, .6, .2]);
      }
      b('box', 0, 8.5, 12, 16, .5, 24, [.08, .09, .1], 2, 0, 3); for (let k = 0; k < 4; k++) { b('box', 0, 7.95, k * 6 + 1, 11, .6, .6, [.1, .11, .12], 2); b('box', 0, 7.6, k * 6 + 1, 5, .08, .2, k % 2 ? [.6, 1, .95] : [1, .8, .5], 0, 2); a('quad', 0, 7.3, k * 6 + .9, 7, 2.6, 1, k % 2 ? [.2, .9, .8] : [1, .6, .2], .26, 1); }
      for (const x of [-1.9, 1.9]) tube(x, 7.5, 12, .16, 24, [.25, .25, .27], 2);
    },
    function waste() {
      for (const s of [-1, 1]) {
        for (let k = 0; k < 2; k++) { const w = r.range(5, 9), h = r.range(6, 22), z = k * 12 + r.range(3, 9), x = s * (9 + w / 2 + r.range(0, 4)), t = s * r.range(-.03, .22); tilt('box', x, h / 2 - 1, z, r.range(-.08, .1), r.range(-.3, .3), t, w, h, r.range(6, 9), [.2, .13, .11], 1, 0, r.next() * 90); for (let i = 0; i < 3; i++) tilt('box', x + r.range(-w, w) * .45, h - 1.5 + r.range(0, 2), z + r.range(-2, 2), r.range(-.5, .5), 0, r.range(-.6, .6), .16, r.range(2, 5), .16, [.12, .08, .07]); }
        for (let i = 0; i < 7; i++) { const q = r.range(.35, 1.5); tilt(r.chance(.5) ? 'box' : 'octa', s * r.range(4.3, 9), q * .25, r.range(0, 24), r.range(0, 3), r.range(0, 3), r.range(0, 3), q, q * .8, q, [.25, .16, .12]); }
        b('sphere', s * r.range(13, 20), -1, r.range(4, 20), 16, r.range(4, 7), 18, [.27, .15, .09]);
        const z = r.range(3, 20); tilt('cyl', s * 5, 2.8, z, r.range(-.2, .2), 0, s * r.range(-.25, .12), .16, 6, .16, [.16, .11, .1], 2); if (r.chance(.5)) { sign(s * 5.2, 4.6, z - .2, 3, 1.5, r.chance(.6) ? 60 : AD(), 2, [1, .45, .15], .9); }
        if (r.chance(.55)) { const zz = r.range(2, 22); for (const q of [0, 2.6]) { b('cyl', s * (6 + q), 1.7, zz, .3, 3.4, .3, [.18, .14, .12], 2); b('sphere', s * (6 + q), 3.5, zz, .5, .5, .5, [.7, 1, .2], 0, 1.4); } a('quad', s * 7.3, 3.5, zz, 2.6, 1.3, 1, [.7, 1, .25], 1.2, 7, 1, r.int(0, 9)); a('quad', s * 7.3, 3.5, zz, 5, 4, 1, [.6, 1, .2], .22, 1); }
      }
      if (r.chance(.3)) { const z = r.range(6, 18); tilt('box', -5, 7, z, 0, .1, .45, 1.6, 16, 1.2, [.19, .12, .1], 2); tilt('box', 6.6, 5.2, z, 0, -.1, -.3, 1.4, 12, 1.2, [.19, .12, .1], 2); }
      if (r.chance(.5)) { const s = r.chance(.5) ? 1 : -1; tilt('torus', s * 14, 3, r.range(6, 18), .3, .7 * s, .4, 14, 14, 12, [.2, .14, .12], 2); }
    },
    function japan(i) {
      const tree = (x, z, k) => { b('cyl', x, 1.3 * k, z, .28 * k, 2.6 * k, .28 * k, [.2, .1, .12]); for (let j = 0; j < 6; j++) b('sphere', x + r.range(-1, 1) * k, (2.7 + r.range(0, 1.3)) * k, z + r.range(-1, 1) * k, r.range(1.3, 2) * k, r.range(1, 1.5) * k, r.range(1.3, 2) * k, [1, r.range(.42, .62), r.range(.7, .82)], 0, .16); };
      for (const s of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          const w = r.range(5.5, 7.5), fl = r.int(1, 3), z = k * 12 + 6, x = s * (6.3 + w / 2), sd = r.next() * 90; let y = 0;
          for (let f = 0; f < fl; f++) { const q = 1 - f * .16, h = 3.4; b('box', x, y + h / 2, z, w * q, h, 9.4 * q, [.30, .14, .2], 1, 0, sd); b('box', s * (6.3 + w * (1 - q) / 2 - .05), y + 1.1, z, .1, 1.7, 7.4 * q, [1, .66, .32], 0, .55); for (let j = -2; j <= 2; j++) b('box', s * (6.3 + w * (1 - q) / 2 - .11), y + 1.2, z + j * 1.7 * q, .1, 2, .14, [.16, .06, .08]); y += h; b('prism', x, y + .5, z, (w + 1.9) * q, 1.1, 10.8 * q, [.12, .1, .25], 15); b('box', s * (6.3 + w * (1 - q) / 2 - .95 * q), y - .02, z, .12, .1, 10.8 * q, s < 0 ? [1, .25, .55] : [1, .7, .3], 0, 1.7); y += .55; }
          if (r.chance(.85)) { const n = r.int(3, 4), c = hue(3), zz = z - 5 + r.range(0, 2), yy = 3.4 + r.range(0, 1.4); b('box', s * 5.55, yy + n * .56, zz + .1, 1.24, n * 1.12 + .3, .14, [.07, .03, .07]); for (let j = 0; j < n; j++) sign(s * 5.55, yy + (n - 1 - j) * 1.12 + .56, zz, 1.12, 1.12, 16 + r.int(0, 15), 1, c, 1.5); a('quad', s * 5.5, yy + n * .56, zz + .2, 4.4, n * 1.9, 1, c, .16, 1); }
        }
        if (r.chance(.7)) tree(s * 4.9, r.range(2, 22), r.range(.9, 1.25)); const z = r.range(2, 22); b('cyl', s * 4.1, .5, z, .24, 1, .24, [.4, .36, .42]); b('rbox', s * 4.1, 1.15, z, .5, .4, .5, [1, .75, .4], 0, .9); b('pyr', s * 4.1, 1.52, z, .8, .36, .8, [.35, .32, .4]);
        b('box', s * r.range(24, 34), 11, 12, 9, r.range(18, 34), 12, [.2, .09, .2], 1, 0, r.next() * 90, .5);
      }
      for (const z of [4, 16]) for (let j = 0; j < 9; j++) { const u = j / 8 * 2 - 1, y = 6.5 - (1 - u * u) * 1.1, c = j % 2 ? [1, .3, .2] : [1, .72, .3]; b('sphere', u * 6, y, z, .42, .52, .42, c, 0, .95); b('box', u * 6, y + .33, z, 1.5, .02, .02, DARK, 0, 0, 0, 0, 0, u * .3); if (j % 2) a('quad', u * 6, y, z - .1, 1.5, 1.5, 1, c, .3, 1); }
      if (i % 2 === 0) { const z = 10, red = [.85, .09, .12]; for (const s of [-1, 1]) { b('cyl', s * 4.4, 4.2, z, .62, 8.4, .62, red, 0, .16); b('cyl', s * 4.4, .35, z, .9, .7, .9, DARK); } b('box', 0, 7, z, 9.6, .5, .5, red, 0, .16); b('box', 0, 8.5, z, 12, .6, .8, red, 0, .16); b('box', 0, 8.95, z, 12.8, .24, 1.1, [.1, .06, .14]); b('box', 0, 7.75, z, .8, 1, .3, [.1, .06, .14]); sign(0, 7.75, z - .2, .7, .7, 22, 1, [1, .8, .4]); b('box', 0, 8.16, z - .42, 12, .06, .06, [1, .4, .5], 0, 2); }
    },
    function quantum(i) {
      const C = [[.4, 1, .88], [.72, .45, 1], [.95, .95, 1]];
      for (let k = 0; k < 9; k++) { const s = r.chance(.5) ? 1 : -1, q = r.range(.8, 3.4), x = s * r.range(5.6 + q, 30), y = r.range(.5, 22), z = r.range(0, 24), c = r.pick(C); tilt(r.chance(.6) ? 'box' : 'octa', x, y, z, r.range(0, 3), r.range(0, 3), 0, q, q, q, [.2, .16, .42], 8, .05, r.next() * 9); if (r.chance(.5) && inR(z)) { St.id().t(x, y, z).rx(r.range(0, 3)).ry(r.range(0, 3)); R.putM(rec.ad, 'box', St.m, q * 1.5, q * 1.5, q * 1.5, c, .45, 1, 10); } }
      for (const s of [-1, 1]) { for (let k = 0; k < 2; k++) { const h = r.range(4, 26), z = k * 12 + 5, x = s * (6.8 + r.range(0, 3)); b('box', x, h / 2, z, 1.7, h, 1.7, [.14, .11, .34], 8, 0, r.next() * 9); b('box', x, h + .1, z, 1.75, .14, 1.75, C[k], 0, 1.8); b('octa', x, h + 1.7, z, 1, 1.7, 1, C[2], 0, 1.1); } a('quad', s * r.range(12, 30), 18, r.range(0, 24), 1.8, 60, 1, C[r.int(0, 1)], .55, 2); b('box', s * 4.2, .12, 12, .5, .24, 24, [.2, .15, .42], 8, 0, 1); }
      if (i % 2 === 0) for (let j = 0; j < 10; j++) { const q = j / 10 * 6.283; tilt('box', cos(q) * 8.6, 4 + sin(q) * 8.6, 12, 0, 0, q, .6, 3.8, .9, [.2, .16, .44], 8, 0, j); b('box', cos(q) * 8.1, 4 + sin(q) * 8.1, 11.4, .1, 3, .1, C[j % 2], 0, 1.9, 0, 0, 0, q); }
    },
    function space(i) {
      const wh = [.62, .67, .75], gr = [.24, .27, .33];
      for (const s of [-1, 1]) {
        b('box', s * 5.9, .9, 12, 1.3, 1.8, 24, wh, 2, 0, 2); b('box', s * 5.22, 1.5, 12, .06, .1, 24, s < 0 ? [.35, .75, 1] : [1, .62, .22], 0, 1.9); b('box', s * 5.2, .22, 12, .06, .1, 24, [.5, .85, 1], 0, 1); b('box', s * 6.1, 7.6, 12, 1.5, 1.7, 24, wh, 2, 0, 6); b('box', s * 5.32, 6.95, 12, .06, .14, 24, [.65, .88, 1], 0, 1.9);
        for (let k = 0; k < 3; k++) { const z = k * 8 + 1; b('rbox', s * 5.9, 4.2, z, .9, 5.6, 1, gr, 2, 0, 1); b('box', s * 5.44, 4.2, z, .05, 3.6, .14, k % 2 ? [1, .6, .2] : [.4, .8, 1], 0, 1.6); tilt('box', s * 5.7, 2.5, z + 2, .75, 0, 0, .18, 2.6, .18, gr, 2); }
        const z = r.range(4, 20); if (r.chance(.6)) { b('rbox', s * 4.75, .65, z, .7, 1.3, 1.8, gr, 2); tilt('box', s * 4.55, 1.45, z, 0, 0, s * .5, .06, .8, 1.5, [.3, .8, 1], 0, .8); } else { b('cyl', s * 4.7, .8, z, .9, 1.6, .9, [.8, .45, .15], 2); b('cyl', s * 4.7, .8, z, .94, .16, .94, [1, .65, .2], 0, 1.4); }
        if (r.chance(.5)) sign(s * 4.4, 4.6, r.range(3, 21), 2.4, 1.2, r.chance(.5) ? 40 : 62, 2, s < 0 ? [.45, .8, 1] : [1, .65, .3]);
        const x = s * r.range(20, 34), y = r.range(-4, 12); tube(x, y, 12, 2.6, 15, wh, 2); for (const q of [-1, 1]) b('box', x + q * 8, y, 12, 9, .16, 7, [.08, .13, .4], 2, .1, 7); tube(x, y, 12, .3, 24, gr);
      }
      for (let k = 0; k < 3; k++) { const z = k * 8 + 1; b('box', 0, 8.1, z, 12, .5, .6, gr, 2); b('box', 0, 7.82, z, 6, .06, .3, [.8, .92, 1], 0, 2.2); a('quad', 0, 7.6, z - .1, 9, 2.4, 1, [.4, .7, 1], .2, 1); tilt('box', 0, 8.2, z + 4, 0, .62 * (k % 2 ? 1 : -1), 0, .18, .18, 9.6, gr, 2); }
      if (i % 3 === 0) { b('torus', 0, 4, 20, 15, 15, 16, wh, 2); }
    }
  ];

  /* ── Dinamični elementi (vozila, prstenovi, ventilatori) – rel. koordinate prema igraču ── */
  const O = (m, x, y, z, sx, sy, sz, c, mat = 0, emi = 0, p = 0, q = 0, ry = 0, rz = 0) => R.put(R.op, m, x, y, z, sx, sy, sz, ry, c, 1, emi, mat, p, q, rz);
  const L = (m, x, y, z, sx, sy, sz, c, al, mat = 0, p = 0, q = 0, ry = 0, rz = 0) => R.put(R.ad, m, x, y, z, sx, sy, sz, ry, c, al, 1, mat, p, q, rz);
  const fly = (i, z, x, y, dir, c) => { O('rbox', x, y, z, 1.5, .5, 3.4, [.14, .12, .24], 2); O('rbox', x, y + .3, z - .2, 1.1, .4, 1.6, [.05, .08, .12]); const f = dir > 0 ? [1, .12, .25] : [.8, .95, 1]; O('box', x, y, z - 1.72, 1.2, .12, .06, f, 0, 2.4); L('quad', x, y, z - 1.9, 3.2, 1.6, 1, f, .7, 1); L('floor', x, y - .3, z, 1.8, 1, 3.6, c, .5, 9); };
  const DYN = [
    (d, t, z0, z1) => { for (let i = 0; i < 9; i++) { const dir = i % 2 ? 1 : -1, sp = 9 + i * 1.7, span = 190, z = (((i * 41 + dir * t * sp - d * .6) % span) + span) % span - 10; if (z > z0 && z < z1) fly(i, z, (dir > 0 ? 1 : -1) * (3.5 + (i % 3) * 2.2), 13 + (i % 4) * 3.2 + sin(t + i) * .3, dir, i % 3 ? [.1, .8, 1] : [1, .2, .7]); } },
    (d, t, z0, z1) => { for (const s of [-1, 1]) { const span = 260, z = ((((s > 0 ? 130 : 0) + (s > 0 ? -1 : 1) * t * 46 - d * .3) % span) + span) % span - 30; for (let k = 0; k < 5; k++) { const q = z + k * 9.2; if (q > z0 && q < z1) { O('rbox', s * 5.9, 1.9, q, 1.5, 2.3, 8.8, [.18, .2, .22], 2, 0, k); O('box', s * 5.12, 2.2, q, .06, .7, 7.8, s < 0 ? [.4, 1, .9] : [1, .75, .4], 0, 1.3); } } } const st = 24; for (let z = st - (d % st); z < z1; z += st) if (z > z0) { for (let k = 0; k < 4; k++) O('box', 0, 7.2, z + 6, 3.4, .06, .3, [.2, .2, .22], 2, 0, 0, 0, t * 3 + k * .785); } },
    (d, t, z0, z1) => { for (let i = 0; i < 4; i++) { const span = 170, z = (((i * 47 - d * .85) % span) + span) % span - 8; if (z > z0 && z < z1) { const s = i % 2 ? 1 : -1, y = 5 + i + sin(t * .8 + i * 2) * .8, x = s * (6 + i * 1.4); O('octa', x, y, z, 1.6, 1.1, 1.6, [.24, .18, .16], 2, 0, 0, 0, t * .5 + i); L('quad', x, y, z, 4, 4, 1, [1, .4, .1], .3, 1); } } const k = Math.floor(t * .7), h = N.hashStr('b' + k) % 97 / 97; const u = (t * .7) % 1; if (u < .12 && 60 > z0 && 60 < z1) L('quad', (h - .5) * 70, 18, 90, 26, 5, 1, [.8, 1, .4], (1 - u / .12) * 1.2, 7, 1, k % 9, 0, 1.4 + h * .4); },
    (d, t, z0, z1) => { for (let i = 0; i < 3; i++) { const span = 210, z = (((i * 70 - d * .75) % span) + span) % span - 5; if (z > z0 && z < z1) { const y = 15 + i * 2; for (let k = 0; k < 9; k++) { const x = (i - 1) * 10 + sin(t * .9 + k * .55 + i) * 1.7, zz = z + k * 1.5; O('sphere', x, y + sin(t * 1.3 + k * .5) * .8, zz, 1.5 - k * .11, 1.3 - k * .1, 1.9, k % 2 ? [1, .3, .3] : [1, .7, .25], 0, .7); } } } for (let i = 0; i < 3; i++) { const span = 180, z = (((i * 60 + t * 12 - d) % span) + span) % span; if (z > z0 && z < z1) fly(i, z, (i - 1) * 6, 17 + i * 2, 1, [1, .4, .7]); } },
    (d, t, z0, z1) => { const st = 48; for (let z = st - (d % st); z < z1; z += st) if (z > z0) { for (let k = 0; k < 2; k++) { const q = 17 + k * 3; R.put(R.op, 'torus', 0, 5, z + k * 2, q, q, 14, 0, k ? [.5, 1, .9] : [.7, .45, 1], 1, 1.1, 0, 0, 0, t * .3); L('octa', cos(t * .8 + k * 3) * q / 2, 5 + sin(t * .8 + k * 3) * q / 2, z + k * 2, 1.4, 1.4, 1.4, [1, 1, 1], 1); } } for (let i = 0; i < 7; i++) { const span = 160, z = (((i * 23 - d * 1.0) % span) + span) % span; if (z > z0 && z < z1) { const s = i % 2 ? 1 : -1; O('box', s * (7 + i), 7 + i * 1.3 + sin(t + i) * 1.4, z, 1.3, 1.3, 1.3, [.25, .2, .5], 8, .1, i, 0, t * .7 + i, t * .4); } } },
    (d, t, z0, z1) => { for (let i = 0; i < 3; i++) { const span = 220, z = (((i * 80 + t * (i - 1) * 9 - d * .4) % span) + span) % span; if (z > z0 && z < z1) { const s = i % 2 ? 1 : -1, x = s * (13 + i * 5), y = 6 + i * 3; O('rbox', x, y, z, 2.2, 1.3, 5, [.75, .78, .84], 2); O('rbox', x, y + .4, z + 1.6, 1.4, .8, 1.6, [.1, .2, .35]); for (const q of [-1, 1]) L('quad', x + q * .7, y, z - 2.8, 2, 2, 1, [.4, .75, 1], 1, 1); } } const st = 72; for (let z = st - (d % st); z < z1; z += st) if (z > z0) { R.put(R.op, 'torus', 0, 4, z, 25, 25, 26, 0, [.6, .65, .74], 1, 0, 2, 0, 0, t * .15); for (let k = 0; k < 6; k++) { const a = t * .15 + k * 1.047; O('box', cos(a) * 12.3, 4 + sin(a) * 12.3, z, 1.6, 1.6, 2.4, [1, .6, .2], 0, .5, 0, 0, 0, a); } } }
  ];

  /* ── Keš segmenata ── */
  const cache = []; // {i,w,lo,hi,op:[[mesh,f,n]],ad:[...], used}
  let stamp = 0;
  function chunk(i, w, l, h) {
    for (const c of cache) if (c.i === i && c.w === w && c.lo === l && c.hi === h) return c;
    for (const s of [rec.op, rec.ad]) for (const k in s) s[k].n = 0;
    r = new N.Rng(N.hashStr(w + ':' + i)); lo = l; hi = h; BUILD[w](i);
    const grab = s => Object.keys(s).filter(k => s[k].n).map(k => [k, s[k].f.slice(0, s[k].n * R.FL), s[k].n]);
    const c = { i, w, lo: l, hi: h, op: grab(rec.op), ad: grab(rec.ad), used: 0 }; cache.push(c);
    if (cache.length > 26) { cache.sort((a2, b2) => b2.used - a2.used); cache.length = 18; if (!cache.includes(c)) cache.push(c); }
    return c;
  }
  Wo.flush = () => { cache.length = 0; };

  /* Iscrtaj okolinu: gates = [{z, world}] po apsolutnoj putanji */
  Wo.draw = (dist, gates, t, view) => {
    stamp++; const i0 = Math.floor((dist - 16) / LEN), i1 = Math.floor((dist + view) / LEN);
    for (let i = i0; i <= i1; i++) {
      const zs = i * LEN;
      for (let g = 0; g < gates.length; g++) {
        const a0 = gates[g].z, a1 = g + 1 < gates.length ? gates[g + 1].z : 1e9; if (a1 <= zs || a0 >= zs + LEN) continue;
        const c = chunk(i, gates[g].world, a0 > zs ? a0 - zs : -1, a1 < zs + LEN ? a1 - zs : LEN + 1); c.used = stamp;
        for (const q of c.op) R.copy(R.op, q[0], q[1], q[2], zs - dist); for (const q of c.ad) R.copy(R.ad, q[0], q[1], q[2], zs - dist);
      }
    }
    for (let g = 0; g < gates.length; g++) { const z0 = gates[g].z - dist, z1 = g + 1 < gates.length ? gates[g + 1].z - dist : view; if (z0 > view || z1 < -12) continue; DYN[gates[g].world](dist, t, Math.max(z0, -12), Math.min(z1, view)); if (g && z0 > -12) portal(z0, gates[g].world, t); }
  };
  function portal(z, w, t) {
    const c = N.rgb(N.WORLDS[w].css), c2 = N.rgb(N.WORLDS[w].css2);
    R.put(R.op, 'torus', 0, 3.6, z, 13.5, 13.5, 12, 0, c, 1, 1.5, 0, 0, 0, t); R.put(R.op, 'torus', 0, 3.6, z + .4, 15.2, 15.2, 10, 0, [.1, .1, .14], 1, 0, 2);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + t * .5; O('box', cos(a) * 6.9, 3.6 + sin(a) * 6.9, z - .1, .3, i % 4 ? .9 : 1.7, .4, i % 2 ? c : c2, 0, 1.7, 0, 0, 0, a - 1.571); }
    L('quad', 0, 3.6, z + .2, 12.6, 12.6, 1, c, .42, 4); L('quad', 0, 3.6, z + .3, 26, 26, 1, c2, .4, 1); for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1; L('quad', 0, 3.6, z - .2, 13 * (1 - u), 13 * (1 - u), 1, c2, u * .9, 5); }
  }

  /* ── Paleta: glatko pretapanje između svetova ── */
  const F3 = ['fog', 'amb', 'ground', 'left', 'right', 'winA', 'winB'];
  Wo.env = null;
  Wo.setup = () => { R = N.R; rec = { op: R.mkSet(), ad: R.mkSet() }; St = new R.Stack(); };
  Wo.snap = w => { const q = N.WORLDS[w], e = Wo.env = { mix: 0, skyA: w, skyB: w, fogD: q.fogD }; F3.forEach(k => { e[k] = q[k].slice(); }); e.key = [.5, .5, .56]; Wo.cur = w; };
  Wo.blend = (w, dt) => {
    const e = Wo.env, q = N.WORLDS[w];
    if (w !== Wo.cur) { if (e.mix > .5) e.skyA = e.skyB; e.skyB = w; e.mix = 0; Wo.cur = w; }
    if (e.skyA !== e.skyB) { e.mix += dt / 1.4; if (e.mix >= 1) { e.skyA = e.skyB; e.mix = 0; } }
    F3.forEach(k => { for (let i = 0; i < 3; i++) e[k][i] = N.damp(e[k][i], q[k][i], 3.2, dt); }); e.fogD = N.damp(e.fogD, q.fogD, 3, dt);
  };
})(window.NR);
