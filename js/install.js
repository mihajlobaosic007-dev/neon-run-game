/* NEON RUN – „Dodaj na početni ekran“ i broj igrača uživo u meniju.
   Dugme postoji samo tamo gde instalacija stvarno može, i nestaje kad je igra instalirana. */
'use strict';
(function (N) {
  const S = N.Install = { ev: null }, ic = i => `<i class="ic">${N.ICON[i]}</i>`, ua = navigator.userAgent, mm = q => window.matchMedia && window.matchMedia(q).matches;
  N.ICON.install = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11M7.500 9.500L12 14l4.500-4.500M4 15v5h16v-5"/></svg>'; N.ICON.share = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 6.500L12 3l4 3.500M7 10H5v11h14V10h-2"/></svg>'; N.ICON.plus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM12 8v8M8 12h8"/></svg>';
  S.installed = () => mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') && !document.fullscreenElement || navigator.standalone === true || S.done === true;
  S.ios = () => /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  S.can = () => !S.installed() && (!!S.ev || S.ios());
  /* Dugme u glavnom meniju; samo se nikad ne otvara prozor */
  S.button = () => (S.can() ? `<button class="inst" data-a="install">${ic('install')}<span>DODAJ NEON RUN NA POČETNI EKRAN</span></button>` : '');
  const redraw = () => { const b = document.getElementById('p-inst'); if (b) b.innerHTML = S.button(); };
  const steps = () => { const saf = !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|FBAN|FBAV|Instagram/.test(ua); return `<h2>Dodaj na početni ekran</h2><ol class="steps">${saf ? '' : `<li>${ic('globe')}<span>Otvori ovu stranicu u pregledaču <b>Safari</b></span></li>`}<li>${ic('share')}<span>Dodirni dugme <b>Podeli</b> (Share) u Safari traci</span></li><li>${ic('plus')}<span>Izaberi <b>Dodaj na početni ekran</b> (Add to Home Screen)</span></li><li>${ic('check')}<span>Potvrdi sa <b>Dodaj</b> (Add)</span></li></ol><p class="note">Na iPhone-u ovo mora ručno, igra ne može sama da se doda.</p><button class="btn pri wide" data-a="close">U redu</button>`; };
  S.open = async () => {
    if (S.ev) { const e = S.ev; S.ev = null; try { await e.prompt(); const c = await e.userChoice; if (c && c.outcome === 'accepted') S.done = true; } catch (x) { console.warn('[install]', x.message); } redraw(); return; }
    if (S.ios() && !S.installed()) N.UI.kit.modal(steps(), 'instbox');
  };
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.ev = e; redraw(); }); window.addEventListener('appinstalled', () => { S.ev = null; S.done = true; redraw(); if (N.Game.state !== 'run') N.UI.toast(N.ICON.check, 'NEON RUN je instaliran', 'Pokreni ga sa početnog ekrana.'); });

  /* ── Igrači uživo ── broj šalje server (samo broj), i to samo kad se promeni. Bez veze nema broja. */
  const O = N.Online = { n: null }; const txt = () => (O.n === null ? '—' : `<b class="num">${N.fmt(O.n)}</b> ${N.plural(O.n, 'IGRAČ', 'IGRAČA', 'IGRAČA')} ONLINE`), paint = () => { if (document.hidden) return; document.querySelectorAll('.online').forEach(e => { const v = O.n === null ? 'off' : String(O.n); if (e.dataset.n === v) return; e.dataset.n = v; e.className = 'online' + (O.n === null ? ' off' : ' bump'); e.lastElementChild.innerHTML = txt(); }); };
  O.html = () => `<div class="online${O.n === null ? ' off' : ''}" data-n="${O.n === null ? 'off' : O.n}" title="Broj igrača na vezi"><i></i><span>${txt()}</span></div>`;
  N.on('net:online', n => { O.n = Number.isInteger(n) && n >= 0 ? n : null; paint(); }); N.on('net', s => { if (s === 'lost' || s === 'off' || s === 'error') { O.n = null; paint(); } }); document.addEventListener('visibilitychange', paint);
})(window.NR);
