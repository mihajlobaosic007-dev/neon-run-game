/* Privatne sobe. Kod ima 6 znakova iz 31 (oko 890 miliona), a pokušaji ulaska su ograničeni po igraču i po adresi.
   Kod samo pokazuje na sobu; ko je igrač uvek određuje prijava. */
'use strict';
const crypto = require('crypto'), { N } = require('./sim'), { Fail } = require('./guard'), M = N.MP, ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
class Rooms {
  constructor(o) { this.r = new Map(); this.of = new Map(); this.send = o.send; this.start = o.start; this.cfg = o.cfg; }
  code() { for (;;) { const c = Array.from({ length: 6 }, () => ABC[crypto.randomInt(ABC.length)]).join(''); if (!this.r.has(c)) return c; } }
  view(R) { return { code: R.code, mode: R.mode, max: M.MODES[R.mode].max, busy: !!R.match, exp: R.exp, map: R.map, players: R.p.map(q => ({ pid: q.pid, name: q.name, skin: q.skin, level: q.level, tier: q.tier, ready: q.ready || q.uid === R.host, host: q.uid === R.host, on: q.on })) }; }
  push(R) { const v = this.view(R); for (const q of R.p) this.send(q.uid, 'room', v); }
  touch(R) { R.exp = Date.now() + this.cfg.roomMs; }
  get(uid) { return this.r.get(this.of.get(uid)); }
  need(uid) { const R = this.get(uid); if (!R) throw new Fail('noroom'); return R; }
  create(me, mode) { if (this.of.has(me.uid)) throw new Fail('busy'); const R = { code: this.code(), mode, host: me.uid, p: [Object.assign({ ready: true, on: true }, me)], match: null, map: '', exp: 0 }; this.r.set(R.code, R); this.of.set(me.uid, R.code); this.touch(R); this.push(R); return this.view(R); }
  join(me, code) { const R = this.r.get(code); if (!R) throw new Fail('badcode'); if (this.of.get(me.uid) === code) return this.view(R); if (this.of.has(me.uid)) throw new Fail('busy'); if (R.match) throw new Fail('roomplaying'); if (R.p.length >= M.MODES[R.mode].max) throw new Fail('roomfull'); R.p.push(Object.assign({ ready: false, on: true }, me)); this.of.set(me.uid, code); this.touch(R); this.push(R); return this.view(R); }
  leave(uid, why) { const R = this.get(uid); if (!R) return false; this.of.delete(uid); R.p = R.p.filter(q => q.uid !== uid); if (why) this.send(uid, 'room:gone', { why }); if (!R.p.length) this.r.delete(R.code); else { if (R.host === uid) { R.host = R.p[0].uid; } this.push(R); } return true; }
  ready(uid, v, loadout) { const R = this.need(uid), q = R.p.find(z => z.uid === uid); q.ready = v; if (loadout) q.loadout = loadout; this.touch(R); this.push(R); }
  own(uid) { const R = this.need(uid); if (R.host !== uid) throw new Fail('nothost'); if (R.match) throw new Fail('roomplaying'); return R; }
  mode(uid, m, map) { const R = this.own(uid); if (m) { if (R.p.length > M.MODES[m].max) throw new Fail('toomany'); R.mode = m; } if (map !== undefined) R.map = map; R.p.forEach(q => { q.ready = false; }); this.touch(R); this.push(R); }
  kick(uid, pid) { const R = this.own(uid), q = R.p.find(z => z.pid === pid && z.uid !== uid); if (!q) throw new Fail('noplayer'); this.leave(q.uid, 'kick'); }
  begin(uid) { const R = this.own(uid); if (R.p.length < M.MODES[R.mode].min) throw new Fail('few'); if (!R.p.every(q => (q.ready || q.uid === R.host) && q.on)) throw new Fail('notready'); this.touch(R); R.match = this.start(R); this.push(R); }
  matchDone(R) { R.match = null; R.p.forEach(q => { q.ready = false; }); this.touch(R); this.push(R); }
  net(uid, on) { const R = this.get(uid); if (!R) return; const q = R.p.find(z => z.uid === uid); if (q.on === on) return; q.on = on; q.offAt = Date.now(); if (!on) q.ready = false; this.push(R); }
  sweep(now = Date.now()) { for (const R of [...this.r.values()]) { if (R.match) continue; for (const q of R.p.slice()) if (!q.on && now - q.offAt > 30000) this.leave(q.uid); if (this.r.has(R.code) && now > R.exp) for (const q of R.p.slice()) this.leave(q.uid, 'expired'); } }
}
module.exports = { Rooms };
