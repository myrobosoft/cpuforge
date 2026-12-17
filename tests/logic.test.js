'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');
const Mi = require('../src/missions.js');

const mission = (id) => Mi.LOGIC.find((m) => m.id === id);
const byName = (c, name) => c.nodes.find((n) => n.name === name);

const { REF, build } = require('./ref_logic.js');

for (const id of Object.keys(REF)) {
  test('logic mission ' + id + ' reference solution passes', () => {
    const { m, c } = build(id, REF[id]);
    const r = Mi.checkLogic(m, c);
    assert.deepStrictEqual(r.messages, [], JSON.stringify(r.messages) + JSON.stringify(r.rows.filter((x) => !x.ok)));
    assert.ok(r.ok, 'rows: ' + JSON.stringify(r.rows.filter((x) => !x.ok)));
    assert.ok(r.achievements.lean, id + ' cost ' + r.transistors + ' > par ' + m.par);
    assert.strictEqual(r.warnings.length, 0, JSON.stringify(r.warnings));
  });
}

test('every logic mission has a reference solution', () => {
  Mi.LOGIC.forEach((m) => assert.ok(REF[m.id], 'missing ref for ' + m.id));
});

test('an empty board fails and a wrong circuit fails with row details', () => {
  const m = mission('L1');
  const c = Mi.boardFor(m);
  let r = Mi.checkLogic(m, c);
  assert.strictEqual(r.ok, false);
  const wrong = Mi.boardFor(m);
  const nm = {}; wrong.nodes.forEach((x) => { nm[x.name] = x; });
  L.addWire(wrong, L.gate(wrong, 'OR', nm.A, nm.B).id, nm.Y.id, 0);
  r = Mi.checkLogic(m, wrong);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.rows.filter((x) => !x.ok).length, 2); // 01 and 10 are wrong
});

test('disallowed gates and missing IO are reported', () => {
  const m = mission('L2');
  const c = Mi.boardFor(m);
  const nm = {}; c.nodes.forEach((x) => { nm[x.name] = x; });
  L.addWire(c, L.gate(c, 'XOR', nm.A, nm.B).id, nm.Y.id, 0);
  let r = Mi.checkLogic(m, c);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.messages[0].code, 'badgate');
  const c2 = Mi.boardFor(m);
  L.removeNode(c2, byName(c2, 'Y').id);
  r = Mi.checkLogic(m, c2);
  assert.strictEqual(r.messages[0].code, 'missingio');
});

test('floating inputs read as 0 and are reported', () => {
  const c = L.create();
  const g = L.addNode(c, 'NOT', 0, 0);
  const o = L.addNode(c, 'OUT', 100, 0, { name: 'O' });
  L.addWire(c, g.id, o.id, 0);
  assert.strictEqual(L.validate(c).length, 1);
  assert.strictEqual(new L.Sim(c).get('O'), 1);
});

test('an inverter ring oscillates and is detected', () => {
  const c = L.create();
  const g = L.addNode(c, 'NOT', 0, 0);
  L.addWire(c, g.id, g.id, 0);
  const s = new L.Sim(c);
  assert.strictEqual(s.oscillating, true);
});

test('shift register samples old values (no race)', () => {
  const c = L.create();
  const clk = L.addNode(c, 'CLK', 0, 0, { name: 'CLK' });
  const d = L.addNode(c, 'IN', 0, 50, { name: 'D' });
  const f1 = L.addNode(c, 'DFF', 100, 0), f2 = L.addNode(c, 'DFF', 200, 0);
  L.addWire(c, d.id, f1.id, 0); L.addWire(c, f1.id, f2.id, 0);
  L.addWire(c, clk.id, f1.id, 1); L.addWire(c, clk.id, f2.id, 1);
  const s = new L.Sim(c);
  s.update({ D: 1 }); s.pulse('CLK');
  assert.strictEqual(s.valueOf(f1.id), 1);
  assert.strictEqual(s.valueOf(f2.id), 0); // must NOT have raced through
  s.pulse('CLK');
  assert.strictEqual(s.valueOf(f2.id), 1);
});

test('cost counts transistors', () => {
  const c = L.create();
  L.addNode(c, 'NAND', 0, 0); L.addNode(c, 'XOR', 0, 0); L.addNode(c, 'DFF', 0, 0); L.addNode(c, 'IN', 0, 0);
  assert.strictEqual(L.cost(c).transistors, 4 + 12 + 20);
});

test('a wire replaces any existing wire on the same input pin', () => {
  const c = L.create();
  const a = L.addNode(c, 'IN', 0, 0), b = L.addNode(c, 'IN', 0, 0), g = L.addNode(c, 'NOT', 0, 0);
  L.addWire(c, a.id, g.id, 0); L.addWire(c, b.id, g.id, 0);
  assert.strictEqual(c.wires.length, 1);
  assert.strictEqual(c.wires[0].from, b.id);
  assert.throws(() => L.addWire(c, g.id, a.id, 0)); // IN has no input pin
});
