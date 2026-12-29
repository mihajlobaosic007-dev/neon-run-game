/* NEON RUN – pravila za igru više igrača. ISTI fajl koriste i igra i server (server/src/sim.js).
   Komande igrača i dejstva protivnika su brojevi upisani uz korak simulacije [korak, kod, id],
   pa server može tačno da ponovi svaku trku i sam izračuna rezultat. */
'use strict';
(function (N) {
  const M = N.MP = {
    PROTO: 2,            // menja se kad se promeni simulacija ili poruke; stara igra dobija poruku da se osveži
    HZ: 120,
    IN: { left: 1, right: 2, up: 3, down: 4, dash: 5, abA: 6, abB: 7, useA: 8, useB: 9, repA: 10, repB: 11 },
    FX: { emp: 20, frost: 21, drain: 22, revive: 23, gift: 24, refund: 25, heal: 26, bolt: 27, ice: 28, glitch: 29, mineR: 30, mineG: 31, swap: 32, puOk: 33, puNo: 34 },
    LIVES: { race: 0, coop: 3, arena: 3 }
  };
  M.FXN = Object.fromEntries(Object.entries(M.FX).map(([k, v]) => [v, k]));

  M.MODES = {
    race: { name: 'Trka uživo', tag: '1 na 1 · rangirano', icon: 'flag', color: '#22e6ff', min: 2, max: 2, desc: 'Ista mapa, ista staza. Prvi na cilju pobeđuje.', rules: ['Sudar usporava, ne izbacuje', 'Pad u izazovu te vraća na kontrolnu tačku', 'Pobeda donosi rang poene'] },
    coop: { name: 'Zajedno', tag: '2–4 igrača', icon: 'heart', color: '#4dff9a', min: 2, max: 4, desc: 'Jedna energija za ceo tim. Izdržite što duže.', rules: ['Novčići i dobri potezi pune zajedničku energiju', 'Ko izgubi tri života čeka pomoć: ekipa ga diže, a novčići to ubrzavaju', 'Tim ispada kad nestane energije ili kad svi padnu'] },
    arena: { name: 'Arena', tag: '2–6 igrača · rangirano', icon: 'bolt', color: '#ff5a3c', min: 2, max: 6, desc: 'Tri života i dve sposobnosti. Ostani poslednji.', rules: ['Biraš jedan napad i jednu odbranu', 'Sve sposobnosti su besplatne za sve', '40 novčića vraća jedan život'] }
  };

  /* Sposobnosti u Areni: cd = čekanje (s), dur = trajanje (s) */
  M.ABIL = {
    emp: { name: 'EMP', type: 'A', icon: 'bolt', color: '#ffe14d', cd: 15, dur: 0, desc: 'Protivniku gasi Dash, combo i pojačanja' },
    frost: { name: 'Mraz', type: 'A', icon: 'freeze', color: '#8fe3ff', cd: 17, dur: 4, desc: 'Protivnik kliže i teže menja traku 4 s' },
    drain: { name: 'Krađa', type: 'A', icon: 'magnet', color: '#ff6bf0', cd: 19, dur: 0, desc: 'Uzima protivniku do 10 novčića' },
    shield: { name: 'Štit', type: 'B', icon: 'shield', color: '#2ee6ff', cd: 18, dur: 5, desc: 'Upija jedan udar ili napad, 5 s' },
    boost: { name: 'Proboj', type: 'B', icon: 'dash', color: '#4dff9a', cd: 22, dur: 2, desc: 'Brz i neranjiv 2 s' },
    mirror: { name: 'Ogledalo', type: 'B', icon: 'retry', color: '#c9a2ff', cd: 14, dur: 3, desc: 'Vraća napad napadaču, 3 s' }
  };
  M.IMMUNE = 6; M.HEAL_COINS = 40; M.DRAIN = 10; M.REVIVE_COINS = 12;
  M.loadout = l => ({ a: M.ABIL[l && l.a] && M.ABIL[l.a].type === 'A' ? l.a : 'emp', b: M.ABIL[l && l.b] && M.ABIL[l.b].type === 'B' ? l.b : 'shield' });

  /* Rang: 7 liga po 3 stepena */
  M.TIERS = [['Bronza', 0, '#e0955a'], ['Srebro', 900, '#d5e2f0'], ['Zlato', 1080, '#ffd23e'], ['Platina', 1260, '#4dffd2'], ['Dijamant', 1440, '#5cc8ff'], ['Neon', 1620, '#ff2fa0'], ['Legenda', 1800, '#ffb52e']].map(([name, min, color], i) => ({ i, name, min, color }));
  M.tier = r => { let t = M.TIERS[0]; for (const q of M.TIERS) if (r >= q.min) t = q; const nx = M.TIERS[t.i + 1], span = t.i ? 60 : 300, div = nx ? Math.min(2, Math.floor((r - t.min) / span)) : 0; return { i: t.i, name: t.name, color: t.color, div: nx ? ['III', 'II', 'I'][div] : '', next: nx ? t.min + (div + 1) * span : 0, from: t.min + div * span, step: t.i * 3 + div }; };
  M.season = (t = Date.now()) => { const d = new Date(t); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); };
  M.SEASON_COINS = [100, 200, 350, 550, 800, 1200, 2000];

  /* Misije za više igrača: broji ih isključivo server */
  const Q = (id, icon, s, n, coins, xp, text) => ({ id, icon, s, n, coins, xp, text });
  M.DAILY = [
    Q('play3', 'flag', 'm', 3, 90, 130, 'Odigraj 3 meča'), Q('win2', 'trophy', 'w', 2, 120, 160, 'Pobedi u 2 meča'), Q('friend', 'heart', 'fr', 1, 90, 130, 'Odigraj meč sa prijateljem'), Q('coop120', 'clock', 'coopT', 120, 110, 150, 'Preživi ukupno 2 min u modu Zajedno'),
    Q('coins150', 'coin', 'coins', 150, 90, 120, 'Sakupi 150 novčića u mečevima'), Q('abil6', 'bolt', 'ab', 6, 110, 150, 'Iskoristi 6 sposobnosti u Areni'), Q('score', 'star', 'score', 6000, 100, 140, 'Osvoji ukupno 6.000 poena u mečevima'), Q('perfect', 'gem', 'perf', 12, 100, 130, 'Napravi 12 savršenih poteza u mečevima')
  ];
  M.WEEKLY = [
    Q('wplay', 'flag', 'm', 15, 400, 600, 'Odigraj 15 mečeva'), Q('wwin', 'trophy', 'w', 8, 500, 700, 'Pobedi u 8 mečeva'), Q('wcoop', 'clock', 'coopT', 900, 450, 650, 'Preživi ukupno 15 min u modu Zajedno'), Q('warena', 'bolt', 'arena', 6, 450, 650, 'Odigraj 6 Arena mečeva'), Q('wfriend', 'heart', 'fr', 5, 450, 650, 'Odigraj 5 mečeva sa prijateljima'), Q('wchal', 'map', 'ch', 12, 400, 600, 'Savladaj 12 izazova u mečevima')
  ];
  M.quests = (kind, key) => new N.Rng(N.hashStr('mp-' + kind + '-' + key)).shuffle(M[kind === 'day' ? 'DAILY' : 'WEEKLY'].slice()).slice(0, 3);
  M.GOALS = { coins: { text: n => `Zajedno skupite ${n} novčića` }, perf: { text: n => `Zajedno ${n} savršena poteza` }, near: { text: n => `Zajedno ${n} puta za dlaku` }, dodge: { text: n => `Zajedno izbegnite ${n} prepreka` } };
})(window.NR);
