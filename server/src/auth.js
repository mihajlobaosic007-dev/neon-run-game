/* Prijava: igrač je ono što kaže POTPISAN Firebase žeton, nikad ono što pošalje igra. */
'use strict';
const UID = /^[A-Za-z0-9_-]{4,128}$/;
module.exports = function auth(cfg, admin) {
  return async token => {
    if (typeof token !== 'string' || token.length > 4096) throw new Error('auth');
    if (cfg.devAuth && token.startsWith('dev:')) { const uid = token.slice(4); if (!UID.test(uid)) throw new Error('auth'); return { uid, exp: Date.now() + 36e5, anon: true }; } // samo na tvom računaru (NODE_ENV != production i DEV_AUTH=1)
    if (!admin) throw new Error('auth');
    const d = await admin.auth().verifyIdToken(token); if (!UID.test(d.uid)) throw new Error('auth');
    return { uid: d.uid, exp: d.exp * 1000, anon: d.firebase && d.firebase.sign_in_provider === 'anonymous' };
  };
};
