/* NEON RUN – trkač: skelet, animacija trčanja/skoka/klizanja i 33 izgleda */
'use strict';
(function (N) {
  const Ru = N.Runner = {}, sin = Math.sin, cos = Math.cos, max = Math.max;
  let S, K, op, ad, A = 1, T = 0, cS, cA, cG, cV, mS, mA, R;
  const W3 = [1, 1, 1], DK = [.05, .05, .07];

  // neprovidni deo u trenutnom koordinatnom sistemu
  const o = (mesh, x, y, z, sx, sy, sz, c, mat = 0, emi = 0, p = 0, q = 0) => { S.push().t(x, y, z); R.putM(op, mesh, S.m, sx, sy, sz, c, A, emi, mat, p, q); S.pop(); };
  const or = (mesh, x, y, z, rx, ry, rz, sx, sy, sz, c, mat = 0, emi = 0, p = 0) => { S.push().t(x, y, z); if (ry) S.ry(ry); if (rx) S.rx(rx); if (rz) S.rz(rz); R.putM(op, mesh, S.m, sx, sy, sz, c, A, emi, mat, p); S.pop(); };
  // svetleći (sabirni) deo
  const g = (mesh, x, y, z, rx, ry, rz, sx, sy, sz, c, a, mat = 0, emi = 1, p = 0) => { S.push().t(x, y, z); if (ry) S.ry(ry); if (rx) S.rx(rx); if (rz) S.rz(rz); R.putM(ad, mesh, S.m, sx, sy, sz, c, a * A, emi, mat, p); S.pop(); };
  const lit = 1.5; // sjaj svetlećih traka

  /* ── Glave (centar glave u 0,0,0; lice gleda ka +z) ── */
  const shell = (c = cA, m = mA) => o('rbox', 0, 0, 0, .32, .34, .35, c, m);
  const band = (y = .02, h = .09, w = .335) => { o('rbox', 0, y, .02, w, h, .345, cV, 0, lit); };
  const back = () => { o('box', 0, -.02, -.176, .05, .2, .02, cG, 0, lit); };
  const HEAD = {
    visor() { shell(); band(); back(); o('rbox', 0, .16, -.02, .09, .06, .32, cG, 0, .7); },
    cap() { o('sphere', 0, -.01, 0, .31, .34, .32, [.72, .52, .42]); o('sphere', 0, .06, 0, .345, .28, .35, cA, mA); o('rbox', 0, .05, -.22, .24, .035, .2, cA); o('torus', 0, .06, 0, .4, .4, .5, cS); for (const s of [-1, 1]) { or('cyl', s * .19, -.01, 0, 0, 0, 1.571, .16, .07, .16, cS); or('cyl', s * .23, -.01, 0, 0, 0, 1.571, .1, .02, .1, cG, 0, lit); } o('box', 0, -.02, .15, .24, .05, .05, cV, 0, .8); },
    goggles() { o('sphere', 0, -.01, 0, .32, .36, .33, cS); o('rbox', 0, .1, 0, .34, .16, .36, cA, mA); for (const s of [-1, 1]) or('cyl', s * .075, .02, .16, 1.571, 0, 0, .12, .06, .12, cV, 0, lit); o('rbox', 0, .02, -.01, .345, .05, .35, DK); back(); },
    bot() { o('rbox', 0, 0, 0, .36, .3, .32, cA, 2); for (const s of [-1, 1]) { or('cyl', s * .08, .02, .16, 1.571, 0, 0, .09, .03, .09, cV, 0, lit); or('cyl', s * .2, 0, 0, 0, 0, 1.571, .12, .05, .12, cS, 2); } o('box', 0, -.09, .16, .18, .03, .02, cG, 0, .8); o('cyl', .1, .24, -.04, .02, .2, .02, DK); o('sphere', .1, .35, -.04, .06, .06, .06, cG, 0, 1.2 + sin(T * 6) * .8); o('box', 0, .02, -.165, .2, .12, .02, DK); for (let i = -1; i < 2; i++) o('box', i * .06, .02, -.176, .03, .08, .01, cG, 0, i === Math.floor(T * 3) % 3 - 1 ? 2 : .3); },
    furhood() { o('sphere', 0, 0, .02, .29, .32, .3, [.75, .56, .46]); o('sphere', 0, .02, -.05, .4, .42, .38, cA); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; o('sphere', cos(a) * .17, sin(a) * .185, .11, .1, .1, .1, [.95, .9, .84]); } o('rbox', 0, .02, .15, .24, .08, .06, cV, 0, .9); },
    ninja() { o('sphere', 0, 0, 0, .33, .37, .34, cS); o('rbox', 0, .03, .12, .27, .075, .12, cV, 0, lit); or('rbox', 0, .09, 0, .12, 0, 0, .345, .055, .355, cG, 0, .9); for (const s of [-1, 1]) or('rbox', s * .05, .02 - sin(T * 7 + s) * .03, -.27, .5 + sin(T * 9 + s) * .18, s * .25, 0, .05, .02, .26, cG, 0, .8); },
    face() { o('rbox', 0, 0, 0, .31, .36, .34, cS, 2); o('rbox', 0, -.02, .12, .25, .3, .14, cA, 2); o('box', 0, .04, .196, .2, .03, .02, cV, 0, 2); o('box', 0, -.04, .196, .03, .12, .02, cV, 0, 1.4); back(); for (const s of [-1, 1]) o('box', s * .162, .05, -.03, .015, .14, .18, cG, 0, 1); },
    gas() { o('sphere', 0, .01, 0, .34, .38, .35, cS); for (const s of [-1, 1]) { or('cyl', s * .075, .05, .15, 1.571, 0, 0, .13, .06, .13, cV, 0, 1.2); or('cyl', s * .12, -.1, .15, 1.2, s * .5, 0, .12, .12, .12, cA, 2); } o('rbox', 0, -.09, .15, .12, .1, .12, DK); o('rbox', 0, .0, -.02, .35, .05, .36, cA); o('rbox', 0, .1, -.12, .08, .2, .14, cA); },
    horned() { shell(cA); band(.02, .07); for (const s of [-1, 1]) { or('cone', s * .17, .15, 0, 0, 0, -s * .75, .09, .22, .09, cG, 0, .5); or('cone', s * .27, .27, .02, 0, 0, s * .1, .06, .2, .06, cG, 0, 1); } back(); },
    crest() { shell(); band(.02, .06); for (let i = 0; i < 4; i++) or('octa', 0, .19 + (i === 1 ? .05 : 0), .1 - i * .1, -.5, 0, 0, .05, .24 - i * .02, .12, cG, 6, .8); back(); },
    spikes() { o('sphere', 0, 0, 0, .31, .35, .32, [.68, .5, .42]); o('rbox', 0, .03, .1, .29, .08, .16, cV, 0, 1.2); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, u = i % 2 ? .5 : .9; or('cone', cos(a) * .1, .17, sin(a) * .1 - .03, sin(a) * u - .35, 0, -cos(a) * u, .1, .26 + sin(T * 11 + i) * .02, .1, cA, 0, .9); } },
    shades() { o('sphere', 0, 0, 0, .31, .35, .32, [.72, .52, .42]); o('rbox', 0, .1, -.03, .34, .2, .33, [.16, .07, .06]); o('rbox', 0, .1, 0, .345, .05, .35, cA, 0, .9); o('rbox', 0, .025, .13, .3, .075, .09, DK); o('box', 0, .035, .178, .27, .02, .01, cG, 0, 1.5); or('rbox', 0, -.06, -.17, .25, 0, 0, .2, .22, .06, [.16, .07, .06]); },
    kabuto() { o('sphere', 0, 0, 0, .32, .36, .33, DK); o('sphere', 0, .07, -.01, .38, .28, .4, cA, 0); for (let i = 0; i < 3; i++) or('rbox', 0, -.02 - i * .055, -.13 - i * .03, .45, 0, 0, .38 + i * .05, .06, .12, i % 2 ? cG : cA, 0, i % 2 ? .4 : 0); for (const s of [-1, 1]) { or('rbox', s * .1, .27, .13, -.2, 0, -s * .55, .035, .3, .03, cG, 0, 1.2); or('rbox', s * .2, -.02, .02, 0, 0, s * .3, .03, .16, .18, cA); } o('sphere', 0, .17, .16, .09, .09, .05, cG, 0, 1); o('rbox', 0, .02, .13, .25, .05, .09, cV, 0, lit); o('rbox', 0, -.09, .12, .22, .1, .1, cA); },
    icicle() { o('rbox', 0, 0, 0, .31, .35, .34, cA, 6, .1); o('rbox', 0, .03, .05, .32, .06, .3, cV, 0, 1.1); for (let i = 0; i < 7; i++) or('octa', (i - 3) * .05, .2 - Math.abs(i - 3) * .02, -.02, -.4, 0, -(i - 3) * .22, .06, .34 - Math.abs(i - 3) * .06, .06, cA, 6, .3); },
    flame() { shell(cS, 5); band(.02, .07); for (let i = 0; i < 7; i++) { const w = sin(T * 13 + i * 2.1); g('cone', (i % 3 - 1) * .07, .22 + w * .02, -.03 - (i > 2 ? .07 : 0) + (i > 5 ? .1 : 0), -.35 + w * .12, 0, -(i % 3 - 1) * .3, .16, .34 + w * .07, .16, i % 2 ? cG : cV, .7, 0, 1); } },
    hood() { o('sphere', 0, 0, .0, .3, .34, .3, [0, 0, 0], 11); o('sphere', 0, .03, -.04, .4, .44, .4, cS, mS); or('cone', 0, .14, -.17, -1.1, 0, 0, .28, .3, .28, cS, mS); for (const s of [-1, 1]) or('box', s * .065, .03, .155, 0, 0, s * .3, .07, .025, .02, cV, 0, 3); },
    dome() { o('sphere', 0, 0, 0, .24, .28, .24, cA, mA, .2); o('box', 0, .03, .12, .16, .03, .02, cV, 0, 2.4); g('sphere', 0, .01, 0, 0, 0, 0, .44, .46, .44, cG, .8, 11); o('torus', 0, -.16, 0, .4, .4, .4, cG, 0, 0); S.push().t(0, -.17, 0).rx(1.571); R.putM(op, 'torus', S.m, .42, .42, .6, cG, A, 1.2, 0); S.pop(); },
    astro() { o('sphere', 0, .02, 0, .44, .44, .44, cA); o('sphere', 0, .02, .05, .38, .34, .38, cV, 7, .1); S.push().t(0, -.17, 0).rx(1.571); R.putM(op, 'torus', S.m, .44, .44, 1, cG, A, .4, 0); S.pop(); for (const s of [-1, 1]) { or('cyl', s * .22, .02, 0, 0, 0, 1.571, .16, .05, .16, cS); or('cyl', s * .25, .02, 0, 0, 0, 1.571, .08, .03, .08, cG, 0, lit); } o('rbox', 0, .1, -.2, .12, .1, .06, cG, 0, .5); },
    fox() { o('rbox', 0, 0, 0, .32, .34, .34, cA); or('pyr', 0, -.04, .22, 1.571, 0, 0, .18, .18, .14, cA); o('sphere', 0, -.04, .31, .05, .05, .05, DK); for (const s of [-1, 1]) { or('pyr', s * .11, .25, -.02, -.1, 0, -s * .18, .14, .24, .1, cA); or('pyr', s * .11, .24, .015, -.1, 0, -s * .18, .08, .16, .07, cG, 0, .9); or('box', s * .075, .04, .172, 0, 0, s * .35, .09, .03, .01, cV, 0, 1.8); or('box', s * .12, -.05, .16, 0, 0, s * .2, .06, .015, .02, cV, 0, .8); } o('box', 0, .1, .172, .03, .08, .01, cV, 0, 1.2); back(); },
    skull() { o('sphere', 0, .03, 0, .33, .33, .35, cV, 9, .1); o('rbox', 0, -.12, .06, .2, .12, .2, cV, 9); for (const s of [-1, 1]) o('sphere', s * .075, .02, .15, .1, .1, .06, [.05, .05, .2], 0, 0), g('quad', s * .075, .02, .19, 0, 0, 0, .13, .13, 1, cG, 1.2, 1); o('sphere', 0, .05, -.05, .4, .42, .36, cS, 11, .05); },
    crt() { o('rbox', 0, .02, 0, .42, .36, .34, cA, 2); o('rbox', 0, .02, .13, .35, .28, .12, cS, 13, .1); for (const s of [-1, 1]) o('box', s * .07, .05, .2, .05, sin(T * 2.3) > .96 ? .01 : .08, .01, cG, 0, 2.2); o('box', 0, -.05, .2, .12, .02, .01, cG, 0, 2.2); for (const s of [-1, 1]) or('cyl', s * .08, .29, 0, 0, 0, -s * .5, .015, .22, .015, DK); o('rbox', 0, .02, -.2, .26, .22, .1, DK); for (let i = 0; i < 4; i++) o('box', -.075 + i * .05, .02, -.255, .025, .025, .01, i % 2 ? cG : cV, 0, sin(T * 5 + i * 2) > 0 ? 2 : .2); },
    cube() { S.push().ry(T * .9).rx(.62).rz(.78); R.putM(op, 'box', S.m, .27, .27, .27, cA, A, .1, 8); S.pop(); S.push().ry(-T * .7).rz(.5); R.putM(ad, 'box', S.m, .46, .46, .46, cG, A * .9, 1, 10); S.pop(); g('quad', 0, 0, 0, 0, 0, 0, .8, .8, 1, cG, .35, 1); },
    dragon() { o('rbox', 0, 0, 0, .31, .32, .34, cA, mA); or('rbox', 0, -.05, .22, .15, 0, 0, .2, .15, .24, cA, mA); for (const s of [-1, 1]) { or('cone', s * .1, .2, -.12, -1, 0, -s * .3, .07, .34, .07, cV, 0, .5); or('box', s * .13, .05, .15, 0, s * .5, s * .4, .08, .03, .03, cV, 0, 2.2); } for (let i = 0; i < 4; i++) or('cone', 0, .18 - i * .07, -.08 - i * .06, -.8 - i * .25, 0, 0, .06, .14, .06, cG, 0, 1); },
    winghelm() { shell(cV, 7); band(.0, .06); o('sphere', 0, .08, 0, .35, .25, .38, cA, 7); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) or('rbox', s * (.2 + i * .02), .12 + i * .07, -.06 - i * .05, -.6, 0, -s * (.25 + i * .12), .025, .26 - i * .04, .1, W3, 0, .35); or('rbox', -.02, -.12, -.2, .3, 0, 0, .1, .34, .08, [1, .82, .45], 0, .15); },
    crown() { o('sphere', 0, 0, 0, .32, .36, .33, cA, 7); band(.02, .055); S.push().t(0, .15, 0).rx(1.571); R.putM(op, 'torus', S.m, .36, .36, 1.4, cG, A, .4, 7); S.pop(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + T * .3; o('octa', cos(a) * .17, .24 + (i % 2) * .03, sin(a) * .17, .06, .16, .06, i % 2 ? cG : [1, .25, .4], 0, .8); } },
    oni() { o('rbox', 0, 0, 0, .34, .36, .33, cA); for (const s of [-1, 1]) { or('cone', s * .1, .27, .07, -.25, 0, -s * .3, .09, .3, .09, cV, 0, .5); or('box', s * .075, .05, .165, 0, 0, -s * .4, .1, .035, .02, cV, 0, 2.4); or('cone', s * .07, -.07, .18, 0, 0, 0, .04, .1, .04, W3, 0, .5); } o('rbox', 0, -.12, .14, .2, .05, .06, DK); or('rbox', 0, .02, -.2, .35, 0, 0, .3, .42, .1, [.92, .9, .95]); },
    blackhole() { o('sphere', 0, .02, 0, .3, .3, .3, [0, 0, 0], 11); for (let i = 0; i < 3; i++) { S.push().t(0, .02, 0).rx(1.2 + i * .1 + sin(T + i) * .08).rz(T * (1.5 - i * .4)); R.putM(ad, 'torus', S.m, .5 + i * .14, .5 + i * .14, .5, i === 1 ? W3 : cG, A * (.9 - i * .22), 1.2, 0); S.pop(); } g('quad', 0, .02, -.1, 0, 0, 0, .9, .9, 1, cG, .5, 1); },
    mech() { o('rbox', 0, -.02, 0, .38, .3, .38, cA, 2); o('rbox', 0, .0, .15, .3, .06, .1, cV, 0, 2); o('rbox', 0, .14, -.04, .26, .08, .3, cS, 2); for (const s of [-1, 1]) { or('rbox', s * .21, .1, -.05, -.5, 0, 0, .05, .3, .07, cS, 2); o('box', s * .1, .02, -.195, .05, .1, .02, cG, 0, 1.6); } },
    legend() { shell(cA, 7); const h = Ru.hue(T * .15), h2 = Ru.hue(T * .15 + .33); o('rbox', 0, .02, .02, .335, .1, .345, h, 0, 1.7); for (let i = 0; i < 5; i++) or('octa', (i - 2) * .075, .23 - Math.abs(i - 2) * .025, .02, -.2, 0, -(i - 2) * .2, .05, .28 - Math.abs(i - 2) * .05, .05, i % 2 ? h : h2, 0, 1.3); o('box', 0, -.02, -.178, .05, .22, .02, h2, 0, 2); },
    architect() { o('sphere', 0, 0, 0, .3, .38, .32, cA, 7); o('box', 0, 0, .15, .03, .34, .04, cV, 0, 2.2); o('box', 0, .05, .15, .2, .03, .04, cV, 0, 2.2); S.push().t(0, .36, 0).ry(T); R.putM(op, 'octa', S.m, .13, .2, .13, cG, A, 1.6, 0); S.pop(); back(); }
  };

  /* ── Dodaci. `b` = na trupu (0,0,0 = centar grudi), leđa su ka −z ── */
  const cloth = (n, w, len, c, mat, emi, sway) => { S.push(); for (let i = 0; i < n; i++) { S.rx(-(sway * (i ? .07 : .34) + sin(T * 8 - i * .9) * .07 * sway + .02)); R.putM(op, 'rbox', S.push().t(0, -len / 2, 0).m, w * (1 + i * .07), len * 1.12, .035, c, A, 0, mat); S.pop(); if (i === n - 1) o('box', 0, -len * 1.0, -.005, w * (1 + i * .07), .03, .045, cG, 0, emi); S.t(0, -len, 0); } S.pop(); };
  const wing = (n, len, c1, c2, m, flap) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = i / (n - 1), a = s * (.35 + u * 1.45 + flap * (1 - u * .4)); S.push().t(s * .1, .14, -.2 - u * .03).rx(-.35).rz(-a + 0); const L = len * (1 - u * .42); if (m) { R.putM(ad, 'octa', S.push().t(0, L * .55, 0).m, .1, L, .03, u < .5 ? c1 : c2, A * .75, 1, 0); S.pop(); } else { R.putM(op, 'octa', S.push().t(0, L * .55, 0).m, .1, L, .035, u < .5 ? c1 : c2, A, .35, 0); S.pop(); } S.pop(); } };
  const orbit = (n, r, y, sp, f) => { for (let i = 0; i < n; i++) { const a = T * sp + i / n * 6.283; f(cos(a) * r, y + sin(T * 2 + i * 2) * .06, sin(a) * r, i); } };
  const PART = {
    pack() { o('rbox', 0, .02, -.2, .26, .34, .14, cA, mA); o('box', 0, .04, -.275, .14, .035, .01, cG, 0, 2); o('box', 0, -.05, -.275, .035, .14, .01, cG, 0, 2); },
    hoodie() { o('rbox', 0, .2, -.13, .3, .14, .2, cA); o('rbox', 0, -.2, 0, .4, .16, .26, cS); o('box', 0, .02, -.14, .24, .05, .01, cG, 0, 1.2); o('box', 0, -.06, -.14, .16, .05, .01, cG, 0, 1.2); },
    radio() { o('rbox', 0, 0, -.2, .28, .32, .15, cS); o('rbox', -.06, .05, -.28, .09, .12, .02, DK); o('box', -.06, .05, -.292, .06, .08, .01, cG, 0, 1.2); or('cyl', .1, .4, -.2, -.15 + sin(T * 9) * .05, 0, 0, .018, .6, .018, DK); o('sphere', .1, .7, -.245, .05, .05, .05, cG, 0, sin(T * 7) > .3 ? 3 : .4); },
    belt() { o('rbox', 0, -.27, 0, .37, .08, .27, cA); for (const s of [-1, 1]) o('rbox', s * .17, -.28, .02, .07, .12, .14, cA); },
    tank() { or('cyl', 0, 0, -.22, 0, 0, 1.571, .22, .34, .22, cA, 2); o('box', 0, 0, -.335, .2, .025, .01, cG, 0, 1.6); or('cyl', .12, .25, -.2, .2, 0, 0, .06, .24, .06, DK, 2); g('quad', .12, .42 + sin(T * 12) * .02, -.23, 0, 0, 0, .16, .2, 1, cG, .5, 1); },
    scarf() { S.push().t(0, .27, 0).rx(1.571); R.putM(op, 'torus', S.m, .33, .3, 2.6, cG, A, .35, 0); S.pop(); for (const s of [-1, 1]) { S.push().t(s * .06, .25, -.16).rx(1.15); for (let i = 0; i < 4; i++) { S.rx(-.02 + sin(T * 10 - i * 1.1 + s) * .16); R.putM(op, 'rbox', S.push().t(0, -.08, 0).m, .09 - i * .008, .18, .025, cG, A, .5, 0); S.pop(); S.t(0, -.16, 0); } S.pop(); } },
    katana() { S.push().t(.02, .06, -.19).rz(.75); R.putM(op, 'rbox', S.push().t(0, -.1, 0).m, .05, .66, .04, DK, A, 0, 0); S.pop(); o('box', 0, .24, 0, .12, .03, .08, cG, 0, .8); o('rbox', 0, .35, 0, .045, .2, .045, cA); o('box', 0, -.1, -.025, .012, .6, .01, cG, 0, 2.2); S.pop(); },
    katana2() { S.push().t(-.02, .06, -.17).rz(-.75); o('rbox', 0, -.1, 0, .05, .66, .04, DK); o('box', 0, .24, 0, .12, .03, .08, cG, 0, .8); o('rbox', 0, .35, 0, .045, .2, .045, cA); o('box', 0, -.1, -.025, .012, .6, .01, cV, 0, 2.2); S.pop(); },
    shoulders() { for (const s of [-1, 1]) { or('rbox', s * .27, .2, 0, 0, 0, -s * .25, .2, .15, .27, cA, mA); or('box', s * .3, .285, 0, 0, 0, -s * .25, .14, .015, .2, cG, 0, 1.3); } },
    sode() { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) or('rbox', s * (.29 + i * .025), .2 - i * .085, 0, 0, 0, s * .22, .05, .1, .28 - i * .02, i === 1 ? cG : cA, mA, i === 1 ? .3 : 0); },
    tanks() { for (const s of [-1, 1]) { o('cyl', s * .09, .02, -.21, .15, .36, .15, cA, 2); o('cyl', s * .09, .02, -.21, .155, .12, .155, cG, 0, 1.1 + sin(T * 4 + s) * .4); o('sphere', s * .09, .21, -.21, .15, .1, .15, cA, 2); } or('cyl', .12, .2, .05, 1.1, 0, .4, .035, .36, .035, DK); },
    cape() { S.push().t(0, .24, -.15).rx(-.12); cloth(5, .42, .19, cS, mS === 11 ? 11 : mS === 4 ? 4 : 0, 1.4, 1); S.pop(); for (const s of [-1, 1]) o('sphere', s * .18, .25, -.08, .1, .1, .1, cG, 0, .8); },
    robe() { S.push().t(0, .22, -.13).rx(-.05); cloth(5, .46, .21, cA, mA === 11 ? 9 : 0, 1.2, .9); S.pop(); for (const s of [-1, 1]) { S.push().t(s * .15, -.28, -.02).rx(-.1); cloth(3, .2, .19, cA, mA === 11 ? 9 : 0, 1, 1); S.pop(); } },
    crystals() { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) or('octa', s * (.25 + i * .04), .24 + (i === 1 ? .07 : 0), -.04 + (i - 1) * .1, 0, 0, -s * (.35 + i * .2), .09, .3 - Math.abs(i - 1) * .08, .09, cA, 6, .25); for (let i = 0; i < 3; i++) or('octa', (i - 1) * .1, .06, -.19, -.6, 0, -(i - 1) * .3, .08, .26, .08, cG, 6, .4); },
    coils() { for (const s of [-1, 1]) { o('cyl', s * .1, .06, -.2, .08, .34, .08, DK); for (let i = 0; i < 4; i++) { S.push().t(s * .1, -.04 + i * .075, -.2).rx(1.571); R.putM(op, 'torus', S.m, .14, .14, .9, cA, A, .5 + max(0, sin(T * 14 - i * 1.4)) * 1.8, 0); S.pop(); } o('sphere', s * .1, .27, -.2, .09, .09, .09, cG, 0, 1.6); } g('quad', 0, .27, -.21, 0, 0, 0, .26, .3, 1, cV, 1, 7, 1, Math.floor(T * 14) % 7); },
    boombox() { o('rbox', 0, 0, -.21, .4, .24, .13, cS); for (const s of [-1, 1]) { or('cyl', s * .12, -.01, -.28, 1.571, 0, 0, .15 + .02 * max(0, sin(T * 15)), .03, .15, DK); or('torus', s * .12, -.01, -.29, 0, 0, 0, .16, .16, 1, cA, 0, 1.4); } o('box', 0, .07, -.28, .1, .03, .01, cG, 0, 1.6); },
    ringbelt() { for (let i = 0; i < 2; i++) { S.push().t(0, -.18 + sin(T * 2.4 + i * 3) * .16, 0).rx(1.571); R.putM(ad, 'torus', S.m, .66, .66, .5, i ? cV : cG, A * .75, 1, 0); S.pop(); } },
    embers() { for (let i = 0; i < 5; i++) { const u = (T * .9 + i * .2) % 1; g('quad', sin(i * 2.4) * .2, -.1 + u * .7, -.2 - u * .15, 0, 0, 0, .2 * (1 - u), .28 * (1 - u), 1, i % 2 ? cG : cV, .7, 1); } },
    orbs() { orbit(3, .52, .05, 2.4, (x, y, z) => { o('sphere', x, y, z, .12, .12, .12, cV, 0, 1.2); g('quad', x, y, z, 0, 0, 0, .5, .5, 1, cG, .9, 1); }); },
    jetpack() { o('rbox', 0, .04, -.2, .22, .3, .12, cS, 2); for (const s of [-1, 1]) { o('cyl', s * .13, .0, -.23, .13, .34, .13, cA, 0); o('cone', s * .13, .22, -.23, .13, .1, .13, cG, 0, .3); const f = .22 + sin(T * 31 + s) * .05; g('cone', s * .13, -.17 - f / 2, -.23, 3.14159, 0, 0, .11, f, .11, cG, .9, 0, 1.3); g('quad', s * .13, -.24, -.24, 0, 0, 0, .34, .44, 1, cG, .5, 1); } },
    tails() { for (let j = -1; j < 2; j++) { S.push().t(0, -.32, -.12).ry(j * .5).rx(1.05 - Math.abs(j) * .12); for (let i = 0; i < 5; i++) { S.rx(.17 + sin(T * 6 - i * .8 + j) * .13); const w = [.09, .14, .17, .15, .08][i]; R.putM(op, 'rbox', S.push().t(0, -.08, 0).m, w, .2, w, i > 2 ? cG : cA, A, i > 2 ? .5 : 0, 0); S.pop(); S.t(0, -.16, 0); } S.pop(); } },
    tail() { S.push().t(0, -.3, -.12).rx(1.0); for (let i = 0; i < 7; i++) { S.rx(-.04 + sin(T * 5 - i * .7) * .1); const w = .15 - i * .017; R.putM(op, 'rbox', S.push().t(0, -.07, 0).m, w, .17, w, cA, A, 0, mA); S.pop(); or('cone', 0, -.07, .5 * w + .02, 1.571, 0, 0, .05, .08, .05, cG, 0, 1); S.t(0, -.14, 0); } o('octa', 0, -.05, 0, .16, .2, .04, cG, 0, 1); S.pop(); },
    gyro() { for (let i = 0; i < 3; i++) { S.push().rx(T * (.9 + i * .4) + i).ry(T * .7 + i * 2); R.putM(ad, 'torus', S.m, .85 + i * .16, .85 + i * .16, .35, i === 1 ? cA : cG, A * .7, 1, 0); S.pop(); } },
    wingsS() { wing(5, .55, cA, cG, false, sin(T * 7) * .15); },
    wingsL() { wing(7, .95, W3, cG, false, sin(T * 4) * .13); g('quad', 0, .15, -.3, 0, 0, 0, 1.7, 1.3, 1, cG, .22, 1); },
    wingsFire() { wing(8, 1.05, cV, cA, true, sin(T * 6) * .18); g('quad', 0, .2, -.3, 0, 0, 0, 1.8, 1.4, 1, cA, .35, 1); },
    club() { S.push().t(.03, .02, -.23).rz(.65); o('cyl', 0, -.25, 0, .05, .4, .05, cS); o('cyl', 0, .18, 0, .14, .5, .14, DK, 2); for (let i = 0; i < 9; i++) { const a = i * 2.1; or('cone', cos(a) * .08, .0 + i * .045, sin(a) * .08, sin(a) * 1.5, 0, -cos(a) * 1.5, .05, .07, .05, cG, 0, 1.2); } S.pop(); },
    planets() { S.push().t(0, .1, 0).rx(.25).rz(.2); orbit(4, .6, 0, 1.3, (x, y, z, i) => { const s = [.15, .1, .13, .08][i], c = [[1, .6, .3], [.4, .8, 1], [.8, .5, 1], [1, .9, .7]][i]; o('sphere', x, 0, z, s, s, s, c, 0, .35); if (i === 0) g('torus', x, 0, z, 1.3, 0, 0, .28, .28, .4, cG, .9); }); S.push().rx(1.571); R.putM(ad, 'torus', S.m, 1.2, 1.2, .12, cG, A * .35, 1, 0); S.pop().pop(); },
    tendrils() { for (let j = 0; j < 5; j++) { S.push().t((j - 2) * .08, .1 - Math.abs(j - 2) * .05, -.15).ry(-(j - 2) * .35).rx(1.7 + sin(T * 2 + j) * .3); for (let i = 0; i < 5; i++) { S.rx(sin(T * 4 - i + j * 1.7) * .35); const w = .07 - i * .011; R.putM(op, 'rbox', S.push().t(0, -.07, 0).m, w, .16, w, cS, A, i === 4 ? 2 : .1, i === 4 ? 0 : 11); S.pop(); S.t(0, -.14, 0); } o('sphere', 0, 0, 0, .05, .05, .05, cG, 0, 2.5); S.pop(); } },
    cannons() { for (const s of [-1, 1]) { o('rbox', s * .2, .33, -.12, .16, .14, .26, cS, 2); or('cyl', s * .2, .37, .12, 1.571, 0, 0, .1, .4, .1, cA, 2); or('cyl', s * .2, .37, .33, 1.571, 0, 0, .07, .03, .07, cG, 0, 1.6 + sin(T * 5) * .8); o('box', s * .2, .33, -.255, .08, .08, .01, cG, 0, 1.6); } },
    halo() { S.push().t(0, .36, -.28); R.putM(ad, 'torus', S.push().rz(T * .4).m, .95, .95, .5, cG, A, 1.2, 0); S.pop(); for (let i = 0; i < 12; i++) { S.push().rz(T * .4 + i / 12 * 6.283).t(0, .55, 0); R.putM(ad, 'octa', S.m, .035, i % 3 ? .1 : .22, .035, cG, A, 1.1, 0); S.pop(); } S.pop(); g('quad', 0, .36, -.3, 0, 0, 0, 1.5, 1.5, 1, cG, .28, 1); },
    geometry() { orbit(5, .72, .1, .8, (x, y, z, i) => { S.push().t(x, y + (i % 2) * .22, z).ry(T * 2 + i).rx(T + i); R.putM(op, i % 2 ? 'octa' : 'box', S.m, .1, i % 2 ? .16 : .1, .1, i % 2 ? cG : cA, A, i % 2 ? 1.2 : .1, i % 2 ? 0 : 7); S.pop(); }); }
  };
  Ru.hue = h => { h = ((h % 1) + 1) % 1; return [0, 2 / 3, 1 / 3].map(k => N.clamp(Math.abs(((h + k) % 1) * 6 - 3) - 1, 0, 1) * .8 + .2); };

  /* pose: {x,y,z,yaw,lean,phase,speed,air,vy,slide,t,alpha,death,idle,scale} */
  Ru.draw = (sk, P) => {
    R = N.R; op = P.op || R.op; ad = P.ad || R.ad; S = S || new R.Stack(); K = sk; T = P.t; A = P.alpha === undefined ? 1 : P.alpha; mS = sk.m[0]; mA = sk.m[1]; [cS, cA, cG, cV] = sk.c.map(N.rgb);
    if (mS === 0) cS = cS.map(v => v * 1.15 + .015);
    if (sk.id === 'legend') cG = Ru.hue(T * .15 + .1);
    const ph = P.phase, run = P.idle ? 0 : 1, sl = P.slide || 0, air = P.air || 0, idle = P.idle ? 1 : 0, s1 = sin(ph), bob = Math.abs(cos(ph)) * .06 * run * (1 - air) * (1 - sl), up = air * N.clamp((P.vy || 0) / 12, -1, 1);
    S.id().t(P.x, P.y, P.z); if (P.scale) S.sc(P.scale); if (P.yaw) S.ry(P.yaw); S.rz(-(P.lean || 0) * .3);
    if (P.death) { S.t(0, .55 * P.death, 0).rx(-P.death * 1.45).rz(P.death * .4).t(0, -.25 * P.death, 0); }
    // karlica
    const hip = N.lerp(.93 + bob + sin(T * 2.2) * .008 * idle, .34, sl); S.t(0, hip, N.lerp(0, .1, sl)).rx(N.lerp(.2 * run + (P.boost || 0) * .22 - up * .12, -1.02, sl)).ry(s1 * .13 * run * (1 - sl) + (P.lean || 0) * .25);
    o('rbox', 0, 0, 0, .29, .2, .2, cS, mS); o('box', 0, .07, -.095, .22, .03, .02, cG, 0, 1.2);
    // noge
    for (const s of [-1, 1]) {
      const f = s1 * s; let th = -f * .98 * run + idle * .02, kn = max(0, .35 + cos(ph + (s > 0 ? 0 : 3.1416)) * 1.05) * run + .15 + idle * -.1;
      if (air) { th = N.lerp(th, s > 0 ? -1.25 + up * .3 : .35, air); kn = N.lerp(kn, s > 0 ? 1.5 : 1.0, air); }
      if (sl) { th = N.lerp(th, s > 0 ? -.52 : -.2, sl); kn = N.lerp(kn, s > 0 ? .02 : 1.1, sl); }
      S.push().t(s * .095, -.06, 0).rx(th); o('rbox', 0, -.2, 0, .155, .44, .17, cS, mS); o('rbox', s * .02, -.2, .045, .13, .26, .12, cA, mA);
      S.t(0, -.41, 0); o('sphere', 0, 0, .03, .15, .15, .15, cA, mA); S.rx(kn); o('rbox', 0, -.2, 0, .13, .42, .14, cA, mA); o('box', 0, -.18, -.073, .035, .24, .012, cG, 0, 1.5);
      S.t(0, -.42, .04).rx(sl ? -.2 : N.clamp(-th * .35 - kn * .2, -.6, .5)); o('rbox', 0, 0, .02, .145, .11, .3, cS, mS); o('box', 0, -.055, .02, .13, .025, .28, cG, 0, 1.7); S.pop();
    }
    // trup
    S.t(0, .1, 0).ry(-s1 * .26 * run * (1 - sl)).rx(idle * sin(T * 2.2) * .012); o('rbox', 0, .1, 0, .28, .26, .19, cS, mS); S.t(0, .32, 0); o('rbox', 0, 0, 0, .4, .34, .26, cA, mA); o('rbox', 0, .1, 0, .43, .13, .24, cA, mA);
    if (!sk.parts.some(p => ['pack', 'hoodie', 'radio', 'tank', 'tanks', 'jetpack', 'boombox', 'cape', 'robe'].includes(p))) { o('box', 0, .02, -.134, .03, .26, .012, cG, 0, lit); o('box', 0, .1, -.13, .24, .025, .012, cG, 0, lit); }
    o('octa', 0, .03, .135, .1, .1, .04, cG, 0, 1.8);
    // ruke
    for (const s of [-1, 1]) {
      const f = -s1 * s; let sh = -f * .95 * run, el = -(1.35 + f * .25) * run - .12 - idle * .15, sp = .14;
      if (air) { sh = N.lerp(sh, s > 0 ? .5 : -1.5, air); el = N.lerp(el, -.8, air); sp = N.lerp(sp, .75, air); }
      if (sl) { sh = N.lerp(sh, s > 0 ? .9 : -.4, sl); el = N.lerp(el, -.5, sl); sp = N.lerp(sp, .6, sl); }
      S.push().t(s * .245, .11, 0).rz(s * sp).rx(sh); o('sphere', 0, 0, 0, .17, .17, .18, cA, mA); o('rbox', 0, -.15, 0, .115, .3, .125, cS, mS); S.t(0, -.29, 0).rx(el); o('rbox', 0, -.12, 0, .11, .27, .12, cA, mA); o('box', s * .056, -.12, 0, .012, .18, .035, cG, 0, 1.5); o('rbox', 0, -.29, 0, .1, .1, .11, cS, mS); S.pop();
    }
    for (const p of sk.parts) PART[p]();
    // glava ostaje mirnija od trupa
    S.t(0, .27, .01).rx(-.12 * run + sl * .75).ry(s1 * .12 * run + (P.look || 0)); o('cyl', 0, -.05, 0, .12, .12, .12, cS, mS); S.t(0, .16, .02).sc(1.06); HEAD[sk.head]();
  };
  Ru.parts = PART; Ru.heads = HEAD;
})(window.NR);
