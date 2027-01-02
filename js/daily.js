/* NEON RUN – Dnevni izazov na uređaju. Pokušaj otvara i zaključuje server (server/src/daily.js); ovde se samo šalju komande tokom trke
   i čuva kopija zapisa, da se ista trka nastavi posle prekida veze ili zatvorene kartice. */
'use strict';
(function (N) {
  const Y = N.Daily = { info: null, run: null, res: null, err: '' }, G = N.Game, KEY = 'neonDaily', X = () => N.Net, LS = { get() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.sid && o.day ? o : null; } catch (e) { return null; } }, set(o) { try { if (o) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch (e) { console.warn('[izazov]', e.message); } } };
  let iv = 0, sending = null, tries = 0;
  const need = async () => { if (X().state !== 'on') await X().connect(); };
  Y.get = async () => { await need(); await Y.sync(); Y.info = await X().req('daily:get'); if (Y.info.me && Y.info.me.st === 'done') Y.res = { day: Y.info.day, me: Y.info.me }; N.emit('daily', Y.info); return Y.info; };
  const keep = r => LS.set({ day: r.day, sid: r.sid, log: N.packLog(r.L), t: r.t, end: r.end });
  /* Pošalji ono što server još nema. Uvek je najviše jedan zahtev u vazduhu. */
  async function push(r) {
    if (sending) return sending; if (r.done) return; if (Y.run === r && !r.end) r.t = G.tick; const t = r.t, n = r.L.length / 2, end = r.end;
    sending = (async () => { try { const a = Object.assign({ day: r.day, sid: r.sid, i: r.i, log: N.packLog(r.L, r.i * 2), t }, end ? { end } : {}), q = await X().req('daily:push', a, 12000); tries = 0; if (q.done) { r.done = true; LS.set(null); Y.res = { day: r.day, me: q.me }; if (Y.run === r) finish(r); N.emit('daily:done', Y.res); } else r.i = Math.min(q.i, n); }
      catch (e) { if (['moved', 'nodaily', 'bad'].includes(e.code)) { r.done = true; r.err = e.code; LS.set(null); console.warn('[izazov]', e.code); if (Y.run === r) { finish(r); N.emit('daily:moved', e.code); } } else tries++; } finally { sending = null; } })();
    await sending; if (!r.done && X().state === 'on' && tries < 3 && (r.end && !end || (r.end && r.i < r.L.length / 2))) return push(r);
  }
  const finish = r => { clearInterval(iv); if (Y.run === r) { Y.run = null; G.onInput = null; } };
  /* Zapis koji je ostao od zatvorene kartice ili trke završene bez mreže */
  Y.sync = async () => { const o = LS.get(); if (!o || Y.run) return; const L = N.unpackLog(o.log); if (!L) return LS.set(null); await push({ day: o.day, sid: o.sid, L, i: 0, t: o.t, end: o.end || '' }); };
  Y.active = () => !!Y.run && !Y.run.done; Y.waiting = () => !!(LS.get() || {}).end;

  /* Otvori pokušaj ili nastavi započeti. Vraća 'new' | 'resume' | 'done' */
  Y.begin = async () => {
    await need(); await Y.sync(); const q = await X().req('daily:start', {}, 20000); if (q.done) { Y.res = { day: N.bgDay(X().now()), me: q.me }; return 'done'; }
    const r = Y.run = { day: q.day, sid: q.sid, L: N.unpackLog(q.log) || [], i: 0, t: q.tick, end: '', done: false }; r.i = r.L.length / 2; const old = r.L.slice();
    G.start('daily', { daily: { day: q.day, seed: q.seed, mods: q.mods, world: q.world } });
    if (q.tick > 0) { N.quiet = true; try { let i = 0; while (G.tick < q.tick && G.state !== 'over') { while (i < old.length && old[i] <= G.tick) { G.apply(old[i + 1]); i += 2; } G.stepTick(); } } finally { N.quiet = false; } N.emit('world', G.world, false); N.emit('map', G.map, false); } // isti koraci koje je server već video
    G.log = r.L; keep(r); let n = 0; G.onInput = () => { clearTimeout(r.tm); r.tm = setTimeout(() => push(r), 90); }; clearInterval(iv); iv = setInterval(() => { if (r.done) return finish(r); if (G.state === 'run') r.t = G.tick; if (++n % 3 === 0) keep(r); if (G.state === 'run' || r.end) push(r); }, 500); return q.tick > 0 ? 'resume' : 'new';
  };
  N.on('over', run => { const r = Y.run; if (!r || run.mode !== 'daily') return; r.t = G.tick; r.end = run.cause === 'quit' ? 'quit' : 'over'; G.onInput = null; clearTimeout(r.tm); keep(r); if (X().kicked) X().reopen().catch(() => {}); tries = 0; push(r); });
  N.on('death', () => { const r = Y.run; if (r && G.mode === 'daily') { r.t = G.tick; push(r); } });
  N.on('net:hello', () => { tries = 0; const r = Y.run; if (r && !r.done) push(r); else Y.sync(); }); N.on('pause', () => { const r = Y.run; if (r && G.mode === 'daily') { r.t = G.tick; keep(r); push(r); } });
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pagehide', () => { const r = Y.run; if (r && !r.done) { if (!r.end) r.t = G.tick; keep(r); } });
})(window.NR);
