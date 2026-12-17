/*
 * cc.js — v2.50/v2.51: a small C compiler for the AVR and ARM chips of the "Machines" lab. No DOM.
 *   Cc.compile(src, 'avr' | 'arm') -> { ok:true, asm, info } | { ok:false, errors:[{line, code, p}] }
 * The output is plain AVR assembly for avr.js, with the C line as a comment above each statement,
 * so a learner can see exactly how a C line turns into instructions.
 *
 * Language (a deliberately small subset):
 *   types       uint8_t, unsigned char, byte (all 8-bit unsigned), void;  `int main()` is accepted for main only
 *   data        global and local scalars, one-dimensional arrays (uint8_t a[8] = {1,2,3};), no pointers, no structs
 *   statements  = += -= *= /= %= &= |= ^= <<= >>=  ++ --   if/else  while  do/while  for  break  continue  return  { }
 *   expressions + - * / % & | ^ ~ ! << >> == != < <= > >= && || ?:  calls  a[i]   (C operator precedence)
 *   hardware    PINB (read the next input), PORTB (write an output), DDRB      #include is ignored, #define NAME const
 * DIFFERENCES FROM REAL C (also shown in the help): every value is 8-bit and unsigned and arithmetic wraps at 256
 * (there is no promotion to int); division by zero gives quotient 255 and remainder = dividend; functions cannot call
 * themselves (variables live at fixed places, there are no stack frames); MEM[i] is the machine tasks' data area at 0x0100.
 * Back-ends: parse + check are target independent; genAvr() and genArm() turn the checked program into assembly text.
 * ARM notes: the same C runs on both chips. PINB = `swi 2`, PORTB = `swi 1`; DDRB writes are ignored and PORTB/DDRB cannot be read back.
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory(isNode ? require('./avr.js') : root.Avr, isNode ? require('./arm.js') : root.Arm);
  if (isNode) module.exports = api; else root.Cc = api;
})(typeof self !== 'undefined' ? self : this, function (AVR, ARM) {
  'use strict';
  var REGS = ['r16', 'r17', 'r18', 'r19', 'r20', 'r21', 'r22', 'r23'];
  var DATA0 = 0x0200, DATA_MAX = 0x0600, MEM0 = 0x0100, MEM_SIZE = 256, INIT_MAX = 64;
  var IO = { PINB: { w: false }, PORTB: { w: true }, DDRB: { w: true } };
  var KW = { 'if': 1, 'else': 1, 'while': 1, 'for': 1, 'do': 1, 'break': 1, 'continue': 1, 'return': 1, 'void': 1, 'uint8_t': 1, 'byte': 1, 'unsigned': 1, 'char': 1, 'int': 1 };
  var ASSIGN = { '=': 1, '+=': 1, '-=': 1, '*=': 1, '/=': 1, '%=': 1, '&=': 1, '|=': 1, '^=': 1, '<<=': 1, '>>=': 1 };
  var PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '<=': 7, '>': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };

  function err(line, code, p) { return { line: line, code: code, p: p || {} }; }
  function fail(line, code, p) { throw { cc: err(line, code, p) }; }

  // ------------------------------------------------------------------ lexer (+ comments, #define, #include)
  function stripComments(src) {
    var out = '', i = 0, n = src.length, c, q;
    while (i < n) {
      c = src[i];
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        var j = src.indexOf('*/', i + 2); if (j < 0) fail(src.slice(0, i).split('\n').length, 'comment');
        out += src.slice(i, j + 2).replace(/[^\n]/g, ' '); i = j + 2; continue;
      }
      if (c === "'" || c === '"') { q = c; out += c; i++; while (i < n && src[i] !== q && src[i] !== '\n') { if (src[i] === '\\') { out += src[i++]; } out += src[i++]; } continue; }
      out += c; i++;
    }
    return out;
  }
  var TOKRE = /\s+|0[xX][0-9a-fA-F]+|0[bB][01]+|\d+|'(?:\\.|[^\\'\n])'|[A-Za-z_]\w*|<<=|>>=|<<|>>|<=|>=|==|!=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|[-+*\/%&|^~!<>=(){}\[\];,?:]/y;
  function charVal(s) {
    var b = s.slice(1, -1);
    if (b[0] === '\\') { var m = { n: 10, r: 13, t: 9, '0': 0, '\\': 92, "'": 39, '"': 34 }; return m[b[1]] === undefined ? b.charCodeAt(1) : m[b[1]]; }
    return b.charCodeAt(0);
  }
  function lexText(text, baseLine, macros, depth, toks) {
    var i = 0, line = baseLine, m;
    while (i < text.length) {
      TOKRE.lastIndex = i; m = TOKRE.exec(text);
      if (!m) fail(line, 'char', { c: text[i] });
      var s = m[0]; i += s.length;
      if (/^\s/.test(s)) { line += (s.match(/\n/g) || []).length; continue; }
      if (/^[A-Za-z_]/.test(s)) {
        var mac = macros[s];
        if (mac && mac.line < line) { if (depth > 6) fail(line, 'macro', { name: s }); mac.toks.forEach(function (t) { expandTok(t, line, macros, depth + 1, toks); }); continue; }
        toks.push({ t: KW[s] ? 'kw' : 'id', v: s, line: line }); continue;
      }
      if (/^'/.test(s)) { toks.push({ t: 'num', v: charVal(s), line: line }); continue; }
      if (/^\d/.test(s)) { toks.push({ t: 'num', v: /^0[bB]/.test(s) ? parseInt(s.slice(2), 2) : /^0[xX]/.test(s) ? parseInt(s.slice(2), 16) : parseInt(s, 10), line: line, lit: true }); continue; }
      toks.push({ t: 'op', v: s, line: line });
    }
  }
  function expandTok(t, line, macros, depth, toks) {
    if (t.t === 'id' && macros[t.v] && macros[t.v].line < line) { if (depth > 6) fail(line, 'macro', { name: t.v }); macros[t.v].toks.forEach(function (u) { expandTok(u, line, macros, depth + 1, toks); }); return; }
    toks.push({ t: t.t, v: t.v, line: line, lit: t.lit });
  }
  function lex(src) {
    var text = stripComments(src), lines = text.split('\n'), macros = {}, keep = [];
    lines.forEach(function (ln, ix) {
      var m = /^\s*#\s*(\w*)(.*)$/.exec(ln);
      if (!m) { keep.push(ln); return; }
      keep.push('');
      var d = m[1], rest = m[2];
      if (d === 'include' || d === 'pragma') return;
      if (d !== 'define') fail(ix + 1, 'directive', { d: '#' + d });
      var dm = /^\s+([A-Za-z_]\w*)(\(?)(.*)$/.exec(rest);
      if (!dm) fail(ix + 1, 'directive', { d: '#define' });
      if (dm[2] === '(') fail(ix + 1, 'macro', { name: dm[1] });
      var body = []; lexText(dm[3], ix + 1, {}, 0, body);
      macros[dm[1]] = { line: ix + 1, toks: body };
    });
    var toks = []; lexText(keep.join('\n'), 1, macros, 0, toks);
    toks.push({ t: 'eof', v: '', line: lines.length });
    return toks;
  }

  // ------------------------------------------------------------------ parser
  function parse(toks) {
    var p = 0;
    function peek(k) { return toks[Math.min(p + (k || 0), toks.length - 1)]; }
    function next() { return toks[p++]; }
    function isOp(v) { var t = peek(); return t.t === 'op' && t.v === v; }
    function isKw(v) { var t = peek(); return t.t === 'kw' && t.v === v; }
    function show(t) { return t.t === 'eof' ? 'end of file' : t.v; }
    function expect(v) {
      var t = peek();
      if (t.t === 'op' && ASSIGN[t.v] && v !== '=' && v !== ';') fail(t.line, 'assignexpr');
      if (t.t === 'op' && (t.v === '++' || t.v === '--')) fail(t.line, 'incdec');
      if (!(t.t === 'op' && t.v === v)) fail(t.line, 'syntax', { expected: v, found: show(t) });
      return next();
    }
    function ident() { var t = peek(); if (t.t !== 'id') fail(t.line, 'syntax', { expected: 'name', found: show(t) }); return next(); }
    function isTypeStart() { var t = peek(); return t.t === 'kw' && (t.v === 'uint8_t' || t.v === 'byte' || t.v === 'unsigned' || t.v === 'void' || t.v === 'int' || t.v === 'char'); }
    function parseType() {
      var t = next();
      if (t.v === 'uint8_t' || t.v === 'byte') return 'u8';
      if (t.v === 'unsigned') { if (isKw('char')) { next(); return 'u8'; } fail(t.line, 'type', { t: 'unsigned' }); }
      if (t.v === 'void') return 'void';
      if (t.v === 'int') return 'int';
      fail(t.line, 'type', { t: t.v });
    }

    // expressions ------------------------------------------------------
    function primary() {
      var t = peek();
      if (t.t === 'num') { next(); if (t.v > 255) fail(t.line, 'range', { v: t.v }); return { k: 'num', v: t.v, line: t.line }; }
      if (t.t === 'op' && t.v === '(') { next(); var e = ternary(); expect(')'); return e; }
      if (t.t === 'id') {
        next();
        if (isOp('(')) {
          next(); var args = [];
          if (!isOp(')')) { for (;;) { args.push(ternary()); if (isOp(',')) { next(); continue; } break; } }
          expect(')'); return { k: 'call', name: t.v, args: args, line: t.line };
        }
        if (isOp('[')) { next(); var ix = ternary(); expect(']'); return { k: 'idx', name: t.v, i: ix, line: t.line }; }
        return { k: 'var', name: t.v, line: t.line };
      }
      if (t.t === 'op' && (t.v === '++' || t.v === '--')) fail(t.line, 'incdec');
      fail(t.line, 'syntax', { expected: 'expression', found: show(t) });
    }
    function unary() {
      var t = peek();
      if (t.t === 'op' && (t.v === '-' || t.v === '~' || t.v === '!' || t.v === '+')) { next(); var e = unary(); return t.v === '+' ? e : { k: 'un', op: t.v, e: e, line: t.line }; }
      return primary();
    }
    function binary(minPrec) {
      var l = unary();
      for (;;) {
        var t = peek(), pr = t.t === 'op' ? PREC[t.v] : 0;
        if (!pr || pr < minPrec) return l;
        next(); var r = binary(pr + 1);
        l = (t.v === '&&' || t.v === '||') ? { k: 'logic', op: t.v, a: l, b: r, line: t.line } : { k: 'bin', op: t.v, a: l, b: r, line: t.line };
      }
    }
    function ternary() {
      var c = binary(1);
      if (isOp('?')) { var t = next(); var a = ternary(); expect(':'); var b = ternary(); return { k: 'cond', c: c, a: a, b: b, line: t.line }; }
      return c;
    }

    // statements -------------------------------------------------------
    function isLv(e) { return e.k === 'var' || e.k === 'idx'; }
    function simple() { // assignment | ++/-- | call, WITHOUT the final ';'
      var t = peek(), e;
      if (t.t === 'op' && (t.v === '++' || t.v === '--')) { next(); e = unary(); if (!isLv(e)) fail(t.line, 'lvalue'); return { k: 'incdec', op: t.v, lv: e, line: t.line }; }
      e = ternary(); t = peek();
      if (t.t === 'op' && ASSIGN[t.v]) { if (!isLv(e)) fail(t.line, 'lvalue'); next(); var r = ternary(); return { k: 'assign', op: t.v, lv: e, e: r, line: t.line }; }
      if (t.t === 'op' && (t.v === '++' || t.v === '--')) { if (!isLv(e)) fail(t.line, 'lvalue'); next(); return { k: 'incdec', op: t.v, lv: e, line: t.line }; }
      if (e.k === 'call') return { k: 'callst', call: e, line: e.line };
      fail(e.line || t.line, 'exprstmt');
    }
    function declarators(ty, line, scopeGlobal) {
      var out = [];
      for (;;) {
        var nm = ident(), d = { k: 'decl', ty: ty, name: nm.v, line: nm.line, size: 0, init: null, arr: false };
        if (isOp('[')) {
          next(); d.arr = true;
          if (!isOp(']')) { d.sizeE = ternary(); }
          expect(']');
        }
        if (isOp('=')) {
          next();
          if (d.arr) {
            expect('{'); d.init = [];
            if (!isOp('}')) { for (;;) { d.init.push(ternary()); if (isOp(',')) { next(); if (isOp('}')) break; continue; } break; } }
            expect('}');
          } else d.init = ternary();
        }
        out.push(d);
        if (isOp(',')) { next(); continue; }
        break;
      }
      return out;
    }
    function block() {
      var o = expect('{'), body = [];
      while (!isOp('}')) { if (peek().t === 'eof') fail(peek().line, 'syntax', { expected: '}', found: 'end of file' }); statement(body); }
      next(); return { k: 'block', body: body, line: o.line };
    }
    function statement(into) {
      var t = peek();
      if (t.t === 'op' && t.v === '{') { into.push(block()); return; }
      if (t.t === 'op' && t.v === ';') { next(); return; }
      if (isTypeStart()) {
        var ty = parseType(); if (ty !== 'u8') fail(t.line, 'type', { t: ty === 'int' ? 'int' : t.v });
        declarators(ty, t.line).forEach(function (d) { into.push(d); }); expect(';'); return;
      }
      if (t.t === 'kw') {
        if (t.v === 'if') { next(); expect('('); var c = ternary(); expect(')'); var th = single(); var el = null; if (isKw('else')) { next(); el = single(); } into.push({ k: 'if', c: c, then: th, els: el, line: t.line }); return; }
        if (t.v === 'while') { next(); expect('('); var c2 = ternary(); expect(')'); into.push({ k: 'while', c: c2, body: single(), line: t.line }); return; }
        if (t.v === 'do') { next(); var bd = single(); if (!isKw('while')) fail(peek().line, 'syntax', { expected: 'while', found: show(peek()) }); next(); expect('('); var c3 = ternary(); expect(')'); expect(';'); into.push({ k: 'dowhile', c: c3, body: bd, line: t.line }); return; }
        if (t.v === 'for') {
          next(); expect('(');
          var init = null, cond = null, step = null;
          if (!isOp(';')) {
            if (isTypeStart()) { var ty2 = parseType(); if (ty2 !== 'u8') fail(t.line, 'type', { t: 'int' }); init = { k: 'block', body: declarators(ty2, t.line), line: t.line, noscope: false }; } else init = simple();
          }
          expect(';');
          if (!isOp(';')) cond = ternary();
          expect(';');
          if (!isOp(')')) step = simple();
          expect(')');
          into.push({ k: 'for', init: init, cond: cond, step: step, body: single(), line: t.line }); return;
        }
        if (t.v === 'return') { next(); var re = null; if (!isOp(';')) re = ternary(); expect(';'); into.push({ k: 'ret', e: re, line: t.line }); return; }
        if (t.v === 'break' || t.v === 'continue') { next(); expect(';'); into.push({ k: t.v, line: t.line }); return; }
        fail(t.line, 'syntax', { expected: 'statement', found: t.v });
      }
      var s = simple(); expect(';'); into.push(s);
    }
    function single() { var a = []; statement(a); return a.length === 1 ? a[0] : { k: 'block', body: a, line: peek().line }; }

    // top level --------------------------------------------------------
    var items = [];
    while (peek().t !== 'eof') {
      var t0 = peek(), ty = parseType(), nm = ident();
      if (isOp('(')) {
        next(); var params = [];
        if (isKw('void') && peek(1).t === 'op' && peek(1).v === ')') next();
        else if (!isOp(')')) {
          for (;;) {
            var pt = peek(), pty = parseType(); if (pty !== 'u8') fail(pt.line, 'type', { t: pty === 'int' ? 'int' : 'void' });
            params.push({ name: ident().v, line: pt.line });
            if (isOp(',')) { next(); continue; } break;
          }
        }
        expect(')');
        if (ty === 'int' && nm.v !== 'main') fail(t0.line, 'type', { t: 'int' });
        var fn = { k: 'fn', name: nm.v, ret: ty, params: params, line: nm.line, body: null };
        if (isOp(';')) next(); else fn.body = block();
        items.push(fn);
      } else {
        if (ty !== 'u8') fail(t0.line, 'type', { t: ty === 'int' ? 'int' : 'void' });
        p--; // put the name back for declarators()
        declarators(ty, t0.line).forEach(function (d) { d.global = true; items.push(d); }); expect(';');
      }
    }
    return items;
  }

  // ------------------------------------------------------------------ check / fold / resolve
  function fold(op, a, b, line) {
    switch (op) {
      case '+': return (a + b) & 255; case '-': return (a - b) & 255; case '*': return (a * b) & 255;
      case '/': if (!b) fail(line, 'division0'); return Math.floor(a / b);
      case '%': if (!b) fail(line, 'division0'); return a % b;
      case '&': return a & b; case '|': return a | b; case '^': return a ^ b;
      case '<<': return b >= 8 ? 0 : (a << b) & 255; case '>>': return b >= 8 ? 0 : a >> b;
      case '==': return +(a === b); case '!=': return +(a !== b); case '<': return +(a < b); case '<=': return +(a <= b); case '>': return +(a > b); case '>=': return +(a >= b);
    }
  }
  function check(items, srcLines) {
    var fns = {}, globals = {}, allSyms = [], scopes = [], cur = null, depth = 0, loops = 0, symId = 0, order = [];
    var memSym = { name: 'MEM', kind: 'array', size: MEM_SIZE, addr: MEM0, fixed: true, id: -1, weight: 0 };
    globals.MEM = memSym;
    function lookup(name) { for (var i = scopes.length - 1; i >= 0; i--) if (scopes[i][name]) return scopes[i][name]; return globals[name] || null; }
    function declare(name, kind, size, line, fn) {
      if (IO[name] || name === 'MEM') fail(line, 'reserved', { name: name });
      var sc = scopes.length ? scopes[scopes.length - 1] : globals;
      if (sc[name] && sc[name] !== memSym) fail(line, 'redeclared', { name: name });
      var s = { name: name, kind: kind, size: size, fn: fn || null, id: symId++, weight: 1, line: line };
      sc[name] = s; allSyms.push(s); return s;
    }
    function use(s) { s.weight += Math.pow(10, Math.min(depth, 3)); }
    function pure(e) { switch (e.k) { case 'call': return false; case 'num': case 'var': return true; case 'idx': return pure(e.i); case 'un': return pure(e.e); case 'bin': case 'logic': return pure(e.a) && pure(e.b); case 'cond': return pure(e.c) && pure(e.a) && pure(e.b); } return true; }

    // pass 0: function table
    items.forEach(function (it) {
      if (it.k !== 'fn') return;
      var old = fns[it.name];
      if (old) {
        if (old.params.length !== it.params.length || old.ret !== it.ret) fail(it.line, 'redeclared', { name: it.name });
        if (old.body && it.body) fail(it.line, 'redeclared', { name: it.name });
        if (it.body) { old.body = it.body; old.params = it.params; old.line = it.line; }
      } else { it.calls = {}; fns[it.name] = it; }
    });
    function expr(e, needValue) {
      switch (e.k) {
        case 'num': return e;
        case 'var':
          if (IO[e.name] && !lookup(e.name)) { e.io = e.name; return e; }
          var s = lookup(e.name); if (!s) fail(e.line, 'undeclared', { name: e.name });
          if (s.kind === 'array') fail(e.line, 'arrayuse', { name: e.name });
          e.sym = s; use(s); return e;
        case 'idx':
          var a = lookup(e.name); if (!a) fail(e.line, 'undeclared', { name: e.name });
          if (a.kind !== 'array') fail(e.line, 'scalaridx', { name: e.name });
          e.sym = a; e.i = expr(e.i, true);
          if (e.i.k === 'num' && e.i.v >= a.size) fail(e.line, 'bounds', { name: e.name, i: e.i.v, size: a.size });
          use(a); return e;
        case 'call':
          var f = fns[e.name]; if (!f) fail(e.line, 'undeclared', { name: e.name });
          if (f.name === 'main') fail(e.line, 'callmain');
          if (e.args.length !== f.params.length) fail(e.line, 'args', { name: e.name, want: f.params.length, got: e.args.length });
          if (needValue && f.ret === 'void') fail(e.line, 'void', { name: e.name });
          e.args = e.args.map(function (x) { return expr(x, true); }); e.fn = f; if (cur) cur.calls[f.name] = e.line; return e;
        case 'un':
          e.e = expr(e.e, true);
          if (e.e.k === 'num') return { k: 'num', v: e.op === '-' ? (256 - e.e.v) & 255 : e.op === '~' ? e.e.v ^ 255 : +(e.e.v === 0), line: e.line };
          return e;
        case 'bin':
          e.a = expr(e.a, true); e.b = expr(e.b, true);
          if (e.a.k === 'num' && e.b.k === 'num') return { k: 'num', v: fold(e.op, e.a.v, e.b.v, e.line), line: e.line };
          if ((e.op === '/' || e.op === '%') && e.b.k === 'num' && e.b.v === 0) fail(e.line, 'division0');
          return e;
        case 'logic':
          e.a = expr(e.a, true); e.b = expr(e.b, true);
          if (e.a.k === 'num' && e.b.k === 'num') return { k: 'num', v: (e.op === '&&' ? (e.a.v && e.b.v) : (e.a.v || e.b.v)) ? 1 : 0, line: e.line };
          return e;
        case 'cond':
          e.c = expr(e.c, true); e.a = expr(e.a, true); e.b = expr(e.b, true);
          if (e.c.k === 'num') return e.c.v ? e.a : e.b;
          return e;
      }
      return e;
    }
    function lvalue(e) {
      if (e.k === 'var') {
        if (IO[e.name] && !lookup(e.name)) { if (!IO[e.name].w) fail(e.line, 'readonly', { name: e.name }); e.io = e.name; return e; }
        var s = lookup(e.name); if (!s) fail(e.line, 'undeclared', { name: e.name });
        if (s.kind === 'array') fail(e.line, 'arrayuse', { name: e.name });
        e.sym = s; use(s); return e;
      }
      return expr(e, true);
    }
    function stmts(list) { list.forEach(stmt); }
    function scoped(fnc) { scopes.push({}); fnc(); scopes.pop(); }
    function stmt(s) {
      switch (s.k) {
        case 'decl': return decl(s);
        case 'block': return scoped(function () { stmts(s.body); });
        case 'assign':
          s.lv = lvalue(s.lv); s.e = expr(s.e, true);
          if (s.lv.k === 'idx' && s.op !== '=' && !pure(s.lv.i)) fail(s.line, 'complexidx');
          return;
        case 'incdec':
          s.lv = lvalue(s.lv); if (s.lv.k === 'idx' && !pure(s.lv.i)) fail(s.line, 'complexidx'); return;
        case 'callst': s.call = expr(s.call, false); return;
        case 'if': s.c = expr(s.c, true); scoped(function () { stmt(s.then); }); if (s.els) scoped(function () { stmt(s.els); }); return;
        case 'while': depth++; loops++; s.c = expr(s.c, true); scoped(function () { stmt(s.body); }); loops--; depth--; return;
        case 'dowhile': depth++; loops++; scoped(function () { stmt(s.body); }); loops--; s.c = expr(s.c, true); depth--; return;
        case 'for':
          scopes.push({});
          if (s.init) { if (s.init.k === 'block') s.init.body.forEach(stmt); else stmt(s.init); }
          depth++; loops++;
          if (s.cond) s.cond = expr(s.cond, true);
          if (s.step) stmt(s.step);
          scoped(function () { stmt(s.body); });
          loops--; depth--; scopes.pop(); return;
        case 'ret':
          if (s.e) { if (cur.ret === 'void' && cur.name !== 'main') fail(s.line, 'retvoid', { name: cur.name }); s.e = expr(s.e, true); }
          else if (cur.ret !== 'void' && cur.name !== 'main') fail(s.line, 'retval', { name: cur.name });
          return;
        case 'break': case 'continue': if (!loops) fail(s.line, 'breakout', { w: s.k }); return;
      }
    }
    function constOf(e, line) { e = expr(e, true); if (e.k !== 'num') fail(line, 'notconst'); return e.v; }
    function decl(d) {
      if (d.arr) {
        var size = d.sizeE ? constOf(d.sizeE, d.line) : (d.init ? d.init.length : 0);
        if (size < 1 || size > 255) fail(d.line, 'arrsize', { n: size });
        if (d.init) {
          if (d.init.length > size) fail(d.line, 'arrinit', { name: d.name, n: size });
          if (size > INIT_MAX) fail(d.line, 'arrinitbig', { name: d.name, max: INIT_MAX });
          d.init = d.init.map(function (x) { return constOf(x, d.line); });
        }
        d.sym = declare(d.name, 'array', size, d.line, cur);
      } else {
        d.sym = declare(d.name, 'scalar', 1, d.line, cur);
        if (d.init) { d.init = expr(d.init, true); if (d.global && d.init.k !== 'num') fail(d.line, 'notconst'); use(d.sym); }
      }
      d.sym.decl = d; order.push(d.sym);
    }
    items.forEach(function (it) {
      if (it.k === 'decl') { decl(it); return; }
      var f = fns[it.name]; if (it.body !== f.body || !f.body || f.done) return;
      f.done = true; cur = f; scopes = [{}]; depth = 0; loops = 0;
      f.psyms = f.params.map(function (pr) { var s = declare(pr.name, 'scalar', 1, pr.line, f); use(s); return s; });
      scopes.push({}); stmts(f.body.body); scopes = []; cur = null;
    });
    if (!fns.main || !fns.main.body) fail(1, 'nomain');
    if (fns.main.params.length) fail(fns.main.line, 'badmain');
    Object.keys(fns).forEach(function (n) { if (!fns[n].body && n !== 'main') { var any = false; Object.keys(fns).forEach(function (m) { if (fns[m].calls && fns[m].calls[n]) any = true; }); if (any) fail(fns[n].line, 'undefined', { name: n }); } });
    // recursion = a cycle in the call graph
    var state = {};
    function dfs(n, path) {
      if (state[n] === 2) return;
      if (state[n] === 1) { var prev = fns[path[path.length - 1]]; fail((prev.calls && prev.calls[n]) || fns[n].line, 'recursion', { name: n }); }
      state[n] = 1; path.push(n); Object.keys(fns[n].calls || {}).forEach(function (m) { if (fns[m]) dfs(m, path); }); path.pop(); state[n] = 2;
    }
    Object.keys(fns).forEach(function (n) { if (fns[n].body) dfs(n, []); });
    return { fns: fns, syms: allSyms, order: order, globals: items.filter(function (i) { return i.k === 'decl'; }), memSym: memSym };
  }

  // ------------------------------------------------------------------ AVR back-end
  function genAvr(P, srcLines, longMode) {
    var out = [], lab = 0, loopStack = [], helpers = {}, curFn = null;
    function ins(s) { out.push('  ' + s); }
    function lbl(n) { out.push(n + ':'); }
    function newL(tag) { return '__' + (tag || 'L') + (lab++); }
    function note(line) { var t = (srcLines[line - 1] || '').trim(); if (t) out.push('  ; ' + line + ': ' + t); }
    function jump(l) { ins((longMode ? 'jmp ' : 'rjmp ') + l); }
    var INV = { breq: 'brne', brne: 'breq', brlo: 'brsh', brsh: 'brlo' };
    function br(mn, l) { if (longMode) { var sk = newL('s'); ins(INV[mn] + ' ' + sk); ins('jmp ' + l); lbl(sk); } else ins(mn + ' ' + l); }
    function callL(l) { ins((longMode ? 'call ' : 'rcall ') + l); }
    function hx(n) { return '0x' + n.toString(16).toUpperCase(); }

    // ---- storage allocation: the busiest scalars get r16..r23, everything else lives in SRAM
    var scal = P.syms.filter(function (s) { return s.kind === 'scalar'; }).sort(function (a, b) { return b.weight - a.weight || a.id - b.id; });
    scal.forEach(function (s, i) { if (i < REGS.length) s.reg = REGS[i]; });
    var ptr = DATA0;
    P.syms.slice().sort(function (a, b) { return a.id - b.id; }).forEach(function (s) {
      if (s.fixed || s.reg) return;
      s.addr = ptr; ptr += s.size;
    });
    if (ptr > DATA_MAX) fail(1, 'ram', { bytes: ptr - DATA0, max: DATA_MAX - DATA0 });

    // ---- operand classes
    function cls(e) {
      if (e.k === 'num') return 'const';
      if (e.k === 'var') { if (e.io) return 'mem'; return e.sym.reg ? 'reg' : 'mem'; }
      if (e.k === 'idx' && e.i.k === 'num') return 'mem';
      return 'complex';
    }
    function addrOf(e) { if (e.k === 'idx') return e.sym.addr + e.i.v; return e.sym.addr; }
    function loadInto(r, e) {
      if (e.k === 'num') { ins('ldi ' + r + ', ' + e.v); return; }
      if (e.k === 'var' && e.io) { ins('in ' + r + ', ' + e.io); return; }
      if (e.k === 'var' && e.sym.reg) { if (e.sym.reg !== r) ins('mov ' + r + ', ' + e.sym.reg); return; }
      ins('lds ' + r + ', ' + hx(addrOf(e)));
    }
    function regOf(e) { return (e.k === 'var' && !e.io && e.sym.reg) || null; }
    function to24(e) { if (cls(e) !== 'complex') loadInto('r24', e); else gen(e); }
    function formZ(arr, ie) { // Z = &arr[ie]; clobbers r24, r25, r30, r31
      var rg = regOf(ie);
      if (!rg) to24(ie);
      ins('ldi r30, ' + (arr.addr & 255)); ins('ldi r31, ' + (arr.addr >> 8)); ins('clr r25');
      ins('add r30, ' + (rg || 'r24')); ins('adc r31, r25');
    }
    function storeR24(lv) { // r24 -> lvalue (index of an array lvalue must be a constant or be handled by caller)
      if (lv.k === 'var' && lv.io) { ins('out ' + lv.io + ', r24'); return; }
      if (lv.k === 'var' && lv.sym.reg) { ins('mov ' + lv.sym.reg + ', r24'); return; }
      ins('sts ' + hx(addrOf(lv)) + ', r24');
    }

    // ---- expressions: value ends up in r24
    function prep(a, b) { // left in r24; returns {rb} or {k}
      if (b.k === 'num') { to24(a); return { k: b.v }; }
      var c = cls(b);
      if (c === 'reg') { to24(a); return { rb: b.sym.reg }; }
      if (c === 'mem') { to24(a); loadInto('r25', b); return { rb: 'r25' }; }
      to24(a); ins('push r24'); gen(b); ins('mov r25, r24'); ins('pop r24'); return { rb: 'r25' };
    }
    function shiftBy(op, k) { if (k >= 8) { ins('ldi r24, 0'); return; } for (var i = 0; i < k; i++) ins(op === '<<' ? 'lsl r24' : 'lsr r24'); }
    function gen(e) {
      switch (e.k) {
        case 'num': case 'var': loadInto('r24', e); return;
        case 'idx':
          if (e.i.k === 'num') { loadInto('r24', e); return; }
          formZ(e.sym, e.i); ins('ld r24, Z'); return;
        case 'call': genCall(e); return;
        case 'un':
          if (e.op === '!') return genBool(e);
          gen(e.e); ins(e.op === '-' ? 'neg r24' : 'com r24'); return;
        case 'logic': return genBool(e);
        case 'cond': { var le = newL('e'), lend = newL('x'); genJump(e.c, le, false); gen(e.a); jump(lend); lbl(le); gen(e.b); lbl(lend); return; }
        case 'bin': {
          var op = e.op;
          if (op === '==' || op === '!=' || op === '<' || op === '<=' || op === '>' || op === '>=') return genBool(e);
          var P2 = prep(e.a, e.b), k = P2.k, rb = P2.rb;
          switch (op) {
            case '+': if (k !== undefined) ins('subi r24, ' + ((256 - k) & 255)); else ins('add r24, ' + rb); return;
            case '-': if (k !== undefined) ins('subi r24, ' + k); else ins('sub r24, ' + rb); return;
            case '&': if (k !== undefined) ins('andi r24, ' + k); else ins('and r24, ' + rb); return;
            case '|': if (k !== undefined) ins('ori r24, ' + k); else ins('or r24, ' + rb); return;
            case '^': if (k !== undefined) { ins('ldi r25, ' + k); rb = 'r25'; } ins('eor r24, ' + rb); return;
            case '*': if (k !== undefined) { ins('ldi r25, ' + k); rb = 'r25'; } ins('mul r24, ' + rb); ins('mov r24, r0'); return;
            case '/': case '%':
              if (k !== undefined) ins('ldi r25, ' + k); else if (rb !== 'r25') ins('mov r25, ' + rb);
              helpers.div = 1; callL('__divmod8'); if (op === '%') ins('mov r24, r25'); return;
            case '<<': case '>>':
              if (k !== undefined) { shiftBy(op, k); return; }
              if (rb !== 'r25') ins('mov r25, ' + rb);
              helpers[op === '<<' ? 'shl' : 'shr'] = 1; callL(op === '<<' ? '__shl8' : '__shr8'); return;
          }
        }
      }
      fail(e.line || 0, 'internal', { why: 'gen ' + e.k });
    }
    function genBool(e) { var lf = newL('f'), lend = newL('x'); genJump(e, lf, false); ins('ldi r24, 1'); jump(lend); lbl(lf); ins('ldi r24, 0'); lbl(lend); }

    // jump to `target` when the truth value of e equals jumpIf, otherwise fall through
    function genJump(e, target, jumpIf) {
      if (e.k === 'num') { if ((e.v !== 0) === jumpIf) jump(target); return; }
      if (e.k === 'un' && e.op === '!') { genJump(e.e, target, !jumpIf); return; }
      if (e.k === 'logic') {
        if ((e.op === '&&') === !jumpIf) { genJump(e.a, target, jumpIf); genJump(e.b, target, jumpIf); }
        else { var skip = newL('k'); genJump(e.a, skip, !jumpIf); genJump(e.b, target, jumpIf); lbl(skip); }
        return;
      }
      if (e.k === 'bin' && (e.op === '==' || e.op === '!=' || e.op === '<' || e.op === '<=' || e.op === '>' || e.op === '>=')) { genCmp(e, target, jumpIf); return; }
      var r = regOf(e);
      if (r) ins('tst ' + r); else { to24(e); ins('tst r24'); }
      br(jumpIf ? 'brne' : 'breq', target);
    }
    function genCmp(e, target, jumpIf) {
      var op = e.op, a = e.a, b = e.b, ra, rb, k, cond, swap = false;
      if (b.k === 'num') {
        k = b.v;
        if (op === '>' ) { if (k === 255) { if (!jumpIf) jump(target); return; } k++; op = '>='; }
        else if (op === '<=') { if (k === 255) { if (jumpIf) jump(target); return; } k++; op = '<'; }
        ra = regOf(a); if (!ra) { to24(a); ra = 'r24'; }
        ins('cpi ' + ra + ', ' + k);
      } else {
        var rA = regOf(a), rB = regOf(b);
        if (rA && rB) { ra = rA; rb = rB; }
        else { var P2 = prep(a, b); ra = 'r24'; rb = P2.rb; }
        if (op === '>' || op === '<=') { swap = true; op = op === '>' ? '<' : '>='; }
        ins(swap ? 'cp ' + rb + ', ' + ra : 'cp ' + ra + ', ' + rb);
      }
      cond = op === '==' ? 'breq' : op === '!=' ? 'brne' : op === '<' ? 'brlo' : 'brsh';
      br(jumpIf ? cond : INV[cond], target);
    }

    // ---- calls: arguments go straight into the callee's own (static) parameter variables
    function genCall(e) {
      var f = e.fn, ps = f.psyms, anyComplex = e.args.some(function (x) { return !pureNoCall(x); });
      function putParam(s) { if (s.reg) { if (s.reg !== 'r24') ins('mov ' + s.reg + ', r24'); } else ins('sts ' + hx(s.addr) + ', r24'); }
      if (anyComplex) {
        e.args.forEach(function (x) { to24(x); ins('push r24'); });
        for (var i = e.args.length - 1; i >= 0; i--) { ins('pop r24'); putParam(ps[i]); }
      } else {
        e.args.forEach(function (x, i) { var s = ps[i]; if (s.reg && x.k === 'num') ins('ldi ' + s.reg + ', ' + x.v); else if (s.reg && regOf(x)) { if (regOf(x) !== s.reg) ins('mov ' + s.reg + ', ' + regOf(x)); } else { to24(x); putParam(s); } });
      }
      callL('fn_' + f.name);
    }
    function pureNoCall(e) { switch (e.k) { case 'call': return false; case 'idx': return pureNoCall(e.i); case 'un': return pureNoCall(e.e); case 'bin': case 'logic': return pureNoCall(e.a) && pureNoCall(e.b); case 'cond': return pureNoCall(e.c) && pureNoCall(e.a) && pureNoCall(e.b); } return true; }

    // ---- statements
    function assignTo(lv, rhs) { // lv = rhs   (rhs already resolved)
      if (lv.k === 'idx' && lv.i.k !== 'num') {
        var c = cls(rhs), rg = regOf(rhs);
        if (c === 'complex') { gen(rhs); ins('push r24'); formZ(lv.sym, lv.i); ins('pop r24'); ins('st Z, r24'); return; }
        formZ(lv.sym, lv.i); if (rg) ins('st Z, ' + rg); else { loadInto('r24', rhs); ins('st Z, r24'); } return;
      }
      var dreg = lv.k === 'var' && !lv.io && lv.sym.reg;
      if (dreg) { if (cls(rhs) !== 'complex') loadInto(dreg, rhs); else { gen(rhs); ins('mov ' + dreg + ', r24'); } return; }
      if (lv.k === 'var' && lv.io && regOf(rhs)) { ins('out ' + lv.io + ', ' + regOf(rhs)); return; }
      to24(rhs); storeR24(lv);
    }
    function stmt(s) {
      switch (s.k) {
        case 'decl': {
          var sy = s.sym;
          if (sy.kind === 'array') {
            if (s.init) { note(s.line); for (var i = 0; i < sy.size; i++) { var v = i < s.init.length ? s.init[i] : 0; ins('ldi r24, ' + v); ins('sts ' + hx(sy.addr + i) + ', r24'); } }
          } else if (s.init) { note(s.line); assignTo({ k: 'var', sym: sy }, s.init); }
          else if (s.global && sy.reg) ins('clr ' + sy.reg);
          return;
        }
        case 'block': s.body.forEach(stmt); return;
        case 'assign': {
          note(s.line);
          if (s.op === '=') { assignTo(s.lv, s.e); return; }
          var bop = s.op.slice(0, -1), lv = s.lv, dreg = lv.k === 'var' && !lv.io && lv.sym.reg, cr = cls(s.e);
          if (dreg && (bop === '+' || bop === '-' || bop === '&' || bop === '|' || bop === '^') && (cr === 'const' || cr === 'reg' || cr === 'mem')) {
            var rhs = s.e;
            if (rhs.k === 'num') {
              if (bop === '+') ins('subi ' + dreg + ', ' + ((256 - rhs.v) & 255)); else if (bop === '-') ins('subi ' + dreg + ', ' + rhs.v);
              else if (bop === '&') ins('andi ' + dreg + ', ' + rhs.v); else if (bop === '|') ins('ori ' + dreg + ', ' + rhs.v);
              else { ins('ldi r25, ' + rhs.v); ins('eor ' + dreg + ', r25'); }
            } else {
              var rr = regOf(rhs); if (!rr) { loadInto('r25', rhs); rr = 'r25'; }
              ins({ '+': 'add', '-': 'sub', '&': 'and', '|': 'or', '^': 'eor' }[bop] + ' ' + dreg + ', ' + rr);
            }
            return;
          }
          assignTo(lv, { k: 'bin', op: bop, a: lv, b: s.e, line: s.line }); return;
        }
        case 'incdec': {
          note(s.line); var l2 = s.lv, r2 = l2.k === 'var' && !l2.io && l2.sym.reg;
          if (r2) { ins((s.op === '++' ? 'inc ' : 'dec ') + r2); return; }
          assignTo(l2, { k: 'bin', op: s.op === '++' ? '+' : '-', a: l2, b: { k: 'num', v: 1 }, line: s.line }); return;
        }
        case 'callst': note(s.line); genCall(s.call); return;
        case 'if': {
          note(s.line); var lel = newL('e'), lend = newL('x');
          genJump(s.c, lel, false); stmt(s.then);
          if (s.els) { jump(lend); lbl(lel); stmt(s.els); lbl(lend); } else lbl(lel);
          return;
        }
        case 'while': case 'for': case 'dowhile': {
          note(s.line);
          var lb = newL('b'), lc = newL('c'), ls = newL('s'), le = newL('x');
          if (s.k === 'for' && s.init) stmt(s.init);
          var cond = s.k === 'for' ? s.cond : s.c, always = !cond || (cond.k === 'num' && cond.v !== 0);
          if (s.k !== 'dowhile' && !always) jump(lc);
          lbl(lb); loopStack.push({ brk: le, cont: s.k === 'for' ? ls : lc });
          stmt(s.body); loopStack.pop();
          if (s.k === 'for') { lbl(ls); if (s.step) stmt(s.step); }
          lbl(lc);
          if (always) jump(lb); else genJump(cond, lb, true);
          lbl(le); return;
        }
        case 'ret': note(s.line); if (s.e) to24(s.e); jump(curFn.endL); return;
        case 'break': note(s.line); jump(loopStack[loopStack.length - 1].brk); return;
        case 'continue': note(s.line); jump(loopStack[loopStack.length - 1].cont); return;
      }
      fail(s.line || 0, 'internal', { why: 'stmt ' + s.k });
    }

    // ---- program layout: startup (globals) + main + the other functions + helpers
    var main = P.fns.main;
    P.fns.main.endL = '__end';
    Object.keys(P.fns).forEach(function (n) { P.fns[n].endL = n === 'main' ? '__end' : '__ret_' + n; });
    out.push('; generated by the CPU Forge C compiler (AVR)'); out.push('main:');
    P.globals.forEach(function (d) { curFn = main; stmt(d); });
    curFn = main; main.body.body.forEach(stmt); lbl('__end'); ins('sleep');
    Object.keys(P.fns).forEach(function (n) {
      var f = P.fns[n]; if (n === 'main' || !f.body) return;
      out.push(''); out.push('; ' + (f.ret === 'void' ? 'void ' : 'uint8_t ') + n + '(' + f.params.map(function (x) { return x.name; }).join(', ') + ')');
      lbl('fn_' + n); curFn = f; f.body.body.forEach(stmt); lbl(f.endL); ins('ret');
    });
    if (helpers.div) { ['', '; r24 / r25 -> quotient in r24, remainder in r25', '__divmod8:', '  clr r0', '  ldi r26, 8', '__dm1:', '  lsl r24', '  rol r0', '  brcs __dm2', '  cp r0, r25', '  brlo __dm3', '__dm2:', '  sub r0, r25', '  inc r24', '__dm3:', '  dec r26', '  brne __dm1', '  mov r25, r0', '  ret'].forEach(function (l) { out.push(l); }); }
    if (helpers.shl) { ['', '; r24 <<= r25', '__shl8:', '  tst r25', '  breq __sl2', '__sl1:', '  lsl r24', '  dec r25', '  brne __sl1', '__sl2:', '  ret'].forEach(function (l) { out.push(l); }); }
    if (helpers.shr) { ['', '; r24 >>= r25', '__shr8:', '  tst r25', '  breq __sr2', '__sr1:', '  lsr r24', '  dec r25', '  brne __sr1', '__sr2:', '  ret'].forEach(function (l) { out.push(l); }); }

    // peephole: a jump to the very next label is not needed
    var res = [];
    for (var i = 0; i < out.length; i++) {
      var m = /^  (?:rjmp|jmp) (\S+)$/.exec(out[i]);
      if (m) {
        var j = i + 1, dead = false;
        while (j < out.length && (/^\s*;/.test(out[j]) || /^\S+:$/.test(out[j]))) { if (out[j] === m[1] + ':') { dead = true; break; } j++; }
        if (dead) continue;
      }
      res.push(out[i]);
    }
    return { asm: res.join('\n') + '\n', vars: P.syms.slice().sort(function (a, b) { return a.id - b.id; }).map(function (s) { return { name: s.name, fn: s.fn ? s.fn.name : null, kind: s.kind, size: s.size, where: s.reg || hx(s.addr) }; }), helpers: Object.keys(helpers) };
  }


  // ------------------------------------------------------------------ ARM back-end
  // values live in r0 (accumulator), r1 (second operand), r2/r3 (scratch); variables in r4..r10 or RAM; r11 = data base (0x4000)
  var AREGS = ['r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10'], ABASE = 0x4000, ADATA0 = 0x100, ADATA_MAX = 0x500;
  function genArm(P, srcLines) {
    var out = [], lab = 0, loopStack = [], helpers = {}, curFn = null;
    function ins(s) { out.push('  ' + s); }
    function lbl(n) { out.push(n + ':'); }
    function newL(tag) { return '__' + (tag || 'L') + (lab++); }
    function note(line) { var t = (srcLines[line - 1] || '').trim(); if (t) out.push('  @ ' + line + ': ' + t); }
    function jump(l) { ins('b ' + l); }
    var INVC = { eq: 'ne', ne: 'eq', lo: 'hs', hs: 'lo', hi: 'ls', ls: 'hi' };
    function hx(n) { return '0x' + n.toString(16).toUpperCase(); }

    var scal = P.syms.filter(function (s) { return s.kind === 'scalar'; }).sort(function (a, b) { return b.weight - a.weight || a.id - b.id; });
    scal.forEach(function (s, i) { if (i < AREGS.length) s.reg = AREGS[i]; });
    var ptr = ADATA0;
    P.syms.slice().sort(function (a, b) { return a.id - b.id; }).forEach(function (s) { if (s.fixed || s.reg) return; s.off = ptr; ptr += s.size; });
    P.memSym.off = 0;
    if (ptr > ADATA_MAX) fail(1, 'ram', { bytes: ptr - ADATA0, max: ADATA_MAX - ADATA0 });
    function offOf(e) { return (e.k === 'idx' ? e.sym.off + e.i.v : e.sym.off); }

    function ioCheck(e) { if (e.io !== 'PINB') fail(e.line || 0, 'armio', { name: e.io }); }
    function cls(e) {
      if (e.k === 'num') return 'const';
      if (e.k === 'var') { if (e.io) return 'complex'; return e.sym.reg ? 'reg' : 'mem'; }
      if (e.k === 'idx' && e.i.k === 'num') return 'mem';
      return 'complex';
    }
    function regOf(e) { return (e.k === 'var' && !e.io && e.sym.reg) || null; }
    function loadInto(r, e) {
      if (e.k === 'num') { ins('mov ' + r + ', #' + e.v); return; }
      if (e.k === 'var' && e.io) { ioCheck(e); ins('swi 2'); ins('and r0, r0, #255'); if (r !== 'r0') ins('mov ' + r + ', r0'); return; }
      if (e.k === 'var' && e.sym.reg) { if (e.sym.reg !== r) ins('mov ' + r + ', ' + e.sym.reg); return; }
      ins('ldrb ' + r + ', [r11, #' + offOf(e) + ']');
    }
    function to0(e) { if (cls(e) !== 'complex') loadInto('r0', e); else gen(e); }
    function formAddr(ie) { // r2 = r11 + index   (the array's own offset goes into the ldrb/strb immediate)
      var rg = regOf(ie); if (!rg) to0(ie);
      ins('add r2, r11, ' + (rg || 'r0'));
    }
    function mask() { ins('and r0, r0, #255'); }
    function prep(a, b) {
      if (b.k === 'num') { to0(a); return { k: b.v }; }
      var c = cls(b);
      if (c === 'reg') { to0(a); return { rb: b.sym.reg }; }
      if (c === 'mem') { to0(a); loadInto('r1', b); return { rb: 'r1' }; }
      to0(a); ins('push {r0}'); gen(b); ins('mov r1, r0'); ins('pop {r0}'); return { rb: 'r1' };
    }
    function gen(e) {
      switch (e.k) {
        case 'num': case 'var': loadInto('r0', e); return;
        case 'idx':
          if (e.i.k === 'num') { loadInto('r0', e); return; }
          formAddr(e.i); ins('ldrb r0, [r2, #' + e.sym.off + ']'); return;
        case 'call': genCall(e); return;
        case 'un':
          if (e.op === '!') return genBool(e);
          gen(e.e); if (e.op === '-') { ins('rsb r0, r0, #0'); mask(); } else ins('eor r0, r0, #255'); return;
        case 'logic': return genBool(e);
        case 'cond': { var le = newL('e'), lend = newL('x'); genJump(e.c, le, false); gen(e.a); jump(lend); lbl(le); gen(e.b); lbl(lend); return; }
        case 'bin': {
          var op = e.op;
          if (op === '==' || op === '!=' || op === '<' || op === '<=' || op === '>' || op === '>=') return genCmpValue(e);
          var P2 = prep(e.a, e.b), k = P2.k, rb = P2.rb, src = k !== undefined ? '#' + k : rb;
          switch (op) {
            case '+': ins('add r0, r0, ' + src); mask(); return;
            case '-': ins('sub r0, r0, ' + src); mask(); return;
            case '&': ins('and r0, r0, ' + src); return;
            case '|': ins('orr r0, r0, ' + src); return;
            case '^': ins('eor r0, r0, ' + src); return;
            case '*': if (k !== undefined) { ins('mov r1, #' + k); rb = 'r1'; } ins('mul r0, ' + rb + ', r0'); mask(); return;
            case '/': case '%':
              if (k !== undefined) ins('mov r1, #' + k); else if (rb !== 'r1') ins('mov r1, ' + rb);
              helpers.div = 1; ins('bl __divmod'); if (op === '%') ins('mov r0, r1'); return;
            case '<<': if (k !== undefined) { if (k >= 8) ins('mov r0, #0'); else { if (k) ins('mov r0, r0, lsl #' + k); mask(); } } else { ins('mov r0, r0, lsl ' + rb); mask(); } return;
            case '>>': if (k !== undefined) { if (k >= 8) ins('mov r0, #0'); else if (k) ins('mov r0, r0, lsr #' + k); } else ins('mov r0, r0, lsr ' + rb); return;
          }
        }
      }
      fail(e.line || 0, 'internal', { why: 'gen ' + e.k });
    }
    var CC = { '==': 'eq', '!=': 'ne', '<': 'lo', '>=': 'hs', '>': 'hi', '<=': 'ls' };
    function emitCmp(e) { // flags for  a ? b
      var a = e.a, b = e.b, ra;
      if (b.k === 'num') { ra = regOf(a); if (!ra) { to0(a); ra = 'r0'; } ins('cmp ' + ra + ', #' + b.v); return; }
      var rA = regOf(a), rB = regOf(b);
      if (rA && rB) { ins('cmp ' + rA + ', ' + rB); return; }
      var P2 = prep(a, b); ins('cmp r0, ' + P2.rb);
    }
    function genCmpValue(e) { emitCmp(e); ins('mov r0, #0'); ins('mov' + CC[e.op] + ' r0, #1'); }
    function genBool(e) { var lf = newL('f'), lend = newL('x'); genJump(e, lf, false); ins('mov r0, #1'); jump(lend); lbl(lf); ins('mov r0, #0'); lbl(lend); }
    function genJump(e, target, jumpIf) {
      if (e.k === 'num') { if ((e.v !== 0) === jumpIf) jump(target); return; }
      if (e.k === 'un' && e.op === '!') { genJump(e.e, target, !jumpIf); return; }
      if (e.k === 'logic') {
        if ((e.op === '&&') === !jumpIf) { genJump(e.a, target, jumpIf); genJump(e.b, target, jumpIf); }
        else { var skip = newL('k'); genJump(e.a, skip, !jumpIf); genJump(e.b, target, jumpIf); lbl(skip); }
        return;
      }
      if (e.k === 'bin' && CC[e.op]) { emitCmp(e); var c = CC[e.op]; ins('b' + (jumpIf ? c : INVC[c]) + ' ' + target); return; }
      var r = regOf(e); if (r) ins('cmp ' + r + ', #0'); else { to0(e); ins('cmp r0, #0'); }
      ins((jumpIf ? 'bne ' : 'beq ') + target);
    }
    function pureNoCall(e) { switch (e.k) { case 'call': return false; case 'idx': return pureNoCall(e.i); case 'un': return pureNoCall(e.e); case 'bin': case 'logic': return pureNoCall(e.a) && pureNoCall(e.b); case 'cond': return pureNoCall(e.c) && pureNoCall(e.a) && pureNoCall(e.b); } return e.k !== 'var' || !e.io; }
    function genCall(e) {
      var f = e.fn, ps = f.psyms, anyComplex = e.args.some(function (x) { return !pureNoCall(x); });
      function putParam(sy) { if (sy.reg) ins('mov ' + sy.reg + ', r0'); else ins('strb r0, [r11, #' + sy.off + ']'); }
      if (anyComplex) {
        e.args.forEach(function (x) { to0(x); ins('push {r0}'); });
        for (var i = e.args.length - 1; i >= 0; i--) { ins('pop {r0}'); putParam(ps[i]); }
      } else {
        e.args.forEach(function (x, i) { var sy = ps[i]; if (cls(x) !== 'complex') { if (sy.reg) loadInto(sy.reg, x); else { loadInto('r0', x); putParam(sy); } } else { gen(x); putParam(sy); } });
      }
      ins('bl fn_' + f.name);
    }
    function assignTo(lv, rhs) {
      if (lv.k === 'idx' && lv.i.k !== 'num') {
        var c = cls(rhs), rg = regOf(rhs);
        if (c === 'complex') { gen(rhs); ins('push {r0}'); formAddr(lv.i); ins('pop {r0}'); ins('strb r0, [r2, #' + lv.sym.off + ']'); return; }
        formAddr(lv.i); if (rg) ins('strb ' + rg + ', [r2, #' + lv.sym.off + ']'); else { loadInto('r0', rhs); ins('strb r0, [r2, #' + lv.sym.off + ']'); } return;
      }
      if (lv.k === 'var' && lv.io) {
        if (lv.io === 'DDRB') { if (cls(rhs) === 'complex') gen(rhs); return; } // no direction register on the ARM model: ignored
        to0(rhs); ins('swi 1'); return;
      }
      var dreg = lv.k === 'var' && lv.sym.reg;
      if (dreg) { if (cls(rhs) !== 'complex') loadInto(dreg, rhs); else { gen(rhs); ins('mov ' + dreg + ', r0'); } return; }
      to0(rhs); ins('strb r0, [r11, #' + offOf(lv) + ']');
    }
    function stmt(s) {
      switch (s.k) {
        case 'decl': {
          var sy = s.sym;
          if (sy.kind === 'array') { if (s.init) { note(s.line); for (var i = 0; i < sy.size; i++) { ins('mov r0, #' + (i < s.init.length ? s.init[i] : 0)); ins('strb r0, [r11, #' + (sy.off + i) + ']'); } } }
          else if (s.init) { note(s.line); assignTo({ k: 'var', sym: sy }, s.init); }
          else if (s.global && sy.reg) ins('mov ' + sy.reg + ', #0');
          return;
        }
        case 'block': s.body.forEach(stmt); return;
        case 'assign': {
          note(s.line);
          if (s.op === '=') { assignTo(s.lv, s.e); return; }
          var bop = s.op.slice(0, -1), lv = s.lv, dreg = lv.k === 'var' && !lv.io && lv.sym.reg, cr = cls(s.e);
          if (dreg && (bop === '+' || bop === '-' || bop === '&' || bop === '|' || bop === '^') && (cr === 'const' || cr === 'reg')) {
            var rs = s.e.k === 'num' ? '#' + s.e.v : regOf(s.e);
            ins({ '+': 'add', '-': 'sub', '&': 'and', '|': 'orr', '^': 'eor' }[bop] + ' ' + dreg + ', ' + dreg + ', ' + rs);
            if (bop === '+' || bop === '-') ins('and ' + dreg + ', ' + dreg + ', #255');
            return;
          }
          assignTo(lv, { k: 'bin', op: bop, a: lv, b: s.e, line: s.line }); return;
        }
        case 'incdec': {
          note(s.line); var l2 = s.lv, r2 = l2.k === 'var' && !l2.io && l2.sym.reg;
          if (r2) { ins((s.op === '++' ? 'add ' : 'sub ') + r2 + ', ' + r2 + ', #1'); ins('and ' + r2 + ', ' + r2 + ', #255'); return; }
          assignTo(l2, { k: 'bin', op: s.op === '++' ? '+' : '-', a: l2, b: { k: 'num', v: 1 }, line: s.line }); return;
        }
        case 'callst': note(s.line); genCall(s.call); return;
        case 'if': {
          note(s.line); var lel = newL('e'), lend = newL('x');
          genJump(s.c, lel, false); stmt(s.then);
          if (s.els) { jump(lend); lbl(lel); stmt(s.els); lbl(lend); } else lbl(lel);
          return;
        }
        case 'while': case 'for': case 'dowhile': {
          note(s.line);
          var lb = newL('b'), lc = newL('c'), ls = newL('s'), le = newL('x');
          if (s.k === 'for' && s.init) stmt(s.init);
          var cond = s.k === 'for' ? s.cond : s.c, always = !cond || (cond.k === 'num' && cond.v !== 0);
          if (s.k !== 'dowhile' && !always) jump(lc);
          lbl(lb); loopStack.push({ brk: le, cont: s.k === 'for' ? ls : lc });
          stmt(s.body); loopStack.pop();
          if (s.k === 'for') { lbl(ls); if (s.step) stmt(s.step); }
          lbl(lc);
          if (always) jump(lb); else genJump(cond, lb, true);
          lbl(le); return;
        }
        case 'ret': note(s.line); if (s.e) to0(s.e); jump(curFn.endL); return;
        case 'break': note(s.line); jump(loopStack[loopStack.length - 1].brk); return;
        case 'continue': note(s.line); jump(loopStack[loopStack.length - 1].cont); return;
      }
      fail(s.line || 0, 'internal', { why: 'stmt ' + s.k });
    }

    var main = P.fns.main;
    Object.keys(P.fns).forEach(function (n) { P.fns[n].endL = n === 'main' ? '__end' : '__ret_' + n; });
    out.push('@ generated by the CPU Forge C compiler (ARM)'); out.push('main:');
    ins('mov r11, #' + hx(ABASE));
    P.globals.forEach(function (d) { curFn = main; stmt(d); });
    curFn = main; main.body.body.forEach(stmt); lbl('__end'); ins('swi 0');
    Object.keys(P.fns).forEach(function (n) {
      var f = P.fns[n]; if (n === 'main' || !f.body) return;
      out.push(''); out.push('@ ' + (f.ret === 'void' ? 'void ' : 'uint8_t ') + n + '(' + f.params.map(function (x) { return x.name; }).join(', ') + ')');
      lbl('fn_' + n); var at = out.length; curFn = f; f.body.body.forEach(stmt); lbl(f.endL);
      var calls = out.slice(at).some(function (l) { return /^  bl /.test(l); }); // a function that calls must keep its return address
      if (calls) { out.splice(at, 0, '  push {lr}'); ins('pop {pc}'); } else ins('bx lr');
    });
    if (helpers.div) {
      ['', '@ r0 / r1 -> quotient in r0, remainder in r1 (restoring division, 8 steps)', '__divmod:', '  mov r3, #0', '  mov r2, #8', '__dm1:', '  mov r0, r0, lsl #1', '  mov r3, r3, lsl #1',
        '  tst r0, #256', '  orrne r3, r3, #1', '  bic r0, r0, #256', '  cmp r3, r1', '  subhs r3, r3, r1', '  orrhs r0, r0, #1', '  subs r2, r2, #1', '  bne __dm1', '  mov r1, r3', '  bx lr'].forEach(function (l) { out.push(l); });
    }
    var res = [];
    for (var i = 0; i < out.length; i++) {
      var m = /^  b (\S+)$/.exec(out[i]);
      if (m) { var j = i + 1, dead = false; while (j < out.length && (/^\s*@/.test(out[j]) || /^\S+:$/.test(out[j]))) { if (out[j] === m[1] + ':') { dead = true; break; } j++; } if (dead) continue; }
      res.push(out[i]);
    }
    return { asm: res.join('\n') + '\n', vars: P.syms.slice().sort(function (a, b) { return a.id - b.id; }).map(function (s) { return { name: s.name, fn: s.fn ? s.fn.name : null, kind: s.kind, size: s.size, where: s.reg || hx(ABASE + s.off) }; }), helpers: Object.keys(helpers) };
  }

  // ------------------------------------------------------------------ public API
  function compile(src, target, opts) {
    try {
      // opts.parse(src) -> items lets another front end (the Python subset, py.js) reuse check() and both back-ends
      var front = (opts && typeof opts.parse === 'function') ? opts.parse : function (s) { return parse(lex(s)); };
      var srcLines = String(src).split('\n'), P0 = check(front(String(src)), srcLines), g, a;
      function tag(x) { if (opts && opts.langName) x.asm = x.asm.replace('CPU Forge C compiler', 'CPU Forge ' + opts.langName + ' compiler'); return x; } // the header comment names the language the learner wrote
      if (target === 'arm') {
        g = tag(genArm(P0, srcLines)); a = ARM.assemble(g.asm);
        if (!a.ok) return { ok: false, errors: [err(0, 'internal', { why: (a.errors[0] && a.errors[0].en || '') + ' (line ' + (a.errors[0] && a.errors[0].line) + ')' })] };
        return { ok: true, asm: g.asm, target: 'arm', info: { vars: g.vars, helpers: g.helpers, long: false, bytes: a.size, words: a.size / 4 } };
      }
      // `rjmp`/`brXX` have a limited reach: if the assembler says a target is too far, build again with long jumps
      var long = !!(opts && opts.forceLong); // (the tests force long jumps to exercise that code path on every program)
      g = tag(genAvr(P0, srcLines, long)); a = AVR.assemble(g.asm);
      if (!a.ok && a.errors && a.errors.some(function (e) { return /too far/i.test(e.en || ''); })) {
        P0 = check(front(String(src)), srcLines); g = tag(genAvr(P0, srcLines, true)); a = AVR.assemble(g.asm); long = true;
      }
      if (!a.ok) return { ok: false, errors: [err(0, 'internal', { why: (a.errors[0] && (a.errors[0].en || '') || '') + ' (line ' + (a.errors[0] && a.errors[0].line) + ')' })] };
      return { ok: true, asm: g.asm, info: { vars: g.vars, helpers: g.helpers, long: long, bytes: a.size * 2, words: a.size } };
    } catch (x) {
      if (x && x.cc) return { ok: false, errors: [x.cc] };
      // a compiler bug must never break the page: report it as an internal error (the tests make sure it never happens)
      return { ok: false, errors: [err(0, 'internal', { why: String(x && x.message || x) })] };
    }
  }

  var MSG = {
    char: ['Unexpected character "{c}".', 'نویسهٔ غیرمجاز «{c}».'],
    comment: ['This /* comment is never closed.', 'این توضیح /* هیچ‌وقت بسته نمی‌شود.'],
    directive: ['Only #include and #define NAME value are supported ({d}).', 'فقط #include و #define نام مقدار پشتیبانی می‌شود ({d}).'],
    macro: ['Macros with arguments are not supported ({name}); use a function.', 'ماکرو با آرگومان پشتیبانی نمی‌شود ({name})؛ تابع بنویس.'],
    syntax: ['Expected {expected} but found "{found}".', 'انتظار {expected} بود ولی «{found}» آمد.'],
    assignexpr: ['Assignment (=) is a statement here, not part of an expression: write it on its own line.', 'انتساب (=) اینجا یک دستور است، نه بخشی از عبارت: آن را در خط جدا بنویس.'],
    incdec: ['++ and -- are statements here (x++;), not part of an expression.', '‎++ و -- اینجا دستورند (x++;)، نه بخشی از عبارت.'],
    range: ['The number {v} does not fit: this compiler only has 8-bit values (0–255).', 'عدد {v} جا نمی‌شود: این کامپایلر فقط مقدار ۸ بیتی (۰ تا ۲۵۵) دارد.'],
    type: ['The type "{t}" is not supported. Use uint8_t (8-bit unsigned); `int main()` is the only place int is allowed.', 'نوع «{t}» پشتیبانی نمی‌شود. از uint8_t (۸ بیتی بدون علامت) استفاده کن؛ int فقط برای main مجاز است.'],
    undeclared: ['"{name}" is not declared.', '«{name}» تعریف نشده است.'],
    redeclared: ['"{name}" is already declared here.', '«{name}» قبلاً اینجا تعریف شده است.'],
    reserved: ['"{name}" is a hardware name and cannot be used as a variable.', '«{name}» نام سخت‌افزار است و برای متغیر مجاز نیست.'],
    arrayuse: ['"{name}" is an array: write {name}[index].', '«{name}» آرایه است: به شکل {name}[اندیس] بنویس.'],
    scalaridx: ['"{name}" is not an array.', '«{name}» آرایه نیست.'],
    bounds: ['{name}[{i}] is outside the array (size {size}).', '{name}[{i}] بیرون آرایه است (اندازه {size}).'],
    arrsize: ['An array needs a size from 1 to 255 (got {n}).', 'آرایه اندازهٔ ۱ تا ۲۵۵ می‌خواهد ({n} داده شد).'],
    arrinit: ['Too many initial values for {name} (size {n}).', 'مقدار اولیهٔ {name} بیش از اندازهٔ آن ({n}) است.'],
    arrinitbig: ['An initialised array can hold at most {max} bytes ({name}).', 'آرایهٔ مقدارداده‌شده حداکثر {max} بایت می‌گیرد ({name}).'],
    notconst: ['This must be a constant (a number, a #define, or constants combined).', 'اینجا باید عدد ثابت باشد (عدد، #define یا ترکیب ثابت‌ها).'],
    args: ['{name} takes {want} argument(s) but got {got}.', '{name} تعداد {want} آرگومان می‌گیرد ولی {got} داده شد.'],
    void: ['{name} returns nothing (void): its result cannot be used.', '{name} چیزی برنمی‌گرداند (void): نتیجه‌اش قابل استفاده نیست.'],
    retvoid: ['{name} is void: it cannot return a value.', '{name} از نوع void است: نمی‌تواند مقدار برگرداند.'],
    retval: ['{name} must return a value.', '{name} باید مقداری برگرداند.'],
    callmain: ['main cannot be called.', 'main را نمی‌شود صدا زد.'],
    recursion: ['{name} calls itself (directly or through other functions): not supported, because variables have fixed places and there are no stack frames.', '{name} خودش را (مستقیم یا از راه توابع دیگر) صدا می‌زند: پشتیبانی نمی‌شود، چون متغیرها جای ثابت دارند و قاب پشته نداریم.'],
    undefined: ['{name} is declared but never defined.', '{name} اعلام شده ولی هیچ‌جا تعریف نشده.'],
    nomain: ['There is no main() function.', 'تابع main() وجود ندارد.'],
    badmain: ['main must have no parameters.', 'main نباید پارامتر داشته باشد.'],
    breakout: ['{w} is only allowed inside a loop.', '{w} فقط داخل حلقه مجاز است.'],
    lvalue: ['The left side of an assignment must be a variable or an array element.', 'سمت چپ انتساب باید متغیر یا عنصر آرایه باشد.'],
    readonly: ['{name} can only be read, not written.', '{name} فقط خواندنی است.'],
    exprstmt: ['This expression does nothing as a statement.', 'این عبارت به‌عنوان دستور کاری نمی‌کند.'],
    division0: ['Division by the constant zero.', 'تقسیم بر صفر ثابت.'],
    complexidx: ['An index with a function call cannot be used with +=, ++ and similar: put the call in a variable first.', 'اندیسی که تابع صدا می‌زند با ‎+= و ++ و مانند آن جور نیست: اول نتیجه را در متغیر بگذار.'],
    ram: ['The program needs {bytes} bytes of data but only {max} fit.', 'برنامه {bytes} بایت داده می‌خواهد ولی فقط {max} بایت جا دارد.'],
    armio: ['{name} cannot be read on the ARM chip (it can only be written, and DDRB is ignored): keep the value in a variable.', '{name} روی تراشهٔ ARM خواندنی نیست (فقط نوشتنی است و DDRB نادیده گرفته می‌شود): مقدار را در متغیر نگه دار.'],
    internal: ['Internal compiler problem: {why}.', 'مشکل داخلی کامپایلر: {why}.']
  };
  function describe(e, lang) {
    var m = MSG[e.code]; if (!m) return e.code;
    return m[lang === 'fa' ? 1 : 0].replace(/\{(\w+)\}/g, function (_, k) { return e.p[k] === undefined ? '' : e.p[k]; });
  }

  // Reference solutions of the six Machines tasks in C (used by the tests and as "load example")
  var REF_C = {
    M1: 'void main() {\n  uint8_t n = PINB;\n  uint8_t sum = 0;\n  while (n) {\n    sum += n;\n    n--;\n  }\n  PORTB = sum;\n}\n',
    M2: 'void main() {\n  uint8_t a = PINB;\n  uint8_t b = PINB;\n  while (a != b) {\n    if (a > b) a -= b;\n    else b -= a;\n  }\n  PORTB = a;\n}\n',
    M3: 'void main() {\n  uint8_t x = PINB;\n  uint8_t count = 0;\n  while (x) {\n    count += x & 1;\n    x >>= 1;\n  }\n  PORTB = count;\n}\n',
    M4: 'void main() {\n  uint8_t n = PINB;\n  uint8_t best = 0;\n  while (n) {\n    uint8_t x = PINB;\n    if (x > best) best = x;\n    n--;\n  }\n  PORTB = best;\n}\n',
    M5: '// 8 x 8 -> 16 bits with shift-and-add (no 16-bit type, so the high byte is carried by hand)\nvoid main() {\n  uint8_t alo = PINB, b = PINB;\n  uint8_t ahi = 0, lo = 0, hi = 0;\n  uint8_t i;\n  for (i = 0; i < 8; i++) {\n    if (b & 1) {\n      lo += alo;\n      if (lo < alo) hi++;   // the add wrapped: carry into the high byte\n      hi += ahi;\n    }\n    ahi = (ahi << 1) | (alo >> 7);\n    alo <<= 1;\n    b >>= 1;\n  }\n  PORTB = lo;\n  PORTB = hi;\n}\n',
    M6: '// MEM[0] is the count N, MEM[1..N] are the bytes (the machine tasks keep their data at 0x0100)\nvoid main() {\n  uint8_t n = MEM[0];\n  uint8_t sum = 0;\n  uint8_t i;\n  for (i = 1; i <= n; i++) sum += MEM[i];\n  PORTB = sum;\n}\n'
  };
  var SKELETON = '// C for the AVR: PINB reads the next input, PORTB writes an output.\nvoid main() {\n  uint8_t x = PINB;\n  PORTB = x;\n}\n';

  return { compile: compile, describe: describe, REF_C: REF_C, SKELETON: SKELETON, MEM0: MEM0, DATA0: DATA0, _lex: lex, _parse: parse };
});
