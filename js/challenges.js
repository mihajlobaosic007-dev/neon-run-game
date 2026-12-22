/* NEON RUN – izazovi na stazi (16 vrsta).
   Svaki izazov je niz redova na samoj stazi. Polje reda po traci: '.' sigurno, G nema poda, X zid, L preskoči, H provuci se, P pogrešna ploča.
   `sol` je rešenje (traka + potez) – generator ga pravi zajedno sa preprekama, pa je svaki izazov dokazivo prohodan.
   Kretanje opasnosti zavisi od pređenog puta, ne od sata: isti je na svakom uređaju i uz usporenje. */
'use strict';
(function (N) {
  const C = N.Challenge = {};
  // need: skuplja se nešto; kapija na kraju ne pušta dok nije sve tu | show: koliko sekundi pre prvog reda počinje uputstvo
  const D = (name, hint, color, o) => Object.assign({ name, hint, color, need: false, show: 0, wide: false }, o);
  C.DEF = {
    hammers: D('ROTIRAJUĆI ČEKIĆI', 'Beži iz trake gde sija meta', '#ff5a3c', { wide: true }),
    doors: D('PRAVA VRATA', 'Prođi kroz vrata sa istim simbolom', '#22e6ff', { show: 2 }),
    tiles: D('PLOČE KOJE NESTAJU', 'Crvene padaju. Ostani na plavim', '#4da6ff'),
    memory: D('POD ZA PAMĆENJE', 'Zapamti svetli put', '#4dff9a', { show: 3.1 }),
    generator: D('GENERATOR', 'Sakupi 3 ćelije da otvoriš kapiju', '#ffe14d', { need: true, wide: true }),
    chase: D('ROBOT TE JURI', 'Beži! Skači i menjaj traku', '#ff2f6d', { show: 2.2 }),
    balls: D('DŽINOVSKE KUGLE', 'Kugle se kotrljaju ka tebi', '#ff8a2e', { wide: true }),
    balance: D('NESTABILNI MOST', 'Most se naginje. Drži se više strane', '#ffd23e'),
    walls: D('POKRETNI ZIDOVI', 'Prođi kroz otvor u zidu', '#b06bff'),
    lasers: D('LASERSKA ARENA', 'Preživi sve talase', '#ff2f6d', { wide: true }),
    plates: D('PLOČE PO REDU', 'Staj na brojeve redom', '#4dff9a', { show: .5 }),
    hack: D('HAKUJ KAPIJU', 'Skoči tačno u svaki prsten', '#00ffc8', { need: true }),
    falling: D('PLATFORME KOJE PADAJU', 'Skači pre nego što se sruše', '#ffb347'),
    cylinder: D('ROTIRAJUĆI VALJAK', 'Izbegni krila na valjku', '#ff6bf0'),
    colors: D('NIZ BOJA', 'Zapamti boje i staj tim redom', '#ff6bf0', { show: 3.4 }),
    reactor: D('BEG IZ REAKTORA', 'Sve se ruši iza tebe!', '#ff6a1f', { show: 1.2 })
  };
  C.COLORS = ['#22e6ff', '#ff3d7f', '#ffe14d', '#4dff9a'];
  C.SYMBOLS = [14, 13, 4, 0, 6, 5]; // pločice iz atlasa ikona

  /* ── Pravljenje ── */
  C.build = (T, id, lvl) => {
    const r = T.rng, def = C.DEF[id], v = N.clamp(T.speedAt(T.z) * .86, 12.5, 19), z0 = T.z, beat = [1.08, .92, .8][lvl - 1];
    const c = { id, def, lvl, v, z0, cp: z0 + v * .7, z1: 0, rows: [], items: [], sol: [], state: 'wait', tries: 0, got: 0, need: 0, seed: r.next() * 99, gate: null, plan: null, shown: false };
    let z = c.cp + v * Math.max(1.5, def.show + .4), b = 1; c.first = z;
    const rnd3 = () => r.int(0, 2), near = q => (q === 1 ? r.pick([0, 2]) : 1), other = q => (q + r.int(1, 2)) % 3;
    /* red: dt = razmak u sekundama, len = dužina u sekundama */
    const R = (dt, len, k, safe, act, o) => { z += dt * v; const q = Object.assign({ z, len: len * v, k, b: safe, act: act || '', passed: false, bad: false, ok: false, t: 0 }, o); c.rows.push(q); c.sol.push({ z, len: q.len, lane: safe, act: act || '' }); z += q.len; b = safe; return q; };
    const all = k => [k, k, k], but = (k, ...safe) => [0, 1, 2].map(l => (safe.includes(l) ? '.' : k));
    const coin = (lane, zz, n = 2) => { for (let i = 0; i < n; i++) T.coin(N.laneX(lane), .9, zz + i * 1.6); };
    /* povezan put po poljima: u redu gde se skreće bezbedna su oba polja */
    const path = (n, len, gaps) => { let p = 1; for (let i = 0; i < n; i++) { if (gaps && i && i % 3 === 0) R(0, .26, all('G'), p, 'L', { pit: true }); const q = i % 3 === 2 && gaps ? p : r.chance(.72) ? near(p) : p; R(0, len, but('G', p, q), q, '', { from: p, i }); p = q; } };
    const SET = {
      hammers() { const n = [4, 6, 8][lvl - 1]; for (let i = 0; i < n; i++) { if (lvl > 1 && i % 3 === 2) { R(beat, .05, all('L'), b, 'L', { bar: true }); continue; } const s = other(b), two = r.chance([.2, .55, .9][lvl - 1]), k = but('X', s); if (!two) k[[0, 1, 2].find(l => l !== s && l !== b) ?? b] = '.'; R(beat, .05, k, s, '', { dir: r.pick([-1, 1]) }); coin(s, z + 1.5, 1); } },
      doors() { const n = lvl; for (let i = 0; i < n; i++) { const s = i ? other(b) : rnd3(), sy = r.shuffle(C.SYMBOLS.slice()).slice(0, 3), tint = r.shuffle([0, 1, 2]); R(i ? 2 : 0, .04, but('X', s), s, '', { door: true, sy, want: sy[s], tint, i }); c.rows[c.rows.length - 1].clue = z - v * 1.95; coin(s, z + 2, 3); } },
      tiles() { path([6, 9, 12][lvl - 1], [.52, .48, .44][lvl - 1], lvl > 1); },
      memory() { path([4, 6, 8][lvl - 1], .54, false); },
      generator() { c.need = 3; let s = 1; for (let i = 0; i < 3; i++) { s = other(s); const risky = lvl > 1 ? i !== 1 : i === 1; const w = R(beat * 1.15, risky ? .3 : .05, risky ? but('G', 1 === s ? 0 : 1) : but('X', s), s, risky ? 'L' : '', { pit: false, cellLane: s }); c.items.push({ k: 'cell', lane: s, x: N.laneX(s), y: risky ? 1.5 : .9, z: risky ? w.z + w.len / 2 : w.z + w.len + v * .25, got: false }); if (!risky) R(.2, .05, all('.'), s); if (lvl > 1) { const q = other(s); R(beat, .05, but('X', q), q); s = q; } } },
      chase() { const n = [7, 10, 13][lvl - 1]; for (let i = 0; i < n; i++) { const q = r.int(0, 4), g = i ? beat * .98 : 0; if (q === 0) R(g, .26, all('G'), b, 'L', { pit: true }); else if (q === 1) R(g, .03, all('L'), b, 'L', { laser: 1 }); else if (q === 2) R(g, .03, all('H'), b, 'H', { laser: 2 }); else if (q === 3) { const s = other(b); R(g, .05, but('X', s), s, '', { wall: true, from: b }); } else { const s = other(b), k = all('.'); k[b] = 'X'; if (lvl > 1) k[3 - b - s] = 'X'; R(g, .06, k, s, '', { fist: true }); } } },
      balls() { const n = [5, 7, 10][lvl - 1]; for (let i = 0; i < n; i++) { const s = other(b), k = but('X', s); if (lvl === 1 || r.chance(.3)) k[3 - b - s] = '.'; R(beat, .07, k, s, '', { ball: true }); coin(s, z + 1, 1); } },
      balance() { const n = [4, 6, 8][lvl - 1]; let s = r.pick([-1, 1]); for (let i = 0; i < n; i++) { const hi = s > 0 ? 0 : 2; R(i ? [.62, .54, .46][lvl - 1] : .2, .62, lvl === 1 ? but('G', 1, hi) : but('G', hi), hi, '', { tilt: s }); s = r.chance(.75) ? -s : s; } },
      walls() { const n = [4, 6, 9][lvl - 1]; for (let i = 0; i < n; i++) { const s = other(b), f = b; R(beat * 1.05, .05, but('X', s), s, lvl === 3 && i % 3 === 2 ? 'L' : '', { wall: true, from: f }); if (lvl === 3 && i % 3 === 2) c.rows[c.rows.length - 1].k[s] = 'L'; } },
      lasers() { const n = [6, 9, 12][lvl - 1]; for (let i = 0; i < n; i++) { const q = i % 3 === 2 ? 2 : r.int(0, 1), g = i % 3 === 0 && i ? beat * 1.5 : beat; if (q === 0) R(g, .03, all('L'), b, 'L', { laser: 1 }); else if (q === 1) R(g, .03, all('H'), b, 'H', { laser: 2 }); else { const s = other(b); R(g, .03, but('X', s), s, '', { laser: 3 }); } } },
      plates() { const n = [3, 4, 5][lvl - 1]; for (let i = 0; i < n; i++) { const s = r.chance(.3) ? b : other(b), o = r.shuffle([1, 2, 3, 4, 5, 6].filter(q => q !== i + 1)), nums = [0, 1, 2].map(l => (l === s ? i + 1 : o[l])); R(beat * 1.1, .24, but('P', s), s, '', { plate: true, nums, must: true, i }); } },
      hack() { const n = [3, 4, 6][lvl - 1]; c.need = n; for (let i = 0; i < n; i++) { const s = other(b); R(beat * 1.15, .05, all('.'), s, 'J', { node: true }); c.items.push({ k: 'node', lane: s, x: N.laneX(s), y: 1.75, z: z - .1, got: false }); } },
      falling() { const n = [5, 7, 10][lvl - 1]; let s = 1; for (let i = 0; i < n; i++) { const q = r.chance(.6) ? near(s) : s, keep = lvl === 1 ? [s, near(s)] : [s]; if (q !== s && !keep.includes(q)) keep.push(q); R(0, [.66, .6, .54][lvl - 1], but('G', ...keep), q, '', { slab: true, from: s, i }); if (i < n - 1) R(0, .25, all('G'), q, 'L', { pit: true }); s = q; } },
      cylinder() { const n = [5, 7, 10][lvl - 1]; for (let i = 0; i < n; i++) { if (lvl > 1 && i % 4 === 3) { R(beat, .03, all('L'), b, 'L', { fin: true, bar: true }); continue; } const s = other(b), k = but('X', s); if (lvl === 1 || r.chance(.35)) k[3 - b - s] = '.'; R(beat, .05, k, s, '', { fin: true, dir: r.pick([-1, 1]) }); } },
      colors() { const n = [3, 4, 5][lvl - 1], seq = []; for (let i = 0; i < n; i++) seq.push(r.int(0, 3)); c.plan = seq; for (let i = 0; i < n; i++) { const s = r.chance(.3) ? b : other(b), o = r.shuffle([0, 1, 2, 3].filter(q => q !== seq[i])), cols = [0, 1, 2].map(l => (l === s ? seq[i] : o[l])); R(beat * 1.1, .24, but('P', s), s, '', { plate: true, cols, must: true, i }); } },
      reactor() { const n = [7, 10, 13][lvl - 1]; for (let i = 0; i < n; i++) { const q = r.int(0, 3), g = i ? beat * .96 : 0; if (q === 0) R(g, .27, all('G'), b, 'L', { pit: true }); else if (q === 1) { const s = other(b), k = all('.'); k[b] = 'X'; if (lvl > 1) k[3 - b - s] = 'X'; R(g, .08, k, s, '', { rock: true }); } else if (q === 2) { const s = near(b); R(g, .4, but('G', s), s, '', { slab: true, from: s }); } else R(g, .03, all('H'), b, 'H', { flame: true }); } }
    };
    SET[id]();
    if (c.need) { z += v * .75; c.gate = z; z += v * .3; }
    c.last = z; z += v * .9; c.z1 = z;
    if (def.wide) T.zones.push({ k: 'arena', z0: c.cp, z1: c.last, map: T.map });
    if (id === 'cylinder') T.zones.push({ k: 'drum', z0: c.first - v * .3, z1: c.last, map: T.map });
    T.z = z; T.t += (z - z0) / v; T.ready = [T.t, T.t, T.t]; T.lane = b; T.laneReady = T.t;
    return c;
  };

  /* ── Stanje sveta ── */
  // Pod: polja G su rupe; do trenutka nestajanja izgledaju čvrsto (crta ih js/challenge-view.js)
  C.maskOf = q => (q.k[0] === 'G' ? 1 : 0) | (q.k[1] === 'G' ? 2 : 0) | (q.k[2] === 'G' ? 4 : 0);
  C.reset = c => { for (const q of c.rows) { q.passed = q.bad = q.ok = false; q.t = 0; q.touch = 0; } c.state = 'run'; };
  C.tilt = (c, z) => { let a = 0; for (const q of c.rows) if (q.tilt) { const m = q.z + q.len / 2, w = q.len / 2 + c.v * .3, d = Math.abs(z - m); if (d < w * 1.6) a += q.tilt * .3 * N.smooth(1 - d / (w * 1.6)); } return a; };

  /* Jedan korak: vraća razlog greške ili '' */
  C.step = (c, g, dt) => {
    const p = g.p, d = g.dist, safe = g.invuln() || g.grace > 0;
    if (c.state === 'wait') { if (d < c.z0) return ''; c.state = 'run'; N.emit('chStart', c); }
    if (c.state !== 'run') return '';
    if (!c.shown && d > c.first - c.v * Math.max(c.def.show, .1) && c.def.show) { c.shown = true; N.emit('chShow', c); }
    for (const it of c.items) if (!it.got && Math.abs(it.z - d) < (it.k === 'node' ? 1 : 1.2) && Math.abs(p.x - it.x) < 1 && (it.k !== 'node' || p.y > .7) && (it.k === 'node' || p.y + 1.8 > it.y)) { it.got = true; c.got++; N.emit('chItem', it, c); }
    for (const q of c.rows) {
      if (q.passed) continue; const rel = q.z - d; if (rel > 2) break;
      if (rel + q.len < -.4) { q.passed = true; if (q.must && !q.ok && !safe) return 'miss'; if (!q.bad) N.emit('chRow', q, c); continue; }
      const l = N.clamp(Math.round(p.x / N.LANE) + 1, 0, 2), k = q.k[l], inside = rel < -.12 && rel + q.len > .12;
      if (inside && p.y < .06) { q.touch |= 1 << l; if (q.must && k === '.' && !q.ok && Math.abs(p.x - N.laneX(l)) < .75) { q.ok = true; N.emit('chPlate', q, c); } }
      if (q.ok && q.must) continue;
      if (k === 'G') { if (inside && p.y < .05 && !(q.pit && (rel > -.35 || rel + q.len < .35))) { if (safe) { q.bad = true; continue; } return 'fall'; } }
      else if (k === 'P') { if (rel < -.6 && rel + q.len > .5 && p.y < .06 && Math.abs(p.x - N.laneX(l)) < .55 && !safe) return 'plate'; }
      if (rel <= .32 && rel + q.len >= -.32) for (let i = 0; i < 3; i++) { const w = q.k[i]; if (w !== 'X' && w !== 'L' && w !== 'H') continue; if (Math.abs(p.x - N.laneX(i)) > .98) continue; if (w === 'L' && p.y >= .7) continue; if (w === 'H' && p.y + p.h <= 1.15) continue; if (safe) { q.bad = true; continue; } if (!q.bad) return w === 'H' ? 'high' : w === 'L' ? 'low' : 'hit'; }
    }
    if (c.gate && d > c.gate - .6 && c.got < c.need) return 'gate';
    if (d >= c.last) { c.state = 'done'; N.emit('chDone', c); }
    return '';
  };
  C.WHY = { fall: 'Pao si', hit: 'Udarac', low: 'Trebalo je skočiti', high: 'Trebalo je kliznuti', plate: 'Pogrešna ploča', miss: 'Preskočio si ploču', gate: 'Kapija je zaključana' };
})(window.NR);
