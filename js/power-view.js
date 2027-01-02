/* NEON RUN – moći sa staze na ekranu: efekti na trkaču i protivnicima, let napada, treptaji, čestice i zvuk.
   Samo prikaz: šta se stvarno dogodilo odlučuju js/powerups.js i server. */
'use strict';
(function (N) {
  const V = N.PuView = {}, G = N.Game, sin = Math.sin, cos = Math.cos; let R, F, S; const shots = [], ICE = [.62, .9, 1], GOLD = [1, .76, .22], AEG = [1, .62, .12], BLU = [.35, .65, 1], PUR = [.82, .3, 1], MAG = [1, .2, .75], CY = [.13, .9, 1], WH = [1, 1, 1], GRN = [.3, 1, .42], MINT = [.3, 1, .76];
  const l = (m, x, y, z, sx, sy, sz, c, a, mat = 0, p = 0, ry = 0, rz = 0, q = 1) => R.put(R.ad, m, x, y, z, sx, sy, sz, ry, c, a, 1, mat, p, q, rz), o = (m, x, y, z, sx, sy, sz, c, emi, mat = 0, ry = 0, rz = 0, p = 0) => R.put(R.op, m, x, y, z, sx, sy, sz, ry, c, 1, emi, mat, p, 0, rz), more = () => R.q.det > 0;

  /* ── Pojedinačni efekti oko lika na (x, y, z) ── */
  const FX = {
    god(x, y, z, t, k) { l('sphere', x, y + .95, z, 2.2, 2.5, 2.2, GOLD, .42 * k, 11); for (let i = 0; i < 2; i++) l('torus', x, y + .95, z, 2.2 + i * .2, 2.2 + i * .2, .5, GOLD, .28 * k, 0, 0, t * (i ? -2.4 : 1.8), i * .6); l('floor', x, .06, z, 3, 1, 3, GOLD, .9 * k, 5); l('quad', x, y + 1, z + .5, 3.4, 3.4, 1, GOLD, .2 * k, 1); if (more()) for (let i = 0; i < 6; i++) { const a = t * 3 + i * 1.047, u = (t * .8 + i / 6) % 1; l('quad', x + cos(a) * 1.15, y + u * 2.1, z + sin(a) * 1.15, .26, .26, 1, GOLD, 1.6 * k * (1 - u), 1); } },
    aegis(x, y, z, t, k) { const p = 1 + sin(t * 4) * .03; l('sphere', x, y + 1, z, 2.6 * p, 2.8 * p, 2.6 * p, AEG, .6 * k, 11); l('quad', x, y + 1, z - .1, 2.6 * p, 2.6 * p, 1, AEG, .4 * k, 5); if (more()) l('quad', x, y + 1, z, 1.8, 1.9, 1, GOLD, .07 * k, 4); l('floor', x, .06, z, 2.8, 1, 2.8, AEG, .8 * k, 5); for (let i = 0; i < 3; i++) { const a = t * 2.4 + i * 2.094; l('quad', x + cos(a) * 1.4, y + 1 + sin(a * 1.7) * .7, z + sin(a) * 1.4, .4, .4, 1, GOLD, 1.3 * k, 1); } },
    ice(x, y, z, t, k) { R.put(R.ad, 'box', x, y + 1, z, 1.55, 2.15, 1.3, .08, ICE, .32 * k, 1, 11); l('box', x, y + 1, z, 1.57, 2.17, 1.32, ICE, .5 * k, 10, 0, .08); for (let i = 0; i < 6; i++) { const a = i * 1.047; o('octa', x + cos(a) * .85, y + .15, z + sin(a) * .75, .3, .55 + (i % 3) * .2, .3, ICE, .35, 22, i); } l('quad', x, y + 1, z - .6, 3, 3.2, 1, ICE, .28 * k, 1); l('floor', x, .06, z, 2.8, 1, 2.8, ICE, .9 * k, 5); },
    shock(x, y, z, t, k) { for (let i = 0; i < (more() ? 4 : 2); i++) l('quad', x + sin(i * 2 + t * 3) * .25, y + .35 + i * .45, z - .2, 2, .9, 1, i % 2 ? WH : BLU, 1.3 * k, 7, i + Math.floor(t * 16) % 7, 0, i * .7); l('floor', x, .07, z, 2.6, 1, 2.6, BLU, 1 * k, 5); l('quad', x, y + 1, z + .3, 3, 3, 1, BLU, .35 * k, 1); },
    slow(x, y, z, t, k) { l('floor', x, .07, z, 2.6, 1, 2.6, GRN, .9 * k, 5); for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1; l('floor', x, .1 + (1 - u) * 1.8, z, 1.8, 1, 1.8, GRN, .8 * k * u, 5); } l('quad', x, y + 2.4, z, .7, .7, 1, GRN, 1 * k, 3, 9); },
    glitch(x, y, z, t, k) { for (let i = 0; i < (more() ? 7 : 3); i++) { const q = Math.floor(t * 12) + i * 13, h = n => { const v = sin(q * 12.9 + n) * 43758.5; return v - Math.floor(v); }; l('quad', x + (h(1) - .5) * 1.8, y + h(2) * 2.1, z - .2, .2 + h(3) * .8, .06 + h(4) * .12, 1, i % 2 ? PUR : MAG, 1.2 * k, 0); } l('quad', x, y + 1, z + .3, 2.6, 2.8, 1, PUR, .22 * k, 1); },
    rw(x, y, z, t, k) { for (let i = 0; i < 3; i++) l('torus', x, y + 1, z, 1.6 + i * .6, 1.6 + i * .6, 1.3, i % 2 ? CY : MINT, .9 * k, 0, 0, 0, -t * (7 - i * 2)); l('quad', x, y + 1, z, 3.2, 3.2, 1, MINT, .4 * k, 1); l('quad', x, y + 2.6, z, .9, .9, 1, MINT, 1.4 * k, 3, 120); }
  };
  /* Protivnici: stanje stiže sa servera u oznakama (server/src/sim.js) */
  V.aura = (f, x, y, z, t) => { if (f & 65536) FX.god(x, y, z, t, .8); if (f & 2048) FX.aegis(x, y, z, t, .9); if (f & 1024) FX.ice(x, y, z, t, 1); if (f & 8192) FX.shock(x, y, z, t, 1); if (f & 4096) FX.slow(x, y, z, t, .9); if (f & 32768) FX.glitch(x, y, z, t, 1); if (f & 16384) FX.rw(x, y, z, t, 1); };
  V.self = (x, y, t, dt, dist) => {
    const end = v => (v < 1.2 ? .35 + .65 * Math.min(1, v / 1.2) * Math.abs(sin(t * 8)) : 1);
    if (G.god > 0) FX.god(x, y, 0, t, end(G.god)); if (G.aegis > 0) FX.aegis(x, y, 0, t, end(G.aegis)); if (G.stun > 0) (G.stunK === 'ice' ? FX.ice : FX.shock)(x, y, 0, t, 1); if (G.slowT > 0) FX.slow(x, y, 0, t, end(G.slowT)); if (G.glitch > 0) FX.glitch(x, y, 0, t, Math.min(1, G.glitch)); if (G.rw) FX.rw(x, y, 0, t, 1);
  };
  V.edge = (g, t) => { const a = (c, k) => { for (let i = 0; i < 3; i++) g[i] += c[i] * k; }; if (G.stunK === 'ice') a(ICE, .5); else if (G.stun > 0) a(BLU, .22 + .15 * Math.abs(sin(t * 30))); if (G.slowT > 0) a(GRN, .12); if (G.god > 0) a(GOLD, .1 * Math.min(1, G.god)); if (G.aegis > 0) a(AEG, .09 * Math.min(1, G.aegis)); if (G.rw) a(MINT, .55); if (G.inc.length) a([1, .15, .2], .18 + .14 * sin(t * 22)); };

  /* ── Napad u letu ── mesto u svetu = traka + razmak grane, pa ide i sa jedne grane na drugu */
  const tmp = { x: 0, y: 0, z: 0 }, place = (s, px, py, dist, q) => { // s: broj igrača ili −1 za mene
    const L = N.Live, me = s < 0 || !L.m || s === L.m.slot; let x, y, z, b; if (me) { x = px; y = py; z = 0; b = G.br; } else { const e = L.opp[s]; if (!e || !e.seen) return null; x = e.x; y = e.y; z = e.d - dist; b = e.br || 0; } const gf = G.track.forkAt(dist); if (gf && gf.grand && G.br) { if (b !== G.br) return null; q.x = x; q.y = y + 1; q.z = z; return q; } const k = b ? G.track.spread(dist + z) : null; q.x = x + (k ? b * k[0] : 0); q.y = y + 1 + (k ? b * k[1] : 0); q.z = z; return q;
  };
  V.fire = (k, from, to) => { if (shots.length > 7) shots.shift(); shots.push({ k, from, to, t: 0, dur: N.PU.FLY[k] || .5, sx: 0, sy: 0, sz: 0, on: false }); };
  V.shots = (px, py, t, dt, dist, view) => {
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i]; s.t += dt; if (s.t > s.dur + .12) { shots.splice(i--, 1); continue; } if (!s.on) { const a = place(s.from, px, py, dist, tmp); if (!a) { shots.splice(i--, 1); continue; } s.sx = a.x; s.sy = a.y; s.sz = a.z + dist; s.on = true; }
      const b = place(s.to, px, py, dist, tmp); if (!b) continue; const u = N.clamp(s.t / s.dur, 0, 1), e = u * u * (3 - 2 * u), z0 = s.sz - dist, x = N.lerp(s.sx, b.x, e), y = N.lerp(s.sy, b.y, e) + sin(u * 3.14) * 1.4, z = N.lerp(z0, b.z, e); if (z > view || z < -7) continue;
      const near = Math.max(-6, Math.min(z0, z)), L = Math.min(22, Math.max(2, Math.abs(z - near))), dir = b.z >= z0 ? 1 : -1;
      if (s.k === 'bolt') { for (let j = 0; j < 3; j++) l('quad', x, y + 1.5 - j, z, 2.4, 1.5, 1, j % 2 ? WH : BLU, 1.7, 7, j + Math.floor(t * 20) % 9, 0, j * .8); l('box', x, y, z - dir * L / 2, .16, .16, L, BLU, 1.3); l('quad', x, y, z, 4, 4, 1, BLU, .8, 1); if (u > .92) l('quad', b.x, b.y + 5, b.z, 1.6, 12, 1, WH, 1.4, 7, Math.floor(t * 20) % 9, 0, 1.571); }
      else if (s.k === 'ice') { o('octa', x, y, z, .55, .55, 1.6, ICE, .9, 22); for (let j = 0; j < 4; j++) { const a = t * 9 + j * 1.571; o('octa', x + cos(a) * .55, y + sin(a) * .55, z - dir * .6, .2, .2, .6, ICE, .8, 22); } l('box', x, y, z - dir * L / 2, .3, .3, L, ICE, .7); l('quad', x, y, z, 3, 3, 1, ICE, .8, 1); }
      else if (s.k === 'glitch') { for (let j = 0; j < 5; j++) l('quad', x + sin(t * 40 + j * 5) * .6, y + (j - 2) * .3, z, 1 + sin(t * 31 + j) * .5, .16, 1, j % 2 ? PUR : MAG, 1.6); l('box', x, y, z - dir * L / 2, .24, .1, L, PUR, .8); }
      else if (s.k === 'mine') { o('sphere', x, y + 1, z, .6, .6, .6, s.red ? [1, .23, .23] : GRN, 1.6); l('quad', x, y + 1, z, 2, 2, 1, s.red ? [1, .23, .23] : GRN, .8, 1); }
      else if (s.k === 'swap') { for (const q of [[s.sx, s.sy, z0, CY], [b.x, b.y, b.z, PUR]]) if (q[2] > -6 && q[2] < view) { l('torus', q[0], q[1], q[2], 3, 3, 1.5, q[3], 1.4, 0, 0, 0, t * 6); l('quad', q[0], q[1], q[2], 3.4, 3.4, 1, q[3], .8, 4); } l('box', x, y, z - dir * L / 2, .2, .2, L, CY, .9); }
    }
  };

  /* ── Događaji ── */
  V.setup = () => {
    R = N.R; F = N.FX; const on = N.on, P = () => G.p, A = (n, x) => N.Audio.play(n, x), H = N.Hud, buzz = v => N.UI.buzz(v), burst = (c, n = 26, m = 4, z = .2, s = .26) => F.burst(P().x, P().y + 1.1, z, c, n, 9, s, m, .6), ring = (c, s = 3.6, z = .2) => { F.ring(P().x, P().y + 1, z, c, s, .5); F.ring(P().x, 0, z, c, s, .55, 1); }, col = s => N.rgb(N.PU.colorOf(s)), name = k => (N.PU.DEF[k] ? N.PU.DEF[k].name : k === 'mineR' ? 'Crvena mina' : k === 'mineG' ? 'Zelena mina' : k), key = k => (k === 'mineR' || k === 'mineG' ? 'mine' : k);
    on('start', () => { shots.length = 0; });
    on('puGet', (s, i, it) => { const c = col(s); burst(c, 22, 0); ring(c, 3); F.blink(c, .3); A('puGet'); buzz(12); }); on('puFull', s => { burst(col(s), 10, 0); A('chPlate'); }); on('puSwapSlot', s => { ring(col(s), 2.4); A('puGet'); });
    on('puUse', s => {
      const c = col(s), k = s.id; buzz(20); if (k === 'god') { burst(GOLD, 44, 0); ring(GOLD, 5); F.blink(GOLD, .7); F.punch = 1; A('puGod'); } else if (k === 'aegis') { burst(AEG, 30, 0); ring(AEG, 4.4); F.blink(AEG, .5); A('puAegis'); } else if (N.PU.DEF[k].aim) { burst(c, 22); ring(c, 3); F.blink(c, .35); A(k === 'bolt' ? 'puCharge' : k === 'ice' ? 'puIce' : k === 'glitch' ? 'puGlitch' : k === 'mine' ? 'puMine' : 'puSwap'); }
    });
    on('puNo', (s, i, why) => { A('deny'); H.float(why === 'target' ? (s.id === 'mine' ? 'SADA NEMA GDE DA PADNE' : 'NEMA METE ISPRED') : 'SADA NE MOŽE', 'red', P().x, P().y + 2.6, 0); });
    on('puTele', e => { F.burst(e.x0, e.y0 + 1, -Math.min(5, e.d * .2), CY, 26, 8, .26, 4, .6); F.ring(e.x0, e.y0 + 1, -2, CY, 4.4, .5); burst(CY, 34, 2); ring(CY, 4.6, .6); for (let i = 0; i < 8; i++) F.add(e.x, 1 + (i % 3) * .4, -i * .8, 0, 0, -4, .5, .3, CY, 4); F.blink(CY, .8); F.ab = .09; F.punch = 1.2; A('puTele'); });
    on('rwGet', () => { burst(MINT, 40, 0); ring(MINT, 5); ring([.9, 1, .97], 2.6); F.blink(MINT, .6); F.punch = 1; A('puGod'); buzz([20, 40, 20]); H.banner('REWIND', 'Druga šansa je spremna', '#4dffc3', true); }); on('rwSpare', n => { ring(MINT, 3); burst(MINT, 16, 0); A('puGet'); H.float(`REWIND VEĆ ČEKA +${n}`, 'green', P().x, P().y + 2.6, 0); });
    on('rwFire', () => { F.blink([.75, 1, .92], 1.5); F.ab = .13; F.quake(.9); F.punch = 1.5; for (let i = 0; i < 4; i++) F.ring(P().x, P().y + 1, .2 + i * .4, i % 2 ? CY : MINT, 9 - i * 1.6, .4 + i * .14); F.ring(P().x, 0, 0, MINT, 9, .7, 1); burst([MINT, CY, [1, 1, 1]], 60, 4, .3, .22); A('puRewind'); A('puGod'); buzz([40, 30, 40, 30, 120]); });
    on('puRewind', () => { F.ab = .12; }); on('puRewindEnd', () => { burst(MINT, 40, 4); ring(MINT, 5); F.ring(P().x, 0, 0, MINT, 5, .6, 1); F.blink(MINT, .9); F.punch = 1; H.float('NASTAVLJAŠ!', 'green big', P().x, P().y + 2.7, 0); });
    on('puSwapped', e => { F.burst(e.x0, 1, 0, CY, 24, 9, .28, 4, .6); burst([CY, PUR], 34, 4); F.ring(P().x, 1, .3, PUR, 5, .6); F.ring(P().x, 1, .6, CY, 4, .5); F.blink([.75, .6, 1], 1.1); F.ab = .1; F.punch = 1.3; H.banner('ZAMENA MESTA', (e.d > 0 ? '+' : '−') + Math.abs(Math.round(e.d)) + ' m', '#a48bff'); A('puSwap'); buzz([20, 30, 40]); });
    on('puMine', m => { H.banner(m.red ? 'CRVENA MINA ISPRED' : 'ZELENA MINA ISPRED', 'Promeni traku ili preskoči', m.red ? N.PU.RED : N.PU.GREEN); A('puWarn'); buzz([20, 40, 20]); }); on('puInc', k => { A(k === 'bolt' ? 'puCharge' : 'puWarn'); buzz([15, 25, 15]); });
    on('puHit', k => {
      if (k === 'bolt') { burst(BLU, 40); ring(BLU, 4); F.blink([.7, .85, 1], 1.3); F.quake(.6); A('puShock'); } else if (k === 'ice') { burst(ICE, 34, 2); ring(ICE, 4); F.blink(ICE, .9); A('puFreeze'); }
      else if (k === 'mineR') { F.burst(P().x, .6, .4, [[1, .25, .15], [1, .75, .25]], 44, 13, .4, 0, .8); F.burst(P().x, .6, .4, [.3, .3, .34], 16, 10, .22, 1, 1); ring([1, .3, .2], 6); F.blink([1, .4, .25], 1.1); F.quake(1); A('puBoom'); } else if (k === 'mineG') { burst(GRN, 34, 0); ring(GRN, 5); F.blink(GRN, .6); A('puSlow'); } else if (k === 'glitch') { burst([PUR, MAG], 30, 1, .2, .2); F.ab = .1; A('puGlitch'); }
      const q = { bolt: ['MUNJA!', '1 s bez kontrole'], ice: ['ZALEĐEN SI!', '1,5 s'], mineR: ['EKSPLOZIJA!', '1,5 s bez kontrole'], mineG: ['USPOREN SI!', '3 s, možeš da skrećeš'], glitch: ['GLITCH!', 'Kontrole i dalje rade'] }[k]; H.banner(q[0], q[1], { bolt: '#8fc4ff', ice: '#a6ecff', mineR: N.PU.RED, mineG: N.PU.GREEN, glitch: '#d14bff' }[k], true); buzz([60, 30, 60]);
    });
    on('puBlock', (k, w) => { if (w === 'already') return; const c = w === 'god' ? GOLD : w === 'aegis' ? AEG : [.6, .85, 1]; burst(c, 26); ring(c, 4.6); F.blink(c, .5); H.float(`${name(k).toUpperCase()} ${/a$/.test(name(k)) ? 'ODBIJENA' : 'ODBIJEN'}`, 'gold', P().x, P().y + 2.7, 0); A('shield'); buzz(25); });
    on('puEnd', k => { if (k === 'ice') { F.burst(P().x, P().y + 1, 0, ICE, 34, 9, .24, 2, .9); F.quake(.25); A('puShatter'); } else if (k === 'god' || k === 'aegis') { ring(k === 'god' ? GOLD : AEG, 2.8); A('powerEnd'); } });
    on('net:m:ev', e => {
      const L = N.Live; if (!L.on || !G.mp || L.st === 'end') return; const s = L.m.slot, nm = i => (L.opp[i] ? L.opp[i].name : '?');
      if (e.k === 'pu') { const k = key(e.a); V.fire(k, e.from, e.to); shots[shots.length - 1].red = e.a === 'mineR'; if (e.from === s) N.MpHud.feed(`${name(e.a)} → ${nm(e.to)}`, N.PU.DEF[k].color); else if (e.to !== s) N.MpHud.feed(`${nm(e.from)}: ${name(e.a)} → ${nm(e.to)}`, N.PU.DEF[k].color); else if (N.PU.FLY[k]) N.emit('puAlert', k, nm(e.from), N.PU.FLY[k]); }
      else if (e.k === 'puHit' && e.to !== s) { const q = L.opp[e.to]; if (q && q.seen && Math.abs(q.d - G.dist) < 90) q.hitT = 1; } else if (e.k === 'puBlock' && e.to !== s && e.w !== 'already') N.MpHud.feed(`${nm(e.to)} je odbio: ${name(e.a)}`, '#ffb02e'); else if (e.k === 'puSelf' && e.from !== s && e.a === 'rewind') N.MpHud.feed(`${nm(e.from)} premotava unazad`, '#4dffc3');
    });
  };
})(window.NR);
