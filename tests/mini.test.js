'use strict';
const test = require('node:test'), assert = require('node:assert'), M = require('../src/mini.js'), CPU = require('../src/cpu.js'), K = require('../src/contest.js');
function run(src, input, preset = 'classic8') {
  const c = M.compile(src, CPU.PRESETS[preset]); assert.ok(c.ok, JSON.stringify(c.errors));
  const cfg = CPU.normalize(CPU.PRESETS[preset]), asm = CPU.assemble(c.asm, cfg, CPU.buildISA(cfg)), m = new CPU.Machine(cfg, asm, { input: input || [] }); m.run(20000);
  return m.out.map(o => o.v);
}
test('arithmetic, precedence, constant folding, shifts', () => {
  assert.deepStrictEqual(run('x = in(); y = in(); out(x + y); out(x - y); out(x & y); out(x | y); out(x ^ y);', [12, 10]), [22, 2, 8, 14, 6]);
  assert.deepStrictEqual(run('x = in(); out(x << 2); out(x >> 1); out(2 + 3 + 4); out(x + (3 & 1));', [6]), [24, 3, 9, 7]);
  assert.deepStrictEqual(run('x = in(); x = x + x; out(x);', [5]), [10]);
  assert.deepStrictEqual(run('x = in(); y = in(); x = y - x; out(x);', [3, 10]), [7]);               // right operand reads the assigned variable
  assert.deepStrictEqual(run('a = in(); b = 7; a = (b - a) + (a & 3); out(a);', [5]), [3]);
});
test('all comparisons, && || !, if/else chains, while', () => {
  const prog = 'a = in(); b = in();\nif (a < b) { out(1); } else { out(0); }\nif (a <= b) { out(1); } else { out(0); }\nif (a > b) { out(1); } else { out(0); }\nif (a >= b) { out(1); } else { out(0); }\nif (a == b) { out(1); } else { out(0); }\nif (a != b) { out(1); } else { out(0); }\n';
  for (const [a, b] of [[3, 5], [5, 3], [4, 4], [0, 255], [255, 0]]) assert.deepStrictEqual(run(prog, [a, b]), [a < b, a <= b, a > b, a >= b, a === b, a !== b].map(Number), a + ',' + b);
  const lg = 'a = in(); b = in(); if (a > 2 && b > 2) { out(1); } else { out(0); } if (a > 2 || b > 2) { out(1); } else { out(0); } if (!(a == b)) { out(1); } else { out(0); } if (a) { out(1); } else { out(0); }';
  for (const [a, b] of [[3, 3], [3, 1], [1, 3], [1, 1], [0, 0]]) assert.deepStrictEqual(run(lg, [a, b]), [+(a > 2 && b > 2), +(a > 2 || b > 2), +(a !== b), +(a !== 0)], a + ',' + b);
  assert.deepStrictEqual(run('i = 5; while (i != 0) { out(i); i = i - 1; }'), [5, 4, 3, 2, 1]);
});
test('Mini reference programs earn full marks on the built-in contest problems', () => {
  for (const p of K.PROBLEMS) { const c = M.compile(M.REF[p.id], CPU.PRESETS.classic8); assert.ok(c.ok, p.id + JSON.stringify(c.errors)); const r = K.judge(p, CPU.PRESETS.classic8, c.asm); assert.strictEqual(r.score, p.maxPoints, p.id); }
});
test('errors have line numbers; CPU without an instruction is reported', () => {
  assert.strictEqual(M.compile('x = ;', CPU.PRESETS.classic8).errors[0].code, 'expr');
  assert.strictEqual(M.compile('x = 1;\nout(y);', CPU.PRESETS.classic8).errors[0].line, 2);
  assert.strictEqual(M.compile('x = 300;', CPU.PRESETS.classic8).errors[0].code, 'range');
  assert.strictEqual(M.compile('x = in() $ 2;', CPU.PRESETS.classic8).errors[0].code, 'char');
  assert.strictEqual(M.compile('x = in(); y = x << z;', CPU.PRESETS.classic8).errors[0].code, 'shiftconst');
  const e = M.compile('x = in(); out(x & 3);', CPU.PRESETS.nano4); assert.ok(!e.ok); assert.ok(e.errors.some(x => x.code === 'missing' && (x.p.op === 'AND')));
  const many = M.compile('a=1;b=2;c=3;d=4;e=5;f=6;g=7;h=8;', CPU.PRESETS.classic8); assert.strictEqual(many.errors[0].code, 'regs');
  assert.deepStrictEqual(run('x = in(); if (x < 3) { out(1); }', [1], 'nano4'), [1]);    // JNC missing on nano4 would be a problem only for >=; < works
  assert.deepStrictEqual(run('x = in(); if (x >= 3) { out(1); } else { out(2); }', [1], 'nano4'), [2]);
});

test('mem[] arrays, ADDI constants, mem inside expressions', () => {
  assert.deepStrictEqual(run('i = 0; while (i < 5) { mem[i + 10] = i + i; i = i + 1; } i = 0; while (i < 5) { out(mem[i + 10] + 1); i = i + 1; }'), [1, 3, 5, 7, 9]);
  assert.deepStrictEqual(run('mem[3] = in(); mem[4] = 9; out(mem[3] - mem[4]); out(mem[mem[4] - 6]);', [20]), [11, 20]);
  const c = M.compile('x = in(); x = x - 48; x = x + 100; out(x);', CPU.PRESETS.classic8); assert.match(c.asm, /ADDI R0, -48/); assert.match(c.asm, /ADDI R0, 100/);
  assert.deepStrictEqual(run('x = in(); y = x - 48; out(y);', [50]), [2]);
  assert.ok(M.compile('mem[1] = 2;', CPU.PRESETS.nano4).errors.some(e => e.code === 'missing'));
});

test('the Mini VM8 interpreter passes the console judge (all three stars, jingle bonus)', () => {
  const V = require('../src/vm8.js'), CPU = require('../src/cpu.js');
  const c = M.compile(M.VM8_REF, CPU.PRESETS.classic8); assert.ok(c.ok);
  const j = V.judge(CPU.PRESETS.classic8, c.asm);
  assert.strictEqual(j.stage, 'run'); assert.deepStrictEqual(j.stars, [true, true, true]); assert.ok(j.bonus && j.bonus.ok);
});
