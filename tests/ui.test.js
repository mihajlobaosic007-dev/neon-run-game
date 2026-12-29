// node tests/ui.test.js [deo] – igra se u pravom Chrome-u. Delovi: flow, crawl, modes, net, save, perf
const { open } = require('./browser'); const only = process.argv[2]; let bad = 0;
const ok = (c, t, x = '') => { console.log((c ? 'OK   ' : 'PAD  ') + t + (c ? '' : '  ' + JSON.stringify(x))); if (!c) bad++; };
const errs = t => t.log.filter(l => /^(PAGEERROR|error)/.test(l) && !/Failed to load resource/.test(l));
const ready = { name: 'Test', coins: 9000, level: 30, flags: { tut: true } };
const seed = (t, o = ready) => t.page.evaluate(o => { Object.assign(NR.Save.data, o); NR.Save.write(); NR.UI.show('menu'); }, o);
const ev = (t, f, ...a) => t.page.evaluate(f, ...a), tap = async (t, s) => { const e = await t.page.waitForSelector(s, { visible: true, timeout: 5000 }); await e.tap(); await t.sleep(120); };
const swipe = async (t, dx, dy) => { const T = t.page.touchscreen; await T.touchStart(190, 480); for (let i = 1; i <= 4; i++) await T.touchMove(190 + dx * i / 4, 480 + dy * i / 4); await T.touchEnd(); };
const until = async (t, f, ms = 6000) => { try { await t.page.waitForFunction(f, { timeout: ms, polling: 50 }); return true; } catch (e) { console.log('     čekanje:', e.message, await t.page.evaluate(() => NR.Game.state + ' ' + NR.UI.cur + ' ' + document.hidden)); return false; } };

