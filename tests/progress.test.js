const load = require('./harness'), assert = require('assert');
const F = ['core', 'maps', 'path', 'data', 'save', 'progress', 'challenges', 'forks', 'powerups', 'track', 'game'];
let n = 0; const t = (name, f) => { f(); n++; console.log('  ok', name); };
const fakeRun = (N, o) => Object.assign({ mode: 'classic', day: 1, score: 0, coins: 0, bonusCoins: 0, dist: 0, time: 0, dodged: 0, jumps: 0, slides: 0, dashes: 0, near: 0, perfects: 0, powers: 0, combo: 1, bosses: 0, bossSeen: 0, events: 0, cleanDist: 0, topSpeed: 0, worldsSeen: ['mega'], hits: 0, settled: false }, o);

t('sadržaj: jedinstveni id-jevi, 47 skinova, svi dostižni', () => { const N = load(F); assert.equal(new Set(N.SKINS.map(s => s.id)).size, 47); N.Save.load(); N.SKINS.forEach(s => { const i = N.Progress.unlockInfo(s); assert(i.text && i.max > 0 && Number.isFinite(i.cur), s.id); }); });
t('mape: 24 različite, po 3 u svakom svetu, sve se generišu do cilja', () => {
  const N = load(F); assert.equal(N.MAPS.length, 24); assert.equal(N.WORLDS.length, 8); N.WORLDS.forEach((w, i) => assert.equal(N.mapsOf(i).length, 3, w.id)); assert.equal(new Set(N.MAPS.map(m => JSON.stringify(m.seq))).size, 24, 'različiti rasporedi'); assert.equal(new Set(N.MAPS.map(m => m.name)).size, 24);
  const sig = N.MAPS.map(m => { const T = new N.Track({ seed: 5, mode: 'course', map: m.id }); let g = 0; while (g++ < 300 && !T.segs.some(q => q.k === 'finish')) T.gen(T.z + 1); const f = T.segs.find(q => q.k === 'finish'); assert(f, m.id + ' nema cilj'); assert(T.segs.filter(q => q.ch).length >= 2, m.id + ' nema izazove'); assert(m.ch.every(c => N.Challenge.DEF[c]), m.id); const o = {}, L = []; for (let i = 0; i <= 24; i++) { T.path.at(f.z0 * i / 24, o); L.push([Math.abs(o.x), o.y, o.z]); } return L; });
  let min = 1e9, who = ''; for (let a = 0; a < 24; a++) for (let b = a + 1; b < 24; b++) { const d = sig[a].reduce((q, p, i) => q + Math.hypot(p[0] - sig[b][i][0], p[1] - sig[b][i][1], p[2] - sig[b][i][2]), 0) / 25; if (d < min) { min = d; who = N.MAPS[a].id + '/' + N.MAPS[b].id; } } console.log('     najsličnije dve mape:', who, min.toFixed(0) + ' m prosečne razlike u putanji'); assert(min > 12, who);
});
t('rotacija mapa: bez ponavljanja, svaki put drugi svet, sve mape dolaze na red', () => {
  const N = load(F), r = new N.Rng(77), rec = [], all = []; for (let i = 0; i < 600; i++) { const m = N.MapRotation.pick(r, rec, i % 5); assert(!all.slice(-7).includes(m.id), 'ponovljena ' + m.id); if (i) assert.notEqual(m.w, N.mapById(all[all.length - 1]).w); if (all.length && N.mapById(all[all.length - 1]).diff === 3) assert(m.diff <= 3); all.push(m.id); N.MapRotation.note(rec, m.id); } assert.equal(new Set(all).size, 24);
});
t('izazovi: greška vraća na kontrolnu tačku, drugi pokušaj uspeva, treća greška u Classic modu je kraj', () => {
  const N = load(F), bots = require('./botplan'), mk = bots.default || bots; N.Save.load(); const G = N.Game; let fails = 0;
  for (const id of Object.keys(N.Challenge.DEF)) for (const mode of ['course', 'classic']) {
    const m = N.mapById('city1'), old = N.MAPS.map(q => q.ch); N.MAPS.forEach(q => { q.ch = [id]; }); const bot = mk(N); let died = false, rs = 0, win = 0; N.on('respawn', () => { rs++; }); N.on('chWin', () => { win++; }); G.start(mode, { map: 'city1', seed: 21 }); bot.reset(); let k = 0; while (!(G.ch && G.dist > G.ch.cp) && G.state === 'run' && k++ < 9000) { G.grace = 0; bot.step(); G.update(1 / 60); } assert.equal(G.ch && G.ch.id, id); const c = G.ch;
    G.pow.shield = 0; const lim = mode === 'course' ? 1 : 3; k = 0; while (c.tries < lim && G.state === 'run' && k++ < 9000) { G.pow.shield = 0; const nx = c.rows.find(q => !q.passed && q.z + q.len > G.dist), wl = nx ? nx.k.findIndex(z => z !== '.') : -1; if (!G.rew && k % 4 === 0 && wl >= 0 && G.p.lane !== wl) G.move(Math.sign(wl - G.p.lane)); /* namerno staje na pogrešno polje */ G.update(1 / 60); } assert.equal(c.tries, lim, id + ' ne može da se padne'); fails++;
    if (mode === 'classic') { k = 0; while (G.state !== 'over' && k++ < 900) G.update(1 / 60); assert.equal(G.state, 'over', id); assert(/^ch_/.test(G.run.cause), G.run.cause); }
    else { k = 0; while (G.rew && k++ < 300) G.update(1 / 60); assert(rs >= 1 && Math.abs(G.dist - c.cp) < 3 && G.p.y === 0 && G.p.lane === 1, id + ' povratak'); bot.reset(); k = 0; while (c.state !== 'done' && G.state === 'run' && k++ < 4000) { bot.step(); G.update(1 / 60); } assert.equal(c.state, 'done', id + ' drugi pokušaj, padova ' + c.tries + ' ' + G.run.cause); assert(win >= 1); }
    N.MAPS.forEach((q, i) => { q.ch = old[i]; }); if (G.state !== 'over') { G.reset(); } }
  console.log('     namerno palih izazova:', fails);
});
t('migracija starog neonSave', () => {
  const old = JSON.stringify({ bestScore: 4321, totalCoins: 0.00321, totalRuns: 17, ownedSkins: ['default', 'fire'], selectedSkin: 'fire', playerId: 'player_abc123xyz', playerName: 'Miki', isPaid: true });
  const N = load(F, { neonSave: old }), s = N.Save.load();
  assert.equal(N.Save.status, 'migrated'); assert.equal(s.best, 4321); assert.equal(s.coins, 321); assert.equal(s.stats.runs, 17); assert.equal(s.skin, 'inferno'); assert.equal(s.name, 'Miki'); assert.equal(s.playerId, 'player_abc123xyz');
  assert.equal(N._store.neonSave, old, 'stari zapis ostaje netaknut'); assert(!('isPaid' in s));
  const N2 = load(F, N._store); N2.Save.load(); assert.equal(N2.Save.status, 'ok'); assert.equal(N2.Save.data.coins, 321, 'nema duplog uvoza');
});
t('oporavak: oštećen glavni zapis → rezervna kopija', () => {
  const N = load(F); N.Save.load(); N.Progress.addCoins(500); N.Save.write(); const st = N._store; const N2 = load(F, st); N2.Save.load(); st.neonRunSave = st.neonRunSave.slice(0, 50);
  const N3 = load(F, st); N3.Save.load(); assert.equal(N3.Save.status, 'backup'); assert.equal(N3.Save.data.coins, 500); assert(st.neonRunSave_corrupt);
});
t('neispravna polja se popravljaju, ispravna ostaju', () => {
  const N = load(F); const s = N.Save.sanitize({ coins: -5, xp: 'abc', level: 7, best: 900, skins: ['ninja', 'hack', 5], skin: 'legend', settings: { master: 9, quality: 'ultra', mute: true }, ach: { coins: 99 }, daily: { key: 'x', list: 3 }, stats: { dist: NaN, runs: 4 } });
  assert.equal(s.coins, 0); assert.equal(s.xp, 0); assert.equal(s.level, 7); assert.equal(s.best, 900); assert.deepEqual([...s.skins], ['classic', 'ninja']); assert.equal(s.skin, 'classic'); assert.equal(s.settings.master, 1); assert.equal(s.settings.quality, 'auto'); assert.equal(s.settings.mute, true); assert.equal(s.ach.coins, 3); assert.equal(s.daily, null); assert.equal(s.stats.dist, 0); assert.equal(s.stats.runs, 4);
  for (const bad of [null, 5, 'x', [], { v: 2 }]) assert.equal(N.Save.sanitize(bad).level, 1);
});
t('obračun trke se računa tačno jednom', () => {
  const N = load(F), s = N.Save.load(); N.Progress.refreshMissions(); const run = fakeRun(N, { coins: 80, bonusCoins: 20, score: 2500, dist: 900, combo: 3, time: 70 });
  N.Progress.stash(run); assert(s.pending); const a = N.Progress.settle(run), c = s.coins; assert.equal(a.coins, 100); assert.equal(s.pending, null); const b = N.Progress.settle(run); assert.equal(a, b); assert.equal(s.coins, c); assert.equal(s.stats.runs, 1); assert.equal(s.best, 2500); assert(a.record);
  assert.equal(c, 100 + a.ups.reduce((q, u) => q + u.coins, 0) + a.ach.reduce((q, u) => q + u.coins, 0), 'novčići = trka + nivoi + dostignuća');
  assert.equal(N.Progress.recoverPending(), 0);
});
t('prekinuta trka: novčići se vraćaju jednom', () => {
  const N = load(F); N.Save.load(); N.Progress.stash(fakeRun(N, { coins: 33 })); const N2 = load(F, N._store); N2.Save.load(); assert.equal(N2.Progress.recoverPending(), 33); const c = N2.Save.data.coins; assert.equal(N2.Progress.recoverPending(), 0); assert.equal(N2.Save.data.coins, c);
});
t('kupovina: bez minusa i bez duplog naplaćivanja', () => {
  const N = load(F), s = N.Save.load(), P = N.Progress; s.coins = 399; assert(!P.buySkin('scout')); assert.equal(s.coins, 399); s.coins = 1000; assert(P.buySkin('scout')); assert.equal(s.coins, 600); assert(!P.buySkin('scout')); assert.equal(s.coins, 600); assert.equal(s.skin, 'scout'); assert(!P.buySkin('legend')); assert(!P.buySkin('nepostoji')); assert(!P.equipSkin('legend')); assert(P.buyTrail('neon')); assert.equal(s.coins, 350); assert(!P.buyTrail('neon'));
});
t('XP i nivoi', () => { const N = load(F), s = N.Save.load(); const need = N.xpNeed(1); const u = N.Progress.addXP(need + 5); assert.equal(s.level, 2); assert.equal(s.xp, 5); assert.equal(u.length, 1); N.Progress.addXP(1e6); assert(s.level > 20 && s.xp < N.xpNeed(s.level)); });
t('dnevna nagrada: jednom dnevno, sat unazad ne pomaže, propušten dan ne briše ciklus', () => {
  const N = load(F), s = N.Save.load(); let now = new Date(2026, 5, 10, 23, 50).getTime(); N.now = () => now;
  assert.equal(N.Progress.claimLogin().day, 0); assert.equal(N.Progress.claimLogin(), null); now += 20 * 60e3; assert.equal(N.Progress.claimLogin().day, 1); assert.equal(s.login.streak, 2);
  now -= 3 * 864e5; assert.equal(N.Progress.claimLogin(), null); now += 8 * 864e5; const r = N.Progress.claimLogin(); assert.equal(r.day, 2); assert.equal(s.login.streak, 1);
  for (let i = 0; i < 4; i++) { now += 864e5; N.Progress.claimLogin(); } assert.equal(s.login.day, 0); assert(s.trails.length > 1, 'sedmi dan daje trag');
});
t('misije: napredak, preuzimanje, reset, nepreuzeta nagrada ne propada', () => {
  const N = load(F), s = N.Save.load(), P = N.Progress; let now = new Date(2026, 5, 10, 12).getTime(); N.now = () => now; P.refreshMissions(); assert.equal(s.daily.list.length, 3); assert.equal(s.weekly.list.length, 3);
  s.daily.list = [{ id: 'coins', target: 100, prog: 0, done: false, claimed: false }, { id: 'score', target: 3000, prog: 0, done: false, claimed: false }, { id: 'jump', target: 25, prog: 0, done: false, claimed: false }];
  P.settle(fakeRun(N, { coins: 60, score: 2000, jumps: 30 })); assert.equal(s.daily.list[0].prog, 60); assert(s.daily.list[2].done); P.settle(fakeRun(N, { coins: 60, score: 2000 })); assert(s.daily.list[0].done); assert.equal(s.daily.list[1].prog, 2000, 'best se ne sabira');
  const c = s.coins, r = P.claimMission('daily', 2); assert.equal(r.coins, 80); assert(s.coins >= c + 80); assert.equal(P.claimMission('daily', 2), null); assert.equal(P.claimMission('daily', 1), null);
  const before = s.coins; now += 864e5; const x = P.refreshMissions(); assert(x.changed); assert.equal(x.late, 80); assert(s.coins >= before + 80); assert(s.daily.list.every(m => !m.done)); assert.equal(P.refreshMissions().changed, false);
  const k = s.daily.key; now -= 864e5; P.refreshMissions(); assert.equal(s.daily.key, k, 'sat unazad ne menja misije');
  s.coins = 40; const id = s.daily.list[0].id; assert(P.reroll(0)); assert.notEqual(s.daily.list[0].id, id); assert.equal(s.coins, 0); assert(!P.reroll(0));
});
t('dnevni izazov: isti za sve, različit po danima', () => { const N = load(F), M = load(F); assert.deepEqual(JSON.stringify(N.dailyConfig(20600)), JSON.stringify(M.dailyConfig(20600))); assert.notEqual(N.dailyConfig(20600).seed, N.dailyConfig(20601).seed);
  const mk = q => { q.Save.load(); const c = q.dailyConfig(20600), T = new q.Track({ seed: c.seed, mode: 'daily', world: c.world, mods: c.mods, level: 9 }); T.gen(2500); return JSON.stringify(T.rows.map(r => [r.z.toFixed(3), r.kinds])); }; assert.equal(mk(N), mk(M)); });
t('isti rezultat na 30/60/120 Hz', () => { const res = [30, 60, 120].map(h => { const N = load(F); N.Save.load(); N.Game.start('classic', { seed: 5, world: 0 }); for (let i = 0; i < h * 2; i++) N.Game.update(1 / h); return N.Game.dist; }); assert(Math.max(...res) - Math.min(...res) < .3, res.join()); });
t('nedeljni ključ je ponedeljak', () => { const N = load(F); assert.equal(N.weekKey(new Date(2026, 11, 27, 23).getTime()), '2026-12-21'); assert.equal(N.weekKey(new Date(2026, 11, 21, 0, 1).getTime()), '2026-12-21'); });
t('brisanje podataka', () => { const N = load(F, { neonSave: '{"bestScore":5}' }); N.Save.load(); N.Save.wipe(); N.Save.write(); assert.equal(Object.keys(N._store).length, 0); });
console.log('OK', n, 'testova');
