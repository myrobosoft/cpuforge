'use strict';
const test = require('node:test'); const assert = require('node:assert');
const C = require('../src/chip8.js');
const run = (src, n) => { const a = C.assemble(src); assert.ok(a.ok, JSON.stringify(a.errors)); const m = new C.Machine(a.rom); for (let i = 0; i < (n || 200) && !m.error; i++) m.step(); return m; };

test('assembler produces the standard encodings', () => {
  const a = C.assemble('  CLS\n  LD V1, 0x2A\n  ADD V1, V2\n  LD I, 0x300\n  DRW V0, V1, 5\n  JP 0x200\n');
  assert.deepStrictEqual(a.rom, [0x00, 0xE0, 0x61, 0x2A, 0x81, 0x24, 0xA3, 0x00, 0xD0, 0x15, 0x12, 0x00]);
  assert.ok(!C.assemble('  FOO V1\n').ok); assert.ok(!C.assemble('  JP nowhere\n').ok);
  assert.strictEqual(C.disasm(0xD015), 'DRW V0, V1, 5'); assert.strictEqual(C.disasm(0x8124), 'ADD V1, V2');
});
test('arithmetic flags: carry, borrow, shifts', () => {
  let m = run('  LD V0, 200\n  LD V1, 100\n  ADD V0, V1\n'); assert.strictEqual(m.v[0], 44); assert.strictEqual(m.v[15], 1);
  m = run('  LD V0, 5\n  LD V1, 7\n  SUB V0, V1\n'); assert.strictEqual(m.v[0], 254); assert.strictEqual(m.v[15], 0);
  m = run('  LD V0, 5\n  SHR V0\n'); assert.strictEqual(m.v[0], 2); assert.strictEqual(m.v[15], 1);
  m = run('  LD V0, 129\n  SHL V0\n'); assert.strictEqual(m.v[0], 2); assert.strictEqual(m.v[15], 1);
});
test('control flow: skips, call/ret, key wait', () => {
  let m = run('  LD V0, 3\n  SE V0, 3\n  LD V1, 9\n  LD V2, 1\n', 4); assert.strictEqual(m.v[1], 0); assert.strictEqual(m.v[2], 1);
  m = run('  CALL f\n  LD V1, 2\nend:\n  JP end\nf:\n  LD V0, 7\n  RET\n', 10); assert.strictEqual(m.v[0], 7); assert.strictEqual(m.v[1], 2);
  const a = C.assemble('  LD V0, K\nend:\n  JP end\n'); m = new C.Machine(a.rom); m.step(); m.step(); assert.strictEqual(m.pc, 0x200);
  m.keys[5] = 1; m.step(); assert.strictEqual(m.v[0], 5); assert.strictEqual(m.pc, 0x202);
});
test('drawing is XOR and reports collisions; font and BCD work', () => {
  const m = run('  LD V0, 0\n  LD V1, 0\n  LD I, s\n  DRW V0, V1, 1\n  DRW V0, V1, 1\n  JP end\nend:\n  JP end\ns:\n  DB 0x80\n', 5);
  assert.strictEqual(m.disp[0], 0); assert.strictEqual(m.v[15], 1);
  const f = run('  LD V0, 7\n  LD F, V0\n  LD V1, 0\n  LD V2, 0\n  DRW V1, V2, 5\n', 5); assert.strictEqual(f.disp[0], 1);
  const b = run('  LD V0, 237\n  LD I, 0x300\n  LD B, V0\n  LD V2, [I]\n', 5); assert.deepStrictEqual([b.mem[0x300], b.mem[0x301], b.mem[0x302]], [2, 3, 7]);
});
test('errors are reported, not thrown', () => {
  const m = new C.Machine([0xFF, 0xFF]); m.step(); assert.ok(m.error);
  const r = new C.Machine([0x00, 0xEE]); r.step(); assert.ok(/empty stack/.test(r.error));
});
test('snapshot / restore gives an exact rewind', () => {
  const m = new C.Machine(C.ROMS[0].rom); m.frame(10); const s = m.snapshot(); const before = Array.from(m.disp); m.frame(40); m.restore(s);
  assert.deepStrictEqual(Array.from(m.disp), before); assert.strictEqual(m.cycles, s.cycles);
});
test('every shipped ROM assembles and runs without errors; the screen is not blank', () => {
  for (const r of C.ROMS) {
    assert.ok(r.asm.ok, r.id + JSON.stringify(r.asm.errors));
    const m = new C.Machine(r.rom); for (let f = 0; f < 120; f++) { if (r.id === 'paint' && f > 5) m.keys[6] = 1; m.frame(10); }
    assert.ok(!m.error, r.id + ': ' + m.error); assert.ok(m.disp.some(Boolean), r.id + ' draws something');
  }
});
test('Bounce moves; Paint follows keys; Dodge ends with a score when the block hits', () => {
  const b = new C.Machine(C.ROMS[0].rom); b.frame(10); const a1 = Array.from(b.disp).join(''); b.frame(60); assert.notStrictEqual(Array.from(b.disp).join(''), a1);
  const p = new C.Machine(C.ROMS[1].rom); p.frame(5); const xs = (m) => { let c = 0; for (let i = 0; i < 64 * 32; i++) c += m.disp[i]; return c; }; const n0 = xs(p);
  p.keys[5] = 1; p.frame(10); p.keys[5] = 0; p.frame(10); // pen down
  p.keys[6] = 1; for (let i = 0; i < 40; i++) p.frame(10); p.keys[6] = 0; assert.ok(xs(p) > n0 + 3, 'pen down leaves a trail: ' + n0 + ' -> ' + xs(p));
  const d = new C.Machine(C.ROMS[2].rom); let frames = 0; while (frames < 5000) { d.frame(10); frames++; if (d.pc >= 0x200 && C.disasm((d.mem[d.pc] << 8) | d.mem[d.pc + 1]) === 'JP ' + C.hex(d.pc, 3)) break; }
  assert.ok(frames < 5000 && !d.error, 'dodge reached its game-over loop with an idle player');
});
