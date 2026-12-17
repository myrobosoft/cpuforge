'use strict';
const test = require('node:test');
const assert = require('node:assert');
const C = require('../src/challenges.js');
const by = (id) => C.LIST.find((c) => c.id === id);

for (const ch of C.LIST.filter((c) => c.kind === 'attack')) {
  test('attack ' + ch.id + ': the reference input wins', () => {
    const r = C.probe(ch, ch.solution);
    assert.ok(r.ok, JSON.stringify(r.errors));
    assert.ok(r.pass, 'out=' + r.out);
  });
  test('attack ' + ch.id + ': a wrong input does not win', () => {
    const bad = ch.solution.map((v) => (v + 1) & 255); if (ch.id === 'X4') bad[0] = 2;
    const r = C.probe(ch, bad);
    assert.ok(!r.pass, 'wrong input must fail');
  });
}

test('X3 leaks the secret through cycle counts (and only prefix length matters)', () => {
  const x3 = by('X3'), cyc = (d) => C.probe(x3, d).cycles;
  assert.ok(cyc([4, 0, 0]) > cyc([0, 0, 0]));
  assert.ok(cyc([4, 7, 0]) > cyc([4, 0, 0]));
  assert.ok(cyc([4, 7, 2]) > cyc([4, 7, 0]));
  assert.strictEqual(cyc([1, 5, 5]), cyc([2, 9, 9]));
  // the 30-guess attack really recovers the PIN
  const pin = [];
  for (let pos = 0; pos < 3; pos++) {
    let best = -1, bc = -1;
    for (let d = 0; d < 10; d++) { const g = pin.concat([d], [0, 0]).slice(0, 3); const c = cyc(g); if (c > bc) { bc = c; best = d; } }
    pin.push(best);
  }
  assert.deepStrictEqual(pin, [4, 7, 2]);
});

for (const id of ['X5', 'X6']) {
  const ch = by(id);
  test('defence ' + id + ': the reference fix passes, the vulnerable starter does not', () => {
    const good = C.judgeDefend(ch, ch.solution);
    assert.ok(good.ok, JSON.stringify(good.tests.filter((t) => !t.pass)) + ' equal=' + good.cyclesEqual);
    const start = C.judgeDefend(ch, ch.source);
    assert.ok(!start.ok);
  });
}

test('X5 starter is functionally right but fails only on timing', () => {
  const r = C.judgeDefend(by('X5'), by('X5').source);
  assert.ok(r.tests.every((t) => t.pass)); assert.strictEqual(r.cyclesEqual, false);
});

test('X6: the attack from X4 fails against the fixed program, and a reject-style fix also passes', () => {
  assert.deepStrictEqual(C.runOnce(C.FIX.X6, [5, 1, 1, 1, 1, 1]).out, [0]);
  const reject = C.SRC.X4.replace('  IN R0              ; how many words to copy\n', '  IN R0\n  CMPI R0, 5\n  JC ok\n  LDI R4, 0\n  OUT R4\n  HLT\nok:\n');
  assert.ok(C.judgeDefend(by('X6'), reject).tests.filter((t) => t.input[0] > 4).every((t) => t.out[0] === 0));
});

test('assembly errors are reported, not thrown', () => {
  const r = C.judgeDefend(by('X6'), '  BOGUS R1\n');
  assert.strictEqual(r.stage, 'asm'); assert.ok(r.errors.length);
});
