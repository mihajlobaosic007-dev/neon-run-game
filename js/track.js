/* NEON RUN – generator staze.
   Svaki red prepreka prolazi kroz rešavač `solve`: ako nijedna traka nije dostižna
   uz ljudsko vreme reakcije, razmak se povećava ili se red odbacuje. Zato nema neizbežnih sudara. */
'use strict';
(function (N) {
  const LW = N.LANE = 2.0;
  N.laneX = l => (l - 1) * LW;

  // k: X zaobiđi, L preskoči, H provuci se | e: energetska (Time Freeze je gasi) | m: kretanje
  const T = (k, o) => Object.assign({ k, len: .7, hw: .72, y0: 0, y1: 3, e: false, m: '', side: false }, o);
  N.OB = {
    barrier: T('X', { e: true, len: .3 }), grid: T('X', { e: true, len: .3 }), car: T('X', { m: 'on', kf: .55, len: 3.6, hw: .74 }), rotor: T('X', { len: 1.1 }),
    crate: T('X', { len: 1.4 }), debris: T('X', { m: 'fall', len: 1.5 }), mine: T('X', { len: 1, hw: .6 }), daruma: T('X', { m: 'on', kf: .3, len: 1.3 }), cube: T('X', { len: 1.2 }),
    mover: T('X', { m: 'sweep', len: 1, hw: .7 }), drone: T('H', { m: 'sweep', y0: 1.12, y1: 3.4, len: .9, hw: .7 }),
    hurdle: T('L', { y1: .78, len: .4, hw: .85 }), laserLow: T('L', { y1: .72, len: .2, hw: 1, e: true }), electric: T('L', { y1: .35, len: 2.6, hw: .85, e: true }),
    gate: T('H', { y0: 1.12, y1: 3.6, len: .6, hw: .9 }), laserHigh: T('H', { y0: 1.12, y1: 3.6, len: .2, hw: 1, e: true }), pipe: T('H', { y0: 1.12, y1: 3.6, len: 1, hw: 1 }), lantern: T('H', { y0: 1.12, y1: 3.4, len: .9, hw: .85 }),
    bus: T('X', { side: true, long: true, hw: .82 }), train: T('X', { side: true, long: true, m: 'on', kf: .35, hw: .82 }), wreck: T('X', { side: true, long: true, hw: .82 }), monolith: T('X', { side: true, long: true, hw: .82 }),
    platform: T('P', { side: true, hw: .95, y1: 1.5 }),
    beam: T('X', { e: true, m: 'beam', hw: .78, y1: 9 }), orb: T('X', { e: true, m: 'proj', len: .6, hw: .62 }), wave: T('L', { e: true, m: 'proj', len: .5, hw: 1.05, y1: .72 }), blade: T('H', { e: true, m: 'proj', len: .4, hw: 1.05, y0: 1.12, y1: 3.4 })
  };

  const MOVE = .15;                                   // s po traci (igra: 0.13)
  const LEAD = { X: 0, '.': 0, P: 0, L: .17, H: .1 };  // koliko pre reda akcija mora da krene
  const REC = { X: 0, '.': .05, P: .34, L: .42, H: .26 }; // oporavak posle reda

  class Pool { constructor(mk) { this.mk = mk; this.a = []; this.n = 0; } get() { if (this.n === this.a.length) this.a.push(this.mk()); return this.a[this.n++]; } clear() { this.n = 0; }
    sweep(keep) { let w = 0; for (let i = 0; i < this.n; i++) { const o = this.a[i]; if (keep(o)) { this.a[i] = this.a[w]; this.a[w++] = o; } } this.n = w; } }
  N.Pool = Pool;

  const PROFILE = {
    classic: { v: z => 13 + 17 * (1 - Math.exp(-z / 3000)), d: z => 1 - Math.exp(-z / 2600) },
    time: { v: z => 17 + 12 * (1 - Math.exp(-z / 1400)), d: z => .22 + .6 * (1 - Math.exp(-z / 1300)) },
    coin: { v: z => 17 + 6 * (1 - Math.exp(-z / 900)), d: z => .12 + .25 * (1 - Math.exp(-z / 900)) },
    survival: { v: z => 15 + 17 * (1 - Math.exp(-z / 1900)), d: z => .18 + .8 * (1 - Math.exp(-z / 1800)) },
    boss: { v: z => 15 + 12 * (1 - Math.exp(-z / 4200)), d: z => .22 + .6 * (1 - Math.exp(-z / 4200)) }
  };
  PROFILE.daily = PROFILE.classic;

  N.Track = class {
    constructor(o) { // {seed, mode, world, mods, level, tutorial}
      this.rng = new N.Rng(o.seed); this.mode = o.mode; this.mods = o.mods || []; this.world = o.world || 0;
      this.prof = PROFILE[o.mode];
      // iskusniji igrači preskaču najsporiji deo zagrevanja; izazov je isti za sve
      this.offset = o.mode === 'classic' ? Math.min(o.level || 1, 25) * 14 : o.mode === 'daily' ? 200 : 0;
      this.obs = new Pool(() => ({})); this.coins = new Pool(() => ({})); this.items = new Pool(() => ({})); this.rows = [];
      this.segs = []; this.gates = [{ z: -1e9, world: this.world }]; this.queue = [];
      this.z = 34; this.t = 0; this.ready = [0, 0, 0]; this.lane = 1; this.laneReady = 0;
      this.sinceItem = 0; this.nextItem = 7; this.sinceCell = 0; this.lastTpl = null; this.lastEvent = null; this.mul = 1; this.rejected = 0;
      this.tutorial = !!o.tutorial;
      this.plan = this['plan_' + o.mode] ? this['plan_' + o.mode]() : this.plan_classic();
    }
    has(m) { return this.mods.includes(m); }
    speedAt(z) { return this.prof.v(z + this.offset) * this.mul * (this.has('turbo') ? 1.12 : 1); }
    diffAt(z) { return N.clamp(this.prof.d(z + this.offset) * (.9 + .12 * Math.sin(z * .021)) + (this.boost || 0), 0, 1); }

    /* ── Planovi režima (redosled segmenata) ── */
    pickEvent() { const e = this.rng.pick(Object.keys(N.EVENTS).filter(k => k !== this.lastEvent)); this.lastEvent = e; return e; }
    *plan_classic() {
      let w = this.world, n = 0;
      if (this.tutorial) yield { k: 'tutorial' };
      while (true) {
        yield { k: 'normal', sec: 14 }; yield { k: 'event', ev: this.pickEvent() }; yield { k: 'normal', sec: 12 };
        if (n) yield { k: 'over', sec: 9 + Math.min(n, 5) };
        yield { k: 'rest', sec: 2.2 }; yield { k: 'boss', boss: N.WORLDS[w].boss, round: n };
        w = (w + 1) % 6; n++;
        yield { k: 'gate', world: w };
      }
    }
    *plan_time() { let w = this.world; while (true) { yield { k: 'normal', sec: 13 }; yield { k: 'event', ev: this.rng.pick(['double', 'extreme', 'laser']) }; w = (w + 1) % 6; yield { k: 'gate', world: w }; } }
    *plan_coin() { let w = this.world; while (true) { yield { k: 'coins', sec: 9 }; yield { k: 'normal', sec: 6 }; yield { k: 'coins', sec: 8 }; w = (w + 1) % 6; yield { k: 'gate', world: w }; } }
    *plan_survival() { let w = this.world; while (true) { yield { k: 'normal', sec: 16 }; yield { k: 'over', sec: 7 }; yield { k: 'normal', sec: 14 }; yield { k: 'over', sec: 9 }; w = (w + 1) % 6; yield { k: 'gate', world: w }; } }
    *plan_boss() { const o = [['sentinel', 0], ['titan', 2], ['firewall', 5], ['guardian', 4]]; let n = 0; while (true) { const [b, w] = o[n % 4]; if (n) yield { k: 'gate', world: w }; yield { k: 'normal', sec: n ? 6 : 4 }; yield { k: 'rest', sec: 1.6 }; yield { k: 'boss', boss: b, round: n }; n++; } }

    gen(until) { while (this.z < until) this.genSeg(this.queue.shift() || this.plan.next().value); }

    /* ── Rešavač: da li postoji traka do koje se stiže na vreme? ── */
    solve(kinds, T, lenT, react) {
      const out = [Infinity, Infinity, Infinity]; let ok = false;
      for (let b = 0; b < 3; b++) {
        const c = kinds[b]; if (c === 'X') continue;
        for (let a = 0; a < 3; a++) if (this.ready[a] + react + Math.abs(a - b) * MOVE + LEAD[c] <= T) { out[b] = T + lenT + REC[c]; ok = true; break; }
      }
      return ok ? out : null;
    }

    /* cells: [spec|null]*3, spec = {t, ...} ; gap u sekundama od kraja prethodnog reda */
    row(cells, gap, o = {}) {
      const D = this.diffAt(this.z), react = N.lerp(.36, .15, D), kinds = cells.map(c => (c ? c.k || N.OB[c.t].k : '.'));
      let v = this.speedAt(this.z), len = 0;
      cells.forEach(c => { if (c) len = Math.max(len, c.len || N.OB[c.t].len); });
      let sol = null, T = 0;
      for (let i = 0; i < 8 && !sol; i++) { T = this.t + gap; sol = this.solve(kinds, T, len / v, react); if (!sol) gap *= 1.18; }
      if (!sol) { this.rejected++; return null; }
      const z0 = this.z, z = z0 + gap * v; v = this.speedAt(z);
      // Putanja koju prate novčići: najbliža dostižna traka, uz malo raznolikosti
      const cand = [0, 1, 2].filter(b => sol[b] < Infinity && this.laneReady + react + Math.abs(b - this.lane) * MOVE + LEAD[kinds[b]] <= T);
      const all = cand.length ? cand : [0, 1, 2].filter(b => sol[b] < Infinity);
      const b = this.rng.weighted(all, l => (kinds[l] === '.' ? 1.5 : 1.7) / (1 + Math.abs(l - this.lane) * .5));
      const row = { z, len, kinds, passed: false, hit: false, hint: o.hint || '', path: b, seg: this.cur, t: T };
      this.rows.push(row);
      cells.forEach((c, l) => { if (c && !c.skip) this.place(c, l, z, row); });
      if (!o.bare) this.dress(z0, z, b, kinds[b], len, o);
      this.ready = sol; this.t = T + len / v; this.lane = b; this.laneReady = sol[b]; this.z = z + len;
      return row;
    }
    place(c, lane, z, row) {
      const d = N.OB[c.t], o = this.obs.get();
      o.t = c.t; o.k = d.k; o.lane = lane; o.x = o.x0 = c.x !== undefined ? c.x : N.laneX(lane); o.z = z; o.len = c.len || d.len; o.hw = d.hw; o.y0 = d.y0; o.y1 = d.y1; o.y = 0;
      o.e = d.e; o.m = d.m; o.side = d.side; o.long = !!d.long; o.kf = d.kf || 0; o.xa = c.xa || 0; o.xb = c.xb || 0; o.ph = c.ph || 0; o.f = c.f || 0; o.r0 = c.r0 || 0;
      o.rel = 999; o.vis = 1; o.tele = 0; o.dead = false; o.seed = this.rng.next(); o.row = row; o.off = 1; o.v = c.v || 0; o.fired = false; o.span = c.span || 1;
      return o;
    }

    /* Novčići, powerupi i posebni predmeti na bezbednoj putanji ka redu */
    dress(z0, z, b, kind, len, o) {
      const r = this.rng, x = N.laneX(b), room = z - z0, coin = this.mode === 'coin';
      this.sinceItem++; this.sinceCell++;
      const mid = z0 + room * .52;
      if (o.item) { this.item(o.item, x, 1, mid); return; }
      if (this.mode === 'survival' && this.sinceCell >= 2 && room > 5) { this.sinceCell = 0; this.item('cell', x, 1, mid); return; }
      if (this.mode === 'time' && this.sinceItem >= 9) { this.sinceItem = 0; this.item('clock', x, 1, mid); return; }
      if (this.mode !== 'survival' && !this.has('nopower') && this.sinceItem >= this.nextItem && room > 5 && this.mode !== 'time') {
        this.sinceItem = 0; this.nextItem = r.int(10, 15);
        const ids = Object.keys(N.POWERS).filter(k => !(coin && ['double', 'multi'].includes(k)));
        this.item(r.weighted(ids, k => N.POWERS[k].w), x, 1, mid); return;
      }
      if (r.chance(coin ? .95 : .56)) {
        const step = 1.7;
        if (kind === 'L') { const span = this.speedAt(z) * .5; for (let i = -2; i <= 2; i++) this.coin(x, .9 + 1.45 * (1 - (i / 2.4) ** 2), z + len / 2 + i * span / 4.6); }
        else if (kind === 'H') { for (let i = -2; i <= 2; i++) this.coin(x, .5, z + len / 2 + i * 1.3); }
        else { const n = r.int(3, 5); for (let i = 0; i < n; i++) { const q = z - .4 - i * step; if (q > z0 + room * .3) this.coin(x, .9, q); } }
      } else if (r.chance(.05)) this.item('gem', x, 1, mid);
    }
    coin(x, y, z) { const c = this.coins.get(); c.x = x; c.y = y; c.z = z; c.dead = false; c.mag = 0; return c; }
    item(id, x, y, z) { const c = this.items.get(); c.id = id; c.x = x; c.y = y; c.z = z; c.dead = false; return c; }

    /* ── Izbor prepreka ── */
    typ(k) {
      const tab = N.WORLDS[this.world].obs[k];
      return this.rng.weighted(Object.keys(tab), q => tab[q] * (this.has('lasers') && /laser|grid/.test(q) ? 5 : 1));
    }
    X() { return { t: this.typ('X') }; }
    same(k) { const t = this.typ(k); return () => ({ t, len: t === 'electric' ? this.speedAt(this.z) * .17 : 0 }); }
    perm(a) { return this.rng.shuffle(a); }

    /* Šabloni: [ime, minimalna težina, težinski faktor, funkcija] */
    templates() {
      const r = this.rng, me = this;
      return this._tpl || (this._tpl = [
        ['one', 0, D => 3 - 2.2 * D, g => me.row(me.perm([me.X(), null, null]), g)],
        ['low1', 0, D => 1.6 - D, g => me.row(me.perm([me.same('L')(), null, null]), g)],
        ['two', .04, D => 2.4, g => { const f = me.same('X'); me.row(me.perm([f(), f(), null]), g); }],
        ['lowAll', .05, D => 1.5, g => { const f = me.same('L'); me.row([f(), f(), f()], g); }],
        ['highAll', .08, D => 1.5, g => { const f = me.same('H'); me.row([f(), f(), f()], g); }],
        ['plat', .06, D => 1.1, g => { const len = me.speedAt(me.z) * 1.05 + 4, l = r.int(0, 2), c = [null, null, null]; c[l] = { t: 'platform', len }; if (r.chance(.35 + me.diffAt(me.z) * .5)) c[(l + r.int(1, 2)) % 3] = { t: N.WORLDS[me.world].obs.long, len: len * .8 }; const row = me.row(c, g, { bare: true }); if (row) for (let q = 5; q < len - 1; q += 1.8) me.coin(N.laneX(l), 2.4, row.z + q); }],
        ['long', .12, D => 1.2, g => { const t = N.WORLDS[me.world].obs.long, len = me.speedAt(me.z) * r.range(.5, .8), c = [{ t, len }, null, null]; if (r.chance(D2(me))) c[1] = { t, len }; me.row(me.perm(c), g); }],
        ['sweepH', .1, D => (me.has('drones') ? 6 : 1.3), g => sweep('S', g)],
        ['mixL', .16, D => 1.6, g => me.row(me.perm([me.X(), me.same('L')(), me.X()]), g)],
        ['mixH', .18, D => 1.6, g => me.row(me.perm([me.X(), me.same('H')(), me.X()]), g)],
        ['sweepX', .2, D => (me.has('drones') ? 6 : 1.3), g => sweep('M', g)],
        ['mixLH', .24, D => 1.6, g => me.row(me.perm([me.X(), me.same('L')(), me.same('H')()]), g)],
        ['zig', .3, D => 1.4, g => { const f = me.same('X'); let s = r.int(0, 2); for (let i = 0; i < 3; i++) { const c = [f(), f(), f()]; c[s] = null; me.row(c, i ? g * .78 : g); s = s === 1 ? (r.chance(.5) ? 0 : 2) : 1; } }],
        ['duo', .36, D => 1.4, g => { const a = me.same('L'), b = me.same('H'), up = r.chance(.5); me.row([a(), a(), a()].map((q, i) => (up ? q : b())), g); me.row([0, 1, 2].map(() => (up ? b() : a())), g * .85); }],
        ['trio', .55, D => 1.3, g => { me.row(me.perm([me.X(), me.same('L')(), me.X()]), g); me.row(me.perm([me.X(), me.X(), null]), g * .85); me.row(me.perm([me.X(), me.X(), me.same('H')()]), g * .85); }],
        ['wallL', .62, D => 1.1, g => { const f = me.same('L'); for (let i = 0; i < 3; i++) me.row([f(), f(), f()], i ? g * .9 : g); }]
      ]);
      function D2(q) { return q.diffAt(q.z) * .8; }
      function sweep(tab, g) { // pokretna prepreka zauzima obe trake koje prelazi
        const t = me.typ(tab), a = r.int(0, 1), v = me.speedAt(me.z), c = [null, null, null];
        c[a] = { t, xa: N.laneX(a), xb: N.laneX(a + 1), ph: r.range(0, 6.28), f: 6.283 / (v * r.range(1.5, 2)) }; c[a + 1] = { t, skip: true };
        me.row(c, g);
      }
    }
    pattern(k = 1) {
      const D = this.diffAt(this.z), g = N.lerp(1.2, .6, D) * this.rng.range(.95, 1.18) * k;
      const opts = this.templates().filter(t => D >= t[1] && t[0] !== this.lastTpl);
      const t = this.rng.weighted(opts, q => q[2](D)); this.lastTpl = t[0]; t[3](g);
    }
    rest(sec) { const v = this.speedAt(this.z); this.z += v * sec; this.t += sec; }
    line(x, n, z, y = .9) { for (let i = 0; i < n; i++) this.coin(x, y, z + i * 1.6); }

    /* Formacije novčića za Coin Frenzy */
    formation(sec) {
      const v = this.speedAt(this.z), end = this.z + v * sec, r = this.rng;
      while (this.z < end) {
        const z = this.z, kind = r.int(0, 3), L = 20;
        for (let q = 0; q < L; q += 1.5) {
          if (kind === 0) this.coin(Math.sin(q / L * 6.283) * LW, .9, z + q);
          else if (kind === 1) { this.coin(-LW, .9, z + q); this.coin(LW, .9, z + q); }
          else if (kind === 2) this.coin(N.laneX(Math.floor(q / L * 3) % 3), .9 + Math.abs(Math.sin(q * .45)) * 1.3, z + q);
          else if (q % 3 < 1.5) for (let l = 0; l < 3; l++) this.coin(N.laneX(l), .9, z + q);
        }
        if (r.chance(.4)) this.item('gem', N.laneX(r.int(0, 2)), 1, z + L + 1.5);
        this.rest((L + 3) / v);
        if (r.chance(.6)) this.row(this.perm([this.X(), r.chance(.4) ? this.same('L')() : null, null]), .8, { bare: true });
      }
    }

    genSeg(d) {
      const seg = Object.assign({ z0: this.z, z1: 0, mul: 1 }, d), v0 = this.speedAt(this.z); seg.desc = d; this.cur = seg; this.segs.push(seg); this.boost = 0;
      const until = (sec, f) => { const end = this.t + sec; let guard = 0; while (this.t < end && guard++ < 200) f(); };
      const beam = (lanes, gap, item) => { const v = this.speedAt(this.z), c = [null, null, null]; lanes.forEach(l => { c[l] = { t: 'beam', len: v * .42, v }; }); this.row(c, gap, { bare: !item, item }); };
      switch (d.k) {
        case 'tutorial':
          this.rest(1); this.row([null, { t: 'barrier' }, null], 1.4, { hint: 'side' }); this.row([{ t: 'barrier' }, { t: 'barrier' }, null], 1.9, { hint: 'side' });
          this.row([0, 1, 2].map(() => ({ t: 'hurdle' })), 2.1, { hint: 'up' }); this.row([0, 1, 2].map(() => ({ t: 'gate' })), 2.1, { hint: 'down' });
          this.row([{ t: 'barrier' }, { t: 'hurdle' }, { t: 'barrier' }], 2, { hint: 'up' }); this.rest(1.4); break;
        case 'normal': until(d.sec, () => this.pattern()); this.rest(.6); break;
        case 'over': this.boost = .2; until(d.sec, () => this.pattern(.96)); this.boost = 0; this.rest(1.2); this.line(N.laneX(this.lane), 6, this.z); this.rest(.8); break;
        case 'rest': this.line(N.laneX(this.lane), 7, this.z + 2); this.rest(d.sec); break;
        case 'coins': this.formation(d.sec); break;
        case 'gate': this.rest(.9); seg.z0 = this.z; this.gates.push({ z: this.z, world: d.world }); this.world = d.world; this.line(N.laneX(this.lane), 6, this.z + 3); this.rest(1.5); break;
        case 'event': {
          const e = N.EVENTS[d.ev]; this.rest(1);
          if (d.ev === 'frenzy') this.formation(e.sec);
          else if (d.ev === 'extreme') { seg.mul = this.mul = 1.25; until(e.sec, () => this.pattern(1.05)); this.mul = 1; this.rest(1); }
          else if (d.ev === 'laser') until(e.sec, () => { const g = N.lerp(1.15, .72, this.diffAt(this.z)), q = this.rng.int(0, 3); const f = t => ({ t }); if (q === 0) this.row([f('laserLow'), f('laserLow'), f('laserLow')], g); else if (q === 1) this.row([f('laserHigh'), f('laserHigh'), f('laserHigh')], g); else if (q === 2) this.row(this.perm([f('grid'), f('grid'), null]), g); else this.row(this.perm([f('grid'), f('laserLow'), f('laserHigh')]), g); });
          else if (d.ev === 'storm') until(e.sec, () => { const g = N.lerp(1.05, .7, this.diffAt(this.z)); beam(this.perm([0, 1, 2]).slice(0, this.rng.chance(.35 + this.diffAt(this.z) * .5) ? 2 : 1), g, this.rng.chance(.4) ? 'gem' : ''); });
          else until(e.sec, () => this.pattern(d.ev === 'perfect' ? 1.05 : 1));
          this.rest(.7); break;
        }
        case 'boss': {
          const B = N.BOSSES[d.boss], v = v0; let i = 0; this.rest(2.6); // ulazak
          until(38, () => {
            const D = N.clamp(this.diffAt(this.z) + d.round * .03, 0, 1), g = N.lerp(1.4, .82, D), a = B.atk[i % B.atk.length], item = i % 3 === 1 ? 'core' : ''; i++;
            const r0 = this.speedAt(this.z) * 1.9, P = t => ({ t, r0 }), o = { item, bare: !item };
            if (a === 'beam') beam([this.rng.int(0, 2)], g, item); else if (a === 'beam2') beam(this.perm([0, 1, 2]).slice(0, 2), g, item);
            else if (a === 'orb') this.row(this.perm([P('orb'), null, null]), g, o); else if (a === 'orb2') this.row(this.perm([P('orb'), P('orb'), null]), g, o);
            else if (a === 'wave') this.row([P('wave'), P('wave'), P('wave')], g, o); else this.row([P('blade'), P('blade'), P('blade')], g, o);
          });
          this.rest(1.6); seg.v = v; break;
        }
      }
      seg.z1 = this.z;
    }

    /* Boss je pobeđen: ukloni ostatak borbe i nastavi plan */
    cut(dist, newZ) {
      const later = this.segs.filter(s => s.z0 > dist); this.queue = later.map(s => s.desc).concat(this.queue);
      this.segs = this.segs.filter(s => s.z0 <= dist); const cur = this.segs[this.segs.length - 1]; if (cur) cur.z1 = Math.min(cur.z1, dist);
      this.gates = this.gates.filter(g => g.z <= dist); this.world = this.gates[this.gates.length - 1].world;
      this.obs.sweep(o => o.z <= dist); this.coins.sweep(o => o.z <= dist); this.items.sweep(o => o.z <= dist); this.rows = this.rows.filter(r => r.z <= dist);
      this.z = newZ; this.t += 2; this.ready = [this.t, this.t, this.t]; this.lane = 1; this.laneReady = this.t; this.mul = 1;
    }
    /* Coin Rush powerup: popuni prazna mesta novčićima, dalje od prepreka */
    rush(from, to) {
      for (let z = from; z < to; z += 2.4) {
        if (this.rows.some(r => z > r.z - 2.6 && z < r.z + r.len + 2.2)) continue;
        for (let l = 0; l < 3; l++) this.coin(N.laneX(l), .9, z);
      }
    }
    clean(dist) {
      const lim = dist - 14;
      this.obs.sweep(o => !(o.dead && o.vis <= 0) && o.z + o.len > lim); this.coins.sweep(o => !o.dead && o.z > dist - 5); this.items.sweep(o => !o.dead && o.z > dist - 5);
      while (this.rows.length && this.rows[0].z + this.rows[0].len < lim) this.rows.shift();
      while (this.gates.length > 2 && this.gates[1].z < dist - 60) this.gates.shift();
    }
  };
})(window.NR);
