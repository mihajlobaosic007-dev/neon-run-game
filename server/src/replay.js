/* Ponavljanje trke jednog igrača iz zapisa komandi. Rezultat koji vredi je onaj koji ovde izađe, ne onaj koji pošalje igra. */
'use strict';
const { Sim, N } = require('./sim'), CODES = new Set([1, 2, 3, 4, 5, 8, 9, 10, 11]), MAX_TICKS = 30 * 60 * 120;
const ok = (L, from = 0) => { let t = from; for (let i = 0; i < L.length; i += 2) { if (!CODES.has(L[i + 1]) || L[i] < t) return false; t = L[i]; } return true; };
/* Početno stanje trke: dozvoljeno je samo ono što igra stvarno može da ima */
const cfgOf = c => {
  const id = v => typeof v === 'string' && !!N.mapById(v), ch = v => typeof v === 'string' && Object.prototype.hasOwnProperty.call(N.Challenge.DEF, v); if (!c || typeof c !== 'object' || c.m !== 'classic' || !Number.isInteger(c.s) || c.s < 0 || c.s > 4294967295 || !Number.isInteger(c.l) || c.l < 1 || c.l > 999 || !Array.isArray(c.r) || c.r.length > 14 || !c.r.every(id) || !Array.isArray(c.c) || c.c.length > 10 || !c.c.every(ch) || (c.t !== 0 && c.t !== 1) || c.p) return null;
  return { mode: 'classic', opt: { seed: c.s, tutorial: !!c.t, cfg: { level: c.l, maps: { recent: c.r.slice(), ch: c.c.slice() } } } };
};
/* Radi u malim delovima (`slice` ms), da mečevi uživo ne kasne */
async function replay(start, L, end, slice = () => 12) {
  const S = new Sim(start); try { for (let i = 0; i < L.length; i += 2) S.push(L[i], L[i + 1]); let t = Date.now(); while (S.tick < end && S.G.state !== 'over') { S.run(Math.min(end, S.tick + 60)); if (Date.now() - t >= slice()) { await new Promise(r => setTimeout(r, slice() > 8 ? 1 : 12)); t = Date.now(); } } return summary(S.G); } finally { S.free(); }
}
const summary = G => ({ score: Math.floor(G.run.score), dur: Math.floor(G.run.time), dist: Math.round(G.dist), coins: G.run.coins, cause: G.run.cause, over: G.state === 'over' || G.state === 'dying', tick: G.tick });
module.exports = { replay, summary, ok, cfgOf, CODES, MAX_TICKS };
