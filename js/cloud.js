/* NEON RUN – napredak na nalogu. Koraci: pročitaj lokalno → server spoji sa sačuvanim i proveri upis → preuzmi spojeno.
   Sve može da se ponovi bez duplih nagrada (js/merge.js). Pre prvog spajanja ostaje kopija `neonRunSave_precloud`. */
'use strict';
(function (N) {
  const K = N.Cloud = { state: '', t: 0, err: '' }; let run = null, again = false; const D = () => N.Save.data, newId = () => { let s = ''; while (s.length < 14) s += Math.random().toString(36).slice(2); return s.slice(0, 14); };
  const uid = async () => { const a = await N.Auth.get(); return a ? a.id : 'dev'; };
  K.sync = () => { if (run) { again = true; return run; } run = go().finally(() => { run = null; if (again) { again = false; K.sync(); } }); return run; };
  async function go() {
    if (N.Net.state !== 'on' || (N.Game.run && !N.Game.mp && ['run', 'pause', 'dying', 'ending'].includes(N.Game.state))) return false; K.state = 'sync'; N.emit('cloud');
    try {
      const u = await uid(), s = D(); let y = s.sync;
      if (!y || !y.id) y = s.sync = { id: newId(), dev: {}, pt: (y && y.pt) || Date.now(), uid: u };
      else if (y.uid !== u) { const other = y.mail; y = s.sync = { id: newId(), dev: {}, pt: other ? 0 : y.pt, uid: u }; if (other) { const f = N.Save.fresh(); f.sync = y; f.playerId = s.playerId; f.lb = s.lb; N.Save.data = f; } } // drugi nalog: tuđ napredak se ne meša; anoniman se prenosi
      y.mail = !!N.Auth.mail(); try { if (!localStorage.getItem('neonRunSave_precloud')) localStorage.setItem('neonRunSave_precloud', localStorage.getItem(N.SAVE_KEY) || ''); } catch (e) { console.warn('[cloud] kopija:', e.message); }
      N.Save.write(); const r = await N.Net.req('save', { dev: y.id, doc: N.Merge.toDoc(D(), D().sync) }, 12000); if (D().sync.uid !== u) return false;
      const m = N.Merge.merge(r.doc, N.Merge.toDoc(D(), D().sync)), z = N.Merge.toSave(m, D()), had = JSON.stringify([D().coins, D().level, D().skins, D().skin, D().name, D().settings]); z.sync = Object.assign({}, D().sync, { dev: m.dev, ids: m.ids, pt: m.pref.t, t: Date.now() }); if (N.Net.me && N.Net.me.named) z.name = N.Net.me.name; /* ime potvrđuje server, ne zapis */ N.Save.data = z; N.Save.mark(); const up = N.Progress.checkAll(); N.Save.write(); // novi XP može da otključa skin
      K.state = 'ok'; K.t = Date.now(); K.err = ''; N.emit('cloud', had !== JSON.stringify([z.coins, z.level, z.skins, z.skin, z.name, z.settings]), up); return true;
    } catch (e) { K.state = 'err'; K.err = N.Net.why(e); console.warn('[cloud]', e.message); N.emit('cloud'); return false; }
  }
  K.bind = () => { N.on('net:hello', () => K.sync()); N.on('over', r => { if (!r.mp) setTimeout(K.sync, 1500); }); N.on('live:end', () => setTimeout(K.sync, 300)); };
})(window.NR);
