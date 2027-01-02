/* NEON RUN – čuvanje: verzije, provera, rezervna kopija, migracija sa starog `neonSave` */
'use strict';
(function (N) {
  const KEY = 'neonRunSave', BAK = 'neonRunSave_bak', BAD = 'neonRunSave_corrupt', OLD = 'neonSave';
  const VERSION = 2;
  N.SAVE_KEY = KEY;

  const STATS = ['runs', 'time', 'dist', 'coins', 'dodged', 'jumps', 'slides', 'dashes', 'near', 'perfects', 'powers', 'bosses', 'bossSeen', 'events', 'bestClean', 'bestCombo', 'topSpeed', 'totalScore', 'dailyDone', 'weeklyDone', 'logins', 'dailyRuns', 'challenges', 'finishes'];

  function fresh() {
    const s = {
      v: VERSION, created: N.now(), playerId: 'player_' + Math.random().toString(36).slice(2, 11), name: '',
      coins: 0, lifeCoins: 0, xp: 0, level: 1, best: 0,
      skins: ['classic'], skin: 'classic', trails: ['auto'], trail: 'auto', seen: ['classic'],
      ach: {}, daily: null, weekly: null,
      login: { last: '', day: 0, streak: 0, bestStreak: 0 },
      worlds: [], maps: { recent: [], ch: [], seen: [], best: {} }, modes: {}, flags: {}, pending: null, migrated: null,
      lb: { sent: {}, queue: {} },
      stats: {},
      settings: { master: .8, music: .55, sfx: .8, mute: false, vibrate: true, quality: 'auto', controls: 'swipe', side: 'right', sens: 1, reduced: false, perf: false, ghost: true }
    };
    STATS.forEach(k => { s.stats[k] = 0; });
    Object.keys(N.MODES).forEach(m => { s.modes[m] = { runs: 0, best: 0, score: 0, day: 0 }; });
    return s;
  }

  const num = (v, d, a = 0, b = 1e12) => (typeof v === 'number' && isFinite(v) ? N.clamp(v, a, b) : d);
  const int = (v, d, a, b) => Math.floor(num(v, d, a, b));
  const str = (v, d, n = 40) => (typeof v === 'string' ? v.slice(0, n) : d);
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const list = (v, ok) => (Array.isArray(v) ? [...new Set(v.filter(ok))] : []);
  N.cleanName = v => String(v || '').normalize('NFC').replace(/[^\p{L}\p{N}_\- ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();

  /* Svako polje prolazi proveru; neispravno dobija podrazumevanu vrednost, ispravno ostaje. */
  function sanitize(raw) {
    const r = obj(raw), s = fresh();
    s.created = int(r.created, s.created);
    s.playerId = /^player_[a-z0-9]{4,20}$/.test(r.playerId) ? r.playerId : s.playerId;
    s.name = N.cleanName(str(r.name, '')); if (r.np === true) s.np = true; // ime čeka potvrdu servera
    s.coins = int(r.coins, 0); s.lifeCoins = Math.max(int(r.lifeCoins, 0), s.coins);
    s.level = int(r.level, 1, 1, 999); s.xp = int(r.xp, 0); s.best = int(r.best, 0);
    const skinOk = id => N.SKINS.some(k => k.id === id), trOk = id => N.TRAILS.some(k => k.id === id);
    s.skins = [...new Set(['classic', ...list(r.skins, skinOk)])];
    s.skin = s.skins.includes(r.skin) ? r.skin : 'classic';
    s.trails = [...new Set(['auto', ...list(r.trails, trOk)])];
    s.trail = s.trails.includes(r.trail) ? r.trail : 'auto';
    s.seen = [...new Set(['classic', ...list(r.seen, skinOk)])];
    N.ACH.forEach(a => { const t = int(obj(r.ach)[a.id], 0, 0, a.t.length); if (t) s.ach[a.id] = t; });
    const missions = (m, pool) => {
      m = obj(m); if (typeof m.key !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(m.key) || !Array.isArray(m.list)) return null;
      const l = m.list.map(obj).filter(x => pool.some(p => p.id === x.id)).map(x => {
        const target = int(x.target, 1, 1); const prog = num(x.prog, 0, 0, target);
        return { id: x.id, target, prog, done: prog >= target, claimed: x.claimed === true && prog >= target };
      });
      return l.length ? { key: m.key, list: l, rolls: int(m.rolls, 0, 0, 99), bonus: m.bonus === true } : null;
    };
    s.daily = missions(r.daily, N.DAILY); s.weekly = missions(r.weekly, N.WEEKLY);
    const L = obj(r.login);
    s.login = { last: /^\d{4}-\d\d-\d\d$/.test(L.last) ? L.last : '', day: int(L.day, 0, 0, 6), streak: int(L.streak, 0), bestStreak: int(L.bestStreak, 0) };
    s.worlds = list(r.worlds, id => N.WORLDS.some(w => w.id === id));
    const mp = obj(r.maps), mapOk = id => typeof id === 'string' && !!N.mapById(id); // novo u 3.0; stari zapisi dobijaju prazno
    s.maps.recent = (Array.isArray(mp.recent) ? mp.recent.filter(mapOk) : []).slice(-14); s.maps.ch = (Array.isArray(mp.ch) ? mp.ch.filter(c => typeof c === 'string' && c.length < 12) : []).slice(-10); s.maps.seen = list(mp.seen, mapOk); Object.keys(obj(mp.best)).filter(mapOk).forEach(k => { s.maps.best[k] = int(mp.best[k], 0); });
    Object.keys(s.modes).forEach(m => { const q = obj(obj(r.modes)[m]); s.modes[m] = { runs: int(q.runs, 0), best: int(q.best, 0), score: int(q.score, 0), day: int(q.day, 0) }; });
    Object.keys(obj(r.flags)).slice(0, 40).forEach(k => { if (r.flags[k] === true) s.flags[k] = true; });
    STATS.forEach(k => { s.stats[k] = num(obj(r.stats)[k], 0); });
    const q = obj(r.settings), d = s.settings;
    ['master', 'music', 'sfx'].forEach(k => { d[k] = num(q[k], d[k], 0, 1); });
    d.sens = num(q.sens, 1, .5, 2);
    ['mute', 'vibrate', 'reduced', 'perf', 'ghost'].forEach(k => { if (typeof q[k] === 'boolean') d[k] = q[k]; });
    if (['auto', 'low', 'medium', 'high'].includes(q.quality)) d.quality = q.quality;
    if (['swipe', 'buttons'].includes(q.controls)) d.controls = q.controls;
    if (['left', 'right'].includes(q.side)) d.side = q.side;
    if (r.pending && typeof r.pending === 'object') s.pending = { coins: int(r.pending.coins, 0, 0, 1e5), xp: int(r.pending.xp, 0, 0, 1e5) };
    const lb = obj(r.lb);
    ['sent', 'queue'].forEach(k => Object.entries(obj(lb[k])).slice(-12).forEach(([p, v]) => { if (/^[a-z]+\/[a-z0-9/]+$/.test(p)) s.lb[k][p] = k === 'sent' ? int(v, 0) : { score: int(obj(v).score, 0), dur: int(obj(v).dur, 0) }; }));
    if (r.mp) s.mp = { a: str(r.mp.a, 'emp', 10), b: str(r.mp.b, 'shield', 10) }; // sposobnosti za Arenu
    if (r.sync && typeof r.sync === 'object' && r.sync.dev && typeof r.sync.dev === 'object') s.sync = r.sync; // spajanje sa nalogom (js/cloud.js)
    s.migrated = r.migrated ? str(r.migrated, null) : null;
    return s;
  }

  /* Stara verzija je novčić računala kao 0.00001 € – vraćamo ih u cele novčiće, 1 za 1. */
  function migrateOld(o) {
    o = obj(o);
    const s = fresh(), map = { default: 'classic', ninja: 'ninja', cyber: 'cyber', holo: 'holo', fire: 'inferno', ghost: 'phantom' };
    s.playerId = /^player_[a-z0-9]{4,20}$/.test(o.playerId) ? o.playerId : s.playerId;
    s.name = N.cleanName(o.playerName);
    s.best = int(o.bestScore, 0);
    s.modes.classic.best = s.modes.classic.score = s.best;
    s.stats.runs = s.modes.classic.runs = int(o.totalRuns, 0);
    s.coins = s.lifeCoins = s.stats.coins = Math.round(num(o.totalCoins, 0, 0, 1e4) * 1e5);
    list(o.ownedSkins, id => map[id]).forEach(id => { if (!s.skins.includes(map[id])) s.skins.push(map[id]); });
    if (map[o.selectedSkin] && s.skins.includes(map[o.selectedSkin])) s.skin = map[o.selectedSkin];
    s.seen = s.skins.slice();
    s.migrated = 'neonSave';
    return s;
  }

  const prefKey = s => JSON.stringify([s.name, s.skin, s.trail, s.settings]);
  const sum = str => N.hashStr('nr2|' + str).toString(36);
  const pack = s => { const d = JSON.stringify(s); return JSON.stringify({ d, h: sum(d) }); };
  function unpack(raw) { // -> {data, ok}
    const o = JSON.parse(raw);
    if (typeof o.d !== 'string') throw new Error('nepoznat format');
    return { data: JSON.parse(o.d), ok: o.h === sum(o.d) };
  }
  const read = k => { try { return localStorage.getItem(k); } catch (e) { console.warn('[save] čitanje nije dostupno:', e.message); return null; } };

  let dead = false; // posle brisanja podataka više ne upisujemo do osvežavanja
  N.Save = {
    status: 'new', data: null, fresh, sanitize, migrateOld,
    load() {
      const main = read(KEY), bak = read(BAK), old = read(OLD);
      let loose = null;
      for (const [raw, st] of [[main, 'ok'], [bak, 'backup']]) {
        if (!raw) continue;
        try {
          const u = unpack(raw);
          if (u.ok) { this.data = sanitize(u.data); this.status = st; break; }
          loose = loose || u.data;
        } catch (e) { console.warn('[save] oštećen zapis (' + st + '):', e.message); }
      }
      if (main && this.status !== 'ok') { try { localStorage.setItem(BAD, main); } catch (e) { console.warn('[save]', e.message); } }
      if (!this.data && loose) { this.data = sanitize(loose); this.status = 'repaired'; }
      if (!this.data && old) {
        try { this.data = migrateOld(JSON.parse(old)); this.status = 'migrated'; } catch (e) { console.warn('[save] stari zapis nije čitljiv:', e.message); }
      }
      if (!this.data) { this.data = fresh(); this.status = main ? 'reset' : 'new'; }
      if (this.status === 'ok') { try { localStorage.setItem(BAK, main); } catch (e) { console.warn('[save]', e.message); } }
      this.write();
      return this.data;
    },
    mark() { this.pk = prefKey(this.data); },
    write() {
      if (dead) return false; const k = prefKey(this.data); if (this.pk !== undefined && this.pk !== k) { this.data.sync = this.data.sync || { dev: {} }; this.data.sync.pt = N.now(); } this.pk = k; // kad je igrač poslednji put menjao izgled ili podešavanja
      try { localStorage.setItem(KEY, pack(this.data)); return true; } catch (e) {
        console.warn('[save] upis nije uspeo:', e.message); N.emit('saveError', e); return false;
      }
    },
    /* Druga kartica je upisala noviji napredak – preuzmi ga da se ništa ne pregazi */
    adopt(raw) { try { const u = unpack(raw); if (u.ok) { this.data = sanitize(u.data); return true; } } catch (e) { console.warn('[save] sinhronizacija:', e.message); } return false; },
    wipe() { dead = true; [KEY, BAK, BAD, OLD, 'neonGhost', 'neonGhost2', 'neonRunSave_precloud'].forEach(k => localStorage.removeItem(k)); }
  };
})(window.NR);
