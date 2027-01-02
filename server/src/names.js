/* Jedinstvena imena. Jedno ime = jedan zapis `mp/uname/<ključ>` = {u, n, t}; rezerviše se transakcijom, pa od dva istovremena zahteva prolazi tačno jedan.
   Rezervacija je trajna: kad igrač promeni ime, staro ostaje njegovo i niko drugi ne može da ga uzme. */
'use strict';
const { N } = require('./sim'), { Fail } = require('./guard');
/* Isti ključ za „Ana“, „ANA“, „ ana “ i znakove koji izgledaju isto samo zbog načina zapisa (NFKC) */
const key = n => N.cleanName(n).normalize('NFKC').toLowerCase().replace(/[.#$[\]/\u0000-\u001f\u007f\u0307]/g, '').replace(/\s+/g, ' ').trim();
const GUEST = /^trka[cč]/, MAX = 20, OLD = /^player_[a-z0-9]{4,20}$/, guest = pid => 'Trkač-' + String(pid || '').slice(-4);
module.exports = function names(store, log) {
  const S = { key, guest, isGuest: n => GUEST.test(key(n)), OLD, MAX }, path = k => 'mp/uname/' + k;
  /* Čije je ime? '' = slobodno, 'me' = moje, 'taken' = tuđe, 'bad' = ne može */
  S.look = async (uid, name, old) => { const k = key(name); if (!k) return 'bad'; if (GUEST.test(k)) { const v = await store.get(path(k)); return v && v.u === uid ? 'me' : 'taken'; } const v = await store.get(path(k)); return !v ? '' : v.u === uid || (old && v.u === 'L:' + old) ? 'me' : 'taken'; };
  /* Rezerviši. Vraća {k, n}; baca Fail('taken' | 'badname' | 'manynames'). `have`: koliko imena igrač već ima */
  S.take = async (uid, name, { old, have = 0 } = {}) => {
    const n = N.cleanName(name), k = key(n); if (!k) throw new Fail('badname'); const st = await S.look(uid, n, old); if (st === 'taken') throw new Fail('taken'); if (st !== 'me' && have >= MAX) throw new Fail('manynames');
    const lid = old && OLD.test(old) ? 'L:' + old : null, r = await store.tx(path(k), v => (v === null || v === undefined ? { u: uid, n, t: Date.now() } : v.u === uid ? Object.assign(v, { n }) : lid && v.u === lid ? Object.assign(v, { u: uid, n, from: lid }) : undefined));
    if (!r.ok || !r.val || r.val.u !== uid) throw new Fail('taken'); return { k, n, fresh: st !== 'me' };
  };
  return S;
};
