/* NEON RUN – rang liste za jednog igrača.
   Čitanje: uživo iz baze (EventSource), uz osvežavanje na 15 s kad živa veza ne radi. Nema izmišljenih igrača.
   Slanje: igra šalje ZAPIS trke (js/core.js packLog), server je ponovi i sam upiše rezultat (server/src/runs.js). */
'use strict';
(function (N) {
  const C = N.CONFIG, B = N.Board = { cache: {}, auth: null, live: '' }, ROOT = 'leaderboard/v2/', KEY = 'neonRuns', POLL = 15000;
  const D = () => N.Save.data, now = () => (N.Net ? N.Net.now() : N.now());
  B.path = k => ({ all: 'all', week: 'week/' + N.bgWeek(now()), day: 'day/' + N.bgDay(now()), daily: 'daily/' + N.bgDay(now()), month: 'month/' + N.bgMonth(now()) }[k] || k); // 'month/2027-01' = arhiva
  const url = (path, q = '') => `${C.firebaseUrl}/${path}.json${q}`, TOP = '?orderBy="score"&limitToLast=100';

  async function req(path, q = '') {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw Object.assign(new Error('offline'), { kind: 'offline' });
    const ab = new AbortController(), to = setTimeout(() => ab.abort(), 9000); let r;
    try { r = await fetch(url(path, q), { signal: ab.signal, cache: 'no-store' }); } catch (e) { throw Object.assign(new Error(e.name === 'AbortError' ? 'isteklo vreme' : 'nema veze'), { kind: 'offline' }); } finally { clearTimeout(to); }
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { kind: r.status === 401 || r.status === 403 ? 'denied' : 'error', status: r.status });
    return r.json();
  }
  B.myId = () => (B.auth ? B.auth.id : D().playerId);
  const who = async () => { if (C.firebaseApiKey && !B.auth) { try { B.auth = await N.Auth.get(); } catch (e) { console.warn('[board] prijava:', e.message); } } else if (!C.firebaseApiKey && N.DEV && !B.auth) { const t = await N.Auth.token(); B.auth = { id: t.slice(4) }; } };

  const clean = (id, v, old) => {
    if (!v || typeof v !== 'object' || typeof v.score !== 'number' || !isFinite(v.score) || v.score <= 0 || v.score > 5e7) return null;
    return { id, name: N.cleanName(String(v.name || '').replace(/[^\p{L}\p{N}_\- ]/gu, '')) || 'Trkač', score: Math.floor(v.score), ts: typeof v.ts === 'number' ? v.ts : 0, old: !!old };
  };
  const rows = (o, old) => Object.entries(o && typeof o === 'object' ? o : {}).map(([k, v]) => clean(k, v, old)).filter(Boolean);
  let noIdx = false; // noIdx: baza još nema indeks, pa se čita cela grana
  const top = async path => { if (!noIdx) { try { return await req(path, TOP); } catch (e) { if (e.status !== 400) throw e; noIdx = true; } } return req(path); };
  const olds = async kind => { if (kind !== 'all') return []; if (B.cache.old) return B.cache.old; const l = []; for (const k of ['free', 'paid']) { try { l.push(...rows(await req('leaderboard/' + k), true)); } catch (e) { if (e.kind === 'offline') throw e; console.warn('[board] stara lista:', e.message); return l; } } return (B.cache.old = l); }; // rezultati iz prethodne verzije ostaju na listi; više se ne menjaju
  /* Jedan igrač = jedan red. Isti broj poena: ispred je onaj ko ga je postigao ranije. */
  const rank = (data, old) => { const me = B.myId(), best = {}; for (const r of rows(data).concat(old.map(r => Object.assign({}, r)))) { const id = r.id === D().playerId ? me : r.id; r.id = id; if (!best[id] || best[id].score < r.score) best[id] = r; } const l = Object.values(best).sort((a, b) => b.score - a.score || (a.ts || 9e15) - (b.ts || 9e15) || (a.id < b.id ? -1 : 1)); l.forEach((r, i) => { r.rank = i + 1; r.you = r.id === me; }); return l; };
  const pack = (p, list) => { B.cache[p] = list; return { state: list.length ? 'ok' : 'empty', list, path: p }; }, fail = (p, e) => { console.warn('[board] učitavanje:', e.message); return { state: e.kind || 'error', list: B.cache[p] || [], stale: !!B.cache[p], path: p }; };

  /* -> {state:'ok'|'empty'|'offline'|'denied'|'error', list, stale} */
  B.load = async kind => { const p = B.path(kind); await who(); try { return pack(p, rank(await top(ROOT + p), await olds(kind))); } catch (e) { return fail(p, e); } };
  B.months = async () => { const o = await req(ROOT + 'month', '?shallow=true'); return Object.keys(o || {}).filter(k => /^\d{4}-\d\d$/.test(k)).sort().reverse(); };

  /* ── Praćenje uživo ── Odjednom je otvorena najviše jedna lista; `B.stop` zatvara vezu i sve tajmere. */
  let W = null;
  B.stop = () => { if (!W) return; const w = W; W = null; B.live = ''; if (w.es) w.es.close(); clearInterval(w.iv); clearTimeout(w.dr); };
  B.watch = (kind, cb) => {
    B.stop(); const w = W = { kind, p: B.path(kind), data: null, old: [], es: null, beat: 0, at: 0, busy: false };
    const on = () => W === w, draw = () => { clearTimeout(w.dr); w.dr = setTimeout(() => { if (on() && w.data) cb(pack(w.p, rank(w.data, w.old))); }, 120); };
    const pull = async () => { if (w.busy || !on()) return; w.busy = true; const p = w.p; try { await who(); const [d, o] = [await top(ROOT + p), await olds(kind)]; if (on() && p === w.p) { w.data = d || {}; w.old = o; w.at = Date.now(); clearTimeout(w.dr); cb(pack(p, rank(w.data, o))); } } catch (e) { if (on() && p === w.p) cb(fail(p, e)); } finally { w.busy = false; } };
    const put = (path, v, merge) => { const k = path.split('/').filter(Boolean); if (!w.data) w.data = {}; if (!k.length) { w.data = merge ? Object.assign({}, w.data, v) : v || {}; for (const i in w.data) if (w.data[i] === null) delete w.data[i]; } else { let n = w.data; for (const q of k.slice(0, -1)) n = n[q] = n[q] && typeof n[q] === 'object' ? n[q] : {}; const l = k[k.length - 1]; if (v === null) delete n[l]; else n[l] = merge ? Object.assign({}, n[l], v) : v; } };
    const open = () => {
      if (w.es) { w.es.close(); w.es = null; } B.live = ''; if (typeof EventSource === 'undefined' || !on()) return; const es = w.es = new EventSource(url(ROOT + w.p, noIdx ? '' : TOP)); w.beat = Date.now();
      const ev = merge => e => { if (!on() || w.es !== es) return; w.beat = Date.now(); B.live = w.p; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m) return; put(m.path || '/', m.data, merge); draw(); }; es.addEventListener('put', ev(false)); es.addEventListener('patch', ev(true)); es.addEventListener('keep-alive', () => { w.beat = Date.now(); });
      const off = () => { if (w.es === es) { es.close(); w.es = null; B.live = ''; } }; es.addEventListener('cancel', off); es.addEventListener('auth_revoked', off); es.onerror = () => { if (w.es === es) { B.live = ''; if (es.readyState === 2) w.es = null; } };
    };
    w.check = force => { if (!on()) return; if (B.path(kind) !== w.p) { w.p = B.path(kind); w.data = null; pull().then(open); return; } const ok = B.live && Date.now() - w.beat < 75000; if (!ok && (!w.es || Date.now() - w.beat > 20000)) open(); if (force || !ok) pull(); }; // nov dan, nedelja ili mesec otvara novu listu
    w.iv = setInterval(() => { if (!document.hidden) w.check(false); }, POLL); pull().then(() => { if (on()) open(); }); return () => { if (on()) B.stop(); };
  };
  B.hit = kinds => { if (W && !B.live && kinds.includes(W.p.split('/')[0])) W.check(true); };

  /* ── Slanje ── Trka čeka na uređaju dok server ne potvrdi, pa je prekid mreže ili zatvorena igra ne briše. */
  const read = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(q => q && q.id && q.log !== undefined) : []; } catch (e) { return []; } }, write = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { console.warn('[board] red za slanje:', e.message); } }; const fly = new Map(); let busy = false;
  B.queue = read; B.sent = {};
  B.submit = run => {
    const G = N.Game, score = Math.floor(run.score), c = G.cfg, at = Math.round(now()); if (run.mode !== 'classic' || !c || score <= 0 || run.time < 3) return null; const L = D().lb, d = 'day/' + N.bgDay(at); if (score <= (L.sent[d] || 0)) return null; // već postoji bolji rezultat za danas, pa i za nedelju i mesec
    const q = { id: Math.random().toString(36).slice(2, 12).padEnd(8, '0'), v: N.MP.PROTO, cfg: c, log: N.packLog(G.log), end: G.tick, at, score }; let l = read(); l.push(q); if (l.length > 6) l = l.sort((a, b) => b.score - a.score).slice(0, 6); write(l); B.flush(); return q.id;
  };
  const drop = id => { fly.delete(id); write(read().filter(q => q.id !== id)); };
  B.flush = async () => {
    if (busy || !N.Net || N.Net.state !== 'on' || !D().name) return; busy = true;
    try { for (const q of read()) { if (fly.has(q.id) && Date.now() - fly.get(q.id) < 12e4) continue; if (q.v !== N.MP.PROTO) { drop(q.id); continue; } fly.set(q.id, Date.now()); try { await N.Net.req('run:submit', q); } catch (e) { fly.delete(q.id); if (['badrun', 'bad', 'old'].includes(e.code)) { console.warn('[board] server ne prihvata trku:', e.code); drop(q.id); N.emit('board:sent', { id: q.id, err: e.code }); } else { if (e.code === 'slow') setTimeout(B.flush, 20000); break; } } } } finally { busy = false; }
  };
  N.on('net:run:done', r => { if (r.err) { fly.delete(r.id); setTimeout(B.flush, 15000); return; } const q = read().find(x => x.id === r.id); drop(r.id); if (q) { const L = D().lb, d = 'day/' + N.bgDay(q.at); L.sent[d] = Math.max(L.sent[d] || 0, r.score); const ks = Object.keys(L.sent); if (ks.length > 12) ks.slice(0, ks.length - 12).forEach(k => { delete L.sent[k]; }); N.Save.write(); } N.emit('board:sent', r); });
  N.on('net:hello', () => { fly.clear(); B.auth = null; who().then(B.flush); }); N.on('net:lb', k => B.hit(k));
  B.init = () => { D().lb.queue = {}; window.addEventListener('online', () => { if (W) W.check(true); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && W) W.check(true); }); setInterval(B.flush, 60000); };
})(window.NR);
