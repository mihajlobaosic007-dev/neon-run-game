/* NEON RUN – meč uživo na strani igrača.
   Igra odmah reaguje na komande (simulira se ovde), a serveru šalje komande uz broj koraka. Server igra istu trku i javlja stanje svih.
   Korake određuje zajednički sat, pa svi trče u isto vreme bez obzira na brzinu telefona. */
'use strict';
(function (N) {
  const G = N.Game, L = N.Live = { on: false, m: null, st: '', opp: [], team: null, lag: 0 }, HZ = 120, RING = 4096; let sent = [], n0 = 0, ep = 0, lastSend = 0, dirty = false, ring = new Float64Array(RING), fxq = [], askT = 0;
  const tickNow = () => Math.floor((N.Net.now() - L.m.at) * HZ / 1000);
  L.me = () => L.m && L.m.players[L.m.slot];

  L.found = m => { L.m = m; L.on = true; L.st = 'found'; L.team = null; L.end = null; L.lag = 0; L.opp = m.players.map(p => ({ slot: p.slot, name: p.name, skin: p.skin, me: p.slot === m.slot, on: true, out: '', a: [], d: 0, x: 0, y: 0, dt: 0, seen: false, score: 0, coins: 0, lives: N.MP.LIVES[m.mode], fl: 0, tick: 0 })); };
  function begin() { sent = []; n0 = 0; L.sentTo = 0; askT = 0; L.desync = 0; ep = 0; fxq = []; dirty = false; G.onInput = null; G.start(L.m.mode, { seed: L.m.seed, map: L.m.map, mp: { loadout: L.me().loadout } }); G.drive = L.drive; G.hold = true; G.onInput = (t, c) => { sent.push([t, c]); dirty = true; }; }
  L.go = d => { if (!L.m) return; L.m.at = d.at; L.st = 'count'; begin(); };
  /* Vraćanje u meč (osvežena stranica ili neslaganje): ponovi ceo zapis pa stigni sadašnjost */
  L.sync = d => {
    const first = !L.on || L.m.id !== d.id || G.state === 'idle' || !G.mp; if (!L.on || L.m.id !== d.id) L.found(d); L.m.at = d.at; L.st = 'play'; const start = () => begin(); if (first) start(); else { N.quiet = true; start(); N.quiet = false; }
    N.quiet = true; G.onInput = null; let i = 0; try { while (G.tick < d.t) { while (i < d.log.length && d.log[i][0] <= G.tick) { const q = d.log[i++]; G.apply(q[1], q[2]); } tick1(); } while (i < d.log.length) { const q = d.log[i++]; G.apply(q[1], q[2]); } } finally { N.quiet = false; }
    ep = d.e; sent = []; n0 = 0; L.sentTo = 0; fxq = d.fx.map(f => ({ c: f[0], id: f[1], arg: f[2] })); G.onInput = (t, c) => { sent.push([t, c]); dirty = true; }; L.team = d.team || L.team; N.emit('live:sync', first); N.emit('world', G.world, true); N.emit('map', G.map, true);
  };
  L.resume = d => { if (!L.on || !L.m || L.m.id !== d.id || !G.mp || d.e !== ep || G.state === 'idle' || d.got < n0) { N.Net.req('m:sync').catch(() => {}); return; } sent = sent.slice(d.got - n0); n0 = d.got; fxq = d.fx.filter(f => !sent.some(s => s[2] === f[1] && s[1] === f[0])).map(f => ({ c: f[0], id: f[1], arg: f[2] })); L.sentTo = 0; flush(true); };
  L.fx = d => { fxq.push(d); };

  function tick1() { G.stepTick(); ring[G.tick % RING] = Math.round(G.dist * 100); }
  function flush(force) {
    const t = Date.now(); if (!force && t - lastSend < (dirty ? 34 : 90)) return; if (N.Net.state !== 'on' && !force) return; lastSend = t; dirty = false; const k = L.sentTo || 0, a = sent.slice(k, k + 120); N.Net.send('in', { e: ep, n: n0 + k, a, t: k + a.length < sent.length ? sent[k + a.length][0] : G.tick }); L.sentTo = k + a.length; if (L.sentTo < sent.length) { dirty = true; }
    if (L.sentTo > 200) { n0 += L.sentTo - 100; sent = sent.slice(L.sentTo - 100); L.sentTo = 100; }
  }
  /* Poziva se svakog kadra umesto običnog koraka igre */
  L.drive = () => {
    if (!L.on || (L.st !== 'count' && L.st !== 'play')) return; /* dok se čeka novi meč, stari se više ne vozi */ const to = tickNow(); L.left = -to / HZ; if (to < 0) { return; } G.hold = false; if (L.st === 'count') { L.st = 'play'; N.emit('live:start'); }
    const gap = to - G.tick, cap = Math.min(to, G.tick + 1200); if (gap > 90) N.quiet = true;
    try { while (G.tick < cap) { while (fxq.length) { const f = fxq.shift(); sent.push([G.tick, f.c, f.id]); dirty = true; const q = N.quiet; N.quiet = false; G.apply(f.c, f.arg); N.quiet = q; } tick1(); } } finally { N.quiet = false; }
    G.acc = 0; flush(false);
  };
  /* Stanje svih sa servera: [slot, korak, put, x, y, poeni, novčići, životi, oznake, combo, epoha, primljeno] */
  L.snap = s => {
    if (!L.on || !G.mp) return; L.team = s[2] || L.team; L.snapAt = Date.now();
    for (const r of s[1]) { const o = L.opp[r[0]]; if (!o) continue; o.tick = r[1]; o.score = r[5]; o.coins = r[6]; o.lives = r[7]; o.fl = r[8]; o.mult = r[9]; o.dd = r[2] / 100; const A = o.a; if (!A.length || r[1] > A[A.length - 1][0]) { A.push([r[1], r[2] / 100, r[3] / 50, r[4] / 50, r[8]]); if (A.length > 12) A.shift(); }
      if (o.me && r[10] === ep && G.tick >= r[1] && G.tick - r[1] < RING - 10 && r[1] > 0) { L.lag = G.tick - r[1]; if (Math.abs(ring[r[1] % RING] - r[2]) > 2 && Date.now() - askT > 2000) { askT = Date.now(); L.desync = (L.desync || 0) + 1; N.Net.req('m:sync').catch(() => {}); } } }
  };
  /* Glatko kretanje protivnika: između poslednja dva stanja, uz kratku procenu unapred */
  L.pose = (o, dt) => {
    const A = o.a; if (!A.length) return null; const z = A[A.length - 1]; o.dt = o.seen ? o.dt + dt * HZ : z[0] - 12; const want = z[0] - 10; o.dt += N.clamp(want - o.dt, -40, 40) * Math.min(1, dt * 3); if (Math.abs(want - o.dt) > 240) o.dt = want; let i = A.length - 1; while (i > 0 && A[i - 1][0] > o.dt) i--; const b = A[i], a = A[Math.max(0, i - 1)], u = b[0] === a[0] ? 1 : N.clamp((o.dt - a[0]) / (b[0] - a[0]), 0, 1.25);
    const v = A.length > 1 && !(z[4] & 48) ? (z[1] - A[0][1]) / Math.max(1, z[0] - A[0][0]) : 0, now = Math.max(0, Math.min(G.tick, z[0] + 60)), d = N.lerp(a[1], b[1], u) + v * Math.max(0, now - o.dt); o.v = v * HZ; o.d = !o.seen || Math.abs(d - o.d) > 25 ? d : o.d + v * HZ * dt + (d - o.d - v * HZ * dt) * Math.min(1, dt * 7); o.br = (b[4] >> 17 & 3) - 1; if (o.br < -1 || o.br > 1) o.br = 0; o.x = N.lerp(a[2], b[2], Math.min(1, u)); o.y = N.lerp(a[3], b[3], Math.min(1, u)); o.seen = true; return o;
  };
  L.rank = () => { const mode = L.m.mode, k = o => (o.out ? -1e9 : mode === 'race' ? (o.fl & 512 ? 1e6 : 0) + (o.me ? G.dist : o.dd || 0) : o.lives * 1e7 + (o.fl & 32 ? -1e8 : 0) + o.score); return L.opp.slice().sort((a, b) => k(b) - k(a)); };
  L.stop = () => { L.on = false; L.st = ''; L.m = null; G.onInput = null; G.drive = null; sent = []; fxq = []; };
  L.finish = d => { L.st = 'end'; L.end = d; G.onInput = null; };
  L.bind = () => {
    N.on('net:m:found', m => { L.found(m); N.emit('live:found', m); }); N.on('net:m:ready', d => { if (L.m) { L.m.players[d.slot].ready = true; N.emit('live:ready', d); } }); N.on('net:m:go', L.go); N.on('net:m:sync', L.sync); N.on('net:m:resume', L.resume); N.on('net:m:fx', L.fx); N.on('net:s', L.snap);
    N.on('net:m:net', d => { const o = L.opp[d.slot]; if (o) { o.on = d.on; N.emit('live:net', o); } }); N.on('net:m:out', d => { const o = L.opp[d.slot]; if (o) { o.out = d.why; N.emit('live:out', o); } }); N.on('net:m:end', d => { if (L.m && L.m.id === d.id) { L.finish(d); N.emit('live:end', d); } }); N.on('net:m:cancel', d => { if (L.on && L.st !== 'end') { L.stop(); N.emit('live:cancel', d); } });
  };
})(window.NR);
