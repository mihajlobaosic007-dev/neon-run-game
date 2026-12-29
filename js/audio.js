/* NEON RUN – zvuk: sve je sintetisano u pregledaču (bez audio fajlova).
   Muzika je originalna (EDM, synthwave, chiptune, 140–160 udaraca u minuti po svetu) i ima oblik pesme: uvod, tema, uspon, drop, predah.
   Slojevi se pale po napetosti: meni → trka → brza trka → boss. Prelazi se dešavaju u ritmu, bez prekida. */
'use strict';
(function (N) {
  const A = N.Audio = { ready: false, level: 0, world: 0, playing: false };
  let ac, master, mus, sfx, duck, verb, dly, noise, timer = null, next = 0, step = 0, beatT = 0, beatP = -9, beatLen = .4, muffle, ending = 0; A.live = 0; // broj glasova koji upravo sviraju
  const set = () => N.Save.data.settings, mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function graph() {
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .16; comp.connect(ac.destination);
      master = ac.createGain(); master.connect(comp); sfx = ac.createGain(); sfx.connect(master); mus = ac.createGain(); muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; mus.connect(muffle); muffle.connect(master); duck = ac.createGain(); duck.connect(mus);
      const len = ac.sampleRate * 1.5, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); } verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .22; verb.connect(vg); vg.connect(master);
      dly = ac.createDelay(1); const fb = ac.createGain(); fb.gain.value = .36; const dl = ac.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2600; dly.connect(dl); dl.connect(fb); fb.connect(dly); const dg = ac.createGain(); dg.gain.value = .3; dl.connect(dg); dg.connect(duck);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  /* Pravi se tek na prvi dodir – pregledači pre toga ne dozvoljavaju zvuk */
  A.unlock = () => {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      try { ac = new C({ latencyHint: 'interactive' }); } catch (e) { console.warn('[audio] nije dostupan:', e.message); return; }
      graph();
      A.ready = true; A.volumes();
    }
    if (ac.state !== 'running' && !document.hidden) ac.resume().then(() => { if (!A.playing) A.start(); }).catch(e => console.warn('[audio]', e.message)); else if (!A.playing) A.start();
  };
  A.volumes = () => { if (!ac) return; const s = set(), t = ac.currentTime; master.gain.setTargetAtTime(s.mute ? 0 : s.master, t, .03); mus.gain.setTargetAtTime(s.music * .62, t, .05); sfx.gain.setTargetAtTime(s.sfx * .9, t, .03); };
  A.sleep = off => { if (!ac) return; if (off) { ac.suspend().catch(e => console.warn('[audio]', e.message)); } else A.unlock(); };
  A.state = () => (ac ? ac.state : 'none');

  /* ── Osnovni glasovi ── */
  function tone(t, f, d, v, type = 'sine', o = {}) {
    const q = ac.createOscillator(), g = ac.createGain(); q.type = type; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.tt || d)); if (o.det) q.detune.value = o.det;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + d); let out = q;
    if (o.lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = o.q || 1; l.frequency.setValueAtTime(o.lp, t); if (o.lpTo) l.frequency.exponentialRampToValueAtTime(o.lpTo, t + (o.lpT || d)); q.connect(l); out = l; }
    out.connect(g); g.connect(o.out || sfx); if (o.verb) g.connect(verb); if (o.dly) g.connect(dly); q.start(t); q.stop(t + d + .03); const c = ac.startRendering ? 0 : 1; A.live += c; q.onended = () => { A.live -= c; q.disconnect(); if (out !== q) out.disconnect(); g.disconnect(); };
  }
  function hiss(t, d, v, f, o = {}) {
    const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; l.type = o.type || 'bandpass'; l.Q.value = o.q || 1; l.frequency.setValueAtTime(f, t); if (o.to) l.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(l); l.connect(g); g.connect(o.out || sfx); if (o.verb) g.connect(verb); s.start(t, Math.random() * .8); s.stop(t + d + .03); const c = ac.startRendering ? 0 : 1; A.live += c; s.onended = () => { A.live -= c; s.disconnect(); l.disconnect(); g.disconnect(); };
  }
  const arp = (t, notes, gap, d, v, type, o) => notes.forEach((n, i) => tone(t + i * gap, mtof(n), d, v, type, o));

  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const SFX = {
    tap: t => { tone(t, 900, .05, .12, 'triangle', { to: 1300 }); },
    back: t => { tone(t, 700, .07, .12, 'triangle', { to: 420 }); },
    deny: t => { tone(t, 190, .12, .16, 'square', { lp: 900 }); tone(t + .09, 150, .14, .16, 'square', { lp: 800 }); },
    toggle: t => { tone(t, 1200, .04, .1, 'sine'); },
    start: t => { hiss(t, .7, .22, 300, { to: 5200, q: .8, a: .3 }); arp(t, [57, 64, 69, 76], .07, .35, .13, 'sawtooth', { lp: 2600, dly: 1 }); tone(t + .3, 60, .5, .5, 'sine', { to: 38 }); },
    count: t => tone(t, 660, .12, .2, 'triangle'),
    lane: t => { hiss(t, .1, .13, 1500, { to: 3600, q: 1.3 }); },
    edge: t => tone(t, 130, .07, .12, 'triangle'),
    jump: t => { tone(t, 260, .2, .16, 'triangle', { to: 640 }); hiss(t, .14, .07, 900, { to: 2600 }); },
    slide: t => { hiss(t, .32, .16, 2600, { to: 500, q: .9 }); },
    land: t => { tone(t, 120, .09, .22, 'sine', { to: 55 }); hiss(t, .05, .06, 700); },
    slam: t => { tone(t, 150, .22, .45, 'sine', { to: 36 }); hiss(t, .16, .18, 500, { verb: 1 }); },
    coin: (t, k) => { const n = 81 + PENTA[Math.min(k || 0, 10)]; tone(t, mtof(n), .09, .085, 'sine'); tone(t + .045, mtof(n + 7), .13, .075, 'triangle'); },
    gem: t => arp(t, [84, 88, 91, 96], .045, .2, .11, 'triangle', { verb: 1 }),
    cell: t => { tone(t, 330, .22, .2, 'sawtooth', { to: 880, lp: 2400 }); tone(t + .1, 1320, .16, .1, 'sine'); },
    clock: t => arp(t, [79, 86], .08, .16, .15, 'square', { lp: 3200 }),
    core: t => { tone(t, 220, .3, .22, 'sawtooth', { to: 1500, lp: 3600 }); hiss(t + .1, .3, .12, 1800, { to: 6000 }); },
    power: t => { arp(t, [60, 67, 72, 79, 84], .05, .3, .13, 'sawtooth', { lp: 3400, dly: 1 }); hiss(t, .4, .08, 800, { to: 6000 }); },
    powerEnd: t => tone(t, 520, .22, .1, 'triangle', { to: 240 }),
    shield: t => { tone(t, 1400, .4, .16, 'sine', { to: 300, verb: 1 }); hiss(t, .3, .2, 3000, { to: 600, verb: 1 }); },
    slow: t => tone(t, 700, .8, .18, 'sine', { to: 110, verb: 1 }),
    freeze: t => { arp(t, [96, 91, 88, 84], .05, .4, .08, 'sine', { verb: 1 }); hiss(t, .6, .12, 6000, { q: 3, verb: 1 }); },
    dash: t => { hiss(t, .5, .3, 400, { to: 5000, q: .8, verb: 1 }); tone(t, 90, .45, .3, 'sawtooth', { to: 420, lp: 1600 }); },
    dashReady: t => arp(t, [76, 83, 88], .06, .18, .1, 'triangle', { dly: 1 }),
    near: t => { hiss(t, .22, .24, 900, { to: 4200, q: 2 }); tone(t + .04, 740, .16, .12, 'triangle', { to: 1180 }); },
    perfect: t => arp(t, [83, 90], .05, .16, .11, 'triangle', { dly: 1 }),
    combo: (t, m) => arp(t, [64 + m * 2, 68 + m * 2, 71 + m * 2, 76 + m * 2], .045, .22, .12, 'sawtooth', { lp: 3000 + m * 400, dly: 1 }),
    comboLost: t => tone(t, 420, .3, .13, 'sawtooth', { to: 130, lp: 1300 }),
    smash: t => { hiss(t, .3, .32, 1800, { to: 260, verb: 1 }); tone(t, 170, .22, .34, 'square', { to: 48, lp: 900 }); },
    hurt: t => { hiss(t, .35, .4, 1300, { to: 180, verb: 1 }); tone(t, 220, .4, .34, 'sawtooth', { to: 50, lp: 1300 }); },
    death: t => { hiss(t, .9, .5, 2400, { to: 90, verb: 1 }); tone(t, 260, 1, .4, 'sawtooth', { to: 30, lp: 1500, lpTo: 120, verb: 1 }); tone(t, 90, .7, .6, 'sine', { to: 28 }); },
    over: t => arp(t, [64, 60, 57, 52], .16, .6, .14, 'triangle', { verb: 1 }),
    beam: t => { tone(t, 1500, .4, .18, 'sawtooth', { to: 160, lp: 3600 }); hiss(t, .35, .22, 3200, { to: 700 }); },
    fire: t => tone(t, 620, .2, .1, 'square', { to: 170, lp: 1800 }),
    boss: t => { for (let i = 0; i < 3; i++) { tone(t + i * .48, 233, .36, .17, 'sawtooth', { lp: 1300 }); tone(t + i * .48, 247, .36, .17, 'sawtooth', { lp: 1300 }); } tone(t, 46, 1.5, .5, 'sine', { a: .2 }); },
    bossHit: t => { tone(t, 330, .3, .3, 'square', { to: 60, lp: 1800 }); hiss(t, .25, .3, 1500, { to: 300, verb: 1 }); },
    bossWin: t => { hiss(t, 1.3, .5, 2200, { to: 70, verb: 1 }); tone(t, 110, 1.1, .6, 'sine', { to: 26 }); arp(t + .35, [60, 64, 67, 72, 76, 79], .08, .5, .14, 'sawtooth', { lp: 3400, dly: 1 }); },
    event: t => arp(t, [69, 73, 76, 81], .07, .3, .13, 'square', { lp: 2600, dly: 1 }),
    world: t => { hiss(t, 1.2, .26, 220, { to: 6000, q: .7, a: .4, verb: 1 }); arp(t + .15, [57, 64, 69, 73, 76, 81], .06, .8, .1, 'sawtooth', { lp: 2800, verb: 1 }); },
    chStart: t => { tone(t, 98, .7, .4, 'sawtooth', { lp: 900, verb: 1 }); arp(t + .1, [62, 69, 74], .09, .3, .14, 'square', { lp: 2600, dly: 1 }); },
    chItem: t => { arp(t, [76, 83, 88, 95], .045, .26, .14, 'triangle', { dly: 1 }); tone(t, 220, .3, .18, 'sawtooth', { to: 880, lp: 2600 }); },
    chPlate: t => arp(t, [79, 86], .05, .18, .14, 'triangle', { dly: 1 }),
    chShow: t => arp(t, [72, 76, 79, 83], .09, .3, .1, 'sine', { verb: 1 }),
    chFail: t => { tone(t, 300, .5, .3, 'sawtooth', { to: 70, lp: 1200 }); hiss(t, .4, .26, 1400, { to: 200, verb: 1 }); },
    chWin: t => { arp(t, [64, 71, 76, 80, 83, 88], .06, .45, .14, 'sawtooth', { lp: 3600, dly: 1 }); hiss(t, .7, .14, 600, { to: 7000, verb: 1 }); },
    respawn: t => { hiss(t, .5, .2, 6000, { to: 500, q: 1.4 }); arp(t + .1, [69, 76, 81], .06, .25, .12, 'triangle', { verb: 1 }); },
    robot: t => { for (let i = 0; i < 3; i++) tone(t + i * .3, 62, .25, .6, 'sine', { to: 30 }); tone(t + .2, 180, .9, .22, 'sawtooth', { to: 65, lp: 1100, verb: 1 }); },
    stomp: t => { tone(t, 70, .16, .34, 'sine', { to: 32 }); hiss(t, .07, .05, 300); },
    finish: t => { arp(t, [60, 64, 67, 72, 76, 79, 84, 88], .075, .7, .15, 'sawtooth', { lp: 4200, verb: 1 }); tone(t + .5, 65, 1, .5, 'sine', { to: 40 }); hiss(t, 1.2, .2, 400, { to: 8000, a: .5, verb: 1 }); },
    fly: t => { hiss(t, 1.2, .3, 300, { to: 5200, q: .8, a: .3, verb: 1 }); tone(t, 110, .9, .22, 'sawtooth', { to: 440, lp: 1900 }); },
    tick: t => tone(t, 1000, .06, .2, 'square', { lp: 3000 }),
    alarm: t => { tone(t, 880, .12, .16, 'square', { lp: 2200 }); tone(t + .16, 660, .14, .16, 'square', { lp: 2200 }); },
    roll: t => tone(t, 1500 + Math.random() * 300, .025, .045, 'sine'),
    reward: t => arp(t, [72, 76, 79, 84], .06, .3, .13, 'triangle', { verb: 1 }),
    level: t => { arp(t, [60, 64, 67, 72, 76, 79, 84], .07, .5, .13, 'sawtooth', { lp: 3600, dly: 1 }); tone(t + .5, 130.8, 1, .25, 'sawtooth', { lp: 900, verb: 1 }); },
    ach: t => arp(t, [67, 74, 79, 83, 86], .065, .4, .12, 'triangle', { verb: 1, dly: 1 }),
    unlock: t => { hiss(t, .8, .2, 400, { to: 8000, a: .5 }); arp(t + .45, [65, 69, 72, 77, 81, 84], .06, .8, .14, 'sawtooth', { lp: 4000, verb: 1 }); tone(t + .45, 65, .7, .5, 'sine', { to: 40 }); },
    /* moći sa staze */
    puGet: t => { arp(t, [72, 79, 84, 91], .04, .22, .12, 'triangle', { dly: 1 }); hiss(t, .25, .08, 1500, { to: 7000 }); },
    puTele: t => { tone(t, 180, .22, .24, 'sawtooth', { to: 2400, lp: 5200, verb: 1 }); tone(t + .16, 2600, .4, .12, 'sine', { to: 300, verb: 1 }); hiss(t, .4, .22, 700, { to: 8000, q: 2, verb: 1 }); tone(t + .18, 90, .25, .4, 'sine', { to: 40 }); },
    puGod: t => { arp(t, [60, 67, 72, 76, 79, 84], .045, .6, .15, 'sawtooth', { lp: 4200, verb: 1 }); tone(t, 65, .8, .5, 'sine', { to: 130 }); hiss(t, .7, .14, 900, { to: 9000, a: .2, verb: 1 }); },
    puAegis: t => { tone(t, 220, .5, .2, 'triangle', { to: 660, verb: 1 }); tone(t + .05, 330, .6, .14, 'sine', { to: 990, verb: 1 }); hiss(t, .4, .12, 600, { to: 4000 }); },
    puCharge: t => { tone(t, 120, .45, .2, 'sawtooth', { to: 1900, lp: 3800 }); hiss(t, .45, .14, 900, { to: 8000, q: 3, a: .35 }); },
    puShock: t => { for (let i = 0; i < 5; i++) hiss(t + i * .045, .05, .34 - i * .04, 4200 - i * 300, { q: .7 }); tone(t, 1700, .3, .26, 'square', { to: 70, lp: 5200 }); tone(t, 95, .4, .5, 'sine', { to: 34 }); },
    puWarn: t => { tone(t, 1180, .09, .18, 'square', { lp: 3600 }); tone(t + .12, 1180, .09, .18, 'square', { lp: 3600 }); tone(t + .24, 1560, .12, .18, 'square', { lp: 3600 }); },
    puMine: t => { tone(t, 420, .1, .2, 'square', { lp: 1800 }); tone(t + .1, 210, .16, .24, 'square', { to: 120, lp: 1400 }); },
    puBoom: t => { hiss(t, .9, .6, 1700, { to: 70, q: .6, verb: 1 }); tone(t, 130, .7, .8, 'sine', { to: 26 }); hiss(t, .1, .35, 5200); },
    puSlow: t => { tone(t, 520, .7, .22, 'sawtooth', { to: 95, lp: 1500, verb: 1 }); hiss(t, .4, .12, 900, { to: 300 }); },
    puIce: t => { hiss(t, .6, .24, 7000, { to: 1800, q: 2, verb: 1 }); arp(t, [98, 93, 91, 86], .05, .3, .07, 'sine', { verb: 1 }); },
    puFreeze: t => { hiss(t, .35, .32, 6800, { q: 4, verb: 1 }); arp(t, [103, 98, 96, 91, 86], .03, .5, .09, 'triangle', { verb: 1 }); tone(t, 300, .3, .2, 'sine', { to: 90 }); },
    puShatter: t => { for (let i = 0; i < 7; i++) tone(t + i * .028, 2400 + ((i * 977) % 1900), .16, .08, 'triangle', { to: 1300, verb: 1 }); hiss(t, .3, .32, 5600, { to: 1500, verb: 1 }); },
    puGlitch: t => { for (let i = 0; i < 8; i++) tone(t + i * .045, [220, 1760, 440, 90, 1320, 310, 2100, 150][i], .04, .13, 'square', { lp: 5200 }); hiss(t + .1, .22, .14, 3000, { q: 5 }); },
    puSwap: t => { tone(t, 300, .35, .18, 'sine', { to: 1500, verb: 1 }); tone(t, 1500, .35, .18, 'sine', { to: 300, verb: 1 }); hiss(t + .1, .4, .18, 1200, { to: 6000, verb: 1 }); tone(t + .3, 110, .3, .4, 'sine', { to: 50 }); },
    puRewind: t => { for (let i = 0; i < 9; i++) tone(t + i * .07, 1500 - i * 130, .06, .11, 'sawtooth', { to: 1900 - i * 130, lp: 3200 }); hiss(t, .7, .18, 5000, { to: 500, q: 2, a: .4 }); },
    fork: t => { tone(t, 660, .12, .12, 'triangle', { dly: 1 }); tone(t + .1, 880, .16, .12, 'triangle', { dly: 1 }); }, route: t => { hiss(t, .45, .2, 600, { to: 4800, q: .9 }); arp(t, [64, 71, 76], .05, .25, .11, 'sawtooth', { lp: 2800, dly: 1 }); },
    buy: t => { arp(t, [88, 93], .06, .16, .12, 'sine'); arp(t + .14, [72, 79, 84], .05, .3, .11, 'triangle', { verb: 1 }); }
  };
  const last = {}; // isti zvuk ne sme da se slaže sam na sebe
  A.play = (n, x) => { if (!A.ready || ac.state !== 'running' || set().mute) return; const t = ac.currentTime + .001; if (t - (last[n] || 0) < (n === 'coin' ? .028 : .05)) return; last[n] = t; SFX[n](t, x); };
  A.names = Object.keys(SFX);

  /* ── Muzika ──
     Svaki svet: lestvica, akordi (stepeni), glavna melodija (2 fraze po 2 takta), bas i boja zvuka. Melodija prati akord, pa je uvek u skladu.
     Znak u melodiji: broj = stepen iznad osnove akorda, _ = produži, - = pauza. */
  const MIN = [0, 2, 3, 5, 7, 8, 10], PHR = [0, 1, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], HAR = [0, 2, 3, 5, 7, 8, 11], LYD = [0, 2, 4, 6, 7, 9, 11], PHD = [0, 1, 4, 5, 7, 8, 10];
  const SONG = [
    { sc: MIN, ch: [0, 5, 2, 6], a: '4__4__2_4__7__4_|2__2__1_0___4___', b: '7__7__4_7__9__7_|4_2_4_7_4___2_1_', bass: 'off', lead: 'sawtooth', arp: [0, 2, 4, 7, 4, 2, 4, 7] },
    { sc: PHR, ch: [0, 0, 5, 6], a: '0-00-0-4-0-00-2_|0-00-0-7_4_2_1_-', b: '4-44-4-7-4-44-2_|7_4_2_4_1_0_----', bass: 'gal', lead: 'square', arp: [0, 0, 7, 0, 4, 0, 2, 4] },
    { sc: DOR, ch: [0, 6, 5, 6], a: '4___2_4_5___4_2_|1___2___4_______', b: '7___5_7_9___7_5_|4_5_4_2_1___0___', bass: 'roll', lead: 'triangle', arp: [0, 4, 7, 4, 2, 4, 9, 4] },
    { sc: HAR, ch: [0, 5, 3, 4], a: '0_2_4__5_4_2_4__|2_1_0__2_4______', b: '7_5_4__5_7_9_7__|4_5_4_2_1_2_0___', bass: 'off', lead: 'square', arp: [0, 4, 2, 7, 4, 9, 7, 4] },
    { sc: MIN, ch: [0, 2, 6, 3], a: '0_7_4_7_2_7_4_7_|1_7_4_7_0_4_2_4_', b: '9_7_4_7_9_7_b_9_|7_4_2_4_7_9_7_4_', bass: 'gal', lead: 'square', arp: [0, 7, 4, 9, 2, 7, 4, 11] },
    { sc: LYD, ch: [0, 4, 5, 3], a: '4_____2_4___7___|6_____4_2_______', b: '9_____7_9___b___|7___4___6___4_2_', bass: 'roll', lead: 'sawtooth', arp: [0, 4, 7, 9, 11, 9, 7, 4] },
    { sc: PHD, ch: [0, 1, 0, 6], a: '0_00_1_2_1_0_00_|4_44_5_4_2_1_0__', b: '7_77_5_4_5_7_77_|9_7_5_4_2_1_2_4_', bass: 'gal', lead: 'sawtooth', arp: [0, 0, 1, 0, 4, 0, 2, 1] },
    { sc: MIN, ch: [5, 6, 0, 2], a: '7___4_7___4_9___|7___4___2_______', b: '9___7_9___b_9_7_|4___7___4___2___', bass: 'off', lead: 'triangle', arp: [7, 4, 9, 4, 11, 7, 9, 4] }
  ].map(q => Object.assign(q, { m: (q.a + '|' + q.b).split('|').join('').split('').map(c => (c === '-' ? -1 : c === '_' ? -2 : parseInt(c, 16))) }));
  /* Oblik pesme u taktovima: [dužina, deo]. Ukupno 64 takta (~100 s), pa se neprimetno vraća na početak teme. */
  const FORM = [[4, 'in'], [8, 'verse'], [4, 'build'], [16, 'drop'], [8, 'break'], [4, 'build'], [16, 'drop2'], [4, 'turn']], PART = FORM.flatMap(([n, k]) => Array.from({ length: n }, (_, i) => ({ k, i, n }))), BARS = PART.length, LOOP = 4;
  const deg = (S, d) => { const n = S.length, o = Math.floor(d / n); return S[d - o * n] + 12 * o; };
  const kick = (t, v) => { tone(t, 165, .22, v, 'sine', { to: 44, tt: .08, out: mus }); hiss(t, .012, v * .28, 3800, { out: mus }); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(.38, t); duck.gain.linearRampToValueAtTime(1, t + beatLen * .75); };
  const snare = (t, v) => { hiss(t, .15, v, 2100, { out: mus, q: .6, verb: 1 }); tone(t, 230, .1, v * .7, 'triangle', { to: 120, out: mus }); };
  const hat = (t, v, open) => hiss(t, open ? .11 : .03, v, 9000, { type: 'highpass', out: mus });

  function sched() {
    if (!A.playing || !ac || ac.state !== 'running') return;
    if (next < ac.currentTime - .3) next = ac.currentTime + .05; // posle pauze ne nadoknađuje zaostalo
    while (next < ac.currentTime + .14) advance();
  }
  function advance() { beatLen = 60 / N.WORLDS[A.world].music.bpm; note(next); next += beatLen / 4; if (++step >= BARS * 16) step = LOOP * 16; }
  function note(t) {
    const w = A.world, L = A.level, Q = SONG[w], S = Q.sc, s = step % 16, bar = Math.floor(step / 16), p = PART[bar], k = p.k, c = Q.ch[bar % 4], root = N.WORLDS[w].music.root, out = duck, lite = document.documentElement.classList.contains('lite'), n = (d, o = 0) => mtof(root + deg(S, c + d) + 12 * o);
    if (s % 4 === 0) { beatP = beatT; beatT = t; } if (ending) return;
    const drop = k === 'drop' || k === 'drop2', build = k === 'build', soft = k === 'break' || k === 'in', last = p.i === p.n - 1;
    /* podloga: mek akord koji diše ispod ritma */
    if (s === 0) [0, 2, 4].forEach((d, i) => (lite ? [0] : [-8, 8]).forEach(x => tone(t, n(d, 1), beatLen * 4.1, L ? (soft ? .034 : .022) : .036, 'sawtooth', { a: beatLen * (soft || !L ? .8 : .05), lp: 460 + L * 240 + (build ? p.i * 260 : 0), lpTo: 1000 + L * 420, lpT: beatLen * 2.6, det: x + i, out, verb: 1 })));
    if (L === 0) { // meni: isti motiv, mirno i bez bubnjeva
      if (s % 4 === 0) tone(t, n(Q.arp[(s / 4 + bar * 4) % 8], 2), beatLen * 1.4, .042, 'triangle', { out, dly: 1, verb: 1, a: .01 }); if (s === 0 || s === 10) tone(t, n(0, -1), beatLen * 1.8, .12, 'sine', { out, a: .02 });
      if (bar % 8 > 3) lead(t, Q, n, (bar % 4) * 16 + s, .034, 'sine', 1.6, out); return;
    }
    /* bubnjevi */
    const beat = !soft || L >= 3 || (k === 'break' && p.i > 3), fill = last && s >= 12;
    if (beat && !build) { if (s % 4 === 0 && !(fill && drop)) kick(t, .5); if (L >= 3 && (s === 14 || (s === 7 && bar % 2))) kick(t, .36); if (s === 4 || s === 12) snare(t, .2); if (fill && s % 2 === 0) snare(t, .1 + (s - 12) * .03); }
    else if (k === 'in' || k === 'break') { if (s === 0 || (p.i > 1 && s === 8)) kick(t, .4); }
    if (build) { const d = p.i < 2 ? 4 : p.i < 3 ? 2 : 1; if (s % d === 0 && !(last && s >= 12)) snare(t, .05 + .035 * p.i + s * .003); if (p.i < 3 && s % 4 === 0) kick(t, .44); if (s === 0 && p.i === 0) { hiss(t, beatLen * 15, .13, 500, { to: 9000, q: 1.4, a: beatLen * 13, out: mus }); tone(t, mtof(root + 12), beatLen * 15, .05, 'sawtooth', { to: mtof(root + 36), lp: 2600, a: beatLen * 10, out: mus }); } }
    if (drop && p.i === 0 && s === 0) { hiss(t, 1.4, .26, 6500, { to: 700, q: .5, out: mus, verb: 1 }); tone(t, 70, 1.1, .4, 'sine', { to: 28, out: mus }); }
    if (!soft || L > 1) { if (s % 4 === 2) hat(t, .075, true); else if (s % 2 === 0 || L >= 2) hat(t, L >= 2 ? .04 : .03); }
    /* bas: skokovit, galop ili valjan, po svetu */
    const B = Q.bass, hit = B === 'off' ? s % 4 === 2 || (L >= 2 && s % 4 === 3) : B === 'gal' ? s % 4 !== 1 && s % 4 !== 0 || (s % 8 === 0) : s % 2 === 0 || L >= 3;
    if (hit && !(build && p.i > 2)) { const up = s === 14 || (B === 'roll' && s % 8 === 6) ? 0 : -1; tone(t, n(0, up), beatLen * (B === 'off' ? .42 : .27), soft ? .14 : .22, w % 2 ? 'square' : 'sawtooth', { lp: (drop ? 700 : 380) + L * 260, lpTo: 140, q: 7, out }); if (drop && s % 4 === 2) tone(t, n(0, -1), beatLen * .4, .2, 'sine', { out }); }
    if (L >= 3 && s % 8 === 0) tone(t, n(s ? 1 : 0, -1), beatLen * 1.8, .1, 'sawtooth', { lp: 900, lpTo: 260, q: 9, det: 14, out });
    /* arpeđo: šesnaestine, u brzoj trci gušće i svetlije */
    if ((L >= 2 || s % 2 === 0) && !(k === 'in' && p.i < 1)) { const v = drop ? .03 : .044; tone(t, n(Q.arp[(L >= 2 ? s : s >> 1) % 8], 1), beatLen * .24, v, w === 4 || w === 1 ? 'square' : 'sawtooth', { lp: 1200 + L * 600 + 700 * Math.sin(step * .049), q: 4, out, dly: 1 }); }
    if (L >= 2 && drop && bar % 4 === 3 && s >= 12) for (let i = 0; i < 2; i++) tone(t + i * beatLen / 8, n(Q.arp[s % 8], 2), .04, .04, 'square', { lp: 5000, out }); // glitch ukras
    /* glavna melodija */
    const ms = (bar % 4) * 16 + s; if (drop) { lead(t, Q, n, ms, .062, Q.lead, 1, out, !lite); if (k === 'drop2' && L >= 2 && p.i >= 8) lead(t, Q, n, ms, .022, 'square', 1, out, false, 3); } else if (k === 'verse' && p.i >= 4) lead(t, Q, n, ms, .036, 'triangle', 1.1, out); else if (k === 'break') lead(t, Q, n, ms, .044, 'sine', 1.7, out); else if (k === 'turn' && p.i < 3) lead(t, Q, n, ms, .045, Q.lead, 1, out);
  }
  function lead(t, Q, n, i, v, type, len, out, wide, o = 2) { const d = Q.m[i % 64]; if (d < 0) return; let h = 1; while (i + h < 64 && Q.m[i + h] === -2 && h < 8) h++; const T = beatLen / 4 * h * .92 * len; for (const x of wide ? [-11, 0, 11] : [0]) tone(t, n(d, o - 1), T + .05, wide ? v * .55 : v, type, { lp: 3400 + A.level * 700, lpTo: 1300, q: 1.4, det: x, out, dly: 1, verb: 1, a: .006 }); }

  A.start = () => { if (!ac || A.playing) return; A.playing = true; next = ac.currentTime + .08; step = 0; ending = 0; timer = setInterval(sched, 40); };
  A.stop = () => { A.playing = false; clearInterval(timer); };
  A.mood = (level, world) => { if (level === 0 && A.level) { ending = 0; step = 0; } if (world !== undefined) A.world = world; A.level = level; }; // nov nivo se čuje od sledeće note
  A.top = () => { step = 0; ending = 0; }; // nova trka kreće od uvoda
  /* Kraj trke: ritam staje na udaru, a poslednji akord odzvoni */
  A.outro = win => { if (!A.ready || ending || ac.state !== 'running') return; ending = 1; const Q = SONG[A.world], r = N.WORLDS[A.world].music.root, t = Math.max(ac.currentTime + .02, next); kick(t, .5); hiss(t, 1.8, .2, 7000, { to: 500, q: .5, out: mus, verb: 1 }); (win ? [0, 2, 4, 7, 9] : [0, 2, 4]).forEach((d, i) => tone(t + (win ? i * .06 : 0), mtof(r + 12 + deg(Q.sc, d)), 2.6, .07, 'sawtooth', { lp: win ? 3200 : 900, lpTo: 300, out: mus, verb: 1, dly: 1 })); tone(t, mtof(r - 12), 2.4, .3, 'sine', { out: mus }); };
  /* Tihi zvuk koji traje dok traje zaštita */
  const loops = {}; A.hold = (k, on) => { if (!A.ready) return; const L = loops[k]; if (on && !L && ac.state === 'running') { const g = ac.createGain(), f = k === 'god' ? 196 : 147, q = [f, f * 1.5].map(x => { const z = ac.createOscillator(); z.type = 'sine'; z.frequency.value = x; z.connect(g); z.start(); return z; }), lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = k === 'god' ? 6 : 3; lg.gain.value = .012; lfo.connect(lg); lg.connect(g.gain); lfo.start(); q.push(lfo); g.gain.setValueAtTime(.0001, ac.currentTime); g.gain.linearRampToValueAtTime(.035, ac.currentTime + .2); g.connect(sfx); loops[k] = { g, q, lg }; } else if (!on && L) { delete loops[k]; const t = ac.currentTime; L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(0, t, .06); L.q.forEach(z => z.stop(t + .4)); L.q[0].onended = () => { L.q.forEach(z => z.disconnect()); L.lg.disconnect(); L.g.disconnect(); }; } };
  /* Provera: ista muzika iscrtana u memoriju, bez zvučnika (tests/ui.test.js) */
  A.render = async (world, level, sec, from = 0) => { const K = [ac, master, mus, sfx, duck, verb, dly, noise, muffle, next, step, beatT, beatP, ending, A.world, A.level]; let c; try { ac = c = new OfflineAudioContext(2, Math.ceil(sec * 32000), 32000); graph(); master.gain.value = 1; mus.gain.value = .62; next = .02; step = from * 16; ending = 0; A.world = world; A.level = level; while (next < sec - .1) advance(); } finally { [ac, master, mus, sfx, duck, verb, dly, noise, muffle, next, step, beatT, beatP, ending, A.world, A.level] = K; } const r = await c.startRendering(); return r; };
  A.muffle = on => { if (ac) muffle.frequency.setTargetAtTime(on ? 650 : 18000, ac.currentTime, .12); };
  A.beat = () => { if (!A.playing || !ac || ac.state !== 'running' || ending || !(set().music > 0) || set().mute) return 0; const t = ac.currentTime, b = t >= beatT ? beatT : beatP; return N.clamp(1 - (t - b) / (beatLen * .8), 0, 1) * (A.level ? .5 : .2); }; // zakazani udar se računa tek kad se čuje

  /* ── Povezivanje sa događajima igre ── */
  A.bind = () => {
    const on = (e, n) => N.on(e, x => A.play(typeof n === 'function' ? n(x) : n, x));
    on('start', 'start'); on('lane', 'lane'); on('edge', 'edge'); on('jump', 'jump'); on('slide', 'slide'); on('land', v => (v > 18 ? 'slam' : 'land')); on('near', 'near'); on('perfect', 'perfect'); on('combo', 'combo'); on('comboLost', 'comboLost'); on('smash', 'smash'); on('hurt', 'hurt'); on('death', 'death'); on('bounce', 'edge'); on('dash', 'dash'); on('dashReady', 'dashReady'); on('dashNo', 'edge'); on('powerEnd', 'powerEnd'); on('event', 'event'); on('overdrive', 'event'); on('tick', 'tick'); on('lowFuel', 'alarm'); on('timeUp', 'over'); on('beamFire', 'beam'); on('bossStart', 'boss'); on('bossHit', 'bossHit'); on('land3d', 'slam');
    N.on('coin', (c, k) => A.play('coin', k)); N.on('item', id => A.play(id)); N.on('power', id => { A.play('power'); if (id === 'slow' || id === 'freeze') A.play(id); }); N.on('shieldHit', () => A.play('shield')); N.on('world', (w, first) => { A.world = w; if (!first) A.play('world'); }); N.on('bossFire', o => { if (o.lane === 1 || o.k === 'X') A.play('fire'); }); N.on('bossEnd', e => A.play(e.win ? 'bossWin' : 'event')); N.on('eventEnd', e => A.play(e.ok ? 'reward' : 'comboLost')); N.on('chStart', c => A.play(c.id === 'chase' ? 'robot' : c.id === 'reactor' ? 'alarm' : 'chStart')); on('fork', 'fork'); on('route', 'route'); N.on('start', A.top); N.on('finish', () => A.outro(true)); N.on('death', () => { if (!N.Game.mp) A.outro(false); }); /* uživo posle pada može da se nastavi: muzika staje tek na kraju meča */ N.on('revive', () => { ending = 0; }); ['chItem', 'chPlate', 'chShow', 'chFail', 'chWin', 'respawn', 'finish', 'fly'].forEach(k => N.on(k, () => A.play(k)));
  };
})(window.NR);
