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
    // rupe i pokretni delovi staze
    void: T('X', { side: true, long: true, hw: .8, y0: -40, y1: .06 }), gap: T('L', { y0: -40, y1: .05, hw: 1 }), crumble: T('X', { side: true, long: true, hw: .8, y0: -40, y1: .06 }), raft: T('.', { len: 1 }),
    // posebne prepreke po svetovima
    slab: T('X', { len: 1.2 }), root: T('L', { y1: .74, len: .7, hw: .9 }), vine: T('H', { y0: 1.12, y1: 3.6, len: .6, hw: .95 }),
    firejet: T('X', { len: 1, hw: .66 }), lavaflow: T('L', { y1: .3, len: 2.4, hw: .9 }), flamebar: T('H', { y0: 1.12, y1: 3.4, len: .5, hw: .95 }),
    icicle: T('X', { m: 'fall', len: 1.3 }), iceblock: T('X', { len: 1.3 }), snowball: T('X', { m: 'on', kf: .35, len: 1.5 }), icewall: T('L', { y1: .74, len: .6, hw: .9 }), icebar: T('H', { y0: 1.12, y1: 3.6, len: .7, hw: .95 }),
    beam: T('X', { e: true, m: 'beam', hw: .78, y1: 9 }), orb: T('X', { e: true, m: 'proj', len: .6, hw: .62 }), wave: T('L', { e: true, m: 'proj', len: .5, hw: 1.05, y1: .72 }), blade: T('H', { e: true, m: 'proj', len: .4, hw: 1.05, y0: 1.12, y1: 3.4 })
  };

  const MOVE = .15, MOVE_ICE = .26;                   // s po traci (igra: 0.13, na ledu 0.23)
  const LEAD = { X: 0, '.': 0, P: 0, L: .17, H: .1 };  // koliko pre reda akcija mora da krene
  const REC = { X: 0, '.': .05, P: .34, L: .42, H: .26 }; // oporavak posle reda

  class Pool { constructor(mk) { this.mk = mk; this.a = []; this.n = 0; } get() { if (this.n === this.a.length) this.a.push(this.mk()); return this.a[this.n++]; } clear() { this.n = 0; }
    sweep(keep) { let w = 0; for (let i = 0; i < this.n; i++) { const o = this.a[i]; if (keep(o)) { this.a[i] = this.a[w]; this.a[w++] = o; } } this.n = w; } }
  N.Pool = Pool;

  const PROFILE = {
    classic: { v: z => 13 + 17 * (1 - N.exp(-z / 3000)), d: z => 1 - N.exp(-z / 2600) },
    time: { v: z => 17 + 12 * (1 - N.exp(-z / 1400)), d: z => .22 + .6 * (1 - N.exp(-z / 1300)) },
    coin: { v: z => 17 + 6 * (1 - N.exp(-z / 900)), d: z => .12 + .25 * (1 - N.exp(-z / 900)) },
    survival: { v: z => 15 + 17 * (1 - N.exp(-z / 1900)), d: z => .18 + .8 * (1 - N.exp(-z / 1800)) },
    boss: { v: z => 15 + 12 * (1 - N.exp(-z / 4200)), d: z => .22 + .6 * (1 - N.exp(-z / 4200)) }
  };
  PROFILE.daily = PROFILE.course = PROFILE.race = PROFILE.classic;
  PROFILE.arena = { v: z => 16 + 14 * (1 - N.exp(-z / 1500)), d: z => .16 + .75 * (1 - N.exp(-z / 1500)) };
  PROFILE.coop = { v: z => 14.5 + 14 * (1 - N.exp(-z / 2400)), d: z => .1 + .75 * (1 - N.exp(-z / 2400)) };

  N.Track = class {
    constructor(o) { // {seed, mode, map, recent, mods, level, tutorial}
      this.rng = new N.Rng(o.seed); this.mode = o.mode; this.mods = o.mods || [];
      this.recent = (o.recent || []).slice(); this.map = N.mapById(o.map) || N.MapRotation.pick(this.rng, this.recent, 0, o.world); this.world = this.map.w; N.MapRotation.note(this.recent, this.map.id);
      this.path = new N.Path(); this.holes = []; this.zones = []; this.forks = []; this.br = 0; this.rngW = new N.Rng(N.hashStr('svet' + o.seed)); this.bag = this.worlds(); this.lastCh = (o.recentCh || []).slice(); this.mv = MOVE; this.grav = 1; this.mir = 1; this.round = 0;
      this.prof = PROFILE[o.mode];
      // iskusniji igrači preskaču najsporiji deo zagrevanja; izazov je isti za sve
      this.offset = o.mode === 'classic' ? Math.min(o.level || 1, 25) * 14 : o.mode === 'daily' ? 200 : o.mode === 'course' || o.mode === 'race' ? 500 + (this.map.diff - 1) * 900 : 0;
      this.obs = new Pool(() => ({})); this.coins = new Pool(() => ({})); this.items = new Pool(() => ({})); this.rows = [];
      this.segs = []; this.gates = [{ z: -1e9, world: this.world, map: this.map, tr: '' }]; this.zones.push({ k: 'arch', z0: 14, z1: 16, map: this.map }); this.queue = [];
      this.z = 34; this.t = 0; this.ready = [0, 0, 0]; this.lane = 1; this.laneReady = 0;
      this._sp = [0, 0]; this.rngP = new N.Rng(N.hashStr('pu' + o.seed)); this.pu = N.PU.has(o.mode) && !this.has('nopower'); this.lastPu = []; this.sincePu = 0; this.nextPu = 6; this.lastFork = -1; this.keep = N.PU.KEEP[o.mode === 'race' || o.mode === 'arena' || o.mode === 'coop' ? 'mp' : 'sp']; this.sinceItem = 0; this.nextItem = 7; this.sinceCell = 0; this.lastTpl = null; this.lastEvent = null; this.mul = 1; this.rejected = 0;
      this.tutorial = !!o.tutorial;
      this.plan = this['plan_' + o.mode] ? this['plan_' + o.mode]() : this.plan_classic();
    }
    has(m) { return this.mods.includes(m); }
    speedAt(z) { return this.prof.v(z + this.offset) * this.mul * (this.has('turbo') ? 1.12 : 1); }
    diffAt(z) { return N.clamp(this.prof.d(z + this.offset) * (.9 + .12 * N.sin(z * .021)) + (this.boost || 0), 0, 1); }

    /* ── Planovi režima (redosled segmenata) ── */
    pickEvent() { const e = this.rng.pick(Object.keys(N.EVENTS).filter(k => k !== this.lastEvent)); this.lastEvent = e; return e; }
/* Jedna mapa: ručno složene deonice + izazovi (C) + događaj (E). `o`: {ch: najviše izazova, ev, short} */
    *stage(o) {
      const m = this.map; this.mir = this.rng.chance(.5) ? 1 : -1; let seq = m.seq, ch = 0; const flip = this.mir;
      if (o.short) { const S = seq.filter(q => q.t === 'S'), i = this.rng.int(0, S.length - o.short); seq = S.slice(i, i + o.short); if (o.ch) seq.splice(1, 0, { t: 'C' }); }
      for (const q of seq) {
        if (q.t === 'E') { if (o.ev) yield { k: 'event', ev: this.pickEvent() }; }
        else if (q.t === 'C') { if (ch < o.ch) { ch++; yield { k: 'ch', id: this.pickCh(m), lvl: N.clamp(m.diff - 1 + Math.floor((this.round + ch) / 2) + (this.mode === 'course' || this.mode === 'race' ? 1 : 0), 1, 3) }; } else yield { k: 'normal', sec: 5 }; }
        else yield { k: 'sec', q, mir: flip };
        if (o.coins) yield { k: 'coins', sec: 5 };
      }
    }
    pickCh(m) { const bad = this.lastCh.slice(-6), l = m.ch.filter(c => !bad.includes(c)), c = this.rng.pick(l.length ? l : m.ch.filter(q => q !== bad[bad.length - 1])); this.lastCh.push(c); if (this.lastCh.length > 10) this.lastCh.shift(); return c; }
    /* Svetovi se smenjuju kao karte iz špila: nijedan se ne ponavlja dok se ne obiđu svi, i nikad dva puta zaredom isti */
    worlds() { const L = this.rngW.shuffle(N.WORLDS.map((_, i) => i).filter(i => i !== this.world)); return L; }
    nextWorld() { if (!this.bag.length) { const L = this.rngW.shuffle(N.WORLDS.map((_, i) => i)); if (L[0] === this.world) { L[0] = L[3]; L[3] = this.world; } this.bag = L; } return this.bag.shift(); }
    next(world) { this.round++; if (world === undefined) world = this.nextWorld(); const m = N.MapRotation.pick(this.rng, this.recent, this.round, world); N.MapRotation.note(this.recent, m.id); return { k: 'gate', world: m.w, map: m.id }; }
    *plan_classic() {
      if (this.tutorial) yield { k: 'tutorial' };
      for (let n = 0, b = 0; ; n++) { // kratke etape: novi svet otprilike na svakih pola minuta
        yield* this.brisk(n); if (n % 8 === 7) yield { k: 'over', sec: 9 };
        if (n % 5 === 2) { yield { k: 'rest', sec: 2 }; yield { k: 'boss', boss: N.WORLDS[this.world].boss, round: b++, sec: 23 }; yield this.next(); } // boss čuva izlaz iz svake pete mape
        else yield n % 5 === 1 ? this.grandNext() : this.next();
      }
    }
    /* Etapa za Classic i Dnevni izazov: deonica iz mape, pa redom račvanje, izazov ili događaj */
    *brisk(n) {
      const m = this.map, r = this.rng; this.mir = r.chance(.5) ? 1 : -1; const S = m.seq.filter(q => q.t === 'S' && q.f !== 'fork' && (q.fa[0] || 0) <= 4), F = m.seq.filter(q => q.t === 'S' && q.f === 'fork'), i = r.int(0, S.length - 1), sec = q => ({ k: 'sec', q, mir: this.mir });
      yield sec(S[i]); const t = n % 3; if (t === 0) yield sec(r.pick(F)); else if (t === 1) yield { k: 'ch', id: this.pickCh(m), lvl: N.clamp(m.diff - 1 + Math.floor((this.round + 1) / 3), 1, 3) }; else yield { k: 'event', ev: this.pickEvent(), part: .7 };
    }
    /* Veliko račvanje: levo se ide dublje u isti svet (druga mapa), desno odmah u sledeći; obe strane izlaze na istu kapiju */
    grandNext() {
      const pick = w => { const m = N.MapRotation.pick(this.rng, this.recent, this.round, w); N.MapRotation.note(this.recent, m.id); return m.id; }, left = pick(this.world), g = this.next(), right = pick(g.world); return { k: 'grand', left, right, world: g.world, map: g.map };
    }
    leave() { return this.round % 3 === 2 ? this.grandNext() : this.next(); } // izlaz iz mape u ostalim režimima
    *plan_time() { while (true) { yield* this.stage({ short: 3, ch: this.round % 2, ev: false }); yield { k: 'event', ev: this.rng.pick(['double', 'extreme', 'laser']) }; yield this.leave(); } }
    *plan_coin() { while (true) { yield { k: 'coins', sec: 6 }; yield* this.stage({ short: 2, ch: 0, coins: true }); yield this.next(); } }
    *plan_survival() { while (true) { yield* this.stage({ short: 3, ch: 1 }); yield { k: 'over', sec: 8 }; yield this.leave(); } }
    *plan_boss() { const o = [['sentinel', 0], ['titan', 6], ['firewall', 5], ['guardian', 7]]; let n = 0; while (true) { const [b, w] = o[n % 4]; if (n) yield this.next(w); yield* this.stage({ short: n ? 2 : 1, ch: 0 }); yield { k: 'rest', sec: 1.6 }; yield { k: 'boss', boss: b, round: n }; n++; } }
    *plan_race() { yield* this.plan_course(); }
    // bez bosova: pobeda nad bosom skraćuje stazu, a ovde svi moraju da imaju istu
    *plan_arena() { while (true) { yield* this.stage({ short: 4, ch: 1 }); yield { k: 'over', sec: 7 }; yield this.leave(); } }
    *plan_coop() { while (true) { yield* this.stage({ short: 4, ch: 1 }); yield { k: 'coins', sec: 5 }; yield this.leave(); } }
    *plan_course() { yield* this.stage({ ch: 3 }); yield { k: 'finish' }; while (true) yield { k: 'rest', sec: 3 }; }

    gen(until) { while (this.z < until) this.genSeg(this.queue.shift() || this.plan.next().value); }

    /* ── Rešavač: da li postoji traka do koje se stiže na vreme? ── */
    solve(kinds, T, lenT, react) {
      const out = [Infinity, Infinity, Infinity]; let ok = false;
      for (let b = 0; b < 3; b++) {
        const c = kinds[b]; if (c === 'X') continue;
        for (let a = 0; a < 3; a++) if (this.ready[a] + react + Math.abs(a - b) * this.mv + LEAD[c] <= T) { out[b] = T + lenT + (c === 'L' ? REC.L / this.grav + (this.grav < 1 ? .17 : 0) : REC[c]); ok = true; break; }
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
      const cand = [0, 1, 2].filter(b => sol[b] < Infinity && this.laneReady + react + Math.abs(b - this.lane) * this.mv + LEAD[kinds[b]] <= T);
      const all = cand.length ? cand : [0, 1, 2].filter(b => sol[b] < Infinity);
      const b = this.rng.weighted(all, l => (kinds[l] === '.' ? 1.5 : 1.7) / (1 + Math.abs(l - this.lane) * .5));
      const row = { z, len, kinds, passed: false, hit: false, hint: o.hint || '', path: b, seg: this.cur, t: T, br: this.br };
      this.rows.push(row);
      cells.forEach((c, l) => { if (c && !c.skip) this.place(c, l, z, row); });
      if (!o.bare || this.rich) this.dress(z0, z, b, kinds[b], len, o);
      this.ready = sol; this.t = T + len / v; this.lane = b; this.laneReady = sol[b]; this.z = z + len;
      return row;
    }
    place(c, lane, z, row) {
      const d = N.OB[c.t], o = this.obs.get();
      o.t = c.t; o.k = d.k; o.lane = lane; o.x = o.x0 = c.x !== undefined ? c.x : N.laneX(lane); o.z = z; o.len = c.len || d.len; o.hw = d.hw; o.y0 = d.y0; o.y1 = d.y1; o.y = 0;
      o.e = d.e; o.m = d.m; o.side = d.side; o.long = !!d.long; o.kf = d.kf || 0; o.xa = c.xa || 0; o.xb = c.xb || 0; o.ph = c.ph || 0; o.f = c.f || 0; o.r0 = c.r0 || 0;
      o.rel = 999; o.vis = 1; o.tele = 0; o.dead = false; o.seed = this.rng.next(); o.row = row; o.off = 1; o.v = c.v || 0; o.fired = false; o.span = c.span || 1; o.br = this.br;
      return o;
    }

    /* Novčići, powerupi i posebni predmeti na bezbednoj putanji ka redu */
    dress(z0, z, b, kind, len, o) {
      const r = this.rng, x = N.laneX(b), room = z - z0, coin = this.mode === 'coin';
      this.sinceItem++; this.sinceCell++;
      const mid = z0 + room * .52;
      if (this.pu && !this.br && !o.item && !(this.tutorial && this.cur.k === 'tutorial') && ++this.sincePu >= this.nextPu && room > 5) { this.sincePu = 0; this.nextPu = this.rngP.int(...N.PU.EVERY); this.power(x, mid); return; }
      if (o.item) { this.item(o.item, x, 1, mid); return; }
      if (this.mode === 'survival' && this.sinceCell >= 2 && room > 5) { this.sinceCell = 0; this.item('cell', x, 1, mid); return; }
      if (this.mode === 'time' && this.sinceItem >= 9) { this.sinceItem = 0; this.item('clock', x, 1, mid); return; }
      if (this.mode !== 'survival' && !this.has('nopower') && this.sinceItem >= this.nextItem && room > 5 && this.mode !== 'time') {
        this.sinceItem = 0; this.nextItem = r.int(10, 15);
        const ids = Object.keys(N.POWERS).filter(k => !(coin && ['double', 'multi'].includes(k)));
        this.item(r.weighted(ids, k => N.POWERS[k].w), x, 1, mid); return;
      }
      if (r.chance(coin ? .95 : this.br && !this.big ? (this.rich ? .95 : .3) : .56)) {
        const step = 1.7;
        if (kind === 'L') { const span = this.speedAt(z) * .5; for (let i = -2; i <= 2; i++) this.coin(x, .9 + 1.45 * (1 - i / 2.4 * (i / 2.4)), z + len / 2 + i * span / 4.6); }
        else if (kind === 'H') { for (let i = -2; i <= 2; i++) this.coin(x, .5, z + len / 2 + i * 1.3); }
        else { const n = r.int(3, 5); for (let i = 0; i < n; i++) { const q = z - .4 - i * step; if (q > z0 + room * .3) this.coin(x, .9, q); } }
      } else if (r.chance(this.rich ? .6 : .05)) this.item('gem', x, 1, mid);
    }
    coin(x, y, z) { const c = this.coins.get(); c.x = x; c.y = y; c.z = z; c.dead = false; c.mag = 0; c.br = this.br; return c; }
    item(id, x, y, z) { const c = this.items.get(); c.id = id; c.x = x; c.y = y; c.z = z; c.dead = false; c.br = this.br; c.pu = false; c.red = false; return c; }
    /* Moć koja se skuplja (js/powerups.js); boja mine se zna čim se pojavi */
    power(x, z) { const c = this.item(N.PU.pick(this.rngP, this.mode, this.lastPu), x, 1, z); c.pu = true; c.red = this.rngP.chance(.5); return c; }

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
          if (kind === 0) this.coin(N.sin(q / L * 6.283) * LW, .9, z + q);
          else if (kind === 1) { this.coin(-LW, .9, z + q); this.coin(LW, .9, z + q); }
          else if (kind === 2) this.coin(N.laneX(Math.floor(q / L * 3) % 3), .9 + Math.abs(N.sin(q * .45)) * 1.3, z + q);
          else if (q % 3 < 1.5) for (let l = 0; l < 3; l++) this.coin(N.laneX(l), .9, z + q);
        }
        if (r.chance(.4)) this.item('gem', N.laneX(r.int(0, 2)), 1, z + L + 1.5);
        this.rest((L + 3) / v);
        if (r.chance(.6)) this.row(this.perm([this.X(), r.chance(.4) ? this.same('L')() : null, null]), .8, { bare: true });
      }
    }

