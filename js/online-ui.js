/* NEON RUN – ekrani Dnevnog izazova i mesečne liste, i praćenje rang lista uživo. */
'use strict';
(function (N) {
  const U = N.UI, K = U.kit, { ic, btn, head, tabs, modal, quiet } = K, B = N.Board, Y = N.Daily, G = N.Game, A = N.Audio, I = N.ICON, esc = N.esc, fmt = N.fmt, D = () => N.Save.data, $ = s => document.querySelector(s), O = N.OnlineUI = {};
  const pl = n => N.plural(n, 'igrač', 'igrača', 'igrača'), MON = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'], mname = k => `${MON[+k.slice(5) - 1]} ${k.slice(0, 4)}.`, prize = () => { const p = N.CONFIG.monthlyPrize || {}; return p.amount ? `${p.currency || '€'}${p.amount}` : ''; }, now = () => N.Net.now();
  const left = s => { s = Math.max(0, Math.floor(s)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), p = v => String(v).padStart(2, '0'); return d ? `${d} d ${h} h ${p(m)} min` : `${p(h)}:${p(m)}:${p(s % 60)}`; };
  const NONE = { empty: ['trophy', 'Još nema rezultata', ''], offline: ['wifi', 'Nema veze sa serverom', 'Lista će se sama osvežiti kad se veza vrati.'], denied: ['lock', 'Lista trenutno nije dostupna', 'Server je odbio zahtev. Tvoj rekord ostaje sačuvan na uređaju.'], error: ['wifi', 'Učitavanje nije uspelo', 'Pokušavam ponovo za nekoliko sekundi.'] };
  const row = e => `<div class="lr r${e.rank} ${e.you ? 'you' : ''}" data-k="${esc(e.id)}"><span class="num rk">${e.rank}</span><b>${esc(e.name)}${e.you ? ' <em>ti</em>' : ''}${e.old ? ' <small>ranija verzija</small>' : ''}</b><span class="num">${fmt(e.score)}</span></div>`;
  let sig = '';
  /* Nacrtaj listu; red koji se promenio kratko zasvetli */
  const draw = (box, r, empty, skip = 0) => {
    if (!box) return; const st = r.state !== 'ok' ? NONE[r.state] || NONE.error : null; if (st && !r.list.length) { box.innerHTML = `<div class="state">${ic(st[0])}<b>${st[1]}</b><span>${r.state === 'empty' ? empty : st[2]}</span>${r.state === 'empty' ? '' : btn('lbre', 'Pokušaj ponovo', 'sm')}</div>`; sig = ''; return; }
    const l = r.list.slice(0, 100), old = sig && sig.p === r.path ? sig.m : null, m = new Map(l.map(e => [e.id, e.score])), y = box.scrollTop; box.innerHTML = (r.stale ? `<p class="note">${st ? st[1] : 'Nema veze'}. Prikazujem poslednje učitane rezultate.</p>` : '') + l.slice(skip).map(row).join(''); box.scrollTop = y; if (old) for (const e of box.querySelectorAll('.lr')) if (old.get(e.dataset.k) !== m.get(e.dataset.k)) e.classList.add('fresh'); sig = { p: r.path, m };
  };
  const mebar = (r, pb, t) => { const q = r.list.find(e => e.you); return `<div class="mebar"><span class="num rk">${q ? '#' + q.rank : '—'}</span><b>${esc(D().name || 'Trkač')}<small>${t}</small></b><span class="num">${pb || (q && q.score) ? fmt(Math.max(pb || 0, q ? q.score : 0)) : '—'}</span></div>`; };
  const spin = t => `<div class="state"><span class="spin"></span>${t}</div>`;

  /* ── Rang lista ── */
  O.board = tab => { const box = $('#lb'); if (!box) return; box.innerHTML = spin('Učitavam rezultate…'); sig = ''; B.flush(); B.watch(tab, r => { if (!$('#lb')) return; draw($('#lb'), r, tab === 'daily' ? 'Odigraj Dnevni izazov i budi prvi.' : 'Odigraj Classic trku i budi prvi.'); const s = D(), m = s.modes.daily; $('#lbme').innerHTML = mebar(r, tab === 'all' ? s.best : tab === 'daily' && m.day === N.bgDay() ? m.best : 0, { all: 'Lični rekord', week: 'Ove nedelje', day: 'Danas', daily: 'Tvoj rezultat danas' }[tab]); }); };

  /* ── Mesečna lista ── */
  let month = '', months = [];
  O.banner = () => `<button class="mban" data-a="go:monthly">${ic('trophy')}<span><b>MONTHLY LEADERBOARD</b><small>${prize() ? `1ST PLACE WINS ${prize()}` : mname(N.bgMonth(now()))}</small></span>${I.right}</button>`;
  U.SC.monthly = () => { const cur = N.bgMonth(now()), m = month || cur, old = m !== cur; return head('Mesečna lista') + `<div class="mhero ${old ? 'old' : ''}"><em>MONTHLY LEADERBOARD</em>${prize() && !old ? `<b class="mprize">1ST PLACE WINS ${prize()}</b>` : ''}<span class="mwhen">${old ? `Završeno · ${mname(m)}` : `${mname(m)} · još <i class="num" id="mcd"></i>`}</span><div id="mtop"></div></div>${months.filter(x => x !== cur).length ? `<div class="wsel msel">${[cur, ...months.filter(x => x !== cur)].map(x => `<button data-a="month:${x}" class="${x === m ? 'on' : ''}" style="--c:#ffd23e">${x === cur ? 'Ovaj mesec' : mname(x)}</button>`).join('')}</div>` : ''}<div class="scroll list" id="lb">${spin('Učitavam rezultate…')}</div><div id="lbme"></div><p class="note mnote">Važi najbolja Classic trka u mesecu, po beogradskom vremenu. Svaki rezultat proverava server.${prize() ? ' Nagradu organizator dodeljuje ručno, posle provere.' : ''}</p>`; };
  const monthly = () => {
    sig = ''; const cur = N.bgMonth(now()), m = month || cur; B.flush(); B.months().then(l => { const a = l.join(); if (a !== months.join()) { months = l; if (U.cur === 'monthly' && l.some(x => x !== cur)) U.redraw(); } }).catch(() => {});
    const end = N.bgMonthEnd(now()), f = () => { const e = $('#mcd'); if (e) e.textContent = left((end - now()) / 1000); if (!month && N.bgMonth(now()) !== cur && U.cur === 'monthly') U.redraw(); }; f(); tick(f);
    B.watch(m === cur ? 'month' : 'month/' + m, r => { const t = $('#mtop'); if (!t) return; const a = r.list[0]; t.innerHTML = a ? `<div class="champ ${a.you ? 'you' : ''}">${ic('trophy')}<span><small>${m === cur ? 'Trenutno prvi' : 'Pobednik meseca'}</small><b>${esc(a.name)}${a.you ? ' <em>ti</em>' : ''}</b></span><b class="num">${fmt(a.score)}</b></div>` : ''; draw($('#lb'), r, m === cur ? 'Odigraj Classic trku i zauzmi prvo mesto.' : '', a ? 1 : 0); if (r.list.length === 1 && m !== cur) $('#lb').innerHTML = ''; else if (r.list.length === 1) $('#lb').innerHTML = '<p class="note">Za sada samo jedan igrač. Mesto za tebe je slobodno.</p>'; $('#lbme').innerHTML = mebar(r, 0, m === cur ? 'Tvoj najbolji ovog meseca' : 'Tvoj rezultat'); });
  };
  let iv = 0; const tick = f => { clearInterval(iv); iv = setInterval(f, 1000); };
  U.ACT.month = m => { month = m === N.bgMonth(now()) ? '' : m; U.show('monthly', false); };

  /* ── Dnevni izazov ── */
  const pct = m => { const r = m.rank; if (!r) return ''; if (r.pct === null) return `<b class="dbig sm">${r.others ? `${r.place}. mesto od ${r.others + 1}` : 'Prvi si danas!'}</b><p>Još nema dovoljno rezultata za procenat. ${r.others ? `Do sada ${r.others === 1 ? 'je završio' : 'su završila'} još ${r.others} ${pl(r.others)}.` : 'Čekamo ostale igrače.'}</p>`; return `<b class="dbig">Bolji si od ${r.pct}% igrača!</b><p>Upoređen si sa ${fmt(r.others)} ${pl(r.others)}${r.same ? ` · izjednačen sa ${r.same}` : ''} · ${r.place}. mesto</p>`; };
  const score = v => `Rezultat: ${fmt(v)} ${N.plural(v, 'poen', 'poena', 'poena')}`;
  U.SC.daily = () => head('Dnevni izazov') + `<div class="dday" id="dday">${Y.info && Y.info.day === N.bgDay(now()) ? '' : spin('Povezujem se sa serverom…')}</div><div class="scroll list" id="lb"></div><div id="lbme"></div>`;
  let dseq = 0;
  const dayBox = i => {
    const e = $('#dday'); if (!e) return; const m = i.me, W = N.WORLDS[i.world], st = !m ? 'new' : m.st, rl = i.mods.map(k => `<li><b>${N.MODS[k].name}</b> ${N.MODS[k].desc.toLowerCase()}</li>`).join('');
    e.innerHTML = `<div class="dcard d-${st}" style="--c:${N.MODES.daily.color}"><div class="dh"><small>${new Date((i.day * 864e5) + 432e5).toLocaleDateString('sr-Latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}</small><b>${W.name}</b><ul>${rl}</ul></div>${st === 'done' ? `<div class="dres">${pct(m)}<p class="dsc">${score(m.score)}</p></div><span class="tag">${ic('check')}Današnji pokušaj je iskorišćen</span>` : st === 'play' ? `<p class="dst">Pokušaj je započet. Nastavljaš istu trku tamo gde je stala.</p>${btn('dgo', 'NASTAVI POKUŠAJ', 'pri wide')}<small class="dn">Nastavljanja: još ${m.left}</small>` : `<p class="dst">Imaš jedan pokušaj. Troši se čim počneš.</p>${btn('dgo', 'POČNI POKUŠAJ', 'pri wide')}<small class="dn">${i.played ? `Danas je igralo ${fmt(i.played)} ${pl(i.played)}` : 'Danas još niko nije igrao'}. Ako se veza prekine, nastavljaš istu trku.</small>`}<p class="dnext">Novi izazov za <b class="num" id="dcd"></b></p></div>`;
    const f = () => { const c = $('#dcd'), s = (i.next - now()) / 1000; if (c) c.textContent = left(s); if (s <= 0 && U.cur === 'daily') { clearInterval(iv); setTimeout(() => { if (U.cur === 'daily') U.show('daily', false); }, 1500); } }; f(); tick(f);
  };
  const daily = async () => {
    const id = ++dseq, e = $('#dday'); if (Y.info && Y.info.day === N.bgDay(now())) dayBox(Y.info); O.board('daily'); const slow = setTimeout(() => { const s = $('#dday .state'); if (s && id === dseq) s.innerHTML = '<span class="spin"></span>Server se budi, to može da traje do minut…'; }, 6000);
    try { const i = await Y.get(); if (id === dseq && U.cur === 'daily') dayBox(i); } catch (x) { if (id !== dseq || U.cur !== 'daily' || !e) return; e.innerHTML = `<div class="state">${ic('wifi')}<b>Izazov traži vezu sa serverom</b><span>${N.Net.why(x)}</span>${btn('dre', 'Pokušaj ponovo', 'sm')}</div>`; } finally { clearTimeout(slow); }
  };
  let going = false;
  U.ACT.dre = () => U.show('daily', false);
  U.ACT.dgo = async () => {
    if (going) return; if (!D().name) return K.askName(() => U.ACT.dgo(), true); going = true; const b = $('#dday .btn'); if (b) { b.disabled = true; b.textContent = 'Otvaram pokušaj…'; }
    try { quiet(); N.Input.reset(); const r = await Y.begin(); if (r === 'done') { U.show('daily', false); return; } U.enterRun(); A.mood(1, G.world); A.muffle(false); N.Main.wake(true); if (r === 'resume' && G.pause()) U.ACT.resume(); } catch (e) { if (e.code === 'dailydone') U.toast(I.x, 'Današnji pokušaj je iskorišćen', 'Novi izazov stiže posle ponoći.', '#ff5a6e'); else U.toast(I.x, N.Net.why(e), '', '#ff5a6e'); if (U.cur !== 'daily') G.reset(); U.show('daily', false); } finally { going = false; }
  };
  /* Kraj trke: rezultat i procenat stižu sa servera */
  O.result = () => `<div class="dres card" id="dres"><div class="state"><span class="spin"></span>Server proverava rezultat…</div></div>`;
  const dres = () => { const e = $('#dres'); if (!e) return; const r = Y.res; if (r && !Y.run && !Y.waiting()) e.innerHTML = `${pct(r.me)}<p class="dsc">${score(r.me.score)}</p>`; else if (N.Net.state !== 'on') e.innerHTML = '<p>Nema veze. Rezultat je sačuvan i poslaće se čim se veza vrati.</p>'; };
  N.on('daily:done', dres); N.on('daily', () => dres()); N.on('over', r => { if (r.mode === 'daily') setTimeout(dres, 4000); });
  N.on('daily:moved', c => { if (['run', 'pause', 'dying'].includes(G.state)) { G.reset(); N.View.mode = 'menu'; N.Main.wake(false); } quiet(); U.show('daily', false); modal(`<h2>${c === 'moved' ? 'Izazov je nastavljen na drugom mestu' : 'Pokušaj je zaključen'}</h2><p>${c === 'moved' ? 'Isti pokušaj je otvoren u drugom prozoru ili na drugom uređaju.' : 'Server nije mogao da potvrdi nastavak ove trke. Važi rezultat koji je do tada stigao.'}</p>${btn('close', 'U redu', 'pri wide')}`); });
  let rt = 0; N.on('net:lb', k => { if (!k.includes('daily') || Date.now() - rt < 4000) return; rt = Date.now(); if (U.cur === 'daily' || (U.cur === 'results' && $('#dres') && Y.res)) Y.get().then(i => { if (U.cur === 'daily') dayBox(i); }).catch(() => {}); });

  /* ── Classic: da li je rekord stigao na listu ── */
  O.sync = id => (id ? `<p class="rsync" id="rsync" data-id="${id}"><span class="spin"></span>${N.Net.state === 'on' ? 'Server proverava rezultat…' : 'Rezultat čeka vezu sa serverom'}</p>` : '');
  N.on('board:sent', r => { const e = $('#rsync'); if (!e || e.dataset.id !== r.id) return; const up = r.up || [], t = up.includes('all') ? 'Novi lični rekord na rang listi' : up.includes('month') ? 'Tvoj najbolji rezultat ovog meseca je na listi' : up.length ? 'Upisano na rang listu' : r.err ? 'Rezultat nije prihvaćen' : 'Na listi već imaš bolji rezultat'; e.innerHTML = `${ic(r.err ? 'x' : 'check')}${t}`; });

  /* ── Ime ── */
  N.on('name:lost', (n, keep) => { if (keep) return U.toast(I.x, `Ime ${n} je već zauzeto`, `Ostaje ti ime ${keep}.`, '#ff5a6e'); if (U.cur !== 'menu' || $('#over').innerHTML || L_on()) return U.toast(I.x, `Ime ${n} je već zauzeto`, 'Izaberi drugo pre sledeće trke.', '#ff5a6e'); K.askName(() => U.redraw(), false, `Ime „${n}“ je već zauzeto. Izaberi drugo. Ako si to ti sa drugog telefona, prijavi se na svoj nalog.`); }); U.ACT.nmacct = () => { quiet(); U.show('acct'); }; const L_on = () => N.Live && N.Live.on;
  N.on('name:dup', n => { if (U.cur !== 'run') U.toast(I.user, `Ime ${n} ima još neko`, 'Zadržavaš ga, ali možeš da izabereš svoje u profilu.', '#ffd23e'); }); N.on('name', () => { if (U.cur === 'menu' && !$('#over').innerHTML) U.redraw(); });

  /* ── Otvaranje i zatvaranje ekrana ── svaki izlazak gasi živu vezu i odbrojavanje */
  N.on('screen', n => { B.stop(); clearInterval(iv); dseq++; if (n === 'monthly') monthly(); if (n === 'daily') daily(); if (n !== 'monthly') month = ''; }); N.on('start', () => { B.stop(); clearInterval(iv); });
})(window.NR);
