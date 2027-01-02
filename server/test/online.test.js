// Imena, dnevni izazov, provera classic trka, mesečna lista i jednokratno čišćenje – sve preko pravih veza sa pravim serverom (baza u memoriji)
const test = require('node:test'), A = require('node:assert/strict'), { boot } = require('./boot'), { until } = require('./client'), { instance, N } = require('../src/sim'), { MemoryStore } = require('../src/store'), mkBot = require('./bot');
const tick = { day: N.bgDay() }, start = async (t, o) => { const S = await boot(o); t.after(() => S.stop()); S.app.B.name.cap = 1e6; return S; };
/* Odigraj trku na „telefonu“ i vrati zapis; die = prestani da izbegavaš posle toliko sekundi */
const play = (mode, opt, sec, die = true) => { const I = instance(), G = I.Game, b = mkBot(I); G.start(mode, opt); while (G.tick < sec * 120 && G.state === 'run') { b.step(); G.stepTick(); } if (die) { let n = 0; while (G.state !== 'over' && n++ < 120 * 600) G.stepTick(); } return { N: I, G, log: I.packLog(G.log), end: G.tick, score: Math.floor(G.run.score), cfg: G.cfg }; };
const run = (seed, sec) => { const r = play('classic', { seed }, sec); return { v: N.MP.PROTO, id: 'run' + seed + 'abcdef'.slice(0, 5), cfg: r.cfg, log: r.log, end: r.end, at: Date.now(), score: r.score }; };

