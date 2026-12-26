/* Dnevnik: jedan JSON red po događaju. Žetoni, lozinke i e-pošta se nikad ne upisuju. */
'use strict';
module.exports = quiet => { const w = (l, ev, o) => { if (!quiet || l === 'error') process.stdout.write(JSON.stringify(Object.assign({ t: new Date().toISOString(), l, ev }, o)) + '\n'); }; return { info: (e, o) => w('info', e, o), warn: (e, o) => w('warn', e, o), error: (e, o) => w('error', e, o), sus: (uid, why, o) => w('suspicious', why, Object.assign({ uid }, o)) }; };
