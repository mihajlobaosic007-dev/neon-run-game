/* Podešavanja iz promenljivih okruženja (vidi ../.env.example). Tajne nikad ne idu u kod ni u dnevnik. */
'use strict';
const env = process.env, num = (k, d) => (env[k] && isFinite(+env[k]) ? +env[k] : d);
module.exports = function config(over = {}) {
  const prod = env.NODE_ENV === 'production';
  const c = Object.assign({
    prod, port: num('PORT', 8080), host: env.HOST || (prod ? '0.0.0.0' : '127.0.0.1'), dbUrl: env.FIREBASE_DB_URL || '', projectId: env.FIREBASE_PROJECT_ID || '', serviceAccount: env.FIREBASE_SERVICE_ACCOUNT || '',
    origins: (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean), devAuth: !prod && env.DEV_AUTH === '1', dataFile: env.DATA_FILE || '', maxMatches: num('MAX_MATCHES', 300), maxConn: num('MAX_CONNECTIONS', 1500), maxConnIp: num('MAX_CONNECTIONS_PER_IP', 20), proxy: env.TRUST_PROXY === '1',
    readyMs: 15000, countMs: 3500, graceTicks: 1440, roomMs: 600000, againMs: 30000, quiet: env.LOG_LEVEL === 'silent'
  }, over);
  if (prod) { // u produkciji nema prečica: bez podešene prijave i baze server ne kreće
    const miss = []; if (!c.dbUrl) miss.push('FIREBASE_DB_URL'); if (!c.serviceAccount && !env.GOOGLE_APPLICATION_CREDENTIALS) miss.push('FIREBASE_SERVICE_ACCOUNT'); if (!c.origins.length) miss.push('ALLOWED_ORIGINS'); if (env.FIREBASE_AUTH_EMULATOR_HOST) miss.push('(ukloni) FIREBASE_AUTH_EMULATOR_HOST');
    if (miss.length) throw new Error('Nedostaju podešavanja: ' + miss.join(', '));
  }
  return c;
};
