// Više mečeva zaredom na istoj vezi, preko mreže sa kašnjenjem – ono što pravi igrači rade
const { describe, it: test } = require('node:test'), A = require('node:assert/strict'), net = require('net'), { boot } = require('./boot'), { Client, until, sleep } = require('./client');
/* Posrednik koji svaku poruku zadrži base..base+jit ms, redosled ostaje isti (kao mobilna mreža) */
const slow = (port, base, jit) => new Promise(r => { const all = new Set(), s = net.createServer(a => { const b = net.connect(port, '127.0.0.1'); for (const [x, y] of [[a, b], [b, a]]) { let last = 0; all.add(x); x.on('error', () => {}); x.on('data', d => { last = Math.max(last, Date.now() + base + Math.random() * jit); setTimeout(() => y.writable && y.write(d), last - Date.now()); }); x.on('close', () => { all.delete(x); setTimeout(() => y.destroy(), base + jit); }); } }); s.listen(0, '127.0.0.1', () => r({ port: s.address().port, stop: () => { for (const x of all) x.destroy(); s.close(); } })); });
const pairUp = async (S, port, t) => { const l = [new Client(port, 'prvi'), new Client(port, 'drugi')]; t.after(() => l.forEach(c => c.close())); await Promise.all(l.map(c => c.connect())); return l; };
const check = (l, i, maxSync) => { const e = l.map(c => c.got('live:end')[i]), y = l.map(c => c.got('net:m:sync').length); console.log('   meč', i + 1, 'poništen', e[0].void, 'poeni', e[0].rows.map(r => r.score).join('/'), 'vraćanja', y.join('/')); A.equal(e[0].void, false, 'meč ' + (i + 1) + ' nije poništen'); A.ok(e[0].rows.every(r => r.score > 50 && !r.out), JSON.stringify(e[0].rows.map(r => [r.score, r.out]))); A.ok(y.every(n => n <= maxSync), 'vraćanja ' + y); };
describe('live-series', { concurrency: 4 }, () => {
for (const [mode, lim] of [['race', 13], ['arena', 13], ['coop', 13]]) test('tri meča zaredom, spora mreža: ' + mode, async t => {
  const S = await boot({ limits: { [mode]: lim } }), P = await slow(S.port, 40, 70); t.after(async () => { P.stop(); await S.stop(); }); const l = await pairUp(S, P.port, t); const { room } = await l[0].req('room:create', { mode }); await l[1].req('room:join', { code: room.code });
  for (let i = 0; i < 3; i++) { await l[1].req('room:ready', { v: true }); await sleep(200); await l[0].req('room:start'); await until(() => l.every(c => c.got('live:end').length > i), 28000, 'kraj meča ' + (i + 1)); check(l, i, 0); await sleep(300); }
});
test('usklađivanje usred meča ne pokreće lanac novih', async t => {
  const S = await boot({ limits: { race: 14 } }), P = await slow(S.port, 40, 70); t.after(async () => { P.stop(); await S.stop(); }); const l = await pairUp(S, P.port, t); await Promise.all(l.map(c => c.req('q:join', { q: 'race' }))); await until(() => l.every(c => c.L.st === 'play'), 12000); await sleep(4000); await l[0].req('m:sync'); await sleep(2500); await l[0].req('m:sync'); await until(() => l.every(c => c.got('live:end').length), 25000, 'kraj'); check(l, 0, 2);
});
});
