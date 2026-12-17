'use strict';
const test = require('node:test'); const assert = require('node:assert');
const A = require('../src/arm.js');
const asm = (s) => { const a = A.assemble(s); assert.ok(a.ok, JSON.stringify(a.errors)); return a; };
const W = (s) => asm(s).words.map((x) => x >>> 0);
const run = (s, init, n) => { const a = asm(s), m = new A.Machine(a.bytes, init); m.run(n || 200000); return m; };

test('real encodings (known values)', () => {
  assert.deepStrictEqual(W('mov r0, #1\n'), [0xE3A00001]);
  assert.deepStrictEqual(W('add r0, r1, r2\n'), [0xE0810002]);
  assert.deepStrictEqual(W('subs r0, r0, #1\n'), [0xE2500001]);
  assert.deepStrictEqual(W('cmp r0, #0\n'), [0xE3500000]);
  assert.deepStrictEqual(W('l:\n b l\n'), [0xEAFFFFFE]);
  assert.deepStrictEqual(W('ldr r0, [r1]\n'), [0xE5910000]);
  assert.deepStrictEqual(W('str r0, [r1, #4]\n'), [0xE5810004]);
  assert.deepStrictEqual(W('ldr r0, [r1], #4\n'), [0xE4910004]);
  assert.deepStrictEqual(W('push {r4, lr}\n'), [0xE92D4010]);
  assert.deepStrictEqual(W('pop {r4, pc}\n'), [0xE8BD8010]);
  assert.deepStrictEqual(W('bx lr\n'), [0xE12FFF1E]);
  assert.deepStrictEqual(W('mov r0, r1, lsl #2\n'), [0xE1A00101]);
  assert.deepStrictEqual(W('mul r0, r1, r2\n'), [0xE0000291]);
  assert.deepStrictEqual(W('swi 1\n'), [0xEF000001]);
  assert.deepStrictEqual(W('movne r0, #0\n'), [0x13A00000]);
  assert.deepStrictEqual(W('addeqs r0, r0, #1\n'), W('addseq r0, r0, #1\n'));
  assert.deepStrictEqual(W('ldrb r0, [r1, r2]\n'), [0xE7D10002]);
  assert.deepStrictEqual(W('str r0, [r1, #-4]!\n'), [0xE5210004]);
  assert.deepStrictEqual(W('nop\n'), [0xE1A00000]);
  assert.deepStrictEqual(W('bls l\nl:\nblt l\nbleq l\nbl l\n').map((x) => x >>> 28 === 0xA ? 'lt' : x >>> 24).slice(0, 1), [0x9A]);
});
test('immediates: rotated 8 bits, MOV<->MVN flip, literal pool, errors', () => {
  assert.deepStrictEqual(W('mov r0, #0xFF000000\n'), [0xE3A004FF]);
  assert.deepStrictEqual(W('mov r0, #-1\n'), [0xE3E00000]);
  assert.ok(!A.assemble('mov r0, #0x12345\n').ok);
  assert.strictEqual(run('ldr r0, =0x12345678\nswi 0\n').r[0], 0x12345678);
  assert.strictEqual(run('ldr r0, =100\nswi 0\n').r[0], 100);
  for (const bad of ['foo r0\n', 'add\n', 'ldr r0, [r1\n', 'push r0\n', 'b nowhere\n', 'mov r16, #1\n']) assert.ok(!A.assemble(bad).ok, bad);
});
test('flags: carry on add, borrow convention on sub, overflow, signed vs unsigned compares', () => {
  let m = run('mov r0, #0xFF000000\nadds r1, r0, r0\nswi 0\n'); assert.strictEqual(m.c, 1); assert.strictEqual(m.r[1], 0xFE000000);
  m = run('mov r0, #5\nmov r1, #7\nsubs r2, r0, r1\nswi 0\n'); assert.strictEqual(m.r[2], 0xFFFFFFFE); assert.strictEqual(m.c, 0); assert.strictEqual(m.n, 1);
  m = run('mov r0, #7\nmov r1, #5\nsubs r2, r0, r1\nswi 0\n'); assert.strictEqual(m.c, 1);
  m = run('mov r0, #0x7F000000\nadds r1, r0, r0\nswi 0\n'); assert.strictEqual(m.v, 1);
  m = run('mvn r0, #0\nmov r1, #1\ncmp r0, r1\nmovlt r2, #1\nmovhi r3, #1\nswi 0\n'); assert.deepStrictEqual([m.r[2], m.r[3]], [1, 1]);
  m = run('mov r0, #3\ncmp r0, #3\nmoveq r1, #1\nmovne r2, #1\nswi 0\n'); assert.deepStrictEqual([m.r[1], m.r[2]], [1, 0]);
});
test('barrel shifter, MUL, logic, bit clear', () => {
  let m = run('mov r0, #5\nmov r1, r0, lsl #3\nadd r2, r0, r0, lsl #2\nswi 0\n'); assert.strictEqual(m.r[1], 40); assert.strictEqual(m.r[2], 25);
  m = run('mov r0, #0x80000000\nmovs r1, r0, lsr #1\nswi 0\n'); assert.strictEqual(m.r[1], 0x40000000);
  m = run('mvn r0, #0x7F\nmov r1, r0, asr #4\nswi 0\n'); assert.strictEqual(m.r[1], 0xFFFFFFF8);
  m = run('mov r0, #6\nmov r1, #7\nmul r2, r0, r1\nswi 0\n'); assert.strictEqual(m.r[2], 42);
  m = run('mov r0, #0xFF\nbic r1, r0, #0x0F\nand r2, r0, #0x3C\neor r3, r0, r0\norr r4, r0, #0x100\nswi 0\n'); assert.deepStrictEqual([m.r[1], m.r[2], m.r[3], m.r[4]], [0xF0, 0x3C, 0, 0x1FF]);
  m = run('mov r0, #1\nmov r1, #4\nmov r2, r0, lsl r1\nswi 0\n'); assert.strictEqual(m.r[2], 16);
  m = run('mov r0, #5\nrsb r1, r0, #0\nswi 0\n'); assert.strictEqual(m.r[1], 0xFFFFFFFB);
});
test('memory: LDR/STR modes, bytes, post/pre-index, LDM/STM, push/pop', () => {
  let m = run('mov r1, #0x100\nmov r0, #42\nstr r0, [r1]\nldr r2, [r1]\nstrb r0, [r1, #8]\nldrb r3, [r1, #8]\nswi 0\n'); assert.deepStrictEqual([m.r[2], m.r[3]], [42, 42]);
  m = run('mov r1, #0x100\nmov r0, #1\nstr r0, [r1], #4\nmov r0, #2\nstr r0, [r1], #4\nsub r1, r1, #8\nldr r2, [r1], #4\nldr r3, [r1]\nswi 0\n'); assert.deepStrictEqual([m.r[2], m.r[3]], [1, 2]);
  m = run('mov r1, #0x100\nmov r0, #9\nstr r0, [r1, #4]!\nswi 0\n'); assert.strictEqual(m.r[1], 0x104); assert.strictEqual(m.mem[0x104], 9);
  m = run('mov r4, #4\nmov r5, #5\nmov r6, #6\npush {r4-r6}\nmov r4, #0\nmov r5, #0\nmov r6, #0\npop {r4-r6}\nswi 0\n'); assert.deepStrictEqual([m.r[4], m.r[5], m.r[6], m.r[13]], [4, 5, 6, 65536]);
  m = run('mov r0, #1\nmov r1, #2\nmov r2, #0x200\nstmia r2!, {r0, r1}\nldmdb r2!, {r3, r4}\nswi 0\n'); assert.deepStrictEqual([m.r[3], m.r[4], m.r[2]], [1, 2, 0x200]);
  m = run('mov r1, #0x100\nadd r1, r1, #1\nldr r0, [r1]\nswi 0\n'); assert.ok(/Unaligned/.test(m.error));
});
test('branches, BL / BX LR, conditional execution without branches, SWI I/O', () => {
  let m = run('mov r0, #5\nmov r1, #0\nl:\nadd r1, r1, r0\nsubs r0, r0, #1\nbne l\nswi 0\n'); assert.strictEqual(m.r[1], 15);
  m = run('mov r0, #4\nbl double\nswi 0\ndouble:\nadd r0, r0, r0\nbx lr\n'); assert.strictEqual(m.r[0], 8);
  m = run('mov r0, #4\nbl f\nswi 0\nf:\npush {r4, lr}\nmov r4, #10\nadd r0, r0, r4\npop {r4, pc}\n'); assert.strictEqual(m.r[0], 14);
  m = run('swi 2\nmov r1, r0\nswi 2\nadd r0, r0, r1\nswi 1\nswi 0\n', { input: [20, 22] }); assert.deepStrictEqual(m.out.map((o) => o.v), [42]);
  m = run('mov r0, #1\nswi 7\n'); assert.ok(m.error); m = run('swi 2\nswi 0\n', { input: [] }); assert.ok(m.error);
  m = run('mov r0, #3\ncmp r0, #3\naddeq r1, r1, #5\naddne r1, r1, #9\nswi 0\n'); assert.strictEqual(m.r[1], 5);
  m = run('b l\nmov r0, #1\nl:\nswi 0\n'); assert.strictEqual(m.r[0], 0);
});
test('cycle model (ARM7TDMI-style): ALU 1, LDR 3, STR 2, taken branch 3, skipped instruction 1', () => {
  let m = run('mov r0, #1\nswi 0\n'); assert.strictEqual(m.cycles, 1 + 3);
  m = run('mov r1, #0x100\nldr r0, [r1]\nstr r0, [r1]\nswi 0\n'); assert.strictEqual(m.cycles, 1 + 3 + 2 + 3);
  m = run('b l\nnop\nl:\nswi 0\n'); assert.strictEqual(m.cycles, 3 + 3);
  m = run('cmp r0, #1\naddeq r0, r0, #1\nswi 0\n'); assert.strictEqual(m.cycles, 1 + 1 + 3);
  m = run('mov r0, #6\nmov r1, #7\nmul r2, r0, r1\nswi 0\n'); assert.strictEqual(m.cycles, 1 + 1 + 2 + 3);
});
test('runaway program stops at the cycle limit, running off the end is an error', () => {
  let m = run('l:\nb l\n', {}, 500); assert.ok(!m.halted && !m.error);
  m = run('mov r0, #1\n'); assert.ok(m.error);
});
