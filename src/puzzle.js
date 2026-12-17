/*
 * puzzle.js — player-made logic puzzles (a truth table + a gate set + a transistor limit) with share codes. No DOM.
 *   build(spec)            -> { ok, mission } | { ok:false, errors:[{code, p?}] }   (mission works with Missions.checkLogic)
 *   encode(spec) / decode(code) -> "CFP1." + base64url(JSON) + "." + checksum
 * spec = { title, ins:['A','B'], outs:['Y'], rows:[[0],[0],[0],[1]], allowed:'ALL'|'BASIC'|'NAND', par }
 *   rows are in the usual order: the first input is the most significant bit (00, 01, 10, 11).
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory(isNode ? require('./logic.js') : root.Logic, isNode ? require('./circuitcode.js') : root.CircuitCode);
  if (isNode) module.exports = api; else root.Puzzle = api;
})(typeof self !== 'undefined' ? self : this, function (Logic, CC) {
  'use strict';
  var PREFIX = 'CFP1.', MAX_IN = 4, MAX_OUT = 3, NAME = /^[A-Za-z][A-Za-z0-9]{0,3}$/;
  var SETS = { ALL: ['NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'], BASIC: ['NOT', 'AND', 'OR'], NAND: ['NAND'] };

  function build(spec) {
    var errs = [], s = spec || {}, i, j;
    function bad(code, p) { errs.push({ code: code, p: p }); }
    var ins = Array.isArray(s.ins) ? s.ins : [], outs = Array.isArray(s.outs) ? s.outs : [];
    if (ins.length < 1 || ins.length > MAX_IN) bad('nins', { max: MAX_IN });
    if (outs.length < 1 || outs.length > MAX_OUT) bad('nouts', { max: MAX_OUT });
    var seen = {};
    ins.concat(outs).forEach(function (n) {
      if (typeof n !== 'string' || !NAME.test(n)) bad('name', { n: String(n).slice(0, 8) });
      else if (seen[n.toUpperCase()]) bad('dupname', { n: n }); else seen[n.toUpperCase()] = 1;
    });
    if (!SETS[s.allowed]) bad('allowed');
    var par = +s.par; if (!(par >= 1 && par <= 2000) || par !== Math.floor(par)) bad('par', { max: 2000 });
    var title = typeof s.title === 'string' ? s.title.trim().slice(0, 40) : '';
    if (errs.length) return { ok: false, errors: errs };
    var rows = s.rows;
    if (!Array.isArray(rows) || rows.length !== (1 << ins.length)) return { ok: false, errors: [{ code: 'rows', p: { n: 1 << ins.length } }] };
    var table = [];
    for (i = 0; i < rows.length; i++) {
      if (!Array.isArray(rows[i]) || rows[i].length !== outs.length) return { ok: false, errors: [{ code: 'rows', p: { n: 1 << ins.length } }] };
      for (j = 0; j < rows[i].length; j++) if (rows[i][j] !== 0 && rows[i][j] !== 1) return { ok: false, errors: [{ code: 'bits' }] };
      table.push(rows[i].slice());
    }
    var onesAll = table.every(function (r) { return r.every(function (v) { return v === 1; }); }), zerosAll = table.every(function (r) { return r.every(function (v) { return v === 0; }); });
    if (onesAll || zerosAll) return { ok: false, errors: [{ code: 'constant' }] };
    var head = ins.join(' ') + ' → ' + outs.join(' '), lines = table.map(function (r, k) {
      return ins.map(function (_, b) { return (k >> (ins.length - 1 - b)) & 1; }).join(' ') + ' → ' + r.join(' ');
    });
    var L = function (x) { return { en: x, fa: x }; };
    return { ok: true, spec: { title: title, ins: ins.slice(), outs: outs.slice(), rows: table, allowed: s.allowed, par: par }, mission: {
      id: 'U', era: 1, kind: 'comb', inputs: ins.slice(), outputs: outs.slice(), allowed: SETS[s.allowed].slice(), par: par,
      fn: function (inp) { var idx = 0; for (var k = 0; k < inp.length; k++) idx = (idx << 1) | (inp[k] ? 1 : 0); return table[idx].slice(); },
      title: L(title || 'Puzzle'), brief: { en: 'Build a circuit with this truth table (' + head + '):\n' + lines.join('\n'), fa: 'مداری بساز که این جدول درستی را بدهد (' + head + '):\n' + lines.join('\n') }
    } };
  }

  function encode(spec) {
    var r = build(spec); if (!r.ok) return r;
    var body = CC.b64(JSON.stringify({ t: r.spec.title, i: r.spec.ins, o: r.spec.outs, r: r.spec.rows.map(function (x) { return x.join(''); }), a: r.spec.allowed, p: r.spec.par }));
    return { ok: true, code: PREFIX + body + '.' + CC.check(body) };
  }
  function decode(code) {
    code = String(code || '').replace(/\s+/g, '');
    if (code.length > 8000 || code.indexOf(PREFIX) !== 0) return { ok: false, errors: [{ code: 'format' }] };
    var parts = code.slice(PREFIX.length).split('.');
    if (parts.length !== 2 || CC.check(parts[0]) !== parts[1]) return { ok: false, errors: [{ code: 'check' }] };
    var o; try { o = JSON.parse(CC.unb64(parts[0])); } catch (e) { return { ok: false, errors: [{ code: 'format' }] }; }
    if (!o || !Array.isArray(o.r) || !o.r.every(function (x) { return typeof x === 'string' && /^[01]+$/.test(x); })) return { ok: false, errors: [{ code: 'format' }] };
    return build({ title: o.t, ins: o.i, outs: o.o, rows: o.r.map(function (x) { return x.split('').map(Number); }), allowed: o.a, par: o.p });
  }
  return { build: build, encode: encode, decode: decode, SETS: SETS, MAX_IN: MAX_IN, MAX_OUT: MAX_OUT };
});
