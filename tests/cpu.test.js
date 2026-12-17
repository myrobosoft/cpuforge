'use strict';
const test = require('node:test');
const assert = require('node:assert');
const CPU = require('../src/cpu.js');
const Mi = require('../src/missions.js');

const classic = CPU.PRESETS.classic8;
const nano = CPU.PRESETS.nano4;
const lean = Object.assign({}, classic, { name: 'Lean-8', memWords: 32, stack: 0,
  ops: CPU.ALL.filter((m) => ['MUL', 'CALL', 'RET', 'PUSH', 'POP'].indexOf(m) < 0) });
const tiny = { // for mission C9: at most 8 words of RAM and 3000 gates
  name: 'Tiny', bits: 8, regs: 4, immBits: 5, memWords: 8, stack: 0, micro: 'multi',
  ops: ['HLT', 'MOV', 'LDI', 'LD', 'LDX', 'STX', 'INC', 'DEC', 'CMP', 'JNC', 'JMP']
};

const SRC = require('../src/solutions.js').CPU;

const CFG = { C1: nano, C2: nano, C2b: nano, C2c: lean, C4b: lean, C5b: lean, C7b: lean, C3: lean, C4: lean, C5: lean, C6: lean, C7: lean, C8: lean, C9: tiny, C10: lean };

for (const m of Mi.CPU) {
  test('CPU mission ' + m.id + ' reference program passes (' + m.title.en + ')', () => {
    const r = Mi.checkCpu(m, CFG[m.id], SRC[m.id]);
    assert.strictEqual(r.stage, 'run', JSON.stringify(r.errors));
    const bad = r.tests.filter((t) => !t.pass);
    assert.deepStrictEqual(bad.map((t) => ({ in: t.input, got: t.got, exp: t.expected, why: t.reason })), []);
    assert.ok(r.ok);
    assert.ok(r.achievements.fast, m.id + ' not under par cycles: ' + JSON.stringify(r.metrics) + ' par ' + JSON.stringify(m.par));
    assert.ok(r.achievements.lean, m.id + ' not under par size/gates: ' + JSON.stringify(r.metrics) + ' par ' + JSON.stringify(m.par));
  });
}

test('every CPU mission has a reference program', () => {
  Mi.CPU.forEach((m) => assert.ok(SRC[m.id], m.id));
});

test('C9 rejects a CPU that is over budget', () => {
  const r = Mi.checkCpu(Mi.CPU.find((m) => m.id === 'C9'), classic, SRC.C9);
  assert.strictEqual(r.stage, 'design');
  const codes = r.errors.map((e) => e.code);
  assert.ok(codes.includes('maxmem') && codes.includes('maxgates'), codes.join());
});

test('C3 with a MUL instruction costs many more gates', () => {
  const noMul = CPU.cost(classic).gates;
  const withMul = CPU.cost(Object.assign({}, classic, { ops: CPU.ALL })).gates;
  assert.ok(withMul > noMul + 400, noMul + ' vs ' + withMul);
  const r = Mi.checkCpu(Mi.CPU.find((m) => m.id === 'C3'), Object.assign({}, classic, { ops: CPU.ALL }),
    'IN R0\nIN R1\nMUL R0, R1\nOUT R0\nHLT');
  assert.ok(r.ok, JSON.stringify(r.tests.map((t) => t.reason)));
  assert.ok(r.metrics.cycles < 40);
});

test('a 4-bit CPU is rejected for an 8-bit mission', () => {
  const r = Mi.checkCpu(Mi.CPU.find((m) => m.id === 'C3'), nano, SRC.C3);
  assert.strictEqual(r.errors[0].code, 'minbits');
});

test('wrong programs report which test failed', () => {
  const m = Mi.CPU.find((x) => x.id === 'C1');
  let r = Mi.checkCpu(m, nano, 'IN R0\nIN R1\nSUB R0, R1\nOUT R0\nHLT');
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.tests[0].reason.kind, 'out');
  r = Mi.checkCpu(m, nano, 'loop: JMP loop');
  assert.strictEqual(r.tests[0].reason.kind, 'timeout');
  r = Mi.checkCpu(m, nano, 'IN R0\nIN R1\nIN R2\nHLT');
  assert.strictEqual(r.tests[0].reason.kind, 'error');
});

test('C8 fails when the lights change too fast', () => {
  const quick = SRC.C8.replace(/LDI R2, 10/g, 'LDI R2, 1');
  const r = Mi.checkCpu(Mi.CPU.find((m) => m.id === 'C8'), classic, quick);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.tests[0].reason.kind, 'gap');
});

