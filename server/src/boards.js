/* Rang liste za jednog igrača (`leaderboard/v2/…`). Piše ih SAMO server, posle ponovljene simulacije; igra ih samo čita.
   Periodi se računaju po beogradskom vremenu i po satu servera: dan i nedelja su redni brojevi, mesec je 'GGGG-MM'. */
'use strict';
const { N } = require('./sim'), ROOT = 'leaderboard/v2/', GRACE = 6e5;
module.exports = function boards(store, log, notify = () => {}) {
  const B = { ROOT }, last = new Map(); // poslednje ime po igraču, da se promena imena vidi i na listama
  B.keys = t => ({ all: 'all', week: 'week/' + N.bgWeek(t), day: 'day/' + N.bgDay(t), month: 'month/' + N.bgMonth(t) });
  const per = k => { const p = k.split('/')[1]; return p === undefined ? 0 : /^\d+$/.test(p) ? +p : p; };
  /* Jedan igrač = jedan red, sa najboljim rezultatom. Isti rezultat ne menja red, pa je ispred onaj ko ga je postigao ranije. */
  B.put = async (k, uid, name, score, dur, t = Date.now()) => { const r = await store.tx(ROOT + k + '/' + uid, v => (v && v.score >= score ? undefined : { name, score, dur, per: per(k), ts: t })); if (r.ok) notify(k.split('/')[0]); return r.ok; };
  /* Trka završena `at` (po tvrdnji igre), stigla `now`. U dan, nedelju i mesec ulazi samo ako je i završena i stigla u tom periodu; 10 min je za sporu vezu na prelazu. */
  B.run = async (uid, name, score, dur, at, now = Date.now()) => {
    const a = Number.isFinite(at) ? Math.min(at, now) : now, A = B.keys(a), C = B.keys(now), up = {}, out = []; for (const k of Object.keys(C)) if (A[k] === C[k] || now - a < GRACE) up[k] = A[k];
    for (const k of Object.keys(up)) if (await B.put(up[k], uid, name, score, dur, now)) out.push(k); return out;
  };
  B.rename = async (uid, name) => { const ks = [...Object.values(B.keys(Date.now())), 'daily/' + N.bgDay()], up = {}; await Promise.all(ks.map(async k => { const v = await store.get(ROOT + k + '/' + uid); if (v && v.name !== name) up[ROOT + k + '/' + uid + '/name'] = name; })); if (Object.keys(up).length) { await store.update(up); for (const p in up) notify(p.slice(ROOT.length).split('/')[0]); } };
  return B;
};
