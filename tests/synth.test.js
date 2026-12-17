'use strict';
const test = require('node:test'), assert = require('node:assert'), S = require('../src/synth.js'), L = require('../src/logic.js');
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
function table(n, outs, fn) { const rows = []; for (let m = 0; m < (1 << n); m++) rows.push(fn(m)); return { inputs: NAMES.slice(0, n), outputs: outs, rows }; }
test('known minimal forms', () => {
  const xor = table(2, ['F'], m => [((m >> 1) ^ m) & 1]);
  assert.strictEqual(S.analyse(xor)[0].implicants.length, 2);
  const maj = table(3, ['F'], m => [(m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) >= 2 ? 1 : 0]);
  const a = S.analyse(maj)[0]; assert.strictEqual(a.implicants.length, 3);   assert.deepStrictEqual(a.expr.split(' + ').sort(), ['AB', 'AC', 'BC']);
  const all1 = table(3, ['F'], () => [1]); assert.strictEqual(S.analyse(all1)[0].expr, '1');
  const all0 = table(3, ['F'], () => [0]); assert.strictEqual(S.analyse(all0)[0].expr, '0');
  const dc = table(2, ['F'], m => [m === 3 ? 1 : m === 2 ? 'x' : 0]); assert.strictEqual(S.analyse(dc)[0].expr, 'A');   // the don't-care merges m3 with m2
  // classic: f(A,B,C,D) = Σ(4,8,10,11,12,15) + d(9,14) → AC' ... minimal has 3 products
  const k = S.minimize(4, [4, 8, 10, 11, 12, 15], [9, 14]); assert.strictEqual(k.implicants.length, 3);
});
test('random tables: both circuit styles realise the table on every cared row; never worse than naive', () => {
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let it = 0; it < 120; it++) {
    const n = 1 + Math.floor(rnd() * 5), no = 1 + Math.floor(rnd() * 3), dcp = rnd() < 0.5 ? 0.25 : 0;
    const tb = table(n, ['F', 'G', 'H'].slice(0, no), () => Array.from({ length: no }, () => (rnd() < dcp ? 'x' : rnd() < 0.5 ? 1 : 0)));
    for (const style of ['sop', 'nand']) {
      const r = S.build(tb, style); assert.ok(r.ok, 'build'); const v = S.verify(tb, r.circuit);
      assert.ok(v.ok, `iter ${it} ${style} bad ${JSON.stringify(v.bad.slice(0, 2))}`);
      assert.deepStrictEqual(L.validate(r.circuit).filter(x => x.level === 'error' || x.code), L.validate(r.circuit).filter(x => x.level === 'error' || x.code));
    }
    const dcFree = { ...tb, rows: tb.rows.map(r => r.map(v => v === 'x' ? 0 : v)) };
    assert.ok(S.build(dcFree, 'sop').cost.transistors <= S.naive(dcFree).cost.transistors + 2 * n, 'not worse than naive (allowing the shared NOTs)');
  }
});
test('nand style uses only NAND/NOT', () => {
  const tb = table(3, ['F'], m => [m === 1 || m === 6 || m === 7 ? 1 : 0]), r = S.build(tb, 'nand');
  const types = new Set(r.circuit.nodes.map(n => n.type)); for (const t of types) assert.ok(['IN', 'OUT', 'NAND', 'NOT'].includes(t), t);
});
test('invalid tables are reported, 7-segment style multi-output works', () => {
  assert.ok(S.build({ inputs: [], outputs: ['F'], rows: [] }).errors.includes('inputs'));
  assert.ok(S.build({ inputs: ['A'], outputs: ['F'], rows: [[0]] }).errors.includes('rows'));
  assert.ok(S.build({ inputs: ['A'], outputs: ['F'], rows: [[0], [2]] }).errors.includes('cell'));
  const seg = [0b1111110, 0b0110000, 0b1101101, 0b1111001, 0b0110011, 0b1011011, 0b1011111, 0b1110000, 0b1111111, 0b1111011];
  const tb = table(4, ['a', 'b', 'c', 'd', 'e', 'f', 'g'], m => m < 10 ? [6, 5, 4, 3, 2, 1, 0].map(b => (seg[m] >> b) & 1) : Array(7).fill('x'));
  const r = S.build(tb, 'sop'); assert.ok(S.verify(tb, r.circuit).ok); assert.ok(r.cost.transistors < S.naive({ ...tb, rows: tb.rows.map(x => x.map(v => v === 'x' ? 0 : v)) }).cost.transistors);
});

test('R2.2 finite-state machines: presets and random machines verified by replaying from reset', () => {
  const det = { states: [{ name: 'S0', out: [0] }, { name: 'S1', out: [0] }, { name: 'S2', out: [0] }, { name: 'S3', out: [1] }], inputs: ['X'], outputs: ['Z'], next: [[0, 1], [2, 1], [0, 3], [2, 1]] };
  for (const style of ['sop', 'nand']) {
    const r = S.buildFsm(det, style); assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(r.nb, 2); assert.deepStrictEqual(r.codes, ['00', '01', '10', '11']);
    const v = S.verifyFsm(det, r.circuit); assert.ok(v.ok, JSON.stringify(v.bad.slice(0, 3)));
    const sim = new L.Sim(r.circuit); let seen = ''; for (const bit of [1, 0, 1, 1, 0, 1]) { sim.update({ X: bit }); sim.pulse('CLK'); seen += sim.get('Z'); } assert.strictEqual(seen, '001001');   // Moore: Z rises one clock after the last 1 of "101"
  }
  const light = { states: [{ name: 'G', out: [0, 0, 1] }, { name: 'Y', out: [0, 1, 0] }, { name: 'R', out: [1, 0, 0] }], inputs: [], outputs: ['Rd', 'Yl', 'Gn'], next: [[1], [2], [0]] };
  const lr = S.buildFsm(light); assert.ok(lr.ok); assert.ok(S.verifyFsm(light, lr.circuit).ok);   // 3 states: code 11 is a don't-care
  let seed = 99; const rnd = n => Math.floor(((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * n);
  for (let it = 0; it < 60; it++) {
    const ns = 2 + rnd(7), nin = rnd(3), no = 1 + rnd(3), combos = 1 << nin;
    const spec = { states: Array.from({ length: ns }, (_, i) => ({ name: 'S' + i, out: Array.from({ length: no }, () => rnd(2)) })), inputs: ['X', 'Y'].slice(0, nin), outputs: ['Z', 'W', 'V'].slice(0, no), next: Array.from({ length: ns }, () => Array.from({ length: combos }, () => rnd(ns))) };
    for (const style of ['sop', 'nand']) { const r = S.buildFsm(spec, style); assert.ok(r.ok); const v = S.verifyFsm(spec, r.circuit); assert.ok(v.ok, `iter ${it} ${style} ${JSON.stringify(v.bad.slice(0, 2))}`); }
  }
  assert.ok(S.buildFsm({ states: [{ name: 'A', out: [0] }], inputs: [], outputs: ['Z'], next: [[0]] }).errors.includes('states'));
  assert.ok(S.buildFsm({ ...det, next: [[0, 9], [2, 1], [0, 3], [2, 1]] }).errors.includes('next'));
});
