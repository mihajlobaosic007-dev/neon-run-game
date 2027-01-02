/* NEON RUN – rad bez interneta. Uvek prvo mreža (nova verzija stiže odmah), keš samo kad mreže nema. */
const CACHE = 'neon-run-7';
const FILES = ['./', 'index.html', 'css/style.css', 'css/mp.css', 'css/powers.css', 'css/online.css', 'js/lib/socket.io.min.js', 'manifest.webmanifest', 'icons/icon-192.png', ...['core', 'config', 'data', 'mp', 'path', 'maps', 'save', 'merge', 'progress', 'challenges', 'forks', 'powerups', 'track', 'game', 'shaders', 'gl', 'runner', 'world', 'deck', 'entities', 'challenge-view', 'fx', 'power-view', 'view', 'audio', 'auth', 'net', 'live', 'cloud', 'leaderboard', 'names', 'daily', 'input', 'hud', 'power-hud', 'minimap', 'mp-hud', 'ui', 'online-ui', 'mp-ui', 'install', 'main'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('neon-run-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || (u.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return; // rang lista se nikad ne kešira
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(k => k.put(e.request, c))); } return r; }).catch(async err => (await caches.match(e.request, { ignoreSearch: true })) || Promise.reject(err)));
});
