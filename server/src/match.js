/* Jedan meč: WAITING → COUNTDOWN → PLAYING → FINISHED. Server sam odigrava trku svakog igrača iz njegovih komandi
   (js/game.js), pa rezultat nikad ne dolazi od igre. Poruke igrača: {e, n, a:[[korak, kod, id?]…], t}. */
'use strict';
const crypto = require('crypto'), { Sim, N } = require('./sim'), M = N.MP;
const HZ = M.HZ, AHEAD = 60, FXWAIT = 360, LIMIT = { race: 240, arena: 150, coop: 600 }, STRIKES = 25;

class Match {
  constructor(o) { // {mode, ranked, players:[{uid,pid,name,skin,level,tier,loadout,friend}], cfg, log, send(uid,ev,data), done(match,result), map, seed}
    Object.assign(this, { id: crypto.randomBytes(9).toString('base64url').replace(/[-_]/g, 'x'), mode: o.mode, ranked: !!o.ranked, cfg: o.cfg, log: o.log, send: o.send, onDone: o.done, src: o.src || null, state: 'WAITING', born: Date.now() });
    this.seed = o.seed !== undefined ? o.seed : crypto.randomInt(0, 4294967295); this.map = o.map || N.MAPS[crypto.randomInt(N.MAPS.length)].id;
    this.p = o.players.map((q, i) => Object.assign({}, q, { slot: i, loadout: M.loadout(q.loadout), sim: null, ready: false, on: true, conf: 0, want: 0, got: 0, ep: 0, lastT: 0, win: [], strikes: 0, out: '', outAt: 0, fx: [], fxn: 0, imm: 0, lastFx: null, lastPu: {}, dead: false, base: {} }));
    this.lim = (o.cfg.limits || LIMIT)[o.mode] || LIMIT[o.mode]; this.startAt = 0; this.sub = 0; this.fin = 0; this.team = this.mode === 'coop' ? { en: 100, goals: 0, goal: null, next: 8, revive: {}, score: 0, last: 0 } : null;
  }
  who(uid) { return this.p.find(q => q.uid === uid); }
  all(ev, d) { for (const q of this.p) if (!q.gone) this.send(q.uid, ev, d); }
  intro(q) { return { id: this.id, mode: this.mode, ranked: this.ranked, map: this.map, seed: this.seed, slot: q.slot, limit: this.lim, state: this.state, at: this.startAt, players: this.p.map(z => ({ slot: z.slot, pid: z.pid, name: z.name, skin: z.skin, level: z.level, tier: z.tier, loadout: z.loadout, ready: z.ready })) }; }
  open() { for (const q of this.p) this.send(q.uid, 'm:found', this.intro(q)); }

  ready(uid) { const q = this.who(uid); if (!q || this.state !== 'WAITING' || q.ready) return; q.ready = true; this.all('m:ready', { slot: q.slot }); if (this.p.every(z => z.ready)) this.go(); }
  go() {
    this.state = 'COUNTDOWN'; this.startAt = Date.now() + this.cfg.countMs; for (const q of this.p) q.sim = new Sim({ mode: this.mode, map: this.map, seed: this.seed, loadout: q.loadout }); this.all('m:go', { at: this.startAt, now: Date.now() });
  }
  wall(now) { return Math.floor((now - this.startAt) * HZ / 1000); }