// ---------------------------------------------------------------- ISA & assembler
test('presets build valid ISAs', () => {
  for (const k of Object.keys(CPU.PRESETS)) {
    const isa = CPU.buildISA(CPU.PRESETS[k]);
    assert.ok(isa.ok, k + JSON.stringify(isa.errors));
  }
});

test('duplicate opcodes are rejected, custom opcodes are honoured', () => {
  let isa = CPU.buildISA({ bits: 8, regs: 4, immBits: 8, memWords: 256, stack: 0, ops: ['HLT', 'ADD', 'JMP'], opcodes: { ADD: 5, JMP: 5 } });
  assert.strictEqual(isa.ok, false);
  assert.strictEqual(isa.errors[0].code, 'dupop');
  isa = CPU.buildISA({ bits: 8, regs: 4, immBits: 8, memWords: 256, stack: 0, ops: ['HLT', 'ADD', 'JMP'], opcodes: { ADD: 9 } });
  assert.ok(isa.ok);
  assert.strictEqual(isa.byMn.ADD, 9);
  assert.strictEqual(isa.opBits, 4);
  assert.notStrictEqual(isa.byMn.HLT, 9);
  assert.notStrictEqual(isa.byMn.JMP, 9);
});

test('stack instructions require a stack', () => {
  const isa = CPU.buildISA({ bits: 8, regs: 4, immBits: 8, memWords: 256, stack: 0, ops: ['HLT', 'CALL', 'RET'] });
  assert.strictEqual(isa.ok, false);
  assert.strictEqual(isa.errors[0].code, 'nostack');
});

test('instruction width follows the design and encode/decode round-trip', () => {
  const isa = CPU.buildISA(classic);
  assert.strictEqual(isa.width, isa.opBits + 2 * isa.regBits + isa.immBits);
  const w = CPU.encode(isa, isa.byMn.ADDI, 5, 3, 77);
  const d = CPU.decode(w, isa);
  assert.deepStrictEqual([d.e.m, d.rd, d.rs, d.imm], ['ADDI', 5, 3, 77]);
  assert.strictEqual(CPU.disasm(w, isa), 'ADDI R5, 77');
  assert.ok(w < Math.pow(2, isa.width));
});

test('assembler errors are specific and carry line numbers', () => {
  const cfg = nano;
  const bad = (src) => CPU.assemble(src, cfg).errors[0];
  assert.strictEqual(bad('FOO R0').code, 'unknownop');
  assert.strictEqual(bad('MUL R0, R1').code, 'notenabled');
  assert.strictEqual(bad('ADD R0').code, 'argcount');
  assert.strictEqual(bad('ADD R0, R9').code, 'regrange');
  assert.strictEqual(bad('LDI R0, 99').code, 'bigconst');
  assert.strictEqual(bad('LDI R0, 20').code, 'bigconst'); // 20 > 15 on a 4-bit CPU
  assert.strictEqual(bad('JMP nowhere').code, 'undef');
  assert.strictEqual(bad('a: NOP\na: NOP').code, 'duplabel');
  assert.strictEqual(bad('LD R0, 5').code, 'needbracket');
  assert.strictEqual(bad('NOP\nNOP\nADD R0, 7').line, 3);
});

test('assembler: labels, forward refs, .equ, expressions, comments, hex/bin/char', () => {
  const src = `
    .equ N, 5
    .equ TOP, N + 2        ; 7
    start: LDI R0, TOP     // comment style two
    LDI R1, 0b101
    LDI R2, 0x0A
    JMP end
    NOP
    end: HLT`;
  const asm = CPU.assemble(src, classic);
  assert.ok(asm.ok, JSON.stringify(asm.errors));
  assert.strictEqual(asm.labels.end, 5);
  const m = new CPU.Machine(classic, asm);
  m.run(1000);
  assert.deepStrictEqual(m.regs.slice(0, 3), [7, 5, 10]);
  const a2 = CPU.assemble("LDI R0, 'A'\nHLT", classic);
  assert.ok(a2.ok);
  const m2 = new CPU.Machine(classic, a2); m2.run(100);
  assert.strictEqual(m2.regs[0], 65);
});

test('assembler: negative constants wrap, .data preloads RAM', () => {
  const asm = CPU.assemble('.data 10, 1, 2, 255\nLDI R0, -1\nLD R1, [11]\nHLT', classic);
  assert.ok(asm.ok, JSON.stringify(asm.errors));
  const m = new CPU.Machine(classic, asm); m.run(100);
  assert.strictEqual(m.regs[0], 255);
  assert.strictEqual(m.regs[1], 2);
  assert.strictEqual(m.mem[12], 255);
});

