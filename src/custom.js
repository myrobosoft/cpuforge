/*
 * custom.js — R3.1: player-made contest problems with share codes. No DOM.
 * Tests are written in a tiny text format (also what is shared):
 *     #sample                 ; shown to solvers
 *     5 > 2                   ; input numbers  >  expected output numbers
 *     #sub 30 small inputs    ; a subtask worth 30 points; tests below belong to it
 *     7                       ; no "> …": the expected output comes from your reference program
 * Hidden tests of a shared problem travel inside the code, like any olympiad problem set.
 */
(function (root, factory) {
  var api = factory(typeof module === 'object' && module.exports ? require('./cpu.js') : root.CPU, typeof module === 'object' && module.exports ? require('./contest.js') : root.Contest);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Custom = api;
})(typeof self !== 'undefined' ? self : this, function (CPU, K) {
  'use strict';
  var LIM = { title: 60, statement: 800, tests: 4000, ref: 6000, subs: 5, perSub: 12, samples: 5, in: 8, out: 16 };

  function parseNums(s, maxVal, line, errs) {
    var out = [], parts = s.trim() ? s.trim().split(/[\s,]+/) : [];
    parts.forEach(function (x) { if (!/^\d+$/.test(x) || +x > maxVal) { errs.push({ line: line, code: 'number', p: { v: x, max: maxVal } }); } else out.push(+x); });
    return out;
  }

  function parseTests(text, bits) {
    var maxVal = Math.pow(2, bits) - 1, errs = [], samples = [], subs = [], cur = null, lines = String(text || '').split(/\r?\n/);
    if (String(text || '').length > LIM.tests) errs.push({ line: 0, code: 'toolong' });
    lines.forEach(function (raw, i) {
      var ln = i + 1, s = raw.replace(/;.*$/, '').trim(); if (!s) return;
      var m;
      if (/^#sample/i.test(s)) { cur = 'sample'; return; }
      if ((m = /^#sub\s+(\d+)\s*(.*)$/i.exec(s))) { cur = { pts: +m[1], label: m[2].trim() || ('#' + (subs.length + 1)), tests: [] }; subs.push(cur); return; }
      if (s[0] === '#') { errs.push({ line: ln, code: 'directive' }); return; }
      if (!cur) { errs.push({ line: ln, code: 'nosection' }); return; }
      var halves = s.split('>'); if (halves.length > 2) { errs.push({ line: ln, code: 'arrow' }); return; }
      var t = { input: parseNums(halves[0], maxVal, ln, errs), expectOut: halves.length === 2 ? parseNums(halves[1], maxVal, ln, errs) : null, line: ln };
      if (t.input.length > LIM.in || (t.expectOut && t.expectOut.length > LIM.out)) errs.push({ line: ln, code: 'toomany' });
      if (cur === 'sample') samples.push(t); else cur.tests.push(t);
    });
    if (!samples.length) errs.push({ line: 0, code: 'nosample' });
    if (samples.length > LIM.samples) errs.push({ line: 0, code: 'toomanysamples' });
    if (!subs.length) errs.push({ line: 0, code: 'nosub' });
    if (subs.length > LIM.subs) errs.push({ line: 0, code: 'toomanysubs' });
    subs.forEach(function (sb, k) {
      if (!sb.tests.length) errs.push({ line: 0, code: 'emptysub', p: { n: k + 1 } });
      if (sb.tests.length > LIM.perSub) errs.push({ line: 0, code: 'toomanytests', p: { n: k + 1 } });
      if (sb.pts < 1 || sb.pts > 100) errs.push({ line: 0, code: 'pts', p: { n: k + 1 } });
    });
    var total = subs.reduce(function (a, b) { return a + b.pts; }, 0); if (subs.length && total !== 100) errs.push({ line: 0, code: 'total100', p: { total: total } });
    return { ok: !errs.length, errors: errs, samples: samples, subtasks: subs };
  }

  // run the reference solution on a test input (Classic-8, same limits as the judge)
  function runRef(refSource, input) {
    var cfg = CPU.normalize(CPU.PRESETS.classic8), isa = CPU.buildISA(cfg), asm = CPU.assemble(refSource, cfg, isa);
    if (!asm.ok) return { ok: false, errors: asm.errors };
    var m = new CPU.Machine(cfg, asm, { input: input }), r = m.run(K.MAX_CYCLES);
    if (r.reason !== 'halt' && r.reason !== 'halted' && m.error) return { ok: false, error: m.error };
    if (!m.halted) return { ok: false, error: 'limit' };
    return { ok: true, out: m.out.map(function (o) { return o.v; }) };
  }

  // fill every missing expected output from the reference; returns the text with " > …" added and the problems found
  function fillExpected(text, bits, refSource) {
    var p = parseTests(text, bits), errs = p.errors.slice(), lines = String(text || '').split(/\r?\n/);
    if (!refSource || !refSource.trim()) { p.subtasks.concat([{ tests: p.samples }]).forEach(function (g) { g.tests.forEach(function (t) { if (!t.expectOut) errs.push({ line: t.line, code: 'noref' }); }); }); return { ok: false, errors: errs, text: text }; }
    var all = p.samples.concat([].concat.apply([], p.subtasks.map(function (s) { return s.tests; })));
    all.forEach(function (t) {
      var r = runRef(refSource, t.input);
      if (!r.ok) { errs.push({ line: t.line, code: r.errors ? 'refasm' : 'refrun', p: { why: r.error || (r.errors[0] && r.errors[0].en) || '' } }); return; }
      if (t.expectOut) { if (r.out.join() !== t.expectOut.join()) errs.push({ line: t.line, code: 'refdiff', p: { got: r.out.join(' ') } }); return; }
      var s0 = lines[t.line - 1], cm = /;.*$/.exec(s0); lines[t.line - 1] = s0.replace(/;.*$/, '').replace(/\s+$/, '') + ' > ' + r.out.join(' ') + (cm ? '  ' + cm[0] : '');
    });
    return { ok: !errs.length, errors: errs, text: lines.join('\n') };
  }

  // draft = { title, statement, bits, tests (text), ref (asm, optional once filled) }  →  a problem the Contest judge accepts
  function toProblem(draft, id) {
    var errs = [], title = String(draft.title || '').trim(), st = String(draft.statement || '').trim(), bits = +draft.bits;
    if (!title || title.length > LIM.title) errs.push({ line: 0, code: 'title' });
    if (!st || st.length > LIM.statement) errs.push({ line: 0, code: 'statement' });
    if (!(bits >= 4 && bits <= 8)) errs.push({ line: 0, code: 'bits' });
    if (errs.length) return { ok: false, errors: errs };
    var p = parseTests(draft.tests, bits); errs = errs.concat(p.errors);
    var groups = p.samples.concat([].concat.apply([], p.subtasks.map(function (s) { return s.tests; })));
    groups.forEach(function (t) { if (!t.expectOut) errs.push({ line: t.line, code: 'noexpect' }); });
    if (errs.length) return { ok: false, errors: errs };
    var L = function (x) { return { en: x, fa: x }; };
    return { ok: true, problem: {
      id: id || 'U0', custom: true, minBits: bits, title: L(title), statement: L(st),
      samples: p.samples.map(function (t) { return { input: t.input, expectOut: t.expectOut }; }),
      subtasks: p.subtasks.map(function (s) { return { pts: s.pts, label: L(s.label), tests: s.tests.map(function (t) { return { input: t.input, expectOut: t.expectOut }; }) }; }),
      maxPoints: 100
    } };
  }

  // ---- share code: "CFP1.<base64url(JSON)>.<check>" ----
  function b64(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(str) { var s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function check(str) { var h = 11; for (var i = 0; i < str.length; i++) h = (h * 33 + str.charCodeAt(i)) % 1296; return ('0' + h.toString(36)).slice(-2); }
  function encode(draft) {
    var body = b64(new TextEncoder().encode(JSON.stringify({ v: 1, t: draft.title, s: draft.statement, b: +draft.bits, x: draft.tests })));
    return 'CFP1.' + body + '.' + check(body);
  }
  function decode(code) {
    var m = /^CFP1\.([A-Za-z0-9_-]+)\.([0-9a-z]{2})$/.exec(String(code || '').trim().replace(/\s+/g, ''));
    if (!m) return { ok: false, error: 'format' };
    if (check(m[1]) !== m[2]) return { ok: false, error: 'check' };
    var o; try { o = JSON.parse(new TextDecoder().decode(unb64(m[1]))); } catch (e) { return { ok: false, error: 'format' }; }
    if (!o || o.v !== 1 || typeof o.t !== 'string' || typeof o.s !== 'string' || typeof o.x !== 'string') return { ok: false, error: 'format' };
    var draft = { title: o.t, statement: o.s, bits: o.b, tests: o.x }, r = toProblem(draft); // a code that does not describe a valid problem is rejected
    if (!r.ok) return { ok: false, error: 'invalid', errors: r.errors };
    return { ok: true, draft: draft, problem: r.problem };
  }


  // ---- R3.2: challenge packs (JSON files for teachers / classes) ----
  // { format:'cpuforge-pack', v:1, title, author, problems:[ {title, statement, bits, tests} … ], check }
  var PACK = { format: 'cpuforge-pack', max: 30, maxBytes: 250000 };
  function packExport(drafts, meta) {
    meta = meta || {};
    var body = { format: PACK.format, v: 1, title: String(meta.title || '').slice(0, 60), author: String(meta.author || '').slice(0, 60), problems: drafts.map(function (d) { return { title: d.title, statement: d.statement, bits: +d.bits, tests: d.tests }; }) };
    var json = JSON.stringify(body); body.check = check(json); return JSON.stringify(body, null, 1);
  }
  function packImport(text) {
    var o, t = String(text || '');
    if (t.length > PACK.maxBytes) return { ok: false, error: 'size' };
    try { o = JSON.parse(t); } catch (e) { return { ok: false, error: 'format' }; }
    if (!o || o.format !== PACK.format || o.v !== 1 || !Array.isArray(o.problems)) return { ok: false, error: 'format' };
    var chk = o.check; delete o.check;
    if (chk !== check(JSON.stringify(o))) return { ok: false, error: 'check' };
    if (!o.problems.length || o.problems.length > PACK.max) return { ok: false, error: 'count' };
    var items = [], skipped = [];
    o.problems.forEach(function (d, i) {
      var draft = { title: d && d.title, statement: d && d.statement, bits: d && d.bits, tests: d && d.tests }, r = toProblem(draft);
      if (r.ok) items.push({ draft: draft, problem: r.problem }); else skipped.push({ index: i + 1, title: String(draft.title || ''), errors: r.errors });
    });
    return { ok: true, title: String(o.title || ''), author: String(o.author || ''), items: items, skipped: skipped };
  }
  // three ready-made problems so a teacher has a template to edit
  var SAMPLE = [
    { title: 'Double it', statement: 'Read one number N (N ≤ 100) and print 2·N.', bits: 8, ref: '  IN R0\n  SHL R0\n  OUT R0\n  HLT\n', tests: '#sample\n3\n50\n#sub 40 small\n0\n1\n5\n#sub 60 larger\n64\n99\n100\n' },
    { title: 'Larger of two', statement: 'Read two numbers and print the larger one.', bits: 8, ref: '  IN R0\n  IN R1\n  CMP R0, R1\n  JNC a\n  OUT R1\n  HLT\na:\n  OUT R0\n  HLT\n', tests: '#sample\n3 9\n9 3\n#sub 40 small\n0 0\n1 2\n2 1\n#sub 60 larger\n200 100\n100 200\n255 255\n0 255\n' },
    { title: 'Odd or even', statement: 'Read one number and print 1 if it is odd, otherwise 0.', bits: 8, ref: '  IN R0\n  LDI R1, 1\n  AND R0, R1\n  OUT R0\n  HLT\n', tests: '#sample\n7\n10\n#sub 50 small\n0\n1\n2\n3\n#sub 50 larger\n100\n101\n254\n255\n' }
  ];
  function samplePack() {
    var drafts = SAMPLE.map(function (d) { var f = fillExpected(d.tests, d.bits, d.ref); return { title: d.title, statement: d.statement, bits: d.bits, tests: f.text }; });
    return packExport(drafts, { title: 'Starter pack', author: 'CPU Forge' });
  }

  return { PACK: PACK, packExport: packExport, packImport: packImport, samplePack: samplePack, SAMPLE: SAMPLE, LIM: LIM, parseTests: parseTests, runRef: runRef, fillExpected: fillExpected, toProblem: toProblem, encode: encode, decode: decode };
});
