'use strict';
const test = require('node:test'), assert = require('node:assert');
const P = require('../src/puzzle.js'), L = require('../src/logic.js'), M = require('../src/missions.js');

function solveWith(mission, build) { const c = M.boardFor(mission); build(c); return M.checkLogic(mission, c); }
const wire = (c, a, b, pin) => L.addWire(c, a, b, pin);
const byName = (c, n) => c.nodes.find(x => x.name === n);

test('an AND puzzle is solved by one AND gate and rated against its par', () => {
  const r = P.build({ title: 'and', ins: ['A', 'B'], outs: ['Y'], rows: [[0], [0], [0], [1]], allowed: 'ALL', par: 6 });
  assert.ok(r.ok, JSON.stringify(r));
  const res = solveWith(r.mission, c => { const g = L.addNode(c, 'AND', 200, 100); wire(c, byName(c, 'A').id, g.id, 0); wire(c, byName(c, 'B').id, g.id, 1); wire(c, g.id, byName(c, 'Y').id, 0); });
  assert.ok(res.ok && res.achievements.correct && res.achievements.lean, JSON.stringify(res.messages));
});
test('a wrong circuit fails, a gate outside the allowed set is refused', () => {
  const r = P.build({ title: 'x', ins: ['A', 'B'], outs: ['Y'], rows: [[0], [1], [1], [0]], allowed: 'NAND', par: 16 }); // XOR, NAND only
  const wrong = solveWith(r.mission, c => { const g = L.addNode(c, 'NAND', 200, 100); wire(c, byName(c, 'A').id, g.id, 0); wire(c, byName(c, 'B').id, g.id, 1); wire(c, g.id, byName(c, 'Y').id, 0); });
  assert.ok(!wrong.ok);
  const illegal = solveWith(r.mission, c => { const g = L.addNode(c, 'XOR', 200, 100); wire(c, byName(c, 'A').id, g.id, 0); wire(c, byName(c, 'B').id, g.id, 1); wire(c, g.id, byName(c, 'Y').id, 0); });
  assert.ok(!illegal.ok && illegal.messages.length);
});
test('row order is the usual binary order (first input = most significant bit)', () => {
  const r = P.build({ ins: ['A', 'B'], outs: ['Y'], rows: [[0], [1], [0], [0]], allowed: 'ALL', par: 20 }); // only A=0,B=1
  assert.deepStrictEqual(r.mission.fn([0, 1]), [1]); assert.deepStrictEqual(r.mission.fn([1, 0]), [0]);
  const res = solveWith(r.mission, c => { const n = L.addNode(c, 'NOT', 150, 60), g = L.addNode(c, 'AND', 250, 100);
    wire(c, byName(c, 'A').id, n.id, 0); wire(c, n.id, g.id, 0); wire(c, byName(c, 'B').id, g.id, 1); wire(c, g.id, byName(c, 'Y').id, 0); });
  assert.ok(res.ok, JSON.stringify(res.rows));
});
test('share codes round trip', () => {
  const spec = { title: 'Mux مولتی', ins: ['S', 'A', 'B'], outs: ['Y', 'Z'], rows: [[0, 1], [1, 0], [0, 0], [1, 1], [0, 1], [0, 0], [1, 1], [1, 0]], allowed: 'BASIC', par: 40 };
  const e = P.encode(spec); assert.ok(e.ok); assert.ok(e.code.length < 400, String(e.code.length));
  const d = P.decode(e.code); assert.ok(d.ok, JSON.stringify(d)); assert.deepStrictEqual(d.spec, P.build(spec).spec);
});
test('bad specs and bad codes are refused with a reason', () => {
  const ok = { ins: ['A'], outs: ['Y'], rows: [[0], [1]], allowed: 'ALL', par: 4 };
  const code = c => P.build(Object.assign({}, ok, c)).errors[0].code;
  assert.strictEqual(code({ ins: [] }), 'nins'); assert.strictEqual(code({ ins: ['A', 'B', 'C', 'D', 'E'] }), 'nins');
  assert.strictEqual(code({ outs: ['A'] }), 'dupname'); assert.strictEqual(code({ ins: ['1x'] }), 'name');
  assert.strictEqual(code({ allowed: 'EVIL' }), 'allowed'); assert.strictEqual(code({ par: 0 }), 'par'); assert.strictEqual(code({ par: 1.5 }), 'par');
  assert.strictEqual(code({ rows: [[0]] }), 'rows'); assert.strictEqual(code({ rows: [[0], [2]] }), 'bits');
  assert.strictEqual(code({ rows: [[0], [0]] }), 'constant'); assert.strictEqual(code({ rows: [[1], [1]] }), 'constant');
  const good = P.encode(ok).code;
  assert.strictEqual(P.decode('hello').errors[0].code, 'format');
  assert.strictEqual(P.decode(good.slice(0, 8) + 'x' + good.slice(9)).errors[0].code, 'check');
  const body = Buffer.from('{"r":[5]}').toString('base64').replace(/=+$/, ''); let h = 7; for (const ch of body) h = (h * 31 + ch.charCodeAt(0)) % 46656;
  assert.strictEqual(P.decode('CFP1.' + body + '.' + h.toString(36)).errors[0].code, 'format');
});
test('every 2-input function with a non-constant table can be solved with BASIC gates (the editor never makes impossible puzzles)', () => {
  for (let f = 1; f < 15; f++) {
    const rows = [0, 1, 2, 3].map(k => [(f >> k) & 1]);
    const r = P.build({ ins: ['A', 'B'], outs: ['Y'], rows, allowed: 'BASIC', par: 40 }); assert.ok(r.ok, 'f=' + f);
    // sum of minterms: AND of (maybe NOT) literals, ORed together
    const res = solveWith(r.mission, c => {
      const A = byName(c, 'A'), B = byName(c, 'B'), Y = byName(c, 'Y'), nA = L.addNode(c, 'NOT', 100, 20), nB = L.addNode(c, 'NOT', 100, 60);
      wire(c, A.id, nA.id, 0); wire(c, B.id, nB.id, 0); const terms = [];
      for (let k = 0; k < 4; k++) if (rows[k][0]) { const g = L.addNode(c, 'AND', 200, 40 * k), a = (k >> 1) & 1, b = k & 1; wire(c, a ? A.id : nA.id, g.id, 0); wire(c, b ? B.id : nB.id, g.id, 1); terms.push(g); }
      let acc = terms[0]; for (let t = 1; t < terms.length; t++) { const o = L.addNode(c, 'OR', 300, 40 * t); wire(c, acc.id, o.id, 0); wire(c, terms[t].id, o.id, 1); acc = o; }
      wire(c, acc.id, Y.id, 0);
    });
    assert.ok(res.ok, 'function ' + f + ' ' + JSON.stringify(res.rows.filter(x => !x.ok)));
  }
});