test('immediate that does not fit the field is a clear error', () => {
  const cfg = Object.assign({}, classic, { immBits: 4 });
  const e = CPU.assemble('JMP 20', cfg).errors[0];
  assert.strictEqual(e.code, 'immfit');
});

test('program longer than ROM is rejected', () => {
  const cfg = Object.assign({}, nano, { immBits: 4 }); // 16 words of ROM
  const src = new Array(17).fill('NOP').join('\n');
  assert.strictEqual(CPU.assemble(src, cfg).errors[0].code, 'toolong');
});

// ---------------------------------------------------------------- machine
function run(cfg, src, init) {
  const r = CPU.runProgram(cfg, src, init, 100000);
  assert.ok(r.ok, JSON.stringify(r.asm.errors));
  return r.machine;
}

test('flags: carry, borrow, zero, negative', () => {
  let m = run(classic, 'LDI R0, 200\nLDI R1, 100\nADD R0, R1\nHLT');
  assert.strictEqual(m.regs[0], 44); assert.strictEqual(m.c, 1); assert.strictEqual(m.z, 0);
  m = run(classic, 'LDI R0, 5\nLDI R1, 7\nSUB R0, R1\nHLT');
  assert.strictEqual(m.regs[0], 254); assert.strictEqual(m.c, 1); assert.strictEqual(m.n, 1);
  m = run(classic, 'LDI R0, 7\nCMPI R0, 7\nHLT');
  assert.strictEqual(m.z, 1); assert.strictEqual(m.c, 0); assert.strictEqual(m.regs[0], 7);
  m = run(classic, 'LDI R0, 255\nINC R0\nHLT');
  assert.strictEqual(m.regs[0], 0); assert.strictEqual(m.z, 1); assert.strictEqual(m.c, 1);
});

test('moves and loads do not change flags', () => {
  const m = run(classic, 'LDI R0, 0\nCMPI R0, 0\nLDI R1, 9\nMOV R2, R1\nHLT');
  assert.strictEqual(m.z, 1);
});

test('shifts and logic', () => {
  let m = run(classic, 'LDI R0, 129\nSHL R0\nHLT');
  assert.strictEqual(m.regs[0], 2); assert.strictEqual(m.c, 1);
  m = run(classic, 'LDI R0, 5\nSHR R0\nHLT');
  assert.strictEqual(m.regs[0], 2); assert.strictEqual(m.c, 1);
  m = run(classic, 'LDI R0, 12\nLDI R1, 10\nAND R0, R1\nHLT');
  assert.strictEqual(m.regs[0], 8);
  m = run(classic, 'LDI R0, 12\nLDI R1, 10\nXOR R0, R1\nHLT');
  assert.strictEqual(m.regs[0], 6);
  m = run(classic, 'LDI R0, 15\nNOT R0\nHLT');
  assert.strictEqual(m.regs[0], 240);
});

test('16-bit CPU arithmetic', () => {
  const cfg = { bits: 16, regs: 4, immBits: 16, memWords: 1024, stack: 4, ops: CPU.ALL };
  const m = run(cfg, 'LDI R0, 40000\nLDI R1, 30000\nADD R0, R1\nHLT');
  assert.strictEqual(m.regs[0], 70000 - 65536); assert.strictEqual(m.c, 1);
});

test('CALL / RET / PUSH / POP and stack errors', () => {
  let m = run(classic, `
    LDI R0, 1
    CALL f
    OUT R0
    HLT
  f: ADDI R0, 41
    RET`);
  assert.strictEqual(m.out[0].v, 42);
  m = run(classic, 'LDI R0, 9\nPUSH R0\nLDI R0, 0\nPOP R1\nHLT');
  assert.strictEqual(m.regs[1], 9);
  m = run(classic, 'f: CALL f');
  assert.strictEqual(m.error.code, 'stackover');
  m = run(classic, 'RET');
  assert.strictEqual(m.error.code, 'stackunder');
});

test('runtime errors: running off the end, memory range, illegal opcode, no input', () => {
  assert.strictEqual(run(classic, 'NOP').error.code, 'pcrun');
  assert.strictEqual(run(classic, 'LDI R0, 255\nLDX R1, [R0]\nHLT').error, null); // 255 < 256
  const small = Object.assign({}, classic, { memWords: 16 });
  assert.strictEqual(run(small, 'LDI R0, 100\nLDX R1, [R0]\nHLT').error.code, 'memrange');
  assert.strictEqual(run(classic, 'IN R0\nHLT').error.code, 'noinput');
  const isa = CPU.buildISA(classic);
  const m = new CPU.Machine(classic, { words: [CPU.encode(isa, 60, 0, 0)], isa });
  m.step();
  assert.strictEqual(m.error.code, 'illegal');
});

