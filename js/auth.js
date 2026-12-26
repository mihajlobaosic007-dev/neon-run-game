/* NEON RUN – identitet igrača (Firebase Authentication, REST).
   Svako dobija anoniman nalog bez registracije. Kad igrač doda e-poštu, ISTI nalog (isti UID) dobija lozinku. */
'use strict';
(function (N) {
  const A = N.Auth = { cur: null }, C = N.CONFIG, ID = 'https://identitytoolkit.googleapis.com/v1/accounts:', LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { console.warn('[auth]', e.message); } } };
  const err = (m, kind, x) => Object.assign(new Error(m), { kind, code: kind }, x);
  async function post(url, b) {
    let r, j; try { r = await fetch(url + (url.includes('?') ? '&' : '?') + 'key=' + C.firebaseApiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b), cache: 'no-store' }); j = await r.json(); } catch (e) { throw err('nema veze', 'offline'); }
    if (!r.ok) { const m = ((j.error || {}).message || '').split(' ')[0].split(':')[0]; throw err(m || 'HTTP ' + r.status, 'auth', { fb: m, status: r.status }); } return j;
  }
  const keep = a => { A.cur = a; LS.set('neonAuth', a.rt); return a; };
  let busy = null;
  /* Važeća prijava ili null ako ključ nije podešen. Istovremeni pozivi dele isti zahtev, da ne nastanu dva naloga. */
  A.get = () => {
    if (!C.firebaseApiKey) return Promise.resolve(null); if (A.cur && A.cur.exp > Date.now() + 60e3) return Promise.resolve(A.cur); if (busy) return busy;
    busy = (async () => {
      const rt = A.cur ? A.cur.rt : LS.get('neonAuth');
      if (rt) { try { const r = await post('https://securetoken.googleapis.com/v1/token', { grant_type: 'refresh_token', refresh_token: rt }); return keep({ id: r.user_id, tok: r.id_token, rt: r.refresh_token, exp: Date.now() + r.expires_in * 1000 }); } catch (e) { if (e.kind === 'offline' || !['TOKEN_EXPIRED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN', 'USER_DISABLED'].includes(e.fb)) throw e; if (LS.get('neonMail')) throw err('prijavi se ponovo', 'auth', { fb: 'RELOGIN' }); console.warn('[auth] nov anoniman nalog:', e.fb); } } // nov nalog samo kad stari sigurno više ne važi
      const r = await post(ID + 'signUp', { returnSecureToken: true }); return keep({ id: r.localId, tok: r.idToken, rt: r.refreshToken, exp: Date.now() + r.expiresIn * 1000 });
    })(); busy.finally(() => { busy = null; }).catch(() => {}); return busy;
  };
  A.token = async () => { const a = await A.get(); if (a) return a.tok; let d = LS.get('neonDev'); if (!d) LS.set('neonDev', (d = 'dev' + Math.random().toString(36).slice(2, 12))); return 'dev:' + d; }; // `dev:` prima samo server na tvom računaru
  A.mail = () => LS.get('neonMail') || '';
  /* Dodaj e-poštu i lozinku na postojeći nalog; UID ostaje isti */
  A.link = async (email, password) => { const a = await A.get(); if (!a) throw err('nosetup', 'nosetup'); const r = await post(ID + 'signUp', { idToken: a.tok, email, password, returnSecureToken: true }); if (r.localId !== a.id) throw err('uid', 'auth', { fb: 'UID_CHANGED' }); keep({ id: r.localId, tok: r.idToken, rt: r.refreshToken, exp: Date.now() + r.expiresIn * 1000 }); LS.set('neonMail', email); };
  A.signIn = async (email, password) => { const r = await post(ID + 'signInWithPassword', { email, password, returnSecureToken: true }); keep({ id: r.localId, tok: r.idToken, rt: r.refreshToken, exp: Date.now() + r.expiresIn * 1000 }); LS.set('neonMail', email); };
  A.reset = email => post(ID + 'sendOobCode', { requestType: 'PASSWORD_RESET', email });
  A.signOut = () => { A.cur = null; LS.set('neonAuth', null); LS.set('neonMail', null); };
  const W = { EMAIL_EXISTS: 'Ta e-pošta već ima nalog. Koristi „Prijavi se“.', INVALID_EMAIL: 'E-pošta nije ispravna.', WEAK_PASSWORD: 'Lozinka mora da ima bar 6 znakova.', INVALID_LOGIN_CREDENTIALS: 'Pogrešna e-pošta ili lozinka.', INVALID_PASSWORD: 'Pogrešna e-pošta ili lozinka.', EMAIL_NOT_FOUND: 'Pogrešna e-pošta ili lozinka.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Previše pokušaja. Sačekaj nekoliko minuta.', OPERATION_NOT_ALLOWED: 'Prijava e-poštom još nije uključena.', RELOGIN: 'Prijava je istekla. Prijavi se ponovo.', USER_DISABLED: 'Ovaj nalog je isključen.' };
  A.why = e => W[e.fb] || (e.kind === 'offline' ? 'Nema veze sa internetom.' : 'Prijava nije uspela. Pokušaj ponovo.');
})(window.NR);
