'use strict';
const test = require('node:test'), assert = require('node:assert'), Q = require('../src/quick.js'), L = require('../src/logic.js');
function lcg(seed) { let x = seed >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }
test('every question is well formed and its answer follows the logic engine gate tables', () => {
  const rnd = lcg(7), seen = new Set();
  for (let i = 0; i < 4000; i++) {
    const level = 1 + i % 4, q = Q.question(level, rnd), out = [];
    q.gates.forEach((g, k) => {
      const a = g.from.map(r => { if (r[0] === 'i') { assert.ok(+r.slice(1) < q.inputs.length); return q.inputs[+r.slice(1)]; } assert.ok(+r.slice(1) < k); return out[+r.slice(1)]; });
      assert.strictEqual(a.length, g.type === 'NOT' ? 1 : 2); seen.add(g.type);
      const [x, y] = a, ref = { NOT: 1 - x, AND: x && y, OR: x || y, NAND: 1 - (x && y), NOR: 1 - (x || y), XOR: x ^ y, XNOR: 1 - (x ^ y) };
      out.push(ref[g.type]); assert.ok(L.GATES[g.type], g.type);
    });
    assert.strictEqual(q.answer, out[out.length - 1]);
    q.inputs.forEach((v, j) => assert.ok(q.gates.some(g => g.from.includes('i' + j)), 'every input is wired'));
  }
  assert.strictEqual(seen.size, 7);
});
test('scoring: points grow with the level, a wrong answer costs time and the streak, the clock ends the run', () => {
  const rnd = lcg(3), s = Q.start(rnd);
  for (let i = 0; i < 16; i++) Q.answer(s, s.q.answer, rnd);
  assert.strictEqual(s.score, 4 * 1 + 4 * 2 + 4 * 3 + 4 * 4); assert.strictEqual(s.q.level, 4);
  Q.answer(s, 1 - s.q.answer, rnd);
  assert.deepStrictEqual([s.streak, s.q.level, s.left, s.score], [0, 1, Q.TIME - Q.PENALTY, 40]);
  Q.tick(s, 999999); assert.ok(s.over); Q.answer(s, s.q.answer, rnd); assert.strictEqual(s.score, 40);
  assert.deepStrictEqual([14, 15, 45, 90].map(Q.stars), [0, 1, 2, 3]);
});
