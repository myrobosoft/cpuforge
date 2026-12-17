'use strict';
const test = require('node:test'), assert = require('node:assert'), C = require('../src/custom.js'), K = require('../src/contest.js'), CPU = require('../src/cpu.js');
const REF = '  IN R0\n  SHL R0\n  OUT R0\n  HLT\n';   // doubles (8-bit)
const TESTS = '#sample\n3\n10 > 20\n#sub 40 small\n0\n1\n5\n#sub 60 big ; hidden\n100\n127\n';
const draft = { title: 'Double it', statement: 'Print 2·N. فارسی هم کار می‌کند.', bits: 8, tests: TESTS, ref: REF };
test('fill expected outputs from the reference, then judge on the player CPU', () => {
  const f = C.fillExpected(TESTS, 8, REF); assert.ok(f.ok, JSON.stringify(f.errors)); assert.match(f.text, /^3 > 6$/m); assert.match(f.text, /^127 > 254$/m);
  const r = C.toProblem({ ...draft, tests: f.text }, 'U1'); assert.ok(r.ok, JSON.stringify(r.errors));
  assert.strictEqual(K.judge(r.problem, CPU.PRESETS.classic8, REF).score, 100);
  assert.ok(K.judge(r.problem, CPU.PRESETS.classic8, '  IN R0\n  OUT R0\n  HLT\n').score < 100);
});
test('reference disagreeing with a written expectation is reported', () => {
  const f = C.fillExpected('#sample\n3 > 7\n#sub 100 all\n1\n', 8, REF); assert.ok(!f.ok); assert.ok(f.errors.some(e => e.code === 'refdiff'));
});
test('format errors carry line numbers', () => {
  const p = C.parseTests('#sample\n300 > 1\nfoo\n#sub 30 x\n1 > 2\n', 8); assert.ok(!p.ok);
  assert.ok(p.errors.some(e => e.code === 'number' && e.line === 2)); assert.ok(p.errors.some(e => e.code === 'number' && e.line === 3)); assert.ok(p.errors.some(e => e.code === 'total100'));
  assert.ok(C.parseTests('5 > 1', 8).errors.some(e => e.code === 'nosection'));
});
test('share code round trip including unicode; typos and junk rejected', () => {
  const f = C.fillExpected(TESTS, 8, REF), d = { ...draft, tests: f.text }, code = C.encode(d), q = C.decode(code);
  assert.ok(q.ok, JSON.stringify(q)); assert.strictEqual(q.draft.statement, d.statement); assert.strictEqual(q.problem.maxPoints, 100);
  assert.strictEqual(q.problem.subtasks.length, 2); assert.strictEqual(q.problem.subtasks[1].tests.length, 2);
  assert.strictEqual(K.judge(q.problem, CPU.PRESETS.classic8, REF).score, 100);
  const typo = code.slice(0, 20) + (code[20] === 'A' ? 'B' : 'A') + code.slice(21); assert.strictEqual(C.decode(typo).ok, false);
  assert.strictEqual(C.decode('hello').error, 'format'); assert.strictEqual(C.decode('CFP1.!!.zz').error, 'format');
  const incomplete = C.encode({ ...draft, tests: TESTS }); assert.strictEqual(C.decode(incomplete).ok, false);   // expected outputs missing → invalid problem
});
test('a hostile reference (infinite loop) does not hang the editor', () => {
  const f = C.fillExpected('#sample\n1\n#sub 100 a\n2\n', 8, 'l:\n  JMP l\n'); assert.ok(!f.ok); assert.ok(f.errors.some(e => e.code === 'refrun'));
  assert.ok(C.fillExpected('#sample\n1\n#sub 100 a\n2\n', 8, 'nonsense here').errors.some(e => e.code === 'refasm'));
});

test('R3.2 packs: sample pack imports and every problem is solvable by its reference; tampering and junk rejected', () => {
  const txt = C.samplePack(), r = C.packImport(txt); assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(r.items.length, 3); assert.strictEqual(r.skipped.length, 0); assert.strictEqual(r.title, 'Starter pack');
  C.SAMPLE.forEach((s, i) => assert.strictEqual(K.judge(r.items[i].problem, CPU.PRESETS.classic8, s.ref).score, 100, s.title));
  assert.strictEqual(C.packImport(txt.replace('Larger', 'Smaller')).error, 'check'); assert.strictEqual(C.packImport('nope').error, 'format'); assert.strictEqual(C.packImport('{"format":"other"}').error, 'format');
  const mixed = C.packExport([{ title: 'ok', statement: 's', bits: 8, tests: '#sample\n1 > 2\n#sub 100 a\n2 > 4\n' }, { title: '', statement: 's', bits: 8, tests: 'junk' }], { title: 'T' }), m = C.packImport(mixed);
  assert.ok(m.ok); assert.strictEqual(m.items.length, 1); assert.strictEqual(m.skipped.length, 1); assert.strictEqual(m.skipped[0].index, 2);
  assert.strictEqual(C.packImport(C.packExport([], { title: 'x' })).error, 'count');
  assert.strictEqual(C.packImport('x'.repeat(300000)).error, 'size');
});
