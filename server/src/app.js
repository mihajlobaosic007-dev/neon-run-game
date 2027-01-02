/* Veza sa igračima: prijava, sesije, usmeravanje poruka. Pravila igre su u match.js / rooms.js / players.js. */
'use strict';
const http = require('http'), { Server } = require('socket.io'), { N, stats } = require('./sim'), { Bucket, T, valid, Fail } = require('./guard'), { Match } = require('./match'), { Matchmaker, QUEUES } = require('./matchmaker'), { Rooms } = require('./rooms'), M = N.MP;
const PID = /^N[2-9A-Z]{7}$/, MODE = Object.keys(M.MODES), LOAD = v => v === undefined || (v && typeof v === 'object' && Object.keys(v).length <= 2 && ['a', 'b'].every(k => v[k] === undefined || typeof v[k] === 'string'));

module.exports = async function app({ cfg, store, verify, log, serve }) {
  const changed = new Set(), boards = require('./boards')(store, log, k => changed.add(k)), names = require('./names')(store, log), players = require('./players')(store, log, names, boards), daily = require('./daily')({ store, boards, players, log, notify: k => changed.add(k), now: cfg.now }), runs = require('./runs')({ boards, players, log, send: (u, e, d) => send(u, e, d), busy: () => matches.size > 0 }), friends = require('./friends')(store, players), saves = require('./saves')(store, players, log);
  const S = new Map(), matches = new Map(), again = new Map(), ipConn = new Map(); let stopping = false, slow = 0; const boot = Date.now();
  const srv = http.createServer((q, r) => { if (q.url === '/health') { r.writeHead(stopping ? 503 : 200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return r.end(JSON.stringify({ ok: !stopping, v: N.VERSION, up: Math.round((Date.now() - boot) / 1000), players: S.size, matches: matches.size, slow, sims: stats(), mem: Math.round(process.memoryUsage().rss / 1e6) })); } if (serve) return serve(q, r); r.writeHead(404); r.end(); });
  const okOrigin = o => !cfg.prod || cfg.origins.includes(o);
  const io = new Server(srv, { path: '/ws', serveClient: false, transports: ['websocket', 'polling'], maxHttpBufferSize: 80000, pingInterval: 5000, pingTimeout: 6000, cors: { origin: (o, cb) => cb(null, !o ? !cfg.prod : okOrigin(o)) }, allowRequest: (q, cb) => cb(null, okOrigin(q.headers.origin || '')) });
  const ipOf = s => (cfg.proxy ? (s.handshake.headers['x-forwarded-for'] || '').split(',').pop().trim() : '') || s.handshake.address;
  const send = (uid, ev, d) => { const s = S.get(uid); if (s && s.sock) s.sock.emit(ev, d); };
  const B = { req: new Bucket(40, 10000), inp: new Bucket(60, 1000), join: new Bucket(8, 60000), joinIp: new Bucket(30, 60000), find: new Bucket(10, 30000), fr: new Bucket(10, 60000), save: new Bucket(12, 60000), inv: new Bucket(8, 60000), room: new Bucket(10, 60000), conn: new Bucket(40, 60000), q: new Bucket(15, 30000), day: new Bucket(40, 10000), dst: new Bucket(10, 60000), run: new Bucket(12, 60000), name: new Bucket(8, 36e5), nc: new Bucket(40, 60000) };

  const online = uid => { const s = S.get(uid); return !s || !s.sock ? '' : s.match ? 'play' : rooms.of.has(uid) ? 'room' : 'on'; };
  const card = s => { const p = s.p; return { uid: s.uid, pid: p.pid, name: p.name, skin: p.skin, level: players.level(p), tier: M.tier(p.rt.race.r), r: p.rt.race.r, loadout: s.loadout }; };
  const busy = s => !!s.match || mm.at.has(s.uid) || rooms.of.has(s.uid);

  function newMatch(list, o) {
    const m = new Match(Object.assign({ map: cfg.map, players: list, cfg, log, send, done: matchDone }, o)); matches.set(m.id, m); for (const q of m.p) { const s = S.get(q.uid); if (s) s.match = m; } setImmediate(() => m.open()); // prijateljstva se učitavaju u pozadini (za misije)
    Promise.all(m.p.map(async q => { for (const z of m.p) if (z !== q && await friends.are(q.uid, z.uid)) q.friend = true; })).catch(e => log.error('friend-check', { m: e.message })); return m;
  }
  async function matchDone(m, res) {
    matches.delete(m.id); for (const q of m.p) { const s = S.get(q.uid); if (s && s.match === m) s.match = null; }
    if (m.src) { const R = m.src; if (rooms.r.has(R.code)) rooms.matchDone(R); } if (!res) return;
    const t = Date.now(); let out = null; for (let i = 0; i < 4 && !out; i++) { try { out = await players.settle(res); } catch (e) { log.error('settle', { id: m.id, m: e.message, i }); await new Promise(r => setTimeout(r, 400 * 2 ** i)); } } // ponavljanje je bezbedno: rezultat se upisuje jednom
    log.info('match', { id: m.id, mode: m.mode, ranked: res.ranked, void: res.void, ms: res.ms, n: res.players.length, save: Date.now() - t });
    const rows = res.players.map((q, i) => ({ slot: q.slot, name: q.name, pid: m.p[i].pid, skin: m.p[i].skin, level: m.p[i].level, place: q.place, out: q.out, score: q.score, coins: q.coins, dist: q.dist, combo: q.combo, perf: q.perf, near: q.near, hits: q.hits, casts: q.casts, downs: q.downs, lives: q.lives, fin: q.fin, alive: q.alive, dr: out ? out[i].dr || 0 : 0 })).sort((a, b) => a.place - b.place || b.score - a.score);
    if (out && !res.void) changed.add('mp'); if (!m.src) { again.set(m.id, { m, yes: new Set(), t: Date.now() }); }
    res.players.forEach((q, i) => { const s = S.get(q.uid); if (s && out) s.p = null; if (!m.p[i].gone) send(q.uid, 'm:end', { id: m.id, mode: m.mode, map: m.map, ranked: res.ranked, void: res.void, ms: res.ms, team: res.team, goals: res.goals, slot: q.slot, rows, room: !!m.src, you: out ? out[i] : { err: 'save' } }); if (s && out) players.get(q.uid).then(p => { s.p = p; }).catch(e => log.error('reload', { m: e.message })); });
  }
  const mm = new Matchmaker((g, c) => { const l = g.map(e => S.get(e.uid)).filter(s => s && s.sock && s.p).map(card); if (l.length < c.min) { l.forEach(q => { const s = S.get(q.uid); mm.add(s.qk, { uid: q.uid, r: q.r }); }); return; } newMatch(l, { mode: c.mode, ranked: c.ranked }); });
  const rooms = new Rooms({ send, cfg, start: R => { const l = R.p.map(q => { const s = S.get(q.uid); return Object.assign(card(s), { loadout: q.loadout || s.loadout }); }); return newMatch(l, { mode: R.mode, ranked: false, src: R, map: R.map || undefined }); } });

  /* ── Zahtevi: [šema, ograničenje, posao] ── */
  const pid = T.str(PID), H = {
    hello: [{ proto: T.any, name: T.str(/^[^\n]{0,40}$/, true), skin: T.str(/^[a-z0-9]{1,20}$/, true), loadout: LOAD, old: T.str(/^player_[a-z0-9]{4,20}$/, true), ren: v => v === undefined || typeof v === 'boolean' }, 'req', async (s, a) => { if (a.proto !== M.PROTO) throw new Fail('old'); s.loadout = M.loadout(a.loadout); s.p = await players.enter(s.uid, a); const R = rooms.get(s.uid), re = s.match && s.match.rejoin(s.uid); if (R) { rooms.net(s.uid, true); } return { me: players.self(s.p), nameErr: s.p.nameErr || '', room: R ? rooms.view(R) : null, match: re ? s.match.id : null, now: Date.now(), anon: s.anon }; }],
    /* Imena */
    'name:check': [{ n: T.str(/^[^\n]{1,40}$/), old: T.str(/^player_[a-z0-9]{4,20}$/, true) }, 'nc', async (s, a) => ({ st: await names.look(s.uid, a.n, a.old) })],
    'name:set': [{ n: T.str(/^[^\n]{1,40}$/), old: T.str(/^player_[a-z0-9]{4,20}$/, true) }, 'name', async (s, a) => { s.p = await players.setName(s.uid, a.n, a.old); return { me: players.self(s.p) }; }],
    /* Dnevni izazov i classic rekordi: server sam igra istu trku */
    'daily:get': [{}, 'day', s => daily.get(s.uid)], 'daily:start': [{}, 'dst', s => { if (stopping) throw new Fail('restart'); if (busy(s)) throw new Fail('busy'); return daily.start(s.uid); }],
    'daily:push': [{ day: T.int(1, 1e6), sid: T.str(/^[0-9a-f]{12}$/), i: T.int(0, 1e5), log: T.str(/^[0-9a-zA-Z]{0,60000}$/), t: T.int(0, 1e6), end: T.one(['quit', 'over'], true) }, 'day', (s, a) => daily.push(s.uid, a)],
    'run:submit': [{ v: T.int(1, 1e4), id: T.str(/^[a-z0-9]{6,20}$/), cfg: T.any, log: T.str(/^[0-9a-zA-Z]{0,60000}$/), end: T.int(1, 1e6), at: T.int(1, 1e14), score: T.int(0, 5e7) }, 'run', (s, a) => runs.add(s.uid, a)],
    pg: [{}, 'req', () => ({ now: Date.now() })],
    auth: [{ token: T.any }, 'req', async (s, a) => { const v = await verify(a.token); if (v.uid !== s.uid) throw new Fail('auth'); s.exp = v.exp; return {}; }],
    me: [{}, 'req', async s => { s.p = await players.get(s.uid); return { me: players.self(s.p) }; }], news: [{}, 'req', async s => { await players.readNews(s.uid); return {}; }],
    loadout: [{ l: LOAD }, 'req', (s, a) => { s.loadout = M.loadout(a.l); return {}; }],
    'q:join': [{ q: T.one(Object.keys(QUEUES)), loadout: LOAD }, 'q', (s, a) => { if (stopping) throw new Fail('restart'); if (busy(s)) throw new Fail('busy'); if (matches.size >= cfg.maxMatches) throw new Fail('full'); s.loadout = M.loadout(a.loadout || s.loadout); s.qk = a.q; mm.add(a.q, { uid: s.uid, r: s.p.rt.race.r }); return { n: mm.size(a.q) }; }],
    'q:leave': [{}, 'q', s => ({ ok2: mm.remove(s.uid) })],
    'room:create': [{ mode: T.one(MODE) }, 'room', (s, a) => { if (stopping) throw new Fail('restart'); if (busy(s)) throw new Fail('busy'); return { room: rooms.create(card(s), a.mode) }; }],
    'room:join': [{ code: T.str(/^[A-Za-z0-9]{6}$/) }, 'join', (s, a) => { if (!B.joinIp.take(s.ip)) throw new Fail('slow'); if (s.match || mm.at.has(s.uid)) throw new Fail('busy'); return { room: rooms.join(card(s), a.code.toUpperCase()) }; }],
    'room:leave': [{}, 'req', s => { rooms.leave(s.uid); return {}; }], 'room:ready': [{ v: T.bool, loadout: LOAD }, 'req', (s, a) => { if (a.loadout) s.loadout = M.loadout(a.loadout); rooms.ready(s.uid, a.v, s.loadout); return {}; }],
    'room:mode': [{ mode: T.one(MODE, true), map: T.one(['', ...N.MAPS.map(m => m.id)], true) }, 'req', (s, a) => { rooms.mode(s.uid, a.mode, a.map); return {}; }], 'room:start': [{}, 'req', s => { if (stopping) throw new Fail('restart'); if (matches.size >= cfg.maxMatches) throw new Fail('full'); rooms.begin(s.uid); return {}; }], 'room:kick': [{ pid }, 'req', (s, a) => { rooms.kick(s.uid, a.pid); return {}; }],
    'room:invite': [{ pid }, 'inv', async (s, a) => { const R = rooms.need(s.uid), u = await players.uidOf(a.pid); if (!await friends.are(s.uid, u)) throw new Fail('nofriend'); if (!online(u)) throw new Fail('offline'); if (S.get(u).match) throw new Fail('playing'); send(u, 'invite', { from: s.p.name, pid: s.p.pid, skin: s.p.skin, code: R.code, mode: R.mode }); return {}; }],
    'm:ready': [{}, 'req', s => { if (s.match) s.match.ready(s.uid); return {}; }], 'm:leave': [{}, 'req', s => { if (s.match) { const m = s.match; m.leave(s.uid); s.match = null; } return {}; }], 'm:sync': [{}, 'req', s => { const q = s.match && s.match.who(s.uid); if (q) s.match.resync(q); return {}; }],
    'm:again': [{ id: T.str(/^[A-Za-z0-9]{6,20}$/) }, 'req', (s, a) => { const g = again.get(a.id); if (!g || !g.m.who(s.uid)) throw new Fail('expired'); if (busy(s)) throw new Fail('busy'); g.yes.add(s.uid); const L = g.m.p.filter(q => { const z = S.get(q.uid); return g.yes.has(q.uid) && z && z.sock && !busy(z); }), want = g.m.mode === 'race' ? 2 : g.m.p.length; for (const q of g.m.p) send(q.uid, 'm:again', { id: a.id, n: L.length, of: g.m.p.length }); if (L.length >= want) { again.delete(a.id); newMatch(L.map(q => card(S.get(q.uid))), { mode: g.m.mode, ranked: g.m.ranked }); } return { n: L.length }; }],
    'fr:list': [{}, 'req', async s => ({ list: await friends.list(s.uid, online) })], 'fr:find': [{ q: T.str(/^[^\n]{1,24}$/) }, 'find', async (s, a) => { const l = await players.find(a.q); return { list: (await Promise.all(l.filter(u => u !== s.uid).map(u => players.get(u)))).filter(Boolean).map(players.pub) }; }],
    'fr:add': [{ pid }, 'fr', async (s, a) => { const u = await players.uidOf(a.pid), r = await friends.request(s.uid, u); send(u, 'fr', { k: r === 'ok' ? 'ok' : 'req', name: s.p.name }); return { st: r }; }], 'fr:ok': [{ pid }, 'req', async (s, a) => { const u = await players.uidOf(a.pid); await friends.accept(s.uid, u); send(u, 'fr', { k: 'ok', name: s.p.name }); return {}; }], 'fr:del': [{ pid }, 'req', async (s, a) => { const u = await players.uidOf(a.pid); await friends.remove(s.uid, u); send(u, 'fr', { k: 'del' }); return {}; }],
    board: [{ b: T.one(Object.keys(players.BOARDS)) }, 'req', async (s, a) => ({ list: await players.board(a.b, s.uid) })], hist: [{}, 'req', async s => ({ list: await players.hist(s.uid) })], prof: [{ pid }, 'req', async (s, a) => { const p = await players.get(await players.uidOf(a.pid)); if (!p) throw new Fail('noplayer'); return { p: players.pub(p) }; }],
    claim: [{ k: T.one(['d', 'w']), id: T.str(/^[a-z0-9]{2,12}$/) }, 'req', async (s, a) => { const r = await players.claim(s.uid, a.k, a.id); s.p = await players.get(s.uid); return r; }], save: [{ dev: T.str(N.Merge.DEV), doc: T.any }, 'save', async (s, a) => { const r = await saves.sync(s.uid, a.dev, a.doc); s.p = await players.get(s.uid); return r; }]
  };

  io.use(async (sock, next) => { // bez važećeg žetona nema veze
    try { const ip = ipOf(sock); if (stopping || S.size >= cfg.maxConn) return next(new Error('full')); if (!B.conn.take(ip)) return next(new Error('slow')); if ((ipConn.get(ip) || 0) >= cfg.maxConnIp) return next(new Error('slow')); const v = await verify((sock.handshake.auth || {}).token); sock.data = { v, ip }; next(); } catch (e) { if (e.message !== 'auth') log.warn('auth', { m: e.code || 'verify' }); next(new Error('auth')); }
  });
  /* Broj igrača na vezi: jedan nalog = jedan igrač, bez obzira na kartice. Šalje se samo broj, najviše jednom u sekundi i samo kad se promeni. */
  const live = () => { let c = 0; for (const s of S.values()) if (s.sock) c++; return c; }; let shown = -1;
  io.on('connection', sock => {
    const { v, ip } = sock.data, uid = v.uid; ipConn.set(ip, (ipConn.get(ip) || 0) + 1); let s = S.get(uid); if (!s) S.set(uid, (s = { uid, p: null, match: null, loadout: M.loadout(), bad: 0 })); const old = s.sock; s.sock = sock; s.ip = ip; s.exp = v.exp; s.anon = v.anon; clearTimeout(s.tm); if (old) { old.emit('bye', { why: 'other' }); old.disconnect(true); } sock.emit('online', live());
    const bad = why => { s.bad++; if (s.bad % 10 === 1) log.sus(uid, why); if (s.bad > 60) { s.bad = 0; sock.disconnect(true); } };
    for (const ev in H) { const [sch, lim, fn] = H[ev]; sock.on(ev, async (a, cb) => {
      if (typeof a === 'function') { cb = a; a = {}; } const re = o => { if (typeof cb === 'function') cb(o); };
      try { if (s.sock !== sock) return; if (!B[lim].take(uid)) { bad('rate:' + ev); return re({ err: 'slow' }); } if (!valid(sch, a)) { bad('schema:' + ev); return re({ err: 'bad' }); } if (Date.now() > s.exp + 3e5 && ev !== 'auth' && ev !== 'pg') return re({ err: 'auth' }); if (!s.p && ev !== 'hello' && ev !== 'pg' && ev !== 'auth') { s.p = await players.get(uid); if (!s.p) return re({ err: 'hello' }); } re(Object.assign({ ok: true }, await fn(s, a || {}))); }
      catch (e) { if (e instanceof Fail) return re({ err: e.code }); log.error('request', { ev, m: e.message, st: (e.stack || '').split('\n')[1] }); re({ err: 'server' }); }
    }); }
    sock.on('in', m => { if (s.sock !== sock) return; if (!B.inp.take(uid)) return bad('rate:in'); if (!m || typeof m !== 'object') return bad('schema:in'); if (s.match) s.match.input(uid, m); });
    sock.on('disconnect', () => { const n = (ipConn.get(ip) || 1) - 1; if (n > 0) ipConn.set(ip, n); else ipConn.delete(ip); if (s.sock !== sock) return; s.sock = null; mm.remove(uid); rooms.net(uid, false); daily.drop(uid); if (s.match) s.match.drop(uid); const gone = () => { if (s.sock) return; if (s.match || rooms.of.has(uid)) { s.tm = setTimeout(gone, 5000); return; } S.delete(uid); }; s.tm = setTimeout(gone, 5000); });
  });
  io.engine.on('connection_error', e => { if (e.code !== 3) log.warn('conn', { c: e.code }); });

  let n = 0; const loop = setInterval(() => { const t = Date.now(); for (const m of [...matches.values()]) { try { m.tick(); } catch (e) { log.error('match-tick', { id: m.id, m: e.message, st: (e.stack || '').split('\n').slice(1, 3).join('|') }); try { m.cancel('error'); } catch (x) { matches.delete(m.id); log.error('match-cancel', { m: x.message }); } } } if (++n % 5 === 0) mm.tick(); if (n % 20 === 0) { const c = live(); if (c !== shown) { shown = c; io.emit('online', c); } if (changed.size) { io.emit('lb', [...changed]); changed.clear(); } } if (n % 12000 === 100) daily.sweep().catch(e => log.error('daily-sweep', { m: e.message })); if (n % 40 === 0) rooms.sweep(); if (n % 100 === 0) for (const [k, g] of again) if (t - g.t > cfg.againMs) again.delete(k); if (n % 1200 === 0) Object.values(B).forEach(b => b.sweep()); const d = Date.now() - t; if (d > 40) slow++; }, 50);
  await new Promise((r, j) => { srv.once('error', j); srv.listen(cfg.port, cfg.host, r); }); log.info('start', { port: srv.address().port, prod: cfg.prod });
  return { port: srv.address().port, S, live, matches, rooms, mm, players, friends, saves, names, boards, daily, runs, io, B,
    stop: async () => { stopping = true; for (const m of [...matches.values()]) m.cancel('restart'); io.emit('bye', { why: 'restart' }); await daily.stop(); await new Promise(r => setTimeout(r, 150)); clearInterval(loop); for (const s of S.values()) clearTimeout(s.tm); await new Promise(r => io.close(() => r())); } };
};
