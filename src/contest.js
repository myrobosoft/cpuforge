/*
 * contest.js — contest mode: original practice problems in the style of classic programming contests
 * (IOI-style subtasks with partial points), judged on the PLAYER'S OWN CPU design with hidden tests.
 * No DOM. Problems here are original; the ARCHIVE only links to the official sites of real contests.
 */
(function (root, factory) {
  var api = factory(typeof module === 'object' && module.exports ? require('./cpu.js') : root.CPU);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Contest = api;
})(typeof self !== 'undefined' ? self : this, function (CPU) {
  'use strict';
  var MAX_CYCLES = 60000;
  function L2(en, fa) { return { en: en, fa: fa }; }

  function rng(seed) { // small deterministic PRNG so hidden tests never change between runs
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function between(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function uniq(list) { var seen = {}, out = []; list.forEach(function (x) { var k = JSON.stringify(x); if (!seen[k]) { seen[k] = 1; out.push(x); } }); return out; }

  function popcount(n) { var c = 0; while (n) { c += n & 1; n >>= 1; } return c; }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function digitSum(n) { var s = 0; while (n) { s += n % 10; n = Math.floor(n / 10); } return s; }
  function rev8(n) { var r = 0; for (var i = 0; i < 8; i++) { r = (r << 1) | (n & 1); n >>= 1; } return r; }
  function second(inp) { var a = inp.slice(1).sort(function (x, y) { return y - x; }); return a[1]; }
  function balanced(inp) { var d = 0; for (var i = 0; i < inp.length && inp[i] !== 2; i++) { d += inp[i] === 0 ? 1 : -1; if (d < 0) return 0; } return d === 0 ? 1 : 0; }

  var P = [];
  P.push({
    id: 'P1', minBits: 8, solve: function (i) { return [digitSum(i[0])]; },
    title: L2('Digit sum', 'جمع ارقام'),
    statement: L2('You get one number N (0 ≤ N ≤ 255). Print the sum of its decimal digits.', 'یک عدد N (۰ تا ۲۵۵) داده می‌شود. جمع ارقام ده‌دهی آن را چاپ کن.'),
    samples: [[[7], [7]], [[255], [12]]],
    subtasks: [{ pts: 20, label: L2('N ≤ 9', 'N ≤ ۹'), gen: function () { return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return [n]; }); } },
      { pts: 30, label: L2('N ≤ 99', 'N ≤ ۹۹'), gen: function (r) { var l = [[10], [19], [99], [90]]; for (var i = 0; i < 10; i++) l.push([between(r, 10, 99)]); return l; } },
      { pts: 50, label: L2('N ≤ 255', 'N ≤ ۲۵۵'), gen: function (r) { var l = [[100], [199], [200], [255], [249]]; for (var i = 0; i < 10; i++) l.push([between(r, 100, 255)]); return l; } }]
  });
  P.push({
    id: 'P2', minBits: 8, solve: function (i) { return [popcount(i[0])]; },
    title: L2('Count the ones', 'شمارش یک‌ها'),
    statement: L2('One byte B is given (0 ≤ B ≤ 255). Print how many of its 8 bits are 1.', 'یک بایت B (۰ تا ۲۵۵) داده می‌شود. بگو از ۸ بیت آن چندتا ۱ است.'),
    samples: [[[5], [2]], [[255], [8]]],
    subtasks: [{ pts: 20, label: L2('B ≤ 3', 'B ≤ ۳'), gen: function () { return [[0], [1], [2], [3]]; } },
      { pts: 30, label: L2('B ≤ 15', 'B ≤ ۱۵'), gen: function () { var l = []; for (var n = 0; n < 16; n++) l.push([n]); return l; } },
      { pts: 50, label: L2('B ≤ 255', 'B ≤ ۲۵۵'), gen: function (r) { var l = [[128], [255], [170], [85], [254]]; for (var i = 0; i < 12; i++) l.push([between(r, 16, 255)]); return l; } }]
  });
  P.push({
    id: 'P3', minBits: 8, solve: function (i) { return [gcd(i[0], i[1])]; },
    title: L2('Greatest common divisor', 'بزرگ‌ترین مقسوم‌علیه مشترک'),
    statement: L2('Two numbers A and B are given (1 ≤ A, B ≤ 255). Print their greatest common divisor.', 'دو عدد A و B (۱ تا ۲۵۵) داده می‌شود. بزرگ‌ترین مقسوم‌علیه مشترکشان را چاپ کن.'),
    samples: [[[12, 18], [6]], [[7, 5], [1]]],
    subtasks: [{ pts: 20, label: L2('A, B ≤ 10', 'A و B ≤ ۱۰'), gen: function (r) { var l = [[10, 5], [1, 1], [9, 6]]; for (var i = 0; i < 8; i++) l.push([between(r, 1, 10), between(r, 1, 10)]); return uniq(l); } },
      { pts: 30, label: L2('A, B ≤ 60', 'A و B ≤ ۶۰'), gen: function (r) { var l = [[60, 45], [48, 36], [59, 1]]; for (var i = 0; i < 9; i++) l.push([between(r, 11, 60), between(r, 11, 60)]); return uniq(l); } },
      { pts: 50, label: L2('A, B ≤ 255', 'A و B ≤ ۲۵۵'), gen: function (r) { var l = [[255, 1], [1, 255], [255, 255], [250, 100], [221, 247]]; for (var i = 0; i < 9; i++) l.push([between(r, 61, 255), between(r, 61, 255)]); return uniq(l); } }]
  });
  P.push({
    id: 'P4', minBits: 8, solve: function (i) { return [second(i)]; },
    title: L2('Second largest', 'دومین بزرگ‌ترین'),
    statement: L2('First N (2 ≤ N ≤ 8), then N numbers (0–255). Print the second largest, counting repeated values separately (for 5 5 3 the answer is 5).', 'اول N (۲ تا ۸) و بعد N عدد (۰ تا ۲۵۵). دومین بزرگ‌ترین را چاپ کن؛ مقدارهای تکراری جدا شمرده می‌شوند (برای ۵ ۵ ۳ جواب ۵ است).'),
    samples: [[[3, 4, 9, 7], [7]], [[3, 5, 5, 3], [5]]],
    subtasks: [{ pts: 20, label: L2('N = 2', 'N = ۲'), gen: function (r) { var l = [[2, 3, 9], [2, 9, 3], [2, 4, 4], [2, 0, 255]]; for (var i = 0; i < 4; i++) l.push([2, between(r, 0, 255), between(r, 0, 255)]); return l; } },
      { pts: 30, label: L2('N ≤ 4', 'N ≤ ۴'), gen: function (r) { var l = [[4, 1, 2, 3, 4], [4, 4, 3, 2, 1], [3, 7, 7, 7]]; for (var i = 0; i < 8; i++) { var n = between(r, 2, 4), a = [n]; for (var j = 0; j < n; j++) a.push(between(r, 0, 255)); l.push(a); } return l; } },
      { pts: 50, label: L2('N ≤ 8', 'N ≤ ۸'), gen: function (r) { var l = [[8, 1, 2, 3, 4, 5, 6, 7, 8], [8, 255, 255, 0, 0, 1, 1, 2, 2]]; for (var i = 0; i < 10; i++) { var n = between(r, 5, 8), a = [n]; for (var j = 0; j < n; j++) a.push(between(r, 0, 255)); l.push(a); } return l; } }]
  });
  P.push({
    id: 'P5', minBits: 8, solve: function (i) { return [rev8(i[0])]; },
    title: L2('Reverse the bits', 'بیت‌ها را برعکس کن'),
    statement: L2('One byte B is given. Print the byte whose 8 bits are B’s bits in reverse order (B = 00000001 → 10000000 = 128).', 'یک بایت B داده می‌شود. بایتی را چاپ کن که ۸ بیتش همان بیت‌های B به ترتیب وارونه است (B = ۰۰۰۰۰۰۰۱ ← ۱۰۰۰۰۰۰۰ = ۱۲۸).'),
    samples: [[[1], [128]], [[6], [96]]],
    subtasks: [{ pts: 20, label: L2('B ∈ {0, 1, 128, 255}', 'B ∈ {۰، ۱، ۱۲۸، ۲۵۵}'), gen: function () { return [[0], [1], [128], [255]]; } },
      { pts: 30, label: L2('B ≤ 15', 'B ≤ ۱۵'), gen: function () { var l = []; for (var n = 0; n < 16; n++) l.push([n]); return l; } },
      { pts: 50, label: L2('B ≤ 255', 'B ≤ ۲۵۵'), gen: function (r) { var l = [[170], [85], [240], [15], [129]]; for (var i = 0; i < 12; i++) l.push([between(r, 16, 255)]); return uniq(l); } }]
  });
  P.push({
    id: 'P6', minBits: 4, solve: function (i) { return [balanced(i)]; },
    title: L2('Balanced brackets', 'پرانتزهای متوازن'),
    statement: L2('A sequence of 0 (open) and 1 (close) ends with 2. Print 1 if every close matches an earlier open and nothing stays open, otherwise 0. (0 1 2 → 1;  1 0 2 → 0.)', 'دنباله‌ای از ۰ (باز) و ۱ (بسته) که با ۲ تمام می‌شود. اگر هر بسته به یک بازِ قبلی بخورد و چیزی باز نماند ۱ چاپ کن، وگرنه ۰. (۰ ۱ ۲ ← ۱؛ ۱ ۰ ۲ ← ۰.)'),
    samples: [[[0, 1, 2], [1]], [[1, 0, 2], [0]]],
    subtasks: [{ pts: 20, label: L2('length ≤ 2', 'طول ≤ ۲'), gen: function () { return [[2], [0, 2], [1, 2], [0, 1, 2], [1, 0, 2], [0, 0, 2], [1, 1, 2]]; } },
      { pts: 30, label: L2('length ≤ 6', 'طول ≤ ۶'), gen: function (r) { var l = [[0, 0, 1, 1, 2], [0, 1, 0, 1, 2], [0, 1, 1, 0, 2], [0, 0, 0, 1, 1, 1, 2], [0, 0, 1, 1, 1, 0, 2]]; for (var i = 0; i < 8; i++) { var n = between(r, 3, 6), a = []; for (var j = 0; j < n; j++) a.push(between(r, 0, 1)); a.push(2); l.push(a); } return uniq(l); } },
      { pts: 50, label: L2('length ≤ 20', 'طول ≤ ۲۰'), gen: function (r) { var l = []; for (var i = 0; i < 14; i++) { var n = between(r, 10, 20), a = [], d = 0; for (var j = 0; j < n; j++) { var b = (i % 2 === 0) ? (d > 0 && r() < 0.5 ? 1 : 0) : between(r, 0, 1); d += b === 0 ? 1 : -1; a.push(b); } if (i % 2 === 0) while (d-- > 0) a.push(1); a.push(2); l.push(a); } return uniq(l); } }]
  });

  P.forEach(function (p) {
    var r = rng(p.id.charCodeAt(1) * 7919 + 13);
    p.subtasks.forEach(function (s) { s.tests = s.gen(r).map(function (inp) { return { input: inp, expectOut: p.solve(inp) }; }); delete s.gen; });
    p.samples = p.samples.map(function (s) { return { input: s[0], expectOut: s[1] }; });
    p.maxPoints = p.subtasks.reduce(function (a, s) { return a + s.pts; }, 0);
  });

  // Reference solutions (tests run them on a trimmed Classic-8)
  var REF = {};
  REF.P1 = '  IN R0\n  LDI R1, 0\n  LDI R2, 100\n  LDI R3, 10\nh:\n  CMP R0, R2\n  JC t\n  SUB R0, R2\n  INC R1\n  JMP h\nt:\n  CMP R0, R3\n  JC u\n  SUB R0, R3\n  INC R1\n  JMP t\nu:\n  ADD R1, R0\n  OUT R1\n  HLT\n';
  REF.P2 = '  IN R0\n  LDI R1, 0\nloop:\n  CMPI R0, 0\n  JZ done\n  SHR R0\n  JNC loop\n  INC R1\n  JMP loop\ndone:\n  OUT R1\n  HLT\n';
  REF.P3 = '  IN R0\n  IN R1\nloop:\n  CMP R0, R1\n  JZ done\n  JC less\n  SUB R0, R1\n  JMP loop\nless:\n  SUB R1, R0\n  JMP loop\ndone:\n  OUT R0\n  HLT\n';
  REF.P4 = '  IN R0\n  LDI R1, 0\n  LDI R2, 0\nloop:\n  IN R3\n  CMP R3, R1\n  JC small\n  MOV R2, R1\n  MOV R1, R3\n  JMP next\nsmall:\n  CMP R3, R2\n  JC next\n  MOV R2, R3\nnext:\n  DEC R0\n  JNZ loop\n  OUT R2\n  HLT\n';
  REF.P5 = '  IN R0\n  LDI R1, 0\n  LDI R2, 8\nloop:\n  SHL R1\n  SHR R0\n  JNC skip\n  INC R1\nskip:\n  DEC R2\n  JNZ loop\n  OUT R1\n  HLT\n';
  REF.P6 = '  LDI R0, 0\n  LDI R1, 0\nloop:\n  IN R2\n  CMPI R2, 2\n  JZ end\n  CMPI R2, 0\n  JZ open\n  CMPI R0, 0\n  JZ under\n  DEC R0\n  JMP loop\nunder:\n  LDI R1, 1\n  JMP loop\nopen:\n  INC R0\n  JMP loop\nend:\n  CMPI R0, 0\n  JNZ bad\n  CMPI R1, 0\n  JNZ bad\n  LDI R3, 1\n  OUT R3\n  HLT\nbad:\n  LDI R3, 0\n  OUT R3\n  HLT\n';

  function same(a, b) { return a.length === b.length && a.every(function (v, i) { return v === b[i]; }); }
  function runTest(cfg, asm, t, maxCycles) {
    var m = new CPU.Machine(cfg, asm, { input: t.input }), r = m.run(maxCycles || MAX_CYCLES);
    if (r.reason === 'error') return { verdict: 'RTE', cycles: m.cycles, error: m.error };
    if (r.reason === 'limit') return { verdict: 'TLE', cycles: m.cycles };
    var got = m.out.map(function (o) { return o.v; });
    return { verdict: same(got, t.expectOut) ? 'AC' : 'WA', cycles: m.cycles, got: got };
  }

  // Judge: samples first (0 points), then each subtask. A subtask scores only when ALL its tests pass (like IOI subtasks).
  // Hidden test data is never returned, only verdicts.
  function judge(p, cfgIn, source) {
    var cfg = CPU.normalize(cfgIn), isa = CPU.buildISA(cfg);
    var res = { ok: false, stage: 'run', errors: [], samples: [], subtasks: [], score: 0, max: p.maxPoints, cycles: 0, size: 0, cost: null };
    if (!isa.ok) { res.stage = 'design'; res.errors = isa.errors; return res; }
    if (cfg.bits < p.minBits) { res.stage = 'design'; res.errors = [{ code: 'minbits', en: 'This problem needs at least ' + p.minBits + ' data bits (your CPU has ' + cfg.bits + ')', p: { need: p.minBits, have: cfg.bits } }]; return res; }
    var asm = CPU.assemble(source, cfg, isa);
    if (!asm.ok) { res.stage = 'asm'; res.errors = asm.errors; return res; }
    res.cost = CPU.cost(cfg, isa); res.size = asm.program.length;
    var worst = 0;
    p.samples.forEach(function (t, i) { var r = runTest(cfg, asm, t, p.maxCycles); r.n = i + 1; r.input = t.input; r.expectOut = t.expectOut; res.samples.push(r); worst = Math.max(worst, r.cycles); });
    p.subtasks.forEach(function (s, i) {
      var verdict = 'AC', passed = 0, firstBad = null;
      s.tests.forEach(function (t, k) {
        var r = runTest(cfg, asm, t, p.maxCycles); worst = Math.max(worst, r.cycles);
        if (r.verdict === 'AC') passed++; else if (!firstBad) { firstBad = k + 1; verdict = r.verdict; }
      });
      var pts = verdict === 'AC' ? s.pts : 0;
      res.score += pts;
      res.subtasks.push({ n: i + 1, pts: s.pts, got: pts, verdict: verdict, tests: s.tests.length, passed: passed, firstBad: firstBad, label: s.label });
    });
    res.cycles = worst;
    res.ok = res.score === res.max;
    return res;
  }


  // ---- R1.3: personal records (per-metric bests among full-score runs) and share codes ----
  // A code is "CF1-<id>-<score>-<cycles>-<size>-<gates>-<check>" (base-36 numbers). The check catches typos only; it is not anti-cheat.
  var CODE_RE = /^CF1-([A-Z]\d{1,2})-([0-9a-z]+)-([0-9a-z]+)-([0-9a-z]+)-([0-9a-z]+)-([0-9a-z]{2})$/;
  function checkOf(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 1296; var c = h.toString(36); return ('0' + c).slice(-2); }
  function makeCode(id, r) {
    var b = [id, r.score, r.cycles, r.size, r.cost && r.cost.gates != null ? r.cost.gates : r.gates].map(function (x, i) { return i === 0 ? x : Math.max(0, Math.round(+x)).toString(36); });
    var body = 'CF1-' + b.join('-'); return body + '-' + checkOf(body);
  }
  function parseCode(str) {
    var m = CODE_RE.exec(String(str || '').trim().replace(/\s+/g, ''));
    if (!m) return { ok: false, error: 'format' };
    var body = 'CF1-' + m.slice(1, 6).join('-');
    if (checkOf(body) !== m[6]) return { ok: false, error: 'check' };
    var prob = P.filter(function (p) { return p.id === m[1]; })[0];
    if (!prob) return { ok: false, error: 'problem' };
    var n = function (x) { return parseInt(x, 36); }, rec = { id: m[1], score: n(m[2]), cycles: n(m[3]), size: n(m[4]), gates: n(m[5]) };
    if (rec.score > prob.maxPoints) return { ok: false, error: 'score' };
    return { ok: true, rec: rec, max: prob.maxPoints };
  }
  // store: { best, cyc, size, gates } — cyc/size/gates are tracked only for full-score runs. Returns which records were beaten.
  function updateRecord(store, prob, r) {
    var e = store || {}, beat = [];
    if (r.score > (e.best || 0)) { e.best = r.score; beat.push('score'); }
    if (r.score === prob.maxPoints) {
      [['cyc', r.cycles], ['size', r.size], ['gates', r.cost.gates]].forEach(function (kv) {
        if (e[kv[0]] == null || kv[1] < e[kv[0]]) { if (e[kv[0]] != null) beat.push(kv[0]); e[kv[0]] = kv[1]; }
      });
    }
    return { store: e, beat: beat };
  }
  // Compare a (foreign) record with your bests: negative delta = they are better (smaller). Only meaningful if both are full-score.
  function compareRec(mine, theirs, prob) {
    var out = { fullBoth: !!(mine && mine.cyc != null && theirs.score === prob.maxPoints), rows: [] };
    [['cyc', 'cycles'], ['size', 'size'], ['gates', 'gates']].forEach(function (kv) {
      var a = mine && mine[kv[0]], b = theirs[kv[1]];
      out.rows.push({ k: kv[0], mine: a == null ? null : a, theirs: b, delta: a == null ? null : a - b });
    });
    return out;
  }

  // ---- archive of real contests: facts and official links only (no problem text is reproduced here) ----
  var ARCHIVE = [
    { id: 'ioi', kind: 'prog', name: L2('IOI — International Olympiad in Informatics', 'IOI — المپیاد جهانی انفورماتیک'),
      about: L2('Annual individual olympiad for secondary-school students. Tasks are scored with subtasks and partial points, which is the scoring style used in this game’s Contest tab.', 'المپیاد سالانهٔ فردی برای دانش‌آموزان دبیرستانی. مسائل با زیرمسئله و امتیاز جزئی نمره می‌گیرند، همان شیوه‌ای که در تب مسابقهٔ این بازی هست.'),
      links: [{ label: 'ioinformatics.org', url: 'https://ioinformatics.org/' }, { label: L2('Past tasks (stats site)', 'مسائل سال‌های قبل').en, url: 'https://stats.ioinformatics.org/tasks/' }],
      trains: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'] },
    { id: 'icpc', kind: 'prog', name: L2('ICPC — International Collegiate Programming Contest', 'ICPC — مسابقهٔ جهانی برنامه‌نویسی دانشجویی'),
      about: L2('Team contest for university students: many problems, each accepted or rejected as a whole, ranked by number solved and time. Past World Finals problem sets are published on the official site.', 'مسابقهٔ تیمی دانشجویی: مسائل زیاد، هرکدام یا کاملاً پذیرفته می‌شود یا رد، رتبه‌بندی با تعداد حل‌شده و زمان. مجموعه‌مسائل فینال‌های جهانی قبلی در سایت رسمی منتشر شده است.'),
      links: [{ label: 'World Finals problems (2025)', url: 'https://worldfinals.icpc.global/problems/2025/finals' }],
      trains: ['P4', 'P6'] },
    { id: 'pico', kind: 'ctf', name: L2('picoCTF', 'picoCTF'),
      about: L2('A large beginner-friendly hacking competition for middle school, high school and college students: reverse-engineer, break and decrypt to capture flags. Players must be at least 13; under 18 needs a parent or guardian’s consent. Its site has Practice and Historical Competitions sections.', 'یک مسابقهٔ هک بزرگ و مناسب تازه‌کارها برای دانش‌آموزان و دانشجویان: مهندسی معکوس، شکستن و رمزگشایی برای گرفتن پرچم. حداقل سن ۱۳ سال؛ زیر ۱۸ سال رضایت والدین لازم است. سایتش بخش‌های تمرین و مسابقه‌های قبلی دارد.'),
      links: [{ label: 'picoCTF (2026 spring)', url: 'https://picoctf.org/competitions/2026-spring.html' }],
      trains: ['X1', 'X2', 'X3', 'X4'] },
    { id: 'ectf', kind: 'ctf', name: L2('MITRE eCTF — Embedded Capture the Flag', 'MITRE eCTF — پرچم‌گیری سامانه‌های نهفته'),
      about: L2('An attack-and-defend exercise in designing secure embedded systems: teams build a secure system, then analyse and attack other teams’ designs on a physical embedded device. The 2027 theme listed on its site is a secure bootloader for an unmanned aerial vehicle. Teams need a teacher or faculty sponsor; the site lists age and citizenship conditions. Archived challenge material is requested from the organisers.', 'تمرین حمله و دفاع برای طراحی سامانه‌های نهفتهٔ امن: تیم‌ها یک سامانهٔ امن می‌سازند و بعد طراحی تیم‌های دیگر را روی یک دستگاه نهفتهٔ واقعی تحلیل و حمله می‌کنند. موضوع ۲۰۲۷ طبق سایتش یک بوت‌لودر امن برای پهپاد است. تیم‌ها معلم یا استاد حامی لازم دارند و سایت شرط سن و تابعیت را فهرست کرده است. مواد بایگانی‌شدهٔ چالش‌ها از برگزارکنندگان درخواست می‌شود.'),
      links: [{ label: 'ectf.mitre.org', url: 'https://ectf.mitre.org/' }],
      trains: ['X3', 'X5', 'X6'] },
    { id: 'robo', kind: 'robot', name: L2('Robotics: FIRST, WRO, RoboCup Junior, Eurobot', 'رباتیک: FIRST، WRO، RoboCup Junior، Eurobot'),
      about: L2('Well-known robotics competitions for students. Their official pages were not checked for this build, so none are linked: search each name. The game will train the underlying skills (sensors, motors, control loops) in the planned robotics stage.', 'مسابقه‌های شناخته‌شدهٔ رباتیک برای دانش‌آموزان. صفحات رسمی‌شان برای این نسخه بررسی نشد و لینکی داده نشده: نام هرکدام را جست‌وجو کن. بازی مهارت‌های پایه (حسگر، موتور، حلقهٔ کنترل) را در مرحلهٔ رباتیک برنامه‌ریزی‌شده آموزش می‌دهد.'),
      links: [], trains: [] }
  ];

  return { PROBLEMS: P, REF: REF, ARCHIVE: ARCHIVE, judge: judge, makeCode: makeCode, parseCode: parseCode, updateRecord: updateRecord, compareRec: compareRec, MAX_CYCLES: MAX_CYCLES };
});
