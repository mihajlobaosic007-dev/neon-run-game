// Igrač-robot koji šalje iste komande kao čovek (preko G.input), za testove i opterećenje
const NRBot = require('../../tests/botplan'); const make = NRBot.default || NRBot;
module.exports = N => { const G = N.Game, W = Object.create(G); W.move = d => G.input(d < 0 ? 1 : 2); W.jump = () => G.input(3); W.slide = () => G.input(4); W.dash = () => G.input(5); const V = Object.create(N); V.Game = W; return make(V); };
