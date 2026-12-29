/* NEON RUN – pokretanje, petlja, prilagođavanje kvaliteta, životni ciklus stranice */
'use strict';
(function (N) {
  const M = N.Main = { fps: 60, auto: 'medium' }, $ = s => document.querySelector(s), G = N.Game;
  let last = 0, acc = 0, cnt = 0, slow = 0, fast = 0, lock = null, stopped = false;

  /* Kvalitet: 'auto' kreće od srednjeg i menja nivo tek kad je merenje stabilno */
  M.applySettings = () => {
    const s = N.Save.data.settings, q = s.perf ? 'low' : s.quality === 'auto' ? M.auto : s.quality; N.R.q = N.R.QUALITY[q]; M.level = q; if (s.quality !== 'auto' || s.perf) N.R.scale = 1;
    N.Audio.volumes(); document.documentElement.classList.toggle('calm', s.reduced); document.documentElement.classList.toggle('lite', q === 'low');
  };
  function adapt(dt) {
    acc += dt; cnt++; if (acc < 1.5) return; const f = M.fps = cnt / acc; acc = 0; cnt = 0; const s = N.Save.data.settings; if (s.quality !== 'auto' || s.perf || document.hidden) return;
    if (f < 50) { slow++; fast = 0; } else { slow = 0; fast = f > 57 ? fast + 1 : 0; }
    if (slow >= 2) {
      slow = 0; if (M.fixed) return;
      if (M.tried && f < M.tried.f * 1.12) { M.auto = M.tried.auto; N.R.scale = M.tried.scale; M.fixed = true; M.applySettings(); return; } // niži kvalitet nije pomogao: ekran ili štednja baterije drže 30/40 Hz
      const was = { f, auto: M.auto, scale: N.R.scale }; if (M.auto === 'high') M.auto = 'medium'; else if (M.auto === 'medium' && N.R.scale > .8) N.R.scale = .75; else if (M.auto === 'medium') { M.auto = 'low'; N.R.scale = 1; } else return;
      M.tried = was; M.cap = true; M.applySettings();
    }
    else if (fast >= 4 && !M.cap && M.auto === 'medium' && G.state !== 'run') { M.auto = 'high'; fast = 0; M.applySettings(); }
  }

  function loop(t) {
    if (stopped) return; requestAnimationFrame(loop); if (document.hidden) { last = t; return; } const dt = Math.min((t - last) / 1000 || 0, .1); last = t; if (dt <= 0) return;
    if (!M.manual) G.update(dt); N.MpHud.update();
    if (N.View.mode === 'run' && G.run && ['run', 'dying', 'ending'].includes(G.state)) { N.Hud.update(); N.PuHud.update(); N.MiniMap.update(t); const b = G.boss && G.boss.state === 'fight'; N.Audio.mood(b ? 3 : G.ev || G.speed > 21 || G.mode === 'survival' ? 2 : 1); }
    const on = G.state === 'run'; N.Audio.hold('god', on && G.god > 0); N.Audio.hold('aegis', on && G.aegis > 0);
    N.View.frame(dt); adapt(dt);
  }

  /* Ekran ne sme da se ugasi usred trke */
  M.wake = async on => { try { if (on && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { await lock.release(); lock = null; } } catch (e) { lock = null; if (e.name !== 'NotAllowedError') console.warn('[wake]', e.message); } };
  const fail = (t, s) => { const b = $('#boot'); b.className = 'err'; b.innerHTML = `<b>${t}</b><p>${s}</p>`; };

  M.boot = () => {
    N.Save.load(); const cv = $('#gl');
    try { if (!N.View.setup(cv)) return fail('Ovaj pregledač ne podržava 3D prikaz', 'Potreban je WebGL2: iOS 15 ili noviji, ili ažuriran Chrome. Tvoj napredak je sačuvan.'); } catch (e) { console.error(e); return fail('Igra nije mogla da se pokrene', 'Osveži stranicu. Ako se ponovi, ažuriraj pregledač. Tvoj napredak je sačuvan.'); }
    N.Ghost.load(); M.applySettings(); N.Hud.setup(); N.PuHud.setup(); N.MiniMap.setup(); N.MpHud.setup(); N.PuView.setup(); N.Live.bind(); N.Cloud.bind(); N.UI.setup(); N.Input.setup($('#stage')); N.Audio.bind();
    ['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(e => window.addEventListener(e, N.Audio.unlock, { passive: true }));
    const back = N.Progress.recoverPending(); const w = N.Save.data.worlds; N.View.menuWorld = w.length ? N.WORLDS.findIndex(x => x.id === w[Math.floor(Math.random() * w.length)]) : 0; N.World.snap(N.View.menuWorld);
    N.UI.show('menu'); N.Board.init(); N.Mp.boot(); requestAnimationFrame(t => { last = t; loop(t); setTimeout(() => $('#boot').classList.add('out'), 120); setTimeout(() => $('#boot').remove(), 700); });
    const st = N.Save.status, T = (a, b) => setTimeout(() => N.UI.toast(N.ICON.check, a, b), 900);
    if (st === 'migrated') T('Napredak je prenet', 'Rekord, novčići i skinovi iz stare verzije su tu.'); else if (st === 'backup' || st === 'repaired') T('Napredak je popravljen', 'Učitana je poslednja ispravna kopija.'); else if (back) T('Prekinuta trka', `Vraćeno je ${back} novčića.`);

    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'run' && !G.mp) N.UI.pause(); N.Save.write(); N.Audio.sleep(true); } else { last = performance.now(); if (N.Audio.ready) N.Audio.sleep(false); if (G.state === 'pause') M.wake(true); } });
    window.addEventListener('pagehide', () => { if (G.run && !G.run.settled && !G.run.mp) N.Progress.stash(G.run); else N.Save.write(); });
    window.addEventListener('storage', e => { if (e.key === N.SAVE_KEY && e.newValue && !['run', 'pause', 'dying', 'ending'].includes(G.state)) { if (N.Save.adopt(e.newValue)) { M.applySettings(); if (N.UI.cur && N.UI.cur !== 'results') N.UI.redraw(); } } });
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(e => console.warn('[sw]', e.message));
  };
  M.boot();
})(window.NR);
