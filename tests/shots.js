// Slike iz igre za vizuelnu proveru: node tests/shots.js izlaz.jpg "mapa@sekunde" "mapa#izazov+sek" ... (robot igra do traženog trenutka)
const { open } = require('./browser'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const [out, ...jobs] = process.argv.slice(2), land = process.env.LAND, W = land ? 844 : 390, H = land ? 390 : 844, q = process.env.Q || 'high', b = await open({ view: { width: W, height: H, deviceScaleFactor: 1 } }), dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'nr-'));
  await b.page.evaluate(n => { window.__fr = n; }, +(process.env.FR || 160)); await b.page.addScriptTag({ path: path.join(__dirname, 'botplan.js') }); await b.page.evaluate(q => { const N = NR; N.Main.manual = true; N.Save.data.settings.quality = q; N.Main.applySettings(); document.querySelector('#ui').style.display = 'none'; }, q); let i = 0;
  for (const j of jobs) {
    const [, map, k, rest] = j.match(/^(\w+)([@#])(.+)$/), r = await b.page.evaluate((map, k, rest) => {
      const N = NR, G = N.Game, bot = NRBot(N), fr = window.__fr, [ch, off] = rest.split('+'), want = k === '#' ? ch : null, sec = k === '#' ? +(off || 1) : +rest; let seed = 7, pre = null; const m = N.mapById(map), old = m.ch; if (want) m.ch = [want]; document.querySelector('#over').innerHTML = '';
      G.start(N.SHOTMODE || 'course', { map, seed }); bot.reset(); let t = 0, t0 = null, n = 0; while (n++ < 60000) { G.grace = 0; bot.step(); G.update(1 / 60); t += 1 / 60; if (G.state !== 'run') break; if (want) { if (G.ch && G.dist > G.ch.cp && t0 === null) t0 = t; if (t0 !== null && t - t0 >= sec) break; } else if (t >= sec) break; }
      m.ch = old; for (let i = 0; i < fr; i++) N.View.frame(1 / 60); N.Hud.show(true); N.Hud.update(); return { d: Math.round(G.dist), st: G.state, c: G.ch && G.ch.id, s: N.R.stats(), y: N.View.org.y.toFixed(1) };
    }, map, k, rest); console.log(j, JSON.stringify(r)); await b.sleep(60); await b.page.screenshot({ path: path.join(dir, String(i++).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 88 });
  }
  console.log([...new Set(b.log)].slice(0, 12).join('\n')); await b.close(); const c = Math.min(i, land ? 2 : 4), w = land ? 700 : 340; execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, '%03d.jpg'), '-vf', `scale=${w}:-1,tile=${c}x${Math.ceil(i / c)}:padding=4`, '-frames:v', '1', out]); fs.rmSync(dir, { recursive: true });
})().catch(e => { console.error(e); process.exit(1); });
