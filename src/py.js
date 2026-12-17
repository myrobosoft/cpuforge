/*
 * py.js — v2.52: a small Python-like language for the AVR and ARM chips of the "Machines" lab. No DOM.
 *   Py.compile(src, 'avr' | 'arm') -> { ok:true, asm, info } | { ok:false, errors:[{line, code, p}] }
 * It is a front end only: the source is turned into the same tree as the C compiler's (cc.js), so type checking,
 * register allocation and both back-ends are shared, and the generated assembly is shown exactly like for C.
 *
 * The subset (what a first MicroPython program uses):
 *   statements  x = e   a[i] = e   x, y = y, x   += -= *= //= %= &= |= ^= <<= >>=   if/elif/else  while  for i in range(..)
 *               break  continue  pass  return  def f(a, b):  global x          (indentation = 4 spaces, no tabs)
 *   expressions + - * // % & | ^ ~ << >>   == != < <= > >=   and or not   a if c else b   chained a < b < c   f(x)   a[i]
 *   lists       a = [1, 2, 3]   a = [0] * 8   (a fixed size, one dimension, len(a))
 *   hardware    read() / PINB = the next input,  write(x) / print(x) / PORTB = x = one output
 *   builtins    range, len, min(a, b), max(a, b), True, False
 * DIFFERENCES FROM REAL PYTHON (also shown in the help): every value is an 8-bit unsigned number (0-255) and arithmetic wraps
 * at 256 (so -1 is 255 and 200 + 100 is 44); there are no floats, strings, tuples as values, dicts, classes or imports;
 * `and`/`or` give 0 or 1 (not one of the operands); x // 0 gives 255 instead of an error; a function cannot call itself;
 * a variable assigned in a function is local unless declared `global`; a list has a fixed size; for-loop bounds are evaluated once
 * (do not assign the loop variable inside the loop).
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory(isNode ? require('./cc.js') : root.Cc);
  if (isNode) module.exports = api; else root.Py = api;
})(typeof self !== 'undefined' ? self : this, function (CC) {
  'use strict';

  function err(line, code, p) { return { line: line, code: code, p: p || {} }; }
  function fail(line, code, p) { throw { cc: err(line, code, p) }; }

  var KW = { 'def': 1, 'if': 1, 'elif': 1, 'else': 1, 'while': 1, 'for': 1, 'in': 1, 'return': 1, 'break': 1, 'continue': 1, 'pass': 1, 'global': 1, 'and': 1, 'or': 1, 'not': 1, 'True': 1, 'False': 1 };
  var UNSUP = { 'import': 1, 'from': 1, 'class': 1, 'lambda': 1, 'try': 1, 'except': 1, 'finally': 1, 'with': 1, 'del': 1, 'assert': 1, 'yield': 1, 'raise': 1, 'async': 1, 'await': 1, 'nonlocal': 1, 'is': 1, 'None': 1 };
  var IO = { PINB: 1, PORTB: 1, DDRB: 1 };
  var AUG = { '+=': '+=', '-=': '-=', '*=': '*=', '//=': '/=', '%=': '%=', '&=': '&=', '|=': '|=', '^=': '^=', '<<=': '<<=', '>>=': '>>=' };
  var BUILTIN = { range: 1, len: 1, read: 1, write: 1, print: 1, min: 1, max: 1 };
  var CMP = { '==': 1, '!=': 1, '<': 1, '<=': 1, '>': 1, '>=': 1 };

  // ------------------------------------------------------------------ lexer: tokens + indentation
  var TOK = /\s+|#.*|0[xX][0-9a-fA-F]+|0[bB][01]+|\d+(?:\.\d*)?(?:[eE][+-]?\d+)?\w*|[A-Za-z_]\w*|"[^"\n]*"|'[^'\n]*'|\*\*=?|\/\/=?|\/=|<<=?|>>=?|<=|>=|==|!=|[-+*%&|^]=|->|[-+*\/%&|^~<>=()\[\],:;.@!{}]/y;
  function lex(src) {
    var lines = String(src).replace(/\r\n?/g, '\n').split('\n'), toks = [], ind = [0], depth = 0, last = 0;
    for (var ln = 0; ln < lines.length; ln++) {
      var line = lines[ln], L = ln + 1;
      if (depth === 0) {
        if (/^ *\t/.test(line)) fail(L, 'tabs');
        var m = /^ */.exec(line)[0].length, rest = line.slice(m);
        if (rest === '' || rest.charAt(0) === '#') continue;
        if (m > ind[ind.length - 1]) { ind.push(m); toks.push({ t: 'indent', line: L }); }
        else if (m < ind[ind.length - 1]) {
          while (m < ind[ind.length - 1]) { ind.pop(); toks.push({ t: 'dedent', line: L }); }
          if (m !== ind[ind.length - 1]) fail(L, 'dedent');
        }
      }
      TOK.lastIndex = 0; var pos = 0;
      while (pos < line.length) {
        TOK.lastIndex = pos; var mm = TOK.exec(line);
        if (!mm || mm.index !== pos) fail(L, 'char', { c: line.charAt(pos) });
        var w = mm[0]; pos += w.length;
        if (/^\s/.test(w) || w.charAt(0) === '#') continue;
        if (/^\d/.test(w)) {
          if (/^0[xX][0-9a-fA-F]+$/.test(w)) toks.push({ t: 'num', v: parseInt(w, 16), line: L });
          else if (/^0[bB][01]+$/.test(w)) toks.push({ t: 'num', v: parseInt(w.slice(2), 2), line: L });
          else if (/^\d+$/.test(w)) toks.push({ t: 'num', v: parseInt(w, 10), line: L });
          else if (/[.eE]/.test(w)) fail(L, 'float', { v: w });
          else fail(L, 'char', { c: w });
          continue;
        }
        if (w.charAt(0) === '"' || w.charAt(0) === "'") { toks.push({ t: 'str', v: w.slice(1, -1), line: L }); continue; }
        if (/^[A-Za-z_]/.test(w)) { toks.push({ t: KW[w] ? 'kw' : UNSUP[w] ? 'unsup' : 'id', v: w, line: L }); continue; }
        if (w === '(' || w === '[' || w === '{') depth++;
        if (w === ')' || w === ']' || w === '}') depth = Math.max(0, depth - 1);
        toks.push({ t: 'op', v: w, line: L });
      }
      if (depth === 0 && toks.length && toks[toks.length - 1].t !== 'nl' && toks[toks.length - 1].t !== 'indent' && toks[toks.length - 1].t !== 'dedent') toks.push({ t: 'nl', line: L });
      last = L;
    }
    if (toks.length && toks[toks.length - 1].t !== 'nl' && toks[toks.length - 1].t !== 'dedent') toks.push({ t: 'nl', line: last });
    while (ind.length > 1) { ind.pop(); toks.push({ t: 'dedent', line: last }); }
    toks.push({ t: 'eof', line: last + 1 });
    return toks;
  }

  // ------------------------------------------------------------------ parser: tokens -> statements with C-tree expressions
  var uid = 0;
  function parse(toks) {
    var p = 0;
    function peek(k) { return toks[Math.min(p + (k || 0), toks.length - 1)]; }
    function next() { return toks[p++]; }
    function isOp(v) { var t = peek(); return t.t === 'op' && t.v === v; }
    function isKw(v) { var t = peek(); return t.t === 'kw' && t.v === v; }
    function show(t) { return t.t === 'eof' ? 'end of file' : t.t === 'nl' ? 'end of line' : t.t === 'indent' ? 'indent' : t.t === 'dedent' ? 'dedent' : t.v; }
    function expect(v) { var t = peek(); if (!(t.t === 'op' && t.v === v)) fail(t.line, 'syntax', { expected: v, found: show(t) }); return next(); }
    function expectKw(v) { var t = peek(); if (!(t.t === 'kw' && t.v === v)) fail(t.line, 'syntax', { expected: v, found: show(t) }); return next(); }
    function ident() { var t = peek(); if (t.t !== 'id') fail(t.line, 'syntax', { expected: 'name', found: show(t) }); return next(); }
    function unsup(t) { if (t.t === 'unsup') fail(t.line, 'unsup', { w: t.v }); }

    // expressions (Python precedence), built directly as the C compiler's nodes
    function primary() {
      var t = peek(); unsup(t);
      if (t.t === 'num') { next(); if (t.v > 255) fail(t.line, 'range', { v: t.v }); return { k: 'num', v: t.v, line: t.line }; }
      if (t.t === 'kw' && (t.v === 'True' || t.v === 'False')) { next(); return { k: 'num', v: t.v === 'True' ? 1 : 0, line: t.line }; }
      if (t.t === 'str') fail(t.line, 'str');
      if (t.t === 'op' && t.v === '(') { next(); var e = expr(); if (isOp(',')) fail(peek().line, 'tupleval'); expect(')'); return e; }
      if (t.t === 'op' && t.v === '[') {
        next(); var items = [];
        if (!isOp(']')) { for (;;) { items.push(expr()); if (isOp(',')) { next(); if (isOp(']')) break; continue; } break; } }
        if (isKw('for')) fail(peek().line, 'listcomp');
        expect(']'); return { k: 'list', items: items, line: t.line };
      }
      if (t.t === 'id') {
        next();
        if (isOp('(')) {
          next(); var args = [];
          if (!isOp(')')) { for (;;) { args.push(expr()); if (isOp(',')) { next(); if (isOp(')')) break; continue; } break; } }
          expect(')'); return { k: 'call', name: t.v, args: args, line: t.line };
        }
        if (isOp('[')) {
          next(); var ix = expr(); expect(']');
          if (isOp('[')) fail(peek().line, 'multidim');
          return { k: 'idx', name: t.v, i: ix, line: t.line };
        }
        return { k: 'var', name: t.v, line: t.line };
      }
      if (t.t === 'kw') fail(t.line, 'syntax', { expected: 'expression', found: t.v });
      fail(t.line, 'syntax', { expected: 'expression', found: show(t) });
    }
    function postfix() { var e = primary(); if (isOp('.')) fail(peek().line, 'attr'); return e; }
    function power() { var e = postfix(); if (isOp('**')) fail(peek().line, 'pow'); return e; }
    function factor() {
      var t = peek();
      if (t.t === 'op' && (t.v === '-' || t.v === '+' || t.v === '~')) { next(); var e = factor(); return t.v === '+' ? e : { k: 'un', op: t.v, e: e, line: t.line }; }
      return power();
    }
    function level(sub, ops) {
      return function () {
        var l = sub();
        for (;;) {
          var t = peek();
          if (t.t !== 'op' || !ops[t.v]) return l;
          next();
          if (t.v === '/') fail(t.line, 'truediv');
          var r = sub(), op = t.v === '//' ? '/' : t.v;
          if (op === '*' && (l.k === 'list' || r.k === 'list')) {
            var lst = l.k === 'list' ? l : r, cnt = l.k === 'list' ? r : l;
            if (lst.items.length !== 1) fail(t.line, 'listmul');
            l = { k: 'rep', item: lst.items[0], n: cnt, line: t.line }; continue;
          }
          l = { k: 'bin', op: op, a: l, b: r, line: t.line };
        }
      };
    }
    var term = level(factor, { '*': 1, '//': 1, '%': 1, '/': 1 });
    var arith = level(term, { '+': 1, '-': 1 });
    var shift = level(arith, { '<<': 1, '>>': 1 });
    var bitand = level(shift, { '&': 1 });
    var bitxor = level(bitand, { '^': 1 });
    var bitor = level(bitxor, { '|': 1 });
    function pureOperand(e) { return e.k === 'num' || e.k === 'var' || (e.k === 'idx' && pureOperand(e.i)); }
    function comparison() {
      var l = bitor(), terms = [l], ops = [];
      for (;;) {
        var t = peek();
        if (t.t === 'unsup' && t.v === 'is') fail(t.line, 'unsup', { w: 'is' });
        if (t.t === 'kw' && t.v === 'in') fail(t.line, 'unsup', { w: 'in' });
        if (t.t === 'kw' && t.v === 'not' && peek(1).t === 'kw' && peek(1).v === 'in') fail(t.line, 'unsup', { w: 'not in' });
        if (t.t === 'op' && CMP[t.v]) { next(); ops.push(t); terms.push(bitor()); continue; }
        break;
      }
      if (!ops.length) return l;
      var out = null;
      for (var i = 0; i < ops.length; i++) {
        if (i > 0 && !pureOperand(terms[i])) fail(ops[i].line, 'chain');
        var c = { k: 'bin', op: ops[i].v, a: terms[i], b: terms[i + 1], line: ops[i].line };
        out = out ? { k: 'logic', op: '&&', a: out, b: c, line: ops[i].line } : c;
      }
      return out;
    }
    function notTest() { var t = peek(); if (t.t === 'kw' && t.v === 'not' && !(peek(1).t === 'kw' && peek(1).v === 'in')) { next(); return { k: 'un', op: '!', e: notTest(), line: t.line }; } return comparison(); }
    function andTest() { var l = notTest(); while (isKw('and')) { var t = next(); l = { k: 'logic', op: '&&', a: l, b: notTest(), line: t.line }; } return l; }
    function orTest() { var l = andTest(); while (isKw('or')) { var t = next(); l = { k: 'logic', op: '||', a: l, b: andTest(), line: t.line }; } return l; }
    function expr() {
      var c = orTest();
      if (isKw('if')) { var t = next(); var cond = orTest(); expectKw('else'); var b = expr(); return { k: 'cond', c: cond, a: c, b: b, line: t.line }; }
      return c;
    }
    function exprList() { // a, b, c   (a tuple only exists as a statement: x, y = y, x)
      var items = [expr()];
      while (isOp(',')) { next(); if (peek().t === 'nl' || isOp('=')) break; items.push(expr()); }
      return items;
    }
    function isLv(e) { return e.k === 'var' || e.k === 'idx'; }

    // statements
    function simple() {
      var t = peek(); unsup(t);
      if (t.t === 'kw') {
        if (t.v === 'pass') { next(); return { s: 'pass', line: t.line }; }
        if (t.v === 'break' || t.v === 'continue') { next(); return { s: t.v, line: t.line }; }
        if (t.v === 'return') { next(); var e = null; if (peek().t !== 'nl') { e = expr(); if (isOp(',')) fail(peek().line, 'tupleval'); } return { s: 'ret', e: e, line: t.line }; }
        if (t.v === 'global') { next(); var names = [ident().v]; while (isOp(',')) { next(); names.push(ident().v); } return { s: 'global', names: names, line: t.line }; }
        if (t.v === 'def') fail(t.line, 'nesteddef');
        fail(t.line, 'syntax', { expected: 'statement', found: t.v });
      }
      var lhs = exprList(), n = peek();
      if (n.t === 'op' && n.v === '=') {
        next(); var rhs = exprList();
        if (isOp('=')) fail(peek().line, 'chainassign');
        lhs.forEach(function (x) { if (!isLv(x)) fail(x.line || n.line, 'lvalue'); });
        if (lhs.length > 1 || rhs.length > 1) {
          if (lhs.length !== rhs.length) fail(n.line, 'tuplecount', { l: lhs.length, r: rhs.length });
          return { s: 'tuple', lvs: lhs, es: rhs, line: t.line };
        }
        return { s: 'assign', lv: lhs[0], e: rhs[0], line: t.line };
      }
      if (n.t === 'op' && (AUG[n.v] || n.v === '/=' || n.v === '**=')) {
        if (n.v === '/=') fail(n.line, 'truediv'); if (n.v === '**=') fail(n.line, 'pow');
        next(); if (lhs.length > 1) fail(n.line, 'lvalue');
        if (!isLv(lhs[0])) fail(n.line, 'lvalue');
        var r = expr(); return { s: 'assign', op: AUG[n.v], lv: lhs[0], e: r, line: t.line };
      }
      if (n.t === 'op' && n.v === ':') fail(n.line, 'annot');
      if (lhs.length === 1 && lhs[0].k === 'call') return { s: 'expr', e: lhs[0], line: t.line };
      fail(t.line, 'exprstmt');
    }
    function endOfSimple() { var t = peek(); if (t.t === 'op' && t.v === ';') fail(t.line, 'semicolon'); if (t.t !== 'nl') fail(t.line, 'syntax', { expected: 'end of line', found: show(t) }); next(); }
    function body() { // ':' then an indented block, or one simple statement on the same line
      expect(':'); var out = [];
      if (peek().t === 'nl') {
        next();
        if (peek().t !== 'indent') fail(peek().line, 'needindent');
        next();
        while (peek().t !== 'dedent' && peek().t !== 'eof') statement(out);
        if (peek().t === 'dedent') next();
      } else { out.push(simple()); endOfSimple(); }
      return out;
    }
    function statement(into) {
      var t = peek(); unsup(t);
      if (t.t === 'indent') fail(t.line, 'unexpindent');
      if (t.t === 'kw') {
        if (t.v === 'if') {
          next(); var c = expr(), th = body(), node = { s: 'if', c: c, then: th, els: null, line: t.line }, cur = node;
          while (isKw('elif')) { var tt = next(); var c2 = expr(), b2 = body(), nn = { s: 'if', c: c2, then: b2, els: null, line: tt.line }; cur.els = [nn]; cur = nn; }
          if (isKw('else')) { next(); cur.els = body(); }
          into.push(node); return;
        }
        if (t.v === 'while') { next(); var wc = expr(), wb = body(); if (isKw('else')) fail(peek().line, 'loopelse'); into.push({ s: 'while', c: wc, body: wb, line: t.line }); return; }
        if (t.v === 'for') {
          next(); var v = ident(); if (isOp(',')) fail(peek().line, 'tupleval'); expectKw('in');
          var rg = peek();
          if (!(rg.t === 'id' && rg.v === 'range' && peek(1).t === 'op' && peek(1).v === '(')) fail(rg.line, 'foriter');
          var call = primary(); var fb = body(); if (isKw('else')) fail(peek().line, 'loopelse');
          into.push({ s: 'for', v: v.v, args: call.args, body: fb, line: t.line, id: uid++ }); return;
        }
        if (t.v === 'elif' || t.v === 'else') fail(t.line, 'syntax', { expected: 'statement', found: t.v });
      }
      var s = simple(); endOfSimple(); into.push(s);
    }

    // module level
    var top = [], defs = [];
    while (peek().t !== 'eof') {
      var t0 = peek(); unsup(t0);
      if (t0.t === 'kw' && t0.v === 'def') {
        next(); var nm = ident(); expect('('); var params = [];
        if (!isOp(')')) {
          for (;;) {
            var pt = ident(); params.push({ name: pt.v, line: pt.line });
            if (isOp('=')) fail(peek().line, 'defparam');
            if (isOp('*') || isOp('**')) fail(peek().line, 'defparam');
            if (isOp(',')) { next(); if (isOp(')')) break; continue; } break;
          }
        }
        expect(')'); var db = body(); defs.push({ name: nm.v, params: params, body: db, line: nm.line }); continue;
      }
      if (t0.t === 'kw' && t0.v === 'if' && peek(1).t === 'id' && peek(1).v === '__name__' && peek(2).t === 'op' && peek(2).v === '==' && peek(3).t === 'str' && peek(3).v === '__main__') {
        next(); next(); next(); next(); var mb = body(); mb.forEach(function (x) { top.push(x); }); continue; // if __name__ == "__main__": ...
      }
      statement(top);
    }
    return { top: top, defs: defs };
  }

  // ------------------------------------------------------------------ analysis + lowering to the C compiler's tree
  function clone(e) { return JSON.parse(JSON.stringify(e)); }
  function walkExpr(e, f) {
    if (!e || typeof e !== 'object') return;
    f(e);
    ['a', 'b', 'c', 'e', 'i', 'item', 'n'].forEach(function (k) { if (e[k] && typeof e[k] === 'object' && !Array.isArray(e[k])) walkExpr(e[k], f); });
    ['args', 'items'].forEach(function (k) { if (Array.isArray(e[k])) e[k].forEach(function (x) { walkExpr(x, f); }); });
  }
  function walkStmts(list, f) {
    list.forEach(function (s) {
      f(s);
      if (s.then) walkStmts(s.then, f);
      if (s.els) walkStmts(s.els, f);
      if (s.body && Array.isArray(s.body)) walkStmts(s.body, f);
    });
  }

  function lower(P) {
    var scopes = [], byName = {}, G = {}, arrays = {}, consts = {}, hidden = 0, needMin = false, needMax = false, userFn = {};
    var main = { name: 'main', params: [], body: P.top, isMain: true, line: 1, glob: {}, locals: {}, order: [], arrays: {} };
    scopes.push(main);
    P.defs.forEach(function (d) {
      var nm = d.name === 'main' ? 'main_' : d.name;
      if (userFn[nm]) fail(d.line, 'redeclared', { name: d.name });
      var sc = { name: nm, params: d.params, body: d.body, line: d.line, glob: {}, locals: {}, order: [], arrays: {}, hasVal: false };
      userFn[nm] = sc; scopes.push(sc);
      d.params.forEach(function (pr) { sc.locals[pr.name] = true; });
      walkStmts(d.body, function (s) { if (s.s === 'global') s.names.forEach(function (n) { sc.glob[n] = true; }); if (s.s === 'ret' && s.e) sc.hasVal = true; });
    });
    function renameMain(e) { walkExpr(e, function (x) { if (x.k === 'call' && x.name === 'main') x.name = 'main_'; }); }
    function eachExpr(list, f) {
      walkStmts(list, function (s) {
        ['c', 'e'].forEach(function (k) { if (s[k] && typeof s[k] === 'object') f(s[k]); });
        if (s.lv) f(s.lv); if (s.lvs) s.lvs.forEach(f); if (s.es) s.es.forEach(f); if (s.args) s.args.forEach(f);
      });
    }
    scopes.forEach(function (sc) { eachExpr(sc.body, renameMain); });

    // pass 1: which names are written where; module-level and `global` names are globals, other written names are locals
    var writes = {}; // global name -> { plain: n, other: n, stmt, scope }
    function noteWrite(sc, name, kind, stmt) {
      if (IO[name]) return;
      if (name === 'MEM') fail(stmt.line, 'reserved', { name: name }); // the machine tasks' data area is not a variable
      var isG = sc.isMain || sc.glob[name];
      if (!isG && !sc.locals[name]) { sc.locals[name] = true; sc.order.push(name); }
      if (isG) {
        G[name] = G[name] || { line: stmt.line, order: Object.keys(G).length };
        var w = writes[name] = writes[name] || { plain: 0, other: 0, stmt: null, scope: null };
        if (kind === 'plain') { w.plain++; w.stmt = stmt; w.scope = sc; } else w.other++;
      }
    }
    function noteArray(sc, name, size, stmt) {
      var isG = sc.isMain || sc.glob[name], tab = isG ? arrays : sc.arrays;
      if (tab[name] && tab[name].size !== size) fail(stmt.line, 'arrsize2', { name: name });
      tab[name] = tab[name] || { size: size, count: 0, line: stmt.line }; tab[name].count++;
    }
    var scanned = [];
    scopes.forEach(function (sc) {
      walkStmts(sc.body, function (s) {
        if (s.s === 'assign') {
          if (s.lv.k === 'var') noteWrite(sc, s.lv.name, !s.op && s.e.k !== 'list' && s.e.k !== 'rep' ? 'plain' : 'other', s);
        } else if (s.s === 'tuple') { s.lvs.forEach(function (lv) { if (lv.k === 'var') noteWrite(sc, lv.name, 'other', s); }); }
        else if (s.s === 'for') { noteWrite(sc, s.v, 'other', s); }
      });
    });
    function cval(e) { // a compile-time number, or null
      switch (e.k) {
        case 'num': return e.v;
        case 'un': { var x = cval(e.e); if (x === null) return null; return e.op === '-' ? (256 - x) & 255 : e.op === '~' ? x ^ 255 : +(x === 0); }
        case 'bin': {
          var a = cval(e.a), b = cval(e.b); if (a === null || b === null) return null;
          switch (e.op) { case '+': return (a + b) & 255; case '-': return (a - b) & 255; case '*': return (a * b) & 255; case '/': return b === 0 ? null : Math.floor(a / b); case '%': return b === 0 ? null : a % b;
            case '&': return a & b; case '|': return a | b; case '^': return a ^ b; case '<<': return b >= 8 ? 0 : (a << b) & 255; case '>>': return b >= 8 ? 0 : a >> b;
            case '==': return +(a === b); case '!=': return +(a !== b); case '<': return +(a < b); case '<=': return +(a <= b); case '>': return +(a > b); case '>=': return +(a >= b); }
          return null;
        }
        case 'logic': { var p = cval(e.a), q = cval(e.b); if (p === null || q === null) return null; return +(e.op === '&&' ? (p && q) : (p || q)); }
        case 'cond': { var c = cval(e.c); if (c === null) return null; return c ? cval(e.a) : cval(e.b); }
      }
      return null;
    }
    // constants: a global written exactly once, at module level, with a constant value (N = 8) is substituted everywhere
    (function () {
      var changed = true;
      while (changed) {
        changed = false;
        Object.keys(writes).forEach(function (n) {
          var w = writes[n]; if (consts[n] || w.plain !== 1 || w.other !== 0 || !w.scope || !w.scope.isMain || arrays[n]) return;
          var rhs = subst(clone(w.stmt.e), main); if (cval(rhs) === null) return;
          consts[n] = { v: cval(rhs), stmt: w.stmt }; changed = true;
        });
      }
    })();
    function subst(e, sc) { // replace constant names by their value
      if (!e || typeof e !== 'object') return e;
      if (e.k === 'var' && consts[e.name] && (sc.isMain || sc.glob[e.name] || (!sc.locals[e.name]))) return { k: 'num', v: consts[e.name].v, line: e.line };
      ['a', 'b', 'c', 'e', 'i', 'item', 'n'].forEach(function (k) { if (e[k] && typeof e[k] === 'object' && !Array.isArray(e[k])) e[k] = subst(e[k], sc); });
      ['args', 'items'].forEach(function (k) { if (Array.isArray(e[k])) e[k] = e[k].map(function (x) { return subst(x, sc); }); });
      return e;
    }
    // list sizes (needed by len() and by the declarations)
    scopes.forEach(function (sc) {
      walkStmts(sc.body, function (s) {
        if (s.s !== 'assign' || s.op || s.lv.k !== 'var') return;
        if (s.e.k === 'list') { if (!s.e.items.length) fail(s.line, 'emptylist'); noteArray(sc, s.lv.name, s.e.items.length, s); }
        else if (s.e.k === 'rep') { var n = cval(subst(clone(s.e.n), sc)); if (n === null) fail(s.line, 'listsize'); if (n < 1 || n > 255) fail(s.line, 'arrsize', { n: n }); noteArray(sc, s.lv.name, n, s); }
      });
    });
    // a name must be a scalar or a list everywhere
    Object.keys(arrays).forEach(function (n) { if (writes[n] && (writes[n].plain || writes[n].other) && (writes[n].plain + writes[n].other) > arrays[n].count) fail(arrays[n].line, 'kindmix', { name: n }); });

    function arrayOf(sc, n) { return (sc.isMain || sc.glob[n] || !sc.locals[n]) ? arrays[n] : sc.arrays[n]; }
    function newHidden(sc, p) { var n = '__' + p + (hidden++); noteHidden(sc, n); return n; }
    function noteHidden(sc, n) { if (sc.isMain) { G[n] = G[n] || { line: 1, order: Object.keys(G).length }; } else { sc.locals[n] = true; sc.order.push(n); } }
    function V(n, line) { return { k: 'var', name: n, line: line }; }
    function N(v, line) { return { k: 'num', v: v, line: line }; }
    function A(lv, e, line, op) { return { k: 'assign', op: op || '=', lv: lv, e: e, line: line }; }
    function B(list, line) { return { k: 'block', body: list, line: line }; }
    function isConstTree(e) { return cval(e) !== null; }
    function hasName(e, name) { var f = false; walkExpr(e, function (x) { if ((x.k === 'var' || x.k === 'idx') && x.name === name) f = true; }); return f; }

    // expressions: constants, builtins, no stray lists
    function rx(e, sc) {
      switch (e.k) {
        case 'num': return e;
        case 'var': {
          var c = (sc.isMain || sc.glob[e.name] || !sc.locals[e.name]) ? consts[e.name] : null;
          if (c) return N(c.v, e.line);
          if (BUILTIN[e.name] && !G[e.name] && !sc.locals[e.name]) fail(e.line, 'builtinvar', { name: e.name }); // (a variable called max or len is fine: it shadows the built-in)
          return e;
        }
        case 'idx': e.i = rx(e.i, sc); return e;
        case 'un': e.e = rx(e.e, sc); return e;
        case 'bin': case 'logic': e.a = rx(e.a, sc); e.b = rx(e.b, sc); return e;
        case 'cond': e.c = rx(e.c, sc); e.a = rx(e.a, sc); e.b = rx(e.b, sc); return e;
        case 'list': case 'rep': fail(e.line, 'listuse');
        case 'call': return call(e, sc, true);
      }
      return e;
    }
    function call(e, sc, needValue) {
      var nm = e.name === 'main' ? 'main_' : e.name;
      if (userFn[nm]) { e.name = nm; e.args = e.args.map(function (a) { return rx(a, sc); }); return e; }
      switch (e.name) {
        case 'read': if (e.args.length) fail(e.line, 'args', { name: 'read', want: 0, got: e.args.length }); return V('PINB', e.line);
        case 'len': {
          if (e.args.length !== 1 || e.args[0].k !== 'var') fail(e.line, 'lenarg');
          var ar = arrayOf(sc, e.args[0].name); if (!ar) fail(e.line, 'lenarg'); return N(ar.size, e.line);
        }
        case 'min': case 'max':
          if (e.args.length !== 2) fail(e.line, 'args', { name: e.name, want: 2, got: e.args.length });
          if (e.name === 'min') needMin = true; else needMax = true;
          e.name = '__' + e.name; e.args = e.args.map(function (a) { return rx(a, sc); }); return e;
        case 'write': case 'print': fail(e.line, 'void', { name: e.name });
        case 'range': fail(e.line, 'rangeuse');
      }
      e.args = e.args.map(function (a) { return rx(a, sc); }); return e;
    }
    function lval(lv, sc) { if (lv.k === 'idx') { lv.i = rx(lv.i, sc); return lv; } return lv; }

    // statements
    function low(list, sc, ctx) { var out = []; list.forEach(function (s) { lowOne(s, sc, ctx, out); }); return out; }
    function blk(list, sc, ctx, line) { return B(low(list, sc, { top: false, loop: ctx.loop }), line); }
    function lowOne(s, sc, ctx, out) {
      switch (s.s) {
        case 'pass': case 'global': return;
        case 'break': case 'continue': out.push({ k: s.s, line: s.line }); return;
        case 'ret':
          if (sc.isMain) fail(s.line, 'toplevelret');
          if (sc.hasVal) out.push({ k: 'ret', e: s.e ? rx(s.e, sc) : N(0, s.line), line: s.line });
          else out.push({ k: 'ret', e: null, line: s.line });
          return;
        case 'expr': {
          var c = s.e;
          if (c.name === 'write' || c.name === 'print') {
            if (!userFn[c.name]) {
              if (!c.args.length) fail(s.line, 'args', { name: c.name, want: 1, got: 0 });
              c.args.forEach(function (a) { out.push(A(V('PORTB', s.line), rx(a, sc), s.line)); }); return;
            }
          }
          var r = call(c, sc, false);
          if (r.k !== 'call') fail(s.line, 'exprstmt');
          out.push({ k: 'callst', call: r, line: s.line }); return;
        }
        case 'assign': return lowAssign(s, sc, ctx, out);
        case 'tuple': {
          var temps = s.es.map(function (e) { var t = newHidden(sc, 't'); out.push(A(V(t, s.line), rx(e, sc), s.line)); return t; });
          s.lvs.forEach(function (lv, i) { out.push(A(lval(lv, sc), V(temps[i], s.line), s.line)); }); return;
        }
        case 'if': {
          var n = { k: 'if', c: rx(s.c, sc), then: blk(s.then, sc, ctx, s.line), els: null, line: s.line };
          if (s.els) n.els = (s.els.length === 1 && s.els[0].s === 'if') ? singleIf(s.els[0], sc, ctx) : blk(s.els, sc, ctx, s.line);
          out.push(n); return;
        }
        case 'while': out.push({ k: 'while', c: rx(s.c, sc), body: blk(s.body, sc, { loop: true }, s.line), line: s.line }); return;
        case 'for': return lowFor(s, sc, ctx, out);
      }
      fail(s.line || 0, 'syntax', { expected: 'statement', found: s.s });
    }
    function singleIf(s, sc, ctx) { var o = []; lowOne(s, sc, { top: false, loop: ctx.loop }, o); return o[0]; }
    function lowAssign(s, sc, ctx, out) {
      var lv = s.lv;
      if (!s.op && lv.k === 'var' && consts[lv.name] && consts[lv.name].stmt === s && (sc.isMain)) return; // a constant: substituted, nothing to run
      if (!s.op && (s.e.k === 'list' || s.e.k === 'rep')) {
        if (lv.k !== 'var') fail(s.line, 'listuse');
        var ar = arrayOf(sc, lv.name), nm = lv.name, line = s.line;
        if (s.e.k === 'list') {
          var items = s.e.items.map(function (x) { return rx(x, sc); }), selfRef = items.some(function (x) { return !isConstTree(x) && hasName(x, nm); });
          if (selfRef) items = items.map(function (x) { if (isConstTree(x)) return x; var t = newHidden(sc, 't'); out.push(A(V(t, line), x, line)); return V(t, line); });
          items.forEach(function (x, i) { out.push(A({ k: 'idx', name: nm, i: N(i, line), line: line }, x, line)); });
          return;
        }
        var val = rx(s.e.item, sc);
        if (isConstTree(val) && cval(val) === 0 && ctx.top && sc.isMain && ar.count === 1) return; // globals start at zero
        if (!isConstTree(val) && !(val.k === 'var')) { var tv = newHidden(sc, 't'); out.push(A(V(tv, line), val, line)); val = V(tv, line); }
        if (ar.size <= 8) { for (var i = 0; i < ar.size; i++) out.push(A({ k: 'idx', name: nm, i: N(i, line), line: line }, clone(val), line)); return; }
        var ci = newHidden(sc, 'i');
        out.push({ k: 'for', init: A(V(ci, line), N(0, line), line), cond: { k: 'bin', op: '<', a: V(ci, line), b: N(ar.size, line), line: line }, step: A(V(ci, line), N(1, line), line, '+='),
          body: A({ k: 'idx', name: nm, i: V(ci, line), line: line }, val, line), line: line });
        return;
      }
      out.push(A(lval(lv, sc), rx(s.e, sc), s.line, s.op));
    }
    function lowFor(s, sc, ctx, out) {
      var line = s.line, a = s.args, v = V(s.v, line), start = N(0, line), stop, step = 1;
      if (a.length < 1 || a.length > 3) fail(line, 'rangeargs');
      if (a.length === 1) stop = a[0]; else { start = a[0]; stop = a[1]; }
      if (a.length === 3) {
        var st = a[2], neg = false;
        if (st.k === 'un' && st.op === '-' && st.e.k === 'num') { neg = true; st = st.e; }
        if (st.k !== 'num' || st.v === 0) fail(line, 'rangestep');
        step = neg ? -st.v : st.v;
      }
      start = rx(start, sc);
      var stopIsMinus1 = stop.k === 'un' && stop.op === '-' && stop.e.k === 'num' && stop.e.v === 1;
      var stopE = stopIsMinus1 ? null : rx(stop, sc), sc0 = stopE ? cval(stopE) : null;
      if (Math.abs(step) > 1) {
        if (sc0 === null) fail(line, 'rangestep2');
        if (step > 0 && sc0 - 1 + step > 255) fail(line, 'rangewrap');
        if (step < 0 && sc0 < -step - 1) fail(line, 'rangewrap');
      }
      var cond;
      if (stopIsMinus1) {
        if (step !== -1) fail(line, 'rangestep2');
        cond = { k: 'bin', op: '!=', a: v, b: N(255, line), line: line };
      } else {
        if (sc0 === null) { var he = newHidden(sc, 'e'); out.push(A(V(he, line), stopE, line)); stopE = V(he, line); }
        cond = { k: 'bin', op: step > 0 ? '<' : '>', a: clone(v), b: stopE, line: line };
      }
      out.push({ k: 'for', init: A(clone(v), start, line), cond: cond, step: A(clone(v), N(Math.abs(step), line), line, step > 0 ? '+=' : '-='), body: blk(s.body, sc, { loop: true }, line), line: line });
    }

    // build items
    var fns = [];
    scopes.forEach(function (sc) {
      var body = low(sc.body, sc, { top: sc.isMain, loop: false });
      if (sc.isMain) { fns.push({ sc: sc, node: { k: 'fn', name: 'main', ret: 'void', params: [], line: 1, body: B(body, 1) } }); return; }
      if (sc.hasVal) body.push({ k: 'ret', e: N(0, sc.line), line: sc.line });
      fns.push({ sc: sc, node: { k: 'fn', name: sc.name, ret: sc.hasVal ? 'u8' : 'void', params: sc.params.map(function (q) { return { name: q.name, line: q.line }; }), line: sc.line, body: B(body, sc.line) } });
    });
    // local declarations go to the top of each function (Python creates a variable at its first assignment)
    fns.forEach(function (f) {
      if (f.sc.isMain) return;
      var decls = [];
      f.sc.order.forEach(function (n) {
        if (f.sc.params.some(function (q) { return q.name === n; })) return;
        var ar = f.sc.arrays[n];
        if (ar) decls.push({ k: 'decl', ty: 'u8', name: n, line: f.sc.line, size: 0, init: null, arr: true, sizeE: N(ar.size, f.sc.line) });
        else decls.push({ k: 'decl', ty: 'u8', name: n, line: f.sc.line, size: 0, init: null, arr: false });
      });
      f.node.body.body = decls.concat(f.node.body.body);
    });
    var items = [];
    var gnames = Object.keys(G).filter(function (n) { return !consts[n] && !IO[n]; }).sort(function (a, b) { return G[a].order - G[b].order; });
    gnames.forEach(function (n) {
      var ar = arrays[n];
      if (ar) items.push({ k: 'decl', ty: 'u8', name: n, line: G[n].line, size: 0, init: null, arr: true, sizeE: N(ar.size, G[n].line), global: true });
      else items.push({ k: 'decl', ty: 'u8', name: n, line: G[n].line, size: 0, init: null, arr: false, global: true });
    });
    // lists assigned only through a `global` statement in a function still need a global declaration
    Object.keys(arrays).forEach(function (n) { if (!G[n] && !consts[n]) items.push({ k: 'decl', ty: 'u8', name: n, line: arrays[n].line, size: 0, init: null, arr: true, sizeE: N(arrays[n].size, arrays[n].line), global: true }); });
    function pre(name, cmp) {
      return { k: 'fn', name: name, ret: 'u8', params: [{ name: 'a', line: 1 }, { name: 'b', line: 1 }], line: 1,
        body: B([{ k: 'ret', e: { k: 'cond', c: { k: 'bin', op: cmp, a: V('a', 1), b: V('b', 1), line: 1 }, a: V('a', 1), b: V('b', 1), line: 1 }, line: 1 }], 1) };
    }
    if (needMin) items.push(pre('__min', '<'));
    if (needMax) items.push(pre('__max', '>'));
    fns.forEach(function (f) { if (!f.sc.isMain) items.push(f.node); });
    items.push(fns[0].node);
    return items;
  }

  function parseSrc(src) { uid = 0; return lower(parse(lex(src))); }

  function compile(src, target, opts) {
    var o = { parse: parseSrc, langName: 'Python' }; if (opts) Object.keys(opts).forEach(function (k) { if (k !== 'parse') o[k] = opts[k]; });
    return CC.compile(src, target, o);
  }

  var MSG = {
    tabs: ['Use spaces for indentation, not tabs.', 'برای تورفتگی از فاصله (space) استفاده کن، نه Tab.'],
    dedent: ['This line is indented differently from any block above it.', 'تورفتگی این خط با هیچ‌کدام از بلوک‌های بالا نمی‌خواند.'],
    unexpindent: ['Unexpected indentation: nothing opens a block here.', 'تورفتگی بی‌جا: اینجا بلوکی باز نشده است.'],
    needindent: ['A block needs at least one indented line after the ":".', 'بعد از «:» باید دست‌کم یک خط تورفته بیاید.'],
    float: ['Decimal numbers ({v}) are not supported: every value is a whole number from 0 to 255.', 'عدد اعشاری ({v}) پشتیبانی نمی‌شود: هر مقدار عدد صحیح ۰ تا ۲۵۵ است.'],
    str: ['Strings are not supported: this language only has numbers (0-255).', 'رشته پشتیبانی نمی‌شود: این زبان فقط عدد (۰ تا ۲۵۵) دارد.'],
    unsup: ['"{w}" is not supported in this small Python.', '«{w}» در این پایتون کوچک پشتیبانی نمی‌شود.'],
    truediv: ['"/" gives a decimal number in Python and there are none here: use "//" for whole-number division.', '«/» در پایتون اعشار می‌دهد و اینجا اعشار نیست: برای تقسیم صحیح از «//» استفاده کن.'],
    pow: ['"**" (power) is not supported: multiply in a loop instead.', '«**» (توان) پشتیبانی نمی‌شود: در یک حلقه ضرب کن.'],
    attr: ['Methods and attributes (a.append(...), x.y) are not supported: lists have a fixed size, use a[i] = value.', 'متد و ویژگی (a.append(...) و x.y) پشتیبانی نمی‌شود: فهرست اندازهٔ ثابت دارد، از a[i] = مقدار استفاده کن.'],
    multidim: ['Only one-dimensional lists are supported (a[i], not a[i][j]).', 'فقط فهرست یک‌بعدی پشتیبانی می‌شود (a[i]، نه a[i][j]).'],
    chainassign: ['Chained assignment (a = b = 0) is not supported: write two lines.', 'انتساب زنجیره‌ای (a = b = 0) پشتیبانی نمی‌شود: دو خط بنویس.'],
    tuplecount: ['{l} names on the left but {r} values on the right.', '{l} نام در سمت چپ ولی {r} مقدار در سمت راست است.'],
    tupleval: ['A tuple (a, b) is only allowed as x, y = y, x; it is not a value.', 'چندتایی (a, b) فقط به شکل x, y = y, x مجاز است و مقدار نیست.'],
    listuse: ['A list can only be assigned to a name: a = [1, 2, 3] or a = [0] * 8.', 'فهرست را فقط می‌شود به یک نام داد: a = [1, 2, 3] یا a = [0] * 8.'],
    listmul: ['Only [value] * n is supported (a list with one element repeated).', 'فقط [مقدار] * n پشتیبانی می‌شود (فهرستی با یک عنصر تکرارشده).'],
    listcomp: ['List comprehensions are not supported: use a for loop.', 'درک فهرستی (list comprehension) پشتیبانی نمی‌شود: از حلقهٔ for استفاده کن.'],
    emptylist: ['A list needs at least one element (its size is fixed): write [0] * n.', 'فهرست دست‌کم یک عنصر می‌خواهد (اندازه‌اش ثابت است): [0] * n بنویس.'],
    listsize: ['The size of [x] * n must be a constant number (a number, or a name assigned once to a number).', 'اندازهٔ [x] * n باید عدد ثابت باشد (عدد یا نامی که فقط یک‌بار عدد گرفته).'],
    arrsize2: ['The list "{name}" is created with different sizes in different places.', 'فهرست «{name}» در جاهای مختلف با اندازهٔ متفاوت ساخته شده.'],
    kindmix: ['"{name}" is used both as a list and as a single number.', '«{name}» هم به‌عنوان فهرست و هم به‌عنوان عدد تک استفاده شده.'],
    lenarg: ['len() needs the name of a list, like len(a).', 'len() نام یک فهرست می‌خواهد، مثل len(a).'],
    rangeuse: ['range() can only be used in "for i in range(...):".', 'range() فقط در «for i in range(...):» کاربرد دارد.'],
    rangeargs: ['range() takes 1, 2 or 3 arguments: range(stop), range(start, stop), range(start, stop, step).', 'range() یک تا سه آرگومان می‌گیرد: range(پایان)، range(شروع، پایان)، range(شروع، پایان، گام).'],
    rangestep: ['The step of range() must be a non-zero number written out, like 2 or -1.', 'گام range() باید عدد ناصفر نوشته‌شده باشد، مثل 2 یا -1.'],
    rangestep2: ['A step other than 1 and -1 needs a constant end (a number), and the end -1 only works with step -1.', 'گامِ غیر از ۱ و ‎-۱ پایان ثابت (عدد) می‌خواهد و پایان ‎-۱ فقط با گام ‎-۱ جور است.'],
    rangewrap: ['This range would run past 255 (or below 0) and wrap around: use a smaller end or step.', 'این range از ۲۵۵ می‌گذرد (یا زیر ۰ می‌رود) و دور می‌زند: پایان یا گام را کوچک‌تر کن.'],
    foriter: ['Only "for i in range(...)" is supported (no looping over a list).', 'فقط «for i in range(...)» پشتیبانی می‌شود (پیمایش مستقیم فهرست نه).'],
    loopelse: ['"else" after a loop is not supported.', '«else» بعد از حلقه پشتیبانی نمی‌شود.'],
    nesteddef: ['A function must be defined at the top level (not inside something else).', 'تابع را باید در سطح بالا تعریف کنی (نه داخل چیز دیگری).'],
    defparam: ['Default values, *args and **kwargs are not supported in a function definition.', 'مقدار پیش‌فرض و *args و **kwargs در تعریف تابع پشتیبانی نمی‌شود.'],
    toplevelret: ['"return" only makes sense inside a function.', '«return» فقط داخل تابع معنی دارد.'],
    chain: ['In a chained comparison (a < b < c) the middle must be a plain variable, number or list element.', 'در مقایسهٔ زنجیره‌ای (a < b < c) عنصر میانی باید متغیر، عدد یا عنصر فهرست ساده باشد.'],
    semicolon: ['";" is not used in Python: one statement per line.', '«;» در پایتون نیست: هر خط یک دستور.'],
    annot: ['Type annotations (x: int) are not supported.', 'نوع‌نویسی (x: int) پشتیبانی نمی‌شود.'],
    builtinvar: ['"{name}" is a built-in function: call it like {name}(...).', '«{name}» تابع داخلی است: به شکل {name}(...) صدایش بزن.'],
    notconst: ['This must be a constant: a number, or a name that is assigned once to a number (like N = 8).', 'اینجا باید ثابت باشد: عدد یا نامی که فقط یک‌بار عدد گرفته (مثل N = 8).'],
    undeclared: ['"{name}" is not defined (assign a value to it first).', '«{name}» تعریف نشده است (اول به آن مقدار بده).'],
    redeclared: ['"{name}" is defined twice.', '«{name}» دو بار تعریف شده است.']
  };
  function describe(e, lang) {
    var m = MSG[e.code]; if (!m) return CC.describe(e, lang);
    return m[lang === 'fa' ? 1 : 0].replace(/\{(\w+)\}/g, function (_, k) { return e.p[k] === undefined ? '' : e.p[k]; });
  }

  // Reference solutions of the six Machines tasks (the tests run them, and "load example" shows them)
  var REF_PY = {
    M1: 'n = read()\nsum = 0\nwhile n:\n    sum += n\n    n -= 1\nwrite(sum)\n',
    M2: 'a = read()\nb = read()\nwhile a != b:\n    if a > b:\n        a -= b\n    else:\n        b -= a\nwrite(a)\n',
    M3: 'x = read()\ncount = 0\nwhile x:\n    count += x & 1\n    x >>= 1\nwrite(count)\n',
    M4: 'n = read()\nbest = 0\nwhile n:\n    x = read()\n    if x > best:\n        best = x\n    n -= 1\nwrite(best)\n',
    M5: '# 8 x 8 -> 16 bits with shift-and-add (no 16-bit numbers, so the high byte is carried by hand)\nalo = read()\nb = read()\nahi = 0\nlo = 0\nhi = 0\nfor i in range(8):\n    if b & 1:\n        lo += alo\n        hi += ahi\n        if lo < alo:\n            hi += 1\n    ahi = (ahi << 1) | (alo >> 7)\n    alo <<= 1\n    b >>= 1\nwrite(lo)\nwrite(hi)\n',
    M6: '# MEM[0] is the count N, MEM[1..N] are the bytes (the machine tasks keep their data at 0x0100)\nn = MEM[0]\nsum = 0\nfor i in range(1, n + 1):\n    sum += MEM[i]\nwrite(sum)\n'
  };
  var SKELETON = '# Python for the AVR and ARM chips: read() gets the next input, write(x) sends an output.\nx = read()\nwrite(x)\n';

  return { compile: compile, describe: describe, REF_PY: REF_PY, SKELETON: SKELETON, _lex: lex, _parse: parse };
});
