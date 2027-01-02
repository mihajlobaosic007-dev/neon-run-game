/* Samo za razvoj i testove: ponaša se kao Firebase REST (čitanje i živo praćenje), ali nad bazom u memoriji. Upis spolja nije moguć, isto kao sa objavljenim pravilima. */
'use strict';
module.exports = store => {
  const S = new Set(), at = p => p.split('/').filter(Boolean).reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), store.d), put = store._put.bind(store);
  store._put = (p, v) => { put(p, v); for (const s of S) { if (p === s.p || s.p.startsWith(p + '/')) s.send('/', at(s.p)); else if (p.startsWith(s.p + '/')) s.send(p.slice(s.p.length), v === undefined ? null : v); } };
  const f = (q, r) => {
    const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname).replace(/^\/db\//, '').replace(/\.json$/, ''), H = { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }; if (f.down) { r.destroy(); return; } if (q.method !== 'GET' || !p.startsWith('leaderboard/')) { r.writeHead(401, H); return r.end('{"error":"Permission denied"}'); } f.hits++;
    let v = at(p); if (v === undefined) v = null; if ((q.headers.accept || '').includes('event-stream')) { if (f.nosse) { r.writeHead(503, H); return r.end(); } r.writeHead(200, Object.assign({ 'Content-Type': 'text/event-stream' }, H)); const s = { p, r, send: (path, data) => r.write(`event: put\ndata: ${JSON.stringify({ path, data: data === undefined ? null : data })}\n\n`) }; S.add(s); s.send('/', v); q.on('close', () => S.delete(s)); return; }
    if (v && u.searchParams.get('shallow')) v = Object.fromEntries(Object.keys(v).map(k => [k, true])); else if (v && u.searchParams.get('limitToLast')) v = Object.fromEntries(Object.entries(v).sort((a, b) => b[1].score - a[1].score).slice(0, +u.searchParams.get('limitToLast'))); r.writeHead(200, Object.assign({ 'Content-Type': 'application/json' }, H)); r.end(JSON.stringify(v));
  };
  f.streams = () => S.size; f.hits = 0; f.cut = () => { for (const s of S) s.r.destroy(); }; return f;
};
