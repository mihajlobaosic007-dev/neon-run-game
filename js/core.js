/* NEON RUN – core: matematika, RNG, događaji, datumi */
'use strict';
window.NR = window.NR || {};
(function (N) {
  N.VERSION = '5.0.0';

  N.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  N.lerp = (a, b, t) => a + (b - a) * t;
  N.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)); // nezavisno od FPS-a
  N.smooth = t => { t = N.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  N.ease = t => 1 - Math.pow(1 - N.clamp(t, 0, 1), 3);

  /* Seedovan generator (mulberry32) – isti seed = ista staza */
  N.Rng = class {
    constructor(seed) { this.s = seed >>> 0; }
    next() {
      let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return Math.floor(this.range(a, b + 1)); } // uključivo
    chance(p) { return this.next() < p; }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
    weighted(items, w) {
      let sum = 0;
      for (const it of items) sum += w(it);
      let r = this.next() * sum;
      for (const it of items) { r -= w(it); if (r <= 0) return it; }
      return items[items.length - 1];
    }
    shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
  };
  N.hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* Mali event bus */
  const subs = {};
  N.on = (e, f) => { (subs[e] = subs[e] || []).push(f); };
  N.quiet = false; // brzo ponavljanje meča posle prekida: bez zvuka i efekata
  N.emit = (e, a, b, c) => { if (N.quiet) return; const l = subs[e]; if (l) for (let i = 0; i < l.length; i++) l[i](a, b, c); };

  /* Formatiranje */
  N.fmt = n => String(Math.floor(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  N.fmtTime = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); const p = x => String(x).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`; };
  N.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  N.plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };

  /* Datumi – lokalni za misije/nagrade, UTC za rang liste i dnevni izazov */
  N.now = () => Date.now();
  const p2 = x => String(x).padStart(2, '0');
  N.dayKey = (t = N.now()) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  N.weekKey = (t = N.now()) => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return N.dayKey(d.getTime()); };
  N.dayDiff = (a, b) => { const f = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }; return f(b) - f(a); };
  N.secToMidnight = () => { const d = new Date(N.now()); d.setHours(24, 0, 0, 0); return (d.getTime() - N.now()) / 1000; };
  N.secToMonday = () => { const d = new Date(N.now()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 7 - ((d.getDay() + 6) % 7)); return (d.getTime() - N.now()) / 1000; };
  N.utcDay = (t = N.now()) => Math.floor(t / 864e5);
  N.utcWeek = (t = N.now()) => Math.floor((t + 3 * 864e5) / 6048e5); // ponedeljak 00:00 UTC

  /* Boje: '#rrggbb' -> [r,g,b] 0..1 (keširano) */
  const cc = {};
  N.rgb = h => cc[h] || (cc[h] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255));
})(window.NR);
