/* Napredak na nalogu. Spajanje radi js/merge.js: može da se ponovi koliko god puta bez duplih nagrada. */
'use strict';
const crypto = require('crypto'), { N } = require('./sim'), { Fail } = require('./guard'), X = N.Merge;
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16), parse = v => { try { return v && v.json ? JSON.parse(v.json) : null; } catch (e) { return null; } };
module.exports = function saves(store, players, log) {
  const S = {}, path = u => 'mp/saves/' + u;
  S.sync = async (uid, dev, raw) => {
    if (JSON.stringify(raw || null).length > 60000) throw new Fail('big'); const mine = X.clean(raw, dev); if (!mine) throw new Fail('badsave');
    const p = await players.get(uid); if (!p) throw new Fail('auth'); const srv = { e: p.w.e, s: 0, x: p.w.x, st: {} }, today = N.utcDay(); let before = null, bad = false, json = '';
    const r = await store.tx(path(uid), v => {
      bad = false; before = parse(v); if (v && v.json && !before) { bad = true; return undefined; } // oštećen zapis se nikad ne gazi
      const cur = before && JSON.parse(JSON.stringify(before)); if (cur) delete cur.dev.srv; const m = X.merge(cur, mine); if (Object.keys(m.dev).length > X.MAXDEV) { bad = true; return undefined; } m.dev.srv = srv; json = JSON.stringify(m); if (v && v.json === json) return v;
      return { json, h: sha(json), rev: ((v && v.rev) || 0) + 1, t: Date.now(), mig: (v && v.mig) || Date.now(), day: today, bak: v && v.json ? (v.day === today && v.bak ? v.bak : v.json) : null }; // `bak`: stanje sa početka dana, za slučaj greške
    });
    if (bad || !r.ok) { log.error('save-refused', { uid }); throw new Fail('savebroken'); }
    const back = await store.get(path(uid)); if (!back || sha(back.json) !== back.h) { log.error('save-verify', { uid }); throw new Fail('verify'); } // provera upisanog
    const o = before && before.dev[dev], n = mine.dev[dev]; if (n.e - ((o && o.e) || 0) > 200000) log.sus(uid, 'coin-jump', { by: n.e - ((o && o.e) || 0) });
    const doc = JSON.parse(back.json); let xt = 0; for (const k in doc.dev) if (k !== 'srv') xt += doc.dev[k].x; if (xt !== p.xt) await players.setXt(uid, xt); return { doc, rev: back.rev, first: !before };
  };
  S.get = async uid => parse(await store.get(path(uid)));
  return S;
};
