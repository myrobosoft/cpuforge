/*
 * synth.js — R2.1: truth table → minimal sum-of-products (Quine–McCluskey) → gate circuit. No DOM.
 * Row numbers follow Logic.truthTable: the first input is the most significant bit.
 * A table is { inputs:['A','B',…], outputs:['F',…], rows:[ [o0,o1,…] ×2^n ] } with each cell 0, 1 or 'x' (don't care).
 * An implicant is { mask, val }: bits set in `mask` are "don't care" in the product term; `val` holds the fixed bits.
 */
(function (root, factory) {
  var api = factory(typeof module === 'object' && module.exports ? require('./logic.js') : root.Logic);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Synth = api;
})(typeof self !== 'undefined' ? self : this, function (Logic) {
  'use strict';
  var MAX_INPUTS = 6;

  function popcount(x) { var c = 0; while (x) { c += x & 1; x >>= 1; } return c; }
  function key(i) { return i.mask + ':' + i.val; }

  // all prime implicants of the function whose ON-set ∪ DC-set is `terms`
  function primes(n, terms) {
    var cur = {}, out = {}, i;
    terms.forEach(function (m) { cur[key({ mask: 0, val: m })] = { mask: 0, val: m }; });
    while (Object.keys(cur).length) {
      var list = Object.keys(cur).map(function (k) { return cur[k]; }), used = {}, next = {};
      for (i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) {
        var a = list[i], b = list[j];
        if (a.mask !== b.mask) continue;
        var d = a.val ^ b.val;
        if (d && (d & (d - 1)) === 0) {
          var m = { mask: a.mask | d, val: a.val & ~d };
          next[key(m)] = m; used[key(a)] = 1; used[key(b)] = 1;
        }
      }
      list.forEach(function (p) { if (!used[key(p)]) out[key(p)] = p; });
      cur = next;
    }
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  function covers(p, m) { return ((m & ~p.mask) === p.val); }
  function literals(n, p) { return n - popcount(p.mask); }

  // minimal cover of the ON-set: fewest products, then fewest literals (exact branch & bound; fine for n ≤ 6)
  function minimize(n, ones, dcs) {
    ones = (ones || []).slice().sort(function (a, b) { return a - b; }); dcs = dcs || [];
    if (!ones.length) return { implicants: [], const0: true, const1: false, primes: [] };
    var P = primes(n, ones.concat(dcs)), full = (1 << n);
    if (ones.length + dcs.length === full) return { implicants: [{ mask: full - 1, val: 0 }], const0: false, const1: true, primes: P };
    var cov = P.map(function (p) { return ones.filter(function (m) { return covers(p, m); }); }), best = null;
    function cost(sel) { return sel.length * 1000 + sel.reduce(function (s, k) { return s + literals(n, P[k]); }, 0); }
    function go(left, sel) {
      if (best && cost(sel) >= best.c) return;
      if (!left.length) { best = { c: cost(sel), sel: sel.slice() }; return; }
      // branch on the minterm with the fewest covering primes
      var pick = null, pc = null;
      left.forEach(function (m) { var c = []; for (var k = 0; k < P.length; k++) if (covers(P[k], m)) c.push(k); if (!pc || c.length < pc.length) { pc = c; pick = m; } });
      pc.sort(function (a, b) { return cov[b].length - cov[a].length; });
      pc.forEach(function (k) { sel.push(k); go(left.filter(function (m) { return !covers(P[k], m); }), sel); sel.pop(); });
    }
    go(ones, []);
    var imps = best.sel.map(function (k) { return P[k]; }).sort(function (a, b) { return a.val - b.val || a.mask - b.mask; });
    return { implicants: imps, const0: false, const1: false, primes: P };
  }

  // textbook expression: "AB' + C"; constants "0"/"1"
  function exprText(n, names, res) {
    if (res.const0) return '0'; if (res.const1) return '1';
    return res.implicants.map(function (p) {
      var s = '';
      for (var k = 0; k < n; k++) { var bit = n - 1 - k; if (p.mask >> bit & 1) continue; s += names[k] + ((p.val >> bit & 1) ? '' : "'"); }
      return s;
    }).join(' + ');
  }

  function validateTable(tb) {
    var errs = [], n = tb && tb.inputs ? tb.inputs.length : 0;
    if (!n || n > MAX_INPUTS) errs.push('inputs');
    else if (!tb.outputs || !tb.outputs.length) errs.push('outputs');
    else if (!tb.rows || tb.rows.length !== (1 << n)) errs.push('rows');
    else tb.rows.forEach(function (r) { if (r.length !== tb.outputs.length) errs.push('width'); r.forEach(function (v) { if (v !== 0 && v !== 1 && v !== 'x') errs.push('cell'); }); });
    return errs;
  }

  function analyse(tb) {
    var n = tb.inputs.length;
    return tb.outputs.map(function (name, o) {
      var ones = [], dcs = [];
      tb.rows.forEach(function (r, m) { if (r[o] === 1) ones.push(m); else if (r[o] === 'x') dcs.push(m); });
      var res = minimize(n, ones, dcs); res.name = name; res.expr = exprText(n, tb.inputs, res); res.ones = ones.length; res.dcs = dcs.length;
      return res;
    });
  }

  // ---- circuit construction -------------------------------------------------
  // style 'sop': NOT / AND / OR.  style 'nand': NAND–NAND (every gate is a NAND or NOT).
  function build(tb, style) {
    var errs = validateTable(tb); if (errs.length) return { ok: false, errors: errs };
    style = style === 'nand' ? 'nand' : 'sop';
    var n = tb.inputs.length, an = analyse(tb), c = Logic.create(), ins = {}, nots = {}, k;
    function G(type, a, b) { var g = Logic.addNode(c, type, 0, 0); Logic.addWire(c, a.id, g.id, 0); if (b) Logic.addWire(c, b.id, g.id, 1); return g; }
    for (k = 0; k < n; k++) ins[k] = Logic.addNode(c, 'IN', 0, 0, { name: tb.inputs[k] });
    function lit(idx, pos) { if (pos) return ins[idx]; if (!nots[idx]) nots[idx] = G('NOT', ins[idx]); return nots[idx]; }
    function pair(type, a, b) { return (style === 'nand' && type === 'AND') ? G('NOT', G('NAND', a, b)) : (style === 'nand' && type === 'OR') ? G('NAND', G('NOT', a), G('NOT', b)) : G(type, a, b); }
    function chain(type, list) { var acc = list[0]; for (var i = 1; i < list.length; i++) acc = pair(type, acc, list[i]); return acc; }
    function nandAll(list) { if (list.length === 1) return G('NOT', list[0]); if (list.length === 2) return G('NAND', list[0], list[1]); return G('NAND', chain('AND', list.slice(0, -1)), list[list.length - 1]); }
    function product(p) {
      var l = []; for (var i = 0; i < n; i++) { var bit = n - 1 - i; if (!(p.mask >> bit & 1)) l.push(lit(i, !!(p.val >> bit & 1))); }
      return l;
    }
    an.forEach(function (res) {
      var src;
      if (res.const0) src = Logic.addNode(c, 'LOW', 0, 0);
      else if (res.const1) src = Logic.addNode(c, 'HIGH', 0, 0);
      else {
        var prods = res.implicants.map(product);
        if (prods.length === 1 || style === 'sop') {
          var outs = prods.map(function (l) { return l.length ? chain('AND', l) : null; });
          src = chain('OR', outs);
        } else {
          src = nandAll(prods.map(function (l) { return nandAll(l); }));
        }
      }
      var o = Logic.addNode(c, 'OUT', 0, 0, { name: res.name }); Logic.addWire(c, src.id, o.id, 0);
    });
    layout(c);
    return { ok: true, circuit: c, analysis: an, style: style, cost: Logic.cost(c) };
  }

  // left-to-right layers by logic depth; inputs/outputs at the edges
  function layout(c) {
    var level = {}, byId = {}; c.nodes.forEach(function (nd) { byId[nd.id] = nd; });
    function lv(id) { if (level[id] != null) return level[id]; var ws = c.wires.filter(function (w) { return w.to === id && byId[w.from].type !== 'DFF'; }); return (level[id] = ws.length ? 1 + Math.max.apply(null, ws.map(function (w) { return lv(w.from); })) : 0); }
    c.nodes.forEach(function (nd) { lv(nd.id); });
    var maxL = Math.max.apply(null, Object.keys(level).map(function (k) { return level[k]; }));
    var rowAt = {};
    c.nodes.forEach(function (nd) {
      var L = nd.type === 'OUT' ? maxL : level[nd.id]; rowAt[L] = (rowAt[L] || 0);
      nd.x = 30 + L * 110; nd.y = 30 + rowAt[L] * 62; rowAt[L]++;
    });
  }


  // ---- R2.2: finite-state machines (Moore) → flip-flops + next-state logic ------------------------
  // spec = { states:[{name, out:[0|1 per output]}], inputs:['X',…] (0–2), outputs:['Z',…], next:[ [nextStateIndex per input combo] per state ] }
  // State 0 is the reset state (flip-flops power up at 0). Input combo number = the inputs read as a binary number, first input = MSB.
  function fsmBits(n) { var b = 1; while ((1 << b) < n) b++; return b; }
  function validateFsm(spec) {
    var errs = [], ns = spec && spec.states ? spec.states.length : 0;
    if (ns < 2 || ns > 8) errs.push('states');
    else if (!spec.inputs || spec.inputs.length > 2) errs.push('inputs');
    else if (!spec.outputs || !spec.outputs.length || spec.outputs.length > 4) errs.push('outputs');
    else {
      var combos = 1 << spec.inputs.length;
      spec.states.forEach(function (st, i) {
        if (!st.out || st.out.length !== spec.outputs.length || st.out.some(function (v) { return v !== 0 && v !== 1; })) errs.push('out');
        var nx = spec.next[i]; if (!nx || nx.length !== combos || nx.some(function (v) { return !(v >= 0 && v < ns && v === Math.floor(v)); })) errs.push('next');
      });
    }
    return errs;
  }
  function fsmTable(spec) {
    var nb = fsmBits(spec.states.length), nin = spec.inputs.length, qn = [], rows = [], i, m;
    for (i = nb - 1; i >= 0; i--) qn.push('Q' + i);
    for (m = 0; m < (1 << (nb + nin)); m++) {
      var code = m >> nin, x = m & ((1 << nin) - 1), row = [];
      if (code >= spec.states.length) { for (i = 0; i < nb + spec.outputs.length; i++) row.push('x'); }
      else { var nx = spec.next[code][x]; for (i = nb - 1; i >= 0; i--) row.push((nx >> i) & 1); spec.states[code].out.forEach(function (v) { row.push(v); }); }
      rows.push(row);
    }
    var dn = []; for (i = nb - 1; i >= 0; i--) dn.push('D' + i);
    return { inputs: qn.concat(spec.inputs), outputs: dn.concat(spec.outputs), rows: rows, nb: nb };
  }
  function buildFsm(spec, style) {
    var errs = validateFsm(spec); if (errs.length) return { ok: false, errors: errs };
    var tb = fsmTable(spec), nb = tb.nb, b = build(tb, style); if (!b.ok) return b;
    var c = b.circuit, byName = function (type, name) { return c.nodes.filter(function (n) { return n.type === type && n.name === name; })[0]; };
    var clk = Logic.addNode(c, 'CLK', 0, 0, { name: 'CLK' });
    for (var i = nb - 1; i >= 0; i--) {
      var qin = byName('IN', 'Q' + i), dout = byName('OUT', 'D' + i), ff = Logic.addNode(c, 'DFF', 0, 0);
      var drv = c.wires.filter(function (w) { return w.to === dout.id; })[0];
      Logic.addWire(c, drv.from, ff.id, 0); Logic.addWire(c, clk.id, ff.id, 1);
      c.wires.filter(function (w) { return w.from === qin.id; }).forEach(function (w) { w.from = ff.id; });   // the old input now comes from the flip-flop
      Logic.removeNode(c, qin.id); Logic.removeNode(c, dout.id);
      var q = Logic.addNode(c, 'OUT', 0, 0, { name: 'Q' + i }); Logic.addWire(c, ff.id, q.id, 0);   // state LED
    }
    layout(c);
    return { ok: true, circuit: c, analysis: b.analysis, table: tb, nb: nb, style: b.style, cost: Logic.cost(c), codes: spec.states.map(function (_, k) { return k.toString(2).padStart(nb, '0'); }) };
  }
  // replay from reset: every reachable (state, input) must give the next state and Moore outputs of the spec
  function verifyFsm(spec, circuit) {
    var nin = spec.inputs.length, nb = fsmBits(spec.states.length), combos = 1 << nin, paths = { 0: [] }, queue = [0], bad = [], s, x;
    while (queue.length) { s = queue.shift(); for (x = 0; x < combos; x++) { var n2 = spec.next[s][x]; if (!(n2 in paths)) { paths[n2] = paths[s].concat([x]); queue.push(n2); } } }
    function sim(path) {
      var sm = new Logic.Sim(circuit); path.forEach(function (xx) { sm.update(setIn(xx)); sm.pulse('CLK'); }); return sm;
    }
    function setIn(xx) { var ch = {}; spec.inputs.forEach(function (nm, k) { ch[nm] = (xx >> (nin - 1 - k)) & 1; }); return ch; }
    function code(sm) { var v = 0; for (var i = nb - 1; i >= 0; i--) v = (v << 1) | sm.get('Q' + i); return v; }
    Object.keys(paths).forEach(function (k) {
      var st = +k; for (x = 0; x < combos; x++) {
        var sm = sim(paths[st]);
        if (code(sm) !== st) { bad.push({ state: st, input: x, why: 'state', got: code(sm) }); continue; }
        spec.outputs.forEach(function (o, i) { if (sm.get(o) !== spec.states[st].out[i]) bad.push({ state: st, input: x, why: 'out', name: o, got: sm.get(o) }); });
        sm.update(setIn(x)); sm.pulse('CLK');
        if (code(sm) !== spec.next[st][x]) bad.push({ state: st, input: x, why: 'next', got: code(sm), want: spec.next[st][x] });
      }
    });
    return { ok: !bad.length, bad: bad, reachable: Object.keys(paths).length };
  }

  // does the circuit realise the table on every non-don't-care row?
  function verify(tb, circuit) {
    var rows = Logic.truthTable(circuit, tb.inputs, tb.outputs), bad = [];
    rows.forEach(function (r, m) { tb.rows[m].forEach(function (v, o) { if (v !== 'x' && r.out[o] !== v) bad.push({ row: m, out: o, want: v, got: r.out[o] }); }); });
    return { ok: !bad.length, bad: bad };
  }

  // the naive "one AND per 1-row" circuit, for the before/after comparison
  function naive(tb) {
    var t2 = { inputs: tb.inputs, outputs: tb.outputs, rows: tb.rows }, n = tb.inputs.length, c = Logic.create(), ins = [], nots = {};
    tb.inputs.forEach(function (nm) { ins.push(Logic.addNode(c, 'IN', 0, 0, { name: nm })); });
    function G(type, a, b) { var g = Logic.addNode(c, type, 0, 0); Logic.addWire(c, a.id, g.id, 0); if (b) Logic.addWire(c, b.id, g.id, 1); return g; }
    tb.outputs.forEach(function (name, o) {
      var prods = [];
      tb.rows.forEach(function (r, m) {
        if (r[o] !== 1) return; var acc = null;
        for (var i = 0; i < n; i++) { var pos = (m >> (n - 1 - i)) & 1, l = pos ? ins[i] : (nots[i] = nots[i] || G('NOT', ins[i])); acc = acc ? G('AND', acc, l) : l; }
        prods.push(acc);
      });
      var src = prods.length ? prods.reduce(function (a, b) { return G('OR', a, b); }) : Logic.addNode(c, 'LOW', 0, 0);
      Logic.addWire(c, src.id, Logic.addNode(c, 'OUT', 0, 0, { name: name }).id, 0);
    });
    return { circuit: c, cost: Logic.cost(c) };
  }

  return { MAX_INPUTS: MAX_INPUTS, primes: primes, minimize: minimize, exprText: exprText, validateTable: validateTable, analyse: analyse, build: build, verify: verify, naive: naive, layout: layout, validateFsm: validateFsm, fsmTable: fsmTable, fsmBits: fsmBits, buildFsm: buildFsm, verifyFsm: verifyFsm };
});
