/* Dnevni izazov: jedan pokušaj po nalogu i danu (Beograd). Pokušaj se otvara transakcijom na serveru, komande stižu tokom trke,
   server uporedo igra istu trku i sam određuje rezultat. Prekid veze ili zatvorena kartica nastavlja ISTI pokušaj.
   mp/daily/<dan>/cfg = {seed} · a/<uid> = pokušaj · l/<uid> = zapis komandi · rang lista: leaderboard/v2/daily/<dan> */
'use strict';
const crypto = require('crypto'), { Sim, N } = require('./sim'), { Fail } = require('./guard'), { ok, summary, MAX_TICKS } = require('./replay');
const RESUMES = 4, GRACE = 72e5, FEW = 5, DAY = 864e5;
module.exports = function daily({ store, boards, players, log, notify = () => {}, now }) {
  now = now || Date.now; const D = { RESUMES, FEW }, live = new Map(), res = new Map(), cfgs = new Map(), at = (d, k, u) => `mp/daily/${d}/${k}${u ? '/' + u : ''}`, rid = () => crypto.randomBytes(6).toString('hex');
  D.cfg = async d => { if (cfgs.has(d)) return cfgs.get(d); const r = await store.tx(at(d, 'cfg'), v => (v ? undefined : { seed: crypto.randomInt(4294967296) })), c = N.dailyConfig(d), o = { day: d, seed: r.val.seed, mods: c.mods, world: c.world }; if (cfgs.size > 9) cfgs.clear(); cfgs.set(d, o); return o; };
  /* Završeni rezultati dana, poređani; čitaju se iz baze jednom pa se dopunjuju */
  const scores = d => { if (!res.has(d)) { const p = store.get(at(d, 'a')).then(o => new Map(Object.entries(o || {}).filter(([, v]) => v.st === 'done').map(([u, v]) => [u, v.s]))); p.catch(() => res.delete(d)); res.set(d, p); if (res.size > 4) res.delete(Math.min(...res.keys())); } return res.get(d); };
  /* „Bolji si od X%“ = koliko OSTALIH igrača ima strogo manje poena. Izjednačeni se ne računaju kao pobeđeni i navode se posebno. */
  D.rank = async (d, uid) => { const m = await scores(d), s = m.get(uid); let low = 0, same = 0, hi = 0; for (const [u, v] of m) if (u !== uid) { if (v < s) low++; else if (v === s) same++; else hi++; } const o = low + same + hi; return { others: o, lower: low, same, place: hi + 1, pct: o >= FEW ? Math.floor(low * 100 / o) : null }; };

  /* Zahtevi istog igrača idu jedan za drugim */
  const tail = new Map(), lock = (uid, f) => { const p = (tail.get(uid) || Promise.resolve()).catch(() => {}).then(f); tail.set(uid, p); p.catch(() => {}).then(() => { if (tail.get(uid) === p) tail.delete(uid); }); return p; }, tidy = new Set();
  const view = async (d, uid, a) => { const o = { st: a.st, t: a.t, score: a.s || 0, dur: a.d || 0, dist: a.m || 0, coins: a.cn || 0, left: Math.max(0, RESUMES - (a.r || 0)) }; if (a.st === 'done') { o.cause = a.c || ''; o.rank = await D.rank(d, uid); } return o; };
  D.get = async uid => { const t = now(), d = N.bgDay(t), c = await D.cfg(d), a = await store.get(at(d, 'a', uid)), m = await scores(d); return { day: d, now: t, next: N.bgDayStart(d + 1), mods: c.mods, world: c.world, played: m.size, me: a ? await view(d, uid, a) : null }; };

  const open = async (uid, d, a, L) => { const c = await D.cfg(d), S = new Sim({ mode: 'daily', opt: { daily: c } }), q = { uid, d, sid: a.sid, t0: a.t, L, S, tick: 0, sv: now(), seen: now() }; for (let i = 0; i < L.length; i += 2) S.push(L[i], L[i + 1]); live.set(uid, q); return q; };
  const close = q => { if (live.get(q.uid) === q) live.delete(q.uid); if (q.S.N) q.S.free(); };
  const advance = async (q, to) => { while (q.S.tick < to && q.S.G.state !== 'over') { q.S.run(Math.min(to, q.S.tick + 120)); if (to - q.S.tick > 1200) await new Promise(r => setImmediate(r)); } q.tick = Math.max(q.tick, to); };
  const save = async q => { q.sv = now(); await store.update({ [at(q.d, 'l', q.uid)]: N.packLog(q.L) || '-', [at(q.d, 'a', q.uid) + '/k']: q.tick }); };

  /* Otvori pokušaj ili nastavi započeti. Dve kartice ili dva uređaja: transakcija pušta jedan, drugi dobija isti pokušaj a prvi prestaje da važi. */
  D.start = uid => lock(uid, async () => {
    const t = now(), d = N.bgDay(t), c = await D.cfg(d), p = await players.get(uid), sid = rid(); let why = '', fresh = false; const old = live.get(uid); if (old && old.d === d) await save(old).catch(() => {});
    const r = await store.tx(at(d, 'a', uid), v => { why = ''; fresh = false; if (!v) { fresh = true; return { st: 'play', t, sid, n: p.name, r: 0, k: 0, v: N.MP.PROTO }; } if (v.st === 'done') { why = 'dailydone'; return undefined; } if ((v.r || 0) >= RESUMES || v.v !== N.MP.PROTO) { why = 'max'; return undefined; } v.r = (v.r || 0) + 1; v.sid = sid; return v; });
    if (why === 'dailydone') throw new Fail('dailydone'); if (why === 'max') { const a = await D.finish(uid, d, 'left'); return { done: true, me: await view(d, uid, a) }; } if (!r.ok) throw new Fail('server');
    if (old) close(old); const s = fresh ? '' : await store.get(at(d, 'l', uid)), L = (s && s !== '-' && N.unpackLog(s)) || [], q = await open(uid, d, r.val, L); await advance(q, r.val.k || 0); if (q.S.G.state === 'over') { const a = await D.finish(uid, d, 'over'); return { done: true, me: await view(d, uid, a) }; }
    return { day: d, seed: c.seed, mods: c.mods, world: c.world, sid, log: N.packLog(L), tick: r.val.k || 0, resumed: !fresh, left: RESUMES - (r.val.r || 0) };
  });
  /* Komande od rednog broja `i`. Server odgovara koliko ih ima, pa igra posle prekida pošalje samo ono što fali. */
  D.push = (uid, a) => lock(uid, async () => {
    let q = live.get(uid); if (!q || q.sid !== a.sid) { const d = a.day, v = await store.get(at(d, 'a', uid)); if (!v) throw new Fail('nodaily'); if (v.st === 'done') return { done: true, me: await view(d, uid, v) }; if (v.sid !== a.sid) throw new Fail('moved'); if (now() > N.bgDayStart(d + 1) + GRACE) { const z = await D.finish(uid, d, 'late'); return { done: true, me: await view(d, uid, z) }; } const s = await store.get(at(d, 'l', uid)); q = await open(uid, d, v, (s && s !== '-' && N.unpackLog(s)) || []); await advance(q, v.k || 0); }
      q.seen = now(); const A = N.unpackLog(a.log), n = q.L.length / 2; if (!A || a.t > MAX_TICKS) throw new Fail('bad'); if (a.i > n) return { i: n }; if (a.t / 120 > (now() - q.t0) / 1000 + 4) { log.sus(uid, 'daily-fast'); throw new Fail('bad'); } // trka ne može da traje duže nego što je prošlo od početka
      const X = A.slice((n - a.i) * 2); if (!ok(X, Math.max(q.tick, n ? q.L[n * 2 - 2] : 0)) || (X.length && X[X.length - 2] > a.t)) { log.sus(uid, 'daily-log'); throw new Fail('bad'); } for (let i = 0; i < X.length; i += 2) { q.L.push(X[i], X[i + 1]); q.S.push(X[i], X[i + 1]); }
      await advance(q, a.t); if (q.S.G.state === 'over' || a.end) { const z = await D.finish(uid, q.d, a.end || 'over'); return { done: true, me: await view(q.d, uid, z) }; }
      if (now() - q.sv > 4000) await save(q); return { i: q.L.length / 2 };
  });
  D.drop = uid => { const q = live.get(uid); if (q) save(q).catch(e => log.error('daily-save', { m: e.message })); };
  /* Zaključi pokušaj po onome što je server sam odigrao. Ponovljen poziv ne menja ništa. */
  D.finish = async (uid, d, why) => {
    let q = live.get(uid); if (!q || q.d !== d) { const v = await store.get(at(d, 'a', uid)); if (!v || v.st === 'done') return v; const s = await store.get(at(d, 'l', uid)); q = await open(uid, d, v, (s && s !== '-' && N.unpackLog(s)) || []); await advance(q, v.k || 0); }
    const z = summary(q.S.G), L = N.packLog(q.L) || '-', e = now(), r = await store.tx(at(d, 'a', uid), v => (!v ? null : v.st === 'done' ? undefined : Object.assign(v, { st: 'done', s: z.score, d: z.dur, m: z.dist, cn: z.coins, c: z.cause || why, e, k: z.tick }))); close(q); if (!r.ok || !r.val) return r.val;
    await store.set(at(d, 'l', uid), L); (await scores(d)).set(uid, z.score); const p = await players.get(uid); if (z.score > 0) await boards.put('daily/' + d, uid, (p && p.name) || r.val.n, z.score, z.dur, e); notify('daily'); log.info('daily', { d, s: z.score, why }); return r.val;
  };
  /* Nezavršeni pokušaji prošlih dana zaključuju se sa onim što je stiglo do servera */
  D.sweep = async () => { const t = now(), d = N.bgDay(t); for (const q of [...live.values()]) if (t - q.seen > 9e5) await lock(q.uid, async () => { if (live.get(q.uid) === q) { await save(q); close(q); } }); for (let i = 1; i <= 3; i++) { if (tidy.has(d - i) || t < N.bgDayStart(d - i + 1) + GRACE) continue; const o = (await store.get(at(d - i, 'a'))) || {}; for (const u in o) if (o[u].st === 'play') await lock(u, () => D.finish(u, d - i, 'late')).catch(e => log.error('daily-sweep', { m: e.message })); tidy.add(d - i); } };
  D.stop = () => Promise.all([...live.values()].map(q => save(q).then(() => close(q)).catch(() => {}))); D.live = live; return D;
};
