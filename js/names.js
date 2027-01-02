/* NEON RUN – jedinstveno ime. Odlučuje server (server/src/names.js): prvo rezerviše, pa tek onda potvrdi. */
'use strict';
(function (N) {
  const Q = N.Names = { lost: '' }, D = () => N.Save.data, X = () => N.Net;
  const W = { taken: 'Ovo ime je već zauzeto. Izaberi drugo.', badname: 'Upiši bar jedno slovo ili broj.', manynames: 'Iskoristio si sve promene imena. Možeš da vratiš neko od svojih starih imena.', slow: 'Previše promena imena. Pokušaj za sat vremena.' }; Q.why = c => W[c] || N.Net.why(c);
  const own = me => { const was = D().name; X().me = me; D().name = me.name; D().np = false; Q.lost = ''; N.Save.write(); if (was !== me.name) N.emit('name', me.name); };
  /* Sačuvaj ime. Bez veze se pamti kao zahtev (np) i potvrđuje čim server odgovori. */
  Q.set = async raw => {
    const n = N.cleanName(raw); if (!n) throw Object.assign(new Error('badname'), { code: 'badname' });
    if (X().state === 'on') { try { const r = await X().req('name:set', { n, old: D().playerId }); own(r.me); return { ok: true }; } catch (e) { if (e.code !== 'offline') throw e; } }
    D().name = n; D().np = true; N.Save.write(); return { ok: false, wait: true };
  };
  Q.check = async raw => { const n = N.cleanName(raw); if (!n) return 'bad'; if (X().state !== 'on') return ''; try { return (await X().req('name:check', { n, old: D().playerId })).st; } catch (e) { return ''; } };
  const hello = r => {
    const s = D(), want = s.name, me = r.me; if (me.named) { const lost = s.np && r.nameErr ? want : ''; own(me); if (lost) N.emit('name:lost', lost, me.name); if (me.dup && !s.flags.dupname) { s.flags.dupname = true; N.Save.write(); N.emit('name:dup', me.name); } }
    else if (want) { Q.lost = want; s.name = ''; s.np = false; N.Save.write(); N.emit('name:lost', want, ''); } // ime je neko uzeo ranije: pita se za drugo pre sledeće trke
  }; N.on('net:hello', hello); N.on('net:name', hello);
})(window.NR);
