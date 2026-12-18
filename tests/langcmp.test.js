'use strict';
const test = require('node:test'), assert = require('node:assert');
const L = require('../src/langcmp.js'), MC = require('../src/machines.js'), M = { Machines: MC, Cc: require('../src/cc.js'), Py: require('../src/py.js') };

test('LangCmp: every task, both chips: the assembly, C and Python references are all correct and measured by the same tests', () => {
  ['avr', 'arm'].forEach(arch => MC.TASKS.forEach(t => {
    const rows = L.compare(t, arch, M); assert.deepStrictEqual(rows.map(r => r.lang), ['asm', 'c', 'py']);
    rows.forEach(r => { assert.ok(r.ok && r.correct, arch + t.id + r.lang + ' ' + r.error); assert.ok(r.bytes > 0 && r.cycles > 0 && r.lines > 0); assert.ok(r.stars >= 1); });
    assert.strictEqual(rows[0].asm, null, 'the assembly row has no generated assembly'); assert.ok(rows[1].asm && rows[2].asm);
  }));
});
test('LangCmp: the numbers equal what the judge says for the same program', () => {
  const t = MC.TASKS[0], rows = L.compare(t, 'avr', M), j = MC.judge('avr', t, M.Cc.compile(M.Cc.REF_C.M1, 'avr').asm);
  assert.strictEqual(rows[1].bytes, j.bytes); assert.strictEqual(rows[1].cycles, j.worst);
});
test('LangCmp: counts code lines only (no blanks, no whole-line comments, no lone braces)', () => {
  assert.strictEqual(L.countLines('; c\n\nldi r16, 1\n  ; x\nsleep\n', 'asm'), 2);
  assert.strictEqual(L.countLines('// c\nvoid main() {\n\n  x = 1; // note\n}\n', 'c'), 2);
  assert.strictEqual(L.countLines('# c\nx = 1\n\nwrite(x)  # note\n', 'py'), 2);
});
test('LangCmp: insight shows the cost of convenience, and the lesson of task 5 (the assembly uses the chip\'s mul)', () => {
  const i1 = L.insight(L.compare(MC.TASKS[0], 'arm', M)); assert.ok(i1.c.bytes > 1 && i1.c.cycles > 1, 'C costs more on the ARM: ' + JSON.stringify(i1.c));
  const rows5 = L.compare(MC.TASKS.filter(t => t.id === 'M5')[0], 'avr', M), a = rows5[0], c = rows5[1];
  assert.ok(a.lines < c.lines && a.cycles * 10 < c.cycles, 'AVR M5: assembly is shorter and >10x faster (hardware mul)');
  // every ratio reads the same way: "<language> / assembly"
  const r1 = L.compare(MC.TASKS[0], 'avr', M), i2 = L.insight(r1), A = r1[0], Cc = r1[1];
  assert.strictEqual(i2.c.lines, Math.round(Cc.lines / A.lines * 100) / 100); assert.strictEqual(i2.c.bytes, Math.round(Cc.bytes / A.bytes * 100) / 100); assert.strictEqual(i2.c.cycles, Math.round(Cc.cycles / A.cycles * 100) / 100);
  const bad = L.compare(MC.TASKS[0], 'avr', M); bad[0].correct = false; assert.strictEqual(L.insight(bad).c, null);
});
test('LangCmp: "mine" works for all three languages, flags wrong programs and reports compile errors with a line', () => {
  const t = MC.TASKS[0];
  ['avr', 'arm'].forEach(arch => {
    const asm = L.mine(t.ref[arch], 'asm', t, arch, M), c = L.mine(M.Cc.REF_C.M1, 'c', t, arch, M), p = L.mine(M.Py.REF_PY.M1, 'py', t, arch, M);
    [asm, c, p].forEach(r => { assert.ok(r.ok && r.correct && r.mine, arch + r.lang); });
    const wrong = L.mine('x = read()\nwrite(x)\n', 'py', t, arch, M); assert.ok(wrong.ok && !wrong.correct, 'a wrong program runs but is not correct');
    const err = L.mine('x = 1 / 2\n', 'py', t, arch, M); assert.ok(!err.ok && err.error && err.errorLine === 1);
    const err2 = L.mine('void main() { y = 1; }', 'c', t, arch, M); assert.ok(!err2.ok && err2.errorLine === 1);
    const err3 = L.mine('nonsense here', 'asm', t, arch, M); assert.ok(!err3.ok && err3.error);
  });
  assert.ok(!L.mine('x = 1', 'py', t, 'avr', { Machines: MC }).ok, 'no Python compiler present: reported, not thrown');
});
