// Igrač-robot sa ljudskim vremenom reakcije. Radi u Node-u i u pregledaču (window.NRBot).
(function (root) {
  root.NRBot = function (N) {
    const G = N.Game; let side = 1, last = 0, pick = null; const brOf = () => { const f = G.track.forkAt(G.dist); return G.br || side; }, mine = r => !r.br || r.br === brOf(); let prev = null, prevCh = null;
    const free = l => { const T = G.track, a = Math.min(l, G.p.lane), b = Math.max(l, G.p.lane); const m = T.maskAt(G.dist, G.br), n = T.maskAt(G.dist + G.speed * .12, G.br); for (let i = a; i <= b; i++) if (!(m & n & (1 << i)) && !G.p.air) return false; return true; };
    function plan() {
      const rows = G.track.rows.filter(r => !r.passed && mine(r) && r.z + r.len > G.dist - .2).slice(0, 6), v = G.speed; if (!rows.length) return null;
      const ice = G.ice || G.track.zoneAt('ice', rows[0].z), mv = ice ? .26 : .15, low = G.grav < 1 || G.track.zoneAt('lowg', rows[0].z), lead = { L: .17, H: .1 }, rec = { L: low ? .93 : .4, H: .22, P: .3 }, inside = rows[0].z < G.dist;
      let st = [{ l: G.p.lane, t: 0, first: null, cost: 0 }];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], T = (r.z - G.dist) / v, E = (r.z + r.len - G.dist) / v, nx = [];
        for (let b = 0; b < 3; b++) { const k = r.kinds[b]; if (k === 'X') continue; let best = null;
          for (const s of st) { const d = Math.abs(s.l - b); if (i === 0 && inside && d) continue; if (i === 0 && inside || s.t + d * mv + (lead[k] || 0) <= T + .02) { const c = s.cost + d; if (!best || c < best.cost) best = { l: b, t: E + (rec[k] || .05), first: s.first === null ? b : s.first, cost: c }; } }
          if (best) nx.push(best); }
        if (!nx.length) break; st = nx;
      }
      st.sort((a, b) => a.cost - b.cost); return { lane: st[0].first === null ? G.p.lane : st[0].first, row: rows[0], T: (rows[0].z - G.dist) / v };
    }
    function challenge(c) { // prati rešenje izazova, sa pogledom koliko ima i igrač
      const i = c.rows.findIndex(q => q.z + q.len > G.dist + .05); if (i < 0) return; const q = c.rows[i], v = G.speed, T = (q.z - G.dist) / v; let lane = q.from !== undefined && (q.k.includes('G')) && T > -.3 / v && !q.wall ? q.from : q.b; if (q.act === 'L' && q.pit) lane = q.b;
      if (lane !== G.p.lane && !G.p.air) G.move(Math.sign(lane - G.p.lane)); const lim = { L: q.pit || q.k.includes('G') ? .13 : .2, J: .3, H: .13 }[q.act]; if (lim && T < lim && prevCh !== q) { if (q.act === 'H') G.slide(); else if (!G.p.air) G.jump(); else return; prevCh = q; }
    }
    return {
      reset() { prev = prevCh = null; side = 1; last = 0; }, set pick(f) { pick = f; }, get side() { return side; },
      step() {
        if (G.state !== 'run' || G.rew) { prevCh = null; return; } const c = G.ch; if (c && c.state !== 'done' && G.dist > c.z0 && !G.track.rows.some(r => !r.passed && r.z < c.z0)) return challenge(c);
        const fk = G.track.forkAt(G.dist); if (fk && G.dist < fk.zl) { if (G.dist < fk.zs + G.speed * .4) { if (fk.id !== last) { last = fk.id; side = pick ? pick(fk) : (fk.id * 7 + G.run.seed) % 3 ? -side : side; } return; } if (G.p.lane !== side + 1 && !G.p.air) G.move(side); return; }
        const p = plan(); if (!p) return; if (p.lane !== G.p.lane && p.row.z > G.dist && free(p.lane)) G.move(Math.sign(p.lane - G.p.lane));
        const k = p.row.kinds[p.lane]; if (p.row !== prev && k === 'L' && p.T < .18 && !G.p.air) { G.jump(); prev = p.row; } if (p.row !== prev && k === 'H' && p.T < .13) { G.slide(); prev = p.row; }
      }
    };
  };
  if (typeof module !== 'undefined') module.exports = root.NRBot;
})(typeof window !== 'undefined' ? window : globalThis);
