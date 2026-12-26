// Lažni telefon: ISTI kod igre (js/net.js, js/live.js, js/game.js) + pravi Socket.IO klijent + robot koji igra
const fs = require('fs'), path = require('path'), { instance } = require('../src/sim'), mkBot = require('./bot'), { io } = require('socket.io-client'), JS = path.join(__dirname, '..', '..', 'js');
const src = ['net', 'live'].map(f => fs.readFileSync(path.join(JS, f + '.js'), 'utf8')).join('\n;\n'), wire = new Function('window', 'document', 'location', src);
exports.sleep = ms => new Promise(r => setTimeout(r, ms));
exports.until = async (f, ms = 8000, what = '') => { const t = Date.now(); for (;;) { const v = f(); if (v) return v; if (Date.now() - t > ms) throw new Error('isteklo čekanje: ' + (what || f)); await exports.sleep(15); } };
exports.Client = class {
  constructor(port, uid, o = {}) {
    const N = this.N = instance(); this.uid = uid; N.CONFIG = { serverUrl: `http://127.0.0.1:${port}`, firebaseApiKey: 'x' }; N.Auth = { token: async () => o.token || 'dev:' + uid }; N.Save.data.name = o.name || uid; if (o.loadout) N.Save.data.mp = o.loadout; wire({ NR: N, io }, {}, undefined); N.Live.bind(); this.ev = []; const em = N.emit; N.emit = (e, a, b) => { if (/^(net:(?!s$|ping)|live:)/.test(e)) this.ev.push([e, a]); em(e, a, b); };
    this.G = N.Game; this.L = N.Live; this.bot = mkBot(N); this.skill = o.skill === undefined ? 1 : o.skill; this.auto = o.auto !== false; this.freeze = false; this.k = 0; N.on('live:found', () => { if (this.auto) N.Net.req('m:ready').catch(() => {}); });
    this.tm = setInterval(() => { if (this.freeze || !this.L.on) return; const G = this.G; if (this.L.st === 'play' && G.state === 'run') { if (this.skill > Math.random()) this.bot.step(); if (o.cast && this.k++ % 60 === 30) { G.input(6); G.input(7); } } G.update(.016); }, 16);
  }
  connect() { return this.N.Net.connect(); } req(e, d) { return this.N.Net.req(e, d); }
  async fails(e, d) { try { await this.req(e, d); return ''; } catch (x) { return x.code; } }
  got(e) { return this.ev.filter(q => q[0] === e).map(q => q[1]); } last(e) { const l = this.got(e); return l[l.length - 1]; }
  end(ms = 60000) { return exports.until(() => this.last('live:end'), ms, this.uid + ' kraj meča'); }
  close() { clearInterval(this.tm); this.N.Net.close(); }
};
