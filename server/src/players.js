/* Igrači: profil, novčanik, rang, sezone, misije, istorija. Sve o jednom igraču je u jednom zapisu,
   pa se nagrada, rang i misije upisuju u JEDNOJ transakciji, tačno jednom po meču. */
'use strict';
const crypto = require('crypto'), { N } = require('./sim'), R = require('./rating'), { Fail } = require('./guard'), M = N.MP;
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', rnd = n => Array.from({ length: n }, () => ABC[crypto.randomInt(ABC.length)]).join('');
const CAP = 2500; // novčića iz mečeva dnevno
const nameKey = n => N.cleanName(n).toLocaleLowerCase('sr');
const dayK = t => String(N.utcDay(t)), weekK = t => String(N.utcWeek(t));

module.exports = function players(store, log, names = require('./names')(store, log), boards = null) {
  const P = { names }, path = u => 'mp/players/' + u, rt0 = () => ({ r: R.START, n: 0, pk: R.START, w: 0, l: 0 });
  /* Firebase izbacuje prazna polja, pa se zapis uvek dopuni */
  const norm = (p, t) => {
    p = p || {}; p.rt = p.rt || { s: M.season(t) }; for (const k of ['race', 'arena']) p.rt[k] = Object.assign(rt0(), p.rt[k]); p.st = Object.assign({ m: 0, w: 0, l: 0, d: 0, best: 0, coopT: 0, coopS: 0, race: 0, arena: 0, coop: 0, raceW: 0, arenaW: 0, fast: 0 }, p.st); p.w = Object.assign({ e: 0, x: 0 }, p.w); p.done = p.done || {}; p.past = p.past || {}; p.news = p.news || []; p.qh = p.qh || []; p.xt = p.xt || 0;
    if (p.rt.s !== M.season(t)) { // nova sezona: nagrada po najboljem rangu, stara se arhivira
      const o = p.rt, n = o.race.n + o.arena.n; if (n) { const ti = M.tier(Math.max(o.race.n ? o.race.pk : 0, o.arena.n ? o.arena.pk : 0)).i, c = M.SEASON_COINS[ti]; p.w.e += c; p.past[o.s] = { race: o.race, arena: o.arena, tier: ti, coins: c }; p.news.push({ k: 'season', s: o.s, tier: ti, coins: c, t }); }
      p.rt = { s: M.season(t), race: Object.assign(rt0(), { r: R.soft(o.race.r), pk: R.soft(o.race.r) }), arena: Object.assign(rt0(), { r: R.soft(o.arena.r), pk: R.soft(o.arena.r) }) };
    }
    p.pt = p.pt || {}; if (!p.pt.d || p.pt.d.k !== dayK(t)) p.pt.d = { k: dayK(t), v: 0 }; if (!p.pt.w || p.pt.w.k !== weekK(t)) p.pt.w = { k: weekK(t), v: 0 }; if (!p.day || p.day.k !== dayK(t)) p.day = { k: dayK(t), c: 0 }; p.day.pair = p.day.pair || {};
    p.q = p.q || {}; if (!p.q.d || p.q.d.k !== dayK(t)) p.q.d = { k: dayK(t) }; if (!p.q.w || p.q.w.k !== weekK(t)) p.q.w = { k: weekK(t) }; for (const k of ['d', 'w']) { p.q[k].v = p.q[k].v || {}; p.q[k].c = p.q[k].c || {}; } return p;
  };
  const addXP = (p, xp) => { const a = N.Merge.levelOf(p.xt + p.w.x).level; p.w.x += xp; const b = N.Merge.levelOf(p.xt + p.w.x).level; let c = 0; for (let l = a + 1; l <= b; l++) c += N.levelCoins(l); p.w.e += c; p.level = b; return { from: a, to: b, coins: c }; };
  P.level = p => N.Merge.levelOf(p.xt + p.w.x).level; P.norm = norm;

  P.get = async uid => { const p = await store.get(path(uid)); return p ? norm(p, Date.now()) : null; };
  /* Prijava: napravi profil ako ga nema, osveži ime i izgled */
  P.enter = async (uid, o) => {
    let cur = await store.get(path(uid)), pid = cur && cur.pid; while (!pid) { const c = 'N' + rnd(7); if ((await store.tx('mp/codes/' + c, v => (v === null ? uid : v === uid ? v : undefined))).ok) pid = c; }
    const old = names.OLD.test(o.old || '') ? o.old : null, want = N.cleanName(o.name), c = cur || {}, got = { k: c.nk || '', n: c.nk || c.nd ? c.name : '', nn: c.nn || 0, nd: c.nk ? null : c.nd || null }; let err = '';
    /* Ime koje je server već potvrdio je glavno. Novo se traži samo prvi put ili kad ga je igrač sam promenio (`ren`). */
    if (want && (!got.k || o.ren) && !(got.nd && names.key(want) === names.key(got.n))) { try { const q = await names.take(uid, want, { old, have: got.nn }); Object.assign(got, { k: q.k, n: q.n, nd: null, nn: got.nn + (q.fresh ? 1 : 0) }); } catch (e) { if (!(e instanceof Fail)) throw e; err = e.code; const k = names.key(want); if (k && !got.k && (await store.get('mp/unamedup/' + uid + '/' + k))) { Object.assign(got, { n: want, nd: 1 }); err = ''; } } } // ime koje je bilo duplo pre ove verzije ostaje igraču
    const name = got.n || names.guest(pid), skin = N.SKINS.some(s => s.id === o.skin) ? o.skin : 'classic', t = Date.now(), r = await store.tx(path(uid), v => { const p = norm(v, t); p.pid = p.pid || pid; p.name = name; p.nk = got.k || null; p.nd = got.nd; p.nn = got.nn; p.skin = skin; p.created = p.created || t; p.seen = t; p.level = P.level(p); return p; });
    const a = cur && cur.name ? nameKey(cur.name) : '', b = nameKey(name); if (a !== b || !cur) await store.update(Object.assign(a && a !== b ? { [`mp/names/${a}/${uid}`]: null } : {}, { [`mp/names/${b}/${uid}`]: r.val.pid }));
    if (cur && cur.name !== name && boards) await boards.rename(uid, name); return Object.assign(norm(r.val, t), { nameErr: err });
  };
  /* Promena imena: prvo rezervacija (transakcija), pa tek onda profil i liste */
  P.setName = async (uid, want, old) => {
    const c = await store.get(path(uid)); if (!c) throw new Fail('hello'); const q = await names.take(uid, want, { old: names.OLD.test(old || '') ? old : null, have: c.nn || 0 }), t = Date.now(), r = await store.tx(path(uid), v => { if (!v) return v; const p = norm(v, t); p.name = q.n; p.nk = q.k; p.nd = null; if (q.fresh) p.nn = (p.nn || 0) + 1; return p; });
    const a = nameKey(c.name || ''), b = nameKey(q.n); await store.update(Object.assign(a && a !== b ? { [`mp/names/${a}/${uid}`]: null } : {}, { [`mp/names/${b}/${uid}`]: c.pid })); if (boards) await boards.rename(uid, q.n); const up = {}; await Promise.all(Object.values(P.BOARDS).map(async f => { const k = 'mp/lb/' + f() + '/' + uid, v = await store.get(k); if (v && v.n !== q.n) up[k + '/n'] = q.n; })); if (Object.keys(up).length) await store.update(up); return norm(r.val, t);
  };
  P.uidOf = async pid => { const u = await store.get('mp/codes/' + pid); if (!u) throw new Fail('noplayer'); return u; };
  P.find = async q => { const l = []; if (/^N[2-9A-Z]{7}$/i.test(q)) { const u = await store.get('mp/codes/' + q.toUpperCase()); if (u) l.push(u); } const k = nameKey(q); if (k) l.push(...Object.keys((await store.get('mp/names/' + k)) || {})); return [...new Set(l)].slice(0, 12); };
  const brief = r => { const t = M.tier(r.r); return { r: r.r, n: r.n, pk: r.pk, w: r.w, l: r.l, t }; };
  P.pub = p => ({ pid: p.pid, name: p.name, skin: p.skin, level: P.level(p), race: brief(p.rt.race), arena: brief(p.rt.arena), m: p.st.m, w: p.st.w, l: p.st.l, d: p.st.d, best: p.st.best });
  P.quests = p => { const v = (kind, q, key) => M.quests(kind, key).map(d => { const g = Math.min(d.n, Math.floor(q.v[d.id] || 0)); return { id: d.id, icon: d.icon, text: d.text, n: d.n, g, coins: d.coins, xp: d.xp, done: g >= d.n, claimed: !!q.c[d.id] }; }); return { d: v('day', p.q.d, p.q.d.k), w: v('week', p.q.w, p.q.w.k) }; };
  P.self = p => Object.assign(P.pub(p), { named: !!(p.nk || p.nd), dup: !!p.nd, season: p.rt.s, st: p.st, quests: P.quests(p), qh: p.qh.slice(-12), news: p.news, past: p.past, wallet: p.w, pts: { d: p.pt.d.v, w: p.pt.w.v } });

  /* Preuzimanje nagrade: drugi zahtev za istu misiju ne prolazi */
  P.claim = async (uid, kind, id) => {
    const t = Date.now(); let why = 'gone', out = null; const r = await store.tx(path(uid), v => { why = 'gone'; out = null; const p = norm(v, t), q = p.q[kind], d = M.quests(kind === 'd' ? 'day' : 'week', q.k).find(x => x.id === id); if (v === null) return null; if (!d) return undefined; if (q.c[id]) { why = 'claimed'; return undefined; } if ((q.v[id] || 0) < d.n) { why = 'notdone'; return undefined; } q.c[id] = t; p.w.e += d.coins; const l = addXP(p, d.xp); p.qh.push({ t, x: d.text, c: d.coins }); p.qh = p.qh.slice(-20); out = { coins: d.coins + l.coins, xp: d.xp, level: l }; return p; });
    if (!r.ok || !out) throw new Fail(why); return Object.assign(out, { me: P.self(norm(r.val, t)) });
  };
  P.readNews = uid => store.tx(path(uid), v => { if (v && v.news) v.news = []; return v; });
  P.setXt = (uid, xt) => store.tx(path(uid), v => { if (!v) return v; v.xt = xt; return v; });

  /* Upis rezultata. m: {id, mode, ranked, start, ms, void, players:[{uid, place, score, …}]} */
  P.settle = async m => {
    const now = Date.now(), L = m.players, pre = await Promise.all(L.map(q => P.get(q.uid))); pre.forEach((p, i) => { if (!p) pre[i] = norm({}, now); });
    if (m.void) return L.map((q, i) => ({ void: true, coins: 0, xp: 0, me: P.self(pre[i]) }));
    let ranked = m.ranked && m.mode !== 'coop' && L.length > 1; if (ranked) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if ((pre[i].day.pair[L[j].uid] || 0) >= 5) { ranked = false; m.why = 'pair'; } // isti par najviše 5 rang mečeva dnevno
    const key = m.mode === 'arena' ? 'arena' : 'race', dr = ranked ? R.elo(L.map((q, i) => ({ r: pre[i].rt[key].r, n: pre[i].rt[key].n, place: q.place }))) : L.map(() => 0);
    const rec = await store.tx('mp/results/' + m.id, v => (v ? undefined : { t: now, mode: m.mode, map: m.map, seed: m.seed, ms: m.ms, ranked, p: L.map((q, i) => ({ u: q.uid, n: q.name, pl: q.place, s: q.score, o: q.out || '', dr: dr[i] })) })); if (!rec.ok) { log.warn('duplicate-result', { id: m.id }); }
    const best = Math.min(...L.map(q => q.place)), firsts = L.filter(q => q.place === best).length;
    return Promise.all(L.map(async (q, i) => {
      let out; const coop = m.mode === 'coop', win = !coop && q.place === best && firsts === 1, draw = !coop && q.place === best && firsts > 1, left = q.out === 'left' || q.out === 'timeout' || q.out === 'cheat';
      const r = await store.tx(path(q.uid), v => {
        const p = norm(v, now); if (p.done[m.id]) { out = { dup: true, coins: 0, xp: 0 }; return undefined; }
        p.done[m.id] = now; const ks = Object.keys(p.done); if (ks.length > 30) ks.sort((a, b) => p.done[a] - p.done[b]).slice(0, ks.length - 30).forEach(k => delete p.done[k]);
        const s = p.st, secs = m.ms / 1000, T = p.rt[key], old = T.r; s.m++; s[m.mode]++; if (coop) { s.coopT = Math.max(s.coopT, Math.floor(secs)); s.coopS = Math.max(s.coopS, m.team || 0); } else if (win) { s.w++; s[m.mode + 'W']++; } else if (draw) s.d++; else s.l++; s.best = Math.max(s.best, q.score); if (m.mode === 'race' && q.fin) s.fast = s.fast ? Math.min(s.fast, q.fin) : q.fin;
        if (ranked) { T.r += dr[i]; T.n++; T.pk = Math.max(T.pk, T.r); if (win) T.w++; else if (!draw) T.l++; for (const z of L) if (z.uid !== q.uid) p.day.pair[z.uid] = (p.day.pair[z.uid] || 0) + 1; }
        let coins = left ? 0 : coop ? Math.min(140, 10 + secs * .35) : m.mode === 'arena' ? 20 + 60 * (1 - (q.place - 1) / Math.max(1, L.length - 1)) : win ? 60 : draw ? 45 : 25, xp = left ? 0 : coop ? Math.min(300, 30 + secs * .9) : m.mode === 'arena' ? 60 + 120 * (1 - (q.place - 1) / Math.max(1, L.length - 1)) : win ? 160 : draw ? 120 : 80;
        coins = Math.round(Math.min(coins, Math.max(0, CAP - p.day.c))); xp = Math.round(xp); p.day.c += coins; p.w.e += coins; const lv = addXP(p, xp), pt = left ? 0 : coop ? 1 : win ? 3 : draw ? 2 : 1; p.pt.d.v += pt; p.pt.w.v += pt;
        const add = left ? {} : { m: 1, w: win ? 1 : 0, fr: q.friend ? 1 : 0, coopT: coop ? secs : 0, coins: q.coins, ab: q.casts || 0, score: q.score, perf: q.perf || 0, arena: m.mode === 'arena' ? 1 : 0, ch: q.ch || 0 }, done = [];
        for (const [k, kind] of [['d', 'day'], ['w', 'week']]) for (const d of M.quests(kind, p.q[k].k)) { const b = p.q[k].v[d.id] || 0; if (!add[d.s]) continue; const a = Math.min(d.n, b + add[d.s]); p.q[k].v[d.id] = a; if (a >= d.n && b < d.n) done.push(d.text); }
        out = { coins: coins + lv.coins, xp, level: lv, dr: dr[i], r: [old, T.r], tier: [M.tier(old), M.tier(T.r)], win, draw, left, quests: done, ranked, why: m.why || '' }; return p;
      });
      const p = norm(r.val, now); out.me = P.self(p); if (!r.ok) return out;
      const row = v => ({ n: p.name || 'Trkač', p: p.pid || '', s: p.skin || 'classic', v }), up = {}; if (p.pt.d.v) up[`mp/lb/day/${p.pt.d.k}/${q.uid}`] = row(p.pt.d.v); if (p.pt.w.v) up[`mp/lb/week/${p.pt.w.k}/${q.uid}`] = row(p.pt.w.v); if (ranked) up[`mp/lb/${key}/${p.rt.s}/${q.uid}`] = row(p.rt[key].r); if (p.st.raceW) up[`mp/lb/wins/all/${q.uid}`] = row(p.st.raceW); if (coop && !left && p.st.coopS) up[`mp/lb/coop/all/${q.uid}`] = row(p.st.coopS); if (Object.keys(up).length) await store.update(up);
      await store.tx('mp/hist/' + q.uid, v => ({ l: [{ id: m.id, t: now, mode: m.mode, map: m.map || '', res: left ? 'x' : coop ? 'c' : win ? 'w' : draw ? 'd' : 'l', pl: q.place, of: L.length, s: q.score, dr: dr[i], ms: m.ms, vs: L.filter(z => z.uid !== q.uid).map(z => z.name) }, ...((v && v.l) || []).filter(h => h.id !== m.id)].slice(0, 30) }));
      return out;
    }));
  };
  P.hist = async uid => ((await store.get('mp/hist/' + uid)) || {}).l || [];
  P.BOARDS = { race: () => 'race/' + M.season(), arena: () => 'arena/' + M.season(), day: () => 'day/' + dayK(), week: () => 'week/' + weekK(), wins: () => 'wins/all', coop: () => 'coop/all' };
  const cache = {}; P.board = async (b, uid) => { const p = P.BOARDS[b](), c = cache[p]; let l = c && Date.now() - c.t < 5000 ? c.l : null; if (!l) { l = (await store.top('mp/lb/' + p, 'v', 100)).filter(q => q.v > 0); for (const k in cache) if (Date.now() - cache[k].t > 6e4) delete cache[k]; cache[p] = { t: Date.now(), l }; } let rk = 0; return l.map((q, i) => { if (!i || l[i - 1].v !== q.v) rk = i + 1; return { rank: rk, name: q.n, pid: q.p, skin: q.s, v: q.v, you: q.id === uid }; }); };
  return P;
};