test('imena: veliko i malo slovo, razmaci i istovremeni zahtevi', async t => {
  const S = await start(t), c = await Promise.all(['ana1', 'ana2', 'ana3', 'ana4', 'ana5', 'ana6'].map((u, i) => S.client(u, { name: 'ime' + i })));
  const r = await Promise.all(['Munja', 'munja', ' MUNJA ', 'mUnJa', 'Munja', 'MUNJA'].map((n, i) => c[i].req('name:set', { n }).then(q => q.me.name, e => e.code))); A.equal(r.filter(x => x === 'taken').length, 5, r.join()); const w = r.findIndex(x => x !== 'taken');
  const o = c[(w + 1) % 6]; A.equal((await o.req('name:check', { n: 'MuNjA' })).st, 'taken'); A.equal((await c[w].req('name:check', { n: 'munja' })).st, 'me'); A.equal((await o.req('name:check', { n: 'Slobodno' })).st, ''); A.equal((await o.req('name:check', { n: 'Ｍunja' })).st, 'taken', 'široka slova su isto ime');
  await c[w].req('name:set', { n: 'Grom' }); A.equal(await o.fails('name:set', { n: 'Munja' }), 'taken', 'staro ime ostaje zauzeto'); A.equal((await c[w].req('name:set', { n: 'munja' })).me.name, 'munja', 'vlasnik može da ga vrati'); A.equal(await o.fails('name:set', { n: 'Trkač-AAAA' }), 'taken'); A.equal(await o.fails('name:set', { n: '!!!' }), 'badname');
});
test('imena: nov igrač sa zauzetim imenom dobija gost-ime, potvrđeno ime se ne menja samo', async t => {
  const S = await start(t); await S.client('prvi', { name: 'Zvezda' }); const b = await S.client('drugi', { name: 'ZVEZDA' }); A.match(b.N.Net.me.name, /^Trkač-/); A.equal(b.N.Net.me.named, false); b.N.Save.data.name = 'Kometa'; const r = await b.req('hello', b.N.Net.hello()); A.equal(r.me.name, 'Kometa'); A.equal(r.me.named, true);
  b.N.Save.data.name = 'Drugacije'; A.equal((await b.req('hello', b.N.Net.hello())).me.name, 'Kometa', 'bez izričite promene važi ime sa servera'); A.equal((await b.req('hello', Object.assign(b.N.Net.hello(), { ren: true }))).me.name, 'Drugacije');
});
test('imena: zatečeni duplikati se popišu i ostaju, a novi ne mogu', async t => {
  const store = new MemoryStore(); store.d = { mp: { players: { stari: { pid: 'NAAAAAA2', name: 'Lav', created: 5 }, noviji: { pid: 'NAAAAAA3', name: 'LAV', created: 9 } }, codes: { NAAAAAA2: 'stari', NAAAAAA3: 'noviji' } }, leaderboard: { free: { player_abcd1: { name: 'Tigar', score: 900 } } } };
  const log = { info() {}, warn() {}, error() {}, sus() {} }; await require('../src/migrate')(store, log); const a = await store.get('mp/audit/usernames'); A.equal(a.dups, 1); A.deepEqual(a.list[0], { name: 'Lav', owner: 'stari', others: ['noviji'] });
  const S = await start(t, { store }), x = await S.client('stari', { name: 'Lav' }), y = await S.client('noviji', { name: 'LAV' }), z = await S.client('treci', { name: 'lav' }); A.equal(x.N.Net.me.name, 'Lav'); A.equal(y.N.Net.me.name, 'LAV'); A.equal(y.N.Net.me.dup, true); A.match(z.N.Net.me.name, /^Trkač/);
  A.equal(await z.fails('name:set', { n: 'tigar' }), 'taken'); A.equal((await z.req('name:set', { n: 'tigar', old: 'player_abcd1' })).me.name, 'tigar', 'vlasnik stare verzije preuzima svoje ime');
});
test('classic: server ponavlja trku, upisuje na sve četiri liste i javlja drugima', async t => {
  const S = await start(t), a = await S.client('takmicar', { name: 'Takmicar' }), b = await S.client('gledalac', { name: 'Gledalac' }), q = run(11, 25); await a.req('run:submit', q); const d = await until(() => a.last('net:run:done'), 20000); A.equal(d.score, q.score); A.deepEqual(d.up.sort(), ['all', 'day', 'month', 'week']);
  const K = S.app.boards.keys(Date.now()); for (const k of Object.values(K)) { const v = await S.store.get('leaderboard/v2/' + k + '/takmicar'); A.equal(v.score, q.score); A.equal(v.name, 'Takmicar'); } await until(() => b.got('net:lb').some(l => l.includes('month')), 4000, 'obaveštenje drugom igraču');
  const ts = (await S.store.get('leaderboard/v2/' + K.month + '/takmicar')).ts; await a.req('run:submit', Object.assign({}, q, { id: 'opetistatrka' })); await until(() => a.got('net:run:done').length === 2, 20000); A.equal((await S.store.get('leaderboard/v2/' + K.month + '/takmicar')).ts, ts, 'isti rezultat ne menja red');
  await a.req('name:set', { n: 'Sampion' }); A.equal((await S.store.get('leaderboard/v2/' + K.month + '/takmicar')).name, 'Sampion'); const o = run(12, 20); o.at = Date.now() - 40 * 864e5; await b.req('run:submit', o); const e = await until(() => b.last('net:run:done'), 20000); A.deepEqual(e.up, ['all'], 'trka iz prošlog meseca ne ulazi u ovaj');
});
test('classic: lažan rezultat i neispravan zapis ne prolaze', async t => {
  const S = await start(t), c = await S.client('varalica', { name: 'Varalica' }), q = run(21, 15); await c.req('run:submit', Object.assign({}, q, { score: 999999 })); const d = await until(() => c.last('net:run:done'), 20000); A.equal(d.score, q.score); A.equal((await S.store.get('leaderboard/v2/all/varalica')).score, q.score); A.ok(S.sus.some(x => x[1] === 'run-desync'));
  const bad = (o, w) => c.fails('run:submit', Object.assign({}, q, { id: 'x' + Math.random().toString(36).slice(2, 10) }, o)).then(r => A.equal(r, w)); await bad({ v: 3 }, 'old'); await bad({ log: '5Z' }, 'badrun'); await bad({ cfg: { m: 'classic' } }, 'badrun'); await bad({ cfg: Object.assign({}, q.cfg, { r: ['nemamape'] }) }, 'badrun'); await bad({ end: 999999 }, 'badrun'); await bad({ log: '???' }, 'bad');
});
test('mesečna lista: jedan red po igraču, meseci su odvojeni', async t => {
  const S = await start(t), B = S.app.boards, m1 = Date.UTC(2027, 0, 31, 22, 59), m2 = Date.UTC(2027, 0, 31, 23, 1); A.equal(B.keys(m1).month, 'month/2027-01'); A.equal(B.keys(m2).month, 'month/2027-02', 'ponoć po Beogradu');
  await B.run('u1', 'Prvi', 500, 30, m1, m1); await B.run('u1', 'Prvi', 300, 30, m1, m1); await B.run('u2', 'Drugi', 500, 30, m1, m1 + 1000); await B.run('u1', 'Prvi', 200, 30, m2, m2); const jan = await S.store.get('leaderboard/v2/month/2027-01'), feb = await S.store.get('leaderboard/v2/month/2027-02'); A.equal(Object.keys(jan).length, 2); A.equal(jan.u1.score, 500); A.ok(jan.u1.ts < jan.u2.ts); A.equal(feb.u1.score, 200);
  await B.run('u3', 'Treci', 900, 30, m1, m2); A.equal((await S.store.get('leaderboard/v2/month/2027-01')).u3.score, 900, 'završena minut pre ponoći važi za stari mesec'); A.equal((await S.store.get('leaderboard/v2/month/2027-02')).u3, undefined);
});

