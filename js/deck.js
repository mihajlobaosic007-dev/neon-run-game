/* NEON RUN – staza: površina, ivice, nosači, rupe, račvanja, arene, tuneli, kapije i prelazi među svetovima.
   Čita `holes`, `zones`, `forks` i `gates` iz js/track.js i svaki kadar slaže komade od najviše 8 m. */
'use strict';
(function (N) {
  const D = N.Deck = {}, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, abs = Math.abs; let R, S, T = 0, Dz = 0, det = 1;
  const DK = [.06, .06, .09], MT = [.22, .24, .31], WH = [.9, .95, 1], ORG = [1, .52, .1];
  const o = (m, x, y, z, sx, sy, sz, c, mat = 0, emi = 0, p = 0, q = 0, ry = 0, rz = 0) => R.put(R.op, m, x, y, z, sx, sy, sz, ry, c, 1, emi, mat, p, q, rz);
  const l = (m, x, y, z, sx, sy, sz, c, a, mat = 0, p = 0, q = 0, ry = 0, rz = 0) => R.put(R.ad, m, x, y, z, sx, sy, sz, ry, c, a, 1, mat, p, q, rz);
  const tm = (set, m, x, y, z, rx, ry, rz, sx, sy, sz, c, mat, emi, p = 0, q = 0, a = 1) => { S.id().t(x, y, z); if (ry) S.ry(ry); if (rx) S.rx(rx); if (rz) S.rz(rz); R.putM(set, m, S.m, sx, sy, sz, c, a, emi, mat, p, q); };
  const h1 = n => { const v = sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

  /* ── Izgled ivice i ploče po svetu: [materijal ploče, boja ploče, crtač ivice] ── (s = strana, x, z = sredina, L = dužina, id = redni broj komada, thin = unutrašnja ivica) */
  const tube = (x, z, L, r, c, e = 1.5) => { o('pipe', x, .06, z, r * 2, r * 2, L + .02, c, 24, e, x); if (det) l('floor', x, .02 - r * .4, z, r * 7, 1, L, c, .38, 9); };
  const CURB = [
    (s, x, z, L, id, c, thin) => { tube(x + s * .14, z, L, thin ? .10 : .17, c); if (!thin) o('box', x + s * .30, -.10, z, .2, .5, L, DK, 2); },
    (s, x, z, L, id, c, thin) => { if (thin) return tube(x + s * .1, z, L, .08, c); o('box', x + s * .20, .14, z, .22, .42, L, [.20, .17, .13], 2, 0, 3); o('box', x + s * .20, .37, z, .12, .05, L, c, 0, 1.7); if (id % 2 === 0) { o('cyl', x + s * .2, .56, z, .22, .34, .22, [.75, .4, .06]); o('sphere', x + s * .2, .78, z, .2, .16, .2, [1, .6, .1], 0, 1 + 1.5 * max(0, sin(T * 6 + id))); } },
    (s, x, z, L, id, c, thin) => { const k = h1(id * 3.1 + s); if (!thin && k > .28) o('box', x + s * .24, .02 + k * .12, z, .34, .3 + k * .34, L * (.62 + k * .34), [.30, .32, .28], 21, 0, id % 17, 1); o('pipe', x + s * .02, .10 + (thin ? 0 : .02), z, .13, .13, L, c, 24, k > .16 ? 1.5 : .2, id); if (det > 1 && !thin && k > .7) o('sphere', x + s * .3, .3 + k * .2, z, .7, .3, .9, [.07, .26, .1], 21, 0, id % 9, 1); },
    (s, x, z, L, id, c, thin) => { const red = [.82, .08, .11]; o('box', x + s * .12, .03, z, .14, .12, L, c, 0, 1.4); if (thin) return; o('pipe', x + s * .2, .62, z, .13, .13, L, red, 0, .12); if (det) o('pipe', x + s * .2, .36, z, .07, .07, L, red, 0, .12); o('box', x + s * .2, .36, z - L * .5, .15, .72, .15, red, 0, .1); o('sphere', x + s * .2, .80, z - L * .5, .2, .2, .2, [1, .74, .2], 7, .3); },
    (s, x, z, L, id, c, thin) => { tube(x + s * .16, z, L, thin ? .12 : .21, thin ? [.1, .75, 1] : c, 1.7); if (!thin) o('box', x + s * .16, -.24, z, .5, .22, L, [.03, .06, .22], 8, 0, 1); },
    (s, x, z, L, id, c, thin) => { if (thin) return tube(x + s * .1, z, L, .08, c); o('box', x + s * .24, .10, z, .34, .4, L, [.66, .70, .78], 2, 0, 5); o('box', x + s * .055, .14, z, .03, .12, L, c, 0, 1.9); if (id % 2 === 0) o('box', x + s * .24, .33, z, .2, .06, .5, [1, .6, .15], 0, 1.4); },
    (s, x, z, L, id, c, thin) => { if (!thin) o('box', x + s * .26, .06, z, .36, .42, L, [.13, .11, .11], 23, 0, id % 13, .8); tube(x + s * .08, z, L, .08, [1, .46, .08], 1.7); if (!thin && id % 3 === 0) { o('rbox', x + s * .28, .5, z, .42, .7, .5, [.2, .15, .13], 2); o('box', x + s * .05, .5, z, .03, .3, .3, [1, .4, .05], 0, 2); } },
    (s, x, z, L, id, c, thin) => { o('pipe', x + s * .16, .07, z, thin ? .24 : .42, thin ? .24 : .42, L, [.62, .85, 1], 22, .25, id % 11); o('box', x + s * .02, .03, z, .05, .06, L, c, 0, 1.6); if (!thin && det) for (let k = 0; k < 2; k++) { const u = h1(id * 5 + k + s); tm(R.op, 'octa', x + s * (.3 + u * .2), .22, z + (k - .5) * L * .5, u - .5, 0, -s * (.3 + u * .5), .24, .7 + u * .8, .24, [.7, .92, 1], 22, .2, id % 7); } }
  ];
  const SLAB = [[8, [.05, .06, .17]], [2, [.15, .16, .17]], [21, [.25, .28, .25]], [2, [.20, .08, .15]], [8, [.03, .05, .22]], [2, [.42, .46, .54]], [23, [.14, .10, .09]], [22, [.42, .62, .8]]];
  const side = s => N.World.env[s < 0 ? 'left' : 'right'];

  /* Jedan komad staze: [a,b) sa istom maskom traka */
  function piece(a, b, m, w, id, ar, br = 0, open = true, gap = 9) { // br: grana račvanja; open: grane su se razdvojile, pa se vidi i unutrašnja ivica
    const L = b - a, z = (a + b) / 2, runs = m === 7 ? RUN7 : RUNS[m]; const [sm, sc] = SLAB[w];
    for (const [i, j] of runs) {
      const x0 = i === 0 ? -3.15 : N.laneX(i) - 1, x1 = j === 2 ? 3.15 : N.laneX(j) + 1, c = (x0 + x1) / 2, W = x1 - x0;
      R.put(R.road, 'floor', c, 0, z, W, 1, L + .015, 0, DK, 0, w, x0, x1, 0);
      if (br && !open) { const e = -br * N.clamp(gap, 0, 3.15), q0 = br < 0 ? x0 : max(x0, e), q1 = br < 0 ? min(x1, e) : x1; if (q1 - q0 > .2) o('lbox', (q0 + q1) / 2, -.41, z, q1 - q0, .6, L + .01, sc, sm, 0, id % 23, .6); } // dok su grane spojene, svaka ima samo svoju polovinu ploče
      else o('lbox', c, -.41, z, W + .24, .6, L + .01, sc, sm, 0, id % 23, .6);
      const cl = br ? N.Forks.COL[br < 0 ? 0 : 1] : null; if (!(ar && i === 0) && (open || br < 0 || i > 0)) CURB[w](-1, x0, z, L, id, cl || side(-1), i > 0); if (!(ar && j === 2) && (open || br > 0 || j < 2)) CURB[w](1, x1, z, L, id, cl || side(1), j < 2);
    }
    if (ar) for (const s of [-1, 1]) { const x0 = s < 0 ? -8.4 : 3.15, x1 = x0 + 5.25, c = (x0 + x1) / 2, e = side(s); R.put(R.road, 'floor', c, -.02, z, 5.25, 1, L + .015, 0, DK, 0, w, x0, x1, 1); o('lbox', c, -.46, z, 5.4, .62, L, sc, sm, 0, id % 23, .6); CURB[w](s, s * 8.4, z, L, id, e, false); if (id % 2 === 0) { o('rbox', s * 8.9, 1.5, z, .4, 3.4, .5, MT, 2); o('sphere', s * 8.9, 3.4, z, .5, .5, .5, e, 0, 1.6); l('quad', s * 8.9, 3.4, z, 2.6, 2.6, 1, e, .4, 1); } }
  }
  const RUN7 = [[0, 2]], RUNS = [0, 1, 2, 3, 4, 5, 6].map(m => { const r = []; for (let i = 0; i < 3; i++) if (m & (1 << i)) { let j = i; while (j < 2 && m & (1 << (j + 1))) j++; r.push([i, j]); i = j; } return r; });
  /* Ivica rupe: narandžasto = odatle se skače, belo = doskok */
  function lip(z, before, after, w) { for (let i = 0; i < 3; i++) { const b = before & (1 << i), a = after & (1 << i); if (!b === !a) continue; const x = N.laneX(i); if (b) { o('box', x, .025, z - .13, 1.96, .05, .2, ORG, 0, 1.5); o('box', x, -.3, z + .01, 1.96, .55, .04, ORG, 14, .7, 0); } else { o('box', x, .025, z + .1, 1.96, .05, .14, [.7, .95, 1], 0, 1.3); o('box', x, -.3, z - .01, 1.96, .55, .04, [.3, .6, .8], 0, .35); } } }

  const bp = []; // granice komada (ponovo korišćen niz)
  D.draw = (tr, dist, t, view) => {
    R = N.R; S = S || new R.Stack(); T = t; Dz = dist; det = R.q.det; const A = dist - 26, B = dist + view; bp.length = 0; for (let z = Math.floor(A / 8) * 8; z <= B + 8; z += 8) bp.push(z);
    const H = tr.holes, G = tr.gates, Z = tr.zones, Q = chRows(tr, A, B), add = z => { if (z > A && z < B) bp.push(z); };
    for (const h of H) { add(h.z0); add(h.z1); } const FK = tr.forks; for (const f of FK) { add(f.zl); add(f.z1); } for (const g of G) add(g.z); for (const q of Q) { add(q.z); add(q.z + q.len); } bp.sort((a, b) => a - b);
    let gi = 0, first = true; const prev = [7, 7, 7];
    for (let i = 0; i + 1 < bp.length; i++) {
      const a = bp[i], b = bp[i + 1]; if (b - a < .02) continue; const mid = (a + b) / 2;
      while (gi + 1 < G.length && G[gi + 1].z <= mid) gi++; let w = G[gi].world, gapD = 9; const w0 = w; let f = null; for (const q of FK) if (mid >= q.zl && mid < q.z1) f = q; let open = true; if (f) { N.Forks.off(f, mid, sp); gapD = sp[0] + (f.grand ? tr.path.apart(mid) : 0); open = gapD > 3.7; }
      for (let br = f ? -1 : 0; br <= (f ? 1 : 0); br += 2) {
        let m = tr.maskAt(mid, br); if (!f) for (const q of Q) if (mid >= q.z && mid < q.z + q.len) m = 8; // 8 = pod crta sam izazov
        const m7 = m & 7, pv = prev[br + 1]; w = f && f.grand ? N.Forks.route(f, br).map.w : w0; R.off = br * 512; if (!first && m !== pv && m !== 8 && pv !== 8) lip(a - dist, pv, m7, w); if (f) prev[br + 1] = m; else prev[0] = prev[1] = prev[2] = m;
        if (m7) piece(a - dist, b - dist, m7, w, Math.floor(mid / 8) + 4000, m === 7 && !f && inZone(Z, 'arena', mid), br, open, gapD);
      }
      R.off = 0; if (f) prev[1] = 7; first = false;
    }
    for (const f of FK) if (f.z1 > dist - 14 && f.zs < B) (f.grand ? drawGrand : drawFork)(f, dist, view, tr);
    for (const z of Z) { if (z.z1 < dist - 14 || z.z0 > B) continue; const f = ZONE[z.k]; if (f) f(z, dist, view, tr); }
    for (let g = 1; g < G.length; g++) { const z = G[g].z - dist; if (z < -40 || z > view) continue; (TRANS[G[g].tr] || TRANS.portal)(z, G[g], view); }
  };
  const inZone = (Z, k, d) => { for (const q of Z) if (q.k === k && d >= q.z0 && d < q.z1) return true; return false; };
  const rowsBuf = [];
  function chRows(tr, A, B) { rowsBuf.length = 0; if (tr.segs) for (const s of tr.segs) if (s.ch && s.z1 > A && s.z0 < B) for (const q of s.ch.rows) if (q.z < B && q.z + q.len > A && (q.k[0] === 'G' || q.k[1] === 'G' || q.k[2] === 'G')) rowsBuf.push(q); return rowsBuf; }

  /* ── Kapije: svaka mapa ima svoj oblik ulaza i izlaza ── */
  const GATE = {
    ring(z, c, c2) { o('torus', 0, 3, z, 11.4, 11.4, 14, MT, 2, 0, 1); o('torus', 0, 3, z - .3, 10.5, 10.5, 9, c, 0, 1.7, 0, 0, 0, T); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + T * .4; o('box', cos(a) * 5.75, 3 + sin(a) * 5.75, z - .2, .28, i % 3 ? .7 : 1.4, .5, i % 2 ? c : c2, 0, 1.6, 0, 0, 0, a - 1.571); } },
    frame(z, c, c2) { for (const s of [-1, 1]) { o('rbox', s * 4.7, 2.7, z, .8, 7.2, .9, MT, 2, 0, 3); o('box', s * 4.24, 2.7, z - .2, .08, 6.6, .3, s < 0 ? c : c2, 0, 2); tm(R.op, 'box', s * 5.5, 1, z, 0, 0, s * .5, .4, 5, .5, DK, 2, 0); } o('rbox', 0, 6.3, z, 10.2, 1, 1, MT, 2, 0, 2); o('box', 0, 5.74, z - .3, 8.4, .1, .3, c, 0, 2); for (let i = -2; i <= 2; i++) l('quad', i * 1.5, 6.3, z - .56, 1, .8, 1, i % 2 ? c2 : c, 1.1, 3, 70, 1, 0, -1.571); },
    bars(z, c, c2) { for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const zz = z + k * 1.5, h = 5.4 + k * .7; o('rbox', s * (4.3 + k * .4), h / 2 - .4, zz, .34, h, .5, DK, 2); o('box', s * (4.1 + k * .4), h / 2 - .4, zz - .2, .06, h * .9, .14, k % 2 ? c2 : c, 0, 2); tm(R.op, 'rbox', s * 2.2, h + .1, zz, 0, 0, s * .22, 4.7 + k * .6, .3, .5, MT, 2, 0); } o('octa', 0, 6.7, z, 1.1, 1.5, .8, c, 0, 1.4, 0, 0, T); },
    arch(z, c, c2) { for (let i = 0; i <= 12; i++) { const a = i / 12 * 3.1416, x = cos(a) * 5.1, y = sin(a) * 5.6; tm(R.op, 'rbox', x, y, z, 0, 0, a - 1.571, 1.6, .9, 1.2, MT, 2, 0, i); o('box', cos(a) * 4.62, sin(a) * 5.1, z - .3, 1.25, .1, .4, i % 2 ? c : c2, 0, 1.9, 0, 0, 0, a - 1.571); } },
    broken(z, c, c2) { for (const s of [-1, 1]) { tm(R.op, 'box', s * 4.7, 2.4, z, .06, 0, -s * .08, 1.1, 7, 1.1, [.3, .33, .29], 21, 0, 3, 1); o('box', s * 4.1, 2.2, z - .2, .07, 4.4, .16, s < 0 ? c : c2, 0, 1.1 + .7 * sin(T * 17) * h1(Math.floor(T * 9))); } tm(R.op, 'box', -2.3, 6.1, z, 0, .1, -.24, 5.6, .9, 1, [.3, .33, .29], 21, 0, 5, 1); tm(R.op, 'box', 3.7, 6.2, z, 0, 0, .5, 2.2, .8, .9, [.3, .33, .29], 21, 0, 7, 1); for (let i = 0; i < 4; i++) tm(R.op, 'cyl', 1.2 + i * .35, 5.7 - i * .16, z, .2, 0, .3 - i * .2, .06, 1.5 + i * .3, .06, [.4, .22, .12], 2, 0); },
    torii(z, c, c2) { const red = [.86, .08, .11]; for (const s of [-1, 1]) { tm(R.op, 'cyl', s * 4.35, 3.2, z, 0, 0, s * .03, .7, 7.6, .7, red, 0, .18); o('cyl', s * 4.4, -.1, z, 1, .9, 1, DK); o('sphere', s * 3.3, 4.7, z, .7, .9, .7, [1, .7, .3], 0, 1.1); l('quad', s * 3.3, 4.7, z - .2, 2.6, 2.6, 1, [1, .6, .2], .45, 1); } o('box', 0, 5.7, z, 9.6, .46, .5, red, 0, .18); o('box', 0, 7, z, 12, .6, .8, red, 0, .18); o('box', 0, 7.44, z, 12.8, .26, 1.1, [.1, .06, .14]); o('box', 0, 6.66, z - .42, 12, .07, .06, c, 0, 2.2); o('box', 0, 6.3, z, .9, 1, .34, DK); l('quad', 0, 6.3, z - .22, .8, .8, 1, [1, .85, .4], 1.6, 3, 22, 1); },
    tri(z, c, c2) { for (let k = 0; k < 3; k++) { const q = 1 + k * .14, zz = z + k * 1.7, h = 8.8 * q, w = 6.1 * q, a = Math.atan2(h, w), len = Math.hypot(h, w) + .3, cc = k === 1 ? c2 : c; for (const s of [-1, 1]) { tm(R.op, 'box', s * w / 2, h / 2 - .9, zz, 0, 0, s * (Math.PI - a), len, .34, .4, cc, 0, 1.6); tm(R.ad, 'box', s * w / 2, h / 2 - .9, zz, 0, 0, s * (Math.PI - a), len, .8, .7, cc, 0, 1, 0, 0, .16); } o('box', 0, -.95, zz, w * 2, .3, .4, cc, 0, 1.4); } }
  };
  D.gates = GATE;
  const css = m => { const w = N.WORLDS[m.w]; return [N.rgb(w.css), N.rgb(w.css2)]; };
  const fan = (x, y, z, r, c) => { o('cyl', x, y - .15, z, r * 2.2, .3, r * 2.2, DK, 2); tm(R.op, 'torus', x, y + .06, z, 1.571, 0, 0, r * 2.2, r * 2.2, 5, c, 0, 1.6); for (let k = 0; k < 3; k++) o('box', x, y + .06, z, r * 1.9, .05, r * .34, MT, 7, 0, 0, 0, T * 7 + k * 1.047); o('sphere', x, y + .1, z, r * .5, .2, r * .5, c, 0, 1.4); l('floor', x, y + .2, z, r * 3, 1, r * 3, c, .5, 1); };

  const ZONE = {
    arch(q, d) { const z = q.z0 - d; if (z < -12) return; const [c, c2] = css(q.map); GATE[q.map.gate](z, c, c2); },
    end(q, d) { const z = q.z0 - d; if (z < -12) return; const [c, c2] = css(q.map); GATE[q.map.gate](z, c2, c); l('quad', 0, 3, z - .8, 1.6, 1.6, 1, WH, 1.2, 3, 70, 1, 0, 1.571); },
    finish(q, d) { const z = q.z0 - d; if (z < -12) return; const g = [1, .84, .25]; for (const s of [-1, 1]) { o('rbox', s * 4.4, 2.8, z, .9, 7.4, 1, MT, 2); o('box', s * 3.9, 2.8, z - .3, .1, 6.8, .3, g, 0, 2); for (let k = 0; k < 3; k++) l('quad', s * 4.4, 9 + k * 4, z, .7 + k * .5, 9, 1, g, .5, 8); } o('rbox', 0, 6.6, z, 10.4, 1.7, .9, DK, 2); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) o('box', -3.6 + i * .8, 6.2 + j * .8, z - .48, .8, .8, .05, WH, 0, .9); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) o('box', -2.76 + i * .79, .02, z + j * .8, .79, .03, .8, WH, 0, .7); l('quad', 0, 2.6, z, 9, 7, 1, g, .3, 4); },
    tunnel(q, d, view) {
      const [c, c2] = css(q.map), w = q.map.w, z0 = q.z0 - d, z1 = q.z1 - d, st = 8, base = SLAB[w];
      for (let z = z0; z < z1 - .5; z += st) { const L = min(st, z1 - z), m = z + L / 2; if (m > view + 6 || m < -14) continue; const k = Math.round((z + d) / st);
        R.put(R.op, 'vault', 0, -.7, m, 11.6, 14.4, L + .04, 0, [base[1][0] * .8 + .03, base[1][1] * .8 + .03, base[1][2] * .8 + .03], 1, 0, base[0], k % 19, .5);
        const cc = k % 2 ? c : c2, e = q.warp ? 1.2 + 1.3 * max(0, sin(T * 9 - k * 1.1)) : 1.5; for (let i = 0; i <= 8; i++) { const a = i / 8 * 3.1416; o('box', cos(a) * 5.62, -.7 + sin(a) * 7, m - L / 2, .16, 2.3 + sin(a) * .1, .34, i % 2 ? cc : MT, 0, i % 2 ? e : 0, 0, 0, 0, a); }
        for (const s of [-1, 1]) { o('box', s * 5.35, 1.6, m, .08, .14, L, s < 0 ? c : c2, 0, 1.4); if (q.warp) l('box', s * (2 + (k % 3)), 4.6 - (k % 4) * .6, m - ((T * 60 + k * 5) % 16), .05, .05, 7, cc, .9); }
        if (!q.warp) l('quad', 0, 5.4, m, 7, 2.2, 1, cc, .2, 1);
      }
      for (const z of [z0, z1]) if (z > -12 && z < view) for (let i = 0; i <= 10; i++) { const a = i / 10 * 3.1416; tm(R.op, 'rbox', cos(a) * 6.3, -.7 + sin(a) * 7.7, z, 0, 0, a - 1.571, 2.5, 1.1, 1.5, MT, 2, 0, i); if (i < 10) { const b = a + .157; o('box', cos(b) * 5.8, -.7 + sin(b) * 7.2, z - .5, 1.3, .12, .5, i % 2 ? c : c2, 0, 2, 0, 0, 0, b - 1.571); } }
    },
    fly(q, d, view) { // vazdušni hodnik između svetova: prstenovi i struja svetlosti
      const [c, c2] = css(q.map), z0 = q.z0 - d, z1 = q.z1 - d; for (let z = z0 + 3, i = 0; z < z1; z += 8, i++) { if (z < -8 || z > view) continue; o('torus', 0, 2.6, z, 7.8, 7.8, 7, i % 2 ? c : c2, 0, 1.5, 0, 0, 0, T + i); l('quad', 0, 2.6, z, 8.4, 8.4, 1, i % 2 ? c : c2, .5, 5); for (let k = 0; k < 3; k++) { const a = T * 2 + k * 2.094 + i; o('octa', cos(a) * 3.9, 2.6 + sin(a) * 3.9, z, .3, .3, .9, WH, 0, 1.5); } }
      for (let i = 0; i < 16; i++) { const z = z0 + ((i * 7.3 - T * 34) % (z1 - z0) + (z1 - z0)) % (z1 - z0), a = i * 2.4; if (z > -8 && z < view) l('box', cos(a) * (2 + i % 3), 2.4 + sin(a) * (1.6 + i % 3), z, .05, .05, 5, i % 2 ? c : c2, .9); }
    },
    drum(q, d, view) { // ogroman valjak kroz koji prolazi staza
      const z0 = q.z0 - d, z1 = q.z1 - d, c = [1, .35, .9], a0 = (d + T * 3) * .06; for (let z = z0 + 5; z < z1; z += 10) { if (z < -12 || z > view) continue; o('torus', 0, 1.6, z, 13.6, 13.6, 18, MT, 2, 0, 2, 0, 0, a0); for (let k = 0; k < 6; k++) { const a = a0 + k * 1.047; o('box', cos(a) * 6.5, 1.6 + sin(a) * 6.5, z + 5, .5, 1.7, 10, k % 2 ? [.16, .1, .24] : DK, 2, 0, k, 0, 0, a); if (k % 2) o('box', cos(a) * 6.15, 1.6 + sin(a) * 6.15, z + 5, .06, .3, 10, c, 0, 1.6, 0, 0, 0, a); } }
    }
  };

  /* ── Račvanja: svaka putanja ima svoj izgled; levo je uvek cijan, desno roze ── */
  const sp = [0, 0];
  const post = (x, z, h, c) => { o('rbox', x, h / 2 - .4, z, .26, h, .3, DK, 2); o('box', x, h - .5, z, .3, .14, .34, c, 0, 1.8); };
  const under = (z, h, c, id) => { o('box', 0, -.8 - h / 2, z, 5.6, h, 8, [.12, .12, .2], 1, 0, id % 29, 0); o('box', 0, -.78, z, 6.7, .16, 8, DK, 2); }; // zgrada ispod krova
  /* (sredina komada od 8 m, redni broj, boja grane, svet) – sve u koordinatama te grane */
  const SKIN = {
    bridge(z, id, c) { for (const s of [-1, 1]) { const u = (id % 4) / 4, h = 1.1 + 3.6 * abs(u * 2 - 1), h2 = 1.1 + 3.6 * abs(((id + 1) % 4) / 4 * 2 - 1), a = Math.atan2(h2 - h, 8); if (id % 4 === 0) { o('rbox', s * 3.75, 2, z - 4, .42, 6.4, .5, MT, 2, 0, 3); o('box', s * 3.52, 2, z - 4.1, .06, 5.8, .2, c, 0, 1.8); } tm(R.op, 'pipe', s * 3.9, (h + h2) / 2, z, -a, 0, 0, .09, .09, 8 / cos(a), c, 24, .8, id); if (det) for (const k of [-2, 2]) o('box', s * 3.75, (h + (h2 - h) * (k + 4) / 8) / 2, z + k, .05, h + (h2 - h) * (k + 4) / 8, .05, MT); } if (id % 4 === 0) o('rbox', 0, 5.3, z - 4, 8, .4, .5, MT, 2); },
    alley(z, id, c) { for (const s of [-1, 1]) { const k = h1(id * 3.7 + s); o('box', s * 4.3, 2 + k, z, 1.3, 5.4 + k * 2, 7.9, [.16, .13, .24], 1, 0, id % 31 + s, .5); l('quad', s * 3.55, 2.6 + k, z - 1 + k * 2, 1.7, .85, 1, k > .5 ? c : ORG, 1.2, 3, 32 + (id * 2 + (s > 0 ? 14 : 0)) % 30, 2, -s * 1.1); o('box', s * 3.62, .5, z, .05, .1, 7.9, c, 0, 1.6); } if (id % 3 === 0) { o('pipe', 0, 5.8, z, .2, .2, 8, DK, 2); for (let i = -1; i < 2; i++) o('box', i * 1.8, 5.7, z + i, .06, .9, .06, DK); } },
    street(z, id, c) { const s = id % 2 ? 1 : -1; post(s * 3.8, z, 5, c); o('box', s * 3, 4.5, z, 1.6, .1, .2, DK, 2); l('quad', s * 2.4, 4.4, z, 1.4, .8, 1, [1, .9, .7], .8, 1); l('floor', s * 1.6, .05, z, 3.4, 1, 5, [1, .85, .6], .2, 9); if (det) { o('rbox', -s * 4, .5, z + 1, .8, 1.5, 1.6, [.14, .16, .24], 2, 0, id % 9); o('box', -s * 3.58, .8, z + 1, .03, .5, 1.2, c, 0, 1.3); } },
    roof(z, id, c, w) { under(z, 10, c, id); const s = id % 2 ? 1 : -1, k = h1(id * 2.3); if (id % 2) { o('rbox', s * 4.1, .4, z, 1, 1.4, 1.5, [.34, .36, .42], 2, 0, id % 7); o('cyl', s * 4.1, 1.15, z, .7, .1, .7, DK, 0, 0, 0, 0, T * 5); } else { o('box', s * 3.9, 2, z, .09, 4.6, .09, MT); o('sphere', s * 3.9, 4.4, z, .24, .24, .24, [1, .2, .25], 0, 1 + 1.6 * max(0, sin(T * 4 + id))); } if (w === 3 && id % 3 === 0) for (const q of [-1, 1]) tm(R.op, 'box', q * 3.8, -.1, z, 0, 0, -q * .5, 1.6, .16, 8, [.7, .1, .14], 15, .1); },
    glass(z, id, c) { R.put(R.ad, 'vault', 0, -.3, z, 9.4, 12.6, 8.04, 0, c, .5, 1, 11); for (let i = 0; i <= 6; i++) { const a = i / 6 * 3.1416; o('box', cos(a) * 4.7, -.3 + sin(a) * 6.3, z - 4, .1, 2.5, .16, i % 2 ? c : WH, 0, 1.3, 0, 0, 0, a); } for (const s of [-1, 1]) o('box', s * 3.9, 3.2, z, .06, .06, 8, c, 0, 1.5); if (det) l('quad', 0, 5.6, z, 5, 1.6, 1, c, .16, 1); },
    broken(z, id, c) { for (const s of [-1, 1]) { const k = h1(id * 5.1 + s); if (k > .3) tm(R.op, 'box', s * (3.9 + k * .5), -.3 - k, z + k, k * .5, k, -s * (.4 + k * .5), 1.3, .3, 2.6, [.3, .3, .32], 21, 0, id % 9, .4); if (k > .55) for (let i = 0; i < 3; i++) tm(R.op, 'box', s * 3.6, .1 + i * .06, z - 2 + i * .5, .4 * i, 0, -s * (.6 + i * .3), .05, 1.3, .05, [.5, .26, .14], 2, 0); } if (id % 2 === 0) { const s = id % 4 ? 1 : -1; o('box', s * 3.6, .75, z, .12, 1.5, .12, MT); l('quad', s * 3.6, 1.7, z, .9, .9, 1, ORG, .7 + .7 * max(0, sin(T * 7 + id)), 3, 76); } if (det && h1(Math.floor(T * 3) + id) > .82) l('quad', (id % 2 ? 1 : -1) * 3.5, .3, z, 1.6, 1, 1, [1, .8, .4], 1.3, 7, id % 9); },
    ramp(z, id, c) { for (const s of [-1, 1]) { o('box', s * 3.75, .3, z, .2, .7, 8, [.3, .32, .4], 2, 0, id % 5); for (let k = 0; k < 2; k++) l('quad', s * 3.62, .35, z - 2 + k * 4, 1.5, .6, 1, c, .5 + .9 * max(0, sin(T * 6 - id - k * .5)), 3, 70, 1, -s * 1.35); } if (id % 2 === 0) { o('rbox', 0, -5, z, 1.2, 8.6, 1.2, DK, 2); o('torus', 0, -1.4, z, 2.4, 2.4, 2, c, 0, .8, 0, 0, 0, 0); } },
    service(z, id, c) { for (const s of [-1, 1]) { o('pipe', s * 3.95, .55, z, .6, .6, 8.02, [.3, .33, .42], 2, 0, id % 7); o('pipe', s * 4.05, 1.25, z, .34, .34, 8.02, s < 0 ? c : ORG, 2, .15); o('rbox', s * 4.5, 2.6, z - 4, .4, 6.6, .5, DK, 2); if (id % 2 === (s > 0 ? 1 : 0)) { o('torus', s * 3.6, .55, z, .8, .8, 2, c, 0, 1, 0, 0, 1.571); if (det) { const u = (T * .7 + h1(id)) % 1; l('quad', s * 3.7, .8 + u * 2.4, z + 1, .8 + u * 1.6, .8 + u * 1.6, 1, [.6, .7, .8], .3 * (1 - u), 1); } } } o('rbox', 0, 5.8, z - 4, 9.4, .4, .5, DK, 2); o('box', 0, 5.56, z - 4, 4, .06, .3, id % 5 === 0 && sin(T * 23) > .3 ? DK : c, 0, 1.6); },
    plat(z, id, c) { for (const s of [-1, 1]) { l('quad', s * 1.9, -1.7, z, 1.4, 2.6, 1, c, .7 + .3 * sin(T * 9 + id), 8, 0, 0, 0, 3.1416); o('cyl', s * 1.9, -.78, z, 1.3, .3, 1.3, DK, 2); } const y = sin(T * 1.4 + id) * .35, s = id % 2 ? 1 : -1; tm(R.op, 'octa', s * 4.8, 1.4 + y, z, 0, T * .6 + id, 0, .5, .9, .5, c, 0, 1.1); if (det) o('torus', s * 4.8, 1.4 + y, z, 1.4, 1.4, 1.2, MT, 0, .3, 0, 0, T); },
    hidden(z, id, c) { for (const s of [-1, 1]) { const k = h1(id * 7.7 + s); tm(R.op, 'rbox', s * 4.5, 1.6, z, 0, k * .4, -s * .1, 1.6, 5.2 + k * 1.6, 7.2, [.13, .15, .16], 21, 0, id % 13, .8); o('octa', s * 3.6, .6 + k, z + k * 3, .24, .6 + k * .5, .24, c, 22, .9); l('quad', s * 3.5, .7 + k, z + k * 3, 1.6, 1.6, 1, c, .45 + .25 * sin(T * 2 + id), 1); } if (id % 2 === 0) tm(R.op, 'rbox', 0, 6.3, z, 0, .1, .04, 9.4, 1, 2.2, [.13, .15, .16], 21, 0, id % 11, .8); }
  };
  function drawFork(f, d, view) {
    const zs = f.zs - d, zl = f.zl - d, G = N.Game, mine = G.fork === f, pick = mine ? G.br || G.choice || f.def : 0, col = N.Forks.COL;
    /* prilaz: strelice po podu teku ka granama, izabrana strana svetli jače */
    for (const s of [-1, 1]) { const c = col[s < 0 ? 0 : 1], on = pick === s ? 1 : pick ? .42 : .75; for (let z = zs + 1, i = 0; z < zl; z += 3.6, i++) if (z > -5 && z < min(view, 70)) l('floor', s * (1.5 + i * .02), .07, z, 1.7, 1, 1.7, c, on * (.55 + 1.1 * max(0, sin(T * 9 - i * .9))), 3, s < 0 ? 71 : 70); if (zl > -3 && zs < view) l('floor', s * 2.95, .06, (max(zs, -8) + zl) / 2, .3, 1, max(.1, zl - max(zs, -8)), c, on * 1.3, 2); }
    /* tabla L/D na početku svake grane i svetlosni stub koji ih razdvaja */
    const zg = zl + f.e * .72, g0 = Math.ceil((f.zl + 1) / 8) * 8; N.Forks.off(f, f.zl + f.e * .72, sp);
    if (zg > -10 && zg < view) {
      for (const s of [-1, 1]) { const c = col[s < 0 ? 0 : 1], on = pick === s ? 1.5 : pick ? .7 : 1; R.off = s * 512; o('rbox', s * 3.7, 2.8, zg, .5, 7, .6, MT, 2); o('box', s * 3.42, 2.8, zg - .2, .07, 6.6, .2, c, 0, 1.6 * on); o('rbox', s * .5, 6.2, zg, 6.9, 1.7, .5, DK, 2); o('box', s * .5, 5.3, zg - .2, 6.7, .1, .3, c, 0, 2 * on); l('quad', s * .1 - 1.5, 6.2, zg - .4, 1.5, 1.5, 1, c, 1.3 * on, 3, s < 0 ? 71 : 121 + 1); l('quad', s * .1 + 1.5, 6.2, zg - .4, 1.5, 1.5, 1, c, 1.3 * on, 3, s < 0 ? 121 : 70); }
      R.off = 0; if (sp[0] > 3.4) { o('octa', 0, 1.9, zg + 3, .9, 4.4, .9, WH, 0, 1.1, 0, 0, T); for (const s of [-1, 1]) l('quad', s * .5, 2, zg + 2.8, 2.2, 6, 1, col[s < 0 ? 0 : 1], .55, 1); }
    }
    /* ventilatori u procepu i izgled svake putanje */
    for (let z0 = g0; z0 < f.z1; z0 += 8) { const z = z0 + 4 - d; if (z < -12 || z > view + 4) continue; N.Forks.off(f, z0 + 4, sp); if (sp[0] < 5.6) continue; const id = Math.round(z0 / 8); if (id % 3 === 0 && det) fan(0, -2.6, z, 1.5, id % 2 ? col[1] : col[0]); for (const s of [-1, 1]) { R.off = s * 512; const q = N.Forks.route(f, s); if (q.hard) l('floor', 0, .035, z, 6, 1, 8, col[s < 0 ? 0 : 1], .05, 10); SKIN[q.skin](z, id, col[s < 0 ? 0 : 1], f.w); } R.off = 0; }
  }
  /* ── Veliko račvanje ── dve džinovske kapije, svaka sa svojim svetom, i kula koja seče stazu napola */
  const wcol = m => { const w = N.WORLDS[m.w]; return [N.rgb(w.css), N.rgb(w.css2)]; };
  function drawGrand(f, d, view, tr) {
    const zs = f.zs - d, zl = f.zl - d, G = N.Game, mine = G.fork === f, pick = mine ? G.br || G.choice || f.def : 0, col = N.Forks.COL;
    for (const s of [-1, 1]) { const c = col[s < 0 ? 0 : 1], on = pick === s ? 1.1 : pick ? .4 : .8; for (let z = zs + 1, i = 0; z < zl + 14; z += 3.2, i++) if (z > -5 && z < min(view, 90)) { R.off = z > zl ? s * 512 : 0; l('floor', z > zl ? 0 : s * (1.5 + i * .02), .07, z, 1.9, 1, 1.9, c, on * (.55 + 1.2 * max(0, sin(T * 10 - i * .9))), 3, s < 0 ? 71 : 70); } R.off = 0; if (zl > -3 && zs < view) l('floor', s * 2.95, .06, (max(zs, -8) + zl) / 2, .34, 1, max(.1, zl - max(zs, -8)), c, on * 1.4, 2); }
    /* najava: tri široka luka koji se razdvajaju na dve boje */
    for (let k = 0; k < 3; k++) { const z = zs + (zl - zs) * (.3 + k * .28); if (z < -10 || z > view) continue; for (const s of [-1, 1]) { const c = col[s < 0 ? 0 : 1], on = pick === s ? 2 : pick ? .7 : 1.3, x = 4.7 + k * .5; o('rbox', s * x, 3.2, z, .6, 8.4, .8, MT, 2, 0, 3); o('box', s * (x - .36), 3.2, z - .2, .08, 7.8, .3, c, 0, on); tm(R.op, 'box', s * (x / 2 + .1), 7.9 + k * .2, z, 0, 0, -s * .2, x + .3, .5, .7, MT, 2, 0); tm(R.op, 'box', s * (x / 2 + .1), 7.55 + k * .2, z - .3, 0, 0, -s * .2, x, .12, .3, c, 0, on); l('quad', s * 2.5, 6.2, z - .3, 1.9, 1.9, 1, c, on * .8, 3, s < 0 ? 71 : 70); } }
    const zg = zl + f.e * .9; if (zg > -14 && zg < view + 10) {
      /* kula u procepu */
      const ap = tr.path.apart(f.zl + f.e * .9) + 5; if (ap > 4) { o('octa', 0, 4, zg + 8, 2.4, 18, 2.4, WH, 22, .7, 0, 0, T * .4); o('octa', 0, 4, zg + 8, 3.2, 9, 3.2, [.1, .1, .2], 8, 0, 3, 0, -T * .6); for (let i = 0; i < 3; i++) o('torus', 0, 1 + i * 3.4, zg + 8, 4.6 - i * .9, 4.6 - i * .9, 3, col[i % 2], 0, 1.6, 0, 0, T * (i % 2 ? 1 : -1)); for (const s of [-1, 1]) l('quad', s * .9, 5, zg + 7, 7, 20, 1, col[s < 0 ? 0 : 1], .4, 1); l('quad', 0, 26, zg + 8, 2.4, 44, 1, WH, .5, 8); }
    }
    for (const s of [-1, 1]) { const m = N.Forks.route(f, s).map, [c, c2] = wcol(m); R.off = s * 512;
      for (const q of [.95, 2.2]) { const z = zl + f.e * q; if (z > -12 && z < view) GATE[m.gate](z, c, c2); }
      if (m.w !== f.w) { const z = zl + f.e * 1.5; if (z < view) TRANS.portal(z, { map: m }); }
      const zm = (f.zl + f.z1) / 2 - d; for (const q of [-.22, 0, .22]) { const z = zm + (f.z1 - f.zl) * q; if (z > -12 && z < view) GATE[m.gate](z, c2, c); }
      for (let z = f.z1 - d - f.e * 2.2, i = 0; z < f.z1 - d - 4; z += 3.4, i++) if (z > -5 && z < min(view, 80)) l('floor', 0, .07, z, 1.8, 1, 1.8, col[s < 0 ? 0 : 1], .4 + .8 * max(0, sin(T * 9 - i * .9)), 3, s < 0 ? 70 : 71); R.off = 0; }
  }
  D.skins = SKIN;

  /* ── Prelazi između svetova ── */
  const TRANS = {
    portal(z, g) {
      if (z < -14) return; const [c, c2] = css(g.map); o('torus', 0, 3.4, z, 13, 13, 13, c, 0, 1.6, 0, 0, 0, T); o('torus', 0, 3.4, z + .5, 14.6, 14.6, 12, DK, 2);
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + T * .5; o('box', cos(a) * 6.7, 3.4 + sin(a) * 6.7, z - .1, .3, i % 4 ? .9 : 1.9, .4, i % 2 ? c : c2, 0, 1.7, 0, 0, 0, a - 1.571); }
      l('quad', 0, 3.4, z + .2, 12, 12, 1, c, .42, 4); l('quad', 0, 3.4, z + .3, 26, 26, 1, c2, .4, 1); for (let i = 0; i < 4; i++) { const u = (T * .7 + i / 4) % 1; l('quad', 0, 3.4, z - .2 - u, 12.5 * (1 - u), 12.5 * (1 - u), 1, i % 2 ? c : c2, u * .9, 5); }
      for (let i = 0; i < 10; i++) { const u = (T * .5 + i * .1) % 1, a = i * 2.4 + u * 5, r = 9 * (1 - u) + .4; o('octa', cos(a) * r, 3.4 + sin(a) * r, z - 1 - (1 - u) * 6, .2, .2, .7, i % 2 ? c : c2, 0, 1.8); }
    },
    lift(z, g, view) { // lift kroz oblake: okno od okvira koje juri uvis
      const [c, c2] = css(g.map); for (let k = -3; k < 9; k++) { const zz = z + k * 5; if (zz < -10 || zz > view) continue; const cc = k % 2 ? c : c2; for (const s of [-1, 1]) { o('box', s * 4.6, 2.6, zz, .3, 7.4, .3, MT, 2); o('box', s * 4.42, 2.6, zz - .1, .06, 7, .12, cc, 0, 1.4 + max(0, sin(T * 10 - k)) * 1.2); o('box', s * 4.6, 6.2, zz + 2.5, .16, .16, 5.1, DK, 2); o('pipe', s * 3.9, .1, zz + 2.5, .16, .16, 5.1, cc, 24, 1.6, k); } o('box', 0, 6.3, zz, 9.5, .3, .3, MT, 2); l('quad', 0, 3, zz, 8.6, 6.6, 1, cc, .12, 4); }
      for (let i = 0; i < 12; i++) { const u = (T * 1.6 + i / 12) % 1, zz = z - 14 + (i * 13 % 50); if (zz > -8) l('box', (i % 2 ? 1 : -1) * (3.6 + i % 3), 9 - u * 14, zz, .06, 3.4, .06, i % 2 ? c : c2, .9 * (1 - abs(u * 2 - 1))); }
    },
    gateway(z, g) { // mehanička kapija: dva krila i zupčanici, otvara se kako prilaziš
      if (z < -14) return; const [c, c2] = css(g.map), k = N.smooth((58 - z) / 38), x = 2.35 + k * 5.2; for (const s of [-1, 1]) { o('rbox', s * x, 3.4, z, 4.6, 8, 1, MT, 2, 0, 4); o('box', s * (x - 2.24), 3.4, z - .3, .1, 7.6, .5, c, 0, 2.2); for (let i = 0; i < 4; i++) o('box', s * x, .8 + i * 1.7, z - .54, 3.8, .22, .1, c2, 14, 1); o('torus', s * x, 4, z - .7, 3.2, 3.2, 14, DK, 2, 0, 1, 0, 0, s * k * 9); for (let i = 0; i < 8; i++) { const a = i * .785 + s * k * 9; o('box', s * x + cos(a) * 1.6, 4 + sin(a) * 1.6, z - .7, .3, .5, .4, MT, 2, 0, 0, 0, 0, a - 1.571); } o('sphere', s * x, 4, z - .8, .8, .8, .5, c, 0, 1.5); o('rbox', s * 8.4, 3.6, z + 1.2, 6.6, 9.6, 1.2, DK, 2, 0, 6); }
      o('rbox', 0, 8, z + .6, 23, 1.6, 2, MT, 2, 0, 3); for (let i = -4; i <= 4; i++) o('box', i * 1.6, 7.2, z - .1, .9, .16, .3, i % 2 ? c : c2, 0, k > .9 ? 2 : max(.2, sin(T * 12 + i) * 2)); if (k < .98) l('quad', 0, 3.2, z - .8, 2.4 + k * 6, 7, 1, c, .7 * (1 - k * .5), 1);
    },
    tunnel(z, g) { if (z < -14) return; const [c, c2] = css(g.map); for (let i = 0; i < 3; i++) o('torus', 0, 2.6, z + i * 1.4, 10.4 - i * .5, 10.4 - i * .5, 9, i % 2 ? c2 : c, 0, 1.7, 0, 0, 0, T * (i % 2 ? -1 : 1)); l('quad', 0, 2.6, z + 1, 14, 14, 1, c, .5, 1); },
    corridor(z, g) { if (z < -14) return; const [c, c2] = css(g.map); o('torus', 0, 2.8, z, 11, 11, 11, c, 0, 1.7, 0, 0, 0, T); l('quad', 0, 2.8, z + .2, 10, 10, 1, c2, .35, 4); l('quad', 0, 2.8, z + .3, 22, 22, 1, c, .4, 1); }
  };
})(window.NR);
