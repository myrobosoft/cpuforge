/*
 * langcmp.js — v2.53: "assembly vs C vs Python" for one Machines task on one chip. No DOM.
 *   LangCmp.compare(task, arch, { Machines, Cc, Py }) -> rows [{ lang:'asm'|'c'|'py', ok, correct, lines, bytes, cycles, stars, source, asm, error }]
 * Every row is the REFERENCE program of that language run through the same hidden tests, so the numbers are comparable.
 *   LangCmp.mine(src, lang, task, arch, mods) -> one more row for the learner's own program in any of the three languages.
 *   LangCmp.insight(rows) -> { lines, bytes, cycles } ratios of C and Python against the assembly reference (null when a row failed).
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory();
  if (isNode) module.exports = api; else root.LangCmp = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function countLines(src, lang) { // lines that carry code: no blanks, no whole-line comments
    var mark = lang === 'asm' ? null : lang === 'py' ? '#' : '//';
    return String(src).split('\n').filter(function (l) {
      var s = l.trim(); if (!s) return false;
      if (lang === 'asm') return s.charAt(0) !== ';' && s.charAt(0) !== '@';
      return s.indexOf(mark) !== 0 && s !== '{' && s !== '}';
    }).length;
  }
  function row(lang, src, task, arch, M) {
    var out = { lang: lang, source: src, ok: false, correct: false, lines: countLines(src, lang), bytes: null, cycles: null, stars: 0, asm: null, error: null };
    var asm = src;
    if (lang !== 'asm') {
      var H = lang === 'c' ? M.Cc : M.Py; if (!H) { out.error = 'missing'; return out; }
      var c = H.compile(src, arch); if (!c.ok) { out.error = H.describe(c.errors[0], 'en'); out.errorLine = c.errors[0].line; return out; }
      asm = c.asm; out.asm = asm;
    }
    var r = M.Machines.judge(arch, task, asm);
    if (r.stage !== 'run') { out.error = (r.errors && r.errors[0] && (r.errors[0].en || r.errors[0].code)) || 'error'; return out; }
    out.ok = true; out.correct = !!(r.stars && r.stars[0]); out.bytes = r.bytes; out.cycles = r.worst; out.stars = (r.stars || []).filter(Boolean).length;
    return out;
  }
  function compare(task, arch, M) {
    var rows = [row('asm', task.ref[arch], task, arch, M)];
    if (M.Cc && M.Cc.REF_C[task.id]) rows.push(row('c', M.Cc.REF_C[task.id], task, arch, M));
    if (M.Py && M.Py.REF_PY[task.id]) rows.push(row('py', M.Py.REF_PY[task.id], task, arch, M));
    return rows;
  }
  function mine(src, lang, task, arch, M) { var r = row(lang, src, task, arch, M); r.mine = true; return r; }
  function ratio(a, b) { return a && b ? Math.round(b / a * 100) / 100 : null; }
  function insight(rows) {
    var base = rows.filter(function (r) { return r.lang === 'asm' && r.ok && r.correct; })[0], out = {};
    ['c', 'py'].forEach(function (l) {
      var r = rows.filter(function (x) { return x.lang === l && !x.mine; })[0];
      out[l] = base && r && r.ok && r.correct ? { lines: ratio(base.lines, r.lines), bytes: ratio(base.bytes, r.bytes), cycles: ratio(base.cycles, r.cycles) } : null;
    });
    return out;
  }
  return { compare: compare, mine: mine, insight: insight, countLines: countLines };
});
