/* Zaštita: ograničenje učestalosti i stroga provera svake poruke */
'use strict';
class Bucket { constructor(cap, per) { this.cap = cap; this.per = per; this.m = new Map(); } // cap zahteva na `per` ms
  take(key, n = 1) { const t = Date.now(); let b = this.m.get(key); if (!b) this.m.set(key, (b = { v: this.cap, t })); b.v = Math.min(this.cap, b.v + (t - b.t) * this.cap / this.per); b.t = t; if (b.v < n) return false; b.v -= n; return true; }
  sweep() { const t = Date.now(); for (const [k, b] of this.m) if (t - b.t > this.per * 2) this.m.delete(k); } }
/* Šema: {polje: provera}. Nepoznata polja se odbijaju. */
const T = {
  str: (re, opt) => v => (v === undefined ? !!opt : typeof v === 'string' && re.test(v)), int: (a, b, opt) => v => (v === undefined ? !!opt : Number.isInteger(v) && v >= a && v <= b),
  bool: v => typeof v === 'boolean', one: (l, opt) => v => (v === undefined ? !!opt : l.includes(v)), any: () => true
};
const valid = (sch, o) => { if (o === undefined || o === null) o = {}; if (typeof o !== 'object' || Array.isArray(o)) return false; for (const k in o) if (!Object.prototype.hasOwnProperty.call(sch, k)) return false; for (const k in sch) if (!sch[k](o[k])) return false; return true; };
class Fail extends Error { constructor(code) { super(code); this.code = code; } } // očekivana greška: igrač dobija šifru, igra je prevodi
module.exports = { Bucket, T, valid, Fail };
