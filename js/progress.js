/* NEON RUN – ekonomija, XP, misije, dostignuća, otključavanje, dnevne nagrade, obračun trke */
'use strict';
(function (N) {
  const D = () => N.Save.data;
  const P = N.Progress = {};

  /* ── Novčići i XP: jedino mesto gde se menja stanje ── */
  P.addCoins = n => { n = Math.max(0, Math.round(n)); D().coins += n; D().lifeCoins += n; return n; };
  P.spend = n => { if (!(n >= 0) || D().coins < n) return false; D().coins -= n; return true; };
  P.addXP = n => {
    const s = D(), ups = [];
    s.xp += Math.max(0, Math.round(n));
    while (s.xp >= N.xpNeed(s.level) && s.level < 999) {
      s.xp -= N.xpNeed(s.level); s.level++;
      ups.push({ level: s.level, coins: P.addCoins(N.levelCoins(s.level)) });
    }
    return ups;
  };

  /* ── Izvedene statistike ── */
  P.stat = k => {
    const s = D();
    switch (k) {
      case 'lifeCoins': return s.lifeCoins;
      case 'level': return s.level;
      case 'worlds': return s.worlds.length;
      case 'mapsSeen': return s.maps.seen.length;
      case 'skinsOwned': return s.skins.length;
      case 'modesPlayed': return Object.values(s.modes).filter(m => m.runs > 0).length;
      case 'achTiers': return Object.values(s.ach).reduce((a, b) => a + b, 0);
      default: return s.stats[k] || 0;
    }
  };

  /* ── Skinovi ── */
  P.owned = id => D().skins.includes(id);
  P.unlockInfo = sk => {
    const u = sk.unlock, s = D();
    switch (u.t) {
      case 'free': return { text: 'Početni skin', cur: 1, max: 1 };
      case 'level': return { text: `Dostigni nivo ${u.n}`, cur: s.level, max: u.n };
      case 'price': return { text: `${N.fmt(u.n)} novčića`, cur: s.coins, max: u.n, price: u.n };
      case 'best': return { text: `Rekord od ${N.fmt(u.n)} u Classic modu`, cur: s.best, max: u.n };
      case 'ach': { const a = N.ACH.find(x => x.id === u.id); return { text: `Dostignuće „${a.name}“ – stepen ${u.n}`, cur: Math.min(P.stat(a.s), a.t[u.n - 1]), max: a.t[u.n - 1] }; }
      default: return { text: u.d, cur: P.stat(u.s), max: u.n };
    }
  };
  P.checkSkins = () => {
    const got = [];
    for (const sk of N.SKINS) {
      if (P.owned(sk.id) || sk.unlock.t === 'price') continue;
      const i = P.unlockInfo(sk);
      if (i.cur >= i.max) { D().skins.push(sk.id); got.push(sk); }
    }
    return got;
  };
  P.buySkin = id => {
    const sk = N.skinById(id);
    if (sk.id !== id || P.owned(id) || sk.unlock.t !== 'price' || !P.spend(sk.unlock.n)) return false;
    D().skins.push(id); D().skin = id; if (!D().seen.includes(id)) D().seen.push(id);
    P.lastUnlocks = P.checkAll(); N.Save.write(); return true;
  };
  P.equipSkin = id => { if (!P.owned(id)) return false; D().skin = id; if (!D().seen.includes(id)) D().seen.push(id); N.Save.write(); return true; };
  P.buyTrail = id => {
    const t = N.TRAILS.find(x => x.id === id);
    if (!t || D().trails.includes(id) || !P.spend(t.price)) return false;
    D().trails.push(id); D().trail = id; N.Save.write(); return true;
  };
  P.equipTrail = id => { if (!D().trails.includes(id)) return false; D().trail = id; N.Save.write(); return true; };

  /* ── Dostignuća ── */
  P.checkAch = () => {
    const got = [], ups = [];
    for (const a of N.ACH) {
      let tier = D().ach[a.id] || 0;
      while (tier < a.t.length && P.stat(a.s) >= a.t[tier]) {
        const r = N.ACH_REWARD[tier]; tier++; D().ach[a.id] = tier;
        P.addCoins(r.coins); ups.push(...P.addXP(r.xp));
        got.push({ a, tier, coins: r.coins, xp: r.xp });
      }
    }
    return { got, ups };
  };
  // Dostignuće može dati nivo, nivo skin, a skin novo dostignuće – vrti dok ima promena
  P.checkAll = () => {
    const out = { ach: [], ups: [], skins: [] };
    for (let i = 0; i < 20; i++) {
      const a = P.checkAch(), k = P.checkSkins();
      out.ach.push(...a.got); out.ups.push(...a.ups); out.skins.push(...k);
      if (!a.got.length && !k.length) break;
    }
    return out;
  };

  /* ── Misije ── */
  const tier = () => (D().level < 6 ? 0 : D().level < 18 ? 1 : 2);
  const make = (tpl, t) => ({ id: tpl.id, target: tpl.t[t], prog: 0, done: false, claimed: false });
  function build(pool, key, n, salt) {
    const r = new N.Rng(N.hashStr(salt + key));
    return { key, list: r.shuffle(pool.slice()).slice(0, n).map(m => make(m, tier())), rolls: 0, bonus: false };
  }
  P.tpl = m => N.DAILY.find(x => x.id === m.id) || N.WEEKLY.find(x => x.id === m.id);
  P.refreshMissions = () => {
    const s = D(), today = N.dayKey(), week = N.weekKey(); let changed = false, late = 0;
    const roll = (cur, key, pool, n, rew, stat, salt) => {
      if (cur && cur.key === key) return cur;
      // sat vraćen unazad ne sme da obriše tekuće misije
      if (cur && N.dayDiff(key, cur.key) > 0 && N.dayDiff(key, cur.key) < 40) return cur;
      if (cur) cur.list.forEach(m => { if (m.done && !m.claimed) { late += P.addCoins(rew.coins); P.addXP(rew.xp); s.stats[stat]++; } });
      changed = true; return build(pool, key, n, salt);
    };
    s.daily = roll(s.daily, today, N.DAILY, 3, N.DAILY_REWARD, 'dailyDone', 'd');
    s.weekly = roll(s.weekly, week, N.WEEKLY, 3, N.WEEKLY_REWARD, 'weeklyDone', 'w');
    if (changed) { if (late) P.checkAll(); N.Save.write(); }
    return { changed, late };
  };
  const applyRun = (m, run) => { const t = P.tpl(m), v = Math.floor(run[t.s] || 0); return t.a === 'best' ? Math.max(m.prog, v) : m.prog + v; };
  P.liveMissions = run => [...D().daily.list, ...D().weekly.list].filter(m => !m.done && applyRun(m, run) >= m.target);
  P.claimMission = (kind, i) => {
    const m = D()[kind] && D()[kind].list[i];
    if (!m || !m.done || m.claimed) return null;
    m.claimed = true;
    const r = kind === 'daily' ? N.DAILY_REWARD : N.WEEKLY_REWARD;
    D().stats[kind === 'daily' ? 'dailyDone' : 'weeklyDone']++;
    let coins = P.addCoins(r.coins), bonus = 0;
    const ups = P.addXP(r.xp);
    if (!D()[kind].bonus && D()[kind].list.every(x => x.claimed)) { D()[kind].bonus = true; bonus = P.addCoins(kind === 'daily' ? 120 : 600); }
    const all = P.checkAll(); N.Save.write();
    return { coins, bonus, xp: r.xp, ups: ups.concat(all.ups), ach: all.ach, skins: all.skins };
  };
  P.rerollCost = () => 40 * ((D().daily ? D().daily.rolls : 0) + 1);
  P.reroll = i => {
    const d = D().daily, m = d.list[i];
    if (!m || m.done || !P.spend(P.rerollCost())) return false;
    const pool = N.DAILY.filter(t => !d.list.some(x => x.id === t.id));
    d.list[i] = make(pool[Math.floor(Math.random() * pool.length)], tier()); d.rolls++;
    N.Save.write(); return true;
  };
  P.claimable = () => (D().daily ? D().daily.list : []).concat(D().weekly ? D().weekly.list : []).filter(m => m.done && !m.claimed).length;

  /* ── Dnevna nagrada: jednom po kalendarskom danu; propušten dan ne vraća ciklus na početak ── */
  P.canClaimLogin = () => { const l = D().login.last; return !l || N.dayDiff(l, N.dayKey()) > 0; };
  P.claimLogin = () => {
    if (!P.canClaimLogin()) return null;
    const L = D().login, gap = L.last ? N.dayDiff(L.last, N.dayKey()) : 1, r = N.LOGIN[L.day];
    L.streak = gap <= 2 ? L.streak + 1 : 1; // jedan propušten dan se prašta
    L.bestStreak = Math.max(L.bestStreak, L.streak);
    L.last = N.dayKey(); const day = L.day; L.day = (L.day + 1) % 7;
    D().stats.logins++;
    let coins = P.addCoins(r.coins), trail = null;
    if (r.trail) { trail = N.TRAILS.find(t => !D().trails.includes(t.id)) || null; if (trail) D().trails.push(trail.id); else coins += P.addCoins(500); }
    const ups = P.addXP(r.xp || 0), all = P.checkAll(); N.Save.write();
    return { day, coins, xp: r.xp || 0, trail, ups: ups.concat(all.ups), ach: all.ach, skins: all.skins };
  };

  /* ── Obračun trke ── */
  P.runCoins = run => Math.round(run.coins * N.MODES[run.mode].coinMul) + (run.bonusCoins || 0);
  P.runXP = run => Math.round((run.dist / 14 + Math.sqrt(run.score) * 1.1 + run.bosses * 60 + run.events * 20 + (run.challenges || 0) * 25 + run.perfects + run.near * 2) * N.MODES[run.mode].xpMul);
  P.metric = run => Math.floor(run[N.MODES[run.mode].metric] || 0);
  // Ako se kartica zatvori usred trke, novčići se ne gube: čekaju u `pending`
  P.stash = run => { if (run.settled || run.mp || run.mode === 'daily') return; /* izazov se nastavlja, pa se novčići računaju na kraju */ D().pending = { coins: P.runCoins(run), xp: P.runXP(run) }; N.Save.write(); };
  P.recoverPending = () => {
    const p = D().pending; if (!p) return 0;
    D().pending = null; const c = P.addCoins(p.coins); P.addXP(p.xp); P.checkAll(); N.Save.write(); return c;
  };
  P.settle = run => {
    if (run.settled) return run.summary;
    run.settled = true;
    const s = D(), st = s.stats, md = s.modes[run.mode], metric = P.metric(run), score = Math.floor(run.score);
    P.refreshMissions();
    run.runs = 1; run.dailyRuns = run.mode === 'daily' ? 1 : 0;
    const from = { level: s.level, xp: s.xp, need: N.xpNeed(s.level) };
    s.pending = null;
    const coins = P.addCoins(P.runCoins(run)), xp = P.runXP(run), ups = P.addXP(xp);
    ['runs', 'time', 'dist', 'coins', 'dodged', 'jumps', 'slides', 'dashes', 'near', 'perfects', 'powers', 'bosses', 'bossSeen', 'events', 'dailyRuns', 'challenges'].forEach(k => { st[k] += Math.floor(run[k] || 0); });
    st.totalScore += score;
    st.bestClean = Math.max(st.bestClean, Math.floor(run.cleanDist)); st.bestCombo = Math.max(st.bestCombo, run.combo); st.topSpeed = Math.max(st.topSpeed, Math.floor(run.topSpeed));
    run.worldsSeen.forEach(w => { if (!s.worlds.includes(w)) s.worlds.push(w); });
    (run.mapsSeen || []).forEach(m => { if (!s.maps.seen.includes(m)) s.maps.seen.push(m); if (run.mode !== 'daily' && run.mode !== 'course') N.MapRotation.note(s.maps.recent, m); });
    s.maps.ch = s.maps.ch.concat(run.chs || []).slice(-10);
    let mapPrev = 0, mapRec = false; if (run.mode === 'course' && run.finished) { st.finishes++; mapPrev = s.maps.best[run.map] || 0; mapRec = score > mapPrev; s.maps.best[run.map] = Math.max(mapPrev, score); }
    // rekord; dnevni izazov se poredi samo sa istim danom
    let prev = md.best;
    if (run.mode === 'daily' && md.day !== run.day) { prev = 0; md.day = run.day; md.best = 0; md.score = 0; }
    md.runs++; const record = metric > prev; md.best = Math.max(prev, metric); md.score = Math.max(md.score, score);
    if (run.mode === 'classic') s.best = Math.max(s.best, score);
    const missions = [];
    ['daily', 'weekly'].forEach(k => s[k].list.forEach(m => {
      if (m.done) return;
      const before = m.prog; m.prog = Math.min(m.target, applyRun(m, run)); m.done = m.prog >= m.target;
      if (m.prog > before) missions.push({ kind: k, m, before });
    }));
    const all = P.checkAll(); N.Save.write();
    run.summary = { mode: run.mode, metric, prev, record, score, coins, xp, from, mapPrev, mapRec, to: { level: s.level, xp: s.xp, need: N.xpNeed(s.level) }, ups: ups.concat(all.ups), ach: all.ach, skins: all.skins, missions };
    return run.summary;
  };
})(window.NR);