/* ── Zadaci deonica ── */
    hole(z0, z1, mask) { this.holes.push({ z0, z1, m: mask, br: this.br }); }
    gapLen() { return this.speedAt(this.z) * (this.grav < 1 ? .5 : .27) + .4; }
    pit(g, bare) { const len = this.gapLen(), r = this.row([0, 1, 2].map(() => ({ t: 'gap', len })), g, { bare }); if (r) this.hole(r.z, r.z + r.len, 7); return r; }
    /* Suženje: postoje samo trake `open`; f slaže redove unutar njega */
    corridor(open, g, f, type = 'void', tail = .22) {
      const base = () => [0, 1, 2].map(l => (open.includes(l) ? null : { t: 'void', skip: true, len: .4 })), r = this.row(base(), g, { bare: true }); if (!r) return null;
      f(base); const v = this.speedAt(this.z); this.z += v * tail; this.t += tail; let mask = 0;
      [0, 1, 2].forEach(l => { if (open.includes(l)) return; mask |= 1 << l; const o = this.place({ t: type, len: this.z - r.z }, l, r.z, r); o.open = open; });
      this.ready = this.ready.map((q, l) => (open.includes(l) ? Math.max(q, this.t) : Infinity)); this.laneReady = Math.max(this.laneReady, this.t); if (!open.includes(this.lane)) this.lane = open[0]; // iz suženja se izlazi tek kad prođe rupa
      this.hole(r.z, this.z, mask); return r;
    }
    pass() { const r = this.rng; return { t: this.typ(r.chance(.5) ? 'L' : 'H') }; } // prepreka koja se prelazi bez promene trake
    task(f, a) {
      const r = this.rng, D = this.diffAt(this.z), g = N.lerp(1.15, .78, D), v = () => this.speedAt(this.z), n = a[0] || 3;
      switch (f) {
        case 'gaps': for (let i = 0; i < n; i++) { this.pit(g * (i ? 1 : 1.15)); if (r.chance(.35 + D * .4)) this.pattern(); } break;
        case 'islands': for (let i = 0; i < n; i++) { this.pit(g * 1.05, true); if (r.chance(.4 + D * .5)) this.row(this.perm(r.chance(.5 + D * .3) ? [this.X(), this.X(), null] : [this.X(), this.same('L')(), null]), .72); } break;
        case 'narrow': { const o = [1]; this.corridor(o, g * 1.25, base => { for (let i = 0; i < n; i++) { const c = base(); if (i % 2 || r.chance(.6)) c[1] = this.pass(); this.row(c, g * .95); } }); break; }
        case 'edge': { let side = r.chance(.5) ? 0 : 2; for (let k = 0; k < Math.ceil(n / 2); k++) { const o = [0, 1, 2].filter(l => l !== side); this.corridor(o, g * 1.1, base => { for (let i = 0; i < 2; i++) { const c = base(), l = r.pick(o); c[l] = r.chance(.65) ? this.X() : this.pass(); if (r.chance(D * .6)) { const q = o.find(x => x !== l); c[q] = this.pass(); } this.row(c, g); } }); side = 2 - side; } break; }
        case 'split': case 'fork': this.fork(); break;
        case 'zig': case 'crumble': { let b = r.int(0, 2); for (let i = 0; i < n; i++) { b = b === 1 ? (r.chance(.5) ? 0 : 2) : r.chance(.75) ? 1 : 2 - b; const two = f === 'crumble' && r.chance(.55 - D * .4), o = two ? [b, b === 1 ? r.pick([0, 2]) : 1] : [b]; this.corridor(o, i ? g * .8 : g * 1.15, base => { if (f === 'zig' && r.chance(D * .5)) { const c = base(); c[b] = this.pass(); this.row(c, g * .85); } }, f === 'crumble' ? 'crumble' : 'void', .42); } break; }
        case 'raft': for (let i = 0; i < n; i++) { const b = r.int(0, 2), from = b === 1 ? r.pick([0, 2]) : 1; this.corridor([b], g * 1.2, () => {}, 'void', .5); const h = this.holes[this.holes.length - 1]; if (!h) break; h.m = 7; this.place({ t: 'raft', len: h.z1 - h.z0, xa: N.laneX(from), xb: N.laneX(b) }, b, h.z0, this.rows[this.rows.length - 1]); } break;
        case 'levels': for (let i = 0; i < n; i++) { const L = v() * 1.7, up = r.pick([0, 2]), c = [null, null, null]; c[up] = { t: 'platform', len: L }; c[2 - up] = r.chance(.6) ? { t: N.WORLDS[this.world].obs.long, len: L * .7 } : null; const w = this.row(c, g * 1.15, { bare: true }); if (w) { for (let q = 5; q < L - 1; q += 1.8) this.coin(N.laneX(up), 2.4, w.z + q); this.item('gem', N.laneX(up), 2.1, w.z + L * .9); } } this.pattern(); break;
        default: { const end = this.t + n; let k = 0; while (this.t < end && k++ < 200) this.pattern(); }
      }
    }
    /* Račvanje: posle najave staza se deli na dve grane sa po tri trake. Obe se prave uvek i do kraja, istim rešavačem;
       trkač ide samo jednom. Grane dele meru puta z, pa se spajaju na istom mestu i poredak u trci ostaje jasan. */
    fork() {
      const F = N.Forks, r = this.rng, P = F.PAIRS[this.world]; let i = r.int(0, P.length - 1); if (P.length > 1 && this.world * 10 + i === this.lastFork) i = (i + 1) % P.length; this.lastFork = this.world * 10 + i;
      const flip = r.chance(.5), A = P[i][0], B = P[i][1], L = flip ? B : A, Q = flip ? A : B, v0 = this.speedAt(this.z), f = { zs: this.z, zl: 0, z1: 0, e: 0, amt: F.AMT, h: F.H * (Q.up - L.up), L, R: Q, def: flip ? 1 : -1, w: this.world, map: this.map, id: this.forks.length ? this.forks[this.forks.length - 1].id + 1 : 1, big: 0 };
      this.line(-LW, 3, this.z + v0 * 1.1); this.line(LW, 3, this.z + v0 * 1.1); this.rest(F.APPROACH); f.zl = this.z; f.e = v0 * 1.5;
      const z0 = this.z, t0 = this.t, from = this.rows.length, end = z0 + v0 * F.LEN, last = this.lastTpl, out = [], boost = this.boost;
      for (const s of [-1, 1]) {
        const q = s < 0 ? L : Q; this.z = z0; this.t = t0; this.ready = [t0, t0, t0]; this.lane = 1 + s; this.laneReady = t0; this.lastTpl = last; this.br = s; this.mul = F.RATE[q.hard]; this.rich = q.hard; this.boost = q.hard ? .12 : -.16; const c0 = this.coins.n, want = this.pu && this.rngP.chance(N.PU.ROUTE[q.hard]);
        this.rest(.85); let k = 0; do { const t = q.f[k % q.f.length]; this.task(t[0], t[1]); } while (++k < 12 && this.z < end);
        this.ready = [this.t, this.t, this.t]; this.laneReady = this.t; if (!q.f.some(t => t[0] === 'run')) this.pattern(); this.rest(.35);
        for (let i = c0; i < this.coins.n; i++) { const c = this.coins.a[i]; if (c.y < 1.2 && !(this.maskAt(c.z, s) & 1 << Math.round(c.x / LW) + 1)) c.dead = true; } // ništa ne lebdi iznad rupe
        if (want) this.prize(from, z0 + (this.z - z0) * .35, s); if (q.hard) for (const u of [.2, .5, .75]) this.prize(from, z0 + (this.z - z0) * u, s, true); out.push({ z: this.z, t: this.t, lane: this.lane });
      }
      const z1 = Math.max(out[0].z, out[1].z); for (const [k, s] of [[0, -1], [1, 1]]) { this.br = s; const n = Math.floor((z1 - out[k].z - 3) / 1.6); if (n > 2) this.line(N.laneX(out[k].lane), Math.min(n, 12), out[k].z + 3); }
      this.br = 0; this.rich = 0; this.mul = 1; this.boost = boost; const v = this.speedAt(z1); this.z = z1 + v * 1.1; this.t = Math.max(out[0].t, out[1].t) + 1.1; this.ready = [this.t, this.t, this.t]; this.lane = 1; this.laneReady = this.t; f.z1 = this.z;
      const mine = this.rows.splice(from).sort((a, b) => a.z - b.z); for (const q of mine) this.rows.push(q); this.forks.push(f);
    }
    /* Veliko račvanje: dve duge, potpuno odvojene putanje (oko 13 s), svaka u svojoj mapi i sa preprekama tog sveta.
       Ista brzina, isti broj nagrada i ista težina na obe strane; trajanje je isto jer dele meru puta z. */
    grand(d) {
      const F = N.Forks, r = this.rng, v0 = this.speedAt(this.z), mL = N.mapById(d.left), mR = N.mapById(d.right), w0 = this.world, route = m => ({ skin: '', name: m.name, hard: 0, up: 0, map: m, f: [] });
      const f = { zs: this.z, zl: 0, z1: 0, e: 0, amt: F.AMT, h: 0, L: route(mL), R: route(mR), def: r.chance(.5) ? 1 : -1, w: w0, map: this.map, id: this.forks.length ? this.forks[this.forks.length - 1].id + 1 : 1, grand: true, to: N.mapById(d.map) };
      this.line(-LW, 4, this.z + v0 * 1.2); this.line(LW, 4, this.z + v0 * 1.2); this.rest(F.APPROACH + .5); f.zl = this.z; f.e = v0 * 1.5;
      const z0 = this.z, t0 = this.t, from = this.rows.length, end = z0 + v0 * F.LONG, last = this.lastTpl, out = [], power = this.pu && this.rngP.chance(.7);
      for (const s of [-1, 1]) {
        const m = s < 0 ? mL : mR, c0 = this.coins.n, T = r.shuffle(m.seq.filter(q => q.t === 'S' && q.f !== 'fork')); this.z = z0; this.t = t0; this.ready = [t0, t0, t0]; this.lane = 1 + s; this.laneReady = t0; this.lastTpl = last; this.br = s; this.big = true; this.world = m.w; this.boost = 0;
        this.rest(1); let k = 0; do { const q = T[k % T.length]; this.task(q.f, [Math.min(q.fa[0] || 3, 3)]); this.rest(.3); if (this.z < end) this.pattern(); } while (++k < 20 && this.z < end);
        this.ready = [this.t, this.t, this.t]; this.laneReady = this.t; this.rest(.35);
        for (let i = c0; i < this.coins.n; i++) { const c = this.coins.a[i]; if (c.y < 1.2 && !(this.maskAt(c.z, s) & 1 << Math.round(c.x / LW) + 1)) c.dead = true; }
        if (power) this.prize(from, z0 + (this.z - z0) * .4, s); for (const u of [.25, .7]) this.prize(from, z0 + (this.z - z0) * u, s, true); out.push({ z: this.z, t: this.t, lane: this.lane });
      }
      const z1 = Math.max(out[0].z, out[1].z); for (const [k, s] of [[0, -1], [1, 1]]) { this.br = s; const n = Math.floor((z1 - out[k].z - 3) / 1.6); if (n > 2) this.line(N.laneX(out[k].lane), Math.min(n, 12), out[k].z + 3); }
      this.br = 0; this.big = false; this.world = w0; this.z = z1 + this.speedAt(z1) * 1.5; this.t = Math.max(out[0].t, out[1].t) + 1.5; this.ready = [this.t, this.t, this.t]; this.lane = 1; this.laneReady = this.t; f.z1 = this.z;
      const mine = this.rows.splice(from).sort((a, b) => a.z - b.z); for (const q of mine) this.rows.push(q); this.forks.push(f); return f;
    }
    /* Nagrada na grani: u bezbednoj traci između dva reda, nikad nad rupom ni u prepreci */
    prize(from, z0, br, gem) {
      const R = this.rows.slice(from).filter(r => r.br === br), put = (x, z) => (gem ? this.item('gem', x, 1, z) : this.power(x, z)), free = (z, l) => { for (let q = z - 2; q <= z + 2; q += 1) if (!(this.maskAt(q, br) & 1 << l)) return false; for (let i = 0; i < this.obs.n; i++) { const o = this.obs.a[i]; if (o.br === br && Math.abs(o.x - N.laneX(l)) < 1.6 && o.z < z + 3 && o.z + o.len > z - 3) return false; } return true; };
      for (let i = 1; i < R.length; i++) { const a = R[i - 1].z + R[i - 1].len, z = a + (R[i].z - a) * .5; if (z > z0 && R[i].z - a > 7 && free(z, R[i].path)) return put(N.laneX(R[i].path), z); }
      return put(N.laneX(this.lane), this.z);
    }
    forkAt(z) { for (const f of this.forks) if (z >= f.zs && z < f.z1) return f; return null; }
    shape(name, args, m) { const f = N.SHAPES[name]; return f(args[0], m, ...args.slice(1)); }
    zoneAt(k, z) { for (const q of this.zones) if (q.k === k && z >= q.z0 && z < q.z1) return q; return null; }

    genSeg(d) {
      const seg = Object.assign({ z0: this.z, z1: 0, mul: 1 }, d), v0 = this.speedAt(this.z); seg.desc = d; this.cur = seg; this.segs.push(seg); this.boost = 0; let sh = null, pz = this.z;
      const until = (sec, f) => { const end = this.t + sec; let guard = 0; while (this.t < end && guard++ < 200) f(); };
      const beam = (lanes, gap, item) => { const v = this.speedAt(this.z), c = [null, null, null]; lanes.forEach(l => { c[l] = { t: 'beam', len: v * .42, v }; }); this.row(c, gap, { bare: !item, item }); };
      switch (d.k) {
        case 'tutorial':
          this.rest(1); this.row([null, { t: 'barrier' }, null], 1.4, { hint: 'side' }); this.row([{ t: 'barrier' }, { t: 'barrier' }, null], 1.9, { hint: 'side' });
          this.row([0, 1, 2].map(() => ({ t: 'hurdle' })), 2.1, { hint: 'up' }); this.row([0, 1, 2].map(() => ({ t: 'gate' })), 2.1, { hint: 'down' });
          this.row([{ t: 'barrier' }, { t: 'hurdle' }, { t: 'barrier' }], 2, { hint: 'up' }); this.rest(1.4); break;
        case 'sec': {
          const q = d.q, z = q.z; if (z === 'lowg') this.grav = .55; if (z === 'ice') this.mv = MOVE_ICE; const z0 = this.z; this.rest(.35);
          this.task(q.f, q.fa); this.rest(z === 'lowg' ? 1 : .45); this.grav = 1; this.mv = MOVE; if (z) this.zones.push({ k: z, z0, z1: this.z, map: this.map }); sh = this.shape(q.sh, q.sa, d.mir); break;
        }
        case 'ch': { const c = N.Challenge.build(this, d.id, d.lvl); seg.ch = c; sh = this.shape('curve', [this.rng.range(-26, 26)], 1); break; }
        case 'finish': this.rest(1.6); seg.z0 = this.z; this.zones.push({ k: 'finish', z0: this.z, z1: this.z + 1, map: this.map }); this.rest(5); break;
        case 'normal': until(d.sec, () => this.pattern()); this.rest(.6); break;
        case 'over': this.boost = .2; until(d.sec, () => this.pattern(.96)); this.boost = 0; this.rest(1.2); this.line(N.laneX(this.lane), 6, this.z); this.rest(.8); break;
        case 'rest': this.line(N.laneX(this.lane), 7, this.z + 2); this.rest(d.sec); break;
        case 'coins': this.formation(d.sec); break;
        case 'gate': { // prelaz u novu mapu: portal, tunel, lift, vazdušni hodnik ili mehanička kapija
          const m = N.mapById(d.map), tr = m.tr, v = v0; this.zones.push({ k: 'end', z0: this.z + v * .5, z1: this.z + v * .5 + 2, map: this.map }); this.rest(tr === 'gateway' ? 2 : 1.7); seg.z0 = this.z; seg.tr = tr; this.gates.push({ z: this.z, world: m.w, map: m, tr }); this.world = m.w; this.map = m;
          if (tr === 'tunnel') this.zones.push({ k: 'tunnel', z0: this.z - v * 1.3, z1: this.z + v * 1.2, map: m, warp: this.z });
          if (tr === 'corridor') { this.zones.push({ k: 'fly', z0: this.z - v * .9, z1: this.z + v * 1.15, map: m }); this.hole(this.z - v * .85, this.z + v * 1.1, 7); for (let i = -4; i < 6; i++) this.coin(N.sin(i * .7) * LW, 3.2, this.z + i * 2.6); } else this.line(N.laneX(this.lane), 6, this.z + 3);
          this.rest(2.3); this.zones.push({ k: 'arch', z0: this.z - v * .5, z1: this.z - v * .5 + 2, map: m }); if (tr === 'lift') sh = this.shape('lift', [.85], 1); break;
        }
        case 'grand': { // razdvajanje, dve duge putanje, pa zajednička kapija u sledeći svet
          const f = this.grand(d), m = f.to, v = v0; this.path.extend(pz, f.zl, this.shape('straight', [], 1)); this.path.split(f.zl, f.z1); pz = f.z1; seg.fork = f; seg.z0 = f.z1; seg.tr = 'portal';
          this.gates.push({ z: f.z1, world: m.w, map: m, tr: 'portal' }); this.world = m.w; this.map = m; this.line(0, 6, this.z + 4); this.rest(2.6); this.zones.push({ k: 'arch', z0: this.z - v * .5, z1: this.z - v * .5 + 2, map: m }); break;
        }
        case 'event': {
          const e = { sec: N.EVENTS[d.ev].sec * (d.part || 1) }; this.rest(1);
          if (d.ev === 'frenzy') this.formation(e.sec);
          else if (d.ev === 'extreme') { seg.mul = this.mul = 1.25; until(e.sec, () => this.pattern(1.05)); this.mul = 1; this.rest(1); }
          else if (d.ev === 'laser') until(e.sec, () => { const g = N.lerp(1.15, .72, this.diffAt(this.z)), q = this.rng.int(0, 3); const f = t => ({ t }); if (q === 0) this.row([f('laserLow'), f('laserLow'), f('laserLow')], g); else if (q === 1) this.row([f('laserHigh'), f('laserHigh'), f('laserHigh')], g); else if (q === 2) this.row(this.perm([f('grid'), f('grid'), null]), g); else this.row(this.perm([f('grid'), f('laserLow'), f('laserHigh')]), g); });
          else if (d.ev === 'storm') until(e.sec, () => { const g = N.lerp(1.05, .7, this.diffAt(this.z)); beam(this.perm([0, 1, 2]).slice(0, this.rng.chance(.35 + this.diffAt(this.z) * .5) ? 2 : 1), g, this.rng.chance(.4) ? 'gem' : ''); });
          else until(e.sec, () => this.pattern(d.ev === 'perfect' ? 1.05 : 1));
          this.rest(.7); break;
        }
        case 'boss': {
          const B = N.BOSSES[d.boss], v = v0; let i = 0; this.rest(2.6); // ulazak
          until(d.sec || 38, () => {
            const D = N.clamp(this.diffAt(this.z) + d.round * .03, 0, 1), g = N.lerp(1.4, .82, D), a = B.atk[i % B.atk.length], item = (d.sec ? i % 2 === 1 : i % 3 === 1) ? 'core' : ''; i++;
            const r0 = this.speedAt(this.z) * 1.9, P = t => ({ t, r0 }), o = { item, bare: !item };
            if (a === 'beam') beam([this.rng.int(0, 2)], g, item); else if (a === 'beam2') beam(this.perm([0, 1, 2]).slice(0, 2), g, item);
            else if (a === 'orb') this.row(this.perm([P('orb'), null, null]), g, o); else if (a === 'orb2') this.row(this.perm([P('orb'), P('orb'), null]), g, o);
            else if (a === 'wave') this.row([P('wave'), P('wave'), P('wave')], g, o); else this.row([P('blade'), P('blade'), P('blade')], g, o);
          });
          this.rest(1.6); seg.v = v; break;
        }
      }
      seg.z1 = this.z;
      if (!sh) sh = d.k === 'boss' ? this.shape('s', [this.rng.range(-70, 70)], 1) : this.rng.chance(.5) ? this.shape('curve', [this.rng.range(-55, 55)], 1) : this.shape('hill', [this.rng.range(-.1, .1), 1, this.rng.range(-30, 30)].slice(0, 1), 1);
      if (this.tutorial && d.k === 'tutorial') sh = () => [0, 0, 0];
      this.path.extend(pz, this.z, sh);
    }

    /* Boss je pobeđen: ukloni ostatak borbe i nastavi plan */
    cut(dist, newZ) {
      const later = this.segs.filter(s => s.z0 > dist); this.queue = later.map(s => s.desc).concat(this.queue);
      this.segs = this.segs.filter(s => s.z0 <= dist); const cur = this.segs[this.segs.length - 1]; if (cur) cur.z1 = Math.min(cur.z1, dist);
      this.gates = this.gates.filter(g => g.z <= dist); this.world = this.gates[this.gates.length - 1].world;
      this.obs.sweep(o => o.z <= dist); this.coins.sweep(o => o.z <= dist); this.items.sweep(o => o.z <= dist); this.rows = this.rows.filter(r => r.z <= dist); this.holes = this.holes.filter(h => h.z0 <= dist); this.zones = this.zones.filter(h => h.z0 <= dist); this.forks = this.forks.filter(h => h.z1 <= dist || h.zl <= dist); this.br = 0; this.map = this.gates[this.gates.length - 1].map; this.grav = 1; this.mv = MOVE;
      this.z = newZ; this.t += 2; this.ready = [this.t, this.t, this.t]; this.lane = 1; this.laneReady = this.t; this.mul = 1;
    }
    /* Coin Rush powerup: popuni prazna mesta novčićima, dalje od prepreka */
    rush(from, to, br = 0) {
      for (let z = from; z < to; z += 2.4) {
        const f = this.forkAt(z), b = f && z >= f.zl ? br : 0; if (f && z >= f.zl && !b) continue; this.br = b;
        if (this.rows.some(r => (!r.br || r.br === b) && z > r.z - 2.6 && z < r.z + r.len + 2.2)) continue;
        for (let l = 0; l < 3; l++) if (this.maskAt(z, b) & 1 << l) this.coin(N.laneX(l), .9, z);
      }
      this.br = 0;
    }
