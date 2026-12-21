/* NEON RUN – ekrani, navigacija i nagrade. Jedan slušalac za sve klikove (data-a="akcija:parametar"). */
'use strict';
(function (N) {
  const U = N.UI = { cur: '', stack: [] }, $ = s => document.querySelector(s), I = N.ICON, P = N.Progress, G = N.Game, V = N.View, A = N.Audio, esc = N.esc, fmt = N.fmt;
  const D = () => N.Save.data; let ui, over, mode = 'classic', timers = [], skinTab = 'skins', filter = 'all', sel = '', selTrail = '', misTab = 'daily', lbTab = 'all', lbSeq = 0, busy = false;
  const ic = (n, c = '') => `<i class="ic ${c}">${I[n] || ''}</i>`;
  const btn = (a, label, cls = '', x = '') => `<button class="btn ${cls}" data-a="${a}" ${x}>${label}</button>`;
  const bar = (v, m, cls = '') => `<div class="bar ${cls}"><i style="transform:scaleX(${N.clamp(m ? v / m : 0, 0, 1)})"></i></div>`;
  const coins = n => `<span class="coins">${ic('coin')}<b class="num">${fmt(n)}</b></span>`;
  const head = (t, right = '') => `<header class="top"><button class="round" data-a="back" aria-label="Nazad">${I.back}</button><h1>${t}</h1><div class="tr">${right}</div></header>`;
  const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
  const metricTxt = (m, v) => (m === 'survival' ? N.fmtTime(v) : `${fmt(v)} ${m === 'coin' ? 'novčića' : m === 'boss' ? N.plural(v, 'bos', 'bosa', 'bosova') : 'poena'}`);

  U.toast = (icon, t, s, c) => { const d = document.createElement('div'); d.className = 'toast'; if (c) d.style.setProperty('--c', c); d.innerHTML = `<i class="ic">${icon}</i><div><b>${esc(t)}</b><span>${esc(s)}</span></div>`; const box = $('#toasts'); while (box.children.length > 2) box.firstChild.remove(); box.appendChild(d); setTimeout(() => d.classList.add('out'), 2900); setTimeout(() => d.remove(), 3300); };

  /* ── Ekrani ── */
  const SC = {
    menu() {
      const s = D(), md = s.modes[mode], M = N.MODES[mode], nMis = P.claimable(), nSk = s.skins.filter(k => !s.seen.includes(k)).length;
      const best = mode === 'daily' && md.day !== N.utcDay() ? 0 : md.best;
      return `<div class="menu"><header class="top"><button class="who" data-a="go:profile"><span class="lvl num">${s.level}</span><span class="wn"><b>${esc(s.name || 'Trkač')}</b>${bar(s.xp, N.xpNeed(s.level))}</span></button><div class="tr">${coins(s.coins)}<button class="round" data-a="go:settings" aria-label="Podešavanja">${I.gear}</button></div></header>
      <div class="logo" aria-label="NEON RUN"><span class="l1">NEON</span><span class="l2">RUN</span></div>
      <div class="stagegap" data-spin></div>
      ${P.canClaimLogin() ? `<button class="gift" data-a="login">${I.gift}<span>Nagrada</span></button>` : ''}
      <div class="dock"><button class="modesel" data-a="go:modes" style="--c:${M.color}"><span class="mi">${ic({ classic: 'road', time: 'clock', coin: 'coin', survival: 'bolt', daily: 'calendar', boss: 'skull' }[mode])}</span><span class="mt"><b>${M.name}</b><small>${best ? 'Rekord: ' + metricTxt(mode, best) : M.tag}</small></span><em>Režimi ${I.right}</em></button>
      <button class="play" data-a="play"><span>IGRAJ</span></button>
      <nav>${[['missions', 'list', 'Misije', nMis], ['skins', 'skin', 'Skinovi', nSk], ['ach', 'medal', 'Dostignuća', 0], ['board', 'trophy', 'Rang', 0]].map(([a, i, t, n]) => `<button data-a="go:${a}">${ic(i)}<span>${t}</span>${n ? `<u class="num">${n}</u>` : ''}</button>`).join('')}</nav></div></div>`;
    },
    modes() {
      const s = D(), dc = N.dailyConfig(N.utcDay());
      return head('Režimi igre') + `<div class="scroll list modes">${Object.entries(N.MODES).map(([k, M]) => { const md = s.modes[k], best = k === 'daily' && md.day !== N.utcDay() ? 0 : md.best; return `<button class="card mode ${k === mode ? 'on' : ''}" data-a="mode:${k}" style="--c:${M.color}"><span class="mi">${ic({ classic: 'road', time: 'clock', coin: 'coin', survival: 'bolt', daily: 'calendar', boss: 'skull' }[k])}</span><span class="mt"><b>${M.name}</b><small>${M.desc}</small>${k === 'daily' ? `<small class="mods">Danas: ${dc.mods.map(m => `<q>${N.MODS[m].name}</q> ${N.MODS[m].desc.toLowerCase()}`).join(' · ')}</small>` : `<small class="rl">${M.rules.join(' · ')}</small>`}</span><span class="mb num">${best ? metricTxt(k, best) : '—'}<small>${k === 'daily' ? 'danas' : 'rekord'}</small></span></button>`; }).join('')}</div>`;
    },
    missions() {
      const s = D(), R = misTab === 'daily' ? N.DAILY_REWARD : N.WEEKLY_REWARD, S = s[misTab];
      return head('Misije', coins(s.coins)) + tabs('mis', [['daily', 'Dnevne', s.daily.list.filter(m => m.done && !m.claimed).length], ['weekly', 'Nedeljne', s.weekly.list.filter(m => m.done && !m.claimed).length]], misTab) + `<p class="note">Nove misije za <b class="num" id="cd"></b></p><div class="scroll list">${S.list.map((m, i) => { const t = P.tpl(m); return `<div class="card mission ${m.done ? 'done' : ''} ${m.claimed ? 'claimed' : ''}"><span class="mi">${ic(m.claimed ? 'check' : t.icon)}</span><div class="mt"><b>${t.text(m.target)}</b>${bar(m.prog, m.target, m.done ? 'ok' : '')}<small><span class="num">${fmt(m.prog)} / ${fmt(m.target)}</span><span class="rw">${ic('coin')}${R.coins} · ${R.xp} XP</span></small></div>${m.claimed ? '' : m.done ? btn(`claim:${i}`, 'Preuzmi', 'ok sm') : misTab === 'daily' ? `<button class="round sm" data-a="reroll:${i}" aria-label="Zameni misiju" title="Zameni">${I.dice}</button>` : ''}</div>`; }).join('')}
      <div class="card bonus ${S.bonus ? 'claimed' : ''}"><span class="mi">${ic('gift')}</span><div class="mt"><b>${S.bonus ? 'Bonus je preuzet' : 'Preuzmi sve tri za bonus'}</b><small>${S.bonus ? 'Vrati se kad stignu nove misije.' : `+${misTab === 'daily' ? 120 : 600} novčića`}</small></div></div></div>${misTab === 'daily' && S.list.some(m => !m.done) ? `<p class="note">Zamena misije košta ${P.rerollCost()} novčića.</p>` : ''}`;
    },
    skins() {
      const s = D();
      return `<div class="skins">${head(skinTab === 'skins' ? 'Skinovi' : 'Tragovi', coins(s.coins))}<div class="pv" data-spin><div id="pvinfo"></div></div><div class="shelf">${tabs('skt', [['skins', `Skinovi ${s.skins.length}/${N.SKINS.length}`, 0], ['trails', `Tragovi ${s.trails.length}/${N.TRAILS.length}`, 0]], skinTab)}${skinTab === 'skins' ? `<div class="chips">${[['all', 'Svi'], ['own', 'Moji'], ...Object.entries(N.RARITY).map(([k, r]) => [k, r.name])].map(([k, t]) => `<button data-a="flt:${k}" class="${filter === k ? 'on' : ''}" ${N.RARITY[k] ? `style="--c:${N.RARITY[k].color}"` : ''}>${t}</button>`).join('')}</div>` : ''}<div class="scroll grid" id="grid">${skinTab === 'skins' ? skinGrid() : trailGrid()}</div></div></div>`;
    },
    ach() {
      const n = P.stat('achTiers'), all = N.ACH.reduce((a, b) => a + b.t.length, 0);
      return head('Dostignuća', `<b class="num dim">${n}/${all}</b>`) + `<div class="scroll list">${N.ACH.map(a => { const t = D().ach[a.id] || 0, max = t >= a.t.length, goal = a.t[Math.min(t, a.t.length - 1)], v = P.stat(a.s), R = N.ACH_REWARD[t]; return `<div class="card ach t${t} ${max ? 'max' : ''}"><span class="mi">${ic(a.icon)}</span><div class="mt"><b>${a.name}</b><small>${a.text(goal)}</small>${bar(v, goal, max ? 'ok' : '')}<small><span class="num">${fmt(Math.min(v, goal))} / ${fmt(goal)}</span>${max ? '<span class="rw">Završeno</span>' : `<span class="rw">${ic('coin')}${R.coins} · ${R.xp} XP</span>`}</small></div><span class="pips">${a.t.map((_, i) => `<i class="${i < t ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('')}</div>`;
    },
    board() { return head('Rang lista') + tabs('lb', [['all', 'Sve vreme'], ['week', 'Nedelja'], ['day', 'Danas'], ['daily', 'Izazov']], lbTab) + `<div class="scroll list" id="lb"></div><div id="lbme"></div>`; },
    profile() {
      const s = D(), t = s.stats, fav = Object.entries(s.modes).sort((a, b) => b[1].runs - a[1].runs)[0], need = N.xpNeed(s.level); let tot = s.xp; for (let l = 1; l < s.level; l++) tot += N.xpNeed(l);
      const row = (a, b) => `<div><dt>${a}</dt><dd class="num">${b}</dd></div>`;
      return head('Profil') + `<div class="scroll list prof"><div class="card id"><span class="lvl big num">${s.level}</span><div class="mt"><b>${esc(s.name || 'Trkač')}</b>${bar(s.xp, need)}<small><span class="num">${fmt(s.xp)} / ${fmt(need)} XP do nivoa ${s.level + 1}</span></small></div>${btn('rename', 'Promeni ime', 'sm')}</div>
      <dl class="big3">${row('Najbolji rezultat', fmt(s.best))}${row('Ukupno km', (t.dist / 1000).toFixed(1).replace('.', ','))}${row('Trka', fmt(t.runs))}</dl>
      <h2>Kolekcija</h2><div class="card two"><button data-a="go:skins">${ic('skin')}<b class="num">${s.skins.length}/${N.SKINS.length}</b><small>skinova</small></button><button data-a="go:ach">${ic('medal')}<b class="num">${P.stat('achTiers')}/${N.ACH.reduce((a, b) => a + b.t.length, 0)}</b><small>dostignuća</small></button><span>${ic('globe')}<b class="num">${s.worlds.length}/6</b><small>svetova</small></span></div>
      <h2>Za sva vremena</h2><dl>${row('Ukupno XP', fmt(tot))}${row('Zarađeno novčića', fmt(s.lifeCoins))}${row('Novčića pokupljeno', fmt(t.coins))}${row('Izbegnuto prepreka', fmt(t.dodged))}${row('Najveći combo', '×' + Math.max(1, t.bestCombo))}${row('Bliski promašaji', fmt(t.near))}${row('Savršeni potezi', fmt(t.perfects))}${row('Pobeđeni bosovi', fmt(t.bosses))}${row('Najduže bez udarca', fmt(t.bestClean) + ' m')}${row('Najveća brzina', fmt(t.topSpeed) + ' km/h')}${row('Vreme u trci', N.fmtTime(t.time))}${row('Dana zaredom', fmt(s.login.streak))}</dl>
      <h2>Režimi${fav[1].runs ? ` · omiljeni: ${N.MODES[fav[0]].name}` : ''}</h2><dl>${Object.entries(N.MODES).map(([k, M]) => row(M.name, s.modes[k].runs ? metricTxt(k, s.modes[k].best) : '—')).join('')}</dl></div>`;
    },
    settings() {
      const q = D().settings, sl = (k, t, min = 0, max = 1) => `<label class="set"><span>${t}</span><input type="range" min="${min}" max="${max}" step="0.05" value="${q[k]}" data-set="${k}" aria-label="${t}"><b class="num">${k === 'sens' ? q[k].toFixed(1) + '×' : Math.round(q[k] * 100)}</b></label>`, tg = (k, t, d = '') => `<button class="set tg ${q[k] ? 'on' : ''}" data-a="tg:${k}" role="switch" aria-checked="${q[k]}"><span>${t}${d ? `<small>${d}</small>` : ''}</span><i></i></button>`, sg = (k, t, o) => `<div class="set seg"><span>${t}</span><div>${o.map(([v, l]) => `<button data-a="opt:${k}:${v}" class="${q[k] === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
      return head('Podešavanja') + `<div class="scroll list sets"><h2>Zvuk</h2>${tg('mute', 'Isključi sav zvuk')}${sl('master', 'Glavna jačina')}${sl('music', 'Muzika')}${sl('sfx', 'Efekti')}
      <h2>Kontrole</h2>${sg('controls', 'Upravljanje', [['swipe', 'Prevlačenje'], ['buttons', 'Dugmad']])}${sg('side', 'Dash dugme', [['left', 'Levo'], ['right', 'Desno']])}${sl('sens', 'Osetljivost prevlačenja', .5, 2)}${tg('vibrate', 'Vibracija', 'vibrate' in navigator ? '' : 'Ovaj uređaj je ne podržava')}${btn('help', 'Kako se igra', 'wide')}
      <h2>Slika</h2>${sg('quality', 'Kvalitet grafike', [['auto', 'Auto'], ['low', 'Nizak'], ['medium', 'Srednji'], ['high', 'Visok']])}${tg('perf', 'Režim performansi', 'Manje detalja za glatkiju igru i bateriju')}${tg('reduced', 'Manje pokreta', 'Bez podrhtavanja, bljeskova i zanošenja kamere')}${tg('ghost', 'Duh najbolje trke', 'Trči uz svoj rekord u Classic modu')}
      <h2>Podaci</h2><p class="note l">Napredak se čuva na ovom uređaju, u ovom pregledaču.</p>${btn('wipe', 'Obriši sve podatke', 'bad wide')}<p class="note">NEON RUN ${N.VERSION}</p></div>`;
    }
  };
  const tabs = (k, l, cur) => `<div class="tabs" role="tablist">${l.map(([v, t, n]) => `<button role="tab" aria-selected="${v === cur}" class="${v === cur ? 'on' : ''}" data-a="tab:${k}:${v}">${t}${n ? `<u class="num">${n}</u>` : ''}</button>`).join('')}</div>`;

  /* ── Skinovi ── */
  const skinList = () => N.SKINS.filter(k => filter === 'all' || (filter === 'own' ? P.owned(k.id) : k.rarity === filter));
  const skinGrid = () => skinList().map(k => { const own = P.owned(k.id), i = P.unlockInfo(k); return `<button class="sk ${own ? 'own' : 'no'} ${D().skin === k.id ? 'eq' : ''} ${sel === k.id ? 'sel' : ''}" style="--c:${N.RARITY[k.rarity].color}" data-a="sk:${k.id}" aria-label="${esc(k.name)}"><span class="th" data-th="${k.id}"></span><b>${esc(k.name)}</b>${D().skin === k.id ? '<em>Nosiš</em>' : own ? (D().seen.includes(k.id) ? '' : '<em class="new">Novo</em>') : k.unlock.t === 'price' ? `<em class="pr">${ic('coin')}${fmt(k.unlock.n)}</em>` : bar(i.cur, i.max)}</button>`; }).join('') || '<p class="note">Nema skinova u ovoj grupi.</p>';
  const trailGrid = () => N.TRAILS.map(t => { const own = D().trails.includes(t.id), c = t.k ? t.c : N.skinById(D().skin).trail.c; return `<button class="sk tr ${own ? 'own' : 'no'} ${D().trail === t.id ? 'eq' : ''} ${selTrail === t.id ? 'sel' : ''}" style="--c:${c[0]}" data-a="tr:${t.id}"><span class="sw" style="background:linear-gradient(100deg,${c[0]},${c[1]})"></span><b>${t.name}</b>${D().trail === t.id ? '<em>Koristiš</em>' : own ? '' : `<em class="pr">${ic('coin')}${fmt(t.price)}</em>`}</button>`; }).join('');
  function thumbs() { // po jedna sličica po frejmu, da se meni ne zaglavi
    const q = [...document.querySelectorAll('[data-th]')].filter(e => !e.firstChild); if (!q.length) return; const go = () => { const e = q.shift(); if (!e || !e.isConnected) return; const c = V.thumb(e.dataset.th); if (c) { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); e.appendChild(k); } requestAnimationFrame(go); }; requestAnimationFrame(go);
  }
  function pvInfo() {
    const b = $('#pvinfo'); if (!b) return;
    if (skinTab === 'skins') {
      const k = N.skinById(sel), r = N.RARITY[k.rarity], own = P.owned(k.id), i = P.unlockInfo(k); V.preview = k.id; V.previewTrail = null; V.lock = false;
      b.innerHTML = `<div class="nm"><em style="--c:${r.color}">${r.name}</em><b>${esc(k.name)}</b><small>${esc(k.desc)}</small></div><div class="ac">${own ? (D().skin === k.id ? `<span class="tag">${ic('check')}Nosiš ovaj skin</span>` : btn(`eq:${k.id}`, 'Obuci', 'pri')) : i.price ? (D().coins >= i.price ? btn(`buy:${k.id}`, `Otključaj ${ic('coin')}${fmt(i.price)}`, 'pri gold') : `<div class="need"><small>${ic('coin')} Još ${fmt(i.price - D().coins)} novčića</small>${bar(i.cur, i.max)}</div>`) : `<div class="need"><small>${ic('lock')} ${i.text}</small>${bar(i.cur, i.max)}<small class="num">${fmt(Math.min(i.cur, i.max))} / ${fmt(i.max)}</small></div>`}</div>`;
    } else {
      const t = N.TRAILS.find(x => x.id === selTrail), own = D().trails.includes(t.id); V.preview = null; V.previewTrail = t.id;
      b.innerHTML = `<div class="nm"><b>${t.name}</b><small>${t.id === 'auto' ? 'Svaki skin ima svoj trag.' : 'Radi uz svaki skin.'}</small></div><div class="ac">${own ? (D().trail === t.id ? `<span class="tag">${ic('check')}Koristiš ovaj trag</span>` : btn(`eqt:${t.id}`, 'Koristi', 'pri')) : D().coins >= t.price ? btn(`buyt:${t.id}`, `Otključaj ${ic('coin')}${fmt(t.price)}`, 'pri gold') : `<div class="need"><small>${ic('coin')} Još ${fmt(t.price - D().coins)} novčića</small>${bar(D().coins, t.price)}</div>`}</div>`;
    }
  }

  /* ── Rang lista ── */
  async function board() {
    const box = $('#lb'), me = $('#lbme'); if (!box) return; const id = ++lbSeq; box.innerHTML = '<div class="state"><span class="spin"></span>Učitavam rezultate…</div>'; me.innerHTML = '';
    await N.Board.flush(); const r = await N.Board.load(lbTab); if (id !== lbSeq || !$('#lb')) return;
    const none = { empty: ['trophy', 'Još nema rezultata', lbTab === 'daily' ? 'Odigraj Dnevni izazov i budi prvi.' : 'Odigraj Classic trku i budi prvi.'], offline: ['wifi', 'Nema veze sa serverom', 'Tvoj rezultat je sačuvan i poslaće se kad se vratiš na mrežu.'], denied: ['lock', 'Lista trenutno nije dostupna', 'Server je odbio zahtev. Tvoj rekord ostaje sačuvan na uređaju.'], error: ['wifi', 'Učitavanje nije uspelo', 'Pokušaj ponovo za koji trenutak.'] };
    const st = r.state !== 'ok' ? none[r.state] || none.error : null; let h = '';
    if (st && !r.list.length) h = `<div class="state">${ic(st[0])}<b>${st[1]}</b><span>${st[2]}</span>${r.state === 'empty' ? '' : btn('lbre', 'Pokušaj ponovo', 'sm')}</div>`;
    else { if (r.stale) h += `<p class="note">${st[1]}. Prikazujem poslednje učitane rezultate.</p>`; h += r.list.slice(0, 100).map(e => `<div class="lr r${e.rank} ${e.you ? 'you' : ''}"><span class="num rk">${e.rank}</span><b>${esc(e.name)}${e.you ? ' <em>ti</em>' : ''}${e.old ? ' <small>ranija verzija</small>' : ''}</b><span class="num">${fmt(e.score)}</span></div>`).join(''); }
    box.innerHTML = h; const mine = r.list.find(e => e.you), s = D(), pb = lbTab === 'daily' ? (s.modes.daily.day === N.utcDay() ? s.modes.daily.best : 0) : s.best;
    me.innerHTML = `<div class="mebar"><span class="num rk">${mine ? '#' + mine.rank : '—'}</span><b>${esc(s.name || 'Trkač')}<small>${lbTab === 'daily' ? 'Tvoj rezultat danas' : 'Lični rekord'}</small></b><span class="num">${pb ? fmt(pb) : '—'}</span></div>`;
  }

  /* ── Navigacija ── */
  function scene(n) {
    V.mode = n === 'results' ? V.mode : 'menu'; if (n === 'results') return; V.still = false; V.preview = null; V.previewTrail = null; V.lock = false;
    const land = innerWidth > innerHeight; V.offX = 0; V.offY = 0; V.focus = 0; if (n === 'skins') { V.offY = land ? 0 : 1.9; V.offX = land ? innerWidth / innerHeight * 1.85 : 0; V.focus = land ? -1 : -6.4; } else if (n === 'menu') { V.offY = land ? .02 : -.14; V.offX = land ? innerWidth / innerHeight * -.94 : 0; }
  }
  U.show = (n, push = true) => {
    timers.forEach(clearTimeout); timers = []; if (push && U.cur && U.cur !== n && U.cur !== 'results') U.stack.push(U.cur); if (n === 'menu') U.stack = [];
    U.cur = n; if (n === 'skins') { sel = sel && push === false ? sel : D().skin; selTrail = D().trail; }
    N.Hud.show(false); P.refreshMissions(); scene(n); ui.className = 's-' + n; ui.innerHTML = SC[n](); ui.scrollTop = 0; A.mood(0, n === 'menu' ? V.menuWorld : A.world); A.muffle(false);
    if (n === 'skins') { pvInfo(); thumbs(); const e = $('.sk.sel'); if (e) e.scrollIntoView({ block: 'nearest' }); } if (n === 'board') board(); if (n === 'missions') { const f = () => { const e = $('#cd'); if (e) e.textContent = misTab === 'daily' ? N.fmtTime(N.secToMidnight()) : `${Math.floor(N.secToMonday() / 86400)} d ${N.fmtTime(N.secToMonday() % 86400)}`; }; f(); const t = setInterval(() => { if (U.cur !== 'missions') return clearInterval(t); const k = D().daily.key; P.refreshMissions(); if (D().daily.key !== k) U.redraw(); f(); }, 1000); timers.push(t); }
    const w = N.WORLDS[V.menuWorld]; document.documentElement.style.setProperty('--acc', w.css); document.documentElement.style.setProperty('--acc2', w.css2);
  };
  U.redraw = () => { const s = $('.scroll'), y = s ? s.scrollTop : 0; if (U.cur === 'results') return; const k = sel, q = selTrail; U.show(U.cur, false); if (U.cur === 'skins') { sel = k; selTrail = q; $('#grid').innerHTML = skinTab === 'skins' ? skinGrid() : trailGrid(); pvInfo(); thumbs(); } const e = $('.scroll'); if (e) e.scrollTop = y; };
  const back = () => { if (over.innerHTML) return closeModal(); if (U.cur === 'menu') return; U.show(U.stack.pop() || 'menu', false); };

  /* ── Prozori ── */
  let onClose = null;
  const modal = (html, cls = '', cb = null) => { over.innerHTML = `<div class="veil ${cls}"><div class="box" role="dialog" aria-modal="true">${html}</div></div>`; onClose = cb; const f = over.querySelector('input,.pri,.btn'); if (f && f.tagName !== 'INPUT') f.focus({ preventScroll: true }); };
  const closeModal = () => { const f = onClose; onClose = null; over.innerHTML = ''; if (f) f(); };
  const askName = (cb, first) => { modal(`<h2>${first ? 'Kako se zoveš?' : 'Promeni ime'}</h2><p>${first ? 'Ime vide drugi igrači na rang listi.' : 'Do 12 znakova: slova, brojevi, crtica.'}</p><input id="nm" type="text" maxlength="12" autocomplete="nickname" autocapitalize="words" spellcheck="false" placeholder="Tvoje ime" value="${esc(D().name)}"><p class="err" id="nerr"></p>${btn('nameok', first ? 'Igraj' : 'Sačuvaj', 'pri wide')}`, '', null); const i = $('#nm'); i.focus(); i.addEventListener('keydown', e => { if (e.key === 'Enter') act('nameok'); }); U._name = cb; };
  const help = cb => modal(`<h2>Kako se igra</h2><ul class="how"><li>${ic('left')}${ic('right')}<span><b>Prevuci levo ili desno</b>Promeni traku. Crveno se zaobilazi.</span></li><li class="o">${ic('up')}<span><b>Prevuci gore</b>Preskoči narandžasto.</span></li><li class="b">${ic('down')}<span><b>Prevuci dole</b>Provuci se ispod plavog. U vazduhu te spušta odmah.</span></li><li class="g">${ic('dash')}<span><b>Dupli dodir ili DASH</b>Kad je dugme puno, probijaš sve pred sobom.</span></li><li>${ic('fire')}<span><b>Combo</b>Pomeri se u poslednji čas i raste brže. Traka ispod broja pokazuje koliko još traje.</span></li></ul><p class="note">Tastatura: strelice ili WASD, Shift za Dash, P za pauzu.</p>${btn('close', 'Jasno', 'pri wide')}`, '', cb);
  const login = () => { const L = D().login, can = P.canClaimLogin(), today = can ? L.day : (L.day + 6) % 7; modal(`<h2>Dnevna nagrada</h2><p>${L.streak ? `${L.streak} ${N.plural(L.streak, 'dan', 'dana', 'dana')} zaredom. ` : ''}Ako propustiš dan, nastavljaš gde si stao.</p><div class="week">${N.LOGIN.map((r, i) => `<div class="${i < today || (!can && i === today) ? 'got' : i === today ? 'now' : ''} ${i === 6 ? 'last' : ''}"><small>Dan ${i + 1}</small>${i < today || (!can && i === today) ? ic('check') : ic(r.trail ? 'gift' : 'coin')}<b class="num">${r.coins}</b>${r.xp ? `<small>${r.xp} XP</small>` : ''}${r.trail ? '<small>+ novi trag</small>' : ''}</div>`).join('')}</div>${can ? btn('claimlogin', 'Preuzmi nagradu', 'pri wide') : btn('close', 'Zatvori', 'wide')}`, 'loginbox', () => { if (U.cur === 'menu') U.redraw(); }); };

  /* Slavlje: niz ekrana za nivo, skinove i dostignuća */
  function party(r, done) {
    const q = []; if (r.ups && r.ups.length) q.push({ t: 'lvl', l: r.ups[r.ups.length - 1].level, c: r.ups.reduce((a, b) => a + b.coins, 0) }); (r.skins || []).forEach(k => q.push({ t: 'skin', k })); if (r.trail) q.push({ t: 'trail', k: r.trail }); (r.ach || []).forEach(a => q.push({ t: 'ach', a }));
    const prev = { mode: V.mode, off: [V.offX, V.offY], p: V.preview, pt: V.previewTrail }, acht = q.filter(x => x.t === 'ach'); const rest = q.filter(x => x.t !== 'ach'); if (acht.length) rest.push({ t: 'achs', l: acht.map(x => x.a) }); let i = 0;
    const next = () => { const x = rest[i++]; if (!x) { V.mode = prev.mode; [V.offX, V.offY] = prev.off; V.preview = prev.p; V.previewTrail = prev.pt; over.innerHTML = ''; onClose = null; ui.classList.remove('gone'); if (done) done(); return; }
      const cont = btn('close', i < rest.length ? 'Dalje' : 'Nastavi', 'pri wide');
      if (x.t === 'lvl') { A.play('level'); buzz([30, 40, 60]); const nx = N.SKINS.filter(k => k.unlock.t === 'level' && k.unlock.n > x.l).sort((a, b) => a.unlock.n - b.unlock.n)[0]; modal(`<div class="lvup"><span class="lvl huge num">${x.l}</span></div><h2>Novi nivo</h2><p>+${fmt(x.c)} novčića</p>${nx ? `<p class="note">Sledeći skin za nivo: ${esc(nx.name)}, nivo ${nx.unlock.n}</p>` : ''}${cont}`, 'party', next); }
      else if (x.t === 'skin') { A.play('unlock'); buzz([20, 30, 90]); ui.classList.add('gone'); V.mode = 'menu'; V.preview = x.k.id; V.previewTrail = null; V.offY = -.1; V.offX = 0; V.focus = 0; V.pop = 1; V.spin = 9; const rr = N.RARITY[x.k.rarity]; V.celebrate(rr.color); modal(`<em style="--c:${rr.color}">${rr.name}</em><h2>${esc(x.k.name)}</h2><p>Novi skin je otključan.</p><div class="rowb">${btn('wear:' + x.k.id, 'Obuci', 'pri')}${btn('close', 'Kasnije')}</div>`, 'party low', next); }
      else if (x.t === 'trail') { A.play('unlock'); modal(`<span class="sw big" style="background:linear-gradient(100deg,${x.k.c[0]},${x.k.c[1]})"></span><h2>${x.k.name}</h2><p>Novi trag je u tvojoj kolekciji.</p>${cont}`, 'party', next); }
      else { A.play('ach'); modal(`<h2>${x.l.length > 1 ? 'Dostignuća' : 'Dostignuće'}</h2><div class="achl scroll">${x.l.map(a => `<div class="card ach t${a.tier}"><span class="mi">${ic(a.a.icon)}</span><div class="mt"><b>${a.a.name}</b><small>${a.a.text(a.a.t[a.tier - 1])}</small><small class="rw">${ic('coin')}${a.coins} · ${a.xp} XP</small></div></div>`).join('')}</div>${cont}`, 'party', next); } };
    if (!rest.length) { if (done) done(); return; } next();
  }

  /* ── Kraj trke ── */
  const MOTIV = { car: 'Hover-auto te je odneo.', drone: 'Dron: trebalo je kliznuti ispod.', gate: 'Kapija: provuci se ispod plavog.', pipe: 'Cev: provuci se ispod plavog.', lantern: 'Lampioni: provuci se ispod plavog.', laserHigh: 'Visoki laser: provuci se ispod.', hurdle: 'Prepona: narandžasto se preskače.', laserLow: 'Niski laser: narandžasto se preskače.', electric: 'Struja u podu: narandžasto se preskače.', wave: 'Udarni talas: skoči.', blade: 'Energetsko sečivo: klizni.', beam: 'Zrak: beži čim traka pocrveni.', orb: 'Pogodila te je kugla. Prati oznaku na podu.', debris: 'Ruševina: krug na podu pokazuje gde pada.', mover: 'Pokretni zid prelazi dve trake.', time: 'Vreme je isteklo.', fuel: 'Ostao si bez energije.', quit: 'Trka je prekinuta.' };
  U.results = run => {
    const r = P.settle(run), M = N.MODES[run.mode], main = run.mode === 'survival' ? N.fmtTime(r.metric) : fmt(r.metric); if (run.mode === 'classic' && r.record) N.Ghost.save(run, G.ghostRec); N.Board.submit(run);
    const has = r.ups.length + r.ach.length + r.skins.length; U.cur = 'results'; U.stack = []; N.Hud.show(false); A.mood(0); A.play('over'); timers.forEach(clearTimeout); timers = []; ui.className = 's-results';
    const S = (a, b, i) => `<div style="--i:${i}"><small>${a}</small><b class="num">${b}</b></div>`, rk = r.ups.length ? 0 : r.from.xp / r.from.need;
    const delta = r.record ? (r.prev ? `+${run.mode === 'survival' ? r.metric - r.prev + ' s' : fmt(r.metric - r.prev)} preko starog rekorda` : 'Tvoj prvi rezultat u ovom režimu') : `Rekord ${metricTxt(run.mode, r.prev)}${r.prev > r.metric && r.metric / r.prev > .75 ? ', bio si blizu' : ''}`;
    ui.innerHTML = `<div class="res scroll"><p class="why">${M.name} · ${MOTIV[run.cause] || 'Crveno se zaobilazi.'}</p>${r.record ? '<div class="rec">NOVI REKORD</div>' : ''}<div class="score num" id="rs" aria-label="${main}">0</div><p class="cmp">${{ classic: 'poena', time: 'poena', daily: 'poena', coin: 'novčića', survival: 'izdržano', boss: N.plural(r.metric, 'pobeđen bos', 'pobeđena bosa', 'pobeđenih bosova') }[run.mode]} · ${delta}</p>
    <div class="earn"><div>${ic('coin')}<b class="num" id="rc">0</b><small>novčića</small></div><div class="xp"><span class="lvl num" id="rl">${r.from.level}</span><div><div class="bar"><i id="rx" style="transform:scaleX(${r.from.xp / r.from.need})"></i></div><small class="num">+${fmt(r.xp)} XP</small></div></div></div>
    <div class="grid6">${S('Put', fmt(run.dist) + ' m', 0)}${S('Vreme', N.fmtTime(run.time), 1)}${S('Najbolji combo', '×' + run.combo, 2)}${S('Izbegnuto', fmt(run.dodged), 3)}${S('Za dlaku', fmt(run.near), 4)}${S('Savršeno', fmt(run.perfects), 5)}</div>
    ${r.missions.length ? `<div class="mres">${r.missions.slice().sort((a, b) => b.m.done - a.m.done).slice(0, 3).map(({ m, before }) => `<div class="${m.done ? 'done' : ''}">${ic(m.done ? 'check' : P.tpl(m).icon)}<span>${P.tpl(m).text(m.target)}</span><div class="bar ${m.done ? 'ok' : ''}"><i data-to="${m.prog / m.target}" style="transform:scaleX(${before / m.target})"></i></div></div>`).join('')}</div>` : ''}</div>
    <div class="resb">${btn('again', `${I.retry} Igraj ponovo`, 'pri')}${btn('menu', `${I.home} Meni`)}${btn('rewards', `${I.gift} Nagrade${P.claimable() + has ? `<u class="num">${P.claimable() + has}</u>` : ''}`)}</div>`;
    U._last = r; const calm = D().settings.reduced, T = calm ? 1 : 850;
    count($('#rs'), r.metric, T, run.mode === 'survival' ? N.fmtTime : fmt); later(() => count($('#rc'), r.coins, calm ? 1 : 600, fmt, '+'), T * .7);
    later(() => { const b = $('#rx'); if (!b) return; if (r.to.level > r.from.level) { b.style.transform = 'scaleX(1)'; later(() => { if (!$('#rx')) return; $('#rl').textContent = r.to.level; $('#rl').classList.add('up'); b.style.transition = 'none'; b.style.transform = 'scaleX(0)'; void b.offsetWidth; b.style.transition = ''; b.style.transform = `scaleX(${r.to.xp / r.to.need})`; }, 620); } else b.style.transform = `scaleX(${r.to.xp / r.to.need})`; document.querySelectorAll('.mres [data-to]').forEach(e => { e.style.transform = `scaleX(${e.dataset.to})`; }); }, T);
    if (r.record && r.prev) later(() => A.play('reward'), T);
    if (has) later(() => { if (U.cur === 'results' && !over.innerHTML) party(r); }, T + 1300);
  };
  function count(el, to, ms, f, pre = '') { if (!el) return; const t0 = performance.now(); let lt = 0; const go = t => { if (!el.isConnected) return; const u = N.clamp((t - t0) / ms, 0, 1); el.textContent = pre + f(to * N.ease(u)); if (t - lt > 60 && u < 1 && to > 0) { lt = t; A.play('roll'); } if (u < 1) requestAnimationFrame(go); else el.textContent = pre + f(to); }; requestAnimationFrame(go); }

  /* ── Trka ── */
  function start() {
    if (busy) return; const s = D(); if (!s.name) return askName(() => start(), true); closeModalQuiet(); ui.className = 's-none'; ui.innerHTML = ''; U.cur = 'run'; U.stack = []; timers.forEach(clearTimeout); timers = []; N.Input.reset();
    G.start(mode, { tutorial: mode === 'classic' && !s.flags.tut }); A.mood(1, G.world); A.muffle(false); N.Main.wake(true);
  }
  const closeModalQuiet = () => { onClose = null; over.innerHTML = ''; ui.classList.remove('gone'); };
  const pauseBox = () => { A.muffle(true); modal(`<h2>Pauza</h2><p>${N.MODES[G.mode].name} · <span class="num">${fmt(G.run.score)}</span> poena</p>${btn('resume', 'Nastavi', 'pri wide')}${btn('restart', 'Kreni iz početka', 'wide')}${btn('go2set', 'Zvuk i podešavanja', 'wide')}${btn('quit', 'Završi trku', 'wide')}<p class="note">Kad završiš trku, zadržavaš sve što si zaradio.</p>`, 'pausebox'); };
  U.pause = () => { if (G.pause()) { P.stash(G.run); N.Hud.update(); pauseBox(); } };
  function resume() { if (busy) return; busy = true; let n = 3; const tick = () => { if (G.state !== 'pause') { busy = false; return; } if (!n) { busy = false; closeModalQuiet(); A.muffle(false); N.Input.reset(); G.resume(); return; } onClose = null; over.innerHTML = `<div class="cd num">${n--}</div>`; A.play('count'); setTimeout(tick, 480); }; tick(); }
  const pauseSet = () => { const q = D().settings; modal(`<h2>Podešavanja</h2><div class="sets">${['mute', 'vibrate', 'reduced'].map((k, i) => `<button class="set tg ${q[k] ? 'on' : ''}" data-a="ptg:${k}" role="switch" aria-checked="${q[k]}"><span>${['Isključi zvuk', 'Vibracija', 'Manje pokreta'][i]}</span><i></i></button>`).join('')}${[['music', 'Muzika'], ['sfx', 'Efekti']].map(([k, t]) => `<label class="set"><span>${t}</span><input type="range" min="0" max="1" step="0.05" value="${q[k]}" data-set="${k}" aria-label="${t}"><b class="num">${Math.round(q[k] * 100)}</b></label>`).join('')}</div>${btn('back2pause', 'Nazad', 'pri wide')}`, 'pausebox'); };
  const buzz = p => { if (D().settings.vibrate && navigator.vibrate) navigator.vibrate(p); }; U.buzz = buzz;

  /* ── Akcije ── */
  const ACT = {
    go: n => { U.show(n); }, back, close: closeModal, play: start, again: () => { closeModalQuiet(); start(); },
    menu: () => { closeModalQuiet(); G.reset(); V.mode = 'menu'; U.show('menu', false); }, mode: k => { mode = k; D().flags['m_' + k] = true; back(); },
    rewards: () => { const r = U._last; if (r.ups.length + r.ach.length + r.skins.length && !r.seen) { r.seen = true; party(r); } else { closeModalQuiet(); G.reset(); V.mode = 'menu'; U.cur = 'menu'; misTab = P.claimable() && !D().daily.list.some(m => m.done && !m.claimed) ? 'weekly' : 'daily'; U.show('missions'); } },
    tab: (k, v) => { if (k === 'mis') misTab = v; else if (k === 'skt') { skinTab = v; } else { lbTab = v; } const s = sel, t = selTrail; U.show(U.cur, false); if (k === 'skt') { sel = s; selTrail = t; } },
    flt: k => { filter = k; $('#grid').innerHTML = skinGrid(); document.querySelectorAll('.chips button').forEach(b => b.classList.toggle('on', b.dataset.a === 'flt:' + k)); thumbs(); },
    sk: id => { sel = id; if (P.owned(id) && !D().seen.includes(id)) { D().seen.push(id); N.Save.write(); } mark('sk:' + id); V.pop = 1; V.spin = 7; pvInfo(); }, tr: id => { selTrail = id; mark('tr:' + id); pvInfo(); },
    eq: id => { P.equipSkin(id); A.play('power'); V.celebrate(N.skinById(id).c[2]); V.pop = 1; U.redraw(); }, eqt: id => { P.equipTrail(id); A.play('power'); U.redraw(); },
    buy: id => { const k = N.skinById(id); modal(`<h2>Otključaj ${esc(k.name)}?</h2><p>Košta ${fmt(k.unlock.n)} novčića. Ostaje ti ${fmt(D().coins - k.unlock.n)}.</p><div class="rowb">${btn('buyok:' + id, 'Otključaj', 'pri gold')}${btn('close', 'Odustani')}</div>`); }, buyok: id => { closeModal(); if (!P.buySkin(id)) { A.play('deny'); return; } A.play('buy'); sel = id; U.redraw(); party(Object.assign({}, P.lastUnlocks, { skins: [N.skinById(id), ...P.lastUnlocks.skins] }), () => U.redraw()); },
    buyt: id => { if (P.buyTrail(id)) { A.play('buy'); V.celebrate(N.TRAILS.find(t => t.id === id).c[0]); U.redraw(); } else A.play('deny'); }, wear: id => { P.equipSkin(id); A.play('power'); closeModal(); },
    claim: i => { const r = P.claimMission(misTab, +i); if (!r) return; A.play('reward'); buzz(25); U.toast(I.coin, `+${r.coins + r.bonus} novčića`, `+${r.xp} XP${r.bonus ? ' · bonus za sve tri' : ''}`, '#ffd23e'); U.redraw(); V.celebrate('#ffd23e'); party(r, () => U.redraw()); },
    reroll: i => { if (P.reroll(+i)) { A.play('buy'); U.redraw(); } else { A.play('deny'); U.toast(I.coin, 'Nemaš dovoljno novčića', `Zamena košta ${P.rerollCost()}.`, '#ff5a6e'); } },
    login, claimlogin: () => { const r = P.claimLogin(); if (!r) return closeModal(); A.play('reward'); buzz(30); V.celebrate('#ffd23e'); const el = $('.week .now'); if (el) { el.classList.add('got', 'pop'); el.querySelector('.ic').innerHTML = I.check; } const b = over.querySelector('.btn'); if (b) b.disabled = true; U.toast(I.coin, `+${r.coins} novčića`, r.xp ? `+${r.xp} XP` : 'Vidimo se sutra.', '#ffd23e'); setTimeout(() => { closeModal(); party(r, () => U.redraw()); }, 1000); },
    lbre: board, help: () => help(), rename: () => askName(() => { U.redraw(); N.Board.rename(); }, false),
    nameok: () => { const v = N.cleanName($('#nm').value); if (!v) { $('#nerr').textContent = 'Upiši bar jedno slovo ili broj.'; A.play('deny'); return; } D().name = v; N.Save.write(); $('#nm').blur(); const f = U._name; closeModal(); f(); },
    tg: k => { const q = D().settings; q[k] = !q[k]; N.Save.write(); N.Main.applySettings(); if (k === 'vibrate') buzz(30); U.redraw(); }, ptg: k => { const q = D().settings; q[k] = !q[k]; N.Save.write(); N.Main.applySettings(); pauseSet(); }, opt: (k, v) => { D().settings[k] = v; N.Save.write(); N.Main.applySettings(); U.redraw(); },
    wipe: () => modal(`<h2>Obrisati sve podatke?</h2><p>Brišu se nivo, novčići, skinovi, rekordi i podešavanja na ovom uređaju. Ovo ne može da se vrati.</p><div class="rowb">${btn('wipeok', 'Obriši sve', 'bad')}${btn('close', 'Odustani')}</div>`), wipeok: () => { N.Save.wipe(); location.reload(); },
    pause: U.pause, resume, restart: () => { closeModalQuiet(); const run = G.run; G.run.cause = 'quit'; G.abort2 = true; G.abort(); P.settle(run); start(); }, quit: () => { closeModalQuiet(); A.muffle(false); G.abort(); }, go2set: pauseSet, back2pause: pauseBox
  };
  const mark = a => document.querySelectorAll('.sk').forEach(b => b.classList.toggle('sel', b.dataset.a === a));
  const SILENT = ['claim', 'eq', 'eqt', 'buyok', 'buyt', 'claimlogin', 'play', 'again', 'wear', 'reroll', 'nameok'];
  function act(a) { const [k, ...r] = a.split(':'); if (!ACT[k]) { console.error('[ui] nepoznata akcija', a); return; } if (!SILENT.includes(k)) A.play(['back', 'close', 'menu', 'quit'].includes(k) ? 'back' : 'tap'); ACT[k](...r); }

  U.setup = () => {
    ui = $('#ui'); over = $('#over'); document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (over.innerHTML && !over.contains(b)) return; act(b.dataset.a); });
    document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.set; if (!k) return; D().settings[k] = +e.target.value; const b = e.target.parentNode.querySelector('b'); b.textContent = k === 'sens' ? (+e.target.value).toFixed(1) + '×' : Math.round(e.target.value * 100); A.volumes(); }); document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.set) { N.Save.write(); if (e.target.dataset.set !== 'music') A.play('coin', 4); } });
    // okretanje lika prstom
    let dx = null; ui.addEventListener('pointerdown', e => { if (e.target.closest('[data-spin]') && !e.target.closest('button')) { dx = e.clientX; V.hold = true; } }); window.addEventListener('pointermove', e => { if (dx === null) return; V.yaw -= (e.clientX - dx) * .012; V.spin = -(e.clientX - dx) * .5; dx = e.clientX; }); ['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, () => { dx = null; V.hold = false; }));
    N.on('escape', c => { if (busy) return; if (G.state === 'run') U.pause(); else if (G.state === 'pause') { if (!$('.cd')) resume(); } else if (c === 'Escape' && U.cur !== 'results' && U.cur !== 'run') back(); });
    N.on('over', run => { N.Main.wake(false); if (G.abort2) { G.abort2 = false; return; } U.results(run); }); N.on('hintDone', () => { if (!D().flags.tut && G.track.rows.every(r => !r.hint || r.passed)) { D().flags.tut = true; N.Save.write(); G.tut = false; N.emit('hint', ''); } }); N.on('saveError', () => U.toast(I.x, 'Napredak nije sačuvan', 'Pregledač nema prostora ili blokira čuvanje.', '#ff5a6e'));
    N.on('hurt', () => buzz(60)); N.on('death', () => buzz([80, 40, 120])); N.on('power', () => buzz(18)); N.on('near', () => buzz(12)); N.on('bossHit', () => buzz(30)); N.on('dash', () => buzz(35));
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (U.cur && !['results', 'run'].includes(U.cur)) scene2(); }, 120); });
  };
  const scene2 = () => { const p = V.preview, t = V.previewTrail; scene(U.cur); V.preview = p; V.previewTrail = t; };
  U.party = party; U.act = act; U.mode = m => { if (m) mode = m; return mode; };
})(window.NR);
