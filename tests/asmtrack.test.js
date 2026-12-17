'use strict';
const test = require('node:test'), assert = require('node:assert'), T = require('../src/asmtrack.js'), M = require('../src/mini.js'), K = require('../src/contest.js'), CPU = require('../src/cpu.js'), V = require('../src/vm8.js');
test('Mini reference assemblers earn full marks on all four problems, within the cycle budget', () => {
  for (const p of T.PROBLEMS) {
    const c = M.compile(T.REF[p.id], CPU.PRESETS.classic8); assert.ok(c.ok, p.id + JSON.stringify(c.errors));
    const r = K.judge(p, CPU.PRESETS.classic8, c.asm); assert.strictEqual(r.score, p.maxPoints, p.id + ' ' + JSON.stringify(r.subtasks.map(s => s.verdict))); assert.ok(r.cycles < p.maxCycles / 5, p.id + ' cycles ' + r.cycles);
  }
});
test('expected output is exactly what the host VM8 assembler produces', () => {
  const a4 = T.PROBLEMS.find(p => p.id === 'A4');
  for (const g of a4.subtasks.concat([{ tests: a4.samples }])) for (const t of g.tests) {
    const src = String.fromCharCode(...t.input.slice(0, -1)), asm = V.assemble(src); assert.ok(asm.ok, src); assert.deepStrictEqual(asm.rom, t.expectOut);
  }
  assert.ok(a4.subtasks[2].tests.some(t => /JNEG/.test(String.fromCharCode(...t.input))) && a4.subtasks[2].tests.some(t => /JZ/.test(String.fromCharCode(...t.input))), 'hard subtask uses every jump');
});
test('A5 streams the source twice; forward references need two passes', () => {
  const a5 = T.PROBLEMS.find(p => p.id === 'A5'), a4 = T.PROBLEMS.find(p => p.id === 'A4');
  for (const g of a5.subtasks.concat([{ tests: a5.samples }])) for (const t of g.tests) {
    const txt = String.fromCharCode(...t.input.slice(0, -1)), parts = txt.split(String.fromCharCode(1)); assert.strictEqual(parts.length, 2); assert.strictEqual(parts[0], parts[1]);
    assert.deepStrictEqual(V.assemble(parts[0]).rom, t.expectOut);
  }
  assert.ok(a5.subtasks[1].tests.every(t => /JNZ V\d,F/.test(String.fromCharCode(...t.input))), 'subtask 2 jumps forward');
  const c4 = M.compile(T.REF.A4, CPU.PRESETS.classic8), r = K.judge(a5, CPU.PRESETS.classic8, c4.asm); assert.ok(r.score < a5.maxPoints);   // a one-pass assembler cannot do it
});
test('each problem separates partial solutions: the previous level passes only its own subtasks', () => {
  const a3 = T.PROBLEMS.find(p => p.id === 'A3'), a4 = T.PROBLEMS.find(p => p.id === 'A4'), c3 = M.compile(T.REF.A3, CPU.PRESETS.classic8);
  const r = K.judge(a4, CPU.PRESETS.classic8, c3.asm); assert.ok(r.score < a4.maxPoints); assert.strictEqual(r.subtasks[0].verdict, 'AC');   // the A3 assembler handles A4's label-free subtask
  const a1 = T.PROBLEMS[0], wrong = K.judge(a1, CPU.PRESETS.classic8, '  IN R0\n  OUT R0\n  HLT\n'); assert.ok(wrong.score < 100);
  assert.strictEqual(K.judge(a3, CPU.PRESETS.nano4, '  HLT\n').stage, 'design');   // needs 8 data bits
});
test('generated sources are deterministic', () => { const a = JSON.stringify(T.PROBLEMS.map(p => p.subtasks)), b = JSON.stringify(require('../src/asmtrack.js').PROBLEMS.map(p => p.subtasks)); assert.strictEqual(a, b); });
