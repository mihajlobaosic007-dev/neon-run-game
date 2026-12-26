// Učitava module igre u Node bez pregledača (samo logika)
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function load(files, store = {}) {
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const c = { console, localStorage: ls, Math, Date, JSON }; c.window = c; c.globalThis = c;
  vm.createContext(c);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), c, { filename: f + '.js' });
  c.NR._store = store; return c.NR;
};