  /* ── Komande igrača ── */
  strike(q, why, n = 1) { q.strikes += n; if (q.strikes === n || q.strikes >= STRIKES) this.log.sus(q.uid, why, { m: this.id, s: q.strikes }); if (q.strikes >= STRIKES && !q.out) { this.leave(q.uid, 'cheat'); this.send(q.uid, 'm:kick', { why: 'cheat' }); } return false; }
  input(uid, m) {
    const q = this.who(uid); if (!q || q.out || !q.sim || (this.state !== 'PLAYING' && this.state !== 'COUNTDOWN')) return; if (m.e !== q.ep) return; // stara poruka pre ponovnog usklađivanja
    const { n, a, t } = m; if (!Number.isInteger(n) || !Number.isInteger(t) || n < 0 || !Array.isArray(a) || a.length > 120) return this.strike(q, 'bad-input', 5);
    if (n > q.got) return this.resync(q); const now = this.wall(Date.now()); let bad = '';
    for (let i = q.got - n; i < a.length; i++) {
      const c = a[i]; if (!Array.isArray(c) || !Number.isInteger(c[0]) || !Number.isInteger(c[1])) { bad = 'bad-input'; break; } const [T, k, id] = c;
      if (T < q.lastT || T < q.conf || T > t || T > now + 240) { bad = 'bad-tick'; break; }
      if (k >= 1 && k <= 11) { while (q.win.length && q.win[0] <= T - HZ) q.win.shift(); if (q.win.length >= 40) { bad = 'spam'; break; } q.win.push(T); q.sim.push(T, k); }
      else { const f = q.fx.find(z => z.id === id && z.code === k && !z.done); if (!f) { bad = 'fake-effect'; break; } f.done = true; q.sim.log.push([T, k, f.arg, id]); }
      q.lastT = T; q.got++;
    }
    if (bad) { this.strike(q, bad, bad === 'spam' ? 1 : 3); return this.resync(q); }
    if (t > now + 240) return this.strike(q, 'speed', 2); if (t > q.want) q.want = t;
  }
  /* Pošalji igraču ceo zapis njegove trke: igra ga brzo ponovi i nastavi tačno odatle */
  resync(q) {
    if (!q.sim || q.out) return; const now = Date.now(); if (q.rsAt && now - q.rsAt < 700) return; q.rsAt = now; const L = q.sim.log; while (L.length && L[L.length - 1][0] >= q.conf && L.length > q.sim.i) { const c = L.pop(); if (c[1] >= 20) { const f = q.fx.find(z => z.id === c[3]); if (f) f.done = false; } }
    q.ep++; q.got = 0; q.want = q.conf; q.lastT = q.conf; this.send(q.uid, 'm:sync', Object.assign(this.intro(q), { e: q.ep, t: q.conf, log: L, now, fx: q.fx.filter(f => !f.done).map(f => [f.code, f.id, f.arg]), out: q.out, team: this.teamView() }));
  }
  rejoin(uid) { const q = this.who(uid); if (!q || q.out) return false; q.on = true; q.gone = false; q.rsAt = 0; if (this.state === 'WAITING') this.send(uid, 'm:found', this.intro(q)); else { const by = Math.max(q.conf, this.wall(Date.now())) + FXWAIT; q.fx.forEach(f => { if (!f.done) f.by = by; }); this.send(uid, 'm:resume', { id: this.id, e: q.ep, got: q.got, t: q.conf, at: this.startAt, fx: q.fx.filter(f => !f.done).map(f => [f.code, f.id, f.arg]) }); } this.all('m:net', { slot: q.slot, on: true }); return true; }
  drop(uid) { const q = this.who(uid); if (!q) return; q.on = false; this.all('m:net', { slot: q.slot, on: false }); }
  leave(uid, why = 'left') { const q = this.who(uid); if (!q || q.out || this.state === 'FINISHED') return; if (this.state === 'WAITING') return this.cancel(why === 'left' ? 'left' : why, q); q.out = why; q.outAt = this.wall(Date.now()); q.gone = why === 'left'; this.all('m:out', { slot: q.slot, why }); }
  cancel(why, by) { if (this.state === 'FINISHED') return; this.state = 'FINISHED'; this.all('m:cancel', { why, slot: by ? by.slot : -1 }); this.end(null); }

