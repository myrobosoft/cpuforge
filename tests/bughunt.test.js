'use strict';
const test = require('node:test'), assert = require('node:assert'), B = require('../src/bughunt.js');
test('every planted mistake really breaks the program, and undoing it earns three stars', () => {
  for (const b of B.BUGS) {
    const good = B.clean(b), bad = B.broken(b);
    assert.notStrictEqual(bad, good, b.id + ' swap applied');
    assert.strictEqual(B.judge(b, bad).solved, false, b.id + ' broken program must fail');
    const r = B.judge(b, good);
    assert.deepStrictEqual([r.solved, r.stars], [true, 3], b.id + ' fixed: ' + JSON.stringify({ changed: r.changed, res: r.res }).slice(0, 300));
  }
});
test('rewriting much of the program earns fewer stars', () => {
  const b = B.BUGS[0];
  assert.strictEqual(B.judge(b, 'M0 = I0\nM1 = I1\nM2 = I0\nM3 = I1\nM4 = I0\nQ0 = (I0 | Q0) & !I1\n').stars, 1);
  assert.strictEqual(B.changed('a\nb\nc', 'a\nc'), 1);
  assert.strictEqual(B.changed('a\nb', 'b\na'), 1);
});
