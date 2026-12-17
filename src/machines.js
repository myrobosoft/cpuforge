/*
 * machines.js — the "Machines" tasks: the SAME small problems solved on AVR (8-bit RISC micro), ARM (32-bit RISC)
 * and compared with the player's own CPU. Hidden tests, stars (correct / fast / small), cross-architecture comparison. No DOM.
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory(isNode ? require('./avr.js') : root.Avr, isNode ? require('./arm.js') : root.Arm, isNode ? require('./cpu.js') : root.CPU);
  if (isNode) module.exports = api; else root.Machines = api;
})(typeof self !== 'undefined' ? self : this, function (AVR, ARM, CPU) {
  'use strict';
  function L2(en, fa) { return { en: en, fa: fa }; }
  function lcg(seed) { var a = seed >>> 0; return function () { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a >>> 8; }; }
  var CLOCK = { avr: 16, arm: 50 }; // MHz, typical values (documented in the UI)
  var T = [];

  function mk(id, title, brief, tests, bench, ref, extra) { var t = { id: id, title: title, brief: brief, tests: tests, bench: bench, ref: ref }; for (var k in (extra || {})) t[k] = extra[k]; T.push(t); }
  var r1 = lcg(11);
  var sumTests = [0, 1, 2, 3, 5, 10, 17, 20].map(function (n) { return { input: [n], expect: [n * (n + 1) / 2] }; });
  function g(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  var gcdTests = [[12, 18], [7, 5], [255, 255], [1, 255], [200, 150], [221, 247], [96, 36]].map(function (p) { return { input: p, expect: [g(p[0], p[1])] }; });
  for (var i = 0; i < 6; i++) { var a = 1 + r1() % 255, b = 1 + r1() % 255; gcdTests.push({ input: [a, b], expect: [g(a, b)] }); }
  function pc(n) { var c = 0; while (n) { c += n & 1; n >>= 1; } return c; }
  var popTests = [0, 1, 255, 128, 170, 85, 7].map(function (n) { return { input: [n], expect: [pc(n)] }; });
  for (i = 0; i < 6; i++) { var v = r1() % 256; popTests.push({ input: [v], expect: [pc(v)] }); }
  var maxTests = [[3, 4, 9, 7], [1, 0], [2, 255, 255], [4, 1, 2, 3, 4], [5, 9, 8, 7, 6, 5]].map(function (a) { return { input: a, expect: [Math.max.apply(null, a.slice(1))] }; });
  for (i = 0; i < 6; i++) { var n = 1 + r1() % 8, arr = [n]; for (var j = 0; j < n; j++) arr.push(r1() % 256); maxTests.push({ input: arr, expect: [Math.max.apply(null, arr.slice(1))] }); }
  var mulTests = [[0, 5], [1, 1], [255, 255], [16, 16], [100, 200], [13, 17]].map(function (p) { var r = p[0] * p[1]; return { input: p, expect: [r & 255, r >> 8] }; });
  for (i = 0; i < 6; i++) { var x = r1() % 256, y = r1() % 256; mulTests.push({ input: [x, y], expect: [(x * y) & 255, (x * y) >> 8] }); }
  var arrTests = [[3, 10, 20, 30], [1, 255], [4, 100, 100, 100, 100], [2, 0, 0]].map(function (a) { var s = a.slice(1).reduce(function (x, y) { return x + y; }, 0); return { input: [], mem: a, expect: [s & 255] }; });
  for (i = 0; i < 5; i++) { var m = 1 + r1() % 10, ar = [m], sm = 0; for (j = 0; j < m; j++) { var q = r1() % 256; ar.push(q); sm += q; } arrTests.push({ input: [], mem: ar, expect: [sm & 255] }); }

  mk('M1', L2('Sum 1 … N', 'جمع ۱ تا N'), L2('Read N (0–20) and output 1 + 2 + … + N.', 'N (۰ تا ۲۰) را بخوان و ۱ + ۲ + … + N را خروجی بده.'), sumTests, { input: [20] }, {
    avr: '  in r16, PINB        ; N\n  clr r17             ; sum\nloop:\n  tst r16\n  breq done\n  add r17, r16\n  dec r16\n  rjmp loop\ndone:\n  out PORTB, r17\n  sleep\n',
    arm: '  swi 2               @ R0 = N\n  mov r1, #0          @ sum\n  cmp r0, #0\nloop:\n  addne r1, r1, r0    @ conditional execution: no branch needed\n  subnes r0, r0, #1\n  bne loop\n  mov r0, r1\n  swi 1\n  swi 0\n',
    cpu: '  IN R0\n  LDI R1, 0\nloop:\n  CMPI R0, 0\n  JZ done\n  ADD R1, R0\n  DEC R0\n  JMP loop\ndone:\n  OUT R1\n  HLT\n' });
  mk('M2', L2('Greatest common divisor', 'بزرگ‌ترین مقسوم‌علیه مشترک'), L2('Read A and B (1–255) and output their greatest common divisor (subtract the smaller from the larger until equal).', 'A و B (۱ تا ۲۵۵) را بخوان و بزرگ‌ترین مقسوم‌علیه مشترکشان را خروجی بده (کوچک‌تر را از بزرگ‌تر کم کن تا برابر شوند).'), gcdTests, { input: [255, 119] }, {
    avr: '  in r16, PINB\n  in r17, PINB\nloop:\n  cp r16, r17\n  breq done\n  brlo less\n  sub r16, r17\n  rjmp loop\nless:\n  sub r17, r16\n  rjmp loop\ndone:\n  out PORTB, r16\n  sleep\n',
    arm: '  swi 2\n  mov r1, r0\n  swi 2\nloop:\n  cmp r0, r1\n  subgt r0, r0, r1   @ both subtractions are conditional:\n  sublt r1, r1, r0   @ the loop body has no branches inside\n  bne loop\n  swi 1\n  swi 0\n',
    cpu: null, contest: 'P3' });
  mk('M3', L2('Count the one-bits', 'شمارش بیت‌های یک'), L2('Read a byte and output how many of its bits are 1.', 'یک بایت بخوان و بگو چندتا از بیت‌هایش ۱ است.'), popTests, { input: [237] }, {
    avr: '  in r16, PINB\n  clr r17\nloop:\n  tst r16\n  breq done\n  lsr r16             ; carry = the bit that fell off\n  brcc loop\n  inc r17\n  rjmp loop\ndone:\n  out PORTB, r17\n  sleep\n',
    arm: '  swi 2\n  mov r1, #0\nloop:\n  movs r0, r0, lsr #1   @ shift AND set flags: C = bit, Z = nothing left\n  addcs r1, r1, #1\n  bne loop\n  mov r0, r1\n  swi 1\n  swi 0\n',
    cpu: null, contest: 'P2' });
  mk('M4', L2('Largest of N numbers', 'بزرگ‌ترین از N عدد'), L2('Read N (1–8), then N numbers (0–255). Output the largest.', 'N (۱ تا ۸) و بعد N عدد (۰ تا ۲۵۵) را بخوان. بزرگ‌ترین را خروجی بده.'), maxTests, { input: [8, 12, 200, 7, 99, 250, 3, 77, 1] }, {
    avr: '  in r16, PINB        ; N\n  clr r17             ; max\nloop:\n  in r18, PINB\n  cp r17, r18\n  brsh keep           ; max >= x: keep\n  mov r17, r18\nkeep:\n  dec r16\n  brne loop\n  out PORTB, r17\n  sleep\n',
    arm: '  swi 2\n  mov r2, r0          @ count\n  mov r1, #0          @ max\nloop:\n  swi 2\n  cmp r0, r1\n  movhi r1, r0        @ unsigned higher: conditional move\n  subs r2, r2, #1\n  bne loop\n  mov r0, r1\n  swi 1\n  swi 0\n',
    cpu: '  IN R0\n  LDI R1, 0\nloop:\n  IN R2\n  CMP R1, R2\n  JNC skip\n  MOV R1, R2\nskip:\n  DEC R0\n  JNZ loop\n  OUT R1\n  HLT\n' });
  mk('M5', L2('Multiply 8 × 8 → 16 bits', 'ضرب ۸ × ۸ ← ۱۶ بیت'), L2('Read A and B (0–255). Output the low byte, then the high byte of A × B. Notice what each architecture gives you for free.', 'A و B (۰ تا ۲۵۵) را بخوان. اول بایت پایین و بعد بایت بالای A × B را خروجی بده. ببین هر معماری چه چیزی را رایگان می‌دهد.'), mulTests, { input: [200, 150] }, {
    avr: '  in r16, PINB\n  in r17, PINB\n  mul r16, r17        ; 16-bit result in r1:r0 (2 cycles)\n  out PORTB, r0\n  out PORTB, r1\n  sleep\n',
    arm: '  swi 2\n  mov r1, r0\n  swi 2\n  mul r2, r0, r1      @ 32-bit result\n  and r0, r2, #255\n  swi 1\n  mov r0, r2, lsr #8\n  swi 1\n  swi 0\n',
    cpu: null });
  mk('M6', L2('Sum an array in RAM', 'جمع آرایه در RAM'), L2('The RAM holds a byte N followed by N bytes (AVR: from 0x0100, ARM: from 0x4000, your CPU: from address 0). Output their sum modulo 256.', 'RAM یک بایت N و بعد N بایت دارد (AVR: از ۰x۰۱۰۰، ARM: از ۰x۴۰۰۰، CPU تو: از آدرس ۰). مجموعشان به پیمانهٔ ۲۵۶ را خروجی بده.'), arrTests, { input: [], mem: [10, 250, 3, 77, 90, 14, 200, 66, 5, 1, 100] }, {
    avr: '  ldi r26, 0x00       ; X = 0x0100\n  ldi r27, 0x01\n  ld r16, X+          ; N (pointer moves on)\n  clr r17\nloop:\n  ld r18, X+\n  add r17, r18\n  dec r16\n  brne loop\n  out PORTB, r17\n  sleep\n',
    arm: '  mov r1, #0x4000\n  ldrb r2, [r1], #1   @ N, then advance the pointer (post-index)\n  mov r3, #0\nloop:\n  ldrb r0, [r1], #1\n  add r3, r3, r0\n  subs r2, r2, #1\n  bne loop\n  and r0, r3, #255\n  swi 1\n  swi 0\n',
    cpu: '  LD R0, [0]\n  LDI R1, 1\n  LDI R2, 0\nloop:\n  LDX R3, [R1]\n  ADD R2, R3\n  INC R1\n  DEC R0\n  JNZ loop\n  OUT R2\n  HLT\n' });

  function same(a, b) { return a && b && a.length === b.length && a.every(function (v, i) { return v === b[i]; }); }

  function runAvr(src, test) {
    var a = AVR.assemble(src); if (!a.ok) return { stage: 'asm', errors: a.errors };
    var m = new AVR.Machine(a.flash, { input: test.input, mem: test.mem || [] }), r = m.run(2000000);
    return { stage: 'run', verdict: r.reason === 'limit' ? 'TLE' : r.reason === 'error' ? 'RTE' : same(m.out.map(function (o) { return o.v; }), test.expect) ? 'AC' : 'WA', cycles: m.cycles, bytes: a.size * 2, got: m.out.map(function (o) { return o.v; }), error: m.error, instrs: m.instrs };
  }
  function runArm(src, test) {
    var a = ARM.assemble(src); if (!a.ok) return { stage: 'asm', errors: a.errors };
    var m = new ARM.Machine(a.bytes, { input: test.input, mem: test.mem || [] }), r = m.run(3000000);
    return { stage: 'run', verdict: r.reason === 'limit' ? 'TLE' : r.reason === 'error' ? 'RTE' : same(m.out.map(function (o) { return o.v; }), test.expect) ? 'AC' : 'WA', cycles: m.cycles, bytes: a.size, got: m.out.map(function (o) { return o.v; }), error: m.error, instrs: m.instrs };
  }
  function runCpu(cfgIn, src, test) {
    var cfg = CPU.normalize(cfgIn), isa = CPU.buildISA(cfg); if (!isa.ok) return { stage: 'design', errors: isa.errors };
    var a = CPU.assemble(src, cfg, isa); if (!a.ok) return { stage: 'asm', errors: a.errors };
    var m = new CPU.Machine(cfg, a, { input: test.input, mem: test.mem || [] }), r = m.run(500000);
    var got = m.out.map(function (o) { return o.v; });
    return { stage: 'run', verdict: r.reason === 'limit' ? 'TLE' : r.reason === 'error' ? 'RTE' : same(got, test.expect) ? 'AC' : 'WA', cycles: m.cycles, bytes: a.program.length * Math.ceil(cfg.bits / 8), words: a.program.length, got: got, instrs: m.instrs, cost: CPU.cost(cfg, isa) };
  }
  var RUN = { avr: runAvr, arm: runArm };

  // judge a player's program for AVR or ARM: all tests must pass; stars are measured against the reference solution
  function judge(kind, task, src) {
    var res = { kind: kind, stage: 'run', tests: [], ok: false, worst: 0, bytes: 0 };
    for (var i = 0; i < task.tests.length; i++) {
      var r = RUN[kind](src, task.tests[i]);
      if (r.stage !== 'run') { res.stage = r.stage; res.errors = r.errors; return res; }
      res.tests.push({ n: i + 1, verdict: r.verdict, cycles: r.cycles, error: r.error }); res.worst = Math.max(res.worst, r.cycles); res.bytes = r.bytes;
    }
    res.ok = res.tests.every(function (t) { return t.verdict === 'AC'; });
    var ref = refStats(kind, task);
    res.par = ref; res.stars = [res.ok, res.ok && res.worst <= Math.ceil(ref.worst * 1.3), res.ok && res.bytes <= ref.bytes + 4];
    return res;
  }
  var _ref = {};
  function refStats(kind, task) {
    var key = kind + task.id; if (_ref[key]) return _ref[key];
    var worst = 0, bytes = 0; task.tests.forEach(function (t) { var r = RUN[kind](task.ref[kind], t); worst = Math.max(worst, r.cycles); bytes = r.bytes; });
    return (_ref[key] = { worst: worst, bytes: bytes });
  }

  // cross-architecture comparison on the benchmark input; "your CPU" runs the Contest/Machines Classic-8 style reference on the player's design
  function compare(task, cfg, Contest) {
    var bench = task.bench, rows = [], exp = null;
    // expected output from the AVR reference (all references are tested to agree)
    function row(name, r, mhz, note) { rows.push({ name: name, ok: r && r.stage === 'run' && r.verdict === 'AC', stage: r && r.stage, errors: r && r.errors, cycles: r && r.cycles, bytes: r && r.bytes, instrs: r && r.instrs, mhz: mhz, us: r && r.cycles ? r.cycles / mhz : null, note: note }); }
    var tb = { input: bench.input, mem: bench.mem, expect: null };
    var a = runAvr(task.ref.avr, tb); tb.expect = a.got;
    row('AVR (8-bit, 16 MHz)', runAvr(task.ref.avr, tb), CLOCK.avr);
    row('ARM (32-bit, 50 MHz)', runArm(task.ref.arm, tb), CLOCK.arm);
    var src = task.ref.cpu || (task.ref.contest && Contest && Contest.REF[task.ref.contest]);
    if (src) { var c = runCpu(cfg, src, tb); var cc = c.cost; row('CPU Forge: ' + (CPU.normalize(cfg).name) + (cc ? ' (' + cc.mhz.toFixed(0) + ' MHz)' : ''), c, cc ? cc.mhz : 1, c.stage === 'design' || c.stage === 'asm' ? 'needs more from your CPU design' : ''); }
    else rows.push({ name: 'CPU Forge', skip: true });
    return rows;
  }

  return { TASKS: T, judge: judge, compare: compare, refStats: refStats, CLOCK: CLOCK, runAvr: runAvr, runArm: runArm, runCpu: runCpu };
});