const PARTS = {
  async flow() {
    const t = await open(); await tap(t, '[data-a="play"]'); ok(await t.page.$('#nm'), 'prvi put pita za ime');
    await tap(t, '[data-a="nameok"]'); ok((await t.page.$eval('#nerr', e => e.textContent)).length > 0, 'prazno ime se odbija uz poruku'); await t.page.type('#nm', 'Mika<b>'); await tap(t, '[data-a="nameok"]');
    ok(await until(t, () => NR.Game.state === 'run'), 'trka počinje'); ok(await ev(t, () => NR.Save.data.name.indexOf('<') < 0 && NR.Game.tut), 'ime očišćeno, prva trka je vežba', await ev(t, () => NR.Save.data.name));
    ok(await until(t, () => document.querySelector('#h-hint').classList.contains('on'), 9000), 'vežba prikazuje savet');
    await ev(t, () => { NR.Game.grace = 60; }); await swipe(t, -90, 0); ok(await ev(t, () => NR.Game.p.lane) === 0, 'prevlačenje levo'); await swipe(t, 90, 0); await swipe(t, 90, 0); ok(await ev(t, () => NR.Game.p.lane) === 2, 'dva prevlačenja desno');
    await swipe(t, 0, -90); ok(await ev(t, () => NR.Game.p.air), 'prevlačenje gore = skok'); await until(t, () => !NR.Game.p.air); await swipe(t, 0, 90); ok(await ev(t, () => NR.Game.p.slide > 0), 'prevlačenje dole = klizanje');
    await ev(t, () => { NR.Game.energy = 100; }); await tap(t, '#h-dash'); ok(await ev(t, () => NR.Game.run.dashes) === 1, 'dugme DASH'); await t.page.keyboard.press('ArrowLeft'); ok(await ev(t, () => NR.Game.p.lane) === 1, 'tastatura');
    await tap(t, '#h-pause'); ok(await ev(t, () => NR.Game.state) === 'pause', 'pauza'); const d = await ev(t, () => NR.Game.dist); await swipe(t, -90, 0); await t.sleep(300); ok(await ev(t, d => NR.Game.dist === d && NR.Game.p.lane === 1, d), 'u pauzi se ništa ne pomera');
    await tap(t, '[data-a="go2set"]'); await tap(t, '[data-a="ptg:mute"]'); await tap(t, '[data-a="back2pause"]'); await tap(t, '[data-a="resume"]'); ok(await until(t, () => NR.Game.state === 'run'), 'nastavak posle odbrojavanja'); ok(!await t.page.$('#over .veil'), 'prozor pauze je zatvoren');
    await tap(t, '#h-pause'); await tap(t, '[data-a="restart"]'); ok(await ev(t, () => NR.Game.state === 'run' && NR.Game.dist < 30 && NR.UI.cur === 'run'), 'kreni iz početka'); await ev(t, () => { NR.Game.grace = 60; }); await t.sleep(900);
    await tap(t, '#h-pause'); await tap(t, '[data-a="quit"]'); ok(await until(t, () => NR.UI.cur === 'results'), 'kraj trke → rezultat'); await t.sleep(2600); for (let i = 0; i < 12 && await t.page.$('#over [data-a="close"]'); i++) await tap(t, '#over [data-a="close"]'); ok(!await t.page.$('#over .veil'), 'slavlje može da se zatvori');
    await tap(t, '[data-a="again"]'); ok(await ev(t, () => NR.Game.state) === 'run', 'igraj ponovo'); ok(await until(t, () => NR.UI.cur === 'results', 40000), 'prirodan sudar vodi do rezultata'); await t.sleep(2600); for (let i = 0; i < 12 && await t.page.$('#over [data-a="close"]'); i++) await tap(t, '#over [data-a="close"]');
    await tap(t, '[data-a="menu"]'); ok(await ev(t, () => NR.UI.cur) === 'menu', 'povratak u meni'); const before = await ev(t, () => JSON.stringify([NR.Save.data.coins, NR.Save.data.stats.runs, NR.Save.data.best])); await t.page.reload(); await t.sleep(900); ok(await ev(t, () => JSON.stringify([NR.Save.data.coins, NR.Save.data.stats.runs, NR.Save.data.best])) === before, 'napredak preživi osvežavanje', before);
    return t;
  },
  async crawl() {
    const t = await open(); await seed(t); const skip = /^(wipeok|play|again|restart|quit|install)$/; /* install otvara prozor samog Chrome-a: proverava ga update.test.js */ let n = 0; const seen = new Set();
    for (const s of ['menu', 'modes', 'maps', 'missions', 'skins', 'ach', 'board', 'profile', 'settings']) {
      const l = await ev(t, s => { NR.UI.show(s); return [...document.querySelectorAll('#ui [data-a]')].map(b => b.dataset.a); }, s);
      for (const a of l) { if (skip.test(a) || seen.has(a)) continue; seen.add(a); n++;
        const r = await ev(t, async (s, a) => { document.getElementById('over').innerHTML = ''; NR.UI.show(s); const b = document.querySelector(`#ui [data-a="${a}"]`); if (!b) return 'nema'; const z = document.querySelector('#ui').innerHTML + NR.UI.cur + JSON.stringify(NR.Save.data.settings) + JSON.stringify(NR.UI.mode()); b.click(); await new Promise(r => setTimeout(r, 30)); const c = document.querySelector('#ui').innerHTML + NR.UI.cur + JSON.stringify(NR.Save.data.settings) + JSON.stringify(NR.UI.mode()) + document.getElementById('over').innerHTML; return c === z ? 'ništa' : 'ok'; }, s, a);
        if (r === 'ništa' && !/^(tab|flt|opt|sk|tr):/.test(a)) ok(false, `dugme ${s} → ${a}`, r); }
      await ev(t, () => { document.getElementById('over').innerHTML = ''; }); for (let i = 0; i < 6 && await ev(t, () => NR.UI.cur !== 'menu'); i++) await t.page.keyboard.press('Escape'); ok(await ev(t, () => NR.UI.cur) === 'menu', `sa ekrana ${s} se stiže nazad u meni`);
    }
    console.log('     proverenih dugmadi:', n);
    await ev(t, () => { NR.UI.show('settings'); }); const range = await t.page.$('[data-set="music"]'); await range.evaluate(e => { e.value = .2; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); ok(await ev(t, () => NR.Save.data.settings.music) === .2, 'klizač muzike');
    await ev(t, () => { NR.Save.data.coins = 9000; NR.UI.show('skins'); NR.UI.act('tab:skt:skins'); NR.UI.act('sk:' + NR.SKINS.find(k => k.unlock.t === 'price' && !NR.Progress.owned(k.id)).id); }); await tap(t, '#pvinfo [data-a^="buy:"]'); await tap(t, '[data-a^="buyok:"]'); ok(await ev(t, () => NR.Save.data.skins.some(id => NR.skinById(id).unlock.t === 'price')), 'kupovina skina novčićima'); await tap(t, '[data-a^="wear:"]'); for (let i = 0; i < 12 && await t.page.$('#over [data-a="close"]'); i++) await tap(t, '#over [data-a="close"]'); ok(await ev(t, () => !document.getElementById('ui').classList.contains('gone') && NR.UI.cur === 'skins' && NR.Save.data.skin !== 'classic'), 'obuci novi skin');
    return t;
  },
  async modes() {
    const t = await open({ view: { deviceScaleFactor: 1 } }); await seed(t);
    for (const m of ['classic', 'course', 'time', 'coin', 'survival', 'daily', 'boss']) {
      await ev(t, m => { document.getElementById('over').innerHTML = ''; NR.UI.show('menu'); NR.UI.mode(m); NR.UI.act('play'); }, m);
      const r = await ev(t, async m => { const N = NR, G = N.Game, ids = Object.keys(N.POWERS), W = new Set(), B = new Set(), E = new Set(); N.Main.manual = true; let bad = null; const f = c => { W.add(G.world); if (G.boss) B.add(G.boss.id); if (G.ev) E.add(G.ev.id); const v = [G.run.score, G.run.coins, G.dist, G.p.x, G.p.y, G.energy]; if (v.some(q => !isFinite(q)) && !bad) bad = v; };
        const lim = m === 'classic' || m === 'boss' ? 240 : 100; for (let s = 0; s < lim * 4 && ['run', 'dying', 'ending'].includes(G.state); s++) { if (G.state === 'run') { G.grace = 1; if (m === 'survival') G.fuel = s > 300 ? G.fuel : 100; if (s % 24 === 5) G.activate(ids[(s / 24 | 0) % ids.length]); if (s % 50 === 9) { G.energy = 100; G.dash(); } if (G.boss && G.boss.state === 'fight' && s % 6 === 0) G.boss.shots.push(0); if (s % 7 === 0) G.move(s % 2 ? 1 : -1); if (s % 11 === 0) G.jump(); if (s % 13 === 0) G.slide(); } for (let i = 0; i < 15; i++) G.update(1 / 60); f(); if (s % 5 === 0) await new Promise(r => requestAnimationFrame(r)); }
        if (G.state === 'run') { G.grace = 0; G.pause(); G.abort(); } for (let i = 0; i < 400 && G.state !== 'over'; i++) G.update(1 / 60); N.Main.manual = false; const x = N.Save.data.modes[m]; return { st: G.state, cur: N.UI.cur, W: W.size, B: [...B], E: [...E], bad, runs: x.runs, score: Math.floor(G.run.score), coins: G.run.coins, dist: Math.round(G.run.dist) }; }, m);
      ok(r.st === 'over' && r.cur === 'results' && !r.bad && r.runs === 1, `režim ${m}`, r); console.log('     ', JSON.stringify(r)); await t.sleep(300); await ev(t, () => { document.getElementById('over').innerHTML = ''; NR.UI.act('menu'); });
    }
    return t;
  },
  async net() {
    const db = { leaderboard: { free: { p1: { name: 'Stari', score: 5000 }, p2: { name: '<img src=x onerror=window.__x=1>', score: 7000 } } } }, t = await open({ db }); await seed(t);
    const run = s => ev(t, s => NR.Board.submit({ mode: 'classic', score: s, time: 100, day: NR.utcDay() }), s), txt = async () => { await ev(t, () => { NR.UI.show('menu'); NR.UI.show('board'); }); await until(t, () => document.querySelector('#lb') && !document.querySelector('.spin')); return t.page.$eval('#lb', e => e.textContent); };
    ok((await txt()).includes('Stari'), 'učitani stari igrači'); ok(!await ev(t, () => window.__x), 'tuđe ime ne može da pokrene kod');
    await run(12000); const all = t.fb.leaderboard.v2.all; ok(Object.values(all)[0].score === 12000, 'rezultat poslat', all); ok(/Test/.test(await txt()), 'vidim sebe na listi'); await run(9000); ok(Object.values(all)[0].score === 12000, 'slabiji rezultat ne ruši rekord'); await run(99999999); ok(Object.values(all)[0].score === 12000, 'nemoguć rezultat se ne šalje');
    db.__fail = true; await run(15000); ok(/Nema veze/.test(await txt()), 'bez mreže: jasna poruka i poslednja lista'); db.__fail = false; await ev(t, () => NR.Board.flush()); ok(Object.values(all)[0].score === 15000, 'po povratku mreže rezultat stiže');
    db.__deny = true; await ev(t, () => { NR.Board.cache = {}; }); ok(/nije dostupna/.test(await txt()), 'odbijen pristup: jasna poruka'); db.__deny = false; db.leaderboard = {}; ok(/Još nema rezultata/.test(await txt()), 'prazna lista');
    return t;
  },
  async save() {
    let t = await open({ store: { neonRunSave: '{"pokvareno', neonRunSave_bak: 'x' } }); ok(await ev(t, () => NR.UI.cur) === 'menu', 'pokvaren zapis: igra se ipak pokreće'); ok(await ev(t, () => !!localStorage.getItem('neonRunSave_corrupt')), 'pokvaren zapis je sačuvan sa strane'); ok(!errs(t).length, 'bez grešaka', errs(t)); await t.close();
    t = await open({ store: { neonSave: JSON.stringify({ bestScore: 4321, totalCoins: 0.00777, playerName: 'Stara' }) } }); ok(await ev(t, () => NR.Save.data.best === 4321 && NR.Save.data.coins >= 777), 'stari napredak prenet', await ev(t, () => [NR.Save.data.best, NR.Save.data.coins, NR.Save.status])); ok(await ev(t, () => !!localStorage.getItem('neonSave')), 'stari zapis nije obrisan');
    await seed(t); await ev(t, () => { NR.UI.act('play'); }); await t.sleep(900); await ev(t, () => { NR.Game.grace = 9; NR.Game.run.coins = 50; }); const c = await ev(t, () => NR.Save.data.coins); await t.page.reload(); await t.sleep(900); ok(await ev(t, c => NR.Save.data.coins > c, c), 'zatvaranje usred trke vraća novčiće');
    await ev(t, () => { NR.UI.show('settings'); }); await tap(t, '[data-a="wipe"]'); await tap(t, '#over [data-a="close"]'); ok(await ev(t, () => NR.Save.data.coins) > 0, 'odustani od brisanja'); await tap(t, '[data-a="wipe"]'); await Promise.all([t.page.waitForNavigation(), t.page.click('[data-a="wipeok"]')]); await t.sleep(800); ok(await ev(t, () => NR.Save.data.coins === 0 && NR.Save.data.best === 0), 'brisanje podataka', await ev(t, () => [NR.Save.data.coins, NR.Save.data.best, NR.Save.status]));
    return t;
  },
  async perf() {
    const t = await open(); await seed(t); await ev(t, () => { NR.UI.act('play'); NR.Game.grace = 999; window.__ft = []; let l = performance.now(); (function f(n) { __ft.push(n - l); l = n; requestAnimationFrame(f); })(l); }); await t.sleep(5000);
    const heap = async () => { const c = await t.page.createCDPSession(); await c.send('HeapProfiler.collectGarbage'); return (await t.page.metrics()).JSHeapUsedSize / 1e6; }; const a = await heap(); for (let i = 0; i < 25; i++) { await ev(t, () => { NR.Game.grace = 5; NR.Game.move(Math.random() < .5 ? 1 : -1); }); await t.sleep(1000); } const b = await heap();
    const f = await ev(t, () => { const s = __ft.slice(60).sort((a, b) => a - b); return { n: s.length, med: s[s.length >> 1], p99: s[s.length * .99 | 0], max: s[s.length - 1], q: NR.Main.level, st: NR.Game.state }; }); console.log('     kadar ms:', JSON.stringify(f), 'memorija MB:', a.toFixed(1), '→', b.toFixed(1)); ok(b - a < 4, 'memorija ne raste', [a, b]); const g = await ev(t, () => { NR.Main.manual = true; const gl = NR.R.gl, px = new Uint8Array(4), a = performance.now(); for (let i = 0; i < 60; i++) { NR.View.frame(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - a) / 60; }); console.log('     crtanje kadra ms:', g.toFixed(1)); ok(g < 16, 'kadar se crta brže od 16 ms', g);
    await ev(t, () => { NR.Game.grace = 5; NR.R.gl.getExtension('WEBGL_lose_context').loseContext(); }); await t.sleep(400); await ev(t, () => { NR.UI.pause(); }); return t;
  }
};
(async () => { for (const k of only ? [only] : Object.keys(PARTS)) { console.log('── ' + k); const t = await PARTS[k](); const e = errs(t); if (k !== 'perf') ok(!e.length, 'konzola bez grešaka', e.slice(0, 5)); await t.close(); } console.log(bad ? `PALO: ${bad}` : 'SVE PROLAZI'); process.exit(bad ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
