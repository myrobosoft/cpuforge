'use strict';
// The save sanitiser lives in ui_core.js (needs a DOM). Load it in a tiny fake window and check the contract.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
function boot(stored) {
  const store = { 'cpuforge.v1': stored };
  const win = { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } } };
  const doc = { createElement: () => ({ style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} }), addEventListener() {}, documentElement: { style: {} }, body: {} };
  const code = fs.readFileSync(path.join(__dirname, '../src/ui_core.js'), 'utf8');
  const fn = new Function('window', 'document', 'navigator', 'localStorage', 'performance', code + '\nreturn window.App;');
  try { return fn(win, doc, { language: 'en' }, win.localStorage, { now: () => 0 }) || win.App; } catch (e) { return { error: e }; }
}
test('sanitizeSave keeps the type of every default', () => {
  const App = boot(null); assert.ok(!App.error, 'ui_core.js must load in the fake window');
  const S = App.sanitizeSave;
  const bad = [{ logic: null }, { logic: 'x' }, { cpu: 5 }, { cpu: [1] }, { blocks: 'b' }, { chal: 1 }, { cfg: 'x' }, { arcade: 3 }, { lang: '<b>' }, { zoom: 'a' }, { unlockAll: 'yes' }, 7, null, 'str', [1, 2]];
  for (const b of bad) {
    const s = S(b);
    assert.ok(s.logic && typeof s.logic === 'object' && !Array.isArray(s.logic), JSON.stringify(b));
    assert.ok(s.cpu && typeof s.cpu === 'object' && !Array.isArray(s.cpu), JSON.stringify(b));
    assert.ok(s.cfg === null || (typeof s.cfg === 'object' && !Array.isArray(s.cfg)));
    assert.ok(s.lang === 'fa' || s.lang === 'en');
    assert.strictEqual(typeof s.zoom, 'number'); assert.strictEqual(typeof s.unlockAll, 'boolean');
  }
});
test('sanitizeSave does not pollute prototypes and keeps good data', () => {
  const App = boot(null); assert.ok(!App.error, 'ui_core.js must load in the fake window');
  const s = App.sanitizeSave(JSON.parse('{"__proto__":{"polluted":1},"logic":{"L1":{"stars":3}},"lang":"en"}'));
  assert.strictEqual(({}).polluted, undefined); assert.strictEqual(s.polluted, undefined);
  assert.deepStrictEqual(s.logic, { L1: { stars: 3 } }); assert.strictEqual(s.lang, 'en');
});