  /* ── Dejstva (napadi, pomoć ekipi): igra ih upisuje među svoje komande; ako to ne uradi na vreme, upisuje ih server ── */
  effect(q, k, arg, from) { const code = M.FX[k], f = { id: ++q.fxn, code, arg: arg || 0, by: Math.max(q.conf, this.wall(Date.now())) + FXWAIT, done: false, from }; q.fx.push(f); if (q.fx.length > 40) q.fx = q.fx.filter(z => !z.done || z.by > q.conf - 2400); q.lastFx = { k, from }; this.send(q.uid, 'm:fx', { c: code, id: f.id, arg: f.arg, from: from ? from.slot : -1 }); }
  advance(q, now) {
    if (q.out || q.dead) return; const to = Math.min(q.want, now + AHEAD), G = q.sim.G; let forced = false;
    for (const f of q.fx) if (!f.done && to > f.by) { q.sim.run(Math.max(f.by, q.sim.tick)); f.done = true; const L = q.sim.log; let i = q.sim.i; while (i < L.length && L[i][0] < q.sim.tick) i++; L.splice(i, 0, [q.sim.tick, f.code, f.arg, f.id]); forced = true; }
    q.sim.run(to); q.conf = Math.max(q.conf, q.sim.tick); if (forced) { q.sim.run(q.sim.tick + 1); q.conf = q.sim.tick; q.rsAt = 0; this.resync(q); } if (G.state === 'over') q.dead = true;
    for (const [e, a, , b] of q.sim.events()) this.onSim(q, e, a, b);
  }
  /* ── Moći sa staze: igrač traži napad, a metu, mesto i ishod određuje server ── */
  aim(q, s, i) {
    const U = N.PU, D = U.DEF[s.id], G = q.sim.G, w = this.wall(Date.now()), at = z => { const g = z.sim.G; return g.dist + (g.rew || g.rw || g.down ? 0 : g.speed * U.speed(g) * Math.min(60, Math.max(0, w - g.tick)) / HZ); }, no = () => this.effect(q, 'puNo', i, null);
    if (!D || !D.aim || this.mode === 'coop' || G.state !== 'run' || G.down) return no(); const me = at(q);
    const L = this.p.filter(z => z !== q && !z.out && !z.dead && z.sim && z.sim.G.state === 'run' && !z.sim.G.down && !z.sim.G.finTick && !z.sim.G.catchTo).map(z => ({ z, d: at(z) - me })), ahead = L.filter(o => o.d > 1 && o.d < U.AIM_MAX).sort((a, b) => a.d - b.d), list = D.back ? ahead.concat(L.filter(o => o.d <= 1 && o.d > -U.AIM_MAX).sort((a, b) => b.d - a.d)) : ahead;
    for (const { z, d } of list) {
      const g = z.sim.G; let arg = 0, k = s.id;
      if ((k === 'bolt' || k === 'ice') && (g.stun > 0 || g.ctl > 0 || g.inc.some(x => x.k !== 'glitch') || z.fx.some(f => !f.done && (f.code === M.FX.bolt || f.code === M.FX.ice)))) continue; // zaustavljanje se nikad ne produžava
      if (k === 'glitch' && (g.glitch > 0 || g.inc.some(x => x.k === 'glitch') || z.fx.some(f => !f.done && f.code === M.FX.glitch))) continue;
      if (k === 'mine') { arg = z.sim.N.PU.mineSpot(g); if (!arg) continue; k = s.red ? 'mineR' : 'mineG'; }
      if (k === 'swap') { if (d > U.SWAP_MAX || g.rew || g.rw || G.rew || G.rw || z.fx.some(f => !f.done && f.code === M.FX.swap) || q.fx.some(f => !f.done && f.code === M.FX.swap)) continue; const P = o => [Math.round(at(o) * 100), o.sim.G.p.lane, o.sim.G.br], A = P(q), B = P(z); this.effect(q, 'puOk', i, null); this.effect(q, 'swap', B, z); this.effect(z, 'swap', A, q); }
      else { this.effect(q, 'puOk', i, null); z.lastPu[k] = q; this.effect(z, k, arg, q); }
      this.all('m:ev', { k: 'pu', a: k, from: q.slot, to: z.slot }); return;
    }
    no();
  }
  onSim(q, e, a, b) {
    if (e === 'puAsk') return this.aim(q, a, b); if (e === 'puUse') { if (!N.PU.DEF[a.id].aim) this.all('m:ev', { k: 'puSelf', a: a.id, from: q.slot }); return; }
    if (e === 'puHit') return this.all('m:ev', { k: 'puHit', a, to: q.slot }); if (e === 'puMiss' || e === 'puMine') return;
    if (e === 'puBlock') { this.all('m:ev', { k: 'puBlock', a, to: q.slot, w: b }); const z = q.lastPu[a]; if (b === 'mirror' && z && N.PU.FLY[a] && !z.out && !z.dead) { q.lastPu[a] = null; this.effect(z, a, 0, null); } return; }
    if (this.mode === 'arena') {
      if (e === 'cast' && M.ABIL[a].type === 'A') { const now = Date.now(), l = this.p.filter(z => z !== q && !z.out && !z.dead && z.sim.G.state === 'run' && z.imm < now).sort((x, y) => y.sim.G.lives - x.sim.G.lives || y.sim.G.run.score - x.sim.G.run.score), z = l[0]; if (!z) { this.effect(q, 'refund', 0, null); this.send(q.uid, 'm:ev', { k: 'notarget' }); return; } z.imm = now + M.IMMUNE * 1000; this.effect(z, a, 0, q); this.all('m:ev', { k: 'atk', a, from: q.slot, to: z.slot }); }
      else if (e === 'reflect' && q.lastFx && q.lastFx.from) { const z = q.lastFx.from; q.lastFx = null; if (!z.out && !z.dead) this.effect(z, a, 0, null); this.all('m:ev', { k: 'mirror', a, from: q.slot, to: z.slot }); }
      else if (e === 'drained' && q.lastFx && q.lastFx.from) { const z = q.lastFx.from; if (a > 0 && !z.out && !z.dead) this.effect(z, 'heal', a, null); }
    }
    if (e === 'down') this.all('m:ev', { k: 'down', slot: q.slot }); if (e === 'finish') this.all('m:ev', { k: 'finish', slot: q.slot, t: q.sim.G.finTick / HZ });
  }

