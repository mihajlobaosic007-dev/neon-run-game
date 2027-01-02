/* Classic trke: igra šalje seme i komande, server ponavlja trku i sam upisuje rezultat. Red se obrađuje jedan po jedan. */
'use strict';
const { N } = require('./sim'), { Fail } = require('./guard'), { replay, ok, cfgOf, MAX_TICKS } = require('./replay');
module.exports = function runs({ boards, players, send, log, busy = () => false }) {
  const R = { q: [], n: 0 }, mine = new Map(); let on = false;
  R.add = (uid, a) => {
    if (a.v !== N.MP.PROTO) throw new Fail('old'); const L = N.unpackLog(a.log), c = cfgOf(a.cfg); if (!c || !L || !ok(L) || a.end > MAX_TICKS || (L.length && L[L.length - 2] > a.end)) throw new Fail('badrun');
    const have = mine.get(uid) || 0; if (R.q.some(q => q.uid === uid && q.id === a.id)) return { queued: true }; if (have >= 6 || R.q.length >= 400) throw new Fail('slow'); mine.set(uid, have + 1); R.q.push({ uid, id: a.id, c, L, end: a.end, at: a.at, claim: a.score }); R.pump(); return { queued: true };
  };
  R.pump = async () => {
    if (on) return; on = true;
    while (R.q.length) { const q = R.q[0]; let out; try { const r = await replay(q.c, q.L, q.end, () => (busy() ? 4 : 25)), p = await players.get(q.uid); if (Math.abs(r.score - q.claim) > 1) log.sus(q.uid, 'run-desync', { s: r.score, c: q.claim }); out = { id: q.id, score: r.score, claim: q.claim, up: r.score > 0 && r.dur >= 3 && p ? await boards.run(q.uid, p.name, r.score, r.dur, q.at) : [] }; R.n++; } catch (e) { log.error('run', { m: e.message }); out = { id: q.id, err: 'server' }; } // igra čuva trku dok ne stigne potvrda, pa se ništa ne gubi
      R.q.shift(); const m = (mine.get(q.uid) || 1) - 1; if (m > 0) mine.set(q.uid, m); else mine.delete(q.uid); send(q.uid, 'run:done', out); } on = false;
  };
  return R;
};
