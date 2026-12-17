/*
 * bench.js — R2.3: a tiny test-bench language for circuits + "bug hunt" missions (mutation testing). No DOM.
 *   A=1 B=0            set inputs (IN nodes, by name)
 *   expect S=1 C=0     check outputs/nodes right now          (also: "? S=1")
 *   clk  /  clk 3      pulse the clock once / three times
 *   ; comment          (also after a line)
 * Bug hunt: your script must PASS on the correct circuit and FAIL on every hidden buggy copy (a gate replaced or a wire stuck).
 */
(function (root, factory) {
  var api = factory(typeof module === 'object' && module.exports ? require('./logic.js') : root.Logic, typeof module === 'object' && module.exports ? require('./synth.js') : root.Synth);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Bench = api;
})(typeof self !== 'undefined' ? self : this, function (Logic, Synth) {
  'use strict';
  var MAX_LINES = 200;

  function parse(script) {
    var ops = [], errs = [], lines = String(script || '').split(/\r?\n/);
    if (lines.length > MAX_LINES) errs.push({ line: 0, code: 'toolong' });
    lines.forEach(function (raw, i) {
      var ln = i + 1, s = raw.replace(/;.*$/, '').trim(); if (!s) return;
      var m;
      if ((m = /^clk(?:\s+(\d+))?$/i.exec(s))) { var n = m[1] ? +m[1] : 1; if (n < 1 || n > 64) errs.push({ line: ln, code: 'clkn' }); else ops.push({ k: 'clk', n: n, line: ln }); return; }
      var toks = s.split(/[\s,]+/).filter(Boolean), group = 'set', cur = { set: {}, expect: {} }, bad = false, seen = { set: 0, expect: 0 }, first = toks[0] && /^(expect|\?)$/i.test(toks[0]);
      toks.forEach(function (tk, idx) {
        if (/^(expect|\?)$/i.test(tk)) { group = 'expect'; return; }
        var q = /^([A-Za-z_]\w*)=([01])$/.exec(tk);
        if (!q) { errs.push({ line: ln, code: 'syntax', p: { t: tk } }); bad = true; return; }
        cur[group][q[1]] = +q[2]; seen[group]++;
      });
      if (bad) return; if (!seen.set && !seen.expect) { errs.push({ line: ln, code: 'empty' }); return; }
      if (seen.set) ops.push({ k: 'set', kv: cur.set, line: ln });
      if (seen.expect) ops.push({ k: 'expect', kv: cur.expect, line: ln });
    });
    return { ok: !errs.length, ops: ops, errors: errs, expects: ops.filter(function (o) { return o.k === 'expect'; }).length };
  }

  // run a parsed script on a circuit. Fresh simulator, so every run starts from reset.
  function run(circuit, parsed) {
    var res = { ok: true, checks: [], errors: [], passed: 0, failed: 0 };
    var sim; try { sim = new Logic.Sim(circuit); } catch (e) { res.ok = false; res.errors.push({ line: 0, code: 'circuit', p: { why: String(e.message || e) } }); return res; }
    for (var i = 0; i < parsed.ops.length; i++) {
      var op = parsed.ops[i];
      try {
        if (op.k === 'set') sim.update(op.kv);
        else if (op.k === 'clk') { for (var j = 0; j < op.n; j++) sim.pulse(); }
        else {
          var got = {}, pass = true; Object.keys(op.kv).forEach(function (nm) { got[nm] = sim.get(nm); if (got[nm] !== op.kv[nm]) pass = false; });
          res.checks.push({ line: op.line, pass: pass, want: op.kv, got: got }); if (pass) res.passed++; else res.failed++;
        }
      } catch (e) { res.ok = false; res.errors.push({ line: op.line, code: /no input named/.test(e.message) ? 'noinput' : /no node named/.test(e.message) ? 'nonode' : /no clock/.test(e.message) ? 'noclk' : 'circuit', p: { why: String(e.message || e) } }); return res; }
    }
    return res;
  }

  // ---- behaviour signature & mutants --------------------------------------------------------------
  function ioNames(c) { var ins = [], outs = [], clk = false; c.nodes.forEach(function (n) { if (n.type === 'IN' && n.name) ins.push(n.name); else if (n.type === 'OUT' && n.name) outs.push(n.name); else if (n.type === 'CLK') clk = true; }); return { ins: ins, outs: outs, clk: clk }; }
  // exhaustive (combinational) or all input sequences up to `len` steps from reset (sequential)
  function signature(c, len) {
    var io = ioNames(c), n = io.ins.length, sig = [], sim, i;
    if (!io.clk) { var tt = Logic.truthTable(c, io.ins, io.outs); return tt.map(function (r) { return r.out.join(''); }).join('|'); }
    len = len || 6; var combos = 1 << n, total = Math.pow(combos, len);
    for (var s = 0; s < total; s++) {
      sim = new Logic.Sim(c); var code = s, row = '';
      for (i = 0; i < len; i++) { var x = code % combos; code = Math.floor(code / combos); var ch = {}; io.ins.forEach(function (nm, k) { ch[nm] = (x >> (n - 1 - k)) & 1; }); sim.update(ch); sim.pulse(); row += io.outs.map(function (o) { return sim.get(o); }).join('') + '.'; }
      sig.push(row);
    }
    return sig.join('|');
  }
  var SWAP = { AND: ['OR', 'NAND', 'XOR'], OR: ['AND', 'NOR', 'XOR'], NAND: ['AND', 'NOR'], NOR: ['OR', 'NAND'], XOR: ['OR', 'XNOR', 'AND'], XNOR: ['XOR'] };
  function mutants(ref) {
    var out = [], base = signature(ref), seen = {};
    function add(desc, mc) { var sg = signature(mc); if (sg === base || seen[sg]) return; seen[sg] = 1; out.push({ id: 'm' + (out.length + 1), desc: desc, circuit: mc }); }
    ref.nodes.forEach(function (nd) {
      if (SWAP[nd.type]) SWAP[nd.type].forEach(function (to) { var mc = Logic.clone(ref); mc.nodes.filter(function (x) { return x.id === nd.id; })[0].type = to; add({ kind: 'swap', node: nd.id, from: nd.type, to: to }, mc); });
      if (Logic.GATES[nd.type] || nd.type === 'NOT' || nd.type === 'IN') [0, 1].forEach(function (v) {
        var mc = Logic.clone(ref), k = Logic.addNode(mc, v ? 'HIGH' : 'LOW', 0, 0); mc.wires.forEach(function (w) { if (w.from === nd.id) w.from = k.id; }); add({ kind: 'stuck', node: nd.id, value: v }, mc);
      });
    });
    return out;
  }

  // ---- missions ---------------------------------------------------------------------------------
  function L2(en, fa) { return { en: en, fa: fa }; }
  function tableCircuit(inputs, outputs, fn) { var rows = []; for (var m = 0; m < (1 << inputs.length); m++) rows.push(fn(m)); return Synth.build({ inputs: inputs, outputs: outputs, rows: rows }, 'sop').circuit; }
  var MISSIONS = [
    { id: 'BH1', title: L2('Half adder', 'نیم‌جمع‌کننده'), brief: L2('Inputs A, B; outputs S (sum) and C (carry). Write a test script that passes on the correct circuit but fails on every buggy copy.', 'ورودی‌های A و B؛ خروجی‌های S (جمع) و C (نقلی). اسکریپتی بنویس که روی مدار درست پاس شود ولی روی هر نسخهٔ خراب رد شود.'),
      build: function () { return tableCircuit(['A', 'B'], ['S', 'C'], function (m) { var a = m >> 1 & 1, b = m & 1; return [a ^ b, a & b]; }); } },
    { id: 'BH2', title: L2('Multiplexer', 'مولتی‌پلکسر'), brief: L2('Y = B when S=1, else A. Inputs S, A, B.', 'اگر S=1 باشد Y=B، وگرنه Y=A. ورودی‌ها S و A و B.'),
      build: function () { return tableCircuit(['S', 'A', 'B'], ['Y'], function (m) { var s = m >> 2 & 1, a = m >> 1 & 1, b = m & 1; return [s ? b : a]; }); } },
    { id: 'BH3', title: L2('2-bit "greater than"', 'مقایسهٔ «بزرگ‌تر» دو بیتی'), brief: L2('G = 1 when the 2-bit number A1A0 is greater than B1B0.', 'وقتی عدد دوبیتی A1A0 از B1B0 بزرگ‌تر باشد G=1.'),
      build: function () { return tableCircuit(['A1', 'A0', 'B1', 'B0'], ['G'], function (m) { return [((m >> 2) & 3) > (m & 3) ? 1 : 0]; }); } },
    { id: 'BH4', title: L2('Sequence detector "101" (needs the clock)', 'تشخیص‌دهندهٔ دنباله «۱۰۱» (ساعت لازم است)'), brief: L2('Input X, output Z (and state LEDs Q1, Q0). Z goes 1 one clock after the pattern 1,0,1 was fed in. Use "X=…" then "clk".', 'ورودی X، خروجی Z (و LEDهای وضعیت Q1 و Q0). یک ساعت پس از وارد شدن الگوی ۱،۰،۱ مقدار Z برابر ۱ می‌شود. از «X=…» و بعد «clk» استفاده کن.'),
      build: function () { return Synth.buildFsm({ states: [{ name: 'S0', out: [0] }, { name: 'S1', out: [0] }, { name: 'S10', out: [0] }, { name: 'S101', out: [1] }], inputs: ['X'], outputs: ['Z'], next: [[0, 1], [2, 1], [0, 3], [2, 1]] }, 'sop').circuit; } }
  ];
  var cache = {};
  function prepare(id) {
    if (cache[id]) return cache[id];
    var m = MISSIONS.filter(function (x) { return x.id === id; })[0]; if (!m) return null;
    var ref = m.build(), muts = mutants(ref), io = ioNames(ref);
    return (cache[id] = { mission: m, ref: ref, mutants: muts, io: io, par: parFor(id, ref, muts, io) });
  }
  // par = greedy minimum number of expect lines that kills every mutant (combinational); fixed for the sequential mission
  function parFor(id, ref, muts, io) {
    if (io.clk) return 12;
    var n = io.ins.length, vecs = [], m, k; for (m = 0; m < (1 << n); m++) vecs.push(m);
    function row(c, v) { var ch = {}; io.ins.forEach(function (nm, i) { ch[nm] = (v >> (n - 1 - i)) & 1; }); var s = new Logic.Sim(c); s.update(ch); return io.outs.map(function (o) { return s.get(o); }).join(''); }
    var base = vecs.map(function (v) { return row(ref, v); }), kills = vecs.map(function (v) { return muts.map(function (mu) { return row(mu.circuit, v) !== base[v]; }); }), left = muts.map(function (_, i) { return i; }), used = 0;
    while (left.length) { var best = -1, bc = 0; vecs.forEach(function (v) { var c = left.filter(function (i) { return kills[v][i]; }).length; if (c > bc) { bc = c; best = v; } }); if (best < 0) break; left = left.filter(function (i) { return !kills[best][i]; }); used++; }
    return used;
  }
  function judge(id, script) {
    var P = prepare(id); if (!P) return { ok: false, error: 'mission' };
    var ps = parse(script); if (!ps.ok) return { ok: false, stage: 'parse', errors: ps.errors };
    if (!ps.expects) return { ok: false, stage: 'parse', errors: [{ line: 0, code: 'noexpect' }] };
    var r = run(P.ref, ps); if (!r.ok) return { ok: false, stage: 'run', errors: r.errors };
    if (r.failed) return { ok: false, stage: 'ref', failed: r.checks.filter(function (c) { return !c.pass; })[0] };
    var killed = [], survived = [];
    P.mutants.forEach(function (mu) { var q = run(mu.circuit, ps); (q.failed || !q.ok ? killed : survived).push(mu.id); });
    var all = !survived.length, stars = [all, all && ps.expects <= P.par + 2, all && ps.expects <= P.par];
    return { ok: true, killed: killed.length, total: P.mutants.length, survivors: survived, expects: ps.expects, par: P.par, stars: stars, score: stars.filter(Boolean).length };
  }
  // a concrete input row (or sequence) on which the first surviving mutant differs from the correct circuit
  function hint(id, survivors) {
    var P = prepare(id); if (!P || !survivors || !survivors.length) return null;
    var mu = P.mutants.filter(function (x) { return x.id === survivors[0]; })[0], io = P.io, n = io.ins.length, i;
    function val(c, v) { var ch = {}; io.ins.forEach(function (nm, k) { ch[nm] = (v >> (n - 1 - k)) & 1; }); var s = new Logic.Sim(c); s.update(ch); return io.outs.map(function (o) { return s.get(o); }).join(''); }
    if (!io.clk) { for (var v = 0; v < (1 << n); v++) if (val(P.ref, v) !== val(mu.circuit, v)) return { kind: 'row', set: io.ins.map(function (nm, k) { return nm + '=' + ((v >> (n - 1 - k)) & 1); }).join(' ') }; return null; }
    for (var len = 1; len <= 6; len++) for (var s = 0; s < (1 << len); s++) {
      var a = new Logic.Sim(P.ref), b = new Logic.Sim(mu.circuit), seq = [];
      for (i = 0; i < len; i++) { var x = (s >> i) & 1; seq.push(x); a.update({ X: x }); a.pulse(); b.update({ X: x }); b.pulse(); }
      if (io.outs.some(function (o) { return a.get(o) !== b.get(o); })) return { kind: 'seq', seq: seq.join('') };
    }
    return null;
  }
  // script for the player's own circuit: every input combination (combinational) with the circuit's current outputs
  function generate(circuit) {
    var io = ioNames(circuit), n = io.ins.length; if (!n || !io.outs.length || n > 6 || io.clk) return null;
    var tt = Logic.truthTable(circuit, io.ins, io.outs), lines = ['; generated from the current circuit — check each line against what you intend!'];
    tt.forEach(function (r) { lines.push(io.ins.map(function (nm, k) { return nm + '=' + r.in[k]; }).join(' ') + '   expect ' + io.outs.map(function (o, k) { return o + '=' + r.out[k]; }).join(' ')); });
    return lines.join('\n') + '\n';
  }

  return { parse: parse, run: run, mutants: mutants, signature: signature, ioNames: ioNames, MISSIONS: MISSIONS, prepare: prepare, judge: judge, hint: hint, generate: generate };
});
