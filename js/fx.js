/* NEON RUN – čestice, tragovi trkača, vremenske prilike, podrhtavanje i bljeskovi */
'use strict';
(function (N) {
  const F = N.FX = { shake: 0, flash: [0, 0, 0], ab: 0, edge: [0, 0, 0], punch: 0 }, MAX = 420; let R, n = 0;
  const P = []; for (let i = 0; i < MAX; i++) P.push({}); // fiksan broj, bez novih objekata u igri
  const rnd = (a, b) => a + Math.random() * (b - a);
  F.setup = () => { R = N.R; };
  F.clear = () => { n = 0; F.shake = 0; F.flash = [0, 0, 0]; F.edge = [0, 0, 0]; F.ab = 0; F.punch = 0; hist.n = 0; };
  const reduced = () => N.Save.data.settings.reduced;
  F.quake = a => { if (!reduced()) F.shake = Math.min(1, Math.max(F.shake, a)); };
  F.blink = (c, k) => { k *= reduced() ? .25 : 1; for (let i = 0; i < 3; i++) F.flash[i] = Math.max(F.flash[i], c[i] * k); };

  /* m: 0 sjaj, 1 komad (kocka), 2 kristal, 3 krug, 4 varnica */
  const add = (x, y, z, vx, vy, vz, life, size, c, m = 0, g = 0, drag = 0, grow = 0) => { if (n >= MAX * R.q.parts) return; const p = P[n++]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.l = p.L = life; p.s = size; p.c = c; p.m = m; p.g = g; p.d = drag; p.w = grow; p.a = Math.random() * 6.3; p.va = rnd(-7, 7); };
  F.add = add;
  F.burst = (x, y, z, c, k, sp = 6, size = .35, m = 0, life = .6) => { k = Math.ceil(k * R.q.parts); for (let i = 0; i < k; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), v = sp * rnd(.35, 1); add(x, y, z, Math.cos(a) * q * v, u * v + 1.5, Math.sin(a) * q * v, life * rnd(.6, 1.2), size * rnd(.6, 1.3), Array.isArray(c[0]) ? c[i % c.length] : c, m, m ? 16 : 5, 1.6); } };
  F.ring = (x, y, z, c, s = 2, life = .45, flat = 0) => add(x, y, z, 0, 0, 0, life, s * .25, c, flat ? 5 : 3, 0, 0, s * 2.6);
  F.count = () => n;

  /* ── Trag: istorija položaja stopala ── */
  const HN = 26, hist = { x: new Float32Array(HN), y: new Float32Array(HN), d: new Float32Array(HN), n: 0, i: 0 }; let acc = 0;
  F.trail = (st, p, dist, t, dt, dashing) => { // st: {k, c:[boja1, boja2]}
    const c1 = N.rgb(st.c[0]), c2 = N.rgb(st.c[1]);
    if (hist.n === 0 || dist - hist.d[(hist.i + HN - 1) % HN] > .34 || dist < hist.d[(hist.i + HN - 1) % HN] - 2) { hist.x[hist.i] = p.x; hist.y[hist.i] = p.y; hist.d[hist.i] = dist; hist.i = (hist.i + 1) % HN; hist.n = Math.min(HN, hist.n + 1); }
    const rib = st.k === 'ribbon' || st.k === 'rainbow' || dashing, L = hist.n; let px = p.x, py = p.y, pz = 0;
    for (let k = 1; k < L; k++) { const j = (hist.i - k + HN) % HN, x = hist.x[j], y = hist.y[j], z = hist.d[j] - dist, u = Math.pow(Math.max(0, 1 + z / 6.5), 1.3); if (z < -6.5) break; const c = st.k === 'rainbow' ? N.Runner.hue(t * .4 + k * .05) : k % 2 ? c1 : c2, dz = Math.max(.05, pz - z);
      if (rib) { for (const s of [-1, 1]) R.put(R.ad, 'floor', (x + px) / 2 + s * .17, (y + py) / 2 + .12, (z + pz) / 2, .05 + .13 * u, 1, dz, 0, c, u * (dashing ? 1.4 : .8), 1, 0); R.put(R.ad, 'floor', (x + px) / 2, (y + py) / 2 + .08, (z + pz) / 2, 1.1 * u, 1, dz, 0, c, u * .1, 1, 0); if (dashing) R.put(R.ad, 'quad', x, y + 1, z, 1.3 * u, 2.1 * u, 1, 0, c, u * .28, 1, 1); }
      else R.put(R.ad, 'floor', (x + px) / 2, (y + py) / 2 + .1, (z + pz) / 2, .3 * u, 1, dz, 0, c, u * .4, 1, 0);
      px = x; py = y; pz = z; }
    acc += dt * R.q.parts * (dashing ? 2 : 1); const X = () => p.x + rnd(-.22, .22), Y = () => p.y + rnd(.05, .5);
    const every = { flame: .022, smoke: .05, pixel: .035, dots: .05, bubbles: .06, snow: .045, petals: .06, bolt: .07, shards: .055, rings: .16, stars: .04, glitch: .045, coins: .07, feathers: .09, rainbow: .06, ribbon: .09 }[st.k] || .08;
    while (acc > every) {
      acc -= every; const c = Math.random() < .5 ? c1 : c2, vz = -rnd(5, 9);
      switch (st.k) {
        case 'flame': add(X(), Y(), -.1, rnd(-.5, .5), rnd(1, 2.6), vz, .45, .6, c, 0, -3, 0, -.5); break;
        case 'smoke': add(X(), Y(), -.1, rnd(-.5, .5), rnd(.3, 1), vz * .8, .9, .45, c, 0, 0, 1, 1); break;
        case 'pixel': case 'glitch': add(X() + (st.k === 'glitch' ? rnd(-.5, .5) : 0), Y() + rnd(0, .8), -.1, rnd(-1, 1), rnd(0, 2), vz, .6, st.k === 'glitch' ? .2 : .13, c, 1, 3); break;
        case 'bubbles': add(X(), Y(), -.1, rnd(-.6, .6), rnd(.8, 2), vz * .8, .9, rnd(.15, .4), c, 3, -1); break;
        case 'snow': case 'dots': case 'stars': add(X(), Y() + rnd(0, .7), -.1, rnd(-.8, .8), rnd(-.2, 1.4), vz * .9, .9, st.k === 'stars' ? rnd(.12, .4) : .24, c, st.k === 'stars' ? 4 : 0, st.k === 'snow' ? 2 : 0); break;
        case 'petals': case 'feathers': add(X(), Y() + rnd(.2, 1), -.1, rnd(-1.4, 1.4), rnd(.3, 1.8), vz * .85, 1.1, st.k === 'petals' ? .16 : .24, c, 2, 2.4); break;
        case 'shards': add(X(), Y(), -.1, rnd(-1.4, 1.4), rnd(1, 3.2), vz * .85, .7, .2, c, 2, 9); break;
        case 'coins': add(X(), Y(), -.1, rnd(-1, 1), rnd(1.5, 3.4), vz * .85, .7, .16, c, 1, 9); break;
        case 'rings': add(p.x, p.y + .9, -.2, 0, 0, vz * .8, .6, .5, c, 3, 0, 0, 1.6); break;
        case 'bolt': add(p.x + rnd(-.5, .5), p.y + rnd(.3, 1.3), -.2, 0, 0, vz * .6, .18, rnd(.7, 1.3), c, 6); break;
        default: add(X(), Y(), -.1, rnd(-.4, .4), rnd(0, 1), vz, .6, .2, c);
      }
    }
  };

  F.update = (dt, dz) => {
    for (let i = 0; i < n; i++) { const p = P[i]; p.l -= dt; if (p.l <= 0 || p.z < -9) { P[i] = P[--n]; P[n] = p; i--; continue; } const k = p.d ? Math.exp(-p.d * dt) : 1; p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt - dz * (p.m === 5 ? 1 : .35); if (p.y < .06 && p.g > 0) { p.y = .06; p.vy *= -.4; } p.a += p.va * dt; }
    F.shake = Math.max(0, F.shake - dt * 2.6); F.ab = N.damp(F.ab, 0, 5, dt); F.punch = N.damp(F.punch, 0, 7, dt); for (let i = 0; i < 3; i++) { F.flash[i] = N.damp(F.flash[i], 0, 9, dt); F.edge[i] = N.damp(F.edge[i], 0, 4, dt); }
  };
  const S = () => F._s || (F._s = new R.Stack());
  F.draw = t => {
    for (let i = 0; i < n; i++) { const p = P[i], u = p.l / p.L, s = Math.max(.01, p.s + p.w * (1 - u));
      switch (p.m) {
        case 0: R.put(R.ad, 'quad', p.x, p.y, p.z, s * 2, s * 2, 1, 0, p.c, u * 1.2, 1, 1); break;
        case 1: case 2: { const q = S().id().t(p.x, p.y, p.z).rx(p.a).ry(p.a * .7); R.putM(R.op, p.m === 1 ? 'box' : 'octa', q.m, s * (.3 + u * .7), s * (.3 + u * .7) * (p.m === 2 ? 1.5 : 1), s * (.3 + u * .7) * (p.m === 2 ? .4 : 1), p.c, 1, 1.1); break; }
        case 3: R.put(R.ad, 'quad', p.x, p.y, p.z, s * 2, s * 2, 1, 0, p.c, u * 1.3, 1, 5); break;
        case 4: { const w = s * (.6 + .4 * Math.sin(t * 20 + p.a)); R.put(R.ad, 'quad', p.x, p.y, p.z, w * 2.6, w * .35, 1, 0, p.c, u * 1.5, 1, 1); R.put(R.ad, 'quad', p.x, p.y, p.z, w * .35, w * 2.6, 1, 0, p.c, u * 1.5, 1, 1); break; }
        case 5: R.put(R.ad, 'floor', p.x, p.y + .05, p.z, s * 2, 1, s * 2, 0, p.c, u * 1.3, 1, 5); break;
        case 6: R.put(R.ad, 'quad', p.x, p.y, p.z, s, s * .7, 1, 0, p.c, u * 1.6, 1, 7, 2, 1, p.a); break;
      } }
  };

  /* ── Vazduh u svetu: kiša, pepeo, latice, bitovi, prašina ── */
  const WX = 90, wx = Array.from({ length: WX }, () => ({ x: rnd(-9, 9), y: rnd(0, 11), z: rnd(-5, 42), s: Math.random(), a: rnd(0, 6) }));
  F.weather = (w, t, dt, dz, speed) => {
    const k = Math.floor(WX * R.q.parts * (reduced() ? .5 : 1)), W = N.WORLDS[w].id, st = N.clamp((speed - 12) / 22, 0, 1);
    for (let i = 0; i < k; i++) { const p = wx[i]; p.z -= dz; let vy = 0, vx = 0;
      if (W === 'mega') vy = -17; else if (W === 'japan') { vy = -.9; vx = Math.sin(t + p.a) * .9; } else if (W === 'waste') { vy = .18 + p.s * .3; vx = Math.sin(t * .7 + p.a) * .8; } else if (W === 'volcano') { vy = 1.2 + p.s * 2; vx = Math.sin(t * 2 + p.a) * .9; } else if (W === 'frost') { vy = -2.2 - p.s * 2; vx = 1.7 + Math.sin(t + p.a) * .8; } else if (W === 'quantum') vy = .9 + p.s * 1.6; else if (W === 'space') vy = Math.sin(t + p.a) * .1; else vy = -.3;
      p.x += vx * dt; p.y += vy * dt; if (p.z < -6) { p.z += 46; p.x = rnd(-9, 9); } if (p.z > 42) p.z -= 46; if (p.y < 0) p.y += 11; if (p.y > 11) p.y -= 11; if (p.x > 9) p.x -= 18; if (p.x < -9) p.x += 18; if (Math.abs(p.x) < 1.2 && p.y < 5.5 && p.z < 3) continue;
      if (W === 'mega') R.put(R.ad, 'quad', p.x, p.y, p.z, .035, .9 + st * .4, 1, 0, [.45, .75, 1], .42, 1, 0);
      else if (W === 'japan') { const q = S().id().t(p.x, p.y, p.z).rx(t * 2 + p.a).ry(p.a); R.putM(R.op, 'octa', q.m, .15, .05, .2, [1, .55, .75], 1, .55); }
      else if (W === 'waste') R.put(R.ad, 'quad', p.x, p.y, p.z, .09 + p.s * .12, .09 + p.s * .12, 1, 0, p.s > .7 ? [1, .8, .35] : [.45, 1, .55], .5 + .4 * Math.sin(t * 2 + p.a), 1, 1);
      else if (W === 'volcano') R.put(R.ad, 'quad', p.x, p.y, p.z, .09 + p.s * .15, .09 + p.s * .15, 1, 0, p.s > .5 ? [1, .4, .08] : [1, .75, .2], .95, 1, 1);
      else if (W === 'frost') R.put(R.ad, 'quad', p.x, p.y, p.z, .07 + p.s * .1, .07 + p.s * .1, 1, 0, [.85, .95, 1], .8, 1, 1);
      else if (W === 'quantum') R.put(R.op, 'box', p.x, p.y, p.z, .06 + p.s * .1, .06 + p.s * .1, .06, t + p.a, p.s > .5 ? [.5, 1, .9] : [.8, .55, 1], 1, 1.4);
      else R.put(R.ad, 'quad', p.x, p.y, p.z, .06, .06, 1, 0, [.7, .9, 1], .5, 1, 1);
    }
    if (st > .15 && !reduced()) for (let i = 0; i < 14 * R.q.parts; i++) { const p = wx[i], z = ((p.z * 3 - t * speed * 2.4 + i * 17) % 70 + 70) % 70 - 6, s = i % 2 ? 1 : -1; R.put(R.ad, 'box', s * (3.6 + p.s * 4), .4 + (i % 7) * .9, z, .03, .03, 3 + st * 6, 0, N.World.env[s < 0 ? 'left' : 'right'], st * .5, 1, 0); }
  };
})(window.NR);
