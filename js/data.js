/* NEON RUN – sadržaj igre: svetovi, skinovi, tragovi, powerupi, misije, dostignuća, režimi */
'use strict';
(function (N) {
  /* ───────── SVETOVI ───────── */
  // obs: težine tipova prepreka po vrsti (X = zaobiđi, L = preskoči, H = provuci se)
  N.WORLDS = [
    { id: 'mega', name: 'NEON CYBER CITY', tag: 'Megalopolis 2157', css: '#22e6ff', css2: '#ff2fa0', fog: [.10, .05, .24], fogD: .011, amb: [.20, .18, .42], ground: [.10, .06, .22], left: [.0, .75, 1.0], right: [1.0, .12, .62], winA: [.25, .9, 1.0], winB: [1.0, .35, .75],
      obs: { X: { barrier: 3, car: 4, rotor: 1, grid: 1 }, L: { hurdle: 3, laserLow: 1 }, H: { gate: 3, laserHigh: 1 }, S: { drone: 3 }, M: { mover: 1 }, long: 'bus' }, boss: 'sentinel', music: { root: 45, bpm: 118, scale: [0, 3, 5, 7, 10] } },
    { id: 'under', name: 'CYBERPUNK UNDERGROUND', tag: 'Linija 0 · dubina 400 m', css: '#ffa02e', css2: '#1fe0c0', fog: [.025, .07, .085], fogD: .014, amb: [.12, .19, .20], ground: [.05, .05, .05], left: [.05, .85, .72], right: [1.0, .52, .10], winA: [.2, 1, .8], winB: [1, .6, .2],
      obs: { X: { barrier: 1, crate: 3, grid: 3, rotor: 1 }, L: { hurdle: 1, electric: 3, laserLow: 2 }, H: { gate: 1, pipe: 4 }, S: { drone: 1 }, M: { mover: 4 }, long: 'train' }, boss: 'titan', music: { root: 40, bpm: 124, scale: [0, 2, 3, 7, 8] } },
    { id: 'waste', name: 'ABANDONED MEGASTRUCTURE', tag: 'Zona kolapsa', css: '#7dffb0', css2: '#ffb347', fog: [.10, .20, .19], fogD: .012, amb: [.26, .36, .34], ground: [.09, .13, .11], left: [.25, 1.0, .62], right: [1.0, .62, .22], winA: [.5, 1, .7], winB: [1, .7, .3],
      obs: { X: { debris: 4, mine: 2, slab: 4, barrier: 1 }, L: { root: 3, electric: 3 }, H: { vine: 4, pipe: 1 }, S: { drone: 2 }, M: { mover: 1 }, long: 'wreck' }, boss: 'titan', music: { root: 43, bpm: 112, scale: [0, 1, 5, 7, 8] } },
    { id: 'japan', name: 'NEON JAPAN', tag: 'Neo-Kjoto · 桜通り', css: '#ff5fb4', css2: '#ffce5a', fog: [.24, .055, .20], fogD: .011, amb: [.32, .17, .36], ground: [.15, .05, .14], left: [1.0, .22, .55], right: [.55, .35, 1.0], winA: [1, .75, .4], winB: [1, .3, .6],
      obs: { X: { daruma: 4, barrier: 2, car: 1 }, L: { hurdle: 3, laserLow: 1 }, H: { lantern: 4, gate: 1 }, S: { drone: 1 }, M: { mover: 2 }, long: 'bus' }, boss: 'sentinel', music: { root: 45, bpm: 122, scale: [0, 2, 3, 7, 8] } },
    { id: 'quantum', name: 'DIGITAL GRID', tag: 'Sloj ∞ · nestabilno', css: '#19f0ff', css2: '#ff4fd0', fog: [.17, .05, .36], fogD: .009, amb: [.30, .24, .62], ground: [.06, .08, .34], left: [.05, .85, 1.0], right: [.95, .28, .85], winA: [.2, .9, 1], winB: [1, .35, .85],
      obs: { X: { cube: 5, grid: 2, rotor: 2 }, L: { laserLow: 4, electric: 1 }, H: { laserHigh: 4 }, S: { drone: 2 }, M: { mover: 3 }, long: 'monolith' }, boss: 'guardian', music: { root: 42, bpm: 130, scale: [0, 2, 5, 7, 9] } },
    { id: 'space', name: 'SPACE STATION', tag: 'Orbitala HELIOS', css: '#7fc4ff', css2: '#ffb45a', fog: [.045, .075, .15], fogD: .009, amb: [.34, .38, .47], ground: [.13, .15, .2], left: [.45, .75, 1.0], right: [1.0, .62, .25], winA: [.6, .85, 1], winB: [1, .7, .3],
      obs: { X: { crate: 2, grid: 2, mine: 2, rotor: 2 }, L: { hurdle: 2, electric: 2 }, H: { gate: 4, laserHigh: 1 }, S: { drone: 3 }, M: { mover: 3 }, long: 'train' }, boss: 'firewall', music: { root: 38, bpm: 116, scale: [0, 2, 4, 7, 11] } },
    { id: 'volcano', name: 'VOLCANIC REACTOR', tag: 'Reaktor VULKAN-3 · 1.400 °C', css: '#ff6a1f', css2: '#ffd23e', fog: [.24, .055, .025], fogD: .012, amb: [.34, .17, .13], ground: [.26, .07, .03], left: [1.0, .34, .06], right: [1.0, .66, .16], winA: [1, .45, .1], winB: [1, .8, .3],
      obs: { X: { firejet: 5, crate: 2, mine: 1, rotor: 1 }, L: { lavaflow: 4, hurdle: 1 }, H: { flamebar: 4, pipe: 1 }, S: { drone: 1 }, M: { mover: 3 }, long: 'wreck' }, boss: 'titan', music: { root: 41, bpm: 126, scale: [0, 1, 4, 7, 8] } },
    { id: 'frost', name: 'FROZEN FUTURE', tag: 'Polarna baza · −71 °C', css: '#8fe3ff', css2: '#b9a6ff', fog: [.15, .27, .43], fogD: .011, amb: [.24, .33, .47], ground: [.11, .17, .26], left: [.25, .72, 1.0], right: [.58, .45, 1.0], winA: [.75, .95, 1], winB: [1, .82, .55],
      obs: { X: { icicle: 4, iceblock: 4, snowball: 3 }, L: { icewall: 4, laserLow: 1 }, H: { icebar: 4, laserHigh: 1 }, S: { drone: 2 }, M: { mover: 2 }, long: 'monolith' }, boss: 'guardian', music: { root: 44, bpm: 120, scale: [0, 2, 3, 7, 10] } }
  ];

  ['Krovovi, mostovi i vazdušni saobraćaj', 'Mašine, pokretne platforme i vozovi', 'Ploče koje se ruše pod nogama', 'Lampioni, kapije i nebeska pruga', 'Staza koja se okreće i nestaje', 'Slaba gravitacija i dugi skokovi', 'Vatra, lava i platforme koje se tope', 'Klizava staza i ledenice'].forEach((t, i) => { N.WORLDS[i].mech = t; });

  /* ───────── POWERUPI ───────── */
  N.POWERS = {
    shield: { name: 'Štit', short: 'ŠTIT', desc: 'Upija jedan sudar', color: '#2ee6ff', dur: 16, w: 3, tile: 0 },
    slow: { name: 'Usporenje', short: 'USPORENJE', desc: 'Svet se usporava, ti ne', color: '#b06bff', dur: 6, w: 2, tile: 1 },
    double: { name: 'Dupli poeni', short: 'POENI ×2', desc: 'Duplira sve poene', color: '#ffd23e', dur: 10, w: 3, tile: 2 },
    magnet: { name: 'Magnet', short: 'MAGNET', desc: 'Privlači novčiće', color: '#ff4d6d', dur: 11, w: 3, tile: 3 },
    dash: { name: 'Energy Dash', short: 'DASH', desc: 'Neranjiv i brz', color: '#4dff9a', dur: 3.6, w: 1.3, tile: 4 },
    rush: { name: 'Coin Rush', short: 'COIN RUSH', desc: 'Kiša novčića', color: '#ffae2e', dur: 8, w: 1.6, tile: 5 },
    freeze: { name: 'Time Freeze', short: 'ZAMRZNUTO', desc: 'Gasi energetske i zaustavlja pokretne prepreke', color: '#a8ecff', dur: 5, w: 1.5, tile: 6 },
    multi: { name: 'Combo Boost', short: 'COMBO +2', desc: 'Combo raste brže i ne opada', color: '#ff6bf0', dur: 10, w: 2, tile: 7 }
  };
  N.COMBO_STEPS = [0, 6, 16, 30, 48, 72, 104, 145]; // lanac potreban za x1..x8

  /* ───────── EVENTI ───────── */
  N.EVENTS = {
    frenzy: { name: 'COIN FRENZY', desc: 'Pokupi sve!', color: '#ffd23e', sec: 11 },
    double: { name: 'DOUBLE SCORE', desc: 'Svi poeni ×2', color: '#ffd23e', sec: 14 },
    extreme: { name: 'EXTREME SPEED', desc: 'Drži se!', color: '#ff5a3c', sec: 12 },
    laser: { name: 'LASER SURVIVAL', desc: 'Skači i provlači se', color: '#ff2f6d', sec: 13 },
    perfect: { name: 'PERFECT RUN', desc: 'Prođi bez ijednog udarca', color: '#4dff9a', sec: 14 },
    storm: { name: 'ENERGY STORM', desc: 'Beži sa označenih traka', color: '#8f7bff', sec: 13 }
  };

  /* ───────── BOSOVI ───────── */
  N.BOSSES = {
    sentinel: { name: 'SENTINEL-9', desc: 'Bezbednosni dron', color: '#ff2f6d', hp: 3, atk: ['beam', 'orb', 'orb2'] },
    titan: { name: 'IRON TITAN', desc: 'Ratna mašina', color: '#ff8a2e', hp: 4, atk: ['wave', 'orb2', 'wave', 'orb'] },
    firewall: { name: 'FIREWALL', desc: 'Odbrambeni sistem', color: '#4da6ff', hp: 4, atk: ['blade', 'wave', 'beam2', 'orb2'] },
    guardian: { name: 'ENERGY GUARDIAN', desc: 'Čuvar jezgra', color: '#b06bff', hp: 5, atk: ['beam2', 'blade', 'orb2', 'wave', 'beam'] }
  };

  /* ───────── REŽIMI ───────── */
  N.MODES = {
    classic: { name: 'Classic', tag: 'Beskonačna trka', desc: 'Osam svetova, 24 mape, izazovi i bosovi. Jedan život.', color: '#22e6ff', metric: 'score', unit: 'poena', coinMul: 1, xpMul: 1, rules: ['Jedan sudar = kraj', 'U izazovu imaš tri pokušaja', 'Rezultat ide na rang listu'] },
    course: { name: 'Poligon', tag: 'Izaberi mapu', desc: 'Jedna mapa od starta do cilja. Pad te vraća na kontrolnu tačku.', color: '#ff6bf0', metric: 'score', unit: 'poena', coinMul: 1, xpMul: 1, rules: ['Biraš bilo koju od 24 mape', 'Neograničeno pokušaja', 'Brži prolaz i manje padova = više poena'] },
    time: { name: 'Time Attack', tag: '75 sekundi', desc: 'Juri poene protiv sata. Sudar oduzima vreme.', color: '#ff5a3c', metric: 'score', unit: 'poena', coinMul: 1, xpMul: 1, rules: ['Sat dodaje 4 s', 'Sudar oduzima 5 s i ruši combo', 'Brži start od Classic moda'] },
    coin: { name: 'Coin Rush', tag: '60 sekundi', desc: 'Pokupi što više novčića pre isteka vremena.', color: '#ffd23e', metric: 'coins', unit: 'novčića', coinMul: .5, xpMul: .8, rules: ['Novčići su svuda', 'Sudar prosipa 10% novčića', 'U novčanik ide polovina'] },
    survival: { name: 'Survival', tag: 'Energija curi', desc: 'Energija stalno opada, sve brže. Hvataj ćelije.', color: '#4dff9a', metric: 'time', unit: 's', coinMul: 1.2, xpMul: 1.2, rules: ['Ćelija vraća 16% energije', 'Sudar oduzima 30%', 'Nema powerupa'] },
    daily: { name: 'Dnevni izazov', tag: 'Ista staza za sve', desc: 'Nova staza i dva pravila svakog dana.', color: '#b06bff', metric: 'score', unit: 'poena', coinMul: 1.2, xpMul: 1.3, rules: ['Svi igrači dobijaju istu stazu', 'Pokušavaš koliko hoćeš puta', 'Važi najbolji rezultat dana'] },
    boss: { name: 'Boss Rush', tag: 'Boss za bosom', desc: 'Tri života, četiri bosa u krug, sve jači.', color: '#ff2f6d', metric: 'bosses', unit: 'bosova', coinMul: 1, xpMul: 1.4, rules: ['Imaš tri života', 'Pokupi jezgra da pucaš na bosa', 'Svaki krug bosovi su izdržljiviji'] }
  };
  N.MODS = {
    turbo: { name: 'Turbo', desc: '12% veća brzina' },
    rich: { name: 'Zlatna žila', desc: 'Novčići vrede duplo' },
    nopower: { name: 'Čista trka', desc: 'Nema powerupa' },
    drones: { name: 'Roj', desc: 'Mnogo više pokretnih prepreka' },
    fog: { name: 'Gusta magla', desc: 'Slabija vidljivost' },
    combo: { name: 'Combo groznica', desc: 'Combo raste i opada duplo brže' },
    lasers: { name: 'Laserska mreža', desc: 'Više lasera za skok i klizanje' }
  };
  N.dailyConfig = day => {
    const r = new N.Rng(N.hashStr('neonrun-daily-' + day));
    const mods = r.shuffle(Object.keys(N.MODS)).slice(0, 2);
    return { seed: Math.floor(r.next() * 4294967296), mods, world: r.int(0, N.WORLDS.length - 1) };
  };

  /* ───────── SKINOVI ─────────
     Svi su besplatni: otključavaju se igranjem ili novčićima zarađenim u igri. Samo izgled. */
  N.RARITY = {
    common: { name: 'Common', color: '#9fb3c8' }, uncommon: { name: 'Uncommon', color: '#4dff9a' }, rare: { name: 'Rare', color: '#3da5ff' },
    epic: { name: 'Epic', color: '#b06bff' }, legendary: { name: 'Legendary', color: '#ffb52e' }, mythic: { name: 'Mythic', color: '#ff3d7f' }
  };
  // c: [odelo, oklop, sjaj, vizir]; m: [materijal odela, materijal oklopa]
  const S = (id, name, rarity, desc, unlock, c, m, head, parts, trail) => ({ id, name, rarity, desc, unlock, c, m, head, parts, trail });
  N.SKINS = [
    S('classic', 'Classic Runner', 'common', 'Prvi trkač Megalopolisa.', { t: 'free' }, ['#12352c', '#1fbf7d', '#00ff88', '#00f5ff'], [18, 17], 'visor', ['pack'], { k: 'ribbon', c: ['#00ff88', '#00f5ff'] }),
    S('street', 'Street Runner', 'common', 'Duks, slušalice i noćna smena.', { t: 'level', n: 2 }, ['#2a2f45', '#ff7a2e', '#ffb35c', '#ffffff'], [16, 16], 'cap', ['hoodie'], { k: 'pixel', c: ['#ff7a2e', '#ffd9a8'] }),
    S('scout', 'Recon Scout', 'common', 'Izviđač sa antenom dugog dometa.', { t: 'price', n: 400 }, ['#2c3b33', '#5e8f6b', '#c8ff5a', '#c8ff5a'], [16, 17], 'goggles', ['radio', 'belt'], { k: 'dots', c: ['#c8ff5a', '#5e8f6b'] }),
    S('rust', 'Rustbot', 'common', 'Stari servisni robot koji nije hteo na otpad.', { t: 'stat', s: 'runs', n: 10, d: 'Odigraj 10 trka' }, ['#5b4032', '#b5652e', '#ffcf4d', '#ffcf4d'], [2, 17], 'bot', ['tank'], { k: 'smoke', c: ['#b5652e', '#5b4032'] }),
    S('arctic', 'Arctic', 'common', 'Parka za −60 °C.', { t: 'price', n: 700 }, ['#8fa9bd', '#eef6ff', '#8fe3ff', '#ff9a3c'], [16, 16], 'furhood', ['scarf'], { k: 'snow', c: ['#ffffff', '#8fe3ff'] }),
    S('ninja', 'Cyber Ninja', 'uncommon', 'Tih, brz i sa katanom.', { t: 'price', n: 1200 }, ['#171126', '#3a2166', '#bf00ff', '#ff5cf4'], [16, 18], 'ninja', ['katana', 'scarf'], { k: 'ribbon', c: ['#bf00ff', '#3a2166'] }),
    S('cyber', 'Cyber Unit', 'uncommon', 'Vojni android, serija C.', { t: 'price', n: 1600 }, ['#10222e', '#2f6d86', '#00f5ff', '#00f5ff'], [8, 17], 'face', ['shoulders', 'pack'], { k: 'pixel', c: ['#00f5ff', '#0a6b8a'] }),
    S('toxic', 'Toxic', 'uncommon', 'Curi, ali još trči.', { t: 'level', n: 5 }, ['#20301a', '#4c5b22', '#a6ff00', '#a6ff00'], [16, 20], 'gas', ['tanks'], { k: 'bubbles', c: ['#a6ff00', '#3f8f00'] }),
    S('crimson', 'Crimson', 'uncommon', 'Crveni plašt, bez kočnica.', { t: 'ach', id: 'combo', n: 1 }, ['#2b0a12', '#a1122e', '#ff2347', '#ffd0d8'], [18, 17], 'horned', ['cape'], { k: 'ribbon', c: ['#ff2347', '#5a0014'] }),
    S('emerald', 'Emerald', 'uncommon', 'Oklop izbrušen od sintetičkog smaragda.', { t: 'stat', s: 'dailyDone', n: 5, d: 'Završi 5 dnevnih misija' }, ['#0c2b22', '#19c98a', '#5affc2', '#d8fff0'], [18, 6], 'crest', ['crystals'], { k: 'shards', c: ['#5affc2', '#19c98a'] }),
    S('electric', 'Electric', 'uncommon', 'Puni se svakim bliskim promašajem.', { t: 'stat', s: 'dashes', n: 40, d: 'Iskoristi Dash 40 puta' }, ['#1a1c3d', '#ffe600', '#fff36b', '#6be7ff'], [8, 18], 'spikes', ['coils'], { k: 'bolt', c: ['#fff36b', '#6be7ff'] }),
    S('retro', 'Retrowave', 'uncommon', 'Direktno iz 1986.', { t: 'stat', s: 'dist', n: 10000, d: 'Pretrči ukupno 10 km' }, ['#2a1140', '#ff4fa3', '#ffb347', '#1a0a2a'], [12, 12], 'shades', ['boombox'], { k: 'ribbon', c: ['#ff4fa3', '#ffb347'] }),
    S('samurai', 'Neon Samurai', 'rare', 'Čast, čelik i neon.', { t: 'level', n: 10 }, ['#1b1420', '#8e1230', '#ffcf4d', '#ff3b5c'], [16, 17], 'kabuto', ['sode', 'katana', 'katana2'], { k: 'petals', c: ['#ff8fc0', '#ffcf4d'] }),
    S('ice', 'Ice Runner', 'rare', 'Telo od leda koje se nikad ne topi.', { t: 'price', n: 3000 }, ['#7fc9ee', '#d6f4ff', '#8fe9ff', '#ffffff'], [22, 22], 'icicle', ['crystals'], { k: 'shards', c: ['#d6f4ff', '#6cc9ff'] }),
    S('holo', 'Hologram', 'rare', 'Tu je. A i nije.', { t: 'price', n: 3600 }, ['#2ac7ff', '#7fe9ff', '#ffffff', '#ffffff'], [9, 9], 'visor', ['ringbelt'], { k: 'pixel', c: ['#7fe9ff', '#ffffff'] }),
    S('inferno', 'Inferno', 'rare', 'Hoda po lavi. Zapravo, jeste lava.', { t: 'price', n: 4200 }, ['#2a0a05', '#5e1606', '#ff6a00', '#ffe08a'], [5, 23], 'flame', ['embers'], { k: 'flame', c: ['#ffb300', '#ff3c00'] }),
    S('shadow', 'Shadow Runner', 'rare', 'Vidi se samo kad je kasno.', { t: 'stat', s: 'near', n: 120, d: 'Napravi 120 bliskih promašaja' }, ['#08070d', '#14121f', '#7a5cff', '#ff2f55'], [11, 18], 'hood', ['cape'], { k: 'smoke', c: ['#7a5cff', '#1a1430'] }),
    S('plasma', 'Plasma', 'rare', 'Tri nestabilna jezgra u orbiti.', { t: 'stat', s: 'bosses', n: 3, d: 'Pobedi 3 bosa' }, ['#2b0f3a', '#7a1fa8', '#ff5cf4', '#ffd6ff'], [8, 19], 'dome', ['orbs'], { k: 'dots', c: ['#ff5cf4', '#7a5cff'] }),
    S('astro', 'Astronaut', 'rare', 'Zalutao sa orbitale HELIOS.', { t: 'stat', s: 'worlds', n: 6, d: 'Poseti 6 svetova' }, ['#c9d2dc', '#ffffff', '#ff8a2e', '#ffc46b'], [16, 17], 'astro', ['jetpack'], { k: 'smoke', c: ['#ffffff', '#ffb35c'] }),
    S('kitsune', 'Kitsune', 'rare', 'Devet repova je previše. Tri su dovoljna.', { t: 'stat', s: 'logins', n: 7, d: 'Preuzmi 7 dnevnih nagrada' }, ['#3a1420', '#f4efe8', '#ff6b3d', '#ff2f55'], [16, 17], 'fox', ['tails'], { k: 'petals', c: ['#ff9a6b', '#ffffff'] }),
    S('phantom', 'Phantom', 'epic', 'Duh sa sopstvenim lancima svetla.', { t: 'price', n: 8000 }, ['#3c4270', '#aab2ff', '#aab2ff', '#ffffff'], [9, 11], 'skull', ['robe'], { k: 'smoke', c: ['#aab2ff', '#e8eaff'] }),
    S('glitch', 'Digital Ghost', 'epic', 'Greška 404: telo nije pronađeno.', { t: 'stat', s: 'weeklyDone', n: 3, d: 'Završi 3 nedeljne misije' }, ['#0d1c22', '#143a3f', '#00ffc8', '#ff2f8e'], [13, 13], 'crt', ['ringbelt'], { k: 'glitch', c: ['#00ffc8', '#ff2f8e'] }),
    S('quantum', 'Quantum', 'epic', 'Istovremeno na sve tri trake.', { t: 'level', n: 20 }, ['#171040', '#4b35b8', '#8affea', '#ffffff'], [8, 13], 'cube', ['gyro'], { k: 'rings', c: ['#8affea', '#a98bff'] }),
    S('dragon', 'Neon Dragon', 'epic', 'Krljušt od karbona, dah od neona.', { t: 'stat', s: 'bosses', n: 15, d: 'Pobedi 15 bosova' }, ['#06251f', '#0c7a5a', '#3dffb0', '#ffe14d'], [18, 10], 'dragon', ['wingsS', 'tail'], { k: 'flame', c: ['#3dffb0', '#0c7a5a'] }),
    S('valkyrie', 'Valkyrie', 'epic', 'Krila od čiste svetlosti.', { t: 'best', n: 25000 }, ['#26324a', '#dfe8f5', '#6bb8ff', '#ffe9a8'], [18, 7], 'winghelm', ['wingsL'], { k: 'feathers', c: ['#ffffff', '#6bb8ff'] }),
    S('golden', 'Golden Runner', 'epic', '24 karata, bez grama skromnosti.', { t: 'stat', s: 'lifeCoins', n: 10000, d: 'Sakupi ukupno 10.000 novčića' }, ['#7a5310', '#ffc93e', '#ffe58a', '#ffffff'], [18, 7], 'crown', ['shoulders'], { k: 'coins', c: ['#ffd23e', '#fff3b8'] }),
    S('oni', 'Oni', 'epic', 'Demon noćne smene.', { t: 'stat', s: 'events', n: 25, d: 'Završi 25 događaja' }, ['#1c0f14', '#c01f3a', '#ff4d2e', '#ffe14d'], [16, 17], 'oni', ['club', 'sode'], { k: 'flame', c: ['#ff4d2e', '#8f0f2a'] }),
    S('galactic', 'Galactic', 'legendary', 'Nosi celu galaksiju pod kožom.', { t: 'level', n: 30 }, ['#150f3a', '#2a1c66', '#9fb0ff', '#ffffff'], [4, 4], 'dome', ['planets', 'cape'], { k: 'stars', c: ['#ffffff', '#9f8bff'] }),
    S('void', 'Void', 'legendary', 'Svetlost ulazi. Ne izlazi.', { t: 'stat', s: 'dist', n: 100000, d: 'Pretrči ukupno 100 km' }, ['#020204', '#050409', '#ff3df0', '#ff3df0'], [11, 11], 'blackhole', ['tendrils'], { k: 'rings', c: ['#ff3df0', '#3a0a5a'] }),
    S('titan', 'Titan Mk.IX', 'legendary', 'Teška artiljerija u patikama.', { t: 'best', n: 60000 }, ['#23282f', '#56616e', '#ff8a2e', '#ff8a2e'], [2, 17], 'mech', ['cannons', 'jetpack', 'shoulders'], { k: 'flame', c: ['#ff8a2e', '#ffe08a'] }),
    S('phoenix', 'Phoenix', 'legendary', 'Pada samo da bi ustao.', { t: 'stat', s: 'dailyDone', n: 40, d: 'Završi 40 dnevnih misija' }, ['#3a0d08', '#ff5a1f', '#ffc23e', '#fff3c4'], [23, 7], 'crest', ['wingsFire', 'tails'], { k: 'flame', c: ['#ffe14d', '#ff3c00'] }),
    S('legend', 'Legendary Cyber', 'mythic', 'Hrom, svetlost i ime koje svi znaju.', { t: 'level', n: 40 }, ['#2b3040', '#e8eefc', '#ffffff', '#ffffff'], [19, 7], 'legend', ['wingsL', 'halo', 'shoulders'], { k: 'rainbow', c: ['#ffffff', '#ff3d7f'] }),
    S('architect', 'The Architect', 'mythic', 'Napisao je ovaj svet. I sve ostale.', { t: 'stat', s: 'achTiers', n: 32, d: 'Osvoji 32 stepena dostignuća' }, ['#f3efe4', '#ffffff', '#ffd98a', '#ffb52e'], [8, 7], 'architect', ['halo', 'geometry', 'robe'], { k: 'rings', c: ['#ffd98a', '#ffffff'] }),
    /* ── novo u 3.0 ── */
    S('punk', 'Neon Punk', 'uncommon', 'Tri akorda i previše laka za kosu.', { t: 'price', n: 1900 }, ['#1b1424', '#ff2f9e', '#ffe14d', '#38f0ff'], [16, 16], 'mohawk', ['guitar', 'studs'], { k: 'bolt', c: ['#ff2f9e', '#ffe14d'] }),
    S('racer', 'Street Racer', 'rare', 'Bez vozila. Tako je brže.', { t: 'stat', s: 'mapsSeen', n: 8, d: 'Otkrij 8 različitih mapa' }, ['#14161f', '#f2f5ff', '#ff3355', '#38c8ff'], [18, 7], 'racer', ['exhaust'], { k: 'flame', c: ['#38c8ff', '#ff3355'] }),
    S('druid', 'Bio Druid', 'rare', 'Šuma se vratila po svoje.', { t: 'stat', s: 'challenges', n: 10, d: 'Reši 10 izazova na stazi' }, ['#2a2116', '#4f9a3a', '#7dffb0', '#ffe27a'], [21, 16], 'antler', ['vines'], { k: 'petals', c: ['#7dffb0', '#ffe27a'] }),
    S('mutant', 'Toksični Mutant', 'rare', 'Tri oka. Sva tri gledaju napred.', { t: 'price', n: 4800 }, ['#22153a', '#63c61e', '#c6ff3a', '#ff5cf4'], [16, 20], 'mutant', ['blobs'], { k: 'bubbles', c: ['#c6ff3a', '#63c61e'] }),
    S('soldier', 'Mech Vojnik', 'rare', 'Četiri oka, osam raketa, nula strpljenja.', { t: 'price', n: 5400 }, ['#20261c', '#66754a', '#ffb52e', '#ff4d2e'], [17, 17], 'trooper', ['rack', 'belt'], { k: 'smoke', c: ['#ffb52e', '#66754a'] }),
    S('senka', 'Senka X', 'epic', 'Tri proreza svetla u mraku.', { t: 'price', n: 9500 }, ['#0b0a14', '#1d1a30', '#ff2f6e', '#ff2f6e'], [16, 18], 'veil', ['coat', 'daggers'], { k: 'smoke', c: ['#ff2f6e', '#1d1a30'] }),
    S('ronin', 'Neo Ronin', 'epic', 'Nema gospodara. Ima samo sledeću kapiju.', { t: 'stat', s: 'finishes', n: 5, d: 'Stigni do cilja na 5 Poligona' }, ['#2a2030', '#5b6b8c', '#38f0ff', '#ff3b7a'], [16, 17], 'kasa', ['coat', 'lowsword', 'sode'], { k: 'petals', c: ['#38f0ff', '#ff3b7a'] }),
    S('guard', 'Ledeni Čuvar', 'epic', 'Čuva kapiju koje više nema.', { t: 'stat', s: 'challenges', n: 40, d: 'Reši 40 izazova na stazi' }, ['#3b5878', '#a9dcf7', '#5fe3ff', '#ffffff'], [7, 22], 'icehelm', ['iceshield'], { k: 'snow', c: ['#ffffff', '#5fe3ff'] }),
    S('prism', 'Holo Prizma', 'epic', 'Rastavi svetlost. Sastavi rekord.', { t: 'stat', s: 'mapsSeen', n: 24, d: 'Otkrij sve 24 mape' }, ['#3a4a8a', '#cfd8ff', '#ffffff', '#7fe9ff'], [19, 19], 'prism', ['facets'], { k: 'rainbow', c: ['#ff8adf', '#7fe9ff'] }),
    S('glitchx', 'Glitch 0xFF', 'epic', 'Kompajlirano sa upozorenjima.', { t: 'price', n: 12000 }, ['#1a0f2e', '#3b1f66', '#ff2f8e', '#38f0ff'], [13, 13], 'split', ['slices'], { k: 'glitch', c: ['#ff2f8e', '#38f0ff'] }),
    S('cosmos', 'Duboki Svemir', 'legendary', 'Lice mu je udaljeno četiri svetlosne godine.', { t: 'stat', s: 'finishes', n: 20, d: 'Stigni do cilja na 20 Poligona' }, ['#0a0c2a', '#1b1f5c', '#8ad4ff', '#ffd6ff'], [4, 19], 'nebula', ['nebcape'], { k: 'stars', c: ['#8ad4ff', '#ffd6ff'] }),
    S('magma', 'Magma Warlord', 'legendary', 'Vulkan ga je izabrao za gospodara.', { t: 'price', n: 25000 }, ['#1c0d0a', '#3a1610', '#ff7a1a', '#ffe08a'], [17, 23], 'warlord', ['plates', 'embers'], { k: 'flame', c: ['#ff7a1a', '#a11800'] }),
    S('reaktor', 'Reaktor', 'legendary', 'Hlađenje je opciono.', { t: 'stat', s: 'challenges', n: 120, d: 'Reši 120 izazova na stazi' }, ['#1a2028', '#8796a8', '#4dffd2', '#eafffa'], [17, 17], 'reactor', ['reactorback', 'shoulders'], { k: 'rings', c: ['#4dffd2', '#eafffa'] }),
    S('car', 'Neon Car', 'mythic', 'Vladar svih osam svetova.', { t: 'stat', s: 'finishes', n: 60, d: 'Stigni do cilja na 60 Poligona' }, ['#2b1250', '#efe6ff', '#c45cff', '#ffd23e'], [19, 7], 'emperor', ['mantle', 'blades', 'orbs'], { k: 'rainbow', c: ['#c45cff', '#ffd23e'] })
  ];
  N.skinById = id => N.SKINS.find(s => s.id === id) || N.SKINS[0];

  N.TRAILS = [
    { id: 'auto', name: 'Trag skina', price: 0, k: null, c: ['#22e6ff', '#ff2fa0'] },
    { id: 'neon', name: 'Neon traka', price: 250, k: 'ribbon', c: ['#22e6ff', '#ff2fa0'] },
    { id: 'pixel', name: 'Pikseli', price: 400, k: 'pixel', c: ['#4dff9a', '#22e6ff'] },
    { id: 'bubbles', name: 'Mehurići', price: 500, k: 'bubbles', c: ['#7fe9ff', '#ff9adf'] },
    { id: 'snow', name: 'Sneg', price: 650, k: 'snow', c: ['#ffffff', '#a8ecff'] },
    { id: 'petals', name: 'Sakura', price: 900, k: 'petals', c: ['#ffa3d1', '#ff5fb4'] },
    { id: 'flame', name: 'Plamen', price: 1200, k: 'flame', c: ['#ffcf4d', '#ff3c00'] },
    { id: 'bolt', name: 'Munja', price: 1500, k: 'bolt', c: ['#fff36b', '#6be7ff'] },
    { id: 'shards', name: 'Kristali', price: 1800, k: 'shards', c: ['#8affea', '#6bb8ff'] },
    { id: 'rings', name: 'Prstenovi', price: 2200, k: 'rings', c: ['#a98bff', '#4dffd2'] },
    { id: 'stars', name: 'Zvezdana prašina', price: 2800, k: 'stars', c: ['#ffffff', '#ffd23e'] },
    { id: 'glitch', name: 'Glitch', price: 3500, k: 'glitch', c: ['#00ffc8', '#ff2f8e'] },
    { id: 'coins', name: 'Zlatni prah', price: 5000, k: 'coins', c: ['#ffd23e', '#fff3b8'] },
    { id: 'rainbow', name: 'Spektar', price: 9000, k: 'rainbow', c: ['#ff3d7f', '#22e6ff'] }
  ];

  /* ───────── MISIJE ─────────
     s: statistika trke, a: 'sum' (zbir kroz trke) ili 'best' (u jednoj trci), t: ciljevi po snazi igrača */
  const M = (id, icon, s, a, t, text) => ({ id, icon, s, a, t, text });
  N.DAILY = [
    M('coins', 'coin', 'coins', 'sum', [100, 180, 300], n => `Sakupi ${n} novčića`),
    M('dodge', 'run', 'dodged', 'sum', [50, 90, 150], n => `Izbegni ${n} prepreka`),
    M('time', 'clock', 'time', 'sum', [180, 300, 480], n => `Trči ukupno ${n / 60} min`),
    M('score', 'trophy', 'score', 'best', [3000, 8000, 18000], n => `Osvoji ${N.fmt(n)} poena u jednoj trci`),
    M('nohit', 'shield', 'cleanDist', 'best', [500, 900, 1500], n => `Pretrči ${n} m bez udarca`),
    M('power', 'bolt', 'powers', 'sum', [3, 6, 10], n => `Pokupi ${n} powerupa`),
    M('combo', 'fire', 'combo', 'best', [4, 5, 7], n => `Dostigni combo ×${n}`),
    M('boss', 'skull', 'bossSeen', 'sum', [1, 2, 3], n => n === 1 ? 'Preživi susret sa bosom' : `Preživi ${n} susreta sa bosom`),
    M('jump', 'up', 'jumps', 'sum', [25, 45, 80], n => `Skoči ${n} puta`),
    M('slide', 'down', 'slides', 'sum', [20, 35, 60], n => `Provuci se ${n} puta`),
    M('near', 'near', 'near', 'sum', [5, 10, 18], n => `Napravi ${n} bliskih promašaja`),
    M('dash', 'dash', 'dashes', 'sum', [3, 6, 10], n => `Iskoristi Dash ${n} puta`),
    M('dist', 'road', 'dist', 'sum', [2000, 4000, 7000], n => `Pretrči ${n / 1000} km`),
    M('event', 'star', 'events', 'sum', [1, 3, 5], n => n === 1 ? 'Završi događaj na stazi' : `Završi ${n} događaja na stazi`),
    M('trial', 'flag', 'challenges', 'sum', [1, 3, 6], n => n === 1 ? 'Savladaj izazov na stazi' : `Savladaj ${n} izazova na stazi`),
    M('challenge', 'calendar', 'dailyRuns', 'sum', [1, 2, 3], n => n === 1 ? 'Odigraj Dnevni izazov' : `Odigraj Dnevni izazov ${n} puta`)
  ];
  N.WEEKLY = [
    M('wcoins', 'coin', 'coins', 'sum', [1000, 1800, 3000], n => `Sakupi ${N.fmt(n)} novčića`),
    M('wdist', 'road', 'dist', 'sum', [15000, 25000, 40000], n => `Pretrči ${n / 1000} km`),
    M('wboss', 'skull', 'bosses', 'sum', [4, 8, 14], n => `Pobedi ${n} bosova`),
    M('wscore', 'trophy', 'score', 'best', [10000, 25000, 50000], n => `Osvoji ${N.fmt(n)} poena u jednoj trci`),
    M('wperfect', 'star', 'perfects', 'sum', [40, 80, 140], n => `Napravi ${n} savršenih poteza`),
    M('wruns', 'run', 'runs', 'sum', [15, 25, 35], n => `Odigraj ${n} trka`),
    M('wcombo', 'fire', 'combo', 'best', [6, 7, 8], n => `Dostigni combo ×${n}`),
    M('wtrial', 'flag', 'challenges', 'sum', [8, 16, 28], n => `Savladaj ${n} izazova na stazi`),
    M('wevents', 'bolt', 'events', 'sum', [8, 14, 22], n => `Završi ${n} događaja na stazi`)
  ];
  N.DAILY_REWARD = { coins: 80, xp: 120 };
  N.WEEKLY_REWARD = { coins: 450, xp: 700 };

  /* ───────── DOSTIGNUĆA ───────── */
  const A = (id, icon, name, s, t, text) => ({ id, icon, name, s, t, text });
  N.ACH = [
    A('first', 'run', 'First Run', 'runs', [1, 25, 100, 500], n => n === 1 ? 'Završi prvu trku' : `Završi ${n} trka`),
    A('coins', 'coin', 'Coin Collector', 'lifeCoins', [500, 5000, 25000], n => `Zaradi ukupno ${N.fmt(n)} novčića`),
    A('million', 'gem', 'Millionaire', 'totalScore', [100000, 1000000, 10000000], n => `Osvoji ukupno ${N.fmt(n)} poena`),
    A('untouch', 'shield', 'Untouchable', 'bestClean', [800, 2000, 4000], n => `${N.fmt(n)} m bez udarca`),
    A('speed', 'bolt', 'Speed Demon', 'topSpeed', [70, 90, 105], n => `Dostigni ${n} km/h bez Dasha`),
    A('combo', 'fire', 'Combo Master', 'bestCombo', [4, 6, 8], n => `Dostigni combo ×${n}`),
    A('boss', 'skull', 'Boss Survivor', 'bosses', [1, 10, 50], n => n === 1 ? 'Pobedi prvog bosa' : `Pobedi ${n} bosova`),
    A('world', 'globe', 'World Explorer', 'worlds', [2, 4, 8], n => `Poseti ${n} ${n < 5 ? 'sveta' : 'svetova'}`),
    A('near', 'near', 'Close Call', 'near', [25, 200, 1000], n => `${N.fmt(n)} bliskih promašaja`),
    A('perfect', 'star', 'Perfectionist', 'perfects', [50, 400, 2000], n => `${N.fmt(n)} savršenih poteza`),
    A('marathon', 'road', 'Marathon', 'dist', [5000, 42000, 200000], n => `Pretrči ukupno ${n / 1000} km`),
    A('power', 'magnet', 'Overcharged', 'powers', [20, 150, 600], n => `Pokupi ${n} powerupa`),
    A('style', 'skin', 'Fashion Icon', 'skinsOwned', [5, 15, 47], n => n === 47 ? 'Otključaj sve skinove' : `Otključaj ${n} skinova`),
    A('daily', 'calendar', 'Dedicated', 'dailyDone', [5, 30, 100], n => `Završi ${n} dnevnih misija`),
    A('trial', 'flag', 'Obstacle Hero', 'challenges', [1, 25, 100], n => n === 1 ? 'Savladaj prvi izazov' : `Savladaj ${n} izazova`),
    A('mapper', 'map', 'Cartographer', 'mapsSeen', [6, 14, 24], n => n === 24 ? 'Prođi kroz sve mape' : `Prođi kroz ${n} različitih mapa`),
    A('allmodes', 'grid', 'All-Rounder', 'modesPlayed', [3, 6], n => `Isprobaj ${n} režima igre`),
    A('legend', 'crown', 'Legendary Runner', 'level', [10, 25, 50], n => `Dostigni nivo ${n}`)
  ];
  N.ACH_REWARD = [{ coins: 100, xp: 100 }, { coins: 300, xp: 300 }, { coins: 800, xp: 800 }, { coins: 1500, xp: 1500 }];

  /* ───────── DNEVNA NAGRADA (ciklus od 7 dana) ───────── */
  N.LOGIN = [
    { coins: 60 }, { coins: 90, xp: 80 }, { coins: 130 }, { coins: 100, xp: 250 }, { coins: 200 }, { coins: 160, xp: 400 }, { coins: 500, xp: 500, trail: true }
  ];

  N.xpNeed = level => 120 + (level - 1) * 55 + Math.floor(Math.pow(level - 1, 1.7) * 6);
  N.levelCoins = level => 40 + level * 10 + (level % 5 === 0 ? 200 : 0);
})(window.NR);