test('timing: multi-cycle vs single-cycle design trade-off', () => {
  const multi = Object.assign({}, classic, { micro: 'multi' });
  const single = Object.assign({}, classic, { micro: 'single' });
  const prog = 'LDI R0, 3\nloop: DEC R0\nJNZ loop\nHLT';
  const a = run(multi, prog), b = run(single, prog);
  assert.ok(a.cycles > b.cycles);
  assert.strictEqual(b.cycles, b.instrs);
  const ca = CPU.cost(multi), cb = CPU.cost(single);
  assert.ok(ca.mhz > cb.mhz, 'multi-cycle clocks faster');
  assert.ok(a.cycles * ca.periodNs < b.cycles * cb.periodNs * 1.6);
});

test('cost grows with every design choice', () => {
  const base = CPU.cost(classic).gates;
  assert.ok(CPU.cost(Object.assign({}, classic, { bits: 16 })).gates > base);
  assert.ok(CPU.cost(Object.assign({}, classic, { regs: 16 })).gates > base);
  assert.ok(CPU.cost(Object.assign({}, classic, { memWords: 1024 })).gates > base);
  assert.ok(CPU.cost(Object.assign({}, classic, { stack: 16 })).gates > base);
  assert.ok(CPU.cost(nano).gates < 1100);
  assert.ok(CPU.cost(CPU.PRESETS.full8).gates > base);
});

test('machine is deterministic and reset restores the initial state', () => {
  const asm = CPU.assemble(SRC.C4, classic);
  const a = new CPU.Machine(classic, asm, { input: [10] }); a.run(100000);
  const b = new CPU.Machine(classic, asm, { input: [10] }); b.run(100000);
  assert.deepStrictEqual(a.out, b.out);
  assert.strictEqual(a.cycles, b.cycles);
  a.reset();
  assert.strictEqual(a.cycles, 0); assert.strictEqual(a.out.length, 0);
  a.input = [10]; a.run(100000);
  assert.deepStrictEqual(a.out, b.out);
});

test('breakpoints stop before the instruction and can be resumed', () => {
  const asm = CPU.assemble('LDI R0, 1\nLDI R0, 2\nLDI R0, 3\nHLT', classic);
  const m = new CPU.Machine(classic, asm);
  let r = m.run(1000, { 2: true });
  assert.strictEqual(r.reason, 'break'); assert.strictEqual(m.pc, 2); assert.strictEqual(m.regs[0], 2);
  r = m.run(1000, { 2: true });
  assert.strictEqual(r.reason, 'halt'); assert.strictEqual(m.regs[0], 3);
});

test('4-bit CPU wraps at 16', () => {
  const m = run(nano, 'LDI R0, 15\nINC R0\nHLT');
  assert.strictEqual(m.regs[0], 0); assert.strictEqual(m.c, 1);
});

test('ISA warnings: no HLT, narrow immediates, unreachable RAM', () => {
  const isa = CPU.buildISA({ bits: 8, regs: 4, immBits: 5, memWords: 256, stack: 0, ops: ['LDI', 'LD', 'JMP'] });
  const codes = isa.warnings.map((w) => w.code);
  assert.ok(codes.includes('nohlt') && codes.includes('smallimm') && codes.includes('directreach'), codes.join());
});

// ---------------------------------------------------------------- help-system content
const Sol = require('../src/solutions.js');
test('every CPU mission solution is declared with a verified CPU kind', () => {
  Mi.CPU.forEach((m) => { assert.ok(Sol.CPU[m.id]); assert.ok(['nano', 'lean', 'tiny'].includes(Sol.CPU_NEEDS[m.id])); });
});
test('every logic mission has a formula recipe', () => {
  Mi.LOGIC.forEach((m) => assert.ok(Sol.FORMULA[m.id], m.id));
});
for (const ex of Sol.EXAMPLES) {
  test('help example "' + ex.id + '" runs and prints the promised output', () => {
    const r = CPU.runProgram(classic, ex.code, { input: ex.input }, 100000);
    assert.ok(r.ok, JSON.stringify(r.asm.errors));
    assert.strictEqual(r.machine.error, null);
    assert.deepStrictEqual(r.machine.out.map((o) => o.v), ex.expect);
    if (ex.minCycles) assert.ok(r.machine.cycles >= ex.minCycles, 'cycles ' + r.machine.cycles);
  });
}
