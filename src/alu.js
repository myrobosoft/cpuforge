/*
 * alu.js — R4.3: a 4-bit ALU the player builds from gates and then seats inside their own CPU. No DOM.
 *   inputs  A3 A2 A1 A0  B3 B2 B1 B0  OP2 OP1 OP0          outputs  C Y3 Y2 Y1 Y0
 *   OP 000 ADD (C = carry out) · 001 SUB (Y = A−B, C = 1 when A < B) · 010 AND · 011 OR · 100 XOR · 101–111 → all outputs 0 (C = 0 for the logic ops)
 */
(function (root, factory) {
  var api = factory(typeof module === 'object' && module.exports ? require('./logic.js') : root.Logic);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Alu = api;
})(typeof self !== 'undefined' ? self : this, function (Logic) {
  'use strict';
  var INS = ['A3', 'A2', 'A1', 'A0', 'B3', 'B2', 'B1', 'B0', 'OP2', 'OP1', 'OP0'], OUTS = ['C', 'Y3', 'Y2', 'Y1', 'Y0'];
  var OPS = { ADD: 0, SUB: 1, AND: 2, OR: 3, XOR: 4 };

  function ref(op, a, b) {
    var y = 0, c = 0, s;
    if (op === 0) { s = a + b; y = s & 15; c = s > 15 ? 1 : 0; }
    else if (op === 1) { y = (a - b) & 15; c = a < b ? 1 : 0; }
    else if (op === 2) y = a & b; else if (op === 3) y = a | b; else if (op === 4) y = a ^ b;
    return { r: y, c: c };
  }
  // the expected output bit-vector for an input bit-vector (A3..A0 B3..B0 OP2..OP0)
  function fn(i) {
    var a = i[0] * 8 + i[1] * 4 + i[2] * 2 + i[3], b = i[4] * 8 + i[5] * 4 + i[6] * 2 + i[7], op = i[8] * 4 + i[9] * 2 + i[10], r = ref(op, a, b);
    return [r.c, (r.r >> 3) & 1, (r.r >> 2) & 1, (r.r >> 1) & 1, r.r & 1];
  }

  // exhaustive check of a circuit against the spec
  function check(circuit) {
    var flat = Logic.flatten(circuit), names = {}, errors = [];
    flat.nodes.forEach(function (n) { if (n.name) names[n.type + ':' + n.name] = 1; });
    INS.forEach(function (nm) { if (!names['IN:' + nm]) errors.push({ code: 'noin', name: nm }); });
    OUTS.forEach(function (nm) { if (!names['OUT:' + nm]) errors.push({ code: 'noout', name: nm }); });
    if (flat.nodes.some(function (n) { return n.type === 'DFF' || n.type === 'CLK' || n.type === 'LATCH'; })) errors.push({ code: 'seq' });
    if (errors.length) return { ok: false, errors: errors };
    var rows = Logic.truthTable(circuit, INS, OUTS), bad = [];
    rows.forEach(function (r) { var want = fn(r.in); if (r.osc || r.out.join('') !== want.join('')) bad.push({ in: r.in, want: want, got: r.out }); });
    return { ok: !bad.length, errors: [], bad: bad, rows: rows };
  }

  function depth(circuit) {
    var f = Logic.flatten(circuit), byId = {}, memo = {}, seen = {};
    f.nodes.forEach(function (n) { byId[n.id] = n; });
    function d(id) {
      if (memo[id] != null) return memo[id]; if (seen[id]) return 0; seen[id] = 1;
      var n = byId[id], best = 0; f.wires.forEach(function (w) { if (w.to === id) best = Math.max(best, d(w.from)); });
      seen[id] = 0; return (memo[id] = best + (Logic.GATES[n.type] ? 1 : 0));
    }
    var m = 0; f.nodes.forEach(function (n) { if (n.type === 'OUT') m = Math.max(m, d(n.id)); }); return m;
  }

  // a fast evaluator built from the circuit's complete truth table (2048 rows), plus the facts the CPU cost model needs
  function make(circuit) {
    var c = check(circuit); if (!c.ok) return null;
    var tab = c.rows.map(function (r) { return r.out; }), cost = Logic.cost(circuit);
    return { eval: function (op, a, b) { var o = tab[(a & 15) << 7 | (b & 15) << 3 | (op & 7)]; return { c: o[0], r: o[1] * 8 + o[2] * 4 + o[3] * 2 + o[4] }; },
      transistors: cost.transistors, gates: cost.gates, depth: depth(circuit) };
  }
  function pack(circuit) { var f = Logic.flatten(circuit); return JSON.parse(JSON.stringify({ nodes: f.nodes, wires: f.wires })); }   // self-contained copy (no block library needed)

  // reference ripple-carry ALU, used by the tests and to calibrate the mission's par
  function reference() {
    var c = Logic.create(), I = {}, k;
    function N(t, name) { return Logic.addNode(c, t, 0, 0, name ? { name: name } : undefined); }
    function G(t, a, b) { var g = N(t); Logic.addWire(c, a.id, g.id, 0); if (b) Logic.addWire(c, b.id, g.id, 1); return g; }
    INS.forEach(function (nm) { I[nm] = N('IN', nm); });
    var sub = G('AND', G('AND', G('NOT', I.OP2), G('NOT', I.OP1)), I.OP0);
    var isArith = G('AND', G('NOT', I.OP2), G('NOT', I.OP1)), isAnd = G('AND', G('AND', G('NOT', I.OP2), I.OP1), G('NOT', I.OP0)), isOr = G('AND', G('AND', G('NOT', I.OP2), I.OP1), I.OP0), isXor = G('AND', G('AND', I.OP2, G('NOT', I.OP1)), G('NOT', I.OP0));
    var carry = sub, y = [], c4;
    for (k = 0; k <= 3; k++) {
      var a = I['A' + k], b = I['B' + k], bx = G('XOR', b, sub), p = G('XOR', a, bx), sum = G('XOR', p, carry);
      carry = G('OR', G('AND', a, bx), G('AND', p, carry));
      var logic = G('OR', G('OR', G('AND', isAnd, G('AND', a, b)), G('AND', isOr, G('OR', a, b))), G('AND', isXor, G('XOR', a, b)));
      y[k] = G('OR', G('AND', isArith, sum), logic);
    }
    c4 = carry; var cOut = G('AND', isArith, G('XOR', c4, sub));
    [['C', cOut], ['Y3', y[3]], ['Y2', y[2]], ['Y1', y[1]], ['Y0', y[0]]].forEach(function (p) { Logic.addWire(c, p[1].id, N('OUT', p[0]).id, 0); });
    return c;
  }

  return { INS: INS, OUTS: OUTS, OPS: OPS, ref: ref, fn: fn, check: check, make: make, pack: pack, depth: depth, reference: reference };
});
