/* NEON RUN – trka uživo na ekranu: protivnici na stazi, plasman, sposobnosti, energija tima, veza */
'use strict';
(function (N) {
  const H = N.MpHud = {}, G = N.Game, L = N.Live, M = N.MP, I = N.ICON, $ = id => document.getElementById(id), COL = H.COL = ['#22e6ff', '#ff4fae', '#ffd23e', '#4dff9a', '#a98bff', '#ff8a4c'];
  let el = {}, last = {}, rows = [], tags = [], len = 0, t0 = 0, lostT = 0; const set = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } }, P = () => G.p, name = s => (L.opp[s] ? L.opp[s].name : '?');
  const ab = (k, i) => `<button class="mab" data-ctl="${k}" data-ab="${i}"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="35"/><circle cx="40" cy="40" r="35" class="v"/></svg><i></i><em></em></button>`;

  H.setup = () => {
    const mk = (cls, id, html, to) => { const d = document.createElement('div'); d.id = id; d.className = cls; d.hidden = true; d.innerHTML = html; to.appendChild(d); el[id.slice(2)] = d; return d; }, hud = $('hud'), mid = hud.querySelector('.h-mid'), right = hud.querySelector('.h-right');
    mk('', 'm-bar', '<span></span><div></div>', mid); mk('', 'm-team', '<div class="tm"><i></i><div class="bar"><i></i></div></div><p></p>', mid); mk('', 'm-list', '', hud); mk('', 'm-net', '<i></i><b class="num"></b>', right); mk('', 'm-ab', ab('abA', 0) + ab('abB', 1), hud); mk('', 'm-feed', '', hud); mk('', 'm-wait', '', hud); mk('', 'm-count', '', hud); mk('', 'm-tags', '', hud);
    el.team.querySelector('.tm>i').innerHTML = I.heart; el.abs = [...el.ab.querySelectorAll('.mab')].map(b => ({ b, v: b.querySelector('.v'), i: b.querySelector('i'), e: b.querySelector('em') })); bind();
  };
  /* Dužina staze do cilja: ista mapa i isto seme daju istu stazu svima */
  const measure = m => { const T = new N.Track({ seed: m.seed, mode: 'race', map: m.map, recent: [], recentCh: [], mods: [], level: 10 }); let g = 0, f; while (g++ < 400 && !(f = T.segs.find(s => s.k === 'finish'))) T.gen(T.z + 1); return f ? f.z0 : 1100; };
  function open() {
    const m = L.m, mode = m.mode; last = {}; for (const k of ['bar', 'team', 'list', 'net', 'ab', 'feed', 'wait', 'count', 'tags']) el[k].hidden = false; el.bar.hidden = mode !== 'race'; el.team.hidden = mode !== 'coop'; el.ab.hidden = mode !== 'arena'; el.feed.textContent = ''; el.feed.className = ''; el.wait.className = ''; el.wait.innerHTML = ''; $('hud').classList.add('mp', 'mp-' + mode);
    if (mode === 'race') { len = measure(m); el.bar.querySelector('div').innerHTML = L.opp.map(o => `<i style="--c:${COL[o.slot]}" class="${o.me ? 'me' : ''}"></i>`).join('') + '<u></u>'; }
    el.list.innerHTML = L.opp.map(o => `<div data-s="${o.slot}" style="--c:${COL[o.slot]}" class="${o.me ? 'me' : ''}"><i></i><b>${N.esc(o.name)}</b><span class="num"></span><small></small></div>`).join(''); rows = L.opp.map(o => { const d = el.list.children[o.slot]; return { d, n: d.querySelector('span'), s: d.querySelector('small') }; });
    el.tags.innerHTML = L.opp.map(o => (o.me ? '' : `<div style="--c:${COL[o.slot]}"><b>${N.esc(o.name)}</b><small></small></div>`)).join(''); let j = 0; tags = L.opp.map(o => (o.me ? null : el.tags.children[j++]));
    if (mode === 'arena') { const l = M.loadout(L.me().loadout); ['a', 'b'].forEach((k, i) => { const A = M.ABIL[l[k]], q = el.abs[i]; q.i.innerHTML = I[A.icon]; q.e.textContent = A.name; q.b.style.setProperty('--c', A.color); q.b.setAttribute('aria-label', A.name); }); }
  }
  H.close = () => { for (const k of ['bar', 'team', 'list', 'net', 'ab', 'feed', 'wait', 'count', 'tags']) if (el[k]) el[k].hidden = true; const h = $('hud'); h.classList.remove('mp', 'mp-race', 'mp-coop', 'mp-arena'); };
  H.feed = (t, c = '#fff') => { el.feed.textContent = t; el.feed.style.color = c; el.feed.className = ''; void el.feed.offsetWidth; el.feed.className = 'go'; };
  const hearts = n => '♥'.repeat(Math.max(0, n)), fl = (o, b) => (o.fl & b) !== 0;

  /* Jednom po kadru */
  H.update = () => {
    if (!L.on || !G.mp || !el.list || el.list.hidden) return; const m = L.m, mode = m.mode, me = L.opp[m.slot], t = Math.max(0, G.tick / M.HZ), T = L.team;
    set('cnt', L.st === 'count' ? (L.left > 3 ? 0 : Math.ceil(L.left)) : -1, v => { el.count.innerHTML = v > 0 ? `<b class="cd num">${v}</b>` : v === 0 ? '<b class="rdy">Spremi se</b>' : ''; if (v > 0) N.Audio.play('count'); });
    if (mode === 'race') { const s = Math.floor(t); set('clk', s, v => { el.bar.firstElementChild.textContent = N.fmtTime(v); }); const d = el.bar.querySelector('div').children; for (const o of L.opp) set('b' + o.slot, Math.round(N.clamp((o.me ? G.dist : o.d || o.dd || 0) / len, 0, 1) * 200), v => { d[o.slot].style.left = v / 2 + '%'; }); }
    const R = L.rank(); R.forEach((o, i) => {
      const q = rows[o.slot]; set('o' + o.slot, i, v => { q.d.style.order = v; }); set('l' + o.slot, i === 0 && t > 3, v => q.d.classList.toggle('first', v)); const gap = mode === 'race' && !o.me ? Math.round((o.dd || 0) - G.dist) : 0;
      set('s' + o.slot, mode === 'race' ? (fl(o, 512) || (o.me && G.finTick) ? 'CILJ' : o.me ? i + 1 + '.' : (gap > 0 ? '+' : '') + gap + ' m') : N.fmt(o.me ? G.run.score : o.score), v => { q.n.textContent = v; });
      const rv = T && T.rv ? T.rv.find(r => r[0] === o.slot) : null, lv = o.me ? G.lives : o.lives; set('t' + o.slot, o.out ? 'napustio' : !o.on ? 'bez veze' : mode === 'race' ? '' : (o.me ? G.down : fl(o, 16)) ? `pomoć ${rv ? rv[1] : 0}/${M.REVIVE_COINS}` : lv > 0 && !fl(o, 32) ? hearts(lv) : 'ispao', v => { q.s.textContent = v; q.s.className = /^♥/.test(v) ? 'hp' : 'st'; }); set('x' + o.slot, !!o.out || !o.on || (mode === 'arena' && lv <= 0), v => q.d.classList.toggle('dim', v));
    });
    if (T && mode === 'coop') { set('en', T.en, v => { el.team.querySelector('.bar i').style.transform = `scaleX(${v / 100})`; el.team.classList.toggle('low', v < 30); }); set('goal', T.g ? T.g.join() : '', v => { el.team.querySelector('p').innerHTML = v ? `${M.GOALS[T.g[0]].text(T.g[1])} <b class="num">${T.g[2]}/${T.g[1]}</b> · <span class="num">${T.g[3]} s</span>` : `<span class="num">${N.fmtTime(t)}</span> · tim <b class="num">${N.fmt(T.sc)}</b>`; }); }
    if (mode === 'arena') { set('clk', Math.max(0, Math.ceil(m.limit - t)), v => { const q = $('h-mode'); q.hidden = false; q.className = v <= 15 ? 'low' : ''; q.innerHTML = `<i>${I.clock}</i><b class="num">${N.fmtTime(v)}</b>`; }); if (G.ab) G.ab.forEach((a, i) => { const q = el.abs[i], cd = M.ABIL[a.id].cd; set('ab' + i, Math.ceil(a.cd * 10), v => { q.v.style.strokeDashoffset = 219.9 * N.clamp(v / 10 / cd, 0, 1); q.b.classList.toggle('full', v <= 0); }); set('as' + i, a.cd > 0 ? Math.ceil(a.cd) : 0, v => { q.e.textContent = v || M.ABIL[a.id].name; }); }); set('heal', Math.min(G.run.coins, 9999) + '|' + G.heal, () => { }); }
    const on = N.Net.state === 'on'; if (!on && !lostT) lostT = Date.now(); if (on) lostT = 0; set('net', on ? N.Net.rtt : -1, v => { el.net.lastElementChild.textContent = v < 0 ? 'bez veze' : v + ' ms'; el.net.className = v < 0 ? 'bad' : v > 180 ? 'mid' : ''; });
    const w = lostT && Date.now() - lostT > 700 && L.st !== 'end' ? 'lost' : G.down ? 'down' : G.state !== 'run' && G.state !== 'dying' ? (G.win ? 'fin' : 'over') : ''; set('wait', w + (w === 'down' ? (T && T.rv.find(r => r[0] === me.slot) || [0, 0])[1] : ''), () => { const r = (T && T.rv.find(q => q[0] === me.slot)) || [0, 0]; el.wait.className = w ? 'on ' + w : ''; el.wait.innerHTML = { lost: '<b>Veza je prekinuta</b><span>Trči dalje. Povezujem te ponovo…</span>', down: `<b>Pao si</b><span>Ekipa te diže: <u class="num">${r[1]}/${M.REVIVE_COINS}</u></span>`, fin: '<b>Stigao si na cilj!</b><span>Čekamo ostale…</span>', over: '<b>Ispao si</b><span>Čekamo kraj meča…</span>' }[w] || ''; });
  };

  /* Protivnici u 3D prikazu. Kad su tik uz tebe postaju providni, da uvek vidiš stazu. */
  H.draw = (t, dist, px, dt, view) => {
    if (!L.on || !G.mp) return; const R = N.R, rd = L.st === 'count';
    for (const o of L.opp) {
      const tag = tags[o.slot]; if (o.me) continue; let vis = false; const q = rd ? Object.assign(o, { d: 0, x: 0, y: 0, v: 0 }) : L.pose(o, dt);
      if (q && !o.out) {
        const z = o.d - dist, near = Math.abs(z) < 2.2, side = rd ? (o.slot > L.m.slot ? 1 : -1) * 2 : 0, x = o.x + side; if (z > -5.5 && z < Math.min(view, 110)) {
          const f = o.fl; R.off = o.br * 512; const gone = f & 32 && !(f & 512), c = N.rgb(COL[o.slot]), a = f & 16 || gone || f & 256 ? .28 : near && Math.abs(x - px) < 1 ? .34 : z < 0 ? .5 : .8; vis = !gone; o.sl = N.damp(o.sl || 0, f & 18 ? 1 : 0, 16, dt); o.air = N.damp(o.air || 0, f & 1 ? 1 : 0, 14, dt); o.ph = (o.ph || 0) + (o.v || 0) * dt * 1.05;
          N.Runner.draw(N.skinById(o.skin), { x, y: o.y, z, t, phase: o.ph, air: o.air, vy: 0, slide: o.sl, boost: f & 4 ? 1 : 0, alpha: a }); R.put(R.ad, 'floor', x, .04, z, 1.9, 1, 1.9, 0, c, .7, 1, 5);
          if (f & 8) R.put(R.ad, 'sphere', x, o.y + .95, z, 2.3, 2.5, 2.3, 0, N.rgb('#2ee6ff'), .7, 1, 11); if (f & 128) R.put(R.ad, 'torus', x, o.y + .95, z, 2.5, 2.5, 1, t * 4, N.rgb('#c9a2ff'), 1, 1, 0); if (f & 64) R.put(R.ad, 'floor', x, .06, z, 3, 1, 3, 0, N.rgb('#8fe3ff'), 1, 1, 5); if (f & 4) R.put(R.ad, 'quad', x, o.y + 1, z + .4, 2.6, 2.6, 1, 0, c, .35, 1, 1);
          N.PuView.aura(f, x, o.y, z, t); R.off = 0;
        }
        if (tag && vis) { const s = N.View.toScreen(x, o.y + 2.55, z, o.br); if (s.w > 0 && z > -1) { tag.style.transform = `translate(-50%,-100%) translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; tag.style.opacity = N.clamp(1.25 - z / 90, .3, 1); set('g' + o.slot, z > 14 ? Math.round(z) + ' m' : '', v => { tag.lastElementChild.textContent = v; }); } else vis = false; }
      }
      if (tag) set('tv' + o.slot, vis, v => { tag.hidden = !v; });
    }
    /* sopstveni efekti sposobnosti */
    R.off = G.br * 512; const p = G.p; if (G.mirror > 0) { R.put(R.ad, 'torus', px, p.y + .95, 0, 2.6, 2.6, 1, t * 5, N.rgb('#c9a2ff'), 1, 1, 0); R.put(R.ad, 'sphere', px, p.y + .95, 0, 2.4, 2.6, 2.4, 0, N.rgb('#c9a2ff'), .5, 1, 11); } if (G.frost > 0) for (let i = 0; i < 2; i++) R.put(R.ad, 'floor', px, .06, 0, 2.4 + i * 1.6, 1, 2.4 + i * 1.6, 0, N.rgb('#8fe3ff'), .9 - i * .3, 1, 5); if (G.imm > 0 && G.frost <= 0) R.put(R.ad, 'floor', px, .05, 0, 2, 1, 2, 0, [.6, .6, .8], .35, 1, 5); R.off = 0;
  };

  function bind() {
    const F = N.FX, on = N.on, A = n => N.Audio.play(n), Bn = (a, b, c, g) => N.Hud.banner(a, b, c, g), C = k => N.rgb(M.ABIL[k].color), burst = (c, n = 26) => { F.burst(P().x, P().y + 1.1, .2, c, n, 9, .26, 4, .6); F.ring(P().x, P().y + 1, .2, c, 3.6, .5); }, fly = (t, c) => N.Hud.float(t, c, P().x, P().y + 2.6, 0);
    on('start', () => { if (G.mp && L.on) open(); else H.close(); }); on('live:start', () => { Bn('KRENI!', { race: 'Prvi na cilju pobeđuje', coop: 'Pazite na zajedničku energiju', arena: 'Ostani poslednji' }[L.m.mode], '#4dff9a', true); A('start'); });
    on('cast', id => { const q = M.ABIL[id], c = C(id); burst(c, 18); F.blink(c, .3); fly(q.name + '!', 'cyan'); A(q.type === 'A' ? 'core' : id === 'boost' ? 'dash' : 'shield'); N.UI.buzz(20); }); on('abNo', () => A('edge')); on('abReady', id => { fly(M.ABIL[id].name + ' spreman', 'green'); A('dashReady'); });
    let from = ''; on('net:m:fx', d => { from = d.from >= 0 ? name(d.from) + ': ' : ''; }); on('attacked', k => { const q = M.ABIL[k]; Bn(q.name.toUpperCase() + '!', from + { emp: 'bez Dasha i pojačanja', frost: 'klizav pod, skreći ranije', drain: 'uzeti novčići' }[k], q.color); burst(C(k), 30); F.blink(C(k), .9); F.quake(.55); F.ab = .07; A(k === 'frost' ? 'freeze' : 'hurt'); N.UI.buzz([50, 30, 50]); });
    on('fxBlock', (k, w) => { if (w === 'shield') { fly('ŠTIT JE ZAUSTAVIO NAPAD', 'cyan'); A('shield'); F.blink([.2, .8, 1], .6); } }); on('reflect', k => { Bn('ODBIJENO!', M.ABIL[k].name + ' se vraća napadaču', '#c9a2ff'); burst(C('mirror')); A('shield'); }); on('stole', n => { fly(`+${n} UKRADENO`, 'gold big'); A('gem'); }); on('refund', () => fly('Nema mete', 'red')); on('lifeUp', () => { Bn('+1 ŽIVOT', '40 novčića', '#ff5a7a'); A('power'); });
    on('down', () => { F.blink([.4, .5, .9], 1); A('over'); N.UI.buzz([90, 40, 90]); }); on('revive', () => { Bn('NAZAD U TRCI!', 'Ekipa te je podigla', '#4dff9a', true); burst([.3, 1, .6], 40); A('level'); N.UI.buzz([20, 30, 60]); }); on('gift', () => { burst([1, .85, .3], 30); A('reward'); }); on('chSkip', () => { if (G.mp) H.feed('Izazov je preskočen, idemo dalje', '#ffd23e'); });
    on('net:m:ev', e => {
      if (!L.on || L.st === 'end' || !G.mp) return; const s = L.m.slot, n = name(e.from), z = name(e.to), q = e.a && M.ABIL[e.a];
      if (e.k === 'atk') { if (e.to !== s) H.feed(e.from === s ? `${q.name} → ${z}` : `${n}: ${q.name} → ${z}`, q.color); } else if (e.k === 'mirror' && e.from !== s) H.feed(`${n} je odbio napad`, '#c9a2ff');
      else if (e.k === 'down' && e.slot !== s) { H.feed(`${name(e.slot)} je pao! Skupljaj novčiće da ga digneš`, '#ff8d9f'); A('alarm'); } else if (e.k === 'revive' && e.slot !== s) H.feed(`${name(e.slot)} je opet u trci`, '#4dff9a'); else if (e.k === 'goal') { if (e.ok) Bn('CILJ ISPUNJEN', '+25 energije za tim', '#4dff9a'); else H.feed('Zajednički cilj nije uspeo', '#ff8d9f'); }
      else if (e.k === 'finish' && e.slot !== s) { H.feed(`${name(e.slot)} je na cilju`, '#ffd23e'); A('alarm'); } else if (e.k === 'last' && !G.finTick) Bn('JOŠ 20 SEKUNDI', 'Stigni do cilja', '#ffd23e');
    });
    on('live:net', o => { if (!o.me && L.st === 'play') H.feed(o.on ? `${o.name} se vratio` : `${o.name} je izgubio vezu`, o.on ? '#4dff9a' : '#ffd23e'); }); on('live:out', o => { if (!o.me) H.feed(`${o.name} je napustio meč`, '#ff8d9f'); });
  }
})(window.NR);
