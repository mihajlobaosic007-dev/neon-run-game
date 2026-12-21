/* NEON RUN – kadar: kamera, scena menija, scena trke, efekti na događaje */
'use strict';
(function (N) {
  const V = N.View = { mode: 'menu', t: 0, preview: null, spin: 0, yaw: Math.PI, dist: 4000, menuWorld: 0, focus: 0 };
  let R, F, G; const env = {}, gh = {}, ptmp = {};
  const p0 = { px: 0, py: 0 };
  V.setup = canvas => {
    R = N.R; F = N.FX; G = N.Game; if (!R.init(canvas)) return false;
    N.World.setup(); N.Entities.setup(); F.setup(); N.World.snap(V.menuWorld); hooks(); N.on('glRestored', () => { N.World.setup(); N.World.flush(); F._s = null; N.Entities.setup(); }); return true;
  };
  const skin = () => N.skinById(V.preview || N.Save.data.skin);
  const trailOf = sk => { const t = N.TRAILS.find(q => q.id === (V.previewTrail || N.Save.data.trail)); return t && t.k ? t : sk.trail; };
  const red = () => N.Save.data.settings.reduced;

  function hooks() {
    const at = o => [o.x, o.y + 1, Math.max(o.rel, .5)], P = () => G.p, C = c => N.rgb(c);
    N.on('start', () => { V.mode = 'run'; V.death = 0; F.clear(); N.World.snap(G.world); V.camX = 0; V.camY = 0; V.fov = 0; V.intro = 1; });
    N.on('coin', c => { F.burst(c.x, c.y, .3, [1, .8, .25], 4, 4, .2, 0, .35); F.add(c.x, c.y, .3, 0, 0, 0, .28, .3, [1, .85, .4], 3, 0, 0, .9); });
    N.on('jump', () => { F.ring(P().x, P().y, 0, C(skin().c[2]), .8, .35, 1); });
    N.on('land', v => { F.ring(P().x, P().y, 0, C(skin().c[2]), Math.min(1.3, v * .06), .35, 1); if (v > 18) { F.quake(.22); F.burst(P().x, P().y + .1, 0, C(skin().c[2]), 10, 5, .2, 0, .4); } V.dip = Math.min(.35, v * .02); });
    N.on('slide', () => F.burst(P().x, .1, 0, [1, .8, .45], 9, 4, .16, 4, .35));
    N.on('lane', d => F.burst(P().x - d * .3, P().y + .5, 0, C(skin().c[2]), 4, 3, .2, 0, .3));
    N.on('near', () => { F.ab = Math.max(F.ab, .035); F.punch = 1; F.burst(P().x, 1, .3, [.6, .95, 1], 14, 7, .22, 4, .4); });
    N.on('perfect', () => { F.ring(P().x, P().y + 1, .2, [.5, 1, .75], 1.5, .4); F.burst(P().x, P().y + .8, .2, [.5, 1, .75], 8, 5, .2, 4, .4); });
    N.on('combo', m => { const c = N.Runner.hue(.55 - m * .07); F.ring(P().x, 1, 0, c, 3, .5); F.ring(P().x, 1, 0, c, 2, .6, 1); F.burst(P().x, 1, 0, c, 16, 8, .28, 0, .6); F.punch = 1; });
    N.on('power', (id, it) => { const c = C(N.POWERS[id].color); F.ring(it.x, 1.2, .3, c, 4, .55); F.ring(it.x, 0, .3, c, 4, .6, 1); F.burst(it.x, 1.2, .3, c, 26, 9, .3, 0, .7); F.burst(it.x, 1.2, .3, c, 8, 7, .18, 1, .8); F.blink(c, .5); if (id === 'freeze') F.blink([.6, .9, 1], 1.1); });
    N.on('item', (id, it) => { const c = C({ gem: '#5cf2ff', cell: '#4dff9a', clock: '#ffffff', core: '#ffe14d' }[id]); F.ring(it.x, 1.2, .3, c, 2.4, .4); F.burst(it.x, 1.2, .3, c, 14, 7, .24, id === 'gem' ? 2 : 0, .55); });
    N.on('dash', () => { F.ab = .07; F.blink(C(skin().c[2]), .55); F.ring(P().x, 1, .5, C(skin().c[2]), 4, .4); F.quake(.3); });
    N.on('smash', (o, why) => { const [x, y, z] = at(o), c = why === 'shield' ? [.25, .9, 1] : o.k === 'L' ? [1, .55, .1] : o.k === 'H' ? [.25, .75, 1] : [1, .2, .35]; F.burst(x, y, z, [c, [.35, .35, .42]], 22, 11, .28, 1, .9); F.burst(x, y, z, c, 14, 9, .4, 0, .5); F.ring(x, y, z, c, 3.4, .45); F.quake(why === 'dash' ? .28 : .6); });
    N.on('shieldHit', () => { F.blink([.2, .8, 1], .9); F.ab = .06; });
    N.on('hurt', () => { F.blink([1, .1, .25], .9); F.ab = .09; F.quake(.85); F.edge = [.7, 0, .1]; });
    N.on('death', o => { V.death = .001; F.blink([1, .75, .8], 1.5); F.ab = .12; F.quake(1); const c = skin().c.slice(1).map(N.rgb); F.burst(P().x, P().y + 1, .3, c, 34, 11, .17, 1, 1.3); F.burst(P().x, P().y + 1, .3, [1, .25, .35], 26, 9, .5, 0, .8); F.ring(P().x, 1, .3, [1, .3, .4], 5, .6); });
    N.on('bounce', d => { F.quake(.4); F.burst(P().x - d * .4, 1, 0, [1, .8, .4], 10, 6, .16, 4, .35); });
    N.on('land3d', o => { F.quake(.35); F.burst(o.x, .3, o.rel, [[.5, .35, .28], [1, .3, .3]], 14, 7, .26, 1, .8); F.ring(o.x, 0, o.rel, [1, .4, .3], 3, .4, 1); });
    N.on('beamFire', () => { F.quake(.4); F.blink([1, .2, .4], .28); });
    N.on('world', (w, first) => { if (first) return; const c = C(N.WORLDS[w].css); F.blink([Math.max(c[0], .35), Math.max(c[1], .35), Math.max(c[2], .35)], 1.25); F.ab = .1; F.ring(0, 2, 1, c, 10, .8); F.burst(0, 2, 6, [c, C(N.WORLDS[w].css2)], 40, 14, .45, 0, 1); F.punch = 1.4; });
    N.on('bossStart', b => { F.quake(.5); F.edge = [.45, 0, .08]; });
    N.on('bossHit', b => { F.quake(.5); F.burst(b.x, b.y, b.z - 2, [C(b.def.color), [1, .9, .5]], 26, 13, .6, 0, .7); F.burst(b.x, b.y, b.z - 2, [.5, .5, .55], 12, 11, .4, 1, 1); });
    N.on('bossEnd', ({ win, b }) => { if (!win) return; F.quake(1); F.ab = .1; F.blink([1, .9, .7], 1.2); for (let i = 0; i < 3; i++) F.ring(b.x, b.y, b.z - 1, i % 2 ? [1, .8, .4] : C(b.def.color), 8 + i * 4, .7 + i * .2); F.burst(b.x, b.y, b.z - 2, [C(b.def.color), [1, .8, .3]], 70, 20, .9, 0, 1.2); F.burst(b.x, b.y, b.z - 2, [.4, .4, .48], 40, 18, .5, 1, 1.6); });
    N.on('eventEnd', e => { if (e.ok) F.burst(P().x, 1.4, 1, [[1, .85, .3], [.3, 1, .7]], 30, 9, .26, 1, 1.1); });
  }
  V.celebrate = c => { const q = N.rgb(c || '#ffd23e'); F.burst(0, 1.6, 0, [q, [1, 1, 1]], 46, 9, .2, 1, 1.4); F.ring(0, 1, 0, q, 3.4, .6); };

  /* Kamera zavisi od oblika ekrana: tri trake uvek staju u kadar */
  function camRun(dt, p, px, py, asp) {
    const c = R.cam, land = asp > 1, g = G; V.camX = N.damp(V.camX || 0, px, 9, dt); V.camY = N.damp(V.camY || 0, Math.max(0, py), 6, dt); V.dip = N.damp(V.dip || 0, 0, 10, dt); V.intro = N.damp(V.intro || 0, 0, 2.2, dt);
    const boost = g.invuln() ? 1 : 0; V.fov = N.damp(V.fov || 0, boost + N.clamp((g.speed - 14) / 20, 0, 1) * .5, 5, dt); const k = V.intro, calm = red() ? 0 : 1, d = 7.6;
    c.f = Math.min(1.72, d * asp / 2.55) * (1 - V.fov * .11 * calm + F.punch * .018 * calm); const hi = land ? 0 : N.clamp((.75 - asp) * 1.6, 0, .6);
    const sh = F.shake * F.shake * .5, w = V.t * 40; c.x = V.camX * .72 + Math.sin(w) * sh + k * 2.6; c.y = 4.1 + hi + V.camY * .55 - V.dip * .5 * calm + Math.cos(w * 1.3) * sh - k * 1.6; c.z = -d + V.fov * .5 * calm + k * 2.2;
    c.tx = V.camX * .82; c.ty = 1.25 + V.camY * .4 - hi * .4; c.tz = 7.5; c.roll = N.damp(c.roll, -p.lean * .02 * calm, 8, dt);
    c.bx = N.damp(c.bx, Math.sin(g.dist * .0031) * .00085 * calm, 1, dt); c.by = N.damp(c.by, -.00085, 1, dt);
  }
  function camMenu(dt, asp) { // lik okrenut kameri, prostor za naslov gore i dugmad dole
    const c = R.cam, land = asp > 1, s = V.focus; c.f = 1.75; c.roll = 0; const z = land ? -4.7 : -N.clamp(2.25 / Math.max(asp, .4), 4.4, 5.6) - .2; const o = V.offY === undefined ? 0 : V.offY; c.x = N.damp(c.x, land ? (V.offX || 0) : 0, 6, dt); c.y = N.damp(c.y, 1.25, 6, dt); c.z = N.damp(c.z, z + s * .5, 6, dt); c.tx = c.x; c.ty = N.damp(c.ty, .98 - o, 6, dt); c.tz = 0; c.bx = N.damp(c.bx, .0004, 2, dt); c.by = -.0006;
  }

  V.frame = dt => {
    const t = V.t = (V.t + dt) % 3600, run = V.mode === 'run' && G.p, live = run && G.state !== 'pause', D = live ? dt : 0, W = N.World, [w, h] = [R.gl.canvas.clientWidth, R.gl.canvas.clientHeight], asp = w / Math.max(h, 1), view = R.q.view;
    R.clear(); let dist, gates, p, px = 0, py = 0, sp = 0; const sk = skin();
    if (run) {
      const a = G.state === 'run' ? N.clamp(G.acc / N.STEP, 0, 1) : 1; dist = G.dist; p = G.p; px = N.lerp(p.px, p.x, a) + p.bump; py = N.lerp(p.py, p.y, a); sp = live ? G.speed : 0; gates = G.track.gates; W.blend(G.world, D);
      camRun(dt, p, px, py, asp);
      const fog = G.mods.includes('fog') ? 1.9 : 1; env.fogMul = fog;
      N.Entities.obstacles(G, t, view); N.Entities.coins(G, t, view); N.Entities.items(G, t, view); N.Entities.boss(G, t);
      drawRunner(sk, px, py, t, D, dist);
      if (G.mode === 'classic' && N.Save.data.settings.ghost && G.state === 'run' && N.Ghost.at(G.run.time, gh)) { const gz = gh.d - dist; if (gz > -5 && gz < 60) N.Runner.draw(GH, { x: gh.x, y: gh.y, z: gz, t, phase: gh.d * 1.05, air: gh.y > .1 ? 1 : 0, vy: 0, alpha: .32 }); }
    } else {
      const mv = V.still ? 0 : 7.5 * dt; V.dist -= mv; if (V.dist < 400) V.dist += 4800; dist = V.dist; sp = 0; W.blend(V.menuWorld, dt); gates = MG; MG[0].world = W.cur; camMenu(dt, asp);
      V.spin = N.damp(V.spin, 0, 1.6, dt); V.yaw += V.spin * dt; if (!V.hold && Math.abs(V.spin) < .3) V.yaw = N.damp(V.yaw, Math.PI + Math.sin(t * .5) * .45, 1.6, dt);
      V.phase = (V.phase || 0) + dt * 8.6; const j = V.pop || 0; V.pop = N.damp(j, 0, 6, dt);
      N.Runner.draw(sk, { x: 0, y: 0, z: 0, yaw: V.yaw, t, phase: V.phase, idle: V.still, scale: 1 + j * .12, alpha: V.lock ? .55 : 1 });
      const c = N.rgb(sk.c[2]); R.put(R.ad, 'floor', 0, .04, 0, 2.4, 1, 2.4, 0, c, .9, 1, 5); R.put(R.ad, 'floor', 0, .03, 0, 4.4, 1, 4.4, 0, c, .4, 1, 1); R.put(R.ad, 'quad', 0, 1, 1.2, 4.4, 4.8, 1, 0, c, .2, 1, 1);
      trailMenu(sk, t, dt);
    }
    F.update(D || (run ? 0 : dt), run ? sp * D : 0); F.draw(t); F.weather(W.cur, t, run ? D : dt, run ? sp * D : -7.5 * dt * (V.still ? 0 : 1), run ? sp : 0);
    W.draw(dist, gates, t, view);
    /* parametri kadra */
    const e = Object.assign(env, W.env); e.fogD = W.env.fogD * (e.fogMul && run ? e.fogMul : 1) * (view < 120 ? 1.2 : 1); e.t = t; e.dist = dist; e.gateZ = 1e5; e.roadA = e.roadB = W.cur;
    if (run) { let i = 0; while (i + 1 < gates.length && gates[i + 1].z - dist < -9) i++; e.roadA = gates[i].world; e.roadB = i + 1 < gates.length ? gates[i + 1].world : e.roadA; e.gateZ = i + 1 < gates.length ? gates[i + 1].z - dist : 1e5; }
    const fr = run && G.pow.freeze > 0, sl = run && G.pow.slow > 0; e.pulse = N.Audio ? N.Audio.beat() : 0; e.hot = run && G.boss && G.boss.state !== 'die' ? .7 + .3 * Math.sin(t * 6) : 0; e.tint = N.rgb(sk.c[2]);
    e.ab = red() ? 0 : F.ab + (sl ? .02 : 0) + (run && G.invuln() ? .02 : 0); e.blur = run && !red() ? N.clamp((G.invuln() ? .9 : 0) + (sp - 24) / 30, 0, 1) : 0; e.sat = G.state === 'dying' && run ? .55 : fr ? .8 : 1.12; e.flash = F.flash;
    e.edge = V.edge || (V.edge = [0, 0, 0]); const g = run && G.state === 'run' ? [fr ? .06 : sl ? .10 : 0, fr ? .22 : 0, fr ? .32 : sl ? .22 : 0] : [0, 0, 0]; if (run && ((G.mode === 'survival' && G.fuel < 25) || (G.clock > 0 && G.clock < 6))) g[0] += .25 + .2 * Math.sin(t * 9); for (let i = 0; i < 3; i++) e.edge[i] = g[i] + F.edge[i];
    R.frame(e);
  };
  const MG = [{ z: -1e9, world: 0 }], GH = N.SKINS.find(s => s.id === 'holo');

  function drawRunner(sk, px, py, t, dt, dist) {
    const p = G.p, inv = G.invuln(); V.slide = N.damp(V.slide || 0, p.slide > 0 ? 1 : 0, 20, dt || .016); V.air = N.damp(V.air || 0, p.air ? 1 : 0, 16, dt || .016); if (V.death) V.death = Math.min(1, V.death + dt * 3.2);
    const blinkOff = G.grace > 0 && G.state === 'run' && Math.sin(t * 42) > .2;
    N.Runner.draw(sk, { x: px, y: py, z: 0, t, phase: p.run * 1.05, lean: p.lean, air: V.air, vy: p.vy, slide: V.slide, boost: inv ? 1 : 0, death: V.death || 0, alpha: V.death ? 1 - V.death * .9 : blinkOff ? .35 : 1 });
    R.put(R.ad, 'floor', px, p.ground + .03, 0, 1.5, 1, 1.5, 0, N.rgb(sk.c[2]), .4 / (1 + py), 1, 1);
    if (!V.death && dt) F.trail(trailOf(sk), { x: px, y: py }, dist, t, dt, inv);
    const c = id => N.rgb(N.POWERS[id].color), Q = G.pow, end = v => (v < 2 ? .45 + .55 * Math.abs(Math.sin(t * 9)) : 1);
    if (Q.shield > 0) { const a = end(Q.shield); R.put(R.ad, 'sphere', px, py + .95, 0, 2.3, 2.5, 2.3, 0, c('shield'), .95 * a, 1, 11); R.put(R.ad, 'torus', px, py + .95, 0, 2.3, 2.3, 1, t * 2, c('shield'), .7 * a, 1, 0); }
    if (Q.magnet > 0) for (let i = 0; i < 3; i++) { const u = 1 - (t * 1.4 + i / 3) % 1; R.put(R.ad, 'floor', px, .07, 0, 6 * u, 1, 6 * u, 0, c('magnet'), (1 - u) * end(Q.magnet), 1, 5); }
    if (Q.double > 0) R.put(R.ad, 'torus', px, py + 2.35, 0, .7, .7, 1.4, t * 3, c('double'), end(Q.double), 1.3, 0);
    if (Q.multi > 0) for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.571; R.put(R.op, 'octa', px + Math.cos(a) * .95, py + 1 + Math.sin(t * 3 + i) * .3, Math.sin(a) * .95, .13, .22, .13, 0, c('multi'), 1, 2); }
    if (inv) { const k = Q.dash > 0 ? c('dash') : N.rgb(sk.c[2]); R.put(R.ad, 'cone', px, py + 1, 1.1, .1, .1, .1, 0, k, 0, 1); for (let i = 0; i < 3; i++) R.put(R.ad, 'quad', px, py + 1, .9 - i * .5, 1.9 + i * .5, 2.2 + i * .5, 1, 0, k, .34 - i * .09, 1, 5); R.put(R.ad, 'quad', px, py + 1, .6, 3.4, 3.4, 1, 0, k, .28, 1, 1); }
  }
  function trailMenu(sk, t, dt) { // prikaz traga iza lika u meniju
    const s = trailOf(sk), c1 = N.rgb(s.c[0]), c2 = N.rgb(s.c[1]);
    for (let i = 0; i < 9; i++) { const u = 1 - i / 9, z = .4 + i * .55; const c = s.k === 'rainbow' ? N.Runner.hue(t * .4 + i * .08) : i % 2 ? c1 : c2; for (const q of [-1, 1]) R.put(R.ad, 'floor', q * .17, .1, z, .2, 1, .58, 0, c, u * .8, 1, 0); }
    V.tm = (V.tm || 0) + dt * R.q.parts; if (V.tm > .05) { V.tm = 0; const m = { pixel: 1, glitch: 1, coins: 1, petals: 2, shards: 2, feathers: 2, bubbles: 3, rings: 3, stars: 4, bolt: 6 }[s.k] || 0; F.add((Math.random() - .5) * .7, Math.random() * 1.2, .3, (Math.random() - .5) * 1.2, Math.random() * 1.6, 2.4 + Math.random() * 2, .8, [.3, .13, .15, .25, .22, 0, .7][m], Math.random() < .5 ? c1 : c2, m, m === 1 || m === 2 ? 2 : -1); }
  }

  /* Sličice skinova za kolekciju */
  const cache = {}, TE = { thumb: 1, fog: [0, 0, 0], fogD: 0, amb: [.42, .42, .55], ground: [.16, .13, .22], left: [.1, .7, 1], right: [1, .25, .6], key: [.75, .75, .78], winA: [1, 1, 1], winB: [1, 1, 1], t: 1.3 };
  V.thumb = id => cache[id] || (cache[id] = R.thumb(200, 250, TE, c => { c.x = 0; c.y = 1.25; c.z = -4.3; c.tx = 0; c.ty = 1.04; c.tz = 0; c.f = 3.15; c.roll = 0; c.bx = c.by = 0; const sk = N.skinById(id); R.put(R.ad, 'quad', 0, 1.05, .9, 2.3, 2.7, 1, 0, N.rgb(sk.c[2]), .32, 1, 1); N.Runner.draw(sk, { x: 0, y: 0, z: 0, yaw: Math.PI - .5, t: 1.3, phase: 1.05 }); }));
  V.toScreen = (x, y, z) => R.project(x, y, z, ptmp);
})(window.NR);
