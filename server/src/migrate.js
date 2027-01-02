/* Jednokratne izmene baze, pri pokretanju servera. Svaka se upiše u `mp/migrations/<ime>` i više se ne ponavlja.
   Ništa se ne briše bez traga: uklonjeni redovi se prvo prepišu u `mp/archive/<ime>` i mogu da se vrate. */
'use strict';
const { N } = require('./sim'), NM = require('./names');
/* Redovi koje je vlasnik igre tražio da se uklone: TAČNO ime i TAČAN rezultat. `old` = lista iz ranije verzije (free/paid). */
const CLEAN = [['old', 'baki', 47083], ['old', 'baki', 46349], ['v2', 'baki', 21911], ['old', 'baki', 7908], ['v2', 'nena', 2140], ['v2', 'aca', 1742], ['old', 'aleki', 15330], ['old', 'iva', 6702], ['old', 'a', 132], ['old', 'kuka', 78], ['old', 'bakiitelii', 74], ['old', 'mihajlo', 43]];
const nm = v => N.cleanName(String((v && v.name) || '')).toLowerCase(), sc = v => Math.floor((v && v.score) || 0), isRow = v => v && typeof v === 'object' && typeof v.score === 'number';
/* Probni prolaz: samo čita i vraća šta bi bilo uklonjeno */
function planClean(lb, now = Date.now()) {
  const src = { old: ['free', 'paid'], v2: ['v2/all', 'v2/week/' + N.bgWeek(now), 'v2/day/' + N.bgDay(now), 'v2/month/' + N.bgMonth(now)] }, at = p => p.split('/').reduce((o, k) => (o ? o[k] : undefined), lb) || {}, hit = [], miss = [];
  for (const [kind, name, score] of CLEAN) { let n = 0; for (const p of src[kind]) for (const [id, v] of Object.entries(at(p))) if (isRow(v) && nm(v) === name && sc(v) === score) { hit.push({ path: `leaderboard/${p}/${id}`, rule: name + ' ' + score, row: v }); n++; } if (!n) miss.push(name + ' ' + score); }
  return { hit, miss };
}
/* Cela lista se čita po granama; koren `leaderboard` se nikad ne dira odjednom */
const readLb = async store => { const [free, paid, v2] = await Promise.all(['free', 'paid', 'v2'].map(k => store.get('leaderboard/' + k))); return { free: free || {}, paid: paid || {}, v2: v2 || {} }; };
async function clean(store, log) {
  const before = await readLb(store), { hit, miss } = planClean(before), up = {}; hit.forEach((h, i) => { up['mp/archive/cleanup-6/' + i] = { path: h.path, row: h.row, t: Date.now() }; up[h.path] = null; }); log.info('cleanup-plan', { n: hit.length, paths: hit.map(h => h.path), miss });
  if (hit.length) await store.update(up); // sve odjednom ili ništa
  const left = []; for (const h of hit) if (await store.get(h.path)) left.push(h.path); const count = o => { let n = 0; const go = v => { if (isRow(v)) n++; else if (v && typeof v === 'object') Object.values(v).forEach(go); }; go(o); return n; }, a = count(before), b = count(await readLb(store)); if (left.length) throw new Error('nije uklonjeno: ' + left.join(', '));
  return { rules: CLEAN.length, removed: hit.length, rows: { before: a, after: b }, list: hit.map(h => ({ path: h.path, rule: h.rule })), miss };
}
/* Postojeća imena: najstariji vlasnik dobija rezervaciju; ostali zadržavaju ime i samo se popišu (ne preimenujemo nikoga) */
async function names(store, log) {
  const S = NM(store, log), L = [], pl = (await store.get('mp/players')) || {}, lb = await readLb(store), add = (u, n, r, t, s) => { n = N.cleanName(n); const k = S.key(n); if (k && !(S.isGuest(n) && n.toLowerCase() === 'trkač')) L.push({ u, n, k, r, t, s }); };
  for (const u in pl) add(u, pl[u].name, 0, pl[u].created || 9e15, 0); const v2 = lb.v2 || {}; for (const [u, v] of Object.entries(v2.all || {})) if (isRow(v)) add(NM_ID.test(u) ? 'L:' + u : u, v.name, NM_ID.test(u) ? 2 : 1, v.ts || 9e15, v.score); for (const p of ['free', 'paid']) for (const [u, v] of Object.entries(lb[p] || {})) if (isRow(v)) add('L:' + u, v.name, 2, 9e15, v.score);
  L.sort((a, b) => a.r - b.r || a.t - b.t || b.s - a.s || (a.u < b.u ? -1 : 1)); const own = new Map(), dup = {}, up = {}; for (const q of L) { const o = own.get(q.k); if (!o) { const has = await store.get('mp/uname/' + q.k); own.set(q.k, has ? { u: has.u, n: has.n } : q); if (!has) up['mp/uname/' + q.k] = { u: q.u, n: q.n, t: Date.now(), m: 1 }; } const w = own.get(q.k); if (w.u !== q.u) { (dup[q.k] = dup[q.k] || { name: w.n, owner: w.u, others: [] }); if (!dup[q.k].others.includes(q.u)) { dup[q.k].others.push(q.u); if (!q.u.startsWith('L:')) up['mp/unamedup/' + q.u + '/' + q.k] = q.n; } } }
  if (Object.keys(up).length) await store.update(up); const rep = { t: Date.now(), names: own.size, dups: Object.keys(dup).length, list: Object.values(dup) }; await store.set('mp/audit/usernames', rep); return { names: rep.names, dups: rep.dups };
}
const NM_ID = /^player_/;
const ALL = [['cleanup-6', clean], ['usernames-6', names]];
module.exports = async function migrate(store, log) { const out = {}; for (const [id, f] of ALL) { const p = 'mp/migrations/' + id, v = await store.get(p); if (v && v.st === 'done') continue; const r = await f(store, log); await store.set(p, { st: 'done', t: Date.now(), r }); log.info('migration', { id, r: JSON.stringify(r).slice(0, 900) }); out[id] = r; } return out; };
module.exports.planClean = planClean; module.exports.CLEAN = CLEAN;
