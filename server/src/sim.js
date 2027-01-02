/* Simulacija trke na serveru: izvršava ISTE fajlove kao igra (js/*.js), bez slike i zvuka.
   Svaki igrač ima svoju kopiju; kopije se posle meča vraćaju u skladište i koriste ponovo. */
'use strict';
const fs = require('fs'), path = require('path');
const DIR = process.env.GAME_JS_DIR || path.join(__dirname, '..', '..', 'js');
const FILES = ['core', 'data', 'mp', 'path', 'maps', 'save', 'merge', 'progress', 'challenges', 'forks', 'powerups', 'track', 'game'];
const code = FILES.map(f => fs.readFileSync(path.join(DIR, f + '.js'), 'utf8').replace(/^﻿/, '') + `\n//# ${f}`).join('\n;\n');
// localStorage je lažan i prazan: server ništa ne čuva kroz igru
const make = new Function('window', 'localStorage', 'console', code + '\nreturn window.NR;');

function instance() {
  const mem = {}, ls = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const N = make({}, ls, { log() {}, warn() {}, error: console.error }); N.Save.data = N.Save.fresh(); return N;
}

/* Podaci igre (mape, liste, pravila) za ostatak servera */
const N = instance();
const pool = []; let made = 0;

class Sim {
  constructor(o) { // {mode, map, seed, loadout}
    this.N = pool.pop() || (made++, instance()); this.G = this.N.Game; this.o = o; this.ev = []; this.log = []; this.i = 0;
    if (!this.N._tap) { this.N._tap = true; const N = this.N; for (const e of ['cast', 'reflect', 'down', 'revive', 'finish', 'drained', 'fxBlock', 'puAsk', 'puUse', 'puHit', 'puBlock', 'puMine', 'puMiss']) N.on(e, (a, b) => { if (N._sim) N._sim.ev.push([e, a, N.Game.tick, b]); }); }
    this.N._sim = this; this.G.onInput = null; if (o.opt) this.G.start(o.mode, o.opt); /* trka jednog igrača: dnevni izazov i provera rekorda */ else this.G.start(o.mode, { seed: o.seed, map: o.map, mp: { loadout: o.loadout } });
  }
  get tick() { return this.G.tick; }
  push(t, c, a) { this.log.push(a === undefined ? [t, c] : [t, c, a]); }
  /* Odigraj do koraka `to`; komanda upisana uz korak T primenjuje se pre tog koraka */
  run(to) {
    const G = this.G, L = this.log;
    while (G.tick < to) { while (this.i < L.length && L[this.i][0] <= G.tick) { const q = L[this.i++]; G.apply(q[1], q[2]); } G.stepTick(); }
  }
  events() { const e = this.ev; this.ev = []; return e; }
  row() { const g = this.G, p = g.p; return [g.tick, Math.round(g.dist * 100), Math.round(p.x * 50), Math.round(p.y * 50), Math.floor(g.run.score), g.run.coins, g.lives, (p.air ? 1 : 0) | (p.slide > 0 ? 2 : 0) | (g.dashT > 0 || g.pow.dash > 0 ? 4 : 0) | (g.pow.shield > 0 ? 8 : 0) | (g.down ? 16 : 0) | (g.state !== 'run' ? 32 : 0) | (g.frost > 0 ? 64 : 0) | (g.mirror > 0 ? 128 : 0) | (g.rew ? 256 : 0) | (g.win ? 512 : 0) | (g.stunK === 'ice' ? 1024 : 0) | (g.aegis > 0 ? 2048 : 0) | (g.slowT > 0 ? 4096 : 0) | (g.stun > 0 && g.stunK !== 'ice' ? 8192 : 0) | (g.rw ? 16384 : 0) | (g.glitch > 0 ? 32768 : 0) | (g.god > 0 ? 65536 : 0) | (g.br + 1 << 17), g.mult]; }
  hash() { const g = this.G; return Math.round(g.dist * 1e4) + ':' + Math.round(g.run.score * 10) + ':' + g.run.coins + ':' + g.lives + ':' + g.state; }
  free() { if (!this.N) return; this.N._sim = null; this.G.reset(); if (pool.length < 200) pool.push(this.N); this.N = this.G = null; }
}
module.exports = { Sim, N, instance, stats: () => ({ made, free: pool.length }) };