/* Razmicanje grana na račvanju: [koliko u stranu, koliko u visinu] */
    spread(z) { for (const f of this.forks) if (z > f.zl && z < f.z1) return N.Forks.off(f, z, this._sp); return null; }
    maskAt(z, br = 0) { let m = 7; for (const h of this.holes) if ((!h.br || h.br === br) && z >= h.z0 && z < h.z1) m &= ~h.m; return m; }
    clean(dist) {
      const lim = dist - this.keep, lc = dist - 6; // iza trkača ostaje dovoljno staze za premotavanje i zamenu mesta
      this.obs.sweep(o => !(o.dead && o.vis <= 0) && o.z + o.len > lim); this.coins.sweep(o => !o.dead && o.z > lc); this.items.sweep(o => !o.dead && o.z > lc);
      while (this.rows.length && this.rows[0].z + this.rows[0].len < lim) this.rows.shift();
      const old = dist - 420; if (this.holes.length > 40) this.holes = this.holes.filter(h => h.z1 > old); if (this.zones.length > 30) this.zones = this.zones.filter(h => h.z1 > old); if (this.forks.length > 4) this.forks = this.forks.filter(h => h.z1 > old); this.path.trim(dist);
      while (this.gates.length > 2 && this.gates[1].z < dist - this.keep - 60) this.gates.shift();
    }
  };
})(window.NR);
