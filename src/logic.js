/*
 * logic.js — Era 1/2 engine: gate-level circuit model + simulator.
 *
 * A circuit is plain JSON: { nodes:[{id,type,x,y,name?,value?,locked?}], wires:[{id,from,to,pin}], seq }
 * A wire goes from the OUTPUT of node `from` to input pin `pin` of node `to`.
 *
 * Simulation is deterministic: nodes are evaluated in array order, each
 * updating immediately (Gauss-Seidel), repeated until nothing changes.
 * That settles combinational logic and resolves latches the same way every time.
 * D flip-flops (DFF) sample their D input *before* the inputs change, so
 * shift registers and counters behave like real edge-triggered hardware.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // cost = transistor count (CMOS-ish), used as the "area" score of a circuit
  var GATES = {
    NOT: { ins: 1, cost: 2, f: function (a) { return a ? 0 : 1; } },
    AND: { ins: 2, cost: 6, f: function (a, b) { return a & b; } },
    OR: { ins: 2, cost: 6, f: function (a, b) { return a | b; } },
    NAND: { ins: 2, cost: 4, f: function (a, b) { return (a & b) ? 0 : 1; } },
    NOR: { ins: 2, cost: 4, f: function (a, b) { return (a | b) ? 0 : 1; } },
    XOR: { ins: 2, cost: 12, f: function (a, b) { return a ^ b; } },
    XNOR: { ins: 2, cost: 12, f: function (a, b) { return (a ^ b) ? 0 : 1; } },
    DFF: { ins: 2, cost: 20, seq: true } // pin 0 = D, pin 1 = CLK
  };
  var IO = {
    IN: { ins: 0 }, CLK: { ins: 0 }, OUT: { ins: 1 }, HIGH: { ins: 0 }, LOW: { ins: 0 },
    BUF: { ins: 1 },   // internal: wire-through used when a packed block is expanded for simulation
    BLK: { ins: 0 }    // a packed block: pin count comes from its definition (see LIB / pinsOf)
  };

  // Player-made blocks: { id: { id, name, ins:[{id,name,type}], outs:[{id,name}], circuit } }
  // Definitions are immutable and self-contained (their circuit never contains BLK nodes).
  var LIB = {};
  function setLib(l) { LIB = l || {}; }
  function getLib() { return LIB; }
  function pinsOf(n) { if (n.type === 'BLK') return LIB[n.blk] ? LIB[n.blk].ins.length : 0; return pinCount(n.type); }
  function outsOf(n) { if (n.type === 'BLK') return LIB[n.blk] ? LIB[n.blk].outs.length : 0; return n.type === 'OUT' ? 0 : 1; }

  function isGate(type) { return !!GATES[type]; }
  function pinCount(type) {
    if (GATES[type]) return GATES[type].ins;
    if (IO[type]) return IO[type].ins;
    throw new Error('unknown node type ' + type);
  }

  // ---- circuit editing --------------------------------------------------
  function create() { return { nodes: [], wires: [], seq: 1 }; }

  function findNode(c, id) {
    for (var i = 0; i < c.nodes.length; i++) if (c.nodes[i].id === id) return c.nodes[i];
    return null;
  }

  function addNode(c, type, x, y, props) {
    pinCount(type); // validates type
    var n = { id: 'n' + (c.seq++), type: type, x: x || 0, y: y || 0 };
    if (props) for (var k in props) n[k] = props[k];
    if (type === 'IN' || type === 'CLK') n.value = n.value ? 1 : 0;
    c.nodes.push(n);
    return n;
  }

  function addWire(c, from, to, pin, fp) {
    var a = findNode(c, from), b = findNode(c, to);
    if (!a || !b) throw new Error('wire endpoint missing');
    if (a.type === 'OUT') throw new Error('an LED has no output to wire from');
    if (pin < 0 || pin >= pinsOf(b)) throw new Error('bad input pin');
    fp = fp || 0;
    if (fp < 0 || fp >= outsOf(a)) throw new Error('bad output pin');
    c.wires = c.wires.filter(function (w) { return !(w.to === to && w.pin === pin); });
    var w = { id: 'w' + (c.seq++), from: from, to: to, pin: pin };
    if (fp) w.fp = fp;
    c.wires.push(w);
    return w;
  }

  function removeWire(c, id) { c.wires = c.wires.filter(function (w) { return w.id !== id; }); }

  function removeNode(c, id) {
    c.nodes = c.nodes.filter(function (n) { return n.id !== id; });
    c.wires = c.wires.filter(function (w) { return w.from !== id && w.to !== id; });
  }

  // Convenience for tests/reference solutions: create a gate and wire its inputs.
  function gate(c, type, a, b) {
    var n = addNode(c, type, 100 + c.nodes.length * 20, 60 + c.nodes.length * 10);
    var ins = [a, b];
    for (var i = 0; i < pinCount(type); i++) if (ins[i]) addWire(c, ins[i].id || ins[i], n.id, i);
    return n;
  }

  function clone(c) { return JSON.parse(JSON.stringify(c)); }

  function cost(c) {
    var total = 0, by = {}, count = 0;
    flatten(c).nodes.forEach(function (n) {
      if (GATES[n.type]) {
        total += GATES[n.type].cost; count++;
        by[n.type] = (by[n.type] || 0) + 1;
      }
    });
    return { transistors: total, gates: count, byType: by };
  }

  // Unconnected input pins read as 0; report them so the player isn't confused.
  function validate(c) {
    var wired = {};
    c.wires.forEach(function (w) { wired[w.to + ':' + w.pin] = true; });
    var out = [];
    c.nodes.forEach(function (n) {
      for (var p = 0; p < pinsOf(n); p++) {
        if (!wired[n.id + ':' + p]) out.push({ id: n.id, pin: p, type: n.type, name: n.name || null });
      }
    });
    return out;
  }

  // ---- packed blocks ------------------------------------------------------
  // Expand every BLK node into the gates it contains. Top-level node ids and names are kept,
  // inner nodes get ids like "n7/n3". Inner IN/CLK/OUT nodes become BUF (cost 0).
  function hasBlocks(c) { for (var i = 0; i < c.nodes.length; i++) if (c.nodes[i].type === 'BLK') return true; return false; }
  function flatten(c) {
    if (!hasBlocks(c)) return c;
    var nodes = [], wires = [], byId = {};
    c.nodes.forEach(function (n) { byId[n.id] = n; });
    function inner(pre, def) {
      def.circuit.nodes.forEach(function (n) {
        var t = (n.type === 'IN' || n.type === 'CLK' || n.type === 'OUT') ? 'BUF' : n.type;
        nodes.push({ id: pre + n.id, type: t, x: 0, y: 0 });
      });
      def.circuit.wires.forEach(function (w) { wires.push({ id: pre + w.id, from: pre + w.from, to: pre + w.to, pin: w.pin }); });
    }
    c.nodes.forEach(function (n) {
      if (n.type === 'BLK') { if (LIB[n.blk]) inner(n.id + '/', LIB[n.blk]); }
      else nodes.push(n);
    });
    c.wires.forEach(function (w) {
      var a = byId[w.from], b = byId[w.to], from, to, pin = w.pin;
      if (!a || !b) return;
      if (a.type === 'BLK') { var da = LIB[a.blk]; if (!da) return; from = a.id + '/' + da.outs[w.fp || 0].id; } else from = a.id;
      if (b.type === 'BLK') { var db = LIB[b.blk]; if (!db) return; to = b.id + '/' + db.ins[pin].id; pin = 0; } else to = b.id;
      wires.push({ id: w.id, from: from, to: to, pin: pin });
    });
    return { nodes: nodes, wires: wires, seq: c.seq, flat: true };
  }

  // Pack a whole circuit into a block definition. Pins = its IN/CLK nodes (inputs) and OUT nodes (outputs),
  // ordered top-to-bottom. Throws {code} style errors as Error with .code.
  function makeBlock(c, name) {
    var f = JSON.parse(JSON.stringify(flatten(c))), ins = [], outs = [], used = {};
    function fail(code, text) { var e = new Error(text); e.code = code; throw e; }
    f.nodes.forEach(function (n) {
      if (n.type === 'IN' || n.type === 'CLK') ins.push(n); else if (n.type === 'OUT') outs.push(n);
    });
    var ord = function (a, b) { return (a.y - b.y) || (a.x - b.x) || (a.id < b.id ? -1 : 1); };
    ins.sort(ord); outs.sort(ord);
    if (!outs.length) fail('noout', 'A block needs at least one LED (output)');
    ins.concat(outs).forEach(function (n) {
      if (!n.name) fail('noname', 'Every switch and LED needs a name');
      if (used[n.name]) fail('dupname', 'Two pins are called ' + n.name);
      used[n.name] = 1;
    });
    f.nodes.forEach(function (n) { delete n.value; });
    return {
      id: 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
      name: name, ins: ins.map(function (n) { return { id: n.id, name: n.name, type: n.type }; }),
      outs: outs.map(function (n) { return { id: n.id, name: n.name }; }), circuit: { nodes: f.nodes, wires: f.wires, seq: f.seq }
    };
  }

  // ---- simulator ----------------------------------------------------------
  function Sim(top) {
    var circuit = flatten(top), nodes = circuit.nodes, n = nodes.length, i;
    this.top = top;
    this.circuit = circuit;
    this.n = n;
    this.types = []; this.src = []; this.out = []; this.inVal = [];
    this.index = {}; this.names = {};
    this.sampD = []; this.prevClk = [];
    this.dffs = [];
    this.oscillating = false; this.passes = 0; this.initing = true;
    for (i = 0; i < n; i++) {
      this.index[nodes[i].id] = i;
      this.names[nodes[i].id] = i;
      if (nodes[i].name) this.names[nodes[i].name] = i;
      this.types[i] = nodes[i].type;
      this.src[i] = [-1, -1];
      this.out[i] = 0;
      this.inVal[i] = (nodes[i].type === 'IN' && nodes[i].value) ? 1 : 0;
      this.sampD[i] = 0; this.prevClk[i] = 0;
      if (nodes[i].type === 'DFF') this.dffs.push(i);
    }
    for (i = 0; i < circuit.wires.length; i++) {
      var w = circuit.wires[i], a = this.index[w.from], b = this.index[w.to];
      if (a !== undefined && b !== undefined) this.src[b][w.pin] = a;
    }
    this.settle();
    this.initing = false;
  }

  Sim.prototype.pin = function (i, k) {
    var s = this.src[i][k];
    return s < 0 ? 0 : this.out[s];
  };

  Sim.prototype.evalNode = function (i) {
    var t = this.types[i];
    switch (t) {
      case 'IN': case 'CLK': return this.inVal[i];
      case 'HIGH': return 1;
      case 'LOW': return 0;
      case 'OUT': case 'BUF': return this.pin(i, 0);
      case 'NOT': return this.pin(i, 0) ? 0 : 1;
      case 'DFF':
        var clk = this.pin(i, 1), q = this.out[i];
        if (!this.initing && !this.prevClk[i] && clk) q = this.sampD[i];
        this.prevClk[i] = clk;
        return q;
      default: return GATES[t].f(this.pin(i, 0), this.pin(i, 1));
    }
  };

  Sim.prototype.settle = function () {
    var changed, passes = 0, max = 200, i, v;
    do {
      changed = false; passes++;
      for (i = 0; i < this.n; i++) {
        v = this.evalNode(i);
        if (v !== this.out[i]) { this.out[i] = v; changed = true; }
      }
    } while (changed && passes < max);
    this.oscillating = changed;
    this.passes = passes;
  };

  // changes: { nameOrId: 0|1 } for IN / CLK nodes. Flip-flops sample D first.
  Sim.prototype.update = function (changes) {
    var k, i;
    for (k = 0; k < this.dffs.length; k++) {
      i = this.dffs[k];
      this.sampD[i] = this.pin(i, 0);
      this.prevClk[i] = this.pin(i, 1);
    }
    if (changes) {
      for (var name in changes) {
        i = this.names[name];
        if (i === undefined) throw new Error('no input named ' + name);
        this.inVal[i] = changes[name] ? 1 : 0;
      }
    }
    this.settle();
  };

  // One full clock cycle on the CLK node (default: the first CLK node).
  Sim.prototype.pulse = function (clkName) {
    if (!clkName) {
      for (var i = 0; i < this.n; i++) if (this.types[i] === 'CLK') { clkName = this.circuit.nodes[i].id; break; }
    }
    if (!clkName) throw new Error('circuit has no clock');
    var ch = {};
    ch[clkName] = 1; this.update(ch);
    ch[clkName] = 0; this.update(ch);
  };

  Sim.prototype.get = function (nameOrId) {
    var i = this.names[nameOrId];
    if (i === undefined) throw new Error('no node named ' + nameOrId);
    return this.out[i];
  };

  // value driven by a node; for a packed block, `k` picks the output pin
  Sim.prototype.valueOf = function (id, k) {
    var nd = this.top !== this.circuit ? findNode(this.top, id) : null;
    if (nd && nd.type === 'BLK') {
      var d = LIB[nd.blk]; if (!d || !d.outs[k || 0]) return 0;
      return this.out[this.index[id + '/' + d.outs[k || 0].id]];
    }
    return this.out[this.index[id]];
  };

  // ---- truth tables ----------------------------------------------------------
  // First listed input is the most significant bit of the row number.
  function truthTable(circuit, inputNames, outputNames) {
    var n = inputNames.length, rows = [], sim = new Sim(circuit);
    for (var m = 0; m < (1 << n); m++) {
      var ch = {}, ins = [];
      for (var k = 0; k < n; k++) {
        var bit = (m >> (n - 1 - k)) & 1;
        ch[inputNames[k]] = bit; ins.push(bit);
      }
      sim.update(ch);
      rows.push({
        in: ins,
        out: outputNames.map(function (o) { return sim.get(o); }),
        osc: sim.oscillating
      });
    }
    return rows;
  }

  return {
    GATES: GATES, IO: IO, isGate: isGate, pinCount: pinCount, pinsOf: pinsOf, outsOf: outsOf,
    setLib: setLib, getLib: getLib, flatten: flatten, hasBlocks: hasBlocks, makeBlock: makeBlock,
    create: create, addNode: addNode, addWire: addWire, removeNode: removeNode,
    removeWire: removeWire, findNode: findNode, gate: gate, clone: clone,
    cost: cost, validate: validate, Sim: Sim, truthTable: truthTable
  };
});
