/* Rang: Elo. Očekivani učinak E = 1 / (1 + 10^((R2−R1)/400)); promena = K · (učinak − E).
   K = 40 u prvih 15 mečeva sezone, zatim 24. Više igrača (Arena): prosek svih parova. Rang ne pada ispod 0. */
'use strict';
const START = 800;
const expect = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400));
/* l: [{r, n, place}] (manji place je bolji, isti = nerešeno) -> promene */
function elo(l) { return l.map((p, i) => { let s = 0; l.forEach((q, j) => { if (i !== j) s += (p.place < q.place ? 1 : p.place === q.place ? .5 : 0) - expect(p.r, q.r); }); const d = Math.round((p.n < 15 ? 40 : 24) * s / (l.length - 1)); return Math.max(-p.r, d); }); }
const soft = r => Math.round(START + (r - START) * .6); // nova sezona: pola koraka ka početku
module.exports = { START, elo, expect, soft };
