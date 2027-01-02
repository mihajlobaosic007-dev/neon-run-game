/* NEON RUN – moći koje se skupljaju na stazi, čuvaju u dva mesta i koriste kad igrač hoće.
   ISTI fajl koriste igra i server: sve što menja trku računa se ovde, u koraku simulacije, bez slučajnosti i bez sata uređaja.
   Napade na protivnika odobrava server (server/src/match.js): on bira metu i šalje dejstvo sa brojem, pa svi vide isto. */
'use strict';
(function (N) {
  const D = (name, short, icon, color, tile, dur, o) => Object.assign({ name, short, icon, color, tile, dur, aim: false, desc: '' }, o);
  const U = N.PU = {
    SLOTS: 2,
    DEF: {
      teleport: D('Teleport', 'TELEPORT', 'tele', '#22e6ff', 112, 0, { desc: 'Skok 15–20 m napred, kroz prepreke' }),
      god: D('Neranjivost', 'NERANJIV', 'god', '#ffc93c', 113, 6, { desc: 'Sudari ne škode 6 s' }),
      bolt: D('Munja', 'MUNJA', 'bolt', '#6fb4ff', 114, 1, { aim: true, desc: 'Pogađa prvog ispred: 1 s bez kontrole' }),
      mine: D('Mina', 'MINA', 'mine', '#ff4a4a', 115, 0, { aim: true, back: true, desc: 'Crvena zaustavlja, zelena usporava' }),
      ice: D('Ledeni udar', 'LED', 'ice', '#a6ecff', 116, 1.5, { aim: true, desc: 'Zaledi prvog ispred na 1,5 s' }),
      aegis: D('Zaštitni mehur', 'MEHUR', 'aegis', '#ffb02e', 117, 5, { desc: 'Odbija munju, mine, led i glitch 5 s' }),
      glitch: D('Glitch', 'GLITCH', 'glitch', '#d14bff', 118, 4, { aim: true, desc: 'Protivniku titra slika 4 s' }),
      swap: D('Zamena mesta', 'ZAMENA', 'swap', '#8f7bff', 119, 0, { aim: true, desc: 'Menjaš mesto sa prvim ispred' }),
      rewind: D('Rewind', 'REWIND', 'rewind', '#4dffc3', 120, .95, { passive: true, desc: 'Druga šansa: kad izgubiš, sam te vrati nekoliko sekundi unazad' })
    },
    GREEN: '#4dff6a', RED: '#ff3b3b',
    /* Šta se gde pojavljuje. U Zajedno nema napada: saigrač nikad nije meta. */
    POOL: (() => { const base = { teleport: 3, god: 2.4 }, solo = Object.assign({ rewind: .34 }, base), duel = { teleport: 2.4, aegis: 2.4, bolt: 2, mine: 2.2, ice: 1.7, glitch: 1.6, swap: 1 }; return { classic: solo, daily: solo, boss: solo, coop: solo, course: base, time: base, coin: base, race: duel, arena: Object.assign({ rewind: .5 }, duel) }; })(), // Rewind postoji samo tamo gde se trka stvarno gubi
    EVERY: [11, 16],       // na koliko redova prepreka se pojavi jedna moć
    ROUTE: [.35, 1],       // verovatnoća moći na lakšoj i težoj grani račvanja
    KEEP: { sp: 125, mp: 165 }, // koliko metara iza trkača staza još postoji (premotavanje, zamena)
    SWAP_MAX: 150, AIM_MAX: 260,
    FLY: { bolt: .55, ice: .75, glitch: .4 }, // s leta do mete: vreme da se digne mehur
    STUN: { bolt: 1, ice: 1.5, mine: 1.5 }, SLOW: 3, SLOW_K: .55, CTL: 2, // CTL: s posle oporavka bez novog zaustavljanja
    SPARE: 250, MINE_T: 8, OFFER: 2.8, HIST: 6, BACK: 60, MAXH: 84, // istorija: na 6 koraka, 60 zapisa = 3 s
    has: m => !!U.POOL[m],
    /* Izbor moći pri pravljenju staze: nikad ista kao poslednje dve */
    pick(rng, mode, last) { const P = U.POOL[mode], ids = Object.keys(P).filter(k => !last.includes(k)), id = rng.weighted(ids, k => P[k]); last.push(id); if (last.length > (Object.keys(P).length > 4 ? 2 : 1)) last.shift(); return id; },
    colorOf: s => (s.id === 'mine' ? (s.red ? U.RED : U.GREEN) : U.DEF[s.id].color)
  };

  U.reset = g => {
    g.inv = [null, null]; g.offer = null; g.stun = 0; g.stunK = ''; g.ctl = 0; g.god = 0; g.aegis = 0; g.glitch = 0; g.slowT = 0; g.inc = []; g.mines = []; g.mineN = 0; g.rw = null; g.hold2 = 0;
    g.fork = null; g.br = 0; g.choice = 0; if (!g.hist) g.hist = Array.from({ length: U.MAXH }, () => ({ d: 0, l: 1, br: 0, y: 0, vy: 0, air: false, slide: 0, sp: 0, s: 0, m: 1, c: 0, t: 0, e: 0, pow: {} })); g.charge = false; g.hN = 0; g.hI = 0; g.hT = 0;
  };
  const clearHist = U.clearHist = g => { g.hN = 0; g.hI = 0; g.hT = 0; };

  /* ── Sakupljanje ── */
  U.collect = (g, it) => {
    if (it.id === 'rewind') { g.run.pu++; if (g.charge) { g.run.score += U.SPARE; N.emit('rwSpare', U.SPARE, it); } else { g.charge = true; N.emit('rwGet', it); } return; } // ne zauzima mesto za moći: čeka dok ne zatreba
    const s = { id: it.id, red: !!it.red, pend: 0 }, i = g.inv.indexOf(null); g.run.pu++;
    if (i >= 0) { g.inv[i] = s; N.emit('puGet', s, i, it); return; }
    s.t = U.OFFER; g.offer = s; N.emit('puFull', s, it); // oba mesta puna: igrač sam bira da li menja; ako ne pipne ništa, ostaje kako je bilo
  };
  U.replace = (g, i) => { const o = g.offer, a = g.inv[i]; if (!o || !a || a.pend) return; g.offer = null; o.t = 0; g.inv[i] = o; N.emit('puSwapSlot', o, i, a); };

  /* Upotrebljena moć oslobađa mesto: ponuđena moć odmah ulazi u njega */
  const spent = (g, s, i) => { g.inv[i] = null; g.run.puUsed++; N.emit('puUse', s, i); const o = g.offer; if (o && !g.inv[i]) { g.offer = null; o.t = 0; g.inv[i] = o; N.emit('puGet', o, i); } };

  /* ── Aktiviranje ── */
  U.use = (g, i) => {
    const s = g.inv[i]; if (!s || s.pend) return; const d = U.DEF[s.id]; let ok = true;
    if (d.aim) { if (!g.mp) return; s.pend = 1; N.emit('puAsk', s, i); return; } // mesto je zaključano dok server ne odgovori
    if (s.id === 'teleport') ok = teleport(g);
    else if (s.id === 'god') { if (g.god > 0) ok = false; else g.god = d.dur; } else if (s.id === 'aegis') { if (g.aegis > 0) ok = false; else g.aegis = d.dur; }
    if (!ok) { N.emit('puNo', s, i, 'now'); return; }
    spent(g, s, i);
  };
  /* Odgovor servera na napad */
  U.answer = (g, ok, i) => { const s = g.inv[i]; if (!s || !s.pend) return; s.pend = 0; if (!ok) { N.emit('puNo', s, i, 'target'); return; } spent(g, s, i); };

  /* ── Mesto na stazi: da li je bezbedno stati baš tu? ── */
  const brAt = (g, z) => { const f = g.track.forkAt(z); return f && z >= f.zl ? (g.fork === f && g.br) || (g.fork === f ? g.choice : 0) || f.def : 0; };
  U.safe = (g, z, lane, br, back = 1.4, fwd = 7) => {
    const T = g.track, bit = 1 << lane, x = N.laneX(lane), O = T.obs; if (z < 1) return false;
    for (let q = z - 1; q <= z + 3; q += 1) if (!(T.maskAt(q, br) & bit)) return false;
    for (let i = 0; i < O.n; i++) { const o = O.a[i]; if (o.dead || (o.br && o.br !== br) || o.z - fwd > z || o.z + o.len + back < z) continue; const a = o.m === 'sweep' ? Math.min(o.xa, o.xb) : o.x0, b = o.m === 'sweep' ? Math.max(o.xa, o.xb) : o.x0; if (x > a - o.hw - .6 && x < b + o.hw + .6) return false; }
    for (const s of T.segs) if (s.ch && s.z0 < z + fwd && s.z1 > z - back && s.ch.state !== 'done') for (const q of s.ch.rows) if (q.k[lane] !== '.' && q.z - fwd * .6 < z && q.z + q.len + back > z) return false;
    return true;
  };
  /* Premesti trkača. Preskočeno se ne plaća (ni poeni ni novčići), a vraćanje unazad ne daje ništa po drugi put. */
  U.place = (g, z, lane, br) => {
    const T = g.track, p = g.p, from = g.dist; T.gen(z + 215); g.dist = g.prevDist = z; p.lane = p.from = p.leftLane = lane; p.x = p.px = N.laneX(lane); p.laneT = -9; p.bump = 0; p.lean = 0; g.br = br; g.far = Math.max(g.far, z);
    if (g.fork && T.forkAt(z) !== g.fork) g.fork = null;
    for (const r of T.rows) if (r.z < z) r.passed = r.paid = true; else if (r.passed) { r.passed = false; r.paid = true; }
    for (const s of T.segs) {
      const c = s.ch; if (!c || c.state === 'done') continue;
      if (z > from) { if (c.z0 > z) continue; for (const q of c.rows) if (q.z < z) q.passed = q.ok = true; for (const it of c.items) if (it.z < z && !it.got) { it.got = true; c.got++; } }
      else if (c.z1 > z && c.z0 < from) { for (const q of c.rows) if (q.z + q.len > z) { q.passed = q.bad = q.ok = false; q.touch = 0; } if (z < c.z0) c.state = 'wait'; }
    }
    g.hold2 = 2.5; g.grace = Math.max(g.grace, .5);
  };
  function settle(g, z, lane, br) { // najbliže bezbedno mesto
    const L = [lane, 1, 0, 2]; for (let k = 0; k <= 24; k++) for (const s of k ? [1, -1] : [1]) { const q = z + s * k * .75, b = T4(g, q, br); for (let i = 0; i < 4; i++) if ((i === 0 || L[i] !== lane) && U.safe(g, q, L[i], b)) return { z: q, l: L[i], br: b }; } return { z, l: lane, br };
  }
  const T4 = (g, z, br) => { const f = g.track.forkAt(z); return f && z >= f.zl ? br || f.def : 0; };

  function teleport(g) {
    const from = g.dist, p = g.p, x0 = p.x, near = [p.lane, p.lane === 1 ? 0 : 1, p.lane === 1 ? 2 : 2 - p.lane]; g.track.gen(from + 260);
    for (const list of [[18, 19, 17, 20, 16, 15], [21, 22, 14, 23, 13, 24, 12]]) for (const l of near) for (const k of list) {
      const z = from + k, br = brAt(g, z); if (!U.safe(g, z, l, br)) continue;
      const y = p.y; U.place(g, z, l, br); if (!p.air) p.y = p.py = y > .3 ? y : 0; N.emit('puTele', { d: k, x0, y0: y, x: N.laneX(l) }); return true;
    }
    return false;
  }

  /* ── Premotavanje ── */
  const hAt = (g, k) => g.hist[(g.hI - 1 - k + U.MAXH * 2) % U.MAXH]; // k = koliko zapisa unazad
  /* Rewind: troši se tačno jednom, na početku povratka. Vraća mesto, brzinu, skok, combo, energiju i pojačanja sa tog mesta;
     poeni za put koji se ponovo prelazi oduzimaju se, pa niko ne može da zaradi istu deonicu dvaput. */
  U.spend = g => { if (!g.charge) return false; g.charge = false; g.run.rewinds++; N.emit('rwFire'); return true; };
  U.second = (g, lost) => {
    if (!U.spend(g)) return false; const e = find(g) || (q => ({ d: q.z, l: q.l, br: q.br, y: 0, vy: 0, air: false, sp: g.speed * .8, s: g.runS, f: g.far, m: 1, c: 0, t: 0, e: g.energy, pow: {} }))(settle(g, Math.max(4, g.dist - 18), g.p.lane, g.br));
    g.rw = { t: 0, dur: U.DEF.rewind.dur, d0: g.dist, x0: g.p.x, y0: g.p.y, e: Object.assign({}, e, { pow: Object.assign({}, e.pow), m: Math.min(e.m, lost || 8) }) }; g.p.slide = 0; g.p.fall = 0; g.dashT = 0; g.inc.length = 0; g.stun = 0; g.stunK = ''; g.slowT = 0; g.hitstop = .09; N.emit('puRewind', g.dist - e.d); return true;
  };
  function find(g) {
    if (g.hN < 8) return null; const top = Math.min(U.BACK, g.hN - 1), okAt = k => { const e = hAt(g, k); return e.d < g.dist && U.safe(g, e.d, e.l, e.br) ? e : null; }; let e = null;
    for (let k = top; k < g.hN && !e; k++) e = okAt(k); for (let k = top - 1; k > 5 && !e; k--) e = okAt(k); return e;
  }
  U.rewinding = (g, dt) => {
    const R = g.rw, p = g.p, e = R.e; R.t += dt; g.time += dt; g.run.time += dt; const k = N.ease(N.clamp(R.t / R.dur, 0, 1));
    if (R.t < R.dur) { g.dist = N.lerp(R.d0, e.d, k); p.x = N.lerp(R.x0, N.laneX(e.l), k); p.y = N.lerp(R.y0, e.y, k); const f = g.track.forkAt(g.dist); if (!f || g.dist < f.zl) g.br = 0; else if (!g.br) g.br = e.br || f.def; return; }
    g.dist = R.d0; g.rw = null; U.place(g, e.d, e.l, e.br); p.y = p.py = e.y; p.vy = e.vy; p.air = e.air; p.slide = 0; p.fall = 0; p.jumpBuf = p.slideBuf = 0; g.speed = e.sp; g.far = Math.min(g.far, Math.max(e.d, e.f || 0)); g.run.score -= Math.max(0, g.runS - e.s); g.runS = Math.min(g.runS, e.s); g.mult = e.m; g.chain = Math.max(e.m > 1 ? N.COMBO_STEPS[e.m - 1] : 0, e.c); g.comboT = e.m > 1 ? Math.max(.6, e.t) : e.t; g.energy = Math.max(g.energy, e.e); for (const q in e.pow) if (e.pow[q] > g.pow[q]) g.pow[q] = e.pow[q];
    g.grace = Math.max(g.grace, 2.2); clearHist(g); N.emit('puRewindEnd');
  };

  /* ── Mina: staje se samo na prazno, vidljivo mesto sa kog se može skloniti ── */
  U.mineSpot = g => {
    const T = g.track, v = Math.max(12, g.speed), l = g.p.lane, O = T.obs; if (g.state !== 'run' || g.rew || g.rw || g.down || g.catchTo) return null;
    for (let k = v * 2; k < v * 6.2; k += 1.5) {
      const z = g.dist + k, f = T.forkAt(z), br = f && z >= f.zl ? (g.fork === f ? g.br : 0) : 0; if (f && z >= f.zl - 4 && !br) continue; if (z > T.z - 20) break; let ok = true;
      for (let q = z - v * .4; q < z + 5 && ok; q += 2) if (T.maskAt(q, br) !== 7) ok = false;
      for (let i = 0; i < O.n && ok; i++) { const o = O.a[i]; if (!o.dead && !(o.br && o.br !== br) && o.z < z + v * .3 && o.z + o.len > z - v * .42) ok = false; }
      for (const s of T.segs) if (s.ch && s.z0 < z + 8 && s.z1 > z - 8 || s.k === 'finish' && s.z0 < z + 8) ok = false; for (const m of g.mines) if (Math.abs(m.z - z) < 14) ok = false;
      if (ok) return Math.round(z * 4) * 16 + l * 4 + br + 1;
    }
    return null;
  };
  function plant(g, red, a) { const z = Math.floor(a / 16) / 4, l = (a >> 2) & 3, br = (a & 3) - 1; if (z - g.dist < Math.max(8, g.speed * .8)) { N.emit('puMiss', 'mine'); return; } const m = { id: ++g.mineN, red, z, lane: l, x: N.laneX(l), br, t: U.MINE_T, vis: 0 }; g.mines.push(m); N.emit('puMine', m); }

  /* ── Napad koji stiže ── */
  U.fx = (g, k, arg) => {
    if (k === 'puOk' || k === 'puNo') return U.answer(g, k === 'puOk', arg);
    if (k === 'mineR' || k === 'mineG') return plant(g, k === 'mineR', arg);
    if (k === 'swap') { const [d, l, b] = arg || [], p = g.p, d0 = g.dist, x0 = p.x; if (g.rew || g.rw) { g.rew = null; g.rw = null; } const s = settle(g, d / 100, l, b), y = p.air ? p.y : 0; U.place(g, s.z, s.l, s.br); p.y = p.py = Math.max(0, y); p.fall = 0; g.grace = Math.max(g.grace, 1); clearHist(g); N.emit('puSwapped', { d: g.dist - d0, x0 }); return; }
    if (U.FLY[k]) { g.inc.push({ k, t: U.FLY[k] }); N.emit('puInc', k, U.FLY[k]); }
  };
  function guard(g, k) { // ko je zaštićen u trenutku udara
    if (g.aegis > 0) { N.emit('puBlock', k, 'aegis'); return true; } if (g.god > 0) { N.emit('puBlock', k, 'god'); return true; }
    if (g.mirror > 0) { g.mirror = 0; N.emit('puBlock', k, 'mirror'); return true; } if (g.mode === 'arena' && g.pow.shield > 0) { g.pow.shield = 0; N.emit('puBlock', k, 'shield'); return true; } return false;
  }
  function stun(g, k) { const p = g.p, d = U.STUN[k]; g.stun = d; g.stunK = k; g.ctl = d + U.CTL; p.jumpBuf = p.slideBuf = 0; p.slide = 0; g.grace = Math.max(g.grace, d + .7); g.hold2 = 2.5; if (g.dashT > 0) g.dashT = .001; if (g.pow.dash > 0) g.pow.dash = .001; }
  function land(g, k) {
    if (guard(g, k)) return; if (k === 'glitch') { if (g.glitch > 0) return N.emit('puBlock', k, 'already'); g.glitch = U.DEF.glitch.dur; } else { if (g.stun > 0 || g.ctl > 0) return N.emit('puBlock', k, 'already'); stun(g, k); }
    g.run.hitsBy++; N.emit('puHit', k);
  }
  U.speed = g => (g.stun > 0 ? (g.stunK === 'bolt' ? .3 : 0) : g.slowT > 0 ? U.SLOW_K : 1);

  /* Jedan korak: tajmeri, dolazeći napadi, mine, istorija */
  U.step = (g, dt) => {
    const p = g.p;
    if (g.offer && (g.offer.t -= dt) <= 0) { const o = g.offer; g.offer = null; N.emit('puLeft', o); }
    for (const k of ['god', 'aegis', 'glitch', 'slowT']) if (g[k] > 0) { g[k] -= dt; if (g[k] <= 0) { g[k] = 0; if (k === 'god') { g.grace = Math.max(g.grace, .9); g.hold2 = 1.5; } N.emit('puEnd', k); } }
    if (g.ctl > 0) g.ctl -= dt;
    if (g.stun > 0) { g.stun -= dt; if (g.stun <= 0) { g.stun = 0; g.speed = Math.max(8, g.speed * .55); N.emit('puEnd', g.stunK); g.stunK = ''; } }
    else if (g.hold2 > 0) { g.hold2 -= dt; if (g.grace < .3 && !U.safe(g, g.dist, N.clamp(Math.round(p.x / N.LANE) + 1, 0, 2), g.br, .6, 1.5)) g.grace = .3; else if (g.grace <= 0) g.hold2 = 0; } // zaštita traje dok pod nogama opet nije čisto
    for (let i = 0; i < g.inc.length; i++) if ((g.inc[i].t -= dt) <= 0) { const k = g.inc[i].k; g.inc.splice(i--, 1); land(g, k); }
    for (let i = 0; i < g.mines.length; i++) {
      const m = g.mines[i]; m.t -= dt; m.vis = Math.min(1, m.vis + dt * 4); const rel = m.z - g.dist; let gone = m.t <= 0 || rel < -5;
      if (!gone && (!m.br || m.br === g.br) && Math.abs(rel) < .85 && Math.abs(p.x - m.x) < 1 && p.y < .75 && g.stun <= 0) {
        gone = true; const k = m.red ? 'mineR' : 'mineG'; if (g.dashT > 0 || g.pow.dash > 0) N.emit('puBlock', k, 'dash'); else if (!guard(g, k)) { if (m.red) { if (g.ctl > 0) N.emit('puBlock', k, 'already'); else { stun(g, 'mine'); g.run.hitsBy++; N.emit('puHit', k, m); } } else { g.slowT = U.SLOW; g.run.hitsBy++; N.emit('puHit', k, m); } }
      } else if (gone) N.emit('puMineEnd', m);
      if (gone) g.mines.splice(i--, 1);
    }
    if (++g.hT >= U.HIST) { g.hT = 0; const e = g.hist[g.hI]; e.d = g.dist; e.l = p.lane; e.br = g.br; e.y = p.y; e.vy = p.vy; e.air = p.air; e.slide = p.slide; e.sp = g.speed; e.s = g.runS; e.f = g.far; e.m = g.mult; e.c = g.chain; e.t = g.comboT; e.e = g.energy; for (const q in g.pow) e.pow[q] = g.pow[q]; g.hI = (g.hI + 1) % U.MAXH; g.hN = Math.min(U.MAXH, g.hN + 1); }
  };
})(window.NR);
