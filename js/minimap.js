/* NEON RUN – mala mapa: crta pravu putanju koju je generator već napravio (js/track.js), okrenutu u smeru trčanja.
   Vide se staza ispred, račvanja sa obe grane, izabrana putanja, cilj i protivnici. */
'use strict';
(function (N) {
  const M = N.MiniMap = {}, G = N.Game, BACK = 26, FWD = 200, ST = 6, WIDE = 3.4; let cv, x, box, S = 0, dpr = 1, t0 = 0; const q = {}, o = {}, sp = [0, 0], pts = new Float32Array(Math.ceil((BACK + FWD) / ST + 2) * 4);
  M.setup = () => { box = document.createElement('div'); box.id = 'p-map'; box.setAttribute('aria-hidden', 'true'); cv = document.createElement('canvas'); box.appendChild(cv); const r = document.querySelector('#hud .h-right'); r.insertBefore(box, document.getElementById('h-world')); x = cv.getContext('2d'); N.on('start', () => { t0 = 0; }); };
  const size = () => { const w = box.clientWidth; dpr = Math.min(2, window.devicePixelRatio || 1); if (w && (w !== S || cv.width !== Math.round(w * dpr))) { S = w; cv.width = cv.height = Math.round(w * dpr); } };
  /* mesto na stazi → tačka na mapi: trkač je dole, napred je gore; razmak grana je uvećan da se jasno vidi */
  function at(d, br, side, out) {
    G.track.path.at(d, q); let e = side; if (br) { const f = G.track.forkAt(d); if (f) e += br * N.Forks.off(f, d, sp)[0]; } const h = q.h, px = q.x + Math.cos(h) * e * WIDE - o.x, pz = q.z - Math.sin(h) * e * WIDE - o.z, c = Math.cos(o.h), s = Math.sin(o.h), k = S / (FWD * .98); out[0] = S / 2 + (px * c - pz * s) * k; out[1] = S * .84 - (px * s + pz * c) * k; return out;
  }
  const P = [0, 0]; function line(a, b, br, col, w, al) { if (b - a < 1) return; x.beginPath(); for (let d = a, i = 0; ; d += ST, i++) { const z = Math.min(d, b); at(z, br, 0, P); i ? x.lineTo(P[0], P[1]) : x.moveTo(P[0], P[1]); if (z >= b) break; } x.strokeStyle = col; x.globalAlpha = al * .28; x.lineWidth = w * 2.6; x.stroke(); x.globalAlpha = al; x.lineWidth = w; x.stroke(); x.globalAlpha = 1; }
  const dot = (d, br, sd, col, r) => { at(d, br, sd, P); x.fillStyle = col; x.beginPath(); x.arc(P[0], P[1], r, 0, 6.3); x.fill(); };
  M.update = now => {
    if (!G.track || now - t0 < 50) return; t0 = now; size(); if (!S) return; const T = G.track, d = G.dist; T.path.at(d, o); o.h += 0; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, S, S); x.lineCap = x.lineJoin = 'round';
    const A = d - BACK, B = Math.min(d + FWD, T.z), C = N.Forks.CSS; let z = A;
    for (const f of T.forks) {
      if (f.z1 < A || f.zl > B) continue; if (f.zl > z) line(z, Math.min(f.zl, B), 0, '#22e6ff', 2.6, 1); const a = Math.max(f.zl, A), b = Math.min(f.z1, B), mine = G.fork === f, pick = mine ? G.br || G.choice || f.def : d > f.z1 ? f.took || 0 : 0;
      for (const s of pick > 0 ? [-1, 1] : [1, -1]) line(a, b, s, C[s < 0 ? 0 : 1], pick === s ? 3 : 2, pick ? (pick === s ? 1 : .3) : .8); if (f.zl > d) { dot(f.zl, 0, 0, '#fff', 2.6 + Math.sin(now / 160) * .8); } z = Math.max(z, f.z1);
    }
    if (z < B) line(z, B, 0, '#22e6ff', 2.6, 1);
    const e = T.segs.find(s => s.k === 'finish'); if (e && e.z0 < B) dot(e.z0, 0, 0, '#ffd23e', 4);
    if (G.mp && N.Live.on) for (const p of N.Live.opp) if (!p.me && !p.out && p.seen && p.d > A && p.d < B) dot(p.d, p.br || 0, p.x * .5, N.MpHud.COL[p.slot], 3);
    at(d, G.br, 0, P); x.save(); x.translate(P[0], P[1]); x.fillStyle = '#fff'; x.shadowColor = '#22e6ff'; x.shadowBlur = 8; x.beginPath(); x.moveTo(0, -6.5); x.lineTo(5, 5); x.lineTo(0, 2.4); x.lineTo(-5, 5); x.closePath(); x.fill(); x.restore();
  };
})(window.NR);
