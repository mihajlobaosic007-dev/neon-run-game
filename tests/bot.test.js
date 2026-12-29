// Bot sa ljudskim vremenom reakcije igra pravu simulaciju. Ako pogine bez greške u planu, staza nije fer.
const load = require('./harness');
const N = load(['core', 'maps', 'path', 'data', 'save', 'progress', 'challenges', 'forks', 'powerups', 'track', 'game']);
N.Save.load();
const G = N.Game, ev = {};
['hurt', 'death', 'near', 'perfect', 'bounce', 'fork', 'route', 'merge', 'puGet', 'puFull', 'event', 'eventEnd', 'bossStart', 'bossEnd', 'world', 'power', 'item', 'coin', 'timeUp', 'comboLost'].forEach(e => N.on(e, a => { ev[e] = (ev[e] || 0) + 1; if (e === 'power') ev['p_' + a] = (ev['p_' + a] || 0) + 1; if (e === 'eventEnd') ev['e_' + a.id] = (ev['e_' + a.id] || 0) + 1; if (e === 'death' || e === 'hurt') ev.last = a.t; }));

const bot = require('./botplan')(N);
function play(mode, seed, maxT, world) {
  G.start(mode, { seed, world }); bot.reset(); let t = 0;
  while (G.state === 'run' && t < maxT) { bot.step(); if (mode === 'survival' && G.fuel < 40) G.fuel = 100; G.update(1 / 60); t += 1 / 60; }
  return { t, dist: G.dist, state: G.state, hits: G.run.hits, run: G.run };
}
let bad = 0, total = 0, km = 0, rej = 0, rows = 0;
const only = process.argv[2], from = +process.argv[3] || 0, step = +process.argv[4] || 1; // npr. `classic 1 3` = svaka treća trka, za puštanje u delovima
const runs = [['classic', 24, 300], ['time', 15, 200], ['coin', 15, 80], ['survival', 20, 300], ['boss', 12, 300], ['daily', 12, 240], ['course', 24, 300]].filter(r => !only || r[0] === only);
for (const [mode, n, maxT] of runs) {
  let died = 0, sum = 0, time = 0, coins = 0, sc = 0, boss = 0;
  for (let s = from; s < n; s += step) { const r = play(mode, s * 7919 + 13, maxT, undefined); total++; sum += r.dist; r.run.chs.forEach(c => { ev['ch_' + c] = (ev['ch_' + c] || 0) + 1; }); time += r.t; coins += r.run.coins + r.run.bonusCoins; sc += r.run.score; boss += r.run.bosses; if (r.hits) { died++; bad++; console.log('  udarac', mode, 'seed', s * 7919 + 13, 'dist', r.dist.toFixed(0), r.run.cause, G.map.id, G.ch ? G.ch.id + G.ch.lvl : '', G.seg && G.seg.q ? G.seg.q.src : G.seg && G.seg.k); } rej += G.track.rejected; }
  km += sum; console.log(mode.padEnd(9), 'trka', n, '| sa udarcem', died, '| prosek', (sum / n).toFixed(0), 'm', (time / n).toFixed(0), 's | novčići/min', (coins / time * 60).toFixed(0), '| poeni', (sc / n).toFixed(0), '| bosova', (boss / n).toFixed(1));
}
console.log(JSON.stringify(ev)); console.log('ukupno km', (km / 1000).toFixed(0), 'odbijeni redovi', rej);
console.log(bad ? `NEUSPEH: ${bad}/${total}` : 'OK: nijedan neizbežan sudar'); process.exit(bad ? 1 : 0);
