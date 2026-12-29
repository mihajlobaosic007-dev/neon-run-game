/* NEON RUN – ulaz: prevlačenje (reaguje čim prst pređe prag), dupli dodir za Dash, dugmad, tastatura */
'use strict';
(function (N) {
  const I = N.Input = {}, G = N.Game, act = { left: () => G.input(1), right: () => G.input(2), up: () => G.input(3), down: () => G.input(4), dash: () => G.input(5), abA: () => G.input(6), abB: () => G.input(7), pu0: () => N.PuHud.press(0), pu1: () => N.PuHud.press(1), puX: () => N.PuHud.leave(), puR0: () => N.PuHud.swap(0), puR1: () => N.PuHud.swap(1) };
  let tapT = 0, tapX = 0; const pts = new Map();
  I.setup = stage => {
    const lim = () => N.clamp(Math.min(window.innerWidth, 480) * .06, 18, 30) / N.Save.data.settings.sens;
    const down = e => { if (G.state !== 'run') return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, last: '', moved: false }); if (stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (x) { console.warn('[input]', x.message); } } }; stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p || G.state !== 'run') return; const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const q of list.length ? list : [e]) {
        const dx = q.clientX - p.x, dy = q.clientY - p.y, ax = Math.abs(dx), ay = Math.abs(dy), T = lim(), d = ax > ay ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
        // isti smer u istom potezu traži duži pomak, da se ne pređu dve trake slučajno
        if (Math.max(ax, ay) > T * (p.last === d ? 2.7 : 1) && Math.max(ax, ay) > Math.min(ax, ay) * 1.15) { act[d](); p.last = d; p.moved = true; p.x = q.clientX; p.y = q.clientY; }
      }
    });
    const end = e => { const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId); if (p.moved || e.type === 'pointercancel' || e.timeStamp - p.t > 230) return; if (e.timeStamp - tapT < 320 && Math.abs(e.clientX - tapX) < 70) { tapT = 0; act.dash(); } else { tapT = e.timeStamp; tapX = e.clientX; } };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    document.querySelectorAll('[data-ctl]').forEach(b => { if (b.classList.contains('ps')) return; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (G.state !== 'run') return; act[b.dataset.ctl](); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); }); b.addEventListener('click', e => e.stopPropagation()); });
    /* Moći: rade u trenutku dodira, bez čekanja da se prst podigne. Cela površina oko oba mesta je osetljiva; prazno mesto se ponaša kao staza. */
    const slots = document.getElementById('p-slots'); slots.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (G.state !== 'run') return; const i = N.PuHud.hit(e.clientX, e.clientY); if (i < 0) return down(e); const b = slots.children[i]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); N.PuHud.press(i); }); slots.addEventListener('click', e => e.stopPropagation());
    const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down', ShiftLeft: 'dash', ShiftRight: 'dash', KeyE: 'dash', KeyJ: 'abA', Digit1: 'abA', KeyK: 'abB', Digit2: 'abB', KeyQ: 'pu0', Digit3: 'pu0', KeyF: 'pu1', Digit4: 'pu1' };
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) N.emit('escape', e.code); return; }
      const k = KEY[e.code]; if (!k || G.state !== 'run') return; e.preventDefault(); if (!e.repeat) act[k]();
    });
    // bez pomeranja stranice, zumiranja i menija na dugi pritisak
    ['gesturestart', 'gesturechange'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('.scroll,input')) { if (e.cancelable) e.preventDefault(); } }, { passive: false });
  };
  I.reset = () => pts.clear();
})(window.NR);
