/* NEON RUN – spajanje napretka sa više uređaja. ISTI fajl koriste igra i server.
   Novčići, XP i zbirne statistike vode se posebno po uređaju: {zarađeno, potrošeno, xp, zbirovi}. Svaki brojač samo raste,
   pa spajanje uzima veći broj ZA SVAKI UREĐAJ i sabira ih. Zato ponovljeno spajanje ništa ne duplira i ništa ne briše.
   Uređaj „srv“ upisuje samo server: to su nagrade iz igre više igrača. */
'use strict';
(function (N) {
  const X = N.Merge = {}, ADD = ['runs', 'time', 'dist', 'coins', 'dodged', 'jumps', 'slides', 'dashes', 'near', 'perfects', 'powers', 'bosses', 'bossSeen', 'events', 'totalScore', 'dailyDone', 'weeklyDone', 'logins', 'dailyRuns', 'challenges', 'finishes'], TOP = ['bestClean', 'bestCombo', 'topSpeed'];
  const uni = (a, b) => [...new Set([...(a || []), ...(b || [])])], big = (a, b) => Math.max(a || 0, b || 0), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const maxMap = (a = {}, b = {}) => { const o = {}; for (const k of uni(Object.keys(a), Object.keys(b)).sort()) o[k] = big(a[k], b[k]); return o; };
  X.DEV = /^[a-z0-9]{8,24}$/; X.MAXDEV = 60;
  X.totalXP = (level, xp) => { let t = xp; for (let l = 1; l < level; l++) t += N.xpNeed(l); return t; };
  X.levelOf = t => { let l = 1; while (l < 999 && t >= N.xpNeed(l)) { t -= N.xpNeed(l); l++; } return { level: l, xp: Math.floor(t) }; };
  const zero = () => ({ e: 0, s: 0, x: 0, st: {} });
  const sumDev = (dev, skip) => { const o = zero(); for (const k in dev) { if (k === skip) continue; const d = dev[k]; o.e += d.e || 0; o.s += d.s || 0; o.x += d.x || 0; for (const q in d.st || {}) o.st[q] = (o.st[q] || 0) + d.st[q]; } return o; };

  /* Lokalni zapis -> dokument za spajanje. Doprinos ovog uređaja = ukupno minus ono što je stiglo sa drugih. */
  X.toDoc = (s, sync) => {
    const oth = sumDev(sync.dev || {}, sync.id), add = {}; for (const k of ADD) add[k] = s.stats[k] || 0; for (const m in s.modes) add['m_' + m] = s.modes[m].runs;
    const own = { e: Math.max(0, s.lifeCoins - oth.e), s: Math.max(0, s.lifeCoins - s.coins - oth.s), x: Math.max(0, X.totalXP(s.level, s.xp) - oth.x), st: {} }; for (const k in add) { const v = Math.max(0, add[k] - (oth.st[k] || 0)); if (v) own.st[k] = v; }
    const prev = (sync.dev || {})[sync.id]; const dev = Object.assign({}, sync.dev, { [sync.id]: prev ? mdev(prev, own) : own }), top = {}; for (const k of TOP) top[k] = s.stats[k] || 0;
    const modes = {}; for (const m in s.modes) { const q = s.modes[m]; modes[m] = { best: q.best, score: q.score, day: q.day }; }
    return { v: 1, created: s.created, dev, best: s.best, top, skins: s.skins.slice().sort(), trails: s.trails.slice().sort(), seen: s.seen.slice().sort(), ach: Object.assign({}, s.ach), daily: s.daily, weekly: s.weekly, login: Object.assign({}, s.login), worlds: s.worlds.slice().sort(), maps: { seen: s.maps.seen.slice().sort(), best: Object.assign({}, s.maps.best) }, modes, flags: Object.assign({}, s.flags), ids: uni(sync.ids, [s.playerId]).sort(),
      pref: { t: sync.pt || 0, name: s.name, skin: s.skin, trail: s.trail, settings: Object.assign({}, s.settings), recent: s.maps.recent, ch: s.maps.ch } };
  };
  const mdev = (a, b) => (!a ? b : !b ? a : { e: big(a.e, b.e), s: big(a.s, b.s), x: big(a.x, b.x), st: maxMap(a.st, b.st) });
  const quests = (a, b) => {
    if (!a || !b) return a || b || null; if (a.key !== b.key) return a.key > b.key ? a : b; const w = q => q.list.reduce((s, m) => s + (m.claimed ? 1e6 : 0) + (m.done ? 1e3 : 0) + m.prog / m.target, 0) + q.rolls * 10;
    if (!eq(a.list.map(m => m.id), b.list.map(m => m.id))) { const x = w(a), y = w(b); return x !== y ? (x > y ? a : b) : JSON.stringify(a) > JSON.stringify(b) ? a : b; }
    return { key: a.key, rolls: big(a.rolls, b.rolls), bonus: a.bonus || b.bonus, list: a.list.map((m, i) => { const q = b.list[i], target = Math.min(m.target, q.target), prog = Math.min(target, big(m.prog, q.prog)), done = m.done || q.done || prog >= target; return { id: m.id, target, prog: done ? target : prog, done, claimed: m.claimed || q.claimed }; }) };
  };
  /* Spajanje: redosled nije bitan, a ponavljanje ništa ne menja */
  X.merge = (a, b) => {
    if (!a) return b; if (!b) return a; const dev = {}; for (const k of uni(Object.keys(a.dev), Object.keys(b.dev)).sort()) dev[k] = mdev(a.dev[k], b.dev[k]);
    const modes = {}; for (const m of uni(Object.keys(a.modes), Object.keys(b.modes)).sort()) { const p = a.modes[m] || { best: 0, score: 0, day: 0 }, q = b.modes[m] || { best: 0, score: 0, day: 0 }; modes[m] = m === 'daily' && p.day !== q.day ? (p.day > q.day ? p : q) : { best: big(p.best, q.best), score: big(p.score, q.score), day: big(p.day, q.day) }; }
    const L = a.login, M = b.login, late = L.last === M.last ? { last: L.last, day: big(L.day, M.day), streak: big(L.streak, M.streak) } : L.last > M.last ? L : M, pa = a.pref, pb = b.pref, pref = pa.t !== pb.t ? (pa.t > pb.t ? pa : pb) : JSON.stringify(pa) >= JSON.stringify(pb) ? pa : pb, flags = {}; for (const k of uni(Object.keys(a.flags), Object.keys(b.flags)).sort()) flags[k] = true;
    return { v: 1, created: Math.min(a.created, b.created), dev, best: big(a.best, b.best), top: maxMap(a.top, b.top), skins: uni(a.skins, b.skins).sort(), trails: uni(a.trails, b.trails).sort(), seen: uni(a.seen, b.seen).sort(), ach: maxMap(a.ach, b.ach), daily: quests(a.daily, b.daily), weekly: quests(a.weekly, b.weekly), login: { last: late.last, day: late.day, streak: late.streak, bestStreak: big(L.bestStreak, M.bestStreak) }, worlds: uni(a.worlds, b.worlds).sort(), maps: { seen: uni(a.maps.seen, b.maps.seen).sort(), best: maxMap(a.maps.best, b.maps.best) }, modes, flags, ids: uni(a.ids, b.ids).sort().slice(0, 20), pref };
  };
  /* Dokument -> lokalni zapis (prolazi istu proveru kao svaki zapis) */
  X.toSave = (doc, base) => {
    const t = sumDev(doc.dev), s = JSON.parse(JSON.stringify(base)), lv = X.levelOf(t.x), p = doc.pref; s.created = doc.created; s.lifeCoins = t.e; s.coins = Math.max(0, t.e - t.s); s.level = lv.level; s.xp = lv.xp; s.best = doc.best;
    Object.assign(s, { skins: doc.skins, trails: doc.trails, seen: doc.seen, ach: doc.ach, daily: doc.daily, weekly: doc.weekly, login: doc.login, worlds: doc.worlds, flags: doc.flags }); s.maps = { recent: p.recent, ch: p.ch, seen: doc.maps.seen, best: doc.maps.best };
    s.stats = {}; for (const k of ADD) s.stats[k] = t.st[k] || 0; for (const k of TOP) s.stats[k] = doc.top[k] || 0; s.modes = {}; for (const m in doc.modes) s.modes[m] = Object.assign({ runs: t.st['m_' + m] || 0 }, doc.modes[m]);
    if (p.name) s.name = p.name; s.skin = p.skin; s.trail = p.trail; s.settings = p.settings; return N.Save.sanitize(s);
  };
  /* Provera dokumenta sa strane: prolazi kroz istu proveru kao lokalni zapis, uz tvrde granice */
  X.clean = (d, id) => {
    if (!d || typeof d !== 'object' || d.v !== 1 || !d.dev || typeof d.dev !== 'object' || !X.DEV.test(id)) return null; const n = (v, m = 1e10) => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(m, Math.floor(v)) : 0), me = d.dev[id]; if (!me || typeof me !== 'object') return null;
    const st = {}; for (const k of [...ADD, ...Object.keys(N.MODES).map(m => 'm_' + m)]) { const v = n((me.st || {})[k]); if (v) st[k] = v; } const own = { e: n(me.e, 5e7), s: n(me.s, 5e7), x: n(me.x, 1e9), st };
    let s; try { s = X.toSave({ dev: { [id]: own }, created: n(d.created, 1e14) || 1, best: n(d.best, 5e7), top: d.top || {}, skins: d.skins, trails: d.trails, seen: d.seen, ach: d.ach, daily: d.daily, weekly: d.weekly, login: d.login || {}, worlds: d.worlds, maps: d.maps || {}, modes: d.modes || {}, flags: d.flags || {}, pref: Object.assign({ recent: [], ch: [] }, d.pref) }, N.Save.fresh()); } catch (e) { return null; }
    const o = X.toDoc(s, { id, dev: {}, pt: Math.min(n(d.pref && d.pref.t, 1e14), N.now() + 6e4), ids: Array.isArray(d.ids) ? d.ids.filter(q => /^player_[a-z0-9]{4,20}$/.test(q)).slice(0, 20) : [] }); o.dev = { [id]: own }; o.ids = o.ids.filter(q => (d.ids || []).includes(q)); return o;
  };
})(window.NR);
