/* NEON RUN – račvanja: dve potpuno odvojene staze sa svojim izgledom, preprekama i nagradama.
   Ovde je samo opis putanja; staze pravi js/track.js (`fork`), izbor vodi js/game.js, crta ih js/deck.js.
   Putanja: skin (izgled), name, hard (0 lakša, 1 teža), up (koliko je „visoka“ u odnosu na drugu), f (zadaci iz js/track.js) */
'use strict';
(function (N) {
  const P = (skin, name, hard, up, ...f) => ({ skin, name, hard, up, f: f.map(s => { const a = s.split(' '); return [a[0], a.slice(1).map(Number)]; }) });
  const F = N.Forks = {
    APPROACH: 2.5,   // s čiste staze za odluku
    LEN: 5.5,        // s trajanja deonice pre spajanja
    LONG: 11.5,      // s trajanja svake strane velikog račvanja
    RATE: [.95, 1.09], // brzina kretanja: lakša putanja je duža i mirnija, teža je kraća i brža
    AMT: 7.2,        // m od ose do sredine svake grane
    H: 2.6,          // m visinske razlike od ose
    /* Po svetu tri para. Prvi je lakši, drugi teži; strana (levo/desno) se bira iz semena staze. */
    PAIRS: [
      [[P('bridge', 'Viseći most', 0, 1, 'run 2', 'edge 2'), P('alley', 'Neonski sokak', 1, 0, 'narrow 3', 'zig 3')], [P('street', 'Sporedna ulica', 0, 0, 'run 3', 'levels 1'), P('roof', 'Prečica preko krovova', 1, 1, 'islands 2', 'gaps 2')], [P('glass', 'Stakleni tunel', 0, 1, 'run 3'), P('broken', 'Oštećen nadvožnjak', 1, 0, 'crumble 3', 'gaps 1')]],
      [[P('ramp', 'Teretna rampa', 0, 1, 'run 3'), P('service', 'Podzemni prolaz', 1, 0, 'narrow 3', 'run 2')], [P('street', 'Pogonska hala', 0, 0, 'run 2', 'levels 1'), P('plat', 'Viseće platforme', 1, 1, 'islands 2', 'raft 1')], [P('service', 'Cevovod', 0, 0, 'run 3'), P('broken', 'Polomljena traka', 1, 1, 'crumble 4')]],
      [[P('ramp', 'Obilazak oko ruševina', 0, 0, 'run 3', 'edge 2'), P('broken', 'Srušeni most', 1, 1, 'crumble 3', 'gaps 2')], [P('hidden', 'Skriveni prolaz', 0, 0, 'run 3'), P('plat', 'Ostaci stubova', 1, 1, 'islands 3')], [P('bridge', 'Most od korenja', 0, 1, 'run 2', 'edge 2'), P('service', 'Stari kanal', 1, 0, 'narrow 4')]],
      [[P('street', 'Ulica lampiona', 0, 0, 'run 3'), P('roof', 'Krovovi hrama', 1, 1, 'islands 2', 'zig 3')], [P('bridge', 'Crveni most', 0, 1, 'run 2', 'levels 1'), P('alley', 'Tesni sokak', 1, 0, 'narrow 4')], [P('ramp', 'Uspon ka hramu', 0, 1, 'run 3'), P('hidden', 'Tajni prolaz', 1, 0, 'zig 3', 'narrow 2')]],
      [[P('glass', 'Svetlosni tunel', 0, 0, 'run 3'), P('plat', 'Lebdeće ploče', 1, 1, 'islands 2', 'zig 3')], [P('ramp', 'Silazna putanja', 0, 0, 'run 3', 'edge 2'), P('broken', 'Oštećeni sektor', 1, 1, 'crumble 4')], [P('bridge', 'Most podataka', 0, 1, 'run 2', 'levels 1'), P('hidden', 'Šifrovani prolaz', 1, 0, 'narrow 3', 'zig 2')]],
      [[P('glass', 'Osmatračnica', 0, 1, 'run 3'), P('service', 'Servisni kanal', 1, 0, 'narrow 3', 'run 2')], [P('ramp', 'Pristanišna rampa', 0, 0, 'run 2', 'edge 2'), P('plat', 'Slobodne platforme', 1, 1, 'raft 2', 'islands 1')], [P('bridge', 'Solarni most', 0, 1, 'run 3'), P('broken', 'Pogođeni dok', 1, 0, 'crumble 3', 'gaps 1')]],
      [[P('bridge', 'Čelični most', 0, 1, 'run 3'), P('service', 'Prolaz ispod peći', 1, 0, 'narrow 3', 'run 2')], [P('ramp', 'Hladni obilazak', 0, 0, 'run 2', 'edge 2'), P('plat', 'Ploče nad lavom', 1, 1, 'islands 2', 'raft 1')], [P('street', 'Livnička hala', 0, 0, 'run 3'), P('broken', 'Istopljeni most', 1, 1, 'crumble 4')]],
      [[P('glass', 'Topli tunel', 0, 0, 'run 3'), P('broken', 'Napukli most', 1, 1, 'crumble 3', 'gaps 1')], [P('street', 'Zavejana ulica', 0, 0, 'run 2', 'levels 1'), P('roof', 'Zaleđeni krovovi', 1, 1, 'islands 2', 'gaps 2')], [P('ramp', 'Spust niz lednik', 0, 0, 'run 3'), P('alley', 'Ledena pukotina', 1, 1, 'narrow 3', 'zig 2')]]
    ],
    COL: [[.13, .9, 1], [1, .3, .74]], CSS: ['#22e6ff', '#ff4dbd'], // levo cijan, desno roze

    /* Razmak grana na mestu z: [u stranu, u visinu]; desna grana dobija +, leva − */
    off(f, z, out) {
      out[0] = out[1] = 0; if (z <= f.zl || z >= f.z1) return out;
      const a = z - f.zl, b = f.z1 - z, k = N.smooth(a / f.e) * N.smooth(b / f.e); out[0] = f.amt * k;
      out[1] = f.h * N.smooth((a - f.e * .5) / (f.e * .9)) * N.smooth((b - f.e * .5) / (f.e * .9)); return out;
    },
    route: (f, br) => (br < 0 ? f.L : f.R)
  };
})(window.NR);
