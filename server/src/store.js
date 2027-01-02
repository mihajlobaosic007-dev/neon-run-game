/* Čuvanje podataka. Dve izvedbe sa istim metodama: memorija (razvoj i testovi) i Firebase Realtime Database (Admin SDK).
   Sve ide ispod korena `mp/` i `leaderboard/` (rang liste za jednog igrača).
   VAŽNO za tx: funkcija sme da bude pozvana više puta (Firebase prvo proba sa null), pa mora da bude čista. */
'use strict';
const fs = require('fs');
const clone = v => (v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)));
const check = p => { if (!/^(mp|leaderboard)\/[^.#$[\]]+$/.test(p) || p.includes('//')) throw new Error('nedozvoljena putanja: ' + p); return p; };

/* Firebase odbija zapis sa poljem undefined, pa ga odbija i memorija */
const noUndef = (v, p) => { if (v && typeof v === 'object') for (const k in v) { if (v[k] === undefined) throw new Error('undefined u zapisu: ' + p + '/' + k); noUndef(v[k], p + '/' + k); } };

class MemoryStore {
  constructor(file) { this.d = {}; this.file = file; this.ops = { r: 0, w: 0 }; if (file && fs.existsSync(file)) this.d = JSON.parse(fs.readFileSync(file, 'utf8')); }
  _at(p, mk) { const k = check(p).split('/'); let n = this.d; for (const q of k.slice(0, -1)) { if (n[q] === undefined || n[q] === null) { if (!mk) return [null, '']; n[q] = {}; } n = n[q]; } return [n, k[k.length - 1]]; }
  _save() { this.ops.w++; if (this.file && !this.tm) this.tm = setTimeout(() => { this.tm = null; fs.writeFileSync(this.file, JSON.stringify(this.d)); }, 300); }
  async get(p) { this.ops.r++; const [n, k] = this._at(p); return n ? clone(n[k]) : null; }
  _put(p, v) { const [n, k] = this._at(p, true); if (v === null || v === undefined) delete n[k]; else n[k] = clone(v); }
  async set(p, v) { this._put(p, v); this._save(); }
  async update(o) { for (const p in o) { check(p); if (o[p] === undefined) throw new Error('undefined: ' + p); noUndef(o[p], p); } for (const p in o) this._put(p, o[p]); this._save(); }
  async tx(p, f) { await null; const z = f(null); this.ops.r++; const [n, k] = this._at(p), cur = n ? clone(n[k]) : null; if (z === undefined && cur !== null) return { ok: false, val: null }; /* isto kao Firebase: undefined na probni null prekida transakciju pre čitanja */ const v = f(cur); if (v !== undefined) noUndef(v, p); // čitanje i upis bez pauze = nedeljivo
    if (v === undefined) return { ok: false, val: cur }; this._put(p, v); this._save(); return { ok: true, val: clone(v) }; }
  async top(p, child, n) { this.ops.r++; const [q, k] = this._at(p), o = (q && q[k]) || {}; return Object.entries(o).map(([id, v]) => ({ id, ...clone(v) })).sort((a, b) => b[child] - a[child]).slice(0, n); }
}

class FirebaseStore {
  constructor(db) { this.db = db; }
  async get(p) { return (await this.db.ref(check(p)).get()).val(); }
  async set(p, v) { await this.db.ref(check(p)).set(v); }
  async update(o) { Object.keys(o).forEach(check); await this.db.ref().update(o); }
  async tx(p, f) { const r = await this.db.ref(check(p)).transaction(f, undefined, false); return { ok: r.committed, val: r.snapshot.val() }; }
  async top(p, child, n) { const s = await this.db.ref(check(p)).orderByChild(child).limitToLast(n).get(), l = []; s.forEach(c => { l.push({ id: c.key, ...c.val() }); }); return l.reverse(); }
}
module.exports = { MemoryStore, FirebaseStore };