  /* ── Zajednička energija, ciljevi i podizanje palih ── */
  co(now) {
    const T = this.team, s = Math.max(0, now / HZ), dt = Math.max(0, s - T.last); T.last = s; const act = this.p.filter(q => !q.out), up = act.filter(q => !q.sim.G.down && !q.dead), D = { coins: 0, perf: 0, near: 0, dodge: 0 };
    for (const q of act) { const r = q.sim.G.run, b = q.base, c = Math.max(0, r.coins - (b.coins || 0)), pf = r.perfects - (b.pf || 0), nr = r.near - (b.nr || 0), ch = r.challenges - (b.ch || 0), hit = r.hits - (b.hit || 0), dg = r.dodged - (b.dg || 0); q.base = { coins: r.coins, pf: r.perfects, nr: r.near, ch: r.challenges, hit: r.hits, dg: r.dodged }; D.coins += c; D.perf += pf; D.near += nr; D.dodge += dg; T.en += (c * .7 + pf * 1.5 + nr * 1.5 + ch * 10 - hit * 6) / Math.sqrt(this.p.length / 2); }
    for (const q of act) { const R = T.revive; if (!q.sim.G.down) { if (R[q.slot] !== undefined && !q.fx.some(f => f.code === M.FX.revive && !f.done)) delete R[q.slot]; continue; } if (R[q.slot] === undefined) R[q.slot] = 0; if (R[q.slot] >= 1e3) continue; R[q.slot] += D.coins + D.perf + dt * .6; /* i bez ijednog novčića niko ne leži duže od 20 s */ if (R[q.slot] >= M.REVIVE_COINS && up.length) { R[q.slot] = 1e3; this.effect(q, 'revive', Math.floor(Math.max(...up.map(z => z.sim.G.dist))), null); this.all('m:ev', { k: 'revive', slot: q.slot }); } }
    if (T.goal) { T.goal.v += D[T.goal.k]; if (T.goal.v >= T.goal.n) { T.goals++; T.en += 25; for (const q of up) this.effect(q, 'gift', 0, null); this.all('m:ev', { k: 'goal', ok: true, t: M.GOALS[T.goal.k].text(T.goal.n) }); T.goal = null; T.next = s + 8; } else if (s > T.goal.end) { this.all('m:ev', { k: 'goal', ok: false }); T.goal = null; T.next = s + 6; } }
    else if (s > T.next) { const n = this.p.length, L = [['coins', 14 + 9 * n], ['perf', 1 + n], ['near', n], ['dodge', 10 + 9 * n]], [k, c] = L[crypto.randomInt(L.length)]; T.goal = { k, n: c, v: 0, end: s + 24 }; }
    T.en = Math.min(100, T.en - dt * (1.6 + 5.6 * (1 - Math.exp(-s / 190)))); T.score = Math.floor(this.p.reduce((a, q) => a + q.sim.G.run.score, 0)) + T.goals * 1000; if (s < 5) T.en = Math.max(T.en, 60);
    return T.en <= 0 || !up.length;
  }
  teamView() { const T = this.team; return T ? { en: Math.max(0, Math.round(T.en)), sc: T.score, g: T.goal ? [T.goal.k, T.goal.n, Math.min(T.goal.v, T.goal.n), Math.max(0, Math.round(T.goal.end - T.last))] : 0, rv: Object.entries(T.revive).map(([k, v]) => [+k, Math.min(Math.floor(v), M.REVIVE_COINS)]), gn: T.goals } : undefined; }

