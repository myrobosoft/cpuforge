'use strict';
const test = require('node:test'), assert = require('node:assert'), C = require('../src/cluster.js');
const T = (id) => C.TASKS.find((t) => t.id === id);
const G2 = { cols: 2, rows: 1, inCore: [0, 0], outCore: [1, 0] };

test('reference programs earn all three stars on every mission', () => {
  for (const t of C.TASKS) { const j = C.judge(t, t.ref); assert.deepStrictEqual(j.stars, [true, true, true], t.id + ' ' + JSON.stringify(j.tests)); }
});
test('ports block: a value written to a neighbour is delivered in order, one at a time', () => {
  const r = C.run(G2, ['MOV IN, E', 'MOV W, OUT'], [5, 6, 7], 3, 100);
  assert.strictEqual(r.status, 'done'); assert.deepStrictEqual(r.out, [5, 6, 7]);
});
test('a read and a write rendezvous: the writer waits until the neighbour takes the value', () => {
  const m = new C.Machine(G2, ['MOV 9, E', 'NOP\nNOP\nNOP\nMOV W, OUT'], []);
  m.step(); assert.strictEqual(m.cores[0].state, 'wwait');   // offered, nobody took it yet
  for (let i = 0; i < 6 && m.out.length < 1; i++) m.step(1);
  assert.deepStrictEqual(m.out, [9]);
});
test('two cores that both wait to read deadlock and the machine says so', () => {
  const r = C.run(G2, ['MOV E, X', 'MOV W, X'], [], 1, 100); assert.strictEqual(r.status, 'deadlock');
});
test('a program that never produces enough output times out', () => {
  const r = C.run(G2, ['L: JMP L', 'NOP'], [], 1, 50); assert.strictEqual(r.status, 'timeout'); assert.strictEqual(r.cycles, 50);
});
test('compile errors carry core, line and a code', () => {
  const e = (src0, src1) => C.run(G2, [src0, src1 || ''], [1], 1, 10).errors;
  assert.ok(e('MOV IN, N').some((x) => x.code === 'noport' && x.core === 0 && x.line === 1));
  assert.ok(e('', 'MOV IN, X').some((x) => x.code === 'noin' && x.core === 1));
  assert.ok(e('MOV 1, OUT').some((x) => x.code === 'noout'));
  assert.ok(e('FOO 1').some((x) => x.code === 'unknown'));
  assert.ok(e('MOV 1').some((x) => x.code === 'argc'));
  assert.ok(e('ADD 1, E').some((x) => x.code === 'regdst'));
  assert.ok(e('JMP nowhere').some((x) => x.code === 'nolabel'));
  assert.ok(e('MOV 5000, X').some((x) => x.code === 'range'));
  assert.ok(e(new Array(11).fill('NOP').join('\n')).some((x) => x.code === 'toolong'));
});
test('arithmetic, swap, negate, conditional jumps and clamping', () => {
  const one = { cols: 1, rows: 1, inCore: [0, 0], outCore: [0, 0] };
  const a = C.run(one, ['MOV IN, X\nNEG\nSWP\nMOV 10, X\nADD Y, X\nMOV X, OUT'], [4], 1, 100);   // X = -4 -> Y; X = 10 + Y
  assert.deepStrictEqual(a.out, [6]);
  const c = C.run(one, ['MOV 999, X\nADD 999, X\nMOV X, OUT\nMOV -999, X\nSUB 999, X\nMOV X, OUT'], [], 2, 50); assert.deepStrictEqual(c.out, [999, -999]);
  const d = C.run(one, ['MOV IN, X\nJGZ p\nJLZ n\nMOV 0, OUT\nJMP s\np: MOV 1, OUT\nJMP s\nn: MOV -1, OUT\ns: NOP'], [5, -3, 0], 3, 100); assert.deepStrictEqual(d.out, [1, -1, 0]);
  const e = C.run(one, ['MOV IN, X\nJEZ z\nMOV 7, OUT\nJMP s\nz: MOV 8, OUT\ns: NOP'], [0, 2], 2, 60); assert.deepStrictEqual(e.out, [8, 7]);
});
test('the machine is deterministic and snapshots restore exactly', () => {
  const t = T('C2'), a = C.run(t.grid, t.ref, t.visible[0], 10, 3000), b = C.run(t.grid, t.ref, t.visible[0], 10, 3000);
  assert.deepStrictEqual([a.cycles, a.out], [b.cycles, b.out]);
  const m = new C.Machine(t.grid, t.ref, t.visible[0]); for (let i = 0; i < 40; i++) m.step(10);
  const snap = m.snapshot(); for (let i = 0; i < 30; i++) m.step(10); const later = m.snapshot();
  m.restore(snap); for (let i = 0; i < 30; i++) m.step(10); assert.deepStrictEqual(m.snapshot(), later);
});
test('C2: one core is slow — the reference grid beats the single-core reference on every test', () => {
  const t = T('C2'); const sets = t.visible.concat(t.hidden);
  sets.forEach((inp, n) => { const multi = C.run(t.grid, t.ref, inp, inp.length, 3000).cycles, one = C.run(t.single, t.refSingle, inp, inp.length, 3000).cycles; assert.ok(multi < one, 'test ' + n + ': ' + multi + ' vs ' + one); });
  const big = t.hidden[2], m = C.run(t.grid, t.ref, big, big.length, 3000).cycles, o = C.run(t.single, t.refSingle, big, big.length, 3000).cycles; assert.ok(o / m > 1.5, 'speedup ' + (o / m));
  const sj = C.judgeSingle(t, t.refSingle[0]); assert.ok(sj.ok);
});
test('wrong programs are rejected with the right verdict', () => {
  const t3 = T('C3'), noFilter = C.judge(t3, ['MOV IN, E', t3.ref[1]]); assert.ok(!noFilter.ok); assert.strictEqual(noFilter.tests[0].verdict, 'WA');
  const t2 = T('C2'), swapped = t2.ref.slice(); swapped[3] = 'MOV W, OUT\nMOV N, OUT'; const sw = C.judge(t2, swapped); assert.ok(!sw.ok && sw.tests[0].verdict === 'WA');
  const stuck = C.judge(t2, ['MOV IN, E\nMOV IN, S', t2.ref[1], t2.ref[2], 'MOV W, OUT']); assert.ok(!stuck.ok && stuck.tests[0].verdict !== 'AC');
  assert.strictEqual(C.judge(T('C1'), ['FOO', '']).stage, 'asm');
});
test('stars: hidden tests catch a hard-coded answer; a serial multi-core is correct but not fast; bloat misses the compact star', () => {
  const t1 = T('C1'), cheat = C.judge(t1, ['MOV IN, E', 'MOV W, X\nADD X, X\nADD 1, X\nMOV X, OUT']); assert.deepStrictEqual(cheat.stars.slice(0, 2), [true, true]);
  const t2 = T('C2'), serial = ['MOV IN, E', t2.ref[1], 'NOP', 'MOV N, OUT']; serial[3] = 'MOV N, OUT';
  const j = C.judge(t2, ['MOV IN, E', t2.ref[1], 'NOP', 'MOV N, OUT']); assert.ok(j.stars[1] === true && j.stars[2] === false, JSON.stringify(j.stars));
  const t3 = T('C3'), bloated = C.judge(t3, [t3.ref[0] + '\nNOP\nNOP', t3.ref[1]]); assert.deepStrictEqual(bloated.stars, [true, true, false]);
});
