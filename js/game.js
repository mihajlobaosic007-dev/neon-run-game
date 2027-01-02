/* NEON RUN – simulacija: igrač, sudari, combo, powerupi, događaji, bosovi, pravila režima.
   Fiksni korak 1/120 s, bez zavisnosti od grafike/zvuka (sve ide preko N.emit). */
'use strict';
(function (N) {
  const STEP = N.STEP = 1 / 120, G = 44, V0 = 13.3, H_STAND = 1.72, H_SLIDE = .78, SLIDE_T = .62, AHEAD = 215;
  const g = N.Game = { state: 'idle', run: null, track: null, p: null, boss: null };

  g.start = function (mode, opt = {}) {
    /* opt.cfg: početno stanje trke koju server ponavlja. Sve što utiče na stazu mora da bude u g.cfg, inače rezultat ne bi bio isti. */
    const mp = g.mp = opt.mp || null, s = opt.cfg || N.Save.data, cfg = mode === 'daily' ? opt.daily || N.dailyConfig(N.bgDay()) : null, day = cfg ? cfg.day : N.bgDay();
    const seed = opt.seed !== undefined ? opt.seed : cfg ? cfg.seed : (Math.random() * 4294967296) >>> 0;
    const M = s.maps, world = opt.world !== undefined ? opt.world : cfg ? cfg.world : mode === 'boss' ? 0 : undefined, map = opt.map || (opt.tutorial ? 'city1' : undefined);
    g.hold = false; g.mode = mode; g.mods = cfg ? cfg.mods : [];
    g.tut = !!opt.tutorial;
    g.track = new N.Track({ seed, mode, world, map, recent: cfg || mp ? [] : M.recent, recentCh: cfg || mp ? [] : M.ch, mods: g.mods, level: mp ? 10 : s.level, tutorial: g.tut }); g.log = []; g.cfg = mp || cfg ? null : { m: mode, s: seed, l: s.level, r: M.recent.slice(), c: M.ch.slice(), t: g.tut ? 1 : 0, p: map || '' }; g.world = g.track.world; g.map = g.track.map; g.ch = null; g.rew = null; g.far = 0; g.grav = 1; g.ice = false; g.fly = 0; g.win = false;
    g.dist = 0; g.speed = 0; g.time = 0; g.acc = 0; g.md = 0; g.ts = 1; g.stateT = 0; g.segI = -1; g.seg = null; g.ev = null; g.boss = null; g.hint = '';
    g.p = { lane: 1, from: 1, x: 0, px: 0, y: 0, py: 0, vy: 0, air: false, slide: 0, jumpBuf: 0, slideBuf: 0, laneT: -9, leftLane: 1, jumpT: -9, slideT: -9, h: H_STAND, ground: 0, lean: 0, bump: 0, run: 0, slam: false, fall: 0 };
    g.pow = {}; Object.keys(N.POWERS).forEach(k => { g.pow[k] = 0; });
    g.energy = 35; g.runS = 0; g.dashT = 0; g.grace = 0; g.chain = 0; g.mult = 1; g.comboT = 0; g.coinStreak = 0; g.coinT = 0; g.hitstop = 0;
    g.clock = mode === 'time' ? 75 : mode === 'coin' ? 60 : 0; g.lives = mode === 'boss' ? 3 : mp ? N.MP.LIVES[mode] || 1 : 1; g.fuel = 100;
    g.tick = 0; g.finTick = 0; g.outTick = 0; g.down = false; g.catchTo = 0; g.frost = 0; g.mirror = 0; g.imm = 0; g.heal = 0; g.ab = mp && mode === 'arena' ? ['a', 'b'].map(k => ({ id: N.MP.loadout(mp.loadout)[k], cd: 6 })) : null;
    g.run = { mode, day, seed, score: 0, coins: 0, bonusCoins: 0, dist: 0, time: 0, dodged: 0, jumps: 0, slides: 0, dashes: 0, near: 0, perfects: 0, powers: 0, pu: 0, puUsed: 0, rewinds: 0, forks: 0, grand: 0, combo: 1, bosses: 0, bossSeen: 0, events: 0, cleanDist: 0, topSpeed: 0, worldN: 0, worldsSeen: [N.WORLDS[g.world].id], mapsSeen: [g.map.id], map: g.map.id, challenges: 0, falls: 0, chs: [], hits: 0, cause: '', settled: false }; if (mp) Object.assign(g.run, { mp: true, casts: 0, hitsBy: 0, downs: 0 });
    N.PU.reset(g); g.cleanFrom = 0; g.ghostRec = []; g.ghostT = 0;
    g.track.gen(AHEAD);
    g.speed = g.track.speedAt(0) * .6;
    g.state = 'run'; N.emit('start', g.run); N.emit('world', g.world, true); N.emit('map', g.map, true);
  };

  const now = () => g.time;
  const running = () => g.state === 'run' && !g.rew && !g.rw && !g.down && !g.catchTo && !(g.stun > 0); // zaleđen ili ošamućen igrač nema kontrolu
  const here = o => !o.br || o.br === g.br; // da li je predmet na mojoj grani računanja


  /* ── Komande igrača: primenjuju se odmah, bez čekanja na animaciju ── */
  g.move = d => {
    if (!running()) return;
    const p = g.p, n = p.lane + d; if (g.fork && g.dist < g.fork.zl && g.choice !== d) { g.choice = d; N.emit('choice', d, g.fork); }
    if (n < 0 || n > 2) { p.bump = d * .25; N.emit('edge', d); return; }
    p.leftLane = Math.round(N.clamp(p.x / N.LANE + 1, 0, 2)); p.from = p.lane; p.lane = n; p.laneT = now(); N.emit('lane', d);
  };
  function doJump() { const p = g.p; p.vy = V0; p.air = true; p.slide = 0; p.jumpBuf = 0; p.jumpT = now(); p.slam = false; g.run.jumps++; N.emit('jump'); }
  function doSlide() { const p = g.p; p.slide = SLIDE_T; p.slideBuf = 0; p.slideT = now(); g.run.slides++; N.emit('slide'); }
  g.jump = () => { if (!running() || g.fly) return; if (!g.p.air) doJump(); else g.p.jumpBuf = .16; };
  g.slide = () => { if (!running() || g.fly) return; const p = g.p; if (p.air) { p.vy = Math.min(p.vy, -26); p.slam = true; p.slideBuf = .4; } else doSlide(); };
  g.dash = () => {
    if (!running()) return false;
    if (g.energy < 100 || g.dashT > 0) { N.emit('dashNo'); return false; }
    g.energy = 0; g.dashT = 1.05; g.run.dashes++; N.emit('dash'); return true;
  };
  g.invuln = () => g.dashT > 0 || g.god > 0 || g.pow.dash > 0 || g.catchTo > 0;

  /* ── Komande po broju: trka uživo ih beleži uz korak, da server može da ponovi istu trku ── */
  g.input = code => { if (g.state !== 'run') return; if (g.mp) { if (g.hold) return; } else g.log.push(g.tick, code); if (g.onInput) g.onInput(g.tick, code); g.apply(code); };
  g.apply = (code, arg) => {
    switch (code) { case 1: return g.move(-1); case 2: return g.move(1); case 3: return g.jump(); case 4: return g.slide(); case 5: return g.dash(); case 6: return cast(0); case 7: return cast(1); case 8: case 9: if (running()) N.PU.use(g, code - 8); return; case 10: case 11: if (g.state === 'run') N.PU.replace(g, code - 10); return; }
    if (g.mp && code >= 20) effect(N.MP.FXN[code], arg || 0);
  };
  function cast(i) {
    const a = g.ab && g.ab[i]; if (!a || !running()) return; if (a.cd > 0) { N.emit('abNo', i); return; }
    const d = N.MP.ABIL[a.id]; a.cd = d.cd; g.run.casts++;
    if (a.id === 'shield') g.pow.shield = Math.max(g.pow.shield, d.dur); else if (a.id === 'boost') { g.dashT = Math.max(g.dashT, d.dur); N.emit('dash'); } else if (a.id === 'mirror') g.mirror = d.dur;
    N.emit('cast', a.id, i);
  }
  /* Dejstvo koje stiže sa servera: napad, oživljavanje, nagrada tima */
  function effect(k, arg) {
    const p = g.p; if (g.state !== 'run') return;
    if (N.PU.FLY[k] || k === 'swap' || k === 'mineR' || k === 'mineG' || k === 'puOk' || k === 'puNo') return N.PU.fx(g, k, arg);
    if (k === 'revive') { if (!g.down) return; g.down = false; g.lives = 2; g.grace = 2.5; p.fall = 0; p.y = Math.max(p.y, .1); p.vy = V0 * .7; p.air = true; if (arg > g.dist + 45) { g.catchTo = arg - 20; if (g.ch && g.ch.state !== 'done') { g.ch.state = 'done'; g.ch.paid = true; } } N.emit('revive', g.catchTo > 0); return; }
    if (k === 'gift') { energy(100); g.pow.magnet = Math.max(g.pow.magnet, 6); N.emit('gift'); return; }
    if (k === 'refund') { if (g.ab) g.ab[0].cd = Math.min(g.ab[0].cd, 3); N.emit('refund'); return; }
    if (k === 'heal') { const c = Math.min(N.MP.DRAIN, arg); addCoins(c); heal(c); N.emit('stole', c); return; }
    if (g.imm > 0) { N.emit('fxBlock', k, 'imm'); return; }
    if (g.mirror > 0) { g.mirror = 0; g.imm = 1; N.emit('reflect', k); return; }
    if (g.pow.shield > 0) { g.pow.shield = 0; g.imm = 2; N.emit('fxBlock', k, 'shield'); return; }
    g.imm = N.MP.IMMUNE; g.run.hitsBy++;
    if (k === 'emp') { g.energy = 0; breakCombo(); for (const q in g.pow) if (q !== 'shield' && g.pow[q] > 0) { g.pow[q] = 0; N.emit('powerEnd', q); } } else if (k === 'frost') g.frost = N.MP.ABIL.frost.dur;
    else if (k === 'drain') { const c = Math.min(g.run.coins, N.MP.DRAIN); g.run.coins -= c; N.emit('drained', c); }
    N.emit('attacked', k);
  }
  function heal(n) { if (g.mode !== 'arena') return; g.heal += n; if (g.heal >= N.MP.HEAL_COINS) { g.heal -= N.MP.HEAL_COINS; if (g.lives < N.MP.LIVES.arena) { g.lives++; N.emit('lifeUp'); } } }
  g.scoreMul = () => (g.mult + (g.pow.multi > 0 ? 2 : 0)) * (g.pow.double > 0 ? 2 : 1) * (g.ev && g.ev.id === 'double' ? 2 : 1);
  const score = (n, mul = true) => { const v = n * (mul ? g.scoreMul() : 1); g.run.score += v; return Math.round(v); };
  const energy = n => { const b = g.energy; g.energy = Math.min(100, g.energy + n); if (b < 100 && g.energy >= 100) N.emit('dashReady'); };

  /* ── Combo ── */
  function chain(n, fill) {
    const f = (g.pow.multi > 0 ? 2 : 1) * (g.mods.includes('combo') ? 2 : 1);
    g.chain += n * f; g.comboT = Math.min(1, g.comboT + fill);
    let m = 1; while (m < 8 && g.chain >= N.COMBO_STEPS[m]) m++;
    if (m > g.mult) { g.mult = m; g.comboT = 1; g.run.combo = Math.max(g.run.combo, m); N.emit('combo', m); }
  }
  function breakCombo() { if (g.mult > 1) N.emit('comboLost', g.mult); g.mult = 1; g.chain = 0; g.comboT = 0; }

  /* ── Sudar ── */
  function kill(o, why) { o.dead = true; o.vis = 0; N.emit('smash', o, why); }
  function hit(o) {
    if (g.invuln()) { kill(o, 'dash'); score(25); chain(1, .2); return; }
    if (g.grace > 0) return;
    if (o.row) o.row.hit = true;
    if (g.pow.shield > 0) { g.pow.shield = 0; g.grace = 1; kill(o, 'shield'); N.emit('shieldHit', o); return; }
    g.run.hits++; endClean(); if (g.ev) g.ev.failed = true;
    const lost = g.mult; breakCombo(); g.run.cause = o.t; const pit = o.t === 'gap' || o.t === 'void' || o.t === 'crumble';
    if (g.tut && o.row && o.row.hint) return stumble(o, 'Probaj opet'); // u vežbi se ne gubi trka
    if (g.mode === 'time') { g.clock = Math.max(0, g.clock - 5); return stumble(o, '−5 s'); }
    if (g.mode === 'coin') { const c = Math.min(g.run.coins, Math.max(5, Math.floor(g.run.coins * .1))); g.run.coins -= c; return stumble(o, '−' + c); }
    if (g.mode === 'survival') { g.fuel -= 30; if (g.fuel > 0) return stumble(o, '−30%'); }
    if (g.mode === 'boss') { g.lives--; if (g.lives > 0) return stumble(o, '−1 ♥'); }
    if (mp()) { if (g.mode === 'race') return stumble(o, 'SUDAR'); g.lives--; if (g.lives > 0) return stumble(o, '−1 ♥'); if (N.PU.second(g, lost)) { g.lives = 1; return; } if (g.mode === 'coop') { stumble(o, ''); return goDown(); } g.outTick = g.tick; }
    if (!mp() && N.PU.second(g, lost)) { if (g.mode === 'boss') g.lives = 1; return; }
    if (pit) { g.p.fall = 1; g.p.vy = Math.min(g.p.vy, 0); }
    g.state = 'dying'; g.stateT = 0; N.emit('death', o, lost);
  }
  function stumble(o, txt) { g.grace = 1.3; g.hitstop = .07; g.speed *= .55; kill(o, 'hit'); if (o.y0 < -9) { const p = g.p; p.vy = V0; p.air = true; p.slide = 0; p.y = Math.max(p.y, .1); if (o.row && o.open) { p.lane = o.row.path; p.laneT = now(); } } N.emit('hurt', o, txt); }
  function endClean() { g.run.cleanDist = Math.max(g.run.cleanDist, g.dist - g.cleanFrom); g.cleanFrom = g.dist; }

  const mp = () => !!g.mp;
  function goDown() { g.down = true; g.inc.length = 0; g.mines.length = 0; N.PU.clearHist(g); g.run.downs++; g.dashT = 0; for (const k in g.pow) g.pow[k] = 0; N.emit('down'); }

  /* ── Pokretne prepreke ── */
  function moveObs(o, dt, frozen) {
    const rel = o.z - g.dist; o.rel = rel;
    if (o.dead) { return; }
    switch (o.m) {
      case 'sweep': { const w = .5 + .5 * N.sin(g.md * o.f + o.ph); o.x = N.lerp(o.xa, o.xb, w); break; }
      case 'on': if (frozen) o.off = N.damp(o.off, 0, 3, dt); o.rel = rel * (1 + o.kf * o.off); break;
      case 'fall': { const tt = rel / Math.max(g.speed, 8), y = tt > 1.15 ? 18 : tt > .6 ? 18 * ((tt - .6) / .55) * ((tt - .6) / .55) : 0; if (frozen) { o.hold = true; } else { if (o.hold && rel < g.speed * .5) o.off = 0; o.hold = false; if (y === 0 && !o.fired && rel > 0) { o.fired = true; N.emit('land3d', o); } o.y = y; } o.tele = N.clamp((1.9 - tt) / .5, 0, 1); break; }
      case 'proj': { const u = N.clamp(rel / o.r0, 0, 1.2); o.vis = u < 1 ? 1 : 0; if (u < 1 && !o.fired) { o.fired = true; N.emit('bossFire', o); } o.u = u; if (g.boss) { o.x = N.lerp(o.x0, g.boss.x + (o.k === 'X' ? 0 : o.x0), u * u); o.y = o.t === 'orb' ? g.boss.y * u * .8 : 0; } break; }
      case 'beam': { const t0 = o.v * 1.05; o.tele = N.clamp(1 - rel / t0, 0, 1); o.vis = rel < t0 ? 1 : 0; const on = rel <= 0 && rel > -o.len; if (on && !o.fired) { o.fired = true; N.emit('beamFire', o); } o.on = on; break; }
    }
  }
  function collide(o, frozen) {
    if (o.dead || o.k === 'P' || o.k === '.' || !o.vis) return false;
    if (frozen && (o.e || o.hold)) return false;
    if (o.m === 'fall' && (o.off === 0 || o.y > 2)) return false;
    const p = g.p;
    if (o.rel > .32 || o.rel + o.len < -.32) return false;
    if (Math.abs(p.x - o.x) > o.hw + .27) return false;
    return p.y < o.y1 && p.y + p.h > o.y0;
  }

  /* ── Pickup-i ── */
  function takeItem(it) {
    it.dead = true;
    if (it.pu) { N.PU.collect(g, it); chain(1, .3); return; }
    if (N.POWERS[it.id]) { g.activate(it.id); N.emit('power', it.id, it); return; }
    if (it.id === 'gem') { addCoins(10); score(50); }
    if (it.id === 'cell') g.fuel = Math.min(100, g.fuel + 16);
    if (it.id === 'clock') g.clock += 4;
    if (it.id === 'core' && g.boss && g.boss.state === 'fight') g.boss.shots.push(0);
    chain(1, .3); N.emit('item', it.id, it);
  }
  const addCoins = n => { n *= g.mods.includes('rich') ? 2 : 1; g.run.coins += n; return n; };
  g.activate = id => {
    const P = N.POWERS[id]; g.run.powers++; g.pow[id] = P.dur; chain(2, .4);
    if (id === 'rush') g.track.rush(g.dist + 14, g.dist + g.speed * P.dur + 14, g.br || (g.fork ? g.choice || g.fork.def : 0));
  };

  /* ── Bos ── */
  function bossStart(seg) {
    const B = N.BOSSES[seg.boss], hp = B.hp + Math.floor(seg.round / (g.mode === 'boss' ? 4 : 3));
    g.boss = { id: seg.boss, def: B, hp, max: hp, round: seg.round, x: 0, y: 9, z: 60, state: 'enter', t: 0, flash: 0, shots: [], seg, seed: seg.round }; N.emit('bossStart', g.boss);
  }
  function bossStep(dt, frozen) {
    const b = g.boss; if (!b) return; b.t += dt; b.flash = Math.max(0, b.flash - dt * 4);
    if (b.state === 'enter') { const k = N.ease(b.t / 2.2); b.z = N.lerp(75, 25, k); b.y = N.lerp(16, 4.6, k); if (b.t > 2.2) { b.state = 'fight'; b.t = 0; } }
    else if (b.state === 'fight') {
      if (!frozen) { b.x = N.damp(b.x, N.sin(b.t * .9) * 1.9, 3, dt); b.y = 4.6 + N.sin(b.t * 1.7) * .4; }
      for (let i = b.shots.length - 1; i >= 0; i--) { b.shots[i] += dt / .4; if (b.shots[i] >= 1) { b.shots.splice(i, 1); b.hp--; b.flash = 1; score(200); N.emit('bossHit', b); if (b.hp <= 0) { bossEnd(true); break; } } }
      if (b.state === 'fight' && g.dist > b.seg.z1 - 4) bossEnd(false);
    } else if (b.state === 'die') { b.y -= dt * 2.2; b.z += dt * 5; if (b.t > 1.7) g.boss = null; }
    else { b.y += dt * 12; b.z += dt * 22; if (b.t > 1.6) g.boss = null; }
  }
  function bossEnd(win) {
    const b = g.boss; b.state = win ? 'die' : 'leave'; b.t = 0; b.shots.length = 0; g.run.bossSeen++;
    const coins = win ? 40 + b.round * 5 : 12; g.run.bonusCoins += coins; const s = score(win ? 1000 + b.round * 250 : 400, false);
    if (win) { g.run.bosses++; g.track.cut(g.dist, g.dist + g.speed * 2.2); g.segI = Math.min(g.segI, g.track.segs.length - 1); if (g.mode === 'boss' && g.lives < 3 && g.run.bosses % 4 === 0) g.lives++; }
    N.emit('bossEnd', { win, coins, score: s, b });
  }

  /* ── Izazovi: greška vraća na kontrolnu tačku, prolaz otvara nastavak staze ── */
  const finite = () => g.mode === 'classic' || g.mode === 'daily';
  const lifeCh = () => g.mode === 'arena' && !!g.mp;
  g.triesLeft = () => (g.ch && finite() ? 3 - g.ch.tries : 0);
  function chFail(why) {
    const c = g.ch, p = g.p;
    if (g.pow.shield > 0 && why !== 'gate' && why !== 'miss') { g.pow.shield = 0; g.grace = 1.2; if (why === 'fall') { p.vy = V0; p.air = true; } N.emit('shieldHit', p); return; }
    c.tries++; g.run.falls++; g.run.hits++; endClean(); breakCombo(); if (g.ev) g.ev.failed = true; g.run.cause = 'ch_' + why; p.slide = 0;
    if (g.mode === 'time') g.clock = Math.max(1, g.clock - 4); if (g.mode === 'survival') g.fuel = Math.max(5, g.fuel - 12); if (g.mode === 'course' || g.mode === 'race') g.run.score = Math.max(0, g.run.score - 150);
    if (lifeCh()) g.lives--; let dead = (finite() && c.tries >= 3) || (lifeCh() && g.lives <= 0);
    if (dead && N.PU.spend(g)) { dead = false; c.tries = 2; if (lifeCh()) g.lives = 1; } // druga šansa u izazovu: još jedan pokušaj od kontrolne tačke
    if (dead && lifeCh()) g.outTick = g.tick; if (why === 'fall') { p.fall = 1; p.vy = Math.min(p.vy, 0); p.air = true; }
    N.emit('chFail', c, why, dead); if (dead) { g.state = 'dying'; g.stateT = 0; N.emit('death', { t: 'ch_' + why, k: 'X', row: null }, 1); return; }
    g.rew = { t: 0, dur: why === 'fall' ? .8 : .95, why };
  }
  function rewind(dt) {
    const R = g.rew, p = g.p, c = g.ch; R.t += dt; g.time += dt; g.run.time += dt;
    if (R.why === 'fall') { p.vy -= G * dt; p.y += p.vy * dt; g.dist += g.speed * dt * .35; } else { const k = Math.max(0, 1 - R.t / .5); g.dist -= 11 * k * dt; p.y = Math.max(0, p.y + (6 * k - 3) * dt); }
    if (R.t < R.dur) return;
    g.rew = null; g.dist = c.cp; p.lane = 1; p.x = p.px = 0; p.y = p.py = 0; p.vy = 0; p.air = false; p.fall = 0; p.lean = 0; p.laneT = -9; p.jumpBuf = p.slideBuf = 0; g.speed = c.v; g.cleanFrom = g.dist; N.Challenge.reset(c); c.shown = false; N.PU.clearHist(g); if (mp() && !lifeCh() && c.tries >= 3) { c.state = 'done'; c.paid = true; N.emit('chSkip', c); } N.emit('respawn', c); // uživo niko ne ostaje zaglavljen
  }
  function chStep(dt) {
    const c = g.ch; if (!c) return; const w = N.Challenge.step(c, g, dt); if (w) return chFail(w);
    if (c.state === 'done' && !c.paid) {
      c.paid = true; g.run.challenges++; g.run.chs.push(c.id); const coins = 12 + c.lvl * 6 + (c.tries ? 0 : 10), s = score(300 + c.lvl * 150 + (c.tries ? 0 : 200), false); g.run.bonusCoins += coins; energy(35); chain(4, 1); N.emit('chWin', c, coins, s);
    }
    if (g.dist > c.z1) g.ch = null;
  }

  /* ── Segmenti staze ── */
  function segments() {
    const S = g.track.segs;
    if (g.ev && g.dist > g.ev.z1) { const e = g.ev; g.ev = null; const ok = e.id !== 'perfect' || !e.failed; if (ok) { g.run.events++; const c = e.id === 'perfect' ? 45 : 20; g.run.bonusCoins += c; const s = score(e.id === 'perfect' ? 600 : 250, false); N.emit('eventEnd', { id: e.id, ok, coins: c, score: s }); } else N.emit('eventEnd', { id: e.id, ok }); }
    while (g.segI + 1 < S.length && S[g.segI + 1].z0 <= g.dist) {
      const s = g.seg = S[++g.segI];
      if (s.k === 'event') { g.ev = { id: s.ev, z0: s.z0, z1: s.z1, failed: false }; N.emit('event', s.ev); }
      else if (s.k === 'boss') bossStart(s);
      else if (s.k === 'ch') g.ch = s.ch;
      else if (s.k === 'finish') { g.win = true; g.finTick = g.tick; const t = Math.max(0, 200 - g.time) * 12, f = Math.max(0, 1500 - g.run.falls * 250); g.run.bonusCoins += 40; g.run.finished = 1; score(t + f, false); g.run.cause = 'finish'; g.state = 'ending'; g.stateT = -1.6; g.p.slide = 0; N.emit('finish', { time: Math.round(t), clean: f }); return; }
      else if (s.k === 'over') N.emit('overdrive');
      else if (s.k === 'gate' || s.k === 'grand') { score(200, false); enter(s.map); }
    }
    if (S.length > 40) { S.splice(0, 20); g.segI -= 20; }
  }

  /* Ulazak u mapu: promena sveta se računa samo kad je svet zaista drugi */
  function enter(id) {
    const m = N.mapById(id), was = g.world; g.map = m; g.world = m.w; if (!g.run.mapsSeen.includes(id)) g.run.mapsSeen.push(id);
    if (was !== m.w) { g.run.worldN++; const w = N.WORLDS[m.w].id; if (!g.run.worldsSeen.includes(w)) g.run.worldsSeen.push(w); N.emit('world', m.w, false); } N.emit('map', m, false);
  }

  /* ── Račvanje ── poslednji pravac koji je igrač pritisnuo pre razdvajanja bira granu; ako ništa ne pritisne, važi traka u kojoj trči,
     a iz srednje ide na onu koju tabla označava kao podrazumevanu (lakšu). */
  function forks() {
    const f = g.track.forkAt(g.dist); if (f !== g.fork) { if (g.fork && !f) N.emit('merge', g.fork); g.fork = f; if (!f || g.dist < f.zl) g.br = 0; if (f) { g.choice = g.p.lane - 1; N.emit('fork', f); } }
    if (f && !g.br && g.dist >= f.zl) { g.br = g.choice || f.def; const again = !!f.took; f.took = g.br; if (!again) { g.run.forks++; if (f.grand) { g.run.grand++; score(200, false); } } N.emit('route', g.br, f); if (f.grand) enter(N.Forks.route(f, g.br).map.id); }
  }
  function groundAt(p) {
    let h = 0; const O = g.track.obs;
    for (let i = 0; i < O.n; i++) {
      const o = O.a[i]; if (o.k !== 'P' || !here(o)) continue; const r = g.dist - o.z;
      if (r < -.2 || r > o.len || Math.abs(p.x - o.x) > .98) continue;
      const top = r < 4 ? o.y1 * Math.max(0, r) / 4 : o.y1;
      if (p.y < top - .45 && r > 1.2) { bounce(o); continue; } // ulazak sa strane
      h = Math.max(h, top);
    }
    return h;
  }
  function bounce(o) { // bočni kontakt sa dugom preprekom vraća u traku umesto da završi trku
    const p = g.p, dir = p.x >= o.x ? 1 : -1, back = N.clamp(Math.round(o.x / N.LANE + 1) + dir, 0, 2);
    if (p.lane === back) return; p.lane = back; p.laneT = now(); p.leftLane = back; p.bump = dir * .2; breakCombo(); N.emit('bounce', dir);
  }

  function finish(cause) { g.run.cause = cause; g.state = 'ending'; g.stateT = 0; N.emit('timeUp', cause); }
  function over() { endClean(); g.run.dist = g.dist; g.state = 'over'; N.emit('over', g.run); }

  function step(dt) {
    const p = g.p, frozen = g.pow.freeze > 0;
    if (g.hitstop > 0) { g.hitstop -= dt; return; }
    if (g.state === 'dying' || g.state === 'ending') {
      g.stateT += dt; g.speed = N.damp(g.speed, 0, g.state === 'dying' ? 5 : 2.4, dt); g.dist += g.speed * dt * .5;
      if (g.state === 'dying') { p.vy -= G * dt * .5; p.y = p.fall ? p.y + p.vy * dt : Math.max(p.ground, p.y + p.vy * dt * .5); } else if (p.air) { p.vy -= G * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.air = false; } }
      const O = g.track.obs; for (let i = 0; i < O.n; i++) moveObs(O.a[i], dt, true);
      if (g.boss) bossStep(dt, true);
      if (g.stateT > (g.state === 'dying' ? 1.15 : 1.3)) over(); return;
    }
    if (g.rew) { rewind(dt); return; }
    if (g.rw) { N.PU.rewinding(g, dt); return; }
    if (g.down) { g.speed = N.damp(g.speed, 0, 5, dt); g.time += dt; p.px = p.x; return; }
    g.ts = N.damp(g.ts, g.pow.slow > 0 ? .58 : 1, 9, dt);
    const Z = g.track.zones; g.ice = false; g.grav = 1; const wasFly = g.fly; g.fly = 0; for (let i = 0; i < Z.length; i++) { const q = Z[i]; if (g.dist < q.z0 || g.dist >= q.z1) continue; if (q.k === 'ice') g.ice = true; else if (q.k === 'lowg') g.grav = .55; else if (q.k === 'fly') g.fly = N.clamp((g.dist - q.z0) / (q.z1 - q.z0), .001, 1); }
    if (g.catchTo > 0) { if (g.dist >= g.catchTo) { g.catchTo = 0; g.grace = Math.max(g.grace, 2); } else g.fly = .5; }
    if (g.frost > 0) { g.ice = true; g.frost -= dt; }
    if (g.fly && !wasFly) { p.slide = 0; N.emit('fly', true); }
    const sdt = dt * g.ts; g.time += dt; g.run.time += dt;

    /* brzina i put */
    const mul = (g.seg && g.dist < g.seg.z1 && g.dist >= g.seg.z0 ? g.seg.mul : 1) * (g.br && g.fork && !g.fork.grand ? N.Forks.RATE[N.Forks.route(g.fork, g.br).hard] : 1); g.track.mul = mul; const base = g.ch && g.dist < g.ch.last && g.ch.state !== 'done' ? g.ch.v : g.track.speedAt(g.dist); g.track.mul = 1;
    g.speed = N.damp(g.speed, base, 2.2, dt);
    const boost = g.catchTo > 0 ? 2.6 : g.frost > 0 && !g.invuln() ? .8 : g.pow.dash > 0 ? 1.55 : g.dashT > 0 ? 1.7 : 1, dz = g.speed * boost * N.PU.speed(g) * sdt;
    g.dist += dz; if (!frozen) g.md += dz; g.run.dist = g.dist; g.run.topSpeed = Math.max(g.run.topSpeed, g.speed * 3.6);
    p.run += dz; if (g.dist > g.far) { const s0 = g.run.score; score(g.dist - g.far); g.runS += g.run.score - s0; g.far = g.dist; }
    g.track.gen(g.dist + AHEAD); forks(); segments();

    /* bočno kretanje – u realnom vremenu, pa usporenje daje prednost */
    const tx = N.laneX(p.lane), dx = tx - p.x, sp = N.LANE / (g.ice ? .23 : .13), mv = N.clamp(dx, -1, 1);
    const vx = N.clamp(dx * (g.ice ? 9 : 17), -sp, sp); p.x += Math.abs(vx * dt) > Math.abs(dx) ? dx : vx * dt; if (Math.abs(dx) < .004) p.x = tx;
    p.lean = N.damp(p.lean, mv, 16, dt); p.bump = N.damp(p.bump, 0, 12, dt);

    /* visina */
    p.ground = groundAt(p);
    if (p.jumpBuf > 0) p.jumpBuf -= dt; if (p.slideBuf > 0) p.slideBuf -= dt;
    if (g.fly) { p.y = N.damp(p.y, 2.5 * N.sin(Math.min(1, g.fly * 1.35) * 2.4), 7, sdt); p.air = true; p.vy = 0; if (g.fly > .93) p.vy = -4; }
    else if (p.air) {
      p.vy -= G * g.grav * sdt; p.y += p.vy * sdt;
      if (p.y <= p.ground && p.vy <= 0) { p.y = p.ground; p.air = false; const v = -p.vy; p.vy = 0; p.landT = g.time; N.emit('land', v); if (p.jumpBuf > 0) doJump(); else if (p.slideBuf > 0) doSlide(); }
    } else if (p.y > p.ground + .12) { p.air = true; p.vy = 0; } else p.y = p.ground;
    if (p.slide > 0) p.slide -= sdt;
    p.h = p.slide > 0 ? H_SLIDE : H_STAND;

    /* prepreke */
    const O = g.track.obs; let tele = 0;
    for (let i = 0; i < O.n; i++) {
      const o = O.a[i]; if (o.z - g.dist > AHEAD) continue; if (o.z + o.len < g.dist - 4) { o.rel = o.z - g.dist; continue; }
      moveObs(o, sdt, frozen);
      if (o.rel < 1 && here(o) && !g.catchTo && collide(o, frozen)) {
        if (o.side && o.rel < -.9) { if (g.invuln()) kill(o, 'dash'); else bounce(o); } else { hit(o); if (g.state !== 'run' || g.rw) return; }
      }
    }
    chStep(sdt); if (g.rew || g.state !== 'run') return;
    /* prošli redovi */
    for (const r of g.track.rows) {
      if (r.passed) continue; if (r.z + r.len + .35 > g.dist) break;
      r.passed = true; if (r.hit || r.paid || !here(r)) continue;
      const l = N.clamp(Math.round(p.x / N.LANE) + 1, 0, 2), k = r.kinds[l]; g.run.dodged++;
      const inv = g.invuln(), tJump = now() - p.jumpT, tSlide = now() - p.slideT, front = (g.dist - r.z) / Math.max(g.speed, 1);
      let fill = .3; chain(1, 0); energy(1.6);
      if (!inv && k === 'X') { /* prošao kroz ugašenu prepreku */ }
      else if (!inv && (k === 'L' || k === 'H')) {
        chain(1, 0); const lead = (k === 'L' ? tJump : tSlide) - front;
        if (lead > 0 && lead < (k === 'L' ? .27 : .2)) { g.run.perfects++; chain(2, 0); fill = 1; energy(10); N.emit('perfect', score(15)); } else fill = .5;
      } else if (!inv && r.kinds[p.leftLane] === 'X' && p.leftLane !== l && now() - p.laneT - front < .3) { g.run.near++; chain(3, 0); fill = 1; energy(12); N.emit('near', score(25), p.leftLane - l); }
      g.comboT = Math.min(1, g.comboT + fill);
      if (r.hint) { if (g.tut && g.track.rows.every(q => !q.hint || q.passed)) g.tut = false; N.emit('hintDone', r.hint); }
    }
    /* savet u tutorijalu */
    if (g.tut) { const r = g.track.rows.find(q => !q.passed && here(q)); const h = r && r.hint && r.z - g.dist < g.speed * 1.5 ? r.hint : ''; if (h !== g.hint) { g.hint = h; N.emit('hint', h, r); } }

    /* novčići */
    const C = g.track.coins, mag = g.pow.magnet > 0;
    for (let i = 0; i < C.n; i++) {
      const c = C.a[i]; if (c.dead || !here(c)) continue; const dz2 = c.z - g.dist; if (dz2 > 24) continue;
      if (mag && dz2 < 20 && dz2 > -2) c.mag = 1;
      if (c.mag) { c.mag += dt * 5; const k = 1 - N.exp(-c.mag * 3.2 * dt * 3); c.x += (p.x - c.x) * k; c.y += (p.y + .9 - c.y) * k; c.z += (g.dist + .2 - c.z) * k; }
      if (Math.abs(c.z - g.dist) < .85 && Math.abs(c.x - p.x) < .85 && c.y > p.y - .35 && c.y < p.y + 2.2) {
        c.dead = true; g.coinStreak = now() - g.coinT < 1.1 ? g.coinStreak + 1 : 0; g.coinT = now(); addCoins(1); heal(1); score(5); energy(.9); g.comboT = Math.min(1, g.comboT + .05); N.emit('coin', c, g.coinStreak);
      }
    }
    const I = g.track.items;
    for (let i = 0; i < I.n; i++) { const c = I.a[i]; if (!c.dead && here(c) && Math.abs(c.z - g.dist) < .9 && Math.abs(c.x - p.x) < .95 && p.y < 2.2) takeItem(c); }

    /* tajmeri */
    for (const k in g.pow) if (g.pow[k] > 0) { g.pow[k] -= dt; if (g.pow[k] <= 0) { g.pow[k] = 0; if (k === 'dash') g.grace = Math.max(g.grace, .9); N.emit('powerEnd', k); } }
    if (g.dashT > 0) { g.dashT -= dt; if (g.dashT <= 0) { g.grace = Math.max(g.grace, .7); N.emit('dashEnd'); } }
    if (g.grace > 0) g.grace -= dt; if (g.imm > 0) g.imm -= dt; if (g.mirror > 0) g.mirror -= dt;
    N.PU.step(g, dt);
    if (g.ab) for (const a of g.ab) if (a.cd > 0) { a.cd -= dt; if (a.cd <= 0) { a.cd = 0; N.emit('abReady', a.id); } }
    if (g.mult > 1 && g.pow.multi <= 0) { g.comboT -= dt / (6.4 - g.mult * .38) * (g.mods.includes('combo') ? 1.6 : 1); if (g.comboT <= 0) { const m = g.mult - 1; g.mult = m; g.chain = N.COMBO_STEPS[m - 1]; g.comboT = m > 1 ? 1 : 0; N.emit('comboDrop', m); } }
    bossStep(sdt, frozen);

    /* pravila režima */
    if (g.mode === 'time' || g.mode === 'coin') { const b = g.clock; g.clock -= sdt * (g.ch ? .45 : 1); if (Math.ceil(b) !== Math.ceil(g.clock) && g.clock < 5 && g.clock > 0) N.emit('tick'); if (g.clock <= 0) { g.clock = 0; finish('time'); } }
    if (g.mode === 'survival') { const b = g.fuel; g.fuel -= sdt * (g.ch ? .3 : 1) * (3 + 5.5 * (1 - N.exp(-g.time / 120))); if (b >= 25 && g.fuel < 25) N.emit('lowFuel'); if (g.fuel <= 0) { g.fuel = 0; finish('fuel'); } }

    /* duh najboljeg trčanja */
    if (g.mode === 'classic' && !g.rew && g.ghostRec.length < 18000) { g.ghostT -= dt; if (g.ghostT <= 0) { g.ghostT += .1; g.ghostRec.push(Math.round(g.dist * 10), Math.round(p.x * 50), Math.round(p.y * 50)); } }
  }

  /* Poziva se jednom po frejmu. Isti rezultat na 30, 60 i 120 Hz. */
  g.update = dt => {
    if (g.mp) { if (g.drive) g.drive(dt); return; } // korake određuje sat meča (js/live.js)
    if (!['run', 'dying', 'ending'].includes(g.state)) return;
    g.acc += Math.min(dt, .1);
    while (g.acc >= STEP) {
      g.stepTick(); g.acc -= STEP; if (g.state === 'over') { g.acc = 0; break; }
    }
  };
  /* Korak po korak, uvek isti rezultat za iste komande: tako server ponavlja i trku uživo i trku jednog igrača */
  g.stepTick = () => { g.tick++; if (!g.track || g.state === 'over' || g.state === 'idle') return; g.prevDist = g.dist; g.p.px = g.p.x; g.p.py = g.p.y; step(STEP); if (g.tick % 30 === 0) g.track.clean(g.dist); };
  g.pause = () => { if (g.state !== 'run') return false; g.state = 'pause'; N.emit('pause'); return true; };
  g.resume = () => { if (g.state === 'pause') { g.state = 'run'; g.acc = 0; N.emit('resume'); } };
  g.abort = () => { if (g.state === 'pause') { g.run.cause = 'quit'; over(); } };
  g.reset = () => { g.state = 'idle'; g.track = null; g.boss = null; g.run = null; };

  /* ── Duh ── */
  N.Ghost = {
    data: null,
    load() { try { const r = localStorage.getItem('neonGhost2'); const o = r && JSON.parse(r); this.data = o && Array.isArray(o.f) && o.f.length > 6 && o.f.every(Number.isFinite) ? o : null; } catch (e) { console.warn('[ghost]', e.message); this.data = null; } },
    save(run, f) { this.data = { score: Math.floor(run.score), f }; try { localStorage.setItem('neonGhost2', JSON.stringify(this.data)); } catch (e) { console.warn('[ghost] nema mesta:', e.message); } },
    at(t, out) { const d = this.data; if (!d) return false; const k = t * 10, i = Math.floor(k) * 3; if (i + 5 >= d.f.length) return false; const u = k % 1; out.d = N.lerp(d.f[i], d.f[i + 3], u) / 10; out.x = N.lerp(d.f[i + 1], d.f[i + 4], u) / 50; out.y = N.lerp(d.f[i + 2], d.f[i + 5], u) / 50; return true; }
  };
})(window.NR);
