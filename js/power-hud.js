/* NEON RUN – moći na ekranu: dva mesta u torbi, ponuda za zamenu, najava napada, tajmeri i izbor putanje.
   DOM se dira samo kad se vrednost promeni. */
'use strict';
(function (N) {
  const H = N.PuHud = {}, G = N.Game, U = N.PU, I = N.ICON, P = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`; let el = {}, last = {}, chips = {}, skip = null, at = 0;
  Object.assign(I, {
    tele: P('<ellipse cx="7" cy="12" rx="3.500" ry="8.500"/><path d="M11 12h10M17 8l4 4-4 4"/>'), god: P('<circle cx="12" cy="12" r="9.500"/><path d="M12 6l1.700 3.900 4.300.4-3.200 2.800.9 4.200-3.700-2.200-3.700 2.200.9-4.200L6 10.300l4.300-.4z" fill="currentColor"/>'), mine: P('<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 2.500V7M12 17v4.500M2.500 12H7M17 12h4.500M5.300 5.300l3.200 3.200M15.500 15.500l3.200 3.200M18.700 5.300l-3.200 3.200M8.500 15.500l-3.200 3.200"/>'),
    ice: P('<path d="M12 2.500l8.200 4.750v9.500L12 21.500l-8.200-4.750v-9.500zM12 7v10M7.700 9.500l8.600 5M16.300 9.500l-8.600 5"/>'), aegis: P('<circle cx="12" cy="12" r="9.500"/><path d="M12 6.500l4.500 1.700c0 4-1.500 7-4.500 9-3-2-4.500-5-4.500-9z"/>'), glitch: P('<path d="M3 6h11M9 10h12M3 14h9M7 18h13M18 6h3M3 10h2M16 14h5"/>'), swap: P('<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>'), rewind: P('<path d="M11 5l-8 7 8 7zM21 5l-8 7 8 7z" fill="currentColor"/>')
  });
  const set = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } }, CHIP = { god: ['god', '#ffc93c', () => U.DEF.god.dur], aegis: ['aegis', '#ffb02e', () => U.DEF.aegis.dur], glitch: ['glitch', '#d14bff', () => U.DEF.glitch.dur], slowT: ['slow', U.GREEN, () => U.SLOW], stun: ['bolt', '#8fc4ff', () => U.STUN[G.stunK] || 1] };
  const offered = () => G.offer && G.offer !== skip && U.OFFER - G.offer.t > .3; // u prvom trenutku dodir još važi kao „iskoristi“, da se moć ne zameni slučajno
  H.press = i => { if (G.state !== 'run') return; if (G.inv[i]) { N.UI.buzz(12); G.input(8 + i); } }; // dodir uvek i odmah koristi moć
  H.swap = i => { if (G.state === 'run' && offered()) { G.input(10 + i); N.UI.buzz(12); } };
  /* Mesto na koje je igrač ciljao: najbliže dodiru, ako u njemu ima moći */
  H.hit = (x, y) => { let b = -1, d = 1e9; for (let i = 0; i < 2; i++) { const r = el.s[i].b.getBoundingClientRect(), q = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (q < d) { d = q; b = i; } } return G.inv[b] ? b : -1; };
  H.leave = () => { skip = G.offer; };

  H.setup = () => {
    const mk = (id, html, to = document.getElementById('hud')) => { const d = document.createElement('div'); d.id = 'p-' + id; d.innerHTML = html; to.appendChild(d); el[id] = d; return d; }, card = s => `<div class="${s}"><i>${I[s === 'l' ? 'left' : 'right']}</i><span><em>${s === 'l' ? 'LEVO' : 'DESNO'}</em><b></b><small></small></span></div>`;
    mk('slots', [0, 1].map(i => `<button class="ps" data-ctl="pu${i}" aria-label="Moć ${i + 1}"><i></i><em></em><kbd>${'QF'[i]}</kbd></button>`).join('')); mk('offer', `<i></i><span><b></b><small>Zameni:</small></span><button class="rp" data-ctl="puR0" aria-label="Zameni prvu moć"></button><button class="rp" data-ctl="puR1" aria-label="Zameni drugu moć"></button><button data-ctl="puX" aria-label="Ostavi">${I.x}</button><u></u>`); mk('alert', '<i></i><span></span><u></u>'); mk('fork', card('l') + card('r'));
    el.s = [...el.slots.children].map(b => ({ b, i: b.firstElementChild, e: b.children[1] })); el.offer.hidden = el.alert.hidden = el.fork.hidden = true;
    const pow = document.getElementById('h-pow'); for (const k in CHIP) { const d = document.createElement('div'); d.className = 'pw'; d.hidden = true; d.style.setProperty('--c', CHIP[k][1]); d.innerHTML = `<svg viewBox="0 0 44 44" class="ring"><circle cx="22" cy="22" r="19"/><circle cx="22" cy="22" r="19" class="v"/></svg><i>${I[CHIP[k][0]]}</i>`; pow.appendChild(d); chips[k] = { d, v: d.querySelector('.v'), i: d.querySelector('i') }; }
    N.on('start', () => { last = {}; skip = null; at = 0; el.slots.hidden = !U.has(G.mode); el.alert.hidden = true; });
    N.on('puAlert', (k, from, sec) => { const d = U.DEF[k]; el.alert.hidden = false; el.alert.style.setProperty('--c', d.color); el.alert.firstElementChild.innerHTML = I[d.icon]; el.alert.children[1].textContent = `${d.name} · ${from}`; const u = el.alert.lastElementChild; u.style.animation = 'none'; void u.offsetWidth; u.style.animation = `pbar ${sec}s linear both`; at = performance.now() + sec * 1000 + 150; });
    N.on('puGet', (s, i) => { const b = el.s[i].b; b.classList.remove('got'); void b.offsetWidth; b.classList.add('got'); });
  };

  H.update = () => {
    if (!G.inv || !el.s) return;
    for (let i = 0; i < 2; i++) { const s = G.inv[i], q = el.s[i]; set('s' + i, s ? s.id + s.red : '', v => { q.b.classList.toggle('has', !!v); q.i.innerHTML = v ? I[U.DEF[s.id].icon] : ''; q.e.textContent = v ? U.DEF[s.id].short : ''; q.b.style.setProperty('--c', v ? U.colorOf(s) : '#8a8fc0'); q.b.setAttribute('aria-label', v ? U.DEF[s.id].name : 'Prazno mesto za moć'); }); set('w' + i, !!(s && s.pend) || (G.stun > 0 || !!G.rw) && !!s, v => q.b.classList.toggle('wait', v)); }
    const o = G.offer && G.offer !== skip ? G.offer : null; set('of', o ? o.id + o.red : '', v => { el.offer.hidden = !v; el.slots.classList.toggle('pick', !!v); if (v) { const d = U.DEF[o.id]; el.offer.style.setProperty('--c', U.colorOf(o)); el.offer.firstElementChild.innerHTML = I[d.icon]; el.offer.querySelector('b').textContent = d.name; el.offer.querySelectorAll('.rp').forEach((b, i) => { const a = G.inv[i]; b.innerHTML = a ? I[U.DEF[a.id].icon] : ''; b.style.color = a ? U.colorOf(a) : ''; }); } }); if (o) set('ot', Math.round(o.t * 20), v => { el.offer.lastElementChild.style.transform = `scaleX(${v / 20 / U.OFFER})`; });
    for (const k in CHIP) { const t = G[k], q = chips[k]; set('c' + k, t > 0, v => { q.d.hidden = !v; }); if (t > 0) { if (k === 'stun') set('sk', G.stunK, v => { q.i.innerHTML = I[v === 'mine' ? 'mine' : v]; q.d.style.setProperty('--c', v === 'ice' ? '#a6ecff' : v === 'mine' ? U.RED : '#8fc4ff'); }); set('v' + k, Math.round(t * 20), () => { q.v.style.strokeDashoffset = 119.4 * (1 - N.clamp(t / CHIP[k][2](), 0, 1)); }); } }
    if (at && performance.now() > at) { at = 0; el.alert.hidden = true; }
    /* izbor putanje: vidi se od najave do ulaska u granu */
    const f = G.fork, on = f && G.state === 'run' && G.dist < f.zl + 6; set('fk', on ? f.id : 0, v => { el.fork.hidden = !v; document.getElementById('hud').classList.toggle('forking', !!v); if (v) [f.L, f.R].forEach((q, i) => { const c = el.fork.children[i]; c.style.setProperty('--c', N.Forks.CSS[i]); c.querySelector('b').textContent = q.name; c.querySelector('small').textContent = q.hard ? 'Teža · brža · više nagrada' : 'Lakša · mirnija'; }); }); if (on) set('fc', G.br || G.choice || f.def, v => { el.fork.children[0].classList.toggle('on', v < 0); el.fork.children[1].classList.toggle('on', v > 0); });
  };
})(window.NR);