  /* ── Poziva se 20 puta u sekundi ── */
  tick() {
    const now = Date.now(); if (this.state === 'WAITING') { if (now - this.born > this.cfg.readyMs) this.cancel('noready', this.p.find(q => !q.ready)); return; }
    if (this.state === 'COUNTDOWN') { if (now >= this.startAt) this.state = 'PLAYING'; else return; } if (this.state !== 'PLAYING') return;
    const w = this.wall(now); for (const q of this.p) { this.advance(q, w); if (!q.out && !q.dead && w - q.conf > this.cfg.graceTicks) { this.leave(q.uid, 'timeout'); } }
    const act = this.p.filter(q => !q.out), s = w / HZ; let end = !act.length || s > this.lim + 15;
    if (this.mode === 'race') { const f = act.filter(q => q.sim.G.finTick); if (f.length && !this.fin) { this.fin = Math.min(...f.map(q => q.sim.G.finTick)); this.all('m:ev', { k: 'last', s: 20 }); } if (f.length === act.length || (this.fin && w > this.fin + 20 * HZ && act.every(q => q.sim.G.finTick || q.conf > this.fin + 20 * HZ))) end = true; if (s > this.lim) end = true; }
    else if (this.mode === 'arena') { const T = this.lim * HZ, al = act.filter(q => !q.sim.G.outTick); if (al.length <= 1 && this.p.length > 1) { const last = Math.max(0, ...this.p.map(q => q.sim.G.outTick || q.outAt)); if (!al.length || al[0].conf >= last || al[0].sim.tick >= last) end = true; } if (al.length && al.every(q => q.conf >= T)) end = true; }
    else if (act.length && this.co(w)) end = true; if (this.mode === 'coop' && s > this.lim) end = true;
    if (++this.sub % 2 === 0 || end) this.all('s', [now, this.p.map(q => [q.slot, ...q.sim.row(), q.ep, q.got]), this.teamView()]);
    if (end) this.finish(w);
  }
  finish(w) {
    if (this.state === 'FINISHED') return; this.state = 'FINISHED'; const key = q => { const g = q.sim.G; if (q.out) return [2, -q.outAt]; if (this.mode === 'race') return g.finTick ? [0, g.finTick] : [1, -g.dist]; return g.outTick ? [1, -g.outTick] : [0, -g.lives, -Math.floor(g.run.score)]; };
    const cmp = (a, b) => { const x = key(a), y = key(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; }, L = this.p.slice().sort(cmp); let pl = 1; const place = {}; L.forEach((q, i) => { if (i && cmp(L[i - 1], q) !== 0) pl = i + 1; place[q.slot] = this.mode === 'coop' ? 1 : pl; });
    // bez pobednika: svi su otišli, ili je neko ispao u prvih 10 s (prekid veze ne sme da odluči meč)
    const outs = this.p.filter(q => q.out), v = outs.length === this.p.length || (this.p.length === 2 && this.mode !== 'coop' && outs.some(q => q.outAt < 10 * HZ && q.out !== 'cheat'));
    this.end({ id: this.id, mode: this.mode, ranked: this.ranked, map: this.map, seed: this.seed, ms: Math.max(0, Math.round((this.mode === 'race' ? Math.max(...this.p.map(q => q.sim.G.finTick || q.conf)) : Math.min(w, this.lim * HZ)) / HZ * 1000)), void: v, team: this.team ? this.team.score : 0, goals: this.team ? this.team.goals : 0,
      players: this.p.map(q => { const g = q.sim.G, r = g.run; return { uid: q.uid, slot: q.slot, name: q.name, place: place[q.slot], out: q.out, friend: q.friend, score: Math.floor(r.score), coins: r.coins, dist: Math.floor(g.dist), combo: r.combo, hits: r.hits, perf: r.perfects, near: r.near, ch: r.challenges, casts: r.casts, by: r.hitsBy, downs: r.downs, lives: g.lives, fin: g.finTick ? g.finTick / HZ : 0, alive: (g.outTick || q.conf) / HZ }; }) });
  }
  end(res) { for (const q of this.p) if (q.sim) { q.logN = q.sim.log.length; q.sim.free(); q.sim = null; } this.onDone(this, res); }
}
module.exports = { Match, LIMIT };
