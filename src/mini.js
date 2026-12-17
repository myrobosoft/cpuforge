/*
 * mini.js — R4.1: "Mini", a tiny C-like language that compiles to assembly for the PLAYER'S OWN CPU. No DOM.
 *   x = expr;   out(expr);   x = in();   if (cond) { … } else { … }   while (cond) { … }
 *   expr:  + - & | ^  (left to right: shifts first, then & then + - | ^ at equal level… see grammar)   x << 3  x >> 1  (constant shifts)
 *   cond:  a == b  a != b  a < b  a <= b  a > b  a >= b  !c  c && d  c || d  (all unsigned, short-circuit)
 * Variables live in registers R0…; the rest are temporaries. If the CPU lacks an instruction the compiler says which one.
 */
(function (root, factory) {
  var api = factory(typeof module === 'object' && module.exports ? require('./cpu.js') : root.CPU);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Mini = api;
})(typeof self !== 'undefined' ? self : this, function (CPU) {
  'use strict';
  var KEYWORDS = { 'if': 1, 'else': 1, 'while': 1, 'out': 1, 'in': 1, 'let': 1, 'mem': 1 };

  function err(line, code, p) { return { line: line, code: code, p: p || {} }; }

  // ---------- lexer ----------
  function lex(src) {
    var toks = [], i = 0, line = 1, m, errs = [];
    var re = /\s+|\/\/[^\n]*|0x[0-9a-fA-F]+|\d+|[A-Za-z_]\w*|<<|>>|<=|>=|==|!=|&&|\|\||[-+&|^<>=!(){}\[\];,]/y;
    while (i < src.length) {
      re.lastIndex = i; m = re.exec(src);
      if (!m) { errs.push(err(line, 'char', { c: src[i] })); i++; continue; }
      var s = m[0]; i += s.length;
      if (/^\s/.test(s)) { line += (s.match(/\n/g) || []).length; continue; }
      if (s.slice(0, 2) === '//') continue;
      toks.push({ t: /^\d|^0x/.test(s) ? 'num' : /^[A-Za-z_]/.test(s) ? (KEYWORDS[s] ? 'kw' : 'id') : 'op', v: s, line: line });
    }
    toks.push({ t: 'eof', v: '', line: line });
    return { toks: toks, errs: errs };
  }

  // ---------- parser (recursive descent) ----------
  function parse(toks) {
    var p = 0, errs = [];
    function peek() { return toks[p]; }
    function next() { return toks[p++]; }
    function isOp(v) { return peek().t === 'op' && peek().v === v; }
    function expect(v) { if (isOp(v)) return next(); errs.push(err(peek().line, 'expect', { v: v, got: peek().v || 'end' })); throw 0; }
    function expectKw(v) { if (peek().t === 'kw' && peek().v === v) return next(); errs.push(err(peek().line, 'expect', { v: v, got: peek().v })); throw 0; }

    // expr   := bor
    // + - | ^ share one level (left to right); & binds tighter; shifts bind tightest (postfix by a constant)
    function expr() { var l = andE(); while (isOp('+') || isOp('-') || isOp('|') || isOp('^')) { var op = next(); l = { k: 'bin', op: op.v, l: l, r: andE(), line: op.line }; } return l; }
    function andE() { var l = unary(); while (isOp('&')) { var op = next(); l = { k: 'bin', op: '&', l: l, r: unary(), line: op.line }; } return l; }
    function unary() {
      var e = atom();
      while (isOp('<<') || isOp('>>')) { var op = next(), n = peek(); if (n.t !== 'num') { errs.push(err(n.line, 'shiftconst')); throw 0; } next(); e = { k: 'shift', op: op.v, l: e, n: +n.v, line: op.line }; }
      return e;
    }
    function atom() {
      var t = next();
      if (t.t === 'num') return { k: 'num', v: +t.v, line: t.line };
      if (t.t === 'id') return { k: 'var', name: t.v, line: t.line };
      if (t.t === 'kw' && t.v === 'in') { expect('('); expect(')'); return { k: 'in', line: t.line }; }
      if (t.t === 'kw' && t.v === 'mem') { expect('['); var ix = expr(); expect(']'); return { k: 'mem', l: ix, line: t.line }; }
      if (t.t === 'op' && t.v === '(') { var e = expr(); expect(')'); return e; }
      errs.push(err(t.line, 'expr', { got: t.v || 'end' })); throw 0;
    }
    // cond := orC ; orC := andC ('||' andC)* ; andC := notC ('&&' notC)* ; notC := '!' notC | '(' cond ')' | expr [cmp expr]
    function cond() { var l = andC(); while (isOp('||')) { var op = next(); l = { k: 'or', l: l, r: andC(), line: op.line }; } return l; }
    function andC() { var l = notC(); while (isOp('&&')) { var op = next(); l = { k: 'and', l: l, r: notC(), line: op.line }; } return l; }
    function notC() {
      if (isOp('!')) { var t = next(); return { k: 'not', c: notC(), line: t.line }; }
      if (isOp('(')) { // could be a parenthesised condition or an expression; try condition first
        var save = p; next();
        try { var c = cond(); expect(')'); if (!/^(==|!=|<=|>=|<|>)$/.test(peek().v) || peek().t !== 'op') return c; } catch (e) { if (errs.length) errs.length = 0; }
        p = save;
      }
      var a = expr(), t2 = peek();
      if (t2.t === 'op' && /^(==|!=|<=|>=|<|>)$/.test(t2.v)) { next(); return { k: 'cmp', op: t2.v, a: a, b: expr(), line: t2.line }; }
      return { k: 'cmp', op: '!=', a: a, b: { k: 'num', v: 0, line: t2.line }, line: t2.line };
    }
    function block() { expect('{'); var out = []; while (!isOp('}')) { if (peek().t === 'eof') { errs.push(err(peek().line, 'expect', { v: '}', got: 'end' })); throw 0; } out.push(stmt()); } next(); return out; }
    function stmt() {
      var t = peek();
      if (t.t === 'kw' && t.v === 'while') { next(); expect('('); var c = cond(); expect(')'); return { k: 'while', c: c, body: block(), line: t.line }; }
      if (t.t === 'kw' && t.v === 'if') {
        next(); expect('('); var c2 = cond(); expect(')'); var th = block(), el = null;
        if (peek().t === 'kw' && peek().v === 'else') { next(); el = (peek().t === 'kw' && peek().v === 'if') ? [stmt()] : block(); }
        return { k: 'if', c: c2, then: th, els: el, line: t.line };
      }
      if (t.t === 'kw' && t.v === 'out') { next(); expect('('); var e = expr(); expect(')'); expect(';'); return { k: 'out', e: e, line: t.line }; }
      if (t.t === 'kw' && t.v === 'mem') { next(); expect('['); var ix2 = expr(); expect(']'); expect('='); var val = expr(); expect(';'); return { k: 'store', idx: ix2, e: val, line: t.line }; }
      if (t.t === 'kw' && t.v === 'let') next();
      var id = peek();
      if (id.t === 'id') { next(); expect('='); var rhs = expr(); expect(';'); return { k: 'assign', name: id.v, e: rhs, line: id.line }; }
      errs.push(err(t.line, 'stmt', { got: t.v || 'end' })); throw 0;
    }
    var prog = [];
    try { while (peek().t !== 'eof') prog.push(stmt()); } catch (e) { if (e !== 0) throw e; }
    return { prog: prog, errs: errs };
  }

  // ---------- code generator ----------
  function compile(src, cfgIn) {
    var cfg = CPU.normalize(cfgIn || CPU.PRESETS.classic8), isa = CPU.buildISA(cfg), has = function (m) { return !!isa.byMn[m]; };
    var L = lex(src), errs = L.errs.slice();
    if (errs.length) return { ok: false, errors: errs };
    var P = parse(L.toks); if (P.errs.length) return { ok: false, errors: P.errs };
    var maxVal = Math.pow(2, cfg.bits) - 1, vars = {}, order = [], out = [], labels = 0, missing = {}, srcLines = String(src).split('\n');

    // collect variables in order of first assignment; check reads
    (function walk(list, defined) {
      list.forEach(function (s) {
        function reads(e) { if (!e) return; if (e.k === 'var' && !vars[e.name]) errs.push(err(e.line, 'undef', { name: e.name })); reads(e.l); reads(e.r); }
        function readsC(c) { if (c.k === 'cmp') { reads(c.a); reads(c.b); } else if (c.k === 'not') readsC(c.c); else { readsC(c.l); readsC(c.r); } }
        if (s.k === 'assign') { reads(s.e); if (!vars[s.name]) { vars[s.name] = { reg: order.length }; order.push(s.name); } }
        else if (s.k === 'out') reads(s.e);
        else if (s.k === 'store') { reads(s.idx); reads(s.e); }
        else if (s.k === 'while') { readsC(s.c); walk(s.body); }
        else if (s.k === 'if') { readsC(s.c); walk(s.then); if (s.els) walk(s.els); }
      });
    })(P.prog);
    if (errs.length) return { ok: false, errors: errs };
    if (order.length > cfg.regs - 1) return { ok: false, errors: [err(1, 'regs', { vars: order.length, regs: cfg.regs })] };
    var temps = []; for (var r = cfg.regs - 1; r >= order.length; r--) temps.push(r);
    var free = temps.slice();

    function emit(s) { out.push('  ' + s); }
    function label(n) { out.push(n + ':'); }
    function newLabel(p) { return (p || 'L') + (++labels); }
    function need(m, line) { if (!has(m)) { missing[m] = missing[m] || line; return false; } return true; }
    function R(n) { return 'R' + n; }
    function alloc(line) { if (!free.length) { errs.push(err(line, 'complex')); throw 1; } return free.pop(); }
    function release(r) { if (temps.indexOf(r) >= 0 && free.indexOf(r) < 0) free.push(r); }
    function refs(e, name) { if (!e) return false; if (e.k === 'var') return e.name === name; return refs(e.l, name) || refs(e.r, name); }
    function safe(e, name) { if (e.k === 'bin') return safe(e.l, name) && !refs(e.r, name); if (e.k === 'shift' || e.k === 'mem') return safe(e.l, name); return true; }

    function fold(e) {
      if (e.k === 'bin') { e.l = fold(e.l); e.r = fold(e.r); if (e.l.k === 'num' && e.r.k === 'num') { var a = e.l.v, b = e.r.v, v = e.op === '+' ? a + b : e.op === '-' ? a - b : e.op === '&' ? a & b : e.op === '|' ? a | b : a ^ b; return { k: 'num', v: ((v % (maxVal + 1)) + maxVal + 1) % (maxVal + 1), line: e.line }; } }
      if (e.k === 'mem') { e.l = fold(e.l); return e; }
      if (e.k === 'shift') { e.l = fold(e.l); if (e.l.k === 'num') return { k: 'num', v: (e.op === '<<' ? e.l.v << e.n : e.l.v >> e.n) & maxVal, line: e.line }; }
      return e;
    }

    // evaluate e into register dst (dst may be a variable register or a temp)
    function gen(e, dst) {
      if (e.k === 'num') { if (e.v > maxVal) { errs.push(err(e.line, 'range', { v: e.v, max: maxVal })); throw 1; } need('LDI', e.line); emit('LDI ' + R(dst) + ', ' + e.v); return; }
      if (e.k === 'var') { if (vars[e.name].reg !== dst) { need('MOV', e.line); emit('MOV ' + R(dst) + ', ' + R(vars[e.name].reg)); } return; }
      if (e.k === 'in') { need('IN', e.line); emit('IN ' + R(dst)); return; }
      if (e.k === 'mem') { gen(e.l, dst); need('LDX', e.line); emit('LDX ' + R(dst) + ', [' + R(dst) + ']'); return; }
      if (e.k === 'shift') {
        gen(e.l, dst); var m = e.op === '<<' ? 'SHL' : 'SHR'; need(m, e.line);
        if (e.n > cfg.bits) { errs.push(err(e.line, 'range', { v: e.n, max: cfg.bits })); throw 1; }
        for (var i = 0; i < e.n; i++) emit(m + ' ' + R(dst)); return;
      }
      // binary
      var op = e.op, mn = { '+': 'ADD', '-': 'SUB', '&': 'AND', '|': 'OR', '^': 'XOR' }[op];
      gen(e.l, dst);
      if (e.r.k === 'num' && e.r.v === 1 && (op === '+' || op === '-') && has(op === '+' ? 'INC' : 'DEC')) { emit((op === '+' ? 'INC ' : 'DEC ') + R(dst)); return; }
      if (e.r.k === 'num' && e.r.v === 0 && (op === '+' || op === '-' || op === '|' || op === '^')) return;
      if (e.r.k === 'num' && (op === '+' || op === '-') && has('ADDI') && e.r.v <= maxVal) { emit('ADDI ' + R(dst) + ', ' + (op === '+' ? e.r.v : -e.r.v)); return; }
      var rr, own = false;
      if (e.r.k === 'var') rr = vars[e.r.name].reg; else { rr = alloc(e.line); own = true; gen(e.r, rr); }
      need(mn, e.line); emit(mn + ' ' + R(dst) + ', ' + R(rr)); if (own) release(rr);
    }
    // operand as a register (reuse the variable's own register when possible)
    function operand(e) { if (e.k === 'var') return { reg: vars[e.name].reg, own: false }; var r = alloc(e.line); gen(e, r); return { reg: r, own: true }; }

    var JT = { '==': ['JZ', 'JNZ'], '!=': ['JNZ', 'JZ'], '<': ['JC', 'JNC'], '>=': ['JNC', 'JC'], '>': ['JC', 'JNC'], '<=': ['JNC', 'JC'] };
    function jump(mn, target, line) {
      if (mn === 'JNC' && !has('JNC')) { if (!need('JC', line) || !need('JMP', line)) return; var skip = newLabel('S'); emit('JC ' + skip); emit('JMP ' + target); label(skip); return; }
      need(mn, line); emit(mn + ' ' + target);
    }
    // emit code that jumps to `target` when cond == jumpIf, falls through otherwise
    function genJump(c, target, jumpIf) {
      if (c.k === 'not') return genJump(c.c, target, !jumpIf);
      if (c.k === 'and') { if (!jumpIf) { genJump(c.l, target, false); genJump(c.r, target, false); } else { var sk = newLabel('A'); genJump(c.l, sk, false); genJump(c.r, target, true); label(sk); } return; }
      if (c.k === 'or') { if (jumpIf) { genJump(c.l, target, true); genJump(c.r, target, true); } else { var sk2 = newLabel('O'); genJump(c.l, sk2, true); genJump(c.r, target, false); label(sk2); } return; }
      var swap = c.op === '>' || c.op === '<=', a = swap ? c.b : c.a, b = swap ? c.a : c.b, A = operand(a);
      if (b.k === 'num' && !swap && has('CMPI')) { if (b.v > maxVal) { errs.push(err(c.line, 'range', { v: b.v, max: maxVal })); throw 1; } emit('CMPI ' + R(A.reg) + ', ' + b.v); }
      else { var B = operand(b); need('CMP', c.line); emit('CMP ' + R(A.reg) + ', ' + R(B.reg)); if (B.own) release(B.reg); }
      if (A.own) release(A.reg);
      jump(JT[c.op][jumpIf ? 0 : 1], target, c.line);
    }
    function foldC(c) { if (c.k === 'cmp') { c.a = fold(c.a); c.b = fold(c.b); } else if (c.k === 'not') foldC(c.c); else { foldC(c.l); foldC(c.r); } }

    function block(list) { list.forEach(stmt); }
    var lastNote = 0;
    function note(line) { if (line === lastNote) return; lastNote = line; var s = (srcLines[line - 1] || '').trim(); if (s) out.push('; ' + s); }
    function stmt(s) {
      if (s.k === 'assign') {
        note(s.line); var e = fold(s.e), reg = vars[s.name].reg;
        if (safe(e, s.name)) gen(e, reg); else { var t = alloc(s.line); gen(e, t); need('MOV', s.line); emit('MOV ' + R(reg) + ', ' + R(t)); release(t); }
      } else if (s.k === 'out') {
        note(s.line); var e2 = fold(s.e), o = operand(e2); need('OUT', s.line); emit('OUT ' + R(o.reg)); if (o.own) release(o.reg);
      } else if (s.k === 'store') {
        note(s.line); var ia = operand(fold(s.idx)), va = operand(fold(s.e)); need('STX', s.line); emit('STX [' + R(ia.reg) + '], ' + R(va.reg)); if (va.own) release(va.reg); if (ia.own) release(ia.reg);
      } else if (s.k === 'while') {
        var top = newLabel('W'), end = newLabel('E'); note(s.line); foldC(s.c); label(top); genJump(s.c, end, false); block(s.body); need('JMP', s.line); emit('JMP ' + top); label(end);
      } else if (s.k === 'if') {
        var els = newLabel('F'), end2 = newLabel('E'); note(s.line); foldC(s.c); genJump(s.c, els, false); block(s.then);
        if (s.els) { need('JMP', s.line); emit('JMP ' + end2); label(els); block(s.els); label(end2); } else label(els);
      }
    }
    try { block(P.prog); need('HLT', 1); emit('HLT'); } catch (e) { if (e !== 1) throw e; }
    Object.keys(missing).forEach(function (m) { errs.push(err(missing[m], 'missing', { op: m })); });
    if (errs.length) return { ok: false, errors: errs };
    var asmText = out.join('\n') + '\n', a = CPU.assemble(asmText, cfg, isa);
    if (!a.ok) return { ok: false, errors: [err(0, 'internal', { why: (a.errors[0] && (a.errors[0].en || a.errors[0].msg)) || '' })], asm: asmText };
    return { ok: true, asm: asmText, vars: order.map(function (n) { return { name: n, reg: vars[n].reg }; }) };
  }

  // Mini reference solutions for the built-in contest problems (they must score full marks on Classic-8)
  var REF = {
    P1: 'n = in(); s = 0;\nwhile (n >= 100) { n = n - 100; s = s + 1; }\nwhile (n >= 10) { n = n - 10; s = s + 1; }\nout(s + n);\n',
    P2: 'n = in(); c = 0;\nwhile (n != 0) { c = c + (n & 1); n = n >> 1; }\nout(c);\n',
    P3: 'a = in(); b = in();\nwhile (a != b) {\n  if (a < b) { b = b - a; } else { a = a - b; }\n}\nout(a);\n',
    P4: 'n = in(); m1 = 0; m2 = 0;\nwhile (n != 0) {\n  x = in();\n  if (x >= m1) { m2 = m1; m1 = x; } else if (x >= m2) { m2 = x; }\n  n = n - 1;\n}\nout(m2);\n',
    P5: 'n = in(); r = 0; i = 8;\nwhile (i != 0) {\n  r = r << 1;\n  r = r | (n & 1);\n  n = n >> 1;\n  i = i - 1;\n}\nout(r);\n',
    P6: 'd = 0; bad = 0; c = in();\nwhile (c != 2) {\n  if (c == 0) { d = d + 1; }\n  else if (d == 0) { bad = 1; }\n  else { d = d - 1; }\n  c = in();\n}\nif (d != 0) { bad = 1; }\nout(1 - bad);\n'
  };

  var VM8_REF = '// VM8 interpreter in Mini. V0..V7 = mem[0..7], vpc = mem[8], frame counter = mem[9], ROM at 64.\n' +
    'run = 1;\n' +
    'vpc = 0;\n' +
    'while (run) {\n' +
    '  a = mem[vpc + 64];\n' +
    '  b = mem[vpc + 65];\n' +
    '  vpc = vpc + 2;\n' +
    '  op = a >> 4;\n' +
    '  x = a & 15;\n' +
    '  if (op == 0) { mem[x] = b; }\n' +
    '  else if (op == 1) { mem[x] = mem[x] + b; }\n' +
    '  else if (op == 2) { mem[x] = mem[b & 7]; }\n' +
    '  else if (op == 3) { b = mem[b & 7]; mem[x] = mem[x] + b; }\n' +
    '  else if (op == 4) { b = mem[b & 7]; mem[x] = mem[x] - b; }\n' +
    '  else if (op == 5) { mem[x] = mem[x] & b; }\n' +
    '  else if (op == 6) { vpc = b; }\n' +
    '  else if (op == 7) { if (mem[x] != 0) { vpc = b; } }\n' +
    '  else if (op == 8) { out(mem[x]); b = mem[b & 7]; out(b); }\n' +
    '  else if (op == 9) { out(240); out(0); }\n' +
    '  else if (op == 10) { out(241); out(0); mem[9] = mem[9] + 1; }\n' +
    '  else if (op == 11) { mem[x] = in(); }\n' +
    '  else if (op == 12) { if (mem[x] == 0) { vpc = b; } }\n' +
    '  else if (op == 13) { if (mem[x] >= 128) { vpc = b; } }\n' +
    '  else if (op == 14) {\n' +
    '    if (b == 0) { out(242); out(mem[x]); }\n' +
    '    else if (b == 1) { mem[x] = mem[9]; }\n' +
    '    else { run = 0; }\n' +
    '  }\n' +
    '  else { run = 0; }\n' +
    '}';
  return { VM8_REF: VM8_REF, compile: compile, parse: function (s) { var l = lex(s); return l.errs.length ? { errs: l.errs } : parse(l.toks); }, REF: REF, KEYWORDS: KEYWORDS };
});
