/* NEON RUN – rang lista (Firebase Realtime Database, REST).
   Nema izmišljenih igrača. Provere na klijentu služe samo da se ne šalje besmislica;
   prava zaštita su pravila u firebase.rules.json + anonimna prijava (README.md). */
'use strict';
(function (N) {
  const C = N.CONFIG, B = N.Board = { cache: {}, auth: null, state: 'idle' }, ROOT = 'leaderboard/v2/';
  const D = () => N.Save.data;
  B.path = k => ({ all: 'all', week: 'week/' + N.utcWeek(), day: 'day/' + N.utcDay(), daily: 'daily/' + N.utcDay() }[k]);

  async function req(path, opt = {}, q = '') {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw Object.assign(new Error('offline'), { kind: 'offline' });
    const ab = new AbortController(), to = setTimeout(() => ab.abort(), 9000); let r;
    try { r = await fetch(/^https:/.test(path) ? path : `${C.firebaseUrl}/${path}.json${q}`, Object.assign({ signal: ab.signal, cache: 'no-store' }, opt)); }
    catch (e) { throw Object.assign(new Error(e.name === 'AbortError' ? 'isteklo vreme' : 'nema veze'), { kind: 'offline' }); } finally { clearTimeout(to); }
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { kind: r.status === 401 || r.status === 403 ? 'denied' : 'error', status: r.status });
    return r.json();
  }
  const post = b => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });

  /* Anonimna prijava daje svakom igraču identitet koji drugi ne mogu da koriste */
  async function token() {
    if (!C.firebaseApiKey) return null;
    if (B.auth && B.auth.exp > Date.now() + 60e3) return B.auth;
    let rt = null; try { rt = localStorage.getItem('neonAuth'); } catch (e) { console.warn('[board]', e.message); }
    let a;
    if (rt) { try { const r = await req('https://securetoken.googleapis.com/v1/token?key=' + C.firebaseApiKey, post({ grant_type: 'refresh_token', refresh_token: rt })); a = { id: r.user_id, tok: r.id_token, rt: r.refresh_token, exp: Date.now() + r.expires_in * 1000 }; } catch (e) { if (e.kind === 'offline') throw e; console.warn('[board] obnova prijave:', e.message); } }
    if (!a) { const r = await req('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + C.firebaseApiKey, post({ returnSecureToken: true })); a = { id: r.localId, tok: r.idToken, rt: r.refreshToken, exp: Date.now() + r.expiresIn * 1000 }; }
    try { localStorage.setItem('neonAuth', a.rt); } catch (e) { console.warn('[board]', e.message); }
    return (B.auth = a);
  }
  B.myId = () => (B.auth ? B.auth.id : D().playerId);

  const clean = (id, v, old) => {
    if (!v || typeof v !== 'object' || typeof v.score !== 'number' || !isFinite(v.score) || v.score <= 0 || v.score > 5e7) return null;
    return { id, name: N.cleanName(String(v.name || '').replace(/[^\p{L}\p{N}_\- ]/gu, '')) || 'Trkač', score: Math.floor(v.score), old: !!old };
  };
  const rows = (o, old) => Object.entries(o && typeof o === 'object' ? o : {}).map(([k, v]) => clean(k, v, old)).filter(Boolean);
  async function top(path) {
    try { return await req(path, {}, '?orderBy="score"&limitToLast=100'); } catch (e) { if (e.status !== 400) throw e; return req(path); } // 400 = indeks još nije podešen
  }

  /* -> {state:'ok'|'empty'|'offline'|'denied'|'error', list, stale} */
  B.load = async kind => {
    const p = B.path(kind); if (C.firebaseApiKey && !B.auth) { try { await token(); } catch (e) { console.warn('[board] prijava:', e.message); } }
    try {
      const all = rows(await top(ROOT + p)), best = {};
      if (kind === 'all') { // rezultati pravih igrača iz prethodne verzije ostaju na listi
        for (const old of ['free', 'paid']) { try { all.push(...rows(await req('leaderboard/' + old), true)); } catch (e) { if (e.kind === 'offline') throw e; console.warn('[board] stara lista:', e.message); } }
      }
      const me = B.myId(); for (const r of all) { const id = r.id === D().playerId ? me : r.id; r.id = id; if (!best[id] || best[id].score < r.score) best[id] = r; }
      const list = Object.values(best).sort((a, b) => b.score - a.score); list.forEach((r, i) => { r.rank = i + 1; r.you = r.id === me; });
      B.cache[p] = list; return { state: list.length ? 'ok' : 'empty', list };
    } catch (e) { console.warn('[board] učitavanje:', e.message); return { state: e.kind || 'error', list: B.cache[p] || [], stale: !!B.cache[p] }; }
  };

  /* ── Slanje: red čekanja preživljava prekid mreže i zatvaranje igre ── */
  const plausible = (score, dur) => Number.isInteger(score) && score > 0 && dur >= 3 && score <= 20000 + dur * 900;
  B.submit = run => {
    const score = Math.floor(run.score), dur = Math.floor(run.time), kinds = run.mode === 'classic' ? ['all', 'week', 'day'] : run.mode === 'daily' ? ['daily'] : [];
    if (!plausible(score, dur)) return;
    const L = D().lb; kinds.forEach(k => { const p = k === 'daily' ? 'daily/' + run.day : B.path(k); if (score > (L.sent[p] || 0) && score > ((L.queue[p] || {}).score || 0)) L.queue[p] = { score, dur }; });
    N.Save.write(); return B.flush();
  };
  let busy = false;
  B.flush = async () => {
    const L = D().lb; if (busy || !D().name || !Object.keys(L.queue).length) return; busy = true;
    try {
      const a = await token(), id = a ? a.id : D().playerId, q = a ? '?auth=' + a.tok : '';
      for (const [p, v] of Object.entries(L.queue)) {
        const [k, n] = p.split('/'); if (n && ((k === 'week' && +n !== N.utcWeek()) || (k !== 'week' && +n !== N.utcDay()))) { delete L.queue[p]; continue; } // period je prošao
        const cur = await req(ROOT + p + '/' + id); if (!cur || !(cur.score >= v.score)) await req(ROOT + p + '/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: D().name, score: v.score, dur: v.dur, per: n ? +n : 0, ts: { '.sv': 'timestamp' } }) }, q);
        L.sent[p] = Math.max(v.score, (cur && cur.score) || 0); delete L.queue[p];
      }
      const ks = Object.keys(L.sent); if (ks.length > 12) ks.slice(0, ks.length - 12).forEach(k => { if (k !== 'all') delete L.sent[k]; });
      B.state = 'ok';
    } catch (e) { B.state = e.kind || 'error'; console.warn('[board] slanje odloženo:', e.message); } finally { busy = false; N.Save.write(); }
  };
  B.rename = async () => { try { const a = await token(), id = a ? a.id : D().playerId; if (D().lb.sent.all) await req(ROOT + 'all/' + id + '/name', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(D().name) }, a ? '?auth=' + a.tok : ''); } catch (e) { console.warn('[board] promena imena:', e.message); } };
  B.init = () => { window.addEventListener('online', () => B.flush()); B.flush(); };
})(window.NR);
