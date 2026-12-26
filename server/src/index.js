/* Pokretanje servera. `node server/src/index.js` */
'use strict';
const cfg = require('./config')(), log = require('./log')(cfg.quiet), { MemoryStore, FirebaseStore } = require('./store');
(async () => {
  let admin = null, store;
  if (cfg.dbUrl || cfg.projectId) {
    admin = require('firebase-admin'); let cred; if (cfg.serviceAccount) { const raw = cfg.serviceAccount.trim(); try { cred = admin.credential.cert(JSON.parse(raw[0] === '{' ? raw : Buffer.from(raw, 'base64').toString('utf8'))); } catch (e) { throw new Error('FIREBASE_SERVICE_ACCOUNT nije ispravan JSON ili base64'); } } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) cred = admin.credential.applicationDefault();
    admin.initializeApp(Object.assign({ databaseURL: cfg.dbUrl || undefined }, cred ? { credential: cred } : { projectId: cfg.projectId })); if (cfg.dbUrl && cred) store = new FirebaseStore(admin.database());
  }
  if (!store) { store = new MemoryStore(cfg.dataFile); log.warn('memory-store', { note: 'Podaci NISU u Firebase-u (razvoj)' }); }
  const app = await require('./app')({ cfg, store, verify: require('./auth')(cfg, admin), log, serve: cfg.prod ? null : require('./static')(cfg) });
  let off = false; const stop = sig => { if (off) return; off = true; log.info('stop', { sig }); app.stop().then(() => process.exit(0)); setTimeout(() => process.exit(0), 5000); }; process.on('SIGTERM', () => stop('SIGTERM')); process.on('SIGINT', () => stop('SIGINT'));
  process.on('unhandledRejection', e => log.error('unhandled', { m: e && e.message }));
})().catch(e => { log.error('boot', { m: e.message }); process.exit(1); });
