'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');
const Mi = require('../src/missions.js');
const { REF, build } = require('./ref_logic.js');

// full adder from mission L4 reference, then packed
function fullAdderBlock() {
  const { c } = build('L4', REF.L4);
  return L.makeBlock(c, 'FA');
}

test('a packed full adder behaves like the circuit it was made from, in any context', () => {
  const def = fullAdderBlock(); L.setLib({ [def.id]: def });
  assert.deepStrictEqual(def.ins.map((p) => p.name), ['A', 'B', 'Cin']);
  assert.deepStrictEqual(def.outs.map((p) => p.name).sort(), ['Cout', 'S']);
  // 2-bit adder from two blocks
  const c = L.create(), a0 = L.addNode(c, 'IN', 0, 0, { name: 'A0' }), b0 = L.addNode(c, 'IN', 0, 20, { name: 'B0' }),
    a1 = L.addNode(c, 'IN', 0, 40, { name: 'A1' }), b1 = L.addNode(c, 'IN', 0, 60, { name: 'B1' }), z = L.addNode(c, 'LOW', 0, 80);
  const f0 = L.addNode(c, 'BLK', 100, 0, { blk: def.id }), f1 = L.addNode(c, 'BLK', 200, 0, { blk: def.id });
  const si = def.outs.findIndex((p) => p.name === 'S'), ci = def.outs.findIndex((p) => p.name === 'Cout');
  const pin = (name) => def.ins.findIndex((p) => p.name === name);
  L.addWire(c, a0.id, f0.id, pin('A')); L.addWire(c, b0.id, f0.id, pin('B')); L.addWire(c, z.id, f0.id, pin('Cin'));
  L.addWire(c, a1.id, f1.id, pin('A')); L.addWire(c, b1.id, f1.id, pin('B')); L.addWire(c, f0.id, f1.id, pin('Cin'), ci);
  const outs = ['S0', 'S1', 'C'].map((nm, i) => L.addNode(c, 'OUT', 400, i * 30, { name: nm }));
  L.addWire(c, f0.id, outs[0].id, 0, si); L.addWire(c, f1.id, outs[1].id, 0, si); L.addWire(c, f1.id, outs[2].id, 0, ci);
  const sim = new L.Sim(c);
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
    sim.update({ A0: x & 1, A1: x >> 1, B0: y & 1, B1: y >> 1 });
    const got = sim.get('S0') + 2 * sim.get('S1') + 4 * sim.get('C');
    assert.strictEqual(got, x + y, x + '+' + y);
  }
  // cost counts the gates inside, twice
  const one = L.cost(build('L4', REF.L4).c).transistors;
  assert.strictEqual(L.cost(c).transistors, 2 * one);
  assert.strictEqual(sim.valueOf(f1.id, ci), sim.get('C'));
  L.setLib({});
});

test('sequential blocks keep state and obey the clock passed through the block pins', () => {
  const { c } = build('S2', REF.S2); // T flip-flop mission
  const def = L.makeBlock(c, 'TFF'); L.setLib({ [def.id]: def });
  const top = L.create(), t = L.addNode(top, 'IN', 0, 0, { name: 'T' }), clk = L.addNode(top, 'CLK', 0, 40, { name: 'CLK' }),
    b = L.addNode(top, 'BLK', 100, 0, { blk: def.id }), q = L.addNode(top, 'OUT', 300, 0, { name: 'Q' });
  def.ins.forEach((p, i) => L.addWire(top, (p.type === 'CLK' ? clk : t).id, b.id, i));
  L.addWire(top, b.id, q.id, 0, 0);
  const sim = new L.Sim(top);
  assert.strictEqual(sim.get('Q'), 0);
  sim.update({ T: 1 }); sim.pulse('CLK'); assert.strictEqual(sim.get('Q'), 1);
  sim.pulse('CLK'); assert.strictEqual(sim.get('Q'), 0);
  sim.update({ T: 0 }); sim.pulse('CLK'); assert.strictEqual(sim.get('Q'), 0);
  L.setLib({});
});

test('makeBlock rejects boards without outputs or with duplicate pin names', () => {
  const c = L.create(); L.addNode(c, 'IN', 0, 0, { name: 'A' });
  assert.throws(() => L.makeBlock(c, 'x'), (e) => e.code === 'noout');
  const d = L.create(); L.addNode(d, 'IN', 0, 0, { name: 'A' }); L.addNode(d, 'OUT', 9, 0, { name: 'A' });
  assert.throws(() => L.makeBlock(d, 'x'), (e) => e.code === 'dupname');
});

test('a block whose definition is missing is harmless (outputs read 0)', () => {
  L.setLib({});
  const c = L.create(), i = L.addNode(c, 'IN', 0, 0, { name: 'A' }), b = L.addNode(c, 'BLK', 10, 0, { blk: 'gone' }), o = L.addNode(c, 'OUT', 20, 0, { name: 'Y' });
  assert.throws(() => L.addWire(c, i.id, b.id, 0)); // no pins
  L.addWire(c, i.id, o.id, 0);
  assert.strictEqual(new L.Sim(c).get('Y'), 0);
  assert.strictEqual(L.cost(c).transistors, 0);
});

test('mission checker sees through blocks: allowed-gate rules apply to the gates inside', () => {
  const { c } = build('L1', REF.L1);           // AND block
  const def = L.makeBlock(c, 'AND-blk'); L.setLib({ [def.id]: def });
  const m2 = Mi.LOGIC.find((m) => m.id === 'L2'); // NAND only
  const board = Mi.boardFor(m2), nm = {}; board.nodes.forEach((n) => { nm[n.name] = n; });
  const b = L.addNode(board, 'BLK', 200, 100, { blk: def.id });
  L.addWire(board, nm.A.id, b.id, def.ins.findIndex((p) => p.name === 'A')); L.addWire(board, nm.B.id, b.id, def.ins.findIndex((p) => p.name === 'B'));
  L.addWire(board, b.id, nm.Y.id, 0, 0);
  const r = Mi.checkLogic(m2, board);
  assert.strictEqual(r.ok, false); assert.strictEqual(r.messages[0].code, 'badgate'); // AND hidden in the block is still an AND
  const m1 = Mi.LOGIC.find((m) => m.id === 'L1'), b1 = Mi.boardFor(m1), n1 = {}; b1.nodes.forEach((n) => { n1[n.name] = n; });
  const bb = L.addNode(b1, 'BLK', 200, 100, { blk: def.id });
  L.addWire(b1, n1.A.id, bb.id, def.ins.findIndex((p) => p.name === 'A')); L.addWire(b1, n1.B.id, bb.id, def.ins.findIndex((p) => p.name === 'B'));
  L.addWire(b1, bb.id, n1.Y.id, 0, 0);
  assert.ok(Mi.checkLogic(m1, b1).ok);
  L.setLib({});
});
