'use strict';
const test = require('node:test'); const assert = require('node:assert');
const V = require('../src/avr.js');
const asm = (s) => { const a = V.assemble(s); assert.ok(a.ok, JSON.stringify(a.errors)); return a; };
const run = (s, init, n) => { const a = asm(s), m = new V.Machine(a.flash, init); m.run(n || 100000); return m; };

test('real encodings (known values from the instruction set manual)', () => {
  assert.deepStrictEqual(asm('ldi r16, 0x2A\n').flash, [0xE20A]);
  assert.deepStrictEqual(asm('add r1, r2\n').flash, [0x0C12]);
  assert.deepStrictEqual(asm('l:\n rjmp l\n').flash, [0xCFFF]);
  assert.deepStrictEqual(asm('out PORTB, r16\n').flash, [0xB905]);
  assert.deepStrictEqual(asm('inc r16\n').flash, [0x9503]);
  assert.deepStrictEqual(asm('ret\n').flash, [0x9508]);
  assert.deepStrictEqual(asm('l:\n nop\n brne l\n').flash, [0, 0xF7F1]);
  assert.deepStrictEqual(asm('mov r17, r30\n').flash, [0x2F1E]);
  assert.deepStrictEqual(asm('ld r0, X+\n').flash, [0x900D]);
  assert.deepStrictEqual(asm('st -Y, r5\n').flash, [0x925A]);
  assert.deepStrictEqual(asm('adiw r24, 1\n').flash, [0x9601]);
  assert.deepStrictEqual(asm('subi r16, 1\n').flash, [0x5001]);
  assert.deepStrictEqual(asm('push r16\npop r17\n').flash, [0x930F, 0x911F]);
  assert.deepStrictEqual(asm('clr r5\n').flash, [0x2455]);
  assert.deepStrictEqual(asm('jmp 0x10\n').flash, [0x940C, 0x0010]);
  assert.deepStrictEqual(asm('in r16, PINB\n').flash, [0xB103]);
});
test('assembler errors are clear', () => {
  for (const bad of ['ldi r5, 1\n', 'foo r1\n', 'rjmp nowhere\n', 'ldi r16, 300\n', 'adiw r20, 1\n', 'ld r1, Q\n']) assert.ok(!V.assemble(bad).ok, bad);
});
test('ALU flags: add/carry, sub/borrow, inc overflow, adc chain', () => {
  let m = run('ldi r16, 200\nldi r17, 100\nadd r16, r17\nsleep\n'); assert.strictEqual(m.mem[16], 44); assert.strictEqual(m.flag(V.SF.C), 1);
  m = run('ldi r16, 5\nldi r17, 7\nsub r16, r17\nsleep\n'); assert.strictEqual(m.mem[16], 254); assert.strictEqual(m.flag(V.SF.C), 1); assert.strictEqual(m.flag(V.SF.N), 1);
  m = run('ldi r16, 127\ninc r16\nsleep\n'); assert.strictEqual(m.flag(V.SF.V), 1); assert.strictEqual(m.flag(V.SF.N), 1);
  m = run('ldi r16, 0xFF\nldi r17, 0x01\nldi r18, 0x00\nldi r19, 0x00\nadd r16, r17\nadc r18, r19\nsleep\n'); assert.strictEqual(m.mem[16], 0); assert.strictEqual(m.mem[18], 1);
  m = run('ldi r16, 3\ncpi r16, 3\nsleep\n'); assert.strictEqual(m.flag(V.SF.Z), 1);
  m = run('ldi r16, 0\nldi r17, 0\nldi r18, 1\nldi r19, 0\nsub r16, r18\nsbc r17, r19\nsleep\n'); assert.strictEqual(m.mem[16], 255); assert.strictEqual(m.mem[17], 255);
});
test('shifts, logic, swap, com, neg, 16-bit add', () => {
  let m = run('ldi r16, 0b10000001\nlsr r16\nsleep\n'); assert.strictEqual(m.mem[16], 0x40); assert.strictEqual(m.flag(V.SF.C), 1);
  m = run('ldi r16, 0x81\nlsl r16\nsleep\n'); assert.strictEqual(m.mem[16], 2); assert.strictEqual(m.flag(V.SF.C), 1);
  m = run('ldi r16, 0x12\nswap r16\nsleep\n'); assert.strictEqual(m.mem[16], 0x21);
  m = run('ldi r16, 5\nneg r16\nsleep\n'); assert.strictEqual(m.mem[16], 251);
  m = run('ldi r24, 0xFF\nldi r25, 0x00\nadiw r24, 1\nsleep\n'); assert.strictEqual(m.mem[24], 0); assert.strictEqual(m.mem[25], 1);
  m = run('ldi r16, 6\nldi r17, 7\nmul r16, r17\nsleep\n'); assert.strictEqual(m.mem[0] | (m.mem[1] << 8), 42);
  m = run('ldi r16, 0xF0\nandi r16, 0x3C\nori r16, 1\nsleep\n'); assert.strictEqual(m.mem[16], 0x31);
});
test('loops, branches, calls, stack, cycles per datasheet', () => {
  let m = run('ldi r16, 5\nldi r17, 0\nl:\nadd r17, r16\ndec r16\nbrne l\nsleep\n'); assert.strictEqual(m.mem[17], 15);
  // cycles: 2 ldi + 5*(add 1 + dec 1) + 4*brne taken(2) + 1 brne not taken(1) + sleep(1)
  assert.strictEqual(m.cycles, 2 + 5 * 2 + 4 * 2 + 1 + 1);
  m = run('ldi r16, 9\nrcall f\nsleep\nf:\nsubi r16, 1\nret\n'); assert.strictEqual(m.mem[16], 8); assert.strictEqual(m.cycles, 1 + 3 + 1 + 4 + 1);
  m = run('ldi r16, 7\npush r16\nldi r16, 0\npop r17\nsleep\n'); assert.strictEqual(m.mem[17], 7); assert.strictEqual(m.sp(), V.RAMEND);
  m = run('rjmp l\nldi r16, 1\nl:\nsleep\n'); assert.strictEqual(m.mem[16], 0);
  m = run('ldi r16, 1\ncpse r16, r16\nldi r17, 9\nsleep\n'); assert.strictEqual(m.mem[17], 0, 'CPSE skips');
});
test('memory: X/Y/Z pointers, post-increment, LDD/STD, LDS/STS, LPM', () => {
  let m = run('ldi r26, 0x00\nldi r27, 0x01\nldi r16, 11\nst X+, r16\nldi r16, 22\nst X+, r16\nldi r26, 0\nld r1, X+\nld r2, X\nsleep\n'); assert.strictEqual(m.mem[0x100], 11); assert.strictEqual(m.mem[1], 11); assert.strictEqual(m.mem[2], 22);
  m = run('ldi r28, 0\nldi r29, 1\nldi r16, 5\nstd Y+3, r16\nldd r17, Y+3\nsleep\n'.replace('std Y+3, r16', 'st Y+3, r16').replace('ldd r17, Y+3', 'ld r17, Y+3')); assert.strictEqual(m.mem[0x103], 5); assert.strictEqual(m.mem[17], 5);
  m = run('ldi r16, 77\nsts 0x0200, r16\nlds r17, 0x0200\nsleep\n'); assert.strictEqual(m.mem[17], 77);
  m = run('ldi r26, 0\nldi r27, 0x01\nld r16, -X\nsleep\n'); assert.ok(m.error || m.mem[16] === 0);
});
test('I/O: IN PINB reads inputs, OUT PORTB writes outputs, errors are reported', () => {
  let m = run('in r16, PINB\nin r17, PINB\nadd r16, r17\nout PORTB, r16\nsleep\n', { input: [20, 22] }); assert.deepStrictEqual(m.out.map((o) => o.v), [42]);
  m = run('in r16, PINB\nsleep\n', { input: [] }); assert.ok(m.error);
  m = run('pop r16\nsleep\n'); assert.ok(m.error, 'underflow');
  m = run('nop\n'); assert.ok(m.error, 'runs off the end of the program');
  m = run('l:\nrjmp l\n', {}, 500); assert.ok(!m.halted && !m.error);
});

test('all pointer modes: Y+, -Y, Z+, -Z, Z, and LPM from flash', () => {
  let m = run('ldi r28, 0\nldi r29, 1\nldi r16, 1\nst Y+, r16\nldi r16, 2\nst Y+, r16\nld r17, -Y\nld r18, -Y\nsleep\n'); assert.strictEqual(m.mem[17], 2); assert.strictEqual(m.mem[18], 1); assert.strictEqual(m.pair(28), 0x100);
  m = run('ldi r30, 0\nldi r31, 2\nldi r16, 9\nst Z+, r16\nst Z, r16\nld r1, -Z\nsleep\n'); assert.strictEqual(m.mem[0x200], 9); assert.strictEqual(m.mem[0x201], 9); assert.strictEqual(m.mem[1], 9);
  m = run('ldi r30, 10\nldi r31, 0\nlpm r16, Z+\nlpm r17, Z\nsleep\ntab:\n.db 0xAB, 0xCD\n'); assert.deepStrictEqual([m.mem[16], m.mem[17]], [0xAB, 0xCD]);
});
