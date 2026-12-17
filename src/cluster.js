/*
 * cluster.js — R4.5: a tiny multi-core machine ("Cluster"). No DOM.
 * A grid of cores, each running its own short program (≤ 10 instructions) and talking to its four neighbours (W E N S)
 * through blocking, one-value-at-a-time ports. The core marked IN reads the input stream, the core marked OUT writes the output stream.
 * Registers X and Y (values are clamped to −999…999). Instructions:
 *   MOV s,d   ADD s,d   SUB s,d (d += s / d −= s, d is X or Y)   NEG   SWP   NOP   JMP l   JEZ l  JNZ l  JGZ l  JLZ l (they test X)
 *   s: number | X | Y | NIL (0) | IN | W | E | N | S      d: X | Y | NIL | OUT | W | E | N | S
 * A read from a port waits until the neighbour has offered a value; a write waits until the neighbour has taken it.
 * Everything is synchronous and deterministic: one instruction per core per cycle unless it is waiting.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Cluster = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LIM = 999, MAXLINES = 10, DIRS = ['W', 'E', 'N', 'S'];
  var OPP = { W: 'E', E: 'W', N: 'S', S: 'N' }, DX = { W: -1, E: 1, N: 0, S: 0 }, DY = { W: 0, E: 0, N: -1, S: 1 };
  function clamp(v) { return v > LIM ? LIM : v < -LIM ? -LIM : v; }
  var OPS = { mov: 2, add: 2, sub: 2, neg: 0, swp: 0, nop: 0, jmp: 1, jez: 1, jnz: 1, jgz: 1, jlz: 1 };

  function idxOf(spec, c, r) { return r * spec.cols + c; }
  function neighbour(spec, i, d) {
    var c = i % spec.cols, r = Math.floor(i / spec.cols), nc = c + DX[d], nr = r + DY[d];
    if (nc < 0 || nr < 0 || nc >= spec.cols || nr >= spec.rows) return -1; return idxOf(spec, nc, nr);
  }
  function role(spec, i) {
    var c = i % spec.cols, r = Math.floor(i / spec.cols);
    return { isIn: spec.inCore[0] === c && spec.inCore[1] === r, isOut: spec.outCore[0] === c && spec.outCore[1] === r };
  }

  // ---- parse one core's source ----
  function parseCore(src, spec, i) {
    var rl = role(spec, i), errors = [], prog = [], labels = {}, lines = String(src || '').split('\n');
    function err(line, code, p) { errors.push({ core: i, line: line, code: code, p: p || {} }); }
    lines.forEach(function (raw, k) {
      var s = raw.replace(/;.*$/, '').trim(), ln = k + 1, m; if (!s) return;
      while ((m = /^([A-Za-z_]\w*)\s*:\s*/.exec(s))) { if (labels[m[1].toLowerCase()] !== undefined) err(ln, 'duplabel', { l: m[1] }); labels[m[1].toLowerCase()] = prog.length; s = s.slice(m[0].length); }
      if (!s) return;
      var mm = /^([A-Za-z]+)\s*(.*)$/.exec(s), op = mm[1].toLowerCase(), args = mm[2] ? mm[2].split(',').map(function (x) { return x.trim(); }) : [];
      if (OPS[op] === undefined) { err(ln, 'unknown', { t: mm[1] }); return; }
      if (args.length !== OPS[op]) { err(ln, 'argc', { op: op.toUpperCase(), n: OPS[op] }); return; }
      prog.push({ op: op, args: args, line: ln });
    });
    if (prog.length > MAXLINES) err(0, 'toolong', { n: prog.length, max: MAXLINES });
    function port(t, line, isSrc) {
      var u = t.toUpperCase();
      if (DIRS.indexOf(u) >= 0) { if (neighbour(spec, i, u) < 0) err(line, 'noport', { d: u }); return { k: 'port', d: u }; }
      if (u === 'X' || u === 'Y') return { k: 'reg', r: u.toLowerCase() };
      if (u === 'NIL') return { k: 'nil' };
      if (isSrc && u === 'IN') { if (!rl.isIn) err(line, 'noin'); return { k: 'in' }; }
      if (!isSrc && u === 'OUT') { if (!rl.isOut) err(line, 'noout'); return { k: 'out' }; }
      if (isSrc && /^-?\d+$/.test(t)) { var v = parseInt(t, 10); if (Math.abs(v) > LIM) err(line, 'range', { v: v }); return { k: 'num', v: clamp(v) }; }
      err(line, 'operand', { t: t, side: isSrc ? 'source' : 'destination' }); return { k: 'nil' };
    }
    prog.forEach(function (it) {
      if (it.op === 'mov') { it.s = port(it.args[0], it.line, true); it.d = port(it.args[1], it.line, false); }
      else if (it.op === 'add' || it.op === 'sub') { it.s = port(it.args[0], it.line, true); it.d = port(it.args[1], it.line, false); if (it.d.k !== 'reg') err(it.line, 'regdst', { op: it.op.toUpperCase() }); }
      else if (OPS[it.op] === 1) { var l = it.args[0].toLowerCase(); if (labels[l] === undefined) err(it.line, 'nolabel', { l: it.args[0] }); it.t = labels[l]; if (it.t >= prog.length) it.t = 0; }
    });
    return { prog: prog, errors: errors, size: prog.length };
  }

  // ---- machine ----
  function Machine(spec, srcs, input) {
    this.spec = spec; this.input = (input || []).slice(); this.errors = []; this.cores = [];
    var n = spec.cols * spec.rows;
    for (var i = 0; i < n; i++) {
      var p = parseCore(srcs[i] || '', spec, i); this.errors = this.errors.concat(p.errors);
      this.cores.push({ prog: p.prog, size: p.size, pc: 0, x: 0, y: 0, writing: null, state: p.prog.length ? 'run' : 'idle' });
    }
    this.offers = []; for (i = 0; i < n; i++) this.offers.push({});
    this.out = []; this.inIdx = 0; this.cycles = 0; this.status = this.errors.length ? 'error' : 'run';
  }
  Machine.prototype.totalSize = function () { return this.cores.reduce(function (a, c) { return a + c.size; }, 0); };
  Machine.prototype.snapshot = function () { return JSON.parse(JSON.stringify({ cores: this.cores.map(function (c) { return { pc: c.pc, x: c.x, y: c.y, writing: c.writing, state: c.state }; }), offers: this.offers, out: this.out, inIdx: this.inIdx, cycles: this.cycles, status: this.status })); };
  Machine.prototype.restore = function (s) {
    var m = this; s = JSON.parse(JSON.stringify(s));
    s.cores.forEach(function (c, i) { var k = m.cores[i]; k.pc = c.pc; k.x = c.x; k.y = c.y; k.writing = c.writing; k.state = c.state; });
    this.offers = s.offers; this.out = s.out; this.inIdx = s.inIdx; this.cycles = s.cycles; this.status = s.status;
  };
  Machine.prototype.step = function (expectLen) {
    if (this.status !== 'run') return;
    var self = this, spec = this.spec, staged = [], taken = [], progress = false;
    function adv(c) { c.pc = (c.pc + 1) % c.prog.length; }
    this.cores.forEach(function (c, i) {
      if (!c.prog.length) return;
      if (c.writing) { c.state = 'wwait'; return; }
      var it = c.prog[c.pc], rl = role(spec, i);
      function rd(s) {
        if (s.k === 'num') return { v: s.v }; if (s.k === 'nil') return { v: 0 };
        if (s.k === 'reg') return { v: c[s.r] };
        if (s.k === 'in') { if (!rl.isIn || self.inIdx >= self.input.length) return null; return { v: self.input[self.inIdx++] }; }
        if (s.k === 'port') {
          var nb = neighbour(spec, i, s.d); if (nb < 0) return null;
          var od = OPP[s.d], offer = self.offers[nb][od];
          if (offer === undefined) return null;
          for (var q = 0; q < taken.length; q++) if (taken[q].nb === nb && taken[q].dir === od) return null;
          taken.push({ nb: nb, dir: od }); return { v: offer };
        }
        return null;
      }
      function put(d, v) {
        if (d.k === 'reg') c[d.r] = clamp(v);
        else if (d.k === 'out') { if (rl.isOut) self.out.push(v); }
        else if (d.k === 'port') { staged.push({ core: i, dir: d.d, val: v }); c.writing = { dir: d.d }; c.state = 'wwait'; progress = true; return false; }
        return true;
      }
      var r;
      switch (it.op) {
        case 'mov': r = rd(it.s); if (!r) { c.state = 'rwait'; return; } if (put(it.d, r.v)) { adv(c); progress = true; c.state = 'run'; } return;
        case 'add': r = rd(it.s); if (!r) { c.state = 'rwait'; return; } c[it.d.r] = clamp(c[it.d.r] + r.v); adv(c); break;
        case 'sub': r = rd(it.s); if (!r) { c.state = 'rwait'; return; } c[it.d.r] = clamp(c[it.d.r] - r.v); adv(c); break;
        case 'neg': c.x = -c.x; adv(c); break;
        case 'swp': var t = c.x; c.x = c.y; c.y = t; adv(c); break;
        case 'nop': adv(c); break;
        case 'jmp': c.pc = it.t; break;
        case 'jez': if (c.x === 0) c.pc = it.t; else adv(c); break;
        case 'jnz': if (c.x !== 0) c.pc = it.t; else adv(c); break;
        case 'jgz': if (c.x > 0) c.pc = it.t; else adv(c); break;
        case 'jlz': if (c.x < 0) c.pc = it.t; else adv(c); break;
      }
      c.state = 'run'; progress = true;
    });
    taken.forEach(function (tk) { delete self.offers[tk.nb][tk.dir]; var w = self.cores[tk.nb]; w.writing = null; w.pc = (w.pc + 1) % w.prog.length; w.state = 'run'; progress = true; });
    staged.forEach(function (s) { self.offers[s.core][s.dir] = s.val; });
    this.cycles++;
    if (expectLen !== undefined && this.out.length >= expectLen) { this.status = 'done'; return; }
    if (!progress) this.status = 'deadlock';
  };

  function run(spec, srcs, input, expectLen, maxCycles) {
    var m = new Machine(spec, srcs, input);
    if (m.errors.length) return { status: 'error', errors: m.errors, cycles: 0, out: [], size: m.totalSize() };
    var lim = maxCycles || 5000;
    while (m.status === 'run' && m.cycles < lim) m.step(expectLen);
    if (m.status === 'run') m.status = 'timeout';
    return { status: m.status, cycles: m.cycles, out: m.out, size: m.totalSize(), machine: m };
  }

  // ---- missions ----
  function L2(en, fa) { return { en: en, fa: fa }; }
  function lcg(seed, n, lo, hi) { var a = seed >>> 0, r = []; for (var i = 0; i < n; i++) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; r.push(lo + ((a >>> 16) % (hi - lo + 1))); } return r; }
  var ONE = { cols: 1, rows: 1, inCore: [0, 0], outCore: [0, 0] };
  function tri(x) { return x * (x + 1) / 2; }
  var TASKS = [
    { id: 'C1', title: L2('Relay: 2x + 1', 'رله: ۲x + ۱'), grid: { cols: 2, rows: 1, inCore: [0, 0], outCore: [1, 0] }, maxCycles: 600, star3: 'compact', slack: 1,
      brief: L2('Two cores side by side. The left core can read IN, the right core can write OUT. For every input x write 2x + 1. Hint: the left core doubles the number and passes it to its neighbour with MOV X, E; the right core reads it with MOV W, X.', 'دو هستهٔ کنار هم. هستهٔ چپ می‌تواند IN را بخواند و هستهٔ راست می‌تواند در OUT بنویسد. برای هر ورودی x مقدار ۲x + ۱ را بنویس. راهنما: هستهٔ چپ عدد را دو برابر می‌کند و با MOV X, E به همسایه می‌دهد؛ هستهٔ راست آن را با MOV W, X می‌خواند.'),
      visible: [[3, -2, 0, 7, 10, -5, 4, 1]], hidden: [lcg(9, 12, -400, 400), [400, -400, 0, 1, -1, 399]],
      expect: function (a) { return a.map(function (x) { return 2 * x + 1; }); },
      ref: ['MOV IN, X\nADD X, X\nMOV X, E', 'MOV W, X\nADD 1, X\nMOV X, OUT'] },
    { id: 'C2', title: L2('Two lanes: triangle numbers', 'دو خط موازی: عددهای مثلثی'), grid: { cols: 2, rows: 2, inCore: [0, 0], outCore: [1, 1] }, single: ONE, maxCycles: 3000, star3: 'speed',
      brief: L2('For every input x (0…14) output x + (x−1) + … + 1. There is no multiply: a loop has to add. The input length is always even. One core needs about 4 cycles per unit of x. Use the grid: the top-left core hands items alternately to the top-right and bottom-left workers, and the bottom-right core collects their results in order. Star 3: beat the reference single-core program’s cycle count on every test (use the “one core” button to see your own single-core time).', 'برای هر ورودی x (از ۰ تا ۱۴) مقدار x + (x−۱) + … + ۱ را بنویس. ضرب نداریم: باید با حلقه جمع کنی. طول ورودی همیشه زوج است. یک هسته برای هر واحد x حدود ۴ چرخه لازم دارد. از شبکه استفاده کن: هستهٔ بالا‌چپ یکی‌درمیان کارها را به کارگرهای بالا‌راست و پایین‌چپ می‌دهد و هستهٔ پایین‌راست نتیجه‌ها را به ترتیب جمع می‌کند. ستارهٔ ۳: روی همهٔ تست‌ها از چرخهٔ برنامهٔ مرجعِ تک‌هسته‌ای سریع‌تر باشی (با دکمهٔ «یک هسته» زمان تک‌هسته‌ای خودت را ببین).'),
      visible: [[3, 0, 5, 1, 6, 2, 4, 7, 8, 2]], hidden: [lcg(4, 12, 0, 14), [14, 13, 12, 11, 0, 0, 1, 1], [14, 14, 14, 14, 14, 14]],
      expect: function (a) { return a.map(tri); },
      ref: ['MOV IN, E\nMOV IN, S', 'MOV W, X\nMOV 0, Y\nL: JEZ done\nADD X, Y\nSUB 1, X\nJMP L\ndone: MOV Y, S', 'MOV N, X\nMOV 0, Y\nL: JEZ done\nADD X, Y\nSUB 1, X\nJMP L\ndone: MOV Y, E', 'MOV N, OUT\nMOV W, OUT'],
      refSingle: ['MOV IN, X\nMOV 0, Y\nL: JEZ done\nADD X, Y\nSUB 1, X\nJMP L\ndone: MOV Y, OUT'] },
    { id: 'C3', title: L2('Filter and double', 'فیلتر و دو برابر'), grid: { cols: 2, rows: 1, inCore: [0, 0], outCore: [1, 0] }, maxCycles: 800, star3: 'compact', slack: 1,
      brief: L2('Output 2x for every positive input x and nothing at all for zero or negative inputs. Split the work: the left core drops the numbers that must not pass; the right core doubles and writes. Star 3: at most one instruction more than the reference (7 in total).', 'برای هر ورودی مثبت x مقدار ۲x را بنویس و برای صفر و منفی هیچ‌چیز ننویس. کار را تقسیم کن: هستهٔ چپ عددهایی را که نباید رد شوند دور می‌ریزد؛ هستهٔ راست دو برابر می‌کند و می‌نویسد. ستارهٔ ۳: حداکثر یک دستور بیشتر از مرجع (در مجموع ۷).'),
      visible: [[4, -3, 0, 7, -1, 2, 9, -8, 5, 1]], hidden: [[-5, -4, 3, -2, -1, 0, 6, 0, -9, 12], lcg(21, 14, -9, 9).map(function (v, i) { return i % 3 === 0 ? Math.abs(v) + 1 : v; })],
      expect: function (a) { return a.filter(function (x) { return x > 0; }).map(function (x) { return 2 * x; }); },
      ref: ['start: MOV IN, X\nJGZ pos\nJMP start\npos: MOV X, E', 'MOV W, X\nADD X, X\nMOV X, OUT'] }
  ];

  // ---- judging ----
  function judgeSpec(task, srcs, input, spec) {
    var want = task.expect(input), r = run(spec || task.grid, srcs, input, want.length, task.maxCycles);
    return { want: want, run: r };
  }
  function judge(task, srcs) {
    var sets = task.visible.concat(task.hidden), tests = [], i, errs = null, sizeTot = 0;
    for (i = 0; i < sets.length; i++) {
      var j = judgeSpec(task, srcs, sets[i]), r = j.run, verdict = 'AC', at = -1;
      if (r.status === 'error') { errs = r.errors; break; }
      sizeTot = r.size;
      if (r.status === 'deadlock') verdict = 'DEADLOCK'; else if (r.status === 'timeout') verdict = 'TLE'; else {
        for (var k = 0; k < j.want.length; k++) if (r.out[k] !== j.want[k]) { verdict = 'WA'; at = k; break; }
        if (verdict === 'AC' && r.out.length > j.want.length) { verdict = 'WA'; at = j.want.length; }
      }
      tests.push({ n: i + 1, hidden: i >= task.visible.length, verdict: verdict, cycles: r.cycles, at: at, got: at >= 0 ? r.out[at] : null, want: at >= 0 ? j.want[at] : null });
    }
    if (errs) return { stage: 'asm', errors: errs, ok: false };
    var vis = tests.filter(function (x) { return !x.hidden; }).every(function (x) { return x.verdict === 'AC'; }), all = tests.every(function (x) { return x.verdict === 'AC'; });
    var refSize = task.ref.reduce(function (a, s) { return a + parseCore(s, task.grid, 0).size; }, 0), third;
    if (task.star3 === 'speed') {
      third = all && sets.every(function (inp, n) { var base = judgeSpec(task, task.refSingle, inp, task.single).run; return tests[n].cycles < base.cycles; });
    } else third = all && sizeTot <= refSize + (task.slack || 0);
    return { stage: 'run', ok: vis, tests: tests, size: sizeTot, par: refSize, stars: [vis, all, third], star3: task.star3 };
  }
  // run a single-core attempt (grid ONE) and report the cycles (informational)
  function judgeSingle(task, src) {
    if (!task.single) return null; var out = []; var ok = true, tot = 0;
    task.visible.concat(task.hidden).forEach(function (inp) {
      var j = judgeSpec(task, [src], inp, task.single), r = j.run;
      if (r.status === 'error') { out.push({ error: r.errors }); ok = false; return; }
      var good = r.status === 'done' && r.out.length === j.want.length && r.out.every(function (v, k) { return v === j.want[k]; });
      if (!good) ok = false; tot += r.cycles; out.push({ cycles: r.cycles, ok: good });
    });
    return { ok: ok, tests: out, total: tot };
  }
  function baseline(task, inputIdx) { var sets = task.visible.concat(task.hidden), r = judgeSpec(task, task.refSingle, sets[inputIdx || 0], task.single).run; return r.cycles; }

  return { LIM: LIM, MAXLINES: MAXLINES, DIRS: DIRS, TASKS: TASKS, Machine: Machine, parseCore: parseCore, run: run, judge: judge, judgeSingle: judgeSingle, baseline: baseline, neighbour: neighbour, role: role };
});
