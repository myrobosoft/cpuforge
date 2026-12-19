'use strict';
// The C and Python compilers are fuzz-tested against JS oracles written by us. These tests check those ORACLES against the real thing:
// the same random programs are compiled by gcc / run by CPython and must give identical results. Skipped when gcc or python3 is missing.
const test = require('node:test'), assert = require('node:assert');
const H = require('./realcheck/harness.js');
const MODES = [['few variables', false, 1], ['many variables', true, 2]];
MODES.forEach(([name, many, k]) => {
  test('real gcc agrees with the C oracle: ' + name, { skip: !H.have('gcc') && 'gcc not installed' }, () => {
    const r = H.runGcc(60, 910 + k, many);
    assert.strictEqual(r.bad, 0, r.msgs.slice(0, 2).join('\n---\n')); assert.ok(r.tested > 150, 'enough runs: ' + r.tested);
  });
  test('real CPython agrees with the Python oracle: ' + name, { skip: !H.have('python3') && 'python3 not installed' }, () => {
    const r = H.runPython(60, 920 + k, many);
    assert.strictEqual(r.bad, 0, r.msgs.slice(0, 2).join('\n---\n')); assert.ok(r.tested > 150, 'enough runs: ' + r.tested);
  });
});
