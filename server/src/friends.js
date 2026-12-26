/* Prijatelji: jedan zapis po paru (ključ su oba uid-a po abecedi), pa duplo prijateljstvo ne može da nastane */
'use strict';
const { Fail } = require('./guard'), MAX = 100;
module.exports = function friends(store, players) {
  const F = {}, key = (a, b) => (a < b ? a + '~' + b : b + '~' + a), edge = (a, b) => 'mp/edges/' + key(a, b);
  const idx = (a, b, v) => store.update({ [`mp/friendIdx/${a}/${b}`]: v, [`mp/friendIdx/${b}/${a}`]: v });
  F.ids = async u => Object.keys((await store.get('mp/friendIdx/' + u)) || {});
  F.are = async (a, b) => { const e = await store.get(edge(a, b)); return !!e && e.s === 'ok'; };
  F.request = async (a, b) => {
    if (a === b) throw new Fail('self'); if ((await F.ids(a)).length >= MAX) throw new Fail('limit'); if ((await F.ids(b)).length >= MAX) throw new Fail('limitother');
    let st; const r = await store.tx(edge(a, b), v => { if (!v) { st = 'sent'; return { s: 'wait', by: a, t: Date.now() }; } if (v.s === 'ok') { st = 'already'; return undefined; } if (v.by === a) { st = 'pending'; return undefined; } st = 'ok'; return Object.assign(v, { s: 'ok', t: Date.now() }); }); // oba su poslala zahtev = prihvaćeno
    if (!r.ok) throw new Fail(st); await idx(a, b, true); return st;
  };
  F.accept = async (a, b) => { let ok = false; await store.tx(edge(a, b), v => { ok = false; if (!v) return v; if (v.s !== 'wait' || v.by === a) return undefined; ok = true; return Object.assign(v, { s: 'ok', t: Date.now() }); }); if (!ok) throw new Fail('norequest'); };
  F.remove = async (a, b) => { let had = false; await store.tx(edge(a, b), v => { had = !!v; return null; }); if (!had) throw new Fail('nofriend'); await idx(a, b, null); };
  F.list = async (u, online) => { const l = await Promise.all((await F.ids(u)).map(async b => { const [e, p] = await Promise.all([store.get(edge(u, b)), players.get(b)]); if (!e || !p) return null; const o = e.s === 'ok' ? online(b) : ''; return Object.assign(players.pub(p), { st: e.s === 'ok' ? 'ok' : e.by === u ? 'out' : 'in', on: o }); })); return l.filter(Boolean).sort((a, b) => (b.st === 'in') - (a.st === 'in') || (b.on ? 1 : 0) - (a.on ? 1 : 0) || a.name.localeCompare(b.name)); };
  return F;
};
