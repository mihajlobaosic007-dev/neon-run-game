/* NEON RUN – 24 mape u 8 svetova i njihova rotacija.
   Mapa = ručno složen niz deonica. Deonica = 'oblik putanje | zadatak @ posebno pravilo'.
     oblici:  straight, curve stepeni, s, zig, climb, hill, wave, spiral, cork (okretanje), bank  → js/path.js
     zadaci:  run, gaps, narrow, edge, fork (račvanje, js/forks.js), zig, islands, raft, crumble, levels, arena           → js/track.js
     pravila: @tunnel, @lowg (slaba gravitacija), @ice (klizavo), @arena
     C = izazov iz spiska `ch`, E = događaj. Prepreke unutar zadatka slaže generator, uvek drugačije. */
'use strict';
(function (N) {
  const M = (id, w, name, diff, arch, gate, tr, seq, ch) => ({ id, w, name, diff, arch, gate, tr, ch, seq: seq.map(s => { if (s === 'C' || s === 'E') return { t: s }; const [a, b] = s.split('|').map(q => q.trim()), [f, z] = b.split('@'), sh = a.split(/\s+/), fe = f.trim().split(/\s+/); return { t: 'S', sh: sh[0], sa: sh.slice(1).map(Number), f: fe[0], fa: fe.slice(1).map(Number), z: (z || '').trim(), src: s }; }) });
  // arch: varijanta arhitekture u js/world.js | gate: oblik ulazne kapije | tr: prelaz kojim se ULAZI u mapu
  N.MAPS = [
    M('city1', 0, 'Mostovi oblakodera', 1, 0, 'ring', 'portal', ['hill .14 | run 4', 'curve 75 | gaps 2', 'C', 'straight | fork', 'E', 's 55 | run 5', 'climb .16 -40 | narrow 2', 'C', 'curve 45 | fork', 'curve -95 | edge 3', 'hill -.18 | gaps 3'], ['hammers', 'doors', 'balance', 'generator', 'walls']),
    M('city2', 0, 'Preko krovova', 2, 1, 'frame', 'lift', ['straight | islands 4', 'zig 35 | zig 4', 'hill .1 | fork', 'C', 'hill .22 | islands 3', 'curve -60 | levels 2', 'curve -55 | fork', 'E', 'wave .12 | raft 3', 'C', 's 35 | fork', 'climb .18 | zig 5', 'curve 80 | run 4 @tunnel'], ['tiles', 'falling', 'chase', 'hack', 'balls']),
    M('city3', 0, 'Petlja 88', 2, 2, 'bars', 'corridor', ['bank .3 | run 4 @arena', 'straight | fork', 'spiral 330 -.09 | run 13', 'C', 'curve 110 | edge 4', 'E', 'straight | run 4 @tunnel', 's 80 | fork', 'C', 'spiral -200 .07 | gaps 5'], ['walls', 'chase', 'lasers', 'colors', 'hammers']),

    M('under1', 1, 'Livnica', 1, 0, 'bars', 'gateway', ['straight | run 4', 'hill -.16 | gaps 2', 'C', 'climb .08 | fork', 'curve 90 | raft 3', 'straight | narrow 3', 'E', 'zig 28 | edge 3', 'C', 'curve 30 | fork', 'curve -70 | crumble 3'], ['hammers', 'cylinder', 'generator', 'plates', 'walls']),
    M('under2', 1, 'Linija nula', 2, 1, 'arch', 'tunnel', ['curve 60 | run 5 @tunnel', 'straight | levels 2', 'C', 'hill -.2 | run 4 @tunnel', 'curve -120 | fork', 'E', 'straight | edge 4', 'C', 's 70 | run 5 @tunnel', 'hill -.1 | fork', 'curve 50 | gaps 3'], ['balls', 'doors', 'chase', 'hack', 'lasers']),
    M('under3', 1, 'Okno reaktora', 3, 2, 'frame', 'lift', ['spiral 360 -.12 | run 14', 'curve 45 | fork', 'C', 'straight | crumble 4', 'curve 70 | narrow 4', 'hill .1 | fork', 'E', 'spiral -180 .1 | raft 4', 'C', 'curve -55 | fork', 'hill .24 | islands 4', 'straight | zig 4'], ['reactor', 'falling', 'cylinder', 'memory', 'generator']),

    M('ruins1', 2, 'Slomljeni mostovi', 2, 0, 'broken', 'corridor', ['wave .1 | gaps 3', 'curve -50 | crumble 4', 's 35 | fork', 'C', 'straight | islands 4', 'E', 'straight | fork', 's 60 | edge 3', 'hill -.2 | gaps 3', 'C', 'curve 85 | crumble 3', 'climb .08 | fork'], ['falling', 'balance', 'chase', 'tiles', 'balls']),
    M('ruins2', 2, 'Zaraslo jezgro', 1, 1, 'arch', 'tunnel', ['s 45 | run 5', 'curve 100 | narrow 3', 'C', 'hill .15 | fork', 'E', 'curve -90 | run 4 @tunnel', 'straight | zig 4', 'C', 'curve 30 | fork'], ['plates', 'memory', 'balance', 'generator', 'colors']),
    M('ruins3', 2, 'Rebra kolosa', 3, 2, 'ring', 'gateway', ['climb .22 | islands 4', 'hill -.1 | fork', 'bank -.36 | crumble 4', 'C', 'spiral 250 -.13 | gaps 6', 'curve 45 | fork', 'E', 'straight | raft 4', 'zig 40 | zig 5', 'hill .1 | fork', 'C', 'hill -.25 | edge 4'], ['reactor', 'chase', 'tiles', 'walls', 'hammers']),

    M('japan1', 3, 'Ulica lampiona', 1, 0, 'torii', 'portal', ['straight | run 5', 's 40 | edge 2', 'C', 'curve -55 | fork', 'curve 65 | levels 1', 'E', 'hill .16 | run 4', 'straight | fork', 'C', 'curve -85 | run 5', 'zig 22 | narrow 2'], ['doors', 'hammers', 'colors', 'walls', 'balance']),
    M('japan2', 3, 'Nebeska pruga', 2, 1, 'bars', 'corridor', ['curve 50 | run 4', 'wave .13 | levels 2', 's 35 | fork', 'C', 'curve -130 | edge 4', 'E', 'straight | fork', 'straight | raft 3', 'spiral 220 .08 | run 9', 'C', 'climb .08 | fork', 'straight | narrow 4', 's 65 | gaps 3'], ['chase', 'hack', 'balls', 'plates', 'lasers']),
    M('japan3', 3, 'Hiljadu kapija', 2, 2, 'torii', 'lift', ['climb .24 | run 5', 'curve 30 | fork', 'curve 60 .12 | zig 4', 'C', 'climb .2 -80 | islands 3', 'hill -.1 | fork', 'E', 'spiral -270 .1 | run 11', 'C', 'hill -.26 | gaps 4', 'curve 45 | fork'], ['memory', 'doors', 'cylinder', 'falling', 'tiles']),

    M('grid1', 4, 'Trouglovi', 1, 0, 'tri', 'portal', ['curve 40 | run 4', 'straight | fork', 'C', 's 75 | run 5', 'E', 'curve -100 | gaps 3', 'hill .18 | fork', 'C', 'straight | run 3 @arena', 'curve 60 | edge 3'], ['memory', 'generator', 'tiles', 'hack', 'colors']),
    M('grid2', 4, 'Kockasti lavirint', 2, 1, 'frame', 'gateway', ['zig 45 4 | zig 6', 'curve 45 | fork', 'C', 'climb .2 | islands 4', 'hill .1 | fork', 'E', 'straight | crumble 5', 'C', 'hill -.22 | raft 3', 'curve -55 | fork', 'zig 40 3 | edge 4'], ['tiles', 'walls', 'plates', 'memory', 'lasers']),
    M('grid3', 4, 'Strim podataka', 3, 2, 'ring', 'tunnel', ['cork 1 | run 7', 's 35 | fork', 'curve 90 | narrow 4', 'C', 'spiral 300 .1 | gaps 6', 'straight | fork', 'E', 'cork -1 | run 7 @tunnel', 'straight | crumble 4', 'climb .08 | fork', 'C', 'wave .2 3 | islands 4'], ['hack', 'colors', 'lasers', 'chase', 'cylinder']),

    M('space1', 5, 'Solarni dokovi', 1, 0, 'ring', 'lift', ['straight | run 4', 'hill .16 | islands 3 @lowg', 'C', 'curve 30 | fork', 'curve 80 | edge 3', 'E', 's 50 | gaps 3 @lowg', 'straight | fork', 'C', 'curve -60 | run 5'], ['generator', 'balance', 'lasers', 'plates', 'falling']),
    M('space2', 5, 'Rotirajući hodnik', 2, 1, 'arch', 'corridor', ['cork 1 | run 7 @tunnel', 'hill -.1 | fork', 'curve -70 | narrow 3', 'C', 'straight | raft 3', 'curve 45 | fork', 'cork -1 | gaps 4 @tunnel', 'E', 'hill .1 | fork', 'C', 'hill -.2 | levels 2'], ['cylinder', 'hammers', 'hack', 'walls', 'chase']),
    M('space3', 5, 'Prsten asteroida', 3, 2, 'broken', 'portal', ['spiral 280 .12 | islands 5 @lowg', 'curve -55 | fork', 'C', 'curve -80 | crumble 4', 'wave .2 | islands 4 @lowg', 's 35 | fork', 'E', 'straight | zig 5', 'C', 'straight | fork', 'spiral -240 -.12 | raft 5', 'curve 40 | gaps 3 @lowg'], ['falling', 'balls', 'reactor', 'tiles', 'colors']),

    M('lava1', 6, 'Rafinerija', 1, 0, 'bars', 'gateway', ['hill -.14 | run 4', 'curve 70 | raft 2', 'C', 'climb .08 | fork', 'straight | crumble 3', 'E', 's 60 | run 5', 'curve -90 | gaps 3', 'C', 'climb .18 | edge 3', 'curve 30 | fork'], ['cylinder', 'hammers', 'lasers', 'generator', 'walls']),
    M('lava2', 6, 'Grlo kratera', 3, 1, 'broken', 'tunnel', ['spiral -340 -.13 | crumble 7', 'hill -.1 | fork', 'C', 'straight | narrow 4', 'E', 'curve 45 | fork', 'curve 120 .1 | raft 4', 'zig 42 | zig 5', 'C', 'hill .1 | fork', 'climb .26 | gaps 4', 'curve -50 | islands 4'], ['reactor', 'chase', 'falling', 'balls', 'tiles']),
    M('lava3', 6, 'Peć 9', 2, 2, 'frame', 'lift', ['straight | run 4 @tunnel', 'curve -60 | fork', 'C', 'hill .2 | crumble 4', 'curve 100 | run 5 @tunnel', 'curve -55 | fork', 'E', 'bank .34 | edge 4', 'C', 's 35 | fork', 'wave .15 | raft 3', 'straight | levels 2'], ['plates', 'reactor', 'walls', 'doors', 'hammers']),

    M('frost1', 7, 'Zaleđeni grad', 1, 0, 'frame', 'portal', ['curve -45 | run 5 @ice', 'hill .15 | gaps 2', 'C', 's 60 | run 4 @ice', 'E', 'straight | fork', 'curve 95 | edge 3', 'C', 'straight | fork', 'climb .16 | narrow 2', 'wave .1 | run 4 @ice'], ['balance', 'memory', 'doors', 'balls', 'generator']),
    M('frost2', 7, 'Kanjon ledenica', 2, 1, 'arch', 'tunnel', ['zig 32 | edge 4 @ice', 'climb .08 | fork', 'curve 80 | run 4 @tunnel', 'C', 'hill -.24 | gaps 4', 'curve 30 | fork', 'E', 'curve -110 | crumble 4', 'straight | islands 4', 'hill -.1 | fork', 'C', 's 85 | run 6 @ice'], ['balls', 'falling', 'tiles', 'chase', 'cylinder']),
    M('frost3', 7, 'Stanica Aurora', 3, 2, 'ring', 'corridor', ['climb .25 | narrow 4', 'spiral 260 -.1 | run 10 @ice', 'curve 45 | fork', 'C', 'straight | zig 5', 'E', 'hill .1 | fork', 'curve -70 | islands 4', 'bank -.34 | gaps 4', 'C', 'curve -55 | fork', 'hill .26 | raft 4', 'curve 60 | run 4 @ice'], ['colors', 'hack', 'lasers', 'reactor', 'memory'])
  ];
  N.mapById = id => N.MAPS.find(m => m.id === id);
  N.mapsOf = w => N.MAPS.filter(m => m.w === w);

  /* ── Rotacija ── nikad isti svet dvaput zaredom, poslednjih 10 mapa se preskače,
     a težina prati koliko je igrač odmakao (posle teške mape lakše dolazi lakša). */
  N.MapRotation = {
    MEMORY: 10,
    pick(rng, recent, stage, world) {
      const last = recent.length ? N.mapById(recent[recent.length - 1]) : null, want = N.clamp(1 + stage * .5, 1, 3), hard = last && last.diff === 3;
      let pool = N.MAPS.filter(m => (world === undefined ? !last || m.w !== last.w : m.w === world)), k = this.MEMORY, free = [];
      while (!(free = pool.filter(m => !recent.slice(-k).includes(m.id))).length && k > 0) k--; if (!free.length) free = pool;
      const lastW = recent.slice(-4).map(i => (N.mapById(i) || {}).w);
      return rng.weighted(free, m => { const d = Math.abs(m.diff - (hard ? Math.min(want, 2) : want)); return (d < .6 ? 5 : d < 1.2 ? 2 : .5) * (lastW.includes(m.w) ? .35 : 1); });
    },
    note(recent, id) { recent.push(id); if (recent.length > 14) recent.splice(0, recent.length - 14); return recent; }
  };
})(window.NR);
