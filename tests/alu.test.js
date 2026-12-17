'use strict';
const test = require('node:test'), assert = require('node:assert');
const L = require('../src/logic.js'), A = require('../src/alu.js'), CPU = require('../src/cpu.js');
const nano = CPU.PRESETS.nano4;
test.afterEach(() => CPU.setCustomAlu(null));

test('the reference ALU passes the 2048-row check', () => { const r = A.check(A.reference()); assert.ok(r.ok, JSON.stringify(r.bad && r.bad[0])); });
test('a broken ALU is rejected with row details; missing names and clocks are reported', () => {
  const c = A.reference(); const x = c.nodes.find((n) => n.type === 'XOR'); x.type = 'OR';
  const r = A.check(c); assert.ok(!r.ok); assert.ok(r.bad.length > 0 && r.bad[0].in.length === 11);
  const empty = L.create(); assert.ok(A.check(empty).errors.some((e) => e.code === 'noin'));
  const seq = A.reference(); L.addNode(seq, 'DFF', 0, 0); assert.ok(A.check(seq).errors.some((e) => e.code === 'seq'));
});
test('make().eval agrees with the spec for all inputs', () => {
  const m = A.make(A.reference());
  for (let op = 0; op < 8; op++) for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
    const w = A.fn([a >> 3 & 1, a >> 2 & 1, a >> 1 & 1, a & 1, b >> 3 & 1, b >> 2 & 1, b >> 1 & 1, b & 1, op >> 2 & 1, op >> 1 & 1, op & 1]);
    const e = m.eval(op, a, b); assert.strictEqual(e.c * 16 + e.r, w[0] * 16 + (w[1] * 8 + w[2] * 4 + w[3] * 2 + w[4]));
  }
});
test('a 4-bit CPU with the player ALU runs the same programs with the same results', () => {
  const base = CPU.normalize(nano), cust = CPU.normalize(Object.assign({}, nano, { alu: 'custom' }));
  CPU.setCustomAlu(A.make(A.reference()));
  const src = 'LDI R0, 7\nLDI R1, 5\nSUB R0, R1\nOUT R0\nCMP R1, R0\nJC L\nLDI R2, 1\nOUT R2\nL: HLT\n';
  const asm = (cfg) => CPU.assemble(src, cfg), run = (cfg) => { const a = asm(cfg); assert.ok(a.ok, JSON.stringify(a.errors)); const m = new CPU.Machine(cfg, a, {}); m.run(500); return m; };
  const m1 = run(base), m2 = run(cust);
  assert.deepStrictEqual(m2.out.map((o) => o.v), m1.out.map((o) => o.v)); assert.deepStrictEqual([m2.z, m2.c, m2.n], [m1.z, m1.c, m1.n]);
  const k0 = CPU.cost(base), k1 = CPU.cost(cust);
  assert.ok(k1.gates !== k0.gates, 'cost changes'); assert.ok(k1.mhz !== k0.mhz, 'speed changes');
});
test('classic8 with logic ops stays on the built-in ALU unless 4-bit; custom needs 4 bits and a saved ALU', () => {
  const c8 = Object.assign({}, CPU.PRESETS.classic8, { alu: 'custom' });
  CPU.setCustomAlu(A.make(A.reference()));
  assert.ok(CPU.buildISA(CPU.normalize(c8)).errors.some((e) => e.code === 'alubits'));
  CPU.setCustomAlu(null);
  assert.ok(CPU.buildISA(CPU.normalize(Object.assign({}, nano, { alu: 'custom' }))).errors.some((e) => e.code === 'noalu'));
});
test('Machine results are identical with and without the gate-level ALU on a counting loop', () => {
  CPU.setCustomAlu(A.make(A.reference()));
  const src = 'LDI R0, 9\nLDI R1, 0\nT: INC R1\nDEC R0\nJNZ T\nOUT R1\nHLT\n';
  const out = (alu) => { const cfg = CPU.normalize(Object.assign({}, nano, { alu })); const a = CPU.assemble(src, cfg); const m = new CPU.Machine(cfg, a, {}); m.run(2000); return m.out.map((o) => o.v); };
  assert.deepStrictEqual(out('custom'), out('builtin')); assert.deepStrictEqual(out('builtin'), [9]);
});