/* ── Dnevni izazov ── */
const dstart = async c => { const q = await c.req('daily:start'); return q; }, clock = () => { const k = { off: 0 }; k.now = () => Date.now() + k.off; return k; };
test('dnevni izazov: jedan pokušaj, drugi je odbijen i sa drugog uređaja', async t => {
  const k = clock(), S = await start(t, { now: k.now }), c = await S.client('dan1', { name: 'Dan1' }); A.equal((await c.req('daily:get')).me, null); const q = await dstart(c), r = play('daily', { daily: q }, 12); k.off += 6e5; const z = await c.req('daily:push', { day: q.day, sid: q.sid, i: 0, log: r.log, t: r.end, end: 'over' }); A.equal(z.done, true); A.equal(z.me.score, r.score); A.equal(z.me.rank.pct, null, 'premalo igrača za procenat');
  A.equal(await c.fails('daily:start'), 'dailydone'); const c2 = await S.client('dan1', { name: 'Dan1' }); A.equal(await c2.fails('daily:start'), 'dailydone'); A.equal((await c2.req('daily:get')).me.score, r.score); A.equal((await S.store.get(`leaderboard/v2/daily/${q.day}/dan1`)).score, r.score);
  k.off += N.bgDayStart(q.day + 1) - k.now() + 1000; const n = await c2.req('daily:get'); A.equal(n.day, q.day + 1); A.equal(n.me, null); A.notEqual((await dstart(c2)).seed, q.seed, 'sutra je nova staza');
});
test('dnevni izazov: istovremeni početak na dva uređaja daje isti pokušaj', async t => {
  const S = await start(t), c = await S.client('dan2', { name: 'Dan2' }), r = await Promise.allSettled([1, 2, 3].map(() => dstart(c))); A.ok(r.every(x => x.status === 'fulfilled')); A.equal(new Set(r.map(x => x.value.seed)).size, 1); A.equal(r.filter(x => !x.value.resumed).length, 1); const sid = r.map(x => x.value.sid), a = await S.store.get(`mp/daily/${tick.day}/a/dan2`), day = r[0].value.day;
  const st = await Promise.all(sid.map(s => c.fails('daily:push', { day, sid: s, i: 0, log: '', t: 10 }))); A.deepEqual(st.filter(x => x === 'moved').length, 2, 'važi samo poslednja kartica'); A.ok(sid.includes(a.sid));
});
test('dnevni izazov: prekid i ponovno pokretanje servera nastavljaju istu trku', async t => {
  const k = clock(), store = new MemoryStore(); let S = await boot({ store, now: k.now }), c = await S.client('dan3', { name: 'Dan3' }); const q = await dstart(c), r = play('daily', { daily: q }, 20), L = N.unpackLog(r.log), half = Math.floor(L.length / 4) * 2, tk = L[half - 2] + 1; k.off += 6e5; await c.req('daily:push', { day: q.day, sid: q.sid, i: 0, log: N.packLog(L.slice(0, half)), t: tk }); await S.stop();
  S = await start(t, { store, now: k.now }); c = await S.client('dan3', { name: 'Dan3' }); const p = await dstart(c); A.equal(p.resumed, true); A.equal(p.tick, tk); A.equal(p.log, N.packLog(L.slice(0, half))); A.equal(p.seed, q.seed);
  A.equal(await c.fails('daily:push', { day: q.day, sid: q.sid, i: 0, log: '', t: tk }), 'moved'); const z = await c.req('daily:push', { day: p.day, sid: p.sid, i: half / 2, log: N.packLog(L.slice(half)), t: r.end, end: 'over' }); A.equal(z.me.score, r.score, 'rezultat je isti kao da prekida nije bilo');
});
test('dnevni izazov: odustajanje troši pokušaj, a nastavljanje ima granicu', async t => {
  const k = clock(), S = await start(t, { now: k.now }), c = await S.client('dan4', { name: 'Dan4' }), q = await dstart(c); k.off += 6e4; const z = await c.req('daily:push', { day: q.day, sid: q.sid, i: 0, log: '', t: 200, end: 'quit' }); A.equal(z.done, true); A.equal(await c.fails('daily:start'), 'dailydone');
  const e = await S.client('dan5', { name: 'Dan5' }); S.app.B.dst.cap = 1e6; let r = await dstart(e), n = 0; while (!r.done && n++ < 9) r = await dstart(e); A.equal(n, S.app.daily.RESUMES + 1); A.equal(r.me.st, 'done');
});
test('dnevni izazov: brža trka od stvarnog vremena i izmenjen zapis se odbijaju', async t => {
  const k = clock(), S = await start(t, { now: k.now }), c = await S.client('dan6', { name: 'Dan6' }), q = await dstart(c); A.equal(await c.fails('daily:push', { day: q.day, sid: q.sid, i: 0, log: '', t: 120 * 60 }), 'bad'); k.off += 6e5; await c.req('daily:push', { day: q.day, sid: q.sid, i: 0, log: '', t: 240 }); A.equal(await c.fails('daily:push', { day: q.day, sid: q.sid, i: 0, log: '5A', t: 300 }), 'bad', 'komanda u već odigranom delu'); A.ok(S.sus.length >= 2);
});
test('dnevni izazov: procenat je tačan, izjednačeni se ne broje kao pobeđeni', async t => {
  const S = await start(t), d = tick.day, D = S.app.daily; for (const [u, s] of [['a1', 10], ['a2', 20], ['a3', 30], ['a4', 40], ['a5', 40], ['a6', 50]]) await S.store.set(`mp/daily/${d}/a/${u}`, { st: 'done', s }); A.deepEqual(await D.rank(d, 'a4'), { others: 5, lower: 3, same: 1, place: 2, pct: 60 }); A.deepEqual(await D.rank(d, 'a1'), { others: 5, lower: 0, same: 0, place: 6, pct: 0 }); A.equal((await D.rank(d, 'a6')).pct, 100);
});
test('dnevni izazov: pokušaj koji je ostao otvoren zaključuje se posle ponoći', async t => {
  const k = clock(), S = await start(t, { now: k.now }), c = await S.client('dan7', { name: 'Dan7' }), q = await dstart(c); k.off += 3e5; await c.req('daily:push', { day: q.day, sid: q.sid, i: 0, log: '', t: 360 }); k.off += N.bgDayStart(q.day + 1) - k.now() + 3 * 36e5; await S.app.daily.sweep(); const a = await S.store.get(`mp/daily/${q.day}/a/dan7`); A.equal(a.st, 'done'); A.ok(a.s >= 0);
});
test('čišćenje: uklanja samo tačno navedene redove i čuva kopiju', async () => {
  const s = new MemoryStore(), row = (name, score) => ({ name, score }), log = { info() {}, error() {} }, mig = require('../src/migrate'); s.d.leaderboard = { free: { p1: row('baki', 46349), p2: row('baki', 46350), p3: row('Aleki', 15330), p4: row('aleki2', 15330), p5: row('iva', 1) }, paid: { p1: row('baki 💰', 47083) }, v2: { all: { u1: row('baki', 21911), u2: row('baki', 42202), u3: row('nena', 2140), u4: row('nena', 17040) } } };
  const P = mig.planClean(s.d.leaderboard); A.equal(P.hit.length, 5); await mig(s, log); A.deepEqual(Object.keys(s.d.leaderboard.free), ['p2', 'p4', 'p5']); A.deepEqual(Object.keys(s.d.leaderboard.v2.all), ['u2', 'u4']); A.equal(Object.keys(await s.get('mp/archive/cleanup-6')).length, 5); A.deepEqual(await mig(s, log), {}, 'drugi put ne radi ništa');
});
