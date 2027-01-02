/* NEON RUN – core: matematika, RNG, događaji, datumi */
'use strict';
window.NR = window.NR || {};
(function (N) {
  N.VERSION = '6.0.0';

  /* ── Matematika koja na svakom uređaju daje ISTE bitove ──
     Math.sin/cos/exp se razlikuju na poslednjoj decimali između pregledača (Chrome, Safari, Node), pa bi server
     ponavljanjem trke dobio drugačiji rezultat. Sabiranje i množenje su svuda isti, zato simulacija koristi samo ovo. */
  const P2 = 1.5707963267948966, P2H = 1.5707963267341256, P2L = 6.077100506506192e-11, kS = r => { const z = r * r; return r + r * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))))); }, kC = r => { const z = r * r; return 1 - z * .5 + z * z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11))))); };
  const trig = (x, q) => { const k = Math.round(x / P2), r = x - k * P2H - k * P2L; switch (((k + q) % 4 + 4) % 4) { case 0: return kS(r); case 1: return kC(r); case 2: return -kS(r); default: return -kC(r); } };
  N.sin = x => trig(x, 0); N.cos = x => trig(x, 1);
  const TWO = new Float64Array(1025); TWO[0] = 1; for (let i = 1; i <= 1024; i++) TWO[i] = TWO[i - 1] * .5; // tačni stepeni 2^-i
  N.exp = x => { if (x < -700) return 0; if (x > 700) x = 700; const k = Math.round(x * 1.4426950408889634), r = x - k * 6.93147180369123816490e-1 - k * 1.90821492927058770002e-10; let t = 1; for (let i = 13; i > 0; i--) t = 1 + t * r / i; return k <= 0 ? t * TWO[-k] : t / TWO[k]; };

  N.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  N.lerp = (a, b, t) => a + (b - a) * t;
  N.damp = (a, b, k, dt) => a + (b - a) * (1 - N.exp(-k * dt)); // nezavisno od FPS-a
  N.smooth = t => { t = N.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  N.ease = t => { const u = 1 - N.clamp(t, 0, 1); return 1 - u * u * u; };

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
  /* Zapis komandi kao kratak tekst: razmak u koracima (osnova 36) + slovo komande. Isti oblik koriste igra i server. */
  N.packLog = (L, from = 0) => { let s = '', t = 0; for (let i = from; i < L.length; i += 2) { s += (L[i] - t).toString(36) + String.fromCharCode(64 + L[i + 1]); t = L[i]; } return s; };
  N.unpackLog = s => { if (typeof s !== 'string' || s.length > 60000 || !/^(?:[0-9a-z]{1,6}[A-Z])*$/.test(s)) return null; const L = [], re = /([0-9a-z]+)([A-Z])/g; let m, t = 0; while ((m = re.exec(s))) { t += parseInt(m[1], 36); L.push(t, m[2].charCodeAt(0) - 64); } return L; };
  N.utcDay = (t = N.now()) => Math.floor(t / 864e5);
  N.utcWeek = (t = N.now()) => Math.floor((t + 3 * 864e5) / 6048e5); // ponedeljak 00:00 UTC

  /* Beogradsko vreme (Europe/Belgrade): dnevni izazov i nedeljne i mesečne tabele menjaju se u ponoć po Beogradu.
     Letnje vreme: od poslednje nedelje u martu do poslednje nedelje u oktobru, prelaz u 01:00 UTC. */
  const lastSun = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0, 1)); return d.getTime() - d.getUTCDay() * 864e5; };
  const bgOff = t => { const y = new Date(t).getUTCFullYear(); return t >= lastSun(y, 2) && t < lastSun(y, 9) ? 72e5 : 36e5; }, bg = t => t + bgOff(t);
  const unbg = l => { const a = l - 36e5; return bgOff(l - 72e5) === 72e5 && bgOff(a) === 72e5 ? l - 72e5 : a; }; // mesno vreme -> trenutak
  N.bgDay = (t = N.now()) => Math.floor(bg(t) / 864e5); N.bgDayStart = d => unbg(d * 864e5);
  N.bgWeek = (t = N.now()) => Math.floor((bg(t) + 3 * 864e5) / 6048e5);
  N.bgMonth = (t = N.now()) => { const d = new Date(bg(t)); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1); };
  N.bgMonthEnd = (t = N.now()) => { const d = new Date(bg(t)); return unbg(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)); };

  /* Boje: '#rrggbb' -> [r,g,b] 0..1 (keširano) */
  const cc = {};
  N.rgb = h => cc[h] || (cc[h] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255));
})(window.NR);
