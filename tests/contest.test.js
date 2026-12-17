'use strict';
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/contest.js'), CPU = require('../src/cpu.js');
const lean = CPU.PRESETS.classic8;

for (const p of K.PROBLEMS) {
  test('contest ' + p.id + ': the reference solution scores full marks on Classic-8', () => {
    const r = K.judge(p, lean, K.REF[p.id]);
    assert.strictEqual(r.stage, 'run', JSON.stringify(r.errors));
    assert.ok(r.ok, JSON.stringify(r.subtasks) + JSON.stringify(r.samples.filter((s) => s.verdict !== 'AC')));
    assert.strictEqual(r.score, p.maxPoints);
    assert.ok(r.samples.every((s) => s.verdict === 'AC'));
  });
  test('contest ' + p.id + ': hidden tests are deterministic and non-trivial', () => {
    const n = p.subtasks.reduce((a, s) => a + s.tests.length, 0);
    assert.ok(n >= 12, 'tests: ' + n);
    assert.strictEqual(p.maxPoints, 100);
    for (const s of p.subtasks) for (const t of s.tests) assert.ok(t.expectOut.length === 1 && t.expectOut[0] >= 0 && t.expectOut[0] <= 255);
  });
}

test('partial credit: a program that only handles small inputs earns only the first subtasks', () => {
  const p = K.PROBLEMS.find((x) => x.id === 'P1');
  const r = K.judge(p, lean, '  IN R0\n  OUT R0\n  HLT\n'); // right for N <= 9 only
  assert.deepStrictEqual(r.subtasks.map((s) => s.got), [20, 0, 0]);
  assert.strictEqual(r.score, 20); assert.strictEqual(r.subtasks[1].verdict, 'WA');
});

test('verdicts: runtime error and time limit are reported per subtask', () => {
  const p = K.PROBLEMS.find((x) => x.id === 'P2');
  assert.strictEqual(K.judge(p, lean, '  IN R0\n  IN R1\n  HLT\n').subtasks[0].verdict, 'RTE'); // reads past the input
  assert.strictEqual(K.judge(p, lean, 'loop:\n  JMP loop\n').subtasks[0].verdict, 'TLE');
});

test('the problems run on the player’s own CPU: a 4-bit CPU is rejected where 8 bits are needed', () => {
  const p = K.PROBLEMS.find((x) => x.id === 'P1');
  const r = K.judge(p, CPU.PRESETS.nano4, K.REF.P1);
  assert.strictEqual(r.stage, 'design'); assert.strictEqual(r.errors[0].code, 'minbits');
});

test('a different CPU design changes cost and speed but not correctness', () => {
  const p = K.PROBLEMS.find((x) => x.id === 'P3');
  const single = Object.assign({}, lean, { micro: 'single' });
  const a = K.judge(p, lean, K.REF.P3), b = K.judge(p, single, K.REF.P3);
  assert.ok(a.ok && b.ok);
  assert.ok(b.cycles < a.cycles, 'single-cycle must need fewer cycles');
  assert.notStrictEqual(a.cost.gates, b.cost.gates);
});

test('assembly errors are reported, and hidden test data never leaks into results', () => {
  const p = K.PROBLEMS.find((x) => x.id === 'P4');
  assert.strictEqual(K.judge(p, lean, '  NOPE\n').stage, 'asm');
  const r = K.judge(p, lean, '  HLT\n');
  assert.ok(!JSON.stringify(r.subtasks).includes('expectOut') && !JSON.stringify(r.subtasks).includes('input'));
});

test('the archive only links to https pages and every "trains" id exists', () => {
  const ids = new Set(K.PROBLEMS.map((p) => p.id).concat(require('../src/challenges.js').LIST.map((c) => c.id)));
  for (const a of K.ARCHIVE) { a.links.forEach((l) => assert.ok(/^https:\/\//.test(l.url))); a.trains.forEach((t) => assert.ok(ids.has(t), t)); }
});

test('R1.3 share code round trip, typo detection, records', () => {
  const K = require('../src/contest.js'), CPU = require('../src/cpu.js');
  const p = K.PROBLEMS[0], r = K.judge(p, CPU.PRESETS.classic8, K.REF[p.id].classic8 || K.REF[p.id]);
  assert.strictEqual(r.ok, true);
  const code = K.makeCode(p.id, r), q = K.parseCode(code);
  assert.ok(q.ok); assert.deepStrictEqual(q.rec, { id: p.id, score: r.score, cycles: r.cycles, size: r.size, gates: r.cost.gates });
  assert.strictEqual(K.parseCode(code.replace(/-(\w+)-(\w\w)$/, (m, a, b) => '-' + a + 'x-' + b)).ok, false);
  assert.strictEqual(K.parseCode('hello').error, 'format');
  assert.strictEqual(K.parseCode(code.replace('CF1-' + p.id, 'CF1-Z99')).ok, false);
  const u = K.updateRecord(null, p, r); assert.deepStrictEqual(u.beat, ['score']); assert.strictEqual(u.store.cyc, r.cycles);
  const worse = Object.assign({}, r, { cycles: r.cycles + 5, size: r.size - 1 }), u2 = K.updateRecord(u.store, p, worse);
  assert.deepStrictEqual(u2.beat, ['size']); assert.strictEqual(u2.store.cyc, r.cycles);
  const cmp = K.compareRec(u2.store, q.rec, p); assert.ok(cmp.fullBoth); assert.strictEqual(cmp.rows[0].delta, 0);
});
