'use strict';
const test = require('node:test'), assert = require('node:assert'), S = require('../src/asmschool.js');
test('every example runs to HLT and every solution earns three stars', () => {
  for (const l of S.LESSONS) {
    if (l.demo) { const a = S.assemble(l.demo); assert.ok(a.ok, l.id + ' demo ' + JSON.stringify(a.errors)); const m = S.machine(a, l.input); m.run(2000); assert.ok(m.halted && !m.error && m.out.length, l.id + ' demo runs'); }
    const r = S.judge(l, l.solution);
    assert.deepStrictEqual([r.stage, r.solved, r.stars], ['run', true, 3], l.id + ' ' + JSON.stringify(r).slice(0, 300));
    assert.strictEqual(S.judge(l, l.starter).solved, false, l.id + ' the starter is not already a solution');
    for (const k of ['title', 'text', 'task', 'hint']) assert.ok(l[k].en && l[k].fa, l.id + ' ' + k);
  }
});
test('wrong, endless and unreadable programs are told apart', () => {
  const l = S.LESSONS[6];
  assert.strictEqual(S.judge(l, 'x: JMP x').tests[0].why, 'loop');
  assert.strictEqual(S.judge(l, 'FOO R1').stage, 'asm');
  assert.strictEqual(S.judge(l, 'LDI R0, 1\nOUT R0\nHLT').tests[2].why, 'out');
  assert.strictEqual(S.judge(S.LESSONS[0], 'LDI R0, 7\nOUT R0\nNOP\nLDI R0, 9\nOUT R0\nHLT').stars, 2);
});
