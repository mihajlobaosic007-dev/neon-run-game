/* Redovi za čekanje. Igrač je najviše u jednom. Pravilo uparivanja je izdvojeno u `fit`, pa se lako menja.
   Rang trka: dozvoljena razlika u rangu kreće od 120 i raste 30 poena u sekundi; posle 15 s prihvata svakoga. */
'use strict';
const Q = { race: { min: 2, max: 2, wait: 0, ranked: true, mode: 'race' }, quick: { min: 2, max: 2, wait: 0, ranked: false, mode: 'race' }, arena: { min: 2, max: 6, wait: 8000, ranked: true, mode: 'arena' }, coop: { min: 2, max: 4, wait: 6000, ranked: false, mode: 'coop' } };
class Matchmaker {
  constructor(make) { this.make = make; this.q = {}; for (const k in Q) this.q[k] = []; this.at = new Map(); }
  add(k, e) { if (this.at.has(e.uid)) return false; this.q[k].push(Object.assign(e, { t: Date.now() })); this.at.set(e.uid, k); return true; }
  remove(uid) { const k = this.at.get(uid); if (!k) return false; this.at.delete(uid); this.q[k] = this.q[k].filter(e => e.uid !== uid); return true; }
  size(k) { return this.q[k].length; }
  fit(k, a, b, now) { if (k !== 'race') return true; const w = Math.max(now - a.t, now - b.t) / 1000; return w > 15 || Math.abs(a.r - b.r) <= 120 + 30 * w; }
  tick(now = Date.now()) {
    for (const k in Q) {
      const c = Q[k], L = this.q[k];
      if (c.max === 2) { for (let i = 0; i < L.length; i++) { let best = -1, bd = 1e9; for (let j = i + 1; j < L.length; j++) { const d = Math.abs(L[i].r - L[j].r); if (d < bd && this.fit(k, L[i], L[j], now)) { bd = d; best = j; } } if (best > 0) { const g = [L[i], L[best]]; L.splice(best, 1); L.splice(i, 1); i--; this.pop(g, c); } } }
      else while (L.length >= c.min && (L.length >= c.max || now - L[0].t >= c.wait)) this.pop(L.splice(0, c.max), c);
    }
  }
  pop(g, c) { g.forEach(e => this.at.delete(e.uid)); this.make(g, c); }
}
module.exports = { Matchmaker, QUEUES: Q };
