/* NEON RUN – veza sa serverom za igru više igrača (Socket.IO). Poruke servera stižu kao događaji `net:ime`. */
'use strict';
(function (N) {
  const T = N.Net = { state: 'off', off: 0, rtt: 0, me: null, err: '', want: false }; let tok = '', pn = 0, sock = null, wait = null, pt = null, best = [];
  const local = () => typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  T.url = () => N.CONFIG.serverUrl || (local() && N.DEV ? location.origin : ''); // N.DEV dodaje samo razvojni server (npm run dev)
  T.ready = () => !!T.url() && (!!N.CONFIG.firebaseApiKey || (local() && !!N.DEV));
  T.now = () => Date.now() + T.off;
  const set = s => { if (T.state === s) return; T.state = s; N.emit('net', s); };
  T.lib = () => new Promise((r, j) => { if (window.io) return r(window.io); const e = document.createElement('script'); e.src = 'js/lib/socket.io.min.js'; e.onload = () => r(window.io); e.onerror = () => { e.remove(); j(Object.assign(new Error('lib'), { code: 'offline' })); }; document.head.appendChild(e); }); // učitava se tek kad zatreba
  T.hello = () => ({ proto: N.MP.PROTO, name: N.Save.data.name, skin: N.Save.data.skin, loadout: N.MP.loadout(N.Save.data.mp), old: N.Save.data.playerId, ren: !!N.Save.data.np });

  /* Ime ili skin su promenjeni: javi serveru pre sledećeg meča */
  const hk = () => JSON.stringify([N.Save.data.name, N.Save.data.skin]); let sentK = ''; T.fresh = async () => { if (T.state === 'on' && sentK !== hk()) { const k = hk(), r = await T.req('hello', T.hello()); sentK = k; T.me = r.me; N.emit('net:name', r); return r.me; } };

  /* Zahtev sa odgovorom; greška nosi `code` (N.Net.why je prevodi) */
  T.req = (ev, d = {}, ms = 8000) => new Promise((r, j) => { if (!sock || !sock.connected) return j(Object.assign(new Error('offline'), { code: 'offline' })); sock.timeout(ms).emit(ev, d, (e, a) => { if (e) return j(Object.assign(new Error('timeout'), { code: 'offline' })); if (a.err) return j(Object.assign(new Error(a.err), { code: a.err })); r(a); }); });
  T.send = (ev, d) => { if (sock && sock.connected) sock.emit(ev, d); };
  /* Sat: od poslednjih merenja važi ono sa najkraćim putem poruke */
  T.sync = async () => { const a = Date.now(), r = await T.req('pg', {}, 4000), b = Date.now(), q = { rtt: b - a, off: r.now - (a + b) / 2 }; best.push(q); if (best.length > 8) best.shift(); const m = best.reduce((x, y) => (y.rtt <= x.rtt ? y : x)); T.off = m.off; T.rtt = Math.round(q.rtt * .4 + (T.rtt || q.rtt) * .6); N.emit('net:ping', T.rtt); };
  async function enter() {
    best = []; try { await T.sync(); await T.sync(); const k = hk(), r = await T.req('hello', T.hello()); sentK = k; T.me = r.me; T.anon = r.anon; T.err = ''; set('on'); N.emit('net:hello', r); if (wait) { wait.r(r); wait = null; } clearInterval(pt); pt = setInterval(() => { if (!sock || !sock.connected) return; T.sync().catch(() => {}); if (++pn % 10 === 0) N.Auth.token().then(t => { if (t !== tok) { tok = t; return T.req('auth', { token: t }); } }).catch(e => console.warn('[net] produženje prijave:', e.message)); }, 4000); T.sync().catch(() => {}); }
    catch (e) { fail(e.code || 'offline'); if (e.code === 'old') T.close(); }
  }
  function fail(c) { T.err = c; if (wait) { wait.j(Object.assign(new Error(c), { code: c })); wait = null; } if (T.state !== 'on') set('error'); N.emit('net:fail', c); }
  T.connect = () => {
    if (T.state === 'on' && sock && sock.connected) return Promise.resolve(T.me); if (!T.url() || !T.ready()) return Promise.reject(Object.assign(new Error('nosetup'), { code: 'nosetup' })); T.want = true;
    const p = new Promise((r, j) => { const w = wait; wait = { r: v => { if (w) w.r(v); r(v); }, j: e => { if (w) w.j(e); j(e); } }; }); if (sock) { if (!sock.connected) { set('connecting'); sock.connect(); } return p; } set('connecting');
    T.lib().then(io => {
      if (sock || !T.want) return; sock = io(T.url(), { path: '/ws', transports: ['websocket', 'polling'], auth: cb => N.Auth.token().then(t => { tok = t; cb({ token: t }); }).catch(e => { cb({ token: '' }); T.err = e.kind === 'offline' ? 'offline' : 'auth'; }), reconnection: true, reconnectionDelay: 400, reconnectionDelayMax: 4000, timeout: 9000, forceNew: true });
      sock.on('connect', enter); sock.on('disconnect', w => { clearInterval(pt); set('lost'); if (w === 'io server disconnect' && T.want && !T.kicked) setTimeout(() => sock && T.want && sock.connect(), 800); });
      sock.on('connect_error', e => { const c = ['auth', 'full', 'slow'].includes(e.message) ? e.message : 'offline'; fail(c); if (c !== 'offline' && T.want) setTimeout(() => sock && T.want && !sock.connected && sock.connect(), c === 'auth' ? 6000 : 4000); });
      sock.on('bye', d => { if (d.why === 'other') { T.kicked = true; T.want = false; } N.emit('net:bye', d); }); sock.onAny((ev, d) => { if (ev !== 'bye') N.emit('net:' + ev, d); });
    }).catch(e => fail(e.code || 'offline')); return p;
  };
  T.close = () => { T.want = false; T.kicked = false; clearInterval(pt); if (sock) { sock.removeAllListeners(); sock.disconnect(); sock = null; } T.me = null; set('off'); };
  T.reopen = () => { T.kicked = false; const s = sock; if (s) { s.removeAllListeners(); s.disconnect(); sock = null; } T.state = 'off'; return T.connect(); };
  T._cut = () => { if (sock) sock.io.engine.close(); }; // test: prekid veze
  const W = { taken: 'Ovo ime je već zauzeto.', dailydone: 'Današnji pokušaj je iskorišćen.', moved: 'Izazov je nastavljen na drugom uređaju.', offline: 'Nema veze sa serverom. Pokušavam ponovo…', auth: 'Prijava nije uspela. Proveri internet i pokušaj ponovo.', nosetup: 'Igra više igrača još nije uključena na ovoj adresi.', full: 'Server je pun. Pokušaj za koji minut.', slow: 'Previše pokušaja. Sačekaj malo.', old: 'Izašla je nova verzija igre. Osveži stranicu.', busy: 'Već si u sobi, redu ili meču.', badcode: 'Soba sa tim kodom ne postoji ili je istekla.', roomfull: 'Soba je puna.', roomplaying: 'Meč u toj sobi je već počeo.', nothost: 'To može samo domaćin sobe.', few: 'Potrebna su bar dva igrača.', notready: 'Nisu svi spremni.', toomany: 'Previše igrača za taj režim.', noplayer: 'Igrač nije pronađen.', self: 'To si ti.', limit: 'Imaš najviše prijatelja (100).', limitother: 'Taj igrač ima previše prijatelja.', already: 'Već ste prijatelji.', pending: 'Zahtev je već poslat.', norequest: 'Taj zahtev više ne postoji.', nofriend: 'Niste prijatelji.', playing: 'Prijatelj je u meču.', restart: 'Server se ponovo pokreće. Pokušaj za minut.', claimed: 'Nagrada je već preuzeta.', notdone: 'Misija još nije gotova.', gone: 'Ta misija je istekla.', expired: 'Revanš više nije moguć.', noroom: 'Soba više ne postoji.', big: 'Napredak je prevelik za slanje.', badsave: 'Napredak nije mogao da se pročita.', savebroken: 'Zapis na serveru je oštećen. Ništa nije promenjeno.', verify: 'Provera nije uspela. Pokušaćemo ponovo.' };
  T.why = e => W[e && e.code ? e.code : e] || 'Nešto nije uspelo. Pokušaj ponovo.';
})(window.NR);
