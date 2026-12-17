const test = require('node:test'), assert = require('node:assert'), W = require('../src/wave.js'), CPU = require('../src/cpu.js');
const C = CPU.normalize(CPU.PRESETS.classic8), isa = CPU.buildISA(C);
const prog = (s) => CPU.assemble(s, C, isa);
const SUM = '  LDI R0, 3\n  LDI R1, 0\nl:\n  ADD R1, R0\n  DEC R0\n  JNZ l\n  OUT R1\n  HLT\n';
test('CPU trace: monotonic times, final register values equal the machine, PC and INSTR rows are consistent', () => {
  const a = prog(SUM), t = W.cpuTrace(C, a, {}, 100), m = new CPU.Machine(C, a, {}); while (!m.halted && !m.error) m.step();
  assert.strictEqual(t.end, m.cycles); assert.ok(t.halted);
  for (const s of t.signals) for (let i = 1; i < s.ch.length; i++) assert.ok(s.ch[i][0] > s.ch[i - 1][0], s.name + ' strictly increasing');
  for (let i = 0; i < 8; i++) assert.strictEqual(W.valueAt(t.signals.find((s) => s.name === 'R' + i), t.end), m.regs[i]);
  assert.strictEqual(W.valueAt(t.signals.find((s) => s.name === 'OUT'), t.end), 6);
  const pc = t.signals.find((s) => s.name === 'PC'), ins = t.signals.find((s) => s.name === 'INSTR');
  assert.strictEqual(W.valueAt(pc, 0), 0); assert.strictEqual(W.valueAt(ins, 0), 'LDI'); assert.strictEqual(W.valueAt(ins, 6), 'ADD');
});
test('CPU trace: multi-cycle instructions occupy their real number of cycles; single-cycle CPUs take one each', () => {
  const a = prog('  LDI R0, 1\n  LD R1, [0]\n  HLT\n'), t = W.cpuTrace(C, a, {}, 50); const ins = t.signals.find((s) => s.name === 'INSTR');
  assert.strictEqual(W.valueAt(ins, 2), 'LDI'); assert.strictEqual(W.valueAt(ins, 3), 'LD'); assert.strictEqual(W.valueAt(ins, 7), 'HLT');
  const S = CPU.normalize(Object.assign({}, CPU.PRESETS.classic8, { micro: 'single' })), a2 = CPU.assemble('  LDI R0, 1\n  LD R1, [0]\n  HLT\n', S, CPU.buildISA(S)); assert.strictEqual(W.cpuTrace(S, a2, {}, 50).end, 3);
});
test('step limit, runtime error and flags are traced', () => {
  const t = W.cpuTrace(C, prog('l:\n  JMP l\n'), {}, 20); assert.strictEqual(t.steps, 20); assert.ok(!t.halted);
  const e = W.cpuTrace(C, prog('  LDI R0, 1\n'), {}, 20); assert.ok(e.error);
  const f = W.cpuTrace(C, prog('  LDI R0, 1\n  DEC R0\n  HLT\n'), {}, 20); assert.strictEqual(W.valueAt(f.signals.find((s) => s.name === 'Z'), f.end), 1);
});
test('VCD export: header, variable declarations, time-ordered value changes, text rows skipped', () => {
  const v = W.toVCD(W.cpuTrace(C, prog(SUM), {}, 100)), lines = v.split('\n');
  assert.ok(lines.includes('$enddefinitions $end') && lines.includes('$timescale 1ns $end'));
  assert.ok(/\$var wire 8 \S+ R1 \$end/.test(v) && /\$var wire 1 \S+ Z \$end/.test(v) && !/INSTR/.test(v) && !/CLK/.test(v));
  const times = lines.filter((l) => /^#\d+$/.test(l)).map((l) => +l.slice(1)); assert.ok(times.length > 5); for (let i = 1; i < times.length; i++) assert.ok(times[i] > times[i - 1]);
  assert.ok(/^b110 \S+$/m.test(v), 'R1 reaches 6 (binary 110)');
});
test('PLC trace mirrors the recorded scans', () => {
  const hist = [{ I: 0, Q: 0, T: [0] }, { I: 1, Q: 0, T: [0] }, { I: 1, Q: 1, T: [1] }, { I: 0, Q: 1, T: [1] }];
  const t = W.plcTrace(hist, { inn: ['I0 Start'], out: ['Q0 Motor'] }); assert.strictEqual(t.end, 4);
  const q = t.signals.find((s) => s.name === 'Q0'); assert.deepStrictEqual(q.ch, [[0, 0], [2, 1]]); assert.ok(t.signals.some((s) => s.name === 'T0'));
});
