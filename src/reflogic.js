/*
 * reflogic.js — a reference circuit for every logic mission. Used by the tests AND by the game's
 * "build the solution on the board" button, so what a player is shown is always a circuit that passes.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./logic.js'), require('./missions.js'));
  else root.RefLogic = factory(root.Logic, root.Missions);
})(typeof self !== 'undefined' ? self : this, function (L, Mi) {
'use strict';
const mission = (id) => Mi.LOGIC.find((m) => m.id === id);
function build(id, fn) {
  const m = mission(id); const c = Mi.boardFor(m); const n = {};
  c.nodes.forEach((x) => { if (x.name) n[x.name] = x; });
  fn(c, n); return { m, c };
}

// ---- helpers for block-based missions: build a circuit once, pack it, register in the block library
const pin = (d, nm) => d.ins.findIndex((p) => p.name === nm), outp = (d, nm) => d.outs.findIndex((p) => p.name === nm);
function register(def) { L.setLib(Object.assign({}, L.getLib(), { [def.id]: def })); return def; }
function pack(name, fn) { // fn(c, n) builds inside a fresh board with named pins
  const c = L.create(), n = {}; let yi = 0, yo = 0;
  const io = (type, nm) => { n[nm] = L.addNode(c, type, type === 'OUT' ? 700 : 20, (type === 'OUT' ? yo++ : yi++) * 60 + 20, { name: nm }); };
  return { c, n, io, finish: () => register(L.makeBlock(c, name)) };
}
const bits = (k) => [0, 1, 2, 3].map((i) => k + i);
const REF = {
  B1: (c, n) => {
    const fa = register(L.makeBlock(build('L4', REF.L4).c, 'FA'));
    let carry = L.addNode(c, 'LOW', 100, 400), cfp = 0;
    for (let k = 0; k < 4; k++) {
      const b = L.addNode(c, 'BLK', 180 + k * 130, 60 + k * 20, { blk: fa.id });
      L.addWire(c, n['A' + k].id, b.id, pin(fa, 'A')); L.addWire(c, n['B' + k].id, b.id, pin(fa, 'B'));
      L.addWire(c, carry.id, b.id, pin(fa, 'Cin'), cfp);
      L.addWire(c, b.id, n['S' + k].id, 0, outp(fa, 'S'));
      carry = b; cfp = outp(fa, 'Cout');
    }
    L.addWire(c, carry.id, n.C.id, 0, cfp);
  },
  B2: (c, n) => {
    const P = pack('BIT', null); P.io('IN', 'D'); P.io('IN', 'LD'); P.n.CLK = L.addNode(P.c, 'CLK', 20, 140, { name: 'CLK' }); P.io('OUT', 'Q');
    const { c: bc, n: bn } = P, d = L.addNode(bc, 'DFF', 400, 100);
    const nl = L.gate(bc, 'NOT', bn.LD), a = L.gate(bc, 'AND', bn.D, bn.LD), k = L.gate(bc, 'AND', d, nl), o = L.gate(bc, 'OR', a, k);
    L.addWire(bc, o.id, d.id, 0); L.addWire(bc, bn.CLK.id, d.id, 1); L.addWire(bc, d.id, bn.Q.id, 0);
    const def = P.finish();
    for (let i = 0; i < 4; i++) {
      const b = L.addNode(c, 'BLK', 200 + i * 130, 60 + i * 20, { blk: def.id });
      L.addWire(c, n['D' + i].id, b.id, pin(def, 'D')); L.addWire(c, n.LD.id, b.id, pin(def, 'LD')); L.addWire(c, n.CLK.id, b.id, pin(def, 'CLK'));
      L.addWire(c, b.id, n['Q' + i].id, 0, 0);
    }
  },
  B2b: (c, n) => {
    L.addWire(c, L.gate(c, 'NOT', n.A0).id, n.Y0.id, 0);
    L.addWire(c, L.gate(c, 'XOR', n.A1, n.A0).id, n.Y1.id, 0);
    const c2 = L.gate(c, 'AND', n.A1, n.A0); L.addWire(c, L.gate(c, 'XOR', n.A2, c2).id, n.Y2.id, 0);
    const c3 = L.gate(c, 'AND', n.A2, c2); L.addWire(c, L.gate(c, 'XOR', n.A3, c3).id, n.Y3.id, 0);
  },
  B3: (c, n) => {
    const d = [0, 1, 2, 3].map((i) => L.addNode(c, 'DFF', 400, 40 + i * 110));
    const nR = L.gate(c, 'NOT', n.RST);
    L.addWire(c, L.gate(c, 'NOR', d[0], n.RST).id, d[0].id, 0);
    L.addWire(c, L.gate(c, 'AND', L.gate(c, 'XOR', d[1], d[0]), nR).id, d[1].id, 0);
    const c2 = L.gate(c, 'AND', d[1], d[0]);
    L.addWire(c, L.gate(c, 'AND', L.gate(c, 'XOR', d[2], c2), nR).id, d[2].id, 0);
    const c3 = L.gate(c, 'AND', d[2], c2);
    L.addWire(c, L.gate(c, 'AND', L.gate(c, 'XOR', d[3], c3), nR).id, d[3].id, 0);
    d.forEach((x, i) => { L.addWire(c, n.CLK.id, x.id, 1); L.addWire(c, x.id, n['Q' + i].id, 0); });
  },
  B4: (c, n) => {
    const P = pack('ALU1', null); ['A', 'B', 'Cin', 'OP1', 'OP0'].forEach((x) => P.io('IN', x)); P.io('OUT', 'Y'); P.io('OUT', 'Cout');
    const { c: sc, n: s } = P, g = (t, a, b) => L.gate(sc, t, a, b);
    const mux = (sel, nsel, a, b) => g('OR', g('AND', a, nsel), g('AND', b, sel));
    const p = g('XOR', s.A, s.B), sum = g('XOR', p, s.Cin), and = g('AND', s.A, s.B), or = g('OR', s.A, s.B);
    const n0 = g('NOT', s.OP0), n1 = g('NOT', s.OP1);
    const y = mux(s.OP1, n1, mux(s.OP0, n0, sum, and), mux(s.OP0, n0, or, p));
    L.addWire(sc, y.id, s.Y.id, 0); L.addWire(sc, g('OR', and, g('AND', p, s.Cin)).id, s.Cout.id, 0);
    const def = P.finish(); let carry = L.addNode(c, 'LOW', 100, 480), cfp = 0;
    for (let k = 0; k < 4; k++) {
      const b = L.addNode(c, 'BLK', 150 + k * 150, 40 + k * 20, { blk: def.id });
      L.addWire(c, n['A' + k].id, b.id, pin(def, 'A')); L.addWire(c, n['B' + k].id, b.id, pin(def, 'B'));
      L.addWire(c, n.OP1.id, b.id, pin(def, 'OP1')); L.addWire(c, n.OP0.id, b.id, pin(def, 'OP0'));
      L.addWire(c, carry.id, b.id, pin(def, 'Cin'), cfp);
      L.addWire(c, b.id, n['Y' + k].id, 0, outp(def, 'Y'));
      carry = b; cfp = outp(def, 'Cout');
    }
  },
  B6: (c, n) => {
    const P = pack('ALU6', null); ['A', 'B', 'Cin', 'SUB', 'SA', 'SN', 'SO', 'SX'].forEach((x) => P.io('IN', x)); P.io('OUT', 'Y'); P.io('OUT', 'Cout');
    const { c: sc, n: s } = P, g = (t, a, b) => L.gate(sc, t, a, b);
    const bx = g('XOR', s.B, s.SUB), p = g('XOR', s.A, bx), sum = g('XOR', p, s.Cin);
    const logic = g('OR', g('OR', g('AND', s.SN, g('AND', s.A, s.B)), g('AND', s.SO, g('OR', s.A, s.B))), g('AND', s.SX, g('XOR', s.A, s.B)));
    L.addWire(sc, g('OR', g('AND', s.SA, sum), logic).id, s.Y.id, 0);
    L.addWire(sc, g('OR', g('AND', s.A, bx), g('AND', p, s.Cin)).id, s.Cout.id, 0);
    const def = P.finish(), G = (t, a, b) => L.gate(c, t, a, b);
    // decoder block: OP2..OP0 -> SUB, SA (arithmetic), SN (AND), SO (OR), SX (XOR)
    const D = pack('DEC6', null); ['OP2', 'OP1', 'OP0'].forEach((x) => D.io('IN', x)); ['SUB', 'SA', 'SN', 'SO', 'SX'].forEach((x) => D.io('OUT', x));
    const { c: dc, n: d } = D, dg = (t, a, b) => L.gate(dc, t, a, b);
    const nO2 = dg('NOT', d.OP2), nO1 = dg('NOT', d.OP1), nO0 = dg('NOT', d.OP0);
    const sa = dg('AND', nO2, nO1);
    [[dg('AND', sa, d.OP0), 'SUB'], [sa, 'SA'], [dg('AND', dg('AND', nO2, d.OP1), nO0), 'SN'], [dg('AND', dg('AND', nO2, d.OP1), d.OP0), 'SO'], [dg('AND', dg('AND', d.OP2, nO1), nO0), 'SX']]
      .forEach((x) => L.addWire(dc, x[0].id, d[x[1]].id, 0));
    const ddef = D.finish(), dec = L.addNode(c, 'BLK', 150, 40, { blk: ddef.id });
    ['OP2', 'OP1', 'OP0'].forEach((x) => L.addWire(c, n[x].id, dec.id, pin(ddef, x)));
    const dpin = (x) => outp(ddef, x);
    let carry = dec, cfp = dpin('SUB');
    for (let k = 0; k < 4; k++) {
      const b = L.addNode(c, 'BLK', 150 + k * 150, 300, { blk: def.id });
      L.addWire(c, n['A' + k].id, b.id, pin(def, 'A')); L.addWire(c, n['B' + k].id, b.id, pin(def, 'B'));
      [['SUB', 'SUB'], ['SA', 'SA'], ['SN', 'SN'], ['SO', 'SO'], ['SX', 'SX']].forEach((x) => L.addWire(c, dec.id, b.id, pin(def, x[0]), dpin(x[1])));
      L.addWire(c, carry.id, b.id, pin(def, 'Cin'), cfp);
      L.addWire(c, b.id, n['Y' + k].id, 0, outp(def, 'Y'));
      carry = b; cfp = outp(def, 'Cout');
    }
    const cx = L.addNode(c, 'XOR', 700, 300); L.addWire(c, carry.id, cx.id, 0, cfp); L.addWire(c, dec.id, cx.id, 1, dpin('SUB'));
    const ca = L.addNode(c, 'AND', 760, 380); L.addWire(c, dec.id, ca.id, 0, dpin('SA')); L.addWire(c, cx.id, ca.id, 1);
    L.addWire(c, ca.id, n.C.id, 0);
  },
  B5: (c, n) => {
    const P = pack('CELL', null); ['D', 'SEL'].forEach((x) => P.io('IN', x)); P.n.CLK = L.addNode(P.c, 'CLK', 20, 140, { name: 'CLK' }); P.io('OUT', 'Q');
    const { c: cc, n: cn } = P, d = L.addNode(cc, 'DFF', 400, 100), ns = L.gate(cc, 'NOT', cn.SEL);
    const o = L.gate(cc, 'OR', L.gate(cc, 'AND', d, ns), L.gate(cc, 'AND', cn.D, cn.SEL));
    L.addWire(cc, o.id, d.id, 0); L.addWire(cc, cn.CLK.id, d.id, 1); L.addWire(cc, d.id, cn.Q.id, 0);
    const def = P.finish(), nA1 = L.gate(c, 'NOT', n.A1), nA0 = L.gate(c, 'NOT', n.A0);
    const dec = [[nA1, nA0], [nA1, n.A0], [n.A1, nA0], [n.A1, n.A0]].map((x) => L.gate(c, 'AND', x[0], x[1]));
    const cells = dec.map((dk, k) => {
      const b = L.addNode(c, 'BLK', 300 + k * 10, 40 + k * 110, { blk: def.id });
      L.addWire(c, n.D.id, b.id, pin(def, 'D')); L.addWire(c, L.gate(c, 'AND', n.WE, dk).id, b.id, pin(def, 'SEL')); L.addWire(c, n.CLK.id, b.id, pin(def, 'CLK'));
      return b;
    });
    const reads = cells.map((b, k) => L.gate(c, 'AND', { id: b.id }, dec[k])); // placeholder, rewired below
    cells.forEach((b, k) => { c.wires = c.wires.filter((w) => !(w.to === reads[k].id && w.pin === 0)); L.addWire(c, b.id, reads[k].id, 0, 0); });
    L.addWire(c, L.gate(c, 'OR', L.gate(c, 'OR', reads[0], reads[1]), L.gate(c, 'OR', reads[2], reads[3])).id, n.Q.id, 0);
  },
  T0: (c, n) => { L.addWire(c, L.gate(c, 'NOT', n.A).id, n.Y.id, 0); },
  L1: (c, n) => { const g = L.gate(c, 'AND', n.A, n.B); L.addWire(c, g.id, n.Y.id, 0); },
  L1b: (c, n) => { const g = L.gate(c, 'NAND', n.A, n.A); L.addWire(c, g.id, n.Y.id, 0); },
  L1c: (c, n) => { const g = L.gate(c, 'NAND', n.A, n.B); L.addWire(c, L.gate(c, 'NAND', g, g).id, n.Y.id, 0); },
  L1d: (c, n) => { const a = L.gate(c, 'NAND', n.A, n.A), b = L.gate(c, 'NAND', n.B, n.B); L.addWire(c, L.gate(c, 'NAND', a, b).id, n.Y.id, 0); },
  L2: (c, n) => {
    const n1 = L.gate(c, 'NAND', n.A, n.B);
    const n2 = L.gate(c, 'NAND', n.A, n1);
    const n3 = L.gate(c, 'NAND', n.B, n1);
    const y = L.gate(c, 'NAND', n2, n3);
    L.addWire(c, y.id, n.Y.id, 0);
  },
  L3: (c, n) => {
    L.addWire(c, L.gate(c, 'XOR', n.A, n.B).id, n.S.id, 0);
    L.addWire(c, L.gate(c, 'AND', n.A, n.B).id, n.C.id, 0);
  },
  L4: (c, n) => {
    const x1 = L.gate(c, 'XOR', n.A, n.B);
    L.addWire(c, L.gate(c, 'XOR', x1, n.Cin).id, n.S.id, 0);
    const a1 = L.gate(c, 'AND', n.A, n.B);
    const a2 = L.gate(c, 'AND', x1, n.Cin);
    L.addWire(c, L.gate(c, 'OR', a1, a2).id, n.Cout.id, 0);
  },
  L5: (c, n) => {
    const ns = L.gate(c, 'NOT', n.S);
    const a1 = L.gate(c, 'AND', n.A, ns);
    const a2 = L.gate(c, 'AND', n.B, n.S);
    L.addWire(c, L.gate(c, 'OR', a1, a2).id, n.Y.id, 0);
  },
  L6: (c, n) => {
    const nA1 = L.gate(c, 'NOT', n.A1), nA0 = L.gate(c, 'NOT', n.A0);
    L.addWire(c, L.gate(c, 'NOR', n.A1, n.A0).id, n.Y0.id, 0);
    L.addWire(c, L.gate(c, 'AND', nA1, n.A0).id, n.Y1.id, 0);
    L.addWire(c, L.gate(c, 'AND', n.A1, nA0).id, n.Y2.id, 0);
    L.addWire(c, L.gate(c, 'AND', n.A1, n.A0).id, n.Y3.id, 0);
  },
  L7: (c, n) => {
    const o = L.gate(c, 'OR', n.A, n.B), a = L.gate(c, 'AND', n.A, n.B);
    const cc = L.gate(c, 'AND', n.C, o);
    L.addWire(c, L.gate(c, 'OR', a, cc).id, n.Y.id, 0);
  },
  L7d: (c, n) => { const e1 = L.gate(c, 'XNOR', n.A1, n.B1), e0 = L.gate(c, 'XNOR', n.A0, n.B0); L.addWire(c, L.gate(c, 'AND', e1, e0).id, n.EQ.id, 0); },
  L8: (c, n) => {
    const e1 = L.gate(c, 'XNOR', n.A1, n.B1), e0 = L.gate(c, 'XNOR', n.A0, n.B0);
    const eq = L.gate(c, 'AND', e1, e0);
    const nB1 = L.gate(c, 'NOT', n.B1), nB0 = L.gate(c, 'NOT', n.B0);
    const g1 = L.gate(c, 'AND', n.A1, nB1);
    const g0a = L.gate(c, 'AND', n.A0, nB0);
    const g0 = L.gate(c, 'AND', e1, g0a);
    const gt = L.gate(c, 'OR', g1, g0);
    const lt = L.gate(c, 'NOR', gt, eq);
    L.addWire(c, gt.id, n.GT.id, 0);
    L.addWire(c, eq.id, n.EQ.id, 0);
    L.addWire(c, lt.id, n.LT.id, 0);
  },
  L9: (c, n) => {
    const x1 = L.gate(c, 'XOR', n.A, n.B), x2 = L.gate(c, 'XOR', n.C, n.D);
    L.addWire(c, L.gate(c, 'XOR', x1, x2).id, n.P.id, 0);
  },
  S1: (c, n) => {
    const n1 = L.addNode(c, 'NOR', 300, 80), n2 = L.addNode(c, 'NOR', 300, 200);
    L.addWire(c, n.R.id, n1.id, 0); L.addWire(c, n2.id, n1.id, 1);
    L.addWire(c, n.S.id, n2.id, 0); L.addWire(c, n1.id, n2.id, 1);
    L.addWire(c, n1.id, n.Q.id, 0);
  },
  S2: (c, n) => {
    const d = L.addNode(c, 'DFF', 400, 100);
    const x = L.gate(c, 'XOR', n.T, d);
    L.addWire(c, x.id, d.id, 0); L.addWire(c, n.CLK.id, d.id, 1);
    L.addWire(c, d.id, n.Q.id, 0);
  },
  S3: (c, n) => {
    const d0 = L.addNode(c, 'DFF', 300, 80), d1 = L.addNode(c, 'DFF', 300, 220);
    L.addWire(c, L.gate(c, 'NOT', d0).id, d0.id, 0);
    L.addWire(c, L.gate(c, 'XOR', d1, d0).id, d1.id, 0);
    L.addWire(c, n.CLK.id, d0.id, 1); L.addWire(c, n.CLK.id, d1.id, 1);
    L.addWire(c, d0.id, n.Q0.id, 0); L.addWire(c, d1.id, n.Q1.id, 0);
  },
  S4: (c, n) => {
    const ds = [0, 1, 2, 3].map((k) => L.addNode(c, 'DFF', 200 + k * 140, 100));
    L.addWire(c, n.D.id, ds[0].id, 0);
    for (let k = 1; k < 4; k++) L.addWire(c, ds[k - 1].id, ds[k].id, 0);
    ds.forEach((d, k) => { L.addWire(c, n.CLK.id, d.id, 1); L.addWire(c, d.id, n['Q' + k].id, 0); });
  },
  S5: (c, n) => {
    const d0 = L.addNode(c, 'DFF', 300, 80), d1 = L.addNode(c, 'DFF', 300, 240);
    L.addWire(c, n.CLK.id, d0.id, 1); L.addWire(c, n.CLK.id, d1.id, 1);
    const G = L.gate(c, 'NOR', d1, d0);
    const nQ1 = L.gate(c, 'NOT', d1), nQ0 = L.gate(c, 'NOT', d0);
    const Y = L.gate(c, 'AND', d0, nQ1), R = L.gate(c, 'AND', d1, nQ0);
    L.addWire(c, G.id, d0.id, 0); L.addWire(c, Y.id, d1.id, 0);
    L.addWire(c, G.id, n.G.id, 0); L.addWire(c, Y.id, n.Y.id, 0); L.addWire(c, R.id, n.R.id, 0);
  },
  // ---- optional side missions
  L2b: (c, n) => {
    const n1 = L.gate(c, 'NAND', n.A, n.B), n2 = L.gate(c, 'NAND', n.A, n1), n3 = L.gate(c, 'NAND', n.B, n1);
    const x = L.gate(c, 'NAND', n2, n3), y = L.gate(c, 'NAND', x, x);
    L.addWire(c, y.id, n.Y.id, 0);
  },
  L3b: (c, n) => {
    L.addWire(c, L.gate(c, 'XOR', n.A, n.B).id, n.D.id, 0);
    L.addWire(c, L.gate(c, 'AND', L.gate(c, 'NOT', n.A), n.B).id, n.Bo.id, 0);
  },
  L5b: (c, n) => {
    const ns = L.gate(c, 'NOT', n.S);
    L.addWire(c, L.gate(c, 'AND', n.A, ns).id, n.Y0.id, 0);
    L.addWire(c, L.gate(c, 'AND', n.A, n.S).id, n.Y1.id, 0);
  },
  L7b: (c, n) => {
    L.addWire(c, L.gate(c, 'AND', n.D3, L.gate(c, 'OR', n.D2, n.D1)).id, n.Y.id, 0);
  },
  L7c: (c, n) => {
    const y1 = L.gate(c, 'OR', n.I3, n.I2), n2 = L.gate(c, 'NOT', n.I2), t = L.gate(c, 'AND', n2, n.I1);
    L.addWire(c, y1.id, n.Y1.id, 0);
    L.addWire(c, L.gate(c, 'OR', n.I3, t).id, n.Y0.id, 0);
    L.addWire(c, L.gate(c, 'OR', y1, L.gate(c, 'OR', n.I1, n.I0)).id, n.V.id, 0);
  },
  L9b: (c, n) => {
    L.addWire(c, n.G2.id, n.B2.id, 0);
    const b1 = L.gate(c, 'XOR', n.G2, n.G1);
    L.addWire(c, b1.id, n.B1.id, 0);
    L.addWire(c, L.gate(c, 'XOR', b1, n.G0).id, n.B0.id, 0);
  },
  S1b: (c, n) => {
    const nd = L.gate(c, 'NOT', n.D), sg = L.gate(c, 'NAND', n.D, n.E), rg = L.gate(c, 'NAND', nd, n.E);
    const q = L.addNode(c, 'NAND', 420, 80), qb = L.addNode(c, 'NAND', 420, 220);
    L.addWire(c, sg.id, q.id, 0); L.addWire(c, qb.id, q.id, 1);
    L.addWire(c, rg.id, qb.id, 0); L.addWire(c, q.id, qb.id, 1);
    L.addWire(c, q.id, n.Q.id, 0);
  },
  B1a: (c, n) => {
    const fa = register(L.makeBlock(build('L4', REF.L4).c, 'FA'));
    let carry = L.addNode(c, 'LOW', 100, 400), cfp = 0;
    for (let k = 0; k < 2; k++) {
      const b = L.addNode(c, 'BLK', 180 + k * 130, 60 + k * 20, { blk: fa.id });
      L.addWire(c, n['A' + k].id, b.id, pin(fa, 'A')); L.addWire(c, n['B' + k].id, b.id, pin(fa, 'B'));
      L.addWire(c, carry.id, b.id, pin(fa, 'Cin'), cfp);
      L.addWire(c, b.id, n['S' + k].id, 0, outp(fa, 'S'));
      carry = b; cfp = outp(fa, 'Cout');
    }
    L.addWire(c, carry.id, n.C.id, 0, cfp);
  },
  B3b: (c, n) => {
    const g = (t, a, b) => L.gate(c, t, a, b);
    const mux = (sel, nsel, a, b) => g('OR', g('AND', a, nsel), g('AND', b, sel));
    const p = g('XOR', n.A, n.B), sum = g('XOR', p, n.Cin), and = g('AND', n.A, n.B), or = g('OR', n.A, n.B);
    const n0 = g('NOT', n.OP0), n1 = g('NOT', n.OP1);
    const y = mux(n.OP1, n1, mux(n.OP0, n0, sum, and), mux(n.OP0, n0, or, p));
    L.addWire(c, y.id, n.Y.id, 0); L.addWire(c, g('OR', and, g('AND', p, n.Cin)).id, n.Cout.id, 0);
  }
};


// ---- layered layout: inputs on the left, lamps on the right, everything else in columns by depth
function layout(c, defs) {
  const byId = {}; c.nodes.forEach((n) => { byId[n.id] = n; });
  const src = (n) => n.type === 'IN' || n.type === 'CLK' || n.type === 'HIGH' || n.type === 'LOW';
  const layer = {}, busy = {};
  function depth(id) {
    const n = byId[id];
    if (layer[id] !== undefined) return layer[id];
    if (src(n)) return (layer[id] = 0);
    if (n.type === 'DFF') return (layer[id] = 1); // a flip-flop breaks the loop: it starts a path
    if (busy[id]) return 0; // a cycle (a latch): ignore the edge that closes it
    busy[id] = 1;
    let d = 0; c.wires.forEach((w) => { if (w.to === id) d = Math.max(d, depth(w.from)); });
    busy[id] = 0;
    return (layer[id] = d + 1);
  }
  const mid = c.nodes.filter((n) => !src(n) && n.type !== 'OUT');
  mid.forEach((n) => depth(n.id));
  const height = (n) => (n.type === 'BLK' ? 24 + 18 * Math.max(defs[n.blk].ins.length, defs[n.blk].outs.length) : 46);
  const fixed = c.nodes.filter((n) => src(n) && !n.name); // constants have no place of their own on the mission board
  const cols = []; mid.forEach((n) => { const k = layer[n.id]; (cols[k] = cols[k] || []).push(n); });
  const used = cols.filter(Boolean), step = (780 - 140) / Math.max(1, used.length);
  used.forEach((col, i) => {
    const want = (n) => { let s = 0, k = 0; c.wires.forEach((w) => { if (w.to === n.id) { s += byId[w.from].y; k++; } }); return k ? s / k : n.y; };
    col.map((n) => [want(n), n]).sort((a, b) => a[0] - b[0]).forEach((x, j) => { col[j] = x[1]; });
    const total = col.reduce((s, n) => s + height(n), 0), gap = Math.max(4, Math.min(40, (480 - total) / (col.length + 1)));
    let y = Math.max(10, (500 - total - gap * (col.length - 1)) / 2);
    const squeeze = Math.min(1, 480 / (total + gap * (col.length - 1)));
    col.forEach((n) => { n.x = Math.round(140 + i * step); n.y = Math.round(y); y += (height(n) + gap) * squeeze; });
  });
  fixed.forEach((n, i) => { n.x = 140; n.y = 462 - i * 60; });
}

const has = (id) => !!REF[id];
/* A fresh solved board for a mission: { circuit, blocks }. The block library is left as it was;
   the caller adds `blocks` (ids "sol-NAME") to the player's library. */
function solve(id) {
  const prev = L.getLib();
  try {
    L.setLib(Object.assign({}, prev));
    const c = build(id, REF[id]).c, lib = L.getLib(), blocks = {};
    c.nodes.forEach((n) => {
      if (n.type !== 'BLK') return;
      const def = lib[n.blk], nid = 'sol-' + def.name;
      blocks[nid] = Object.assign({}, def, { id: nid }); n.blk = nid;
    });
    layout(c, blocks);
    return { circuit: c, blocks: blocks };
  } finally { L.setLib(prev); }
}

return { REF, build, has, solve };
});
