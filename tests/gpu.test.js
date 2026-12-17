'use strict';
const test = require('node:test'); const assert = require('node:assert');
const G = require('../src/gpu.js'), CPU = require('../src/cpu.js');
const cls = CPU.PRESETS.classic8;

for (const m of G.MISSIONS) test(m.id + ': the reference solution draws the target on Classic-8 and earns all stars', () => {
  const r = G.judge(m, cls, m.ref); assert.strictEqual(r.stage, 'run', JSON.stringify(r.errors) + JSON.stringify(r.gpuError));
  assert.strictEqual(r.diff, 0); assert.deepStrictEqual(r.stars, [true, true, true]);
});
test('the GPU rejects bad commands and out-of-screen drawing', () => {
  assert.strictEqual(G.execute([9]).error.code, 'badcmd');
  assert.strictEqual(G.execute([1, 16, 0]).error.code, 'range');
  assert.strictEqual(G.execute([1, 3]).error.code, 'incomplete');
  assert.strictEqual(G.execute([2, 10, 10, 8, 8]).error.code, 'range');
  assert.strictEqual(G.execute([2, 0, 0, 2, 2, 3]).fb.reduce((a, b) => a + b, 0), 0, 'CLEAR empties the screen');
  assert.strictEqual(G.execute([2, 0, 0, 2, 2]).fb.reduce((a, b) => a + b, 0), 4);
});
test('G4: RECT is far cheaper than 64 PLOTs, and G1-G3 do not allow RECT', () => {
  const g4 = G.MISSIONS[3];
  const plots = '  LDI R1, 1\n  LDI R4, 12\n  LDI R2, 4\nyl:\n  LDI R0, 4\nxl:\n  OUT R1\n  OUT R0\n  OUT R2\n  INC R0\n  CMP R0, R4\n  JNZ xl\n  INC R2\n  CMP R2, R4\n  JNZ yl\n  HLT\n';
  const a = G.judge(g4, cls, plots), b = G.judge(g4, cls, g4.ref);
  assert.ok(a.correct && b.correct); assert.ok(a.cycles > 20 * b.cycles, a.cycles + ' vs ' + b.cycles); assert.ok(!a.stars[1], 'slow plot loop misses the speed star');
  const g1 = G.MISSIONS[0], r = G.judge(g1, cls, g4.ref); assert.ok(!r.correct); assert.strictEqual(r.stage, 'gpu');
});
test('a wrong picture is reported with a pixel difference, and a better CPU design changes only the cost', () => {
  const m = G.MISSIONS[0]; const wrong = G.judge(m, cls, m.ref.replace('OUT R0          ; y', 'OUT R1'));
  assert.ok(!wrong.correct && wrong.diff > 0);
  const single = G.judge(m, Object.assign({}, cls, { micro: 'single' }), m.ref); assert.ok(single.correct && single.cycles < G.judge(m, cls, m.ref).cycles);
});
test('assembly errors, runaway programs and weak CPUs are reported cleanly', () => {
  const m = G.MISSIONS[0]; assert.strictEqual(G.judge(m, cls, '  NOPE\n').stage, 'asm');
  assert.strictEqual(G.judge(m, cls, 'l:\n  JMP l\n').stage, 'limit');
  assert.ok(['design', 'asm'].includes(G.judge(m, CPU.PRESETS.nano4, m.ref).stage));
});
