/*
 * plc.js — a tiny PLC (programmable logic controller) simulator: text ladder logic, scan cycle, timers, counters, missions. No DOM.
 *
 * Program = one rung per line (top to bottom, like a ladder). Each scan the PLC reads the inputs, runs every rung in order, writes the outputs.
 *   Q0 = (I0 | Q0) & !I1          output coil; & = contacts in series, | = contacts in parallel, ! = normally-closed contact, ^I0 = rising edge
 *   SET Q1 = expr  /  RST Q1 = expr   latch / unlatch a bit
 *   TON T0, 30 = expr             on-delay timer: preset in scans (1 scan = 100 ms); contact T0 is true when time is up
 *   CTU C0, 5 = expr RESET expr   up-counter: counts rising edges of expr; contact C0 is true when count >= preset
 * Bits: I0..I15 inputs, Q0..Q15 outputs, M0..M31 memory bits, T0..T7 timers, C0..C7 counters.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Plc = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LIM = { I: 16, Q: 16, M: 32, T: 8, C: 8, N: 16, AI: 4, AQ: 2 }, TICK_MS = 100;
  function L2(en, fa) { return { en: en, fa: fa }; }

  function tokenize(s) {
    var out = [], re = /\s*([A-Za-z_]\w*|\d+|[!&|()^])/y, m; re.lastIndex = 0;
    while (re.lastIndex < s.length) { m = re.exec(s); if (!m) { if (/^\s*$/.test(s.slice(re.lastIndex))) break; return { error: 'unexpected character "' + s.slice(re.lastIndex).trim().charAt(0) + '"' }; } out.push(m[1]); }
    return { tokens: out };
  }

  function assemble(src) {
    var lines = String(src).split('\n'), errors = [], rungs = [], nid = 0, plain = {}, setrst = {}, timers = {}, counters = {}, refs = [];
    function err(l, m) { errors.push({ line: l, en: m }); }
    function parseExpr(text, ln) {
      var tk = tokenize(text); if (tk.error) { err(ln, tk.error); return null; }
      var t = tk.tokens, p = 0, bad = false;
      function fail(m) { if (!bad) err(ln, m); bad = true; return { t: 'const', v: 0, id: nid++ }; }
      function or() { var c = [and()]; while (t[p] === '|') { p++; c.push(and()); } return c.length === 1 ? c[0] : { t: 'or', c: c, id: nid++ }; }
      function and() { var c = [un()]; while (t[p] === '&') { p++; c.push(un()); } return c.length === 1 ? c[0] : { t: 'and', c: c, id: nid++ }; }
      function un() {
        var x = t[p]; if (x === undefined) return fail('the expression ends too early');
        if (x === '!') { p++; return { t: 'not', a: un(), id: nid++ }; }
        if (x === '^') { p++; return { t: 'rise', a: un(), id: nid++ }; }
        if (x === '(') { p++; var e = or(); if (t[p] !== ')') return fail('missing )'); p++; return e; }
        if (x === '0' || x === '1') { p++; return { t: 'const', v: +x, id: nid++ }; }
        var m = /^([IQMTC])(\d+)$/i.exec(x); if (!m) return fail('"' + x + '" is not a contact (use I0, Q0, M0, T0, C0, !, &, |)');
        var k = m[1].toUpperCase(), i = +m[2]; if (i >= LIM[k]) return fail(k + i + ' does not exist (' + k + '0–' + k + (LIM[k] - 1) + ')');
        p++; if (k === 'T' || k === 'C') refs.push({ k: k, i: i, line: ln });
        return { t: 'var', k: k, i: i, n: k + i, id: nid++ };
      }
      var e = or(); if (!bad && p < t.length) fail('unexpected "' + t[p] + '"'); return bad ? null : e;
    }
    function target(name, ln, how) {
      var m = /^([A-Za-z])(\d+)$/.exec(name); if (!m) { err(ln, '"' + name + '" is not a bit'); return null; }
      var k = m[1].toUpperCase(), i = +m[2];
      if (k === 'I') { err(ln, 'I' + i + ' is an input: a rung cannot write to it'); return null; }
      if (k !== 'Q' && k !== 'M') { err(ln, k + i + ' cannot be a coil here (use Q or M bits; timers and counters have their own rungs)'); return null; }
      if (i >= LIM[k]) { err(ln, k + i + ' does not exist'); return null; }
      var n = k + i;
      if (how === 'out') { if (plain[n]) { err(ln, 'double coil: ' + n + ' is already driven by line ' + plain[n] + ' (use one rung with | or use SET/RST)'); return null; } if (setrst[n]) { err(ln, n + ' already uses SET/RST: do not mix with a plain coil'); return null; } plain[n] = ln; }
      else { if (plain[n]) { err(ln, n + ' already has a plain coil on line ' + plain[n] + ': do not mix with SET/RST'); return null; } setrst[n] = ln; }
      return { k: k, i: i, n: n };
    }
    lines.forEach(function (raw, idx) {
      var ln = idx + 1, s = raw.replace(/\/\/.*$/, '').trim(); if (!s) return;
      var m, r;
      if ((m = /^(SET|RST)\s+([A-Za-z]\w*)\s*=\s*(.+)$/i.exec(s))) {
        var tg = target(m[2], ln, m[1].toLowerCase()), ex = parseExpr(m[3], ln); if (tg && ex) rungs.push({ line: ln, text: s, kind: m[1].toLowerCase(), tgt: tg, expr: ex });
      } else if ((m = /^TON\s+([A-Za-z]\d*)\s*,\s*(\d+)\s*=\s*(.+)$/i.exec(s))) {
        var tm = /^T(\d+)$/i.exec(m[1]); if (!tm || +tm[1] >= LIM.T) { err(ln, 'timer names are T0–T' + (LIM.T - 1)); return; }
        if (timers[+tm[1]]) { err(ln, 'T' + tm[1] + ' is already defined on line ' + timers[+tm[1]]); return; }
        var pre = +m[2]; if (pre < 1 || pre > 6000) { err(ln, 'timer preset must be 1…6000 scans'); return; }
        timers[+tm[1]] = ln; r = parseExpr(m[3], ln); if (r) rungs.push({ line: ln, text: s, kind: 'ton', idx: +tm[1], preset: pre, expr: r });
      } else if ((m = /^CTU\s+([A-Za-z]\d*)\s*,\s*(\d+)\s*=\s*(.+)$/i.exec(s))) {
        var cm = /^C(\d+)$/i.exec(m[1]); if (!cm || +cm[1] >= LIM.C) { err(ln, 'counter names are C0–C' + (LIM.C - 1)); return; }
        if (counters[+cm[1]]) { err(ln, 'C' + cm[1] + ' is already defined on line ' + counters[+cm[1]]); return; }
        var pc = +m[2]; if (pc < 1 || pc > 9999) { err(ln, 'counter preset must be 1…9999'); return; }
        var body = m[3], rs = null, sp = /^(.*?)\s+RESET\s+(.+)$/i.exec(body);
        if (sp) { body = sp[1]; rs = parseExpr(sp[2], ln); if (!rs) return; }
        counters[+cm[1]] = ln; r = parseExpr(body, ln); if (r) rungs.push({ line: ln, text: s, kind: 'ctu', idx: +cm[1], preset: pc, expr: r, reset: rs });
      } else if ((m = /^([A-Za-z]\w*)\s*=\s*(.+)$/.exec(s))) {
        var t2 = target(m[1], ln, 'out'), e2 = parseExpr(m[2], ln); if (t2 && e2) rungs.push({ line: ln, text: s, kind: 'out', tgt: t2, expr: e2 });
      } else err(ln, 'cannot read this rung. Examples:  Q0 = (I0 | Q0) & !I1   ·   TON T0, 30 = M0   ·   SET M1 = T0');
    });
    refs.forEach(function (rf) { if (rf.k === 'T' && !timers[rf.i]) err(rf.line, 'T' + rf.i + ' is used but no TON rung defines it'); if (rf.k === 'C' && !counters[rf.i]) err(rf.line, 'C' + rf.i + ' is used but no CTU rung defines it'); });
    return { ok: !errors.length, errors: errors, rungs: errors.length ? [] : rungs, size: rungs.length, nodes: nid };
  }


  // ---- Structured Text (IEC 61131-3 subset) ----------------------------------------------------------------
  //   Q0 := (I0 OR Q0) AND NOT I1;          assignment (the variable KEEPS its value until something assigns again)
  //   IF cond THEN ... ELSIF cond THEN ... ELSE ... END_IF;
  //   TON(T0, 30, expr);   CTU(C0, 5, expr [, reset]);   (top level only: they must run every scan)
  //   NOT, AND (&), XOR, OR, RISE(expr) = rising edge, TRUE/FALSE/0/1, comments (* ... *) and //
  function assembleST(src) {
    var errors = [], nid = 0, timers = {}, counters = {}, refs = [], size = 0, text = String(src).replace(/\(\*[\s\S]*?\*\)/g, function (m) { return m.replace(/[^\n]/g, ' '); });
    var toks = [], line = 1, re = /\s+|\/\/[^\n]*|:=|<>|<=|>=|[A-Za-z_]\w*|\d+|[();,&=<>+\-*\/]|./y, m;
    function err(l, msg) { errors.push({ line: l, en: msg }); }
    while (re.lastIndex < text.length) {
      var start = re.lastIndex; m = re.exec(text); if (!m) break; var tx = m[0];
      if (/^\s+$/.test(tx)) { line += (tx.match(/\n/g) || []).length; continue; } if (/^\/\//.test(tx)) continue;
      if (!/^(:=|<>|<=|>=|[A-Za-z_]\w*|\d+|[();,&=<>+\-*\/])$/.test(tx)) { err(line, 'unexpected character "' + tx + '"'); continue; }
      toks.push({ v: tx, u: tx.toUpperCase(), line: line });
    }
    if (errors.length) return { ok: false, errors: errors, rungs: [], size: 0, nodes: 0, lang: 'st' };
    var p = 0, bad = false;
    function peek() { return toks[p]; }
    function cur() { return toks[p] ? toks[p].line : (toks.length ? toks[toks.length - 1].line : 1); }
    function fail(msg) { if (!bad) err(cur(), msg); bad = true; }
    function isU(u) { return toks[p] && toks[p].u === u; }
    function take(u, what) { if (isU(u)) { p++; return true; } fail('expected ' + (what || u) + (toks[p] ? ' but found "' + toks[p].v + '"' : ' at the end of the program')); return false; }
    function bitRef(name, ln, write) {
      var mm = /^(AI|AQ|[A-Za-z])(\d+)$/i.exec(name); if (!mm) { fail('"' + name + '" is not a variable (use I0, Q0, M0, T0, C0, N0, AI0, AQ0)'); return null; }
      var k = mm[1].toUpperCase(), i = +mm[2]; if (!LIM[k]) { fail('"' + name + '" is not a variable (use I, Q, M, T, C, N, AI or AQ)'); return null; }
      if (i >= LIM[k]) { fail(k + i + ' does not exist'); return null; }
      if (write) { if (k === 'I' || k === 'AI') { fail(k + i + ' is an input: a program cannot write to it'); return null; } if (k === 'T' || k === 'C') { fail(k + i + ' is read-only here: it is driven by its ' + (k === 'T' ? 'TON' : 'CTU') + ' call'); return null; } }
      return { k: k, i: i, n: k + i };
    }
    function expr() { return orE(); }
    function orE() { var a = xorE(), c = [a]; while (isU('OR')) { p++; c.push(xorE()); } return c.length > 1 ? { t: 'or', c: c, id: nid++ } : a; }
    function xorE() { var a = andE(); while (isU('XOR')) { p++; a = { t: 'xor', c: [a, andE()], id: nid++ }; } return a; }
    function andE() { var a = cmpE(), c = [a]; while (isU('AND') || isU('&')) { p++; c.push(cmpE()); } return c.length > 1 ? { t: 'and', c: c, id: nid++ } : a; }
    function cmpE() { var a = addE(); if (toks[p] && /^(=|<>|<|<=|>|>=)$/.test(toks[p].u)) { var op = toks[p].u; p++; return { t: 'cmp', op: op, a: a, b: addE(), id: nid++ }; } return a; }
    function addE() { var a = mulE(); while (toks[p] && (toks[p].u === '+' || toks[p].u === '-')) { var op = toks[p].u; p++; a = { t: 'arith', op: op, a: a, b: mulE(), id: nid++ }; } return a; }
    function mulE() { var a = notE(); while (toks[p] && (toks[p].u === '*' || toks[p].u === '/' || toks[p].u === 'MOD')) { var op = toks[p].u; p++; a = { t: 'arith', op: op, a: a, b: notE(), id: nid++ }; } return a; }
    function notE() { if (isU('NOT')) { p++; return { t: 'not', a: notE(), id: nid++ }; } if (isU('-')) { p++; return { t: 'neg', a: notE(), id: nid++ }; } return prim(); }
    function prim() {
      var x = peek(); if (!x) { fail('the expression is unfinished'); return { t: 'const', v: 0, id: nid++ }; }
      if (x.u === '(') { p++; var e = expr(); take(')'); return e; }
      if (x.u === 'TRUE') { p++; return { t: 'const', v: 1, id: nid++ }; }
      if (x.u === 'FALSE') { p++; return { t: 'const', v: 0, id: nid++ }; }
      if (/^\d+$/.test(x.v)) { p++; return { t: 'const', v: +x.v, id: nid++ }; }
      if (x.u === 'RISE') { p++; take('('); var a = expr(); take(')'); return { t: 'rise', a: a, id: nid++ }; }
      if (/^[A-Za-z_]\w*$/.test(x.v) && !/^(IF|THEN|ELSIF|ELSE|END_IF|AND|OR|XOR|NOT)$/.test(x.u)) {
        p++; var b = bitRef(x.v, x.line, false); if (!b) return { t: 'const', v: 0, id: nid++ }; refs.push({ k: b.k, i: b.i, line: x.line });
        return { t: b.k === 'N' || b.k === 'AI' || b.k === 'AQ' ? 'ivar' : 'var', k: b.k, i: b.i, n: b.n, id: nid++ };
      }
      fail('unexpected "' + x.v + '" in an expression'); p++; return { t: 'const', v: 0, id: nid++ };
    }
    function block(top, ends) {
      var list = [];
      while (p < toks.length && !bad) {
        if (ends && ends.indexOf(toks[p].u) >= 0) break;
        var x = toks[p], st;
        if (x.u === 'IF') {
          p++; var ifs = []; var cond = expr(); take('THEN'); ifs.push({ c: cond, body: block(false, ['ELSIF', 'ELSE', 'END_IF']) });
          var els = null;
          while (isU('ELSIF')) { p++; var c2 = expr(); take('THEN'); ifs.push({ c: c2, body: block(false, ['ELSIF', 'ELSE', 'END_IF']) }); }
          if (isU('ELSE')) { p++; els = block(false, ['END_IF']); }
          take('END_IF'); take(';'); list.push({ k: 'if', line: x.line, ifs: ifs, els: els });
        } else if (x.u === 'TON' || x.u === 'CTU') {
          p++; if (!top) { fail(x.u + ' must be called at the top level (not inside IF) so it runs every scan'); break; }
          take('('); var nm = toks[p] ? toks[p].v : ''; p++; take(','); var pr = toks[p] && /^\d+$/.test(toks[p].v) ? +toks[p].v : (fail('the preset must be a number'), 0); p++; take(',');
          var inE = expr(), rs = null; if (x.u === 'CTU' && isU(',')) { p++; rs = expr(); } take(')'); take(';');
          var im = /^([TC])(\d+)$/i.exec(nm);
          if (x.u === 'TON') {
            if (!im || im[1].toUpperCase() !== 'T' || +im[2] >= LIM.T) fail('timer names are T0–T' + (LIM.T - 1)); else if (timers[+im[2]]) fail('T' + im[2] + ' is already defined on line ' + timers[+im[2]]); else if (pr < 1 || pr > 6000) fail('timer preset must be 1…6000 scans');
            else { timers[+im[2]] = x.line; size++; list.push({ k: 'ton', line: x.line, idx: +im[2], preset: pr, expr: inE }); }
          } else {
            if (!im || im[1].toUpperCase() !== 'C' || +im[2] >= LIM.C) fail('counter names are C0–C' + (LIM.C - 1)); else if (counters[+im[2]]) fail('C' + im[2] + ' is already defined on line ' + counters[+im[2]]); else if (pr < 1 || pr > 9999) fail('counter preset must be 1…9999');
            else { counters[+im[2]] = x.line; size++; list.push({ k: 'ctu', line: x.line, idx: +im[2], preset: pr, expr: inE, reset: rs }); }
          }
        } else if (/^[A-Za-z_]\w*$/.test(x.v) && toks[p + 1] && toks[p + 1].u === ':=') {
          p += 2; var tg = bitRef(x.v, x.line, true), ex = expr(); take(';'); if (tg) { size++; list.push({ k: 'asg', line: x.line, tgt: tg, expr: ex }); }
        } else if (/^[A-Za-z_]\w*$/.test(x.v) && toks[p + 1] && toks[p + 1].u === '=') { fail('assignment is := (a single = is a comparison)'); }
        else { fail('cannot read this statement. Examples:  Q0 := I0 AND NOT I1;   IF I0 THEN M0 := TRUE; END_IF;   TON(T0, 30, M0);'); }
      }
      return list;
    }
    var prog = block(true, null);
    if (!bad && p < toks.length) fail('unexpected "' + toks[p].v + '"');
    refs.forEach(function (rf) { if (rf.k === 'T' && !timers[rf.i]) err(rf.line, 'T' + rf.i + ' is used but no TON call defines it'); if (rf.k === 'C' && !counters[rf.i]) err(rf.line, 'C' + rf.i + ' is used but no CTU call defines it'); });
    return { ok: !errors.length, errors: errors, rungs: [], stmts: errors.length ? [] : prog, size: errors.length ? 0 : size, nodes: nid, lang: 'st', lines: String(src).split('\n') };
  }

  function Machine(prog) { this.prog = prog; this.reset(); }
  Machine.prototype.reset = function () {
    this.N = new Array(LIM.N).fill(0); this.AI = new Array(LIM.AI).fill(0); this.AQ = new Array(LIM.AQ).fill(0); this.I = new Array(LIM.I).fill(0); this.Q = new Array(LIM.Q).fill(0); this.M = new Array(LIM.M).fill(0);
    this.tacc = new Array(LIM.T).fill(0); this.tdone = new Array(LIM.T).fill(0); this.cacc = new Array(LIM.C).fill(0); this.cdone = new Array(LIM.C).fill(0);
    this.prev = {}; this.vals = {}; this.rv = []; this.exec = []; this.scans = 0;
  };
  Machine.prototype.bit = function (k, i) { return k === 'I' ? this.I[i] : k === 'Q' ? this.Q[i] : k === 'M' ? this.M[i] : k === 'T' ? this.tdone[i] : this.cdone[i]; };
  Machine.prototype.ev = function (n) {
    var v, i;
    switch (n.t) {
      case 'const': v = n.v; break;
      case 'var': v = this.bit(n.k, n.i) ? 1 : 0; break;
      case 'not': v = this.ev(n.a) ? 0 : 1; break;
      case 'rise': { var a = this.ev(n.a); v = a && !this.prev[n.id] ? 1 : 0; this.prev[n.id] = a; break; }
      case 'ivar': v = this[n.k][n.i]; break;
      case 'neg': v = -this.ev(n.a); break;
      case 'cmp': { var l = this.ev(n.a), r = this.ev(n.b); v = (n.op === '=' ? l === r : n.op === '<>' ? l !== r : n.op === '<' ? l < r : n.op === '<=' ? l <= r : n.op === '>' ? l > r : l >= r) ? 1 : 0; break; }
      case 'arith': { var x = this.ev(n.a), y = this.ev(n.b); v = n.op === '+' ? x + y : n.op === '-' ? x - y : n.op === '*' ? x * y : !y ? 0 : n.op === '/' ? Math.trunc(x / y) : x % y; break; }
      case 'xor': v = (this.ev(n.c[0]) ? 1 : 0) ^ (this.ev(n.c[1]) ? 1 : 0); break;
      case 'and': v = 1; for (i = 0; i < n.c.length; i++) if (!this.ev(n.c[i])) v = 0; break;
      default: v = 0; for (i = 0; i < n.c.length; i++) if (this.ev(n.c[i])) v = 1;
    }
    this.vals[n.id] = v; return v;
  };
  // one scan: inputs = bit mask
  Machine.prototype.doTon = function (idx, preset, v) { if (v) { if (this.tacc[idx] < preset) this.tacc[idx]++; } else this.tacc[idx] = 0; this.tdone[idx] = this.tacc[idx] >= preset ? 1 : 0; };
  Machine.prototype.doCtu = function (idx, preset, v, rs) {
    var key = 'c' + idx; if (v && !this.prev[key] && this.cacc[idx] < 9999) this.cacc[idx]++; this.prev[key] = v;
    if (rs) this.cacc[idx] = 0; this.cdone[idx] = this.cacc[idx] >= preset ? 1 : 0;
  };
  Machine.prototype.execST = function (list) {
    for (var i = 0; i < list.length; i++) {
      var s = list[i], v, j;
      if (s.k === 'asg') { this.exec.push(s.line); v = this.ev(s.expr); this[s.tgt.k][s.tgt.i] = s.tgt.k === 'N' ? Math.max(-32768, Math.min(32767, v | 0)) : s.tgt.k === 'AQ' ? Math.max(0, Math.min(100, v | 0)) : (v ? 1 : 0); }
      else if (s.k === 'ton') { this.exec.push(s.line); this.doTon(s.idx, s.preset, this.ev(s.expr)); }
      else if (s.k === 'ctu') { this.exec.push(s.line); v = this.ev(s.expr); this.doCtu(s.idx, s.preset, v, s.reset ? this.ev(s.reset) : 0); }
      else {
        var taken = false;
        for (j = 0; j < s.ifs.length && !taken; j++) if (this.ev(s.ifs[j].c)) { taken = true; this.exec.push(s.line); this.execST(s.ifs[j].body); }
        if (!taken && s.els) { this.exec.push(s.line); this.execST(s.els); }
      }
    }
  };
  // one scan: inputs = bit mask
  Machine.prototype.scan = function (mask, ai) {
    var i, rg, v; for (i = 0; i < LIM.I; i++) this.I[i] = (mask >> i) & 1; if (ai) for (i = 0; i < LIM.AI; i++) this.AI[i] = ai[i] | 0;
    if (this.prog.lang === 'st') { this.exec = []; this.execST(this.prog.stmts); this.scans++; return this.outMask(); }
    for (var k = 0; k < this.prog.rungs.length; k++) {
      rg = this.prog.rungs[k]; v = this.ev(rg.expr); this.rv[k] = v;
      if (rg.kind === 'out') this[rg.tgt.k][rg.tgt.i] = v;
      else if (rg.kind === 'set') { if (v) this[rg.tgt.k][rg.tgt.i] = 1; }
      else if (rg.kind === 'rst') { if (v) this[rg.tgt.k][rg.tgt.i] = 0; }
      else if (rg.kind === 'ton') this.doTon(rg.idx, rg.preset, v);
      else this.doCtu(rg.idx, rg.preset, v, rg.reset ? this.ev(rg.reset) : 0);
    }
    this.scans++; return this.outMask();
  };
  Machine.prototype.outMask = function () { var m = 0; for (var i = 0; i < LIM.Q; i++) if (this.Q[i]) m |= 1 << i; return m; };
  Machine.prototype.snapshot = function () { return JSON.parse(JSON.stringify({ N: this.N, AI: this.AI, AQ: this.AQ, I: this.I, Q: this.Q, M: this.M, tacc: this.tacc, tdone: this.tdone, cacc: this.cacc, cdone: this.cdone, prev: this.prev, vals: this.vals, rv: this.rv, exec: this.exec, scans: this.scans })); };
  Machine.prototype.restore = function (s) { var c = JSON.parse(JSON.stringify(s)); for (var k in c) this[k] = c[k]; };

  // ---- missions ----
  var T = [];
  function seg(list) { var out = []; list.forEach(function (s) { for (var i = 0; i < s[1]; i++) out.push(s[0]); }); return out; }
  function lcg(seed) { var a = seed >>> 0; return function () { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a >>> 8; }; }
  function fuzz(nbits, seeds, minLen, maxLen, total) {
    return seeds.map(function (sd) { var r = lcg(sd), mask = 0, out = []; while (out.length < total) { mask ^= 1 << (r() % nbits); var len = minLen + r() % (maxLen - minLen + 1); for (var i = 0; i < len; i++) out.push(mask); } return out.slice(0, total); });
  }
  function mk(id, title, brief, io, tests, ref, extra) { var t = { id: id, title: title, brief: brief, io: io, tests: tests, ref: ref, fuzz: null, extra: [] }; for (var k in (extra || {})) t[k] = extra[k]; T.push(t); }
  var pulses = function (n, gap, width, lead) { var o = []; o.push([0, lead || 3]); for (var i = 0; i < n; i++) { o.push([1, width || 2]); o.push([0, gap || 4]); } return o; };

  mk('P1', L2('Start / Stop motor', 'استارت / استاپ موتور'),
    L2('The classic first PLC rung. Pressing START (I0) turns the motor Q0 on and it must STAY on after you let go (seal-in / latching). STOP (I1) turns it off. If both are pressed, STOP wins.', 'اولین راگ کلاسیک PLC. با فشار START (‏I0) موتور Q0 روشن شود و بعد از رها کردن هم روشن بماند (خودنگهدار). STOP (‏I1) خاموشش کند. اگر هر دو فشرده شوند STOP برنده است.'),
    { inn: ['I0 Start', 'I1 Stop'], out: ['Q0 Motor'] },
    [seg([[0, 3], [1, 1], [0, 5], [2, 1], [0, 3]]), seg([[1, 2], [3, 3], [0, 2], [1, 1], [0, 2], [2, 2]]), seg([[2, 2], [0, 2], [1, 1], [0, 1]])],
    'Q0 = (I0 | Q0) & !I1\n', { fuzz: { n: 2, seeds: [1, 2, 3, 4, 5, 6, 7, 8], min: 1, max: 12, total: 80 } });
  mk('P1b', L2('Two-hand safety control', 'کنترل ایمنی دو دستی'),
    L2('A press must never start by accident, so the operator needs both hands on the buttons. Q0 (the press) may run only while BOTH hand buttons are held: left I0 and right I1. Letting go of either one stops it at once, and the emergency stop I2 always wins.', 'یک پرس هرگز نباید تصادفی روشن شود، برای همین اپراتور باید هر دو دستش روی دکمه‌ها باشد. Q0 (پرس) فقط تا وقتی کار می‌کند که هر دو دکمهٔ دست فشرده باشند: چپ I0 و راست I1. رها کردن هرکدام فوراً آن را متوقف می‌کند و توقف اضطراری I2 همیشه برنده است.'),
    { inn: ['I0 Left hand', 'I1 Right hand', 'I2 Emergency stop'], out: ['Q0 Press'] },
    [seg([[0, 3], [1, 2], [3, 3], [1, 1], [3, 2], [0, 2], [2, 2], [3, 2], [7, 2], [3, 1], [0, 2]]), seg([[3, 4], [0, 2], [2, 3], [3, 2], [1, 2], [3, 2], [4, 2], [3, 2], [0, 1]])],
    'Q0 = I0 & I1 & !I2\n',
    { optional: true, after: 'P1', fuzz: { n: 3, seeds: [31, 32, 33, 34, 35, 36], min: 1, max: 8, total: 60 } });
  mk('P2', L2('Forward / Reverse interlock', 'قفل متقابل جلو / عقب'),
    L2('Q0 drives the motor forward (button I0), Q1 reverse (button I1), I2 stops. While one direction runs, the other button must be ignored: both contactors closed together would short the supply. (Use the other coil as an interlock contact.)', 'Q0 موتور را جلو (دکمهٔ I0) و Q1 عقب (دکمهٔ I1) می‌برد و I2 متوقف می‌کند. تا وقتی یک جهت کار می‌کند دکمهٔ جهت مخالف باید نادیده گرفته شود: بسته‌شدن هم‌زمان هر دو کنتاکتور منبع تغذیه را اتصال کوتاه می‌کند. (از کویل دیگر به‌عنوان کنتاکت قفل استفاده کن.)'),
    { inn: ['I0 Fwd', 'I1 Rev', 'I2 Stop'], out: ['Q0 Forward', 'Q1 Reverse'] },
    [seg([[0, 2], [1, 1], [0, 3], [2, 2], [0, 3], [4, 1], [0, 2], [2, 1], [0, 2]]), seg([[1, 1], [0, 3], [4, 1], [0, 2], [2, 1], [0, 4], [1, 2], [0, 2]])],
    'Q0 = (I0 | Q0) & !I2 & !Q1\nQ1 = (I1 | Q1) & !I2 & !Q0\n', { fuzz: { n: 3, seeds: [11, 12, 13, 14, 15, 16], min: 1, max: 10, total: 80 } });
  mk('P2b', L2('Push-on / push-off button', 'کلید فشاری روشن / خاموش'),
    L2('One button, two jobs. Each new PRESS of I0 flips the lamp Q0: on, then off, then on again. Holding the button down must flip the lamp only once, so you need the rising edge ^I0 (true for one scan when the button goes from released to pressed).', 'یک دکمه، دو کار. هر بار که I0 تازه فشرده می‌شود لامپ Q0 را برعکس کن: روشن، بعد خاموش، دوباره روشن. نگه‌داشتن دکمه باید لامپ را فقط یک بار عوض کند، پس به لبهٔ بالارو ^I0 نیاز داری (فقط برای یک اسکن، وقتی دکمه از رهاشده به فشرده می‌رود، درست است).'),
    { inn: ['I0 Button'], out: ['Q0 Lamp'] },
    [seg([[0, 2], [1, 10], [0, 3], [1, 1], [0, 3], [1, 5], [0, 2], [1, 1], [0, 2]]), seg([[1, 1], [0, 1], [1, 1], [0, 1], [1, 1], [0, 4], [1, 20], [0, 3]])],
    'Q0 = (Q0 & !^I0) | (!Q0 & ^I0)\n',
    { optional: true, after: 'P2', fuzz: { n: 1, seeds: [41, 42, 43, 44, 45], min: 1, max: 8, total: 80 } });
  mk('P2c', L2('Delayed start (your first timer)', 'استارت با تأخیر (اولین تایمر تو)'),
    L2('A forklift beacon Q0 must light only after the button I0 has been held for 2 s (20 scans, 1 scan = 100 ms) in a row. Let go early and the count starts again from zero; releasing the button switches the beacon off. Hint: a TON timer whose input is the button, and Q0 follows the timer.', 'چراغ گردان لیفتراک Q0 فقط وقتی روشن شود که دکمهٔ I0 ۲ ثانیه (۲۰ اسکن، هر اسکن ۱۰۰ میلی‌ثانیه) پشت‌سرهم نگه داشته شده باشد. اگر زودتر رها شود شمارش از صفر شروع می‌شود و با رها کردن دکمه چراغ خاموش می‌شود. راهنمایی: یک تایمر TON که ورودی‌اش دکمه است و Q0 از تایمر پیروی می‌کند.'),
    { inn: ['I0 Button'], out: ['Q0 Beacon'] },
    [seg([[0, 3], [1, 10], [0, 4], [1, 30], [0, 3]]), seg([[1, 19], [0, 3], [1, 20], [0, 2], [1, 21], [0, 2]]), seg([[0, 5], [1, 45], [0, 5], [1, 5], [0, 5]])],
    'TON T0, 20 = I0\nQ0 = T0\n',
    { fuzz: { n: 1, seeds: [71, 72, 73, 74], min: 5, max: 40, total: 220 } });
  mk('P3', L2('Traffic light', 'چراغ راهنمایی'),
    L2('While RUN (I0) is on: green Q2 for 3 s, then yellow Q1 for 1 s, then red Q0 for 3 s, then green again (forever). 1 scan = 100 ms, so 3 s = 30 scans. When RUN is off all lights are off and the cycle restarts from green. Hint: M bits as states + TON timers.', 'تا وقتی RUN (‏I0) روشن است: سبز Q2 به مدت ۳ ثانیه، بعد زرد Q1 به مدت ۱ ثانیه، بعد قرمز Q0 به مدت ۳ ثانیه و دوباره سبز (تکرار). هر اسکن ۱۰۰ میلی‌ثانیه است پس ۳ ثانیه = ۳۰ اسکن. وقتی RUN خاموش شود همه چراغ‌ها خاموش و چرخه از سبز شروع می‌شود. راهنما: بیت‌های M به‌عنوان حالت + تایمرهای TON.'),
    { inn: ['I0 Run'], out: ['Q0 Red', 'Q1 Yellow', 'Q2 Green'] },
    [seg([[1, 150]]), seg([[1, 50], [0, 10], [1, 100]]), seg([[0, 5], [1, 80]])],
    'SET M0 = I0 & !M0 & !M1 & !M2\nTON T0, 30 = M0\nSET M1 = T0\nRST M0 = T0\nTON T1, 10 = M1\nSET M2 = T1\nRST M1 = T1\nTON T2, 30 = M2\nSET M0 = T2\nRST M2 = T2\nRST M0 = !I0\nRST M1 = !I0\nRST M2 = !I0\nQ0 = M2\nQ1 = M1\nQ2 = M0\n',
    { fuzz: { n: 1, seeds: [21, 22, 23, 24], min: 20, max: 90, total: 260 } });
  mk('P3b', L2('Flasher (blinking lamp)', 'چشمک‌زن'),
    L2('While ENABLE (I0) is on, the lamp Q0 flashes: about 1 s (10 scans) dark, then 1 s lit, again and again. When I0 goes off the lamp goes off at once and the next start begins dark. Hint: two TON timers, one measuring the dark phase and one the lit phase, plus SET and RST.', 'تا وقتی ENABLE (‏I0) روشن است لامپ Q0 چشمک می‌زند: حدود ۱ ثانیه (۱۰ اسکن) خاموش، بعد ۱ ثانیه روشن، و همین‌طور تکرار. وقتی I0 خاموش شود لامپ فوراً خاموش می‌شود و شروع بعدی دوباره با خاموشی است. راهنما: دو تایمر TON که یکی فاز خاموش و دیگری فاز روشن را اندازه می‌گیرد، به‌علاوهٔ SET و RST.'),
    { inn: ['I0 Enable'], out: ['Q0 Lamp'] },
    [seg([[0, 3], [1, 60], [0, 5], [1, 30], [0, 3]]), seg([[1, 45], [0, 10], [1, 25]]), seg([[0, 5], [1, 9], [0, 3], [1, 50]])],
    'TON T0, 10 = I0 & !Q0\nTON T1, 10 = I0 & Q0\nSET Q0 = T0\nRST Q0 = T1 | !I0\n',
    { optional: true, after: 'P3', fuzz: { n: 1, seeds: [51, 52, 53, 54], min: 15, max: 60, total: 220 } });
  mk('P4', L2('Conveyor box counter', 'شمارندهٔ جعبه روی نوار نقاله'),
    L2('A sensor I0 pulses once per item on a conveyor. After 5 items open the gate Q0 for 2 s (20 scans) and start counting again from zero. RESET button I1 clears the count at any time. Hint: CTU with a RESET expression that also includes a timer.', 'سنسور I0 به ازای هر قطعه روی نوار نقاله یک پالس می‌دهد. بعد از ۵ قطعه دریچهٔ Q0 را ۲ ثانیه (۲۰ اسکن) باز کن و دوباره از صفر بشمار. دکمهٔ RESET (‏I1) هر وقت زده شود شمارش را پاک می‌کند. راهنما: CTU با عبارت RESET که شامل یک تایمر هم باشد.'),
    { inn: ['I0 Sensor', 'I1 Reset'], out: ['Q0 Gate'] },
    [seg([[0, 3]].concat(pulses(12, 30, 2))), seg([[0, 3]].concat(pulses(3, 30, 2)).concat([[2, 2], [0, 5]]).concat(pulses(5, 30, 2)).concat([[0, 30]]))],
    'TON T0, 20 = C0\nQ0 = C0\nCTU C0, 5 = I0 RESET I1 | T0\n',
    { extra: [seg([[0, 3]].concat(pulses(9, 40, 3)).concat([[2, 1], [0, 5]]).concat(pulses(6, 40, 3)))] });
  mk('P4b', L2('Stairwell light timer', 'تایمر چراغ راه‌پله'),
    L2('Pressing I0 turns the light Q0 on. It switches itself off 3 s (30 scans) after the LAST press: every new press starts the 3 s again, and button I1 turns the light off at once. Hint: a TON that runs only while the light is on and the button is NOT pressed.', 'فشردن I0 چراغ Q0 را روشن می‌کند. چراغ ۳ ثانیه (۳۰ اسکن) بعد از «آخرین» فشار خودش خاموش می‌شود: هر فشار تازه دوباره ۳ ثانیه را از اول شروع می‌کند و دکمهٔ I1 چراغ را فوراً خاموش می‌کند. راهنما: یک TON که فقط وقتی کار می‌کند که چراغ روشن و دکمه فشرده نباشد.'),
    { inn: ['I0 Button', 'I1 Cancel'], out: ['Q0 Light'] },
    [seg([[0, 3], [1, 2], [0, 20], [1, 1], [0, 45]]), seg([[0, 3], [1, 1], [0, 10], [2, 1], [0, 5], [1, 1], [0, 40]]), seg([[1, 3], [0, 35], [1, 1], [0, 3], [1, 1], [0, 40]])],
    'TON T0, 30 = Q0 & !I0\nQ0 = (I0 | Q0) & !T0 & !I1\n',
    { optional: true, after: 'P4', fuzz: { n: 2, seeds: [61, 62, 63, 64], min: 3, max: 40, total: 200 } });
  mk('P5', L2('Tank pump with leak alarm', 'پمپ مخزن با آلارم نشتی'),
    L2('Sensor I0 is ON when water is above the LOW mark, I1 is ON when water reaches the HIGH mark. Pump Q0 starts when the level falls below LOW and stops at HIGH. If the pump runs 5 s (50 scans) without reaching HIGH, there is a leak: stop the pump and latch alarm Q1 until the ACK button I2 is pressed.', 'سنسور I0 وقتی آب بالای نشانهٔ پایین است روشن است و I1 وقتی آب به نشانهٔ بالا برسد. پمپ Q0 وقتی سطح زیر نشانهٔ پایین بیاید روشن شود و در سطح بالا خاموش. اگر پمپ ۵ ثانیه (۵۰ اسکن) کار کند و به سطح بالا نرسد نشتی داریم: پمپ را خاموش کن و آلارم Q1 را نگه دار تا دکمهٔ تأیید I2 زده شود.'),
    { inn: ['I0 Low ok', 'I1 High', 'I2 Ack'], out: ['Q0 Pump', 'Q1 Alarm'] },
    [seg([[0, 10], [1, 10], [3, 5], [1, 10], [0, 12], [1, 6], [3, 4]]), seg([[0, 70], [4, 3], [0, 5]]), seg([[1, 5], [0, 5], [1, 5], [3, 5], [0, 20], [1, 3], [3, 3]])],
    'Q0 = (!I0 | Q0) & !I1 & !Q1\nTON T0, 50 = Q0\nSET Q1 = T0\nRST Q1 = I2\n',
    { extra: [seg([[0, 49], [1, 10], [3, 4], [1, 20], [0, 60], [4, 2], [0, 55], [4, 2], [0, 10]])] });

  // ---- running and judging ----
  var ST_REFS = {"P2c": "TON(T0, 20, I0);\nQ0 := T0;\n", "P1": "Q0 := (I0 OR Q0) AND NOT I1;\n", "P2": "Q0 := (I0 OR Q0) AND NOT I2 AND NOT Q1;\nQ1 := (I1 OR Q1) AND NOT I2 AND NOT Q0;\n", "P3": "IF I0 AND NOT M0 AND NOT M1 AND NOT M2 THEN M0 := TRUE; END_IF;\nTON(T0, 30, M0);\nIF T0 THEN M1 := TRUE; M0 := FALSE; END_IF;\nTON(T1, 10, M1);\nIF T1 THEN M2 := TRUE; M1 := FALSE; END_IF;\nTON(T2, 30, M2);\nIF T2 THEN M0 := TRUE; M2 := FALSE; END_IF;\nIF NOT I0 THEN M0 := FALSE; M1 := FALSE; M2 := FALSE; END_IF;\nQ0 := M2;\nQ1 := M1;\nQ2 := M0;\n", "P4": "TON(T0, 20, C0);\nQ0 := C0;\nCTU(C0, 5, I0, I1 OR T0);\n", "P1b": "Q0 := I0 AND I1 AND NOT I2;\n", "P2b": "IF RISE(I0) THEN Q0 := NOT Q0; END_IF;\n", "P3b": "TON(T0, 10, I0 AND NOT Q0);\nTON(T1, 10, I0 AND Q0);\nIF T0 THEN Q0 := TRUE; END_IF;\nIF T1 OR NOT I0 THEN Q0 := FALSE; END_IF;\n", "P4b": "TON(T0, 30, Q0 AND NOT I0);\nQ0 := (I0 OR Q0) AND NOT T0 AND NOT I1;\n", "P5": "Q0 := (NOT I0 OR Q0) AND NOT I1 AND NOT Q1;\nTON(T0, 50, Q0);\nIF T0 THEN Q1 := TRUE; END_IF;\nIF I2 THEN Q1 := FALSE; END_IF;\n", "P6": "Q0 := (NOT I0 OR Q0) AND NOT I1 AND NOT Q1;\nTON(T0, 50, Q0);\nIF T0 THEN Q1 := TRUE; END_IF;\nIF I2 THEN Q1 := FALSE; END_IF;\n", "P7": "IF I3 THEN M0 := TRUE; END_IF;\nIF I4 THEN M1 := TRUE; END_IF;\nIF I5 THEN M2 := TRUE; END_IF;\nTON(T0, 8, (I0 OR I1 OR I2) AND NOT Q0 AND NOT Q1);\nQ0 := (Q0 OR T0 AND ((I0 AND (M1 OR M2)) OR (I1 AND M2))) AND NOT (I1 AND M1) AND NOT I2 AND NOT Q1;\nQ1 := (Q1 OR T0 AND ((I2 AND (M1 OR M0)) OR (I1 AND M0))) AND NOT (I1 AND M1) AND NOT I0 AND NOT Q0;\nIF I0 THEN M0 := FALSE; END_IF;\nIF I1 THEN M1 := FALSE; END_IF;\nIF I2 THEN M2 := FALSE; END_IF;\n"};
  function runTimeline(prog, tl) { var m = new Machine(prog), out = [], i; for (i = 0; i < tl.length; i++) out.push(m.scan(tl[i])); return out; }
  function allTimelines(task) { var tl = task.tests.slice(); return tl; }
  function robustTimelines(task) { var r = task.extra.slice(); if (task.fuzz) r = r.concat(fuzz(task.fuzz.n, task.fuzz.seeds, task.fuzz.min, task.fuzz.max, task.fuzz.total)); return r; }
  var _ref = {};
  function refProg(task) { return _ref[task.id] || (_ref[task.id] = assemble(task.ref)); }
  // compare with tolerance: scans where the expected output changes (±1 scan) may differ — a timer that is one scan early/late is fine
  function compareRun(exp, got) {
    for (var i = 0; i < exp.length; i++) {
      if (exp[i] === got[i]) continue;
      var near = (i > 0 && exp[i - 1] !== exp[i]) || (i + 1 < exp.length && exp[i + 1] !== exp[i]) || (i > 1 && exp[i - 2] !== exp[i - 1]) || (i + 2 < exp.length && exp[i + 2] !== exp[i + 1]);
      if (!near) return { scan: i + 1, exp: exp[i], got: got[i] };
    }
    return null;
  }
  function judgeSet(prog, task, tls) {
    var ref = refProg(task), res = [];
    tls.forEach(function (tl, n) { var exp = runTimeline(ref, tl), got = runTimeline(prog, tl), d = compareRun(exp, got); res.push({ n: n + 1, verdict: d ? 'WA' : 'AC', scan: d && d.scan, exp: d && d.exp, got: d && d.got, scans: tl.length }); });
    return res;
  }
  function build(src, lang) { return lang === 'st' ? assembleST(src) : assemble(src); }
  function stPar(task) { var a = assembleST(task.stRef || ''); return a.ok ? a.size : null; }
  function judge(task, src, lang) {
    if (task.stOnly && lang !== 'st') return { stage: 'asm', errors: [{ line: 1, en: 'this mission uses analog values: switch the language to Structured Text' }], ok: false };
    if (task.plant) return judgePlant(task, src, lang);
    var a = build(src, lang); if (!a.ok) return { stage: 'asm', errors: a.errors, ok: false };
    var tests = judgeSet(a, task, allTimelines(task)), ok = tests.every(function (x) { return x.verdict === 'AC'; });
    var robust = ok && judgeSet(a, task, robustTimelines(task)).every(function (x) { return x.verdict === 'AC'; });
    var par = lang === 'st' && stPar(task) != null ? stPar(task) : refProg(task).size;
    return { stage: 'run', lang: lang === 'st' ? 'st' : 'ld', ok: ok, robust: robust, tests: tests, rungs: a.size, par: par, stars: [ok, robust, ok && a.size <= par + 1] };
  }

  // ---- plant (closed-loop) missions: a simulated machine reads your outputs and drives your inputs ----
  function tankScenario(name, leak) {
    return { name: name, len: leak ? 420 : 500,
      init: function () { return { level: 50, leakOn: 0, pumpStarts: 0, lastPump: 0, alarmSeen: 0 }; },
      inputs: function (st, sc) { var ack = leak && sc >= 320 && sc < 324 ? 1 : 0; return (st.level >= 20 ? 1 : 0) | (st.level >= 80 ? 2 : 0) | (ack ? 4 : 0); },
      step: function (st, Q, sc) {
        var pump = Q & 1; if (pump && !st.lastPump) st.pumpStarts++; st.lastPump = pump; if (Q & 2) st.alarmSeen = 1;
        st.leakOn = leak && sc >= 100 && sc < 300 ? 1 : 0;
        st.level += (pump ? 3 : 0) - 0.5 - (st.leakOn ? 3.5 : 0); if (st.level < 0) st.level = 0; if (st.level > 100) st.level = 100;
      },
      check: function (st, sc, Q) {
        if (!leak) { if (st.level <= 0) return 'the tank ran dry'; if (st.level >= 100) return 'the tank overflowed'; if (Q & 2) return 'false alarm: nothing is leaking'; }
        else { st.both = (Q & 1) && (Q & 2) ? (st.both || 0) + 1 : 0; if (st.both >= 2) return 'the pump keeps running while the alarm is on'; if (sc === 280 && !st.alarmSeen) return 'the leak went undetected (no alarm by 28 s)'; if (sc === 340 && (Q & 2)) return 'the alarm is still on after ACK'; }
        return null;
      },
      end: function (st) { if (!leak && st.pumpStarts < 3) return 'the pump hardly ever ran'; if (leak && st.level < 18) return 'after ACK the tank should refill'; return null; },
      view: function (st) { return { kind: 'tank', level: st.level, leak: st.leakOn }; } };
  }
  // analog level control: AI0 = tank level (0..100), AQ0 = inlet valve opening (0..100 %). Demand drains the tank.
  function levelScenario(name, demand, band, settle, len, steps) {
    return { name: name, len: len,
      init: function () { return { level: 20, lastStep: 0 }; },
      inputs: function () { return 0; },
      analog: function (st) { return [Math.round(st.level)]; },
      step: function (st, Q, sc, m) { st.level += (m.AQ[0] || 0) * 0.04 - demand(sc); if (st.level < 0) st.level = 0; if (st.level > 100) st.level = 100; },
      check: function (st, sc) {
        if (st.level <= 0) return 'the tank ran dry'; if (st.level >= 100) return 'the tank overflowed';
        var exempt = sc < settle; steps.forEach(function (t0) { if (sc >= t0 && sc < t0 + 40) exempt = true; });
        if (!exempt && Math.abs(st.level - 50) > band) return 'the level left the band 50 ± ' + band + ' (it is ' + st.level.toFixed(1) + ')';
        return null;
      },
      end: function () { return null; },
      view: function (st, m) { return { kind: 'tank', level: st.level, leak: 0, setpoint: 50 }; } };
  }
  function liftScenario(name, calls) {
    return { name: name, len: calls[calls.length - 1][0] + 220,
      init: function () { return { pos: 0, served: calls.map(function () { return 0; }), idle: 0, dwell: 0 }; },
      inputs: function (st, sc) {
        var m = 0, f; if (st.pos % 10 === 0) m |= 1 << (st.pos / 10);
        calls.forEach(function (c) { if (sc >= c[0] && sc < c[0] + 3) m |= 8 << c[1]; }); return m;
      },
      step: function (st, Q, sc) {
        if (Q & 1) st.pos++; if (Q & 2) st.pos--;
        st.dwell = st.pos % 10 === 0 && !(Q & 3) ? st.dwell + 1 : 0;
        calls.forEach(function (c, i) { if (!st.served[i] && sc >= c[0] && st.pos === c[1] * 10 && st.dwell >= 5) st.served[i] = sc + 1; });
        st.idle = (Q & 3) ? 0 : st.idle + 1;
      },
      check: function (st, sc, Q) {
        if ((Q & 3) === 3) return 'both directions are on: short circuit';
        if (st.pos < 0 || st.pos > 20) return 'the car left the shaft';
        for (var i = 0; i < calls.length; i++) if (!st.served[i] && sc > calls[i][0] + 150) return 'the call from floor ' + calls[i][1] + ' was not served within 15 s';
        return null;
      },
      end: function (st) { return st.idle < 10 ? 'the car must stop when all calls are served' : null; },
      view: function (st) { return { kind: 'lift', pos: st.pos }; } };
  }
  function newSim(sc) { return { sc: sc, st: sc.init(), scans: 0, msg: null, at: 0 }; }
  function simScan(sim, m) {
    var sc = sim.sc, mask = sc.inputs(sim.st, sim.scans), Q = m.scan(mask, sc.analog ? sc.analog(sim.st, sim.scans) : null); sc.step(sim.st, Q, sim.scans, m);
    var msg = sc.check(sim.st, sim.scans, Q); sim.scans++; if (msg && !sim.msg) { sim.msg = msg; sim.at = sim.scans; }
    return sim;
  }
  function runSim(prog, sc) { var sim = newSim(sc), m = new Machine(prog); while (sim.scans < sc.len && !sim.msg) simScan(sim, m); if (!sim.msg) { var e = sc.end(sim.st); if (e) { sim.msg = e; sim.at = sim.scans; } } return sim; }
  function plantTasks() {
    mk('P8', L2('Level control with a valve (analog)', 'کنترل سطح با شیر (آنالوگ)'),
      L2('Analog values! AI0 is the tank level (0–100) and AQ0 is the inlet valve opening (0–100 %): AQ0 := some integer expression. A consumer drains the tank; scenario 1 has constant demand and you must keep the level within 50 ± 8 after the first 6 s. Hidden scenario 2 changes the demand twice and the band shrinks to 50 ± 3 (40 scans are allowed to settle after each change). The valve adds 0.04 level per scan per percent: an on/off valve will swing too much; use a number proportional to the error N0 := 50 - AI0. Structured Text only (integers: + - * / MOD, comparisons, N0–N15 are integer variables).', 'مقدار آنالوگ! AI0 سطح مخزن (۰ تا ۱۰۰) و AQ0 باز بودن شیر ورودی (۰ تا ۱۰۰ درصد) است: AQ0 := یک عبارت صحیح. مصرف‌کننده مخزن را خالی می‌کند؛ سناریو ۱ مصرف ثابت دارد و بعد از ۶ ثانیه اول باید سطح را در ۵۰ ± ۸ نگه داری. سناریو پنهان ۲ دو بار مصرف را عوض می‌کند و باند به ۵۰ ± ۳ تنگ می‌شود (بعد از هر تغییر ۴۰ اسکن فرصت داری). شیر در هر اسکن به ازای هر درصد ۰٫۰۴ به سطح اضافه می‌کند: شیر روشن/خاموش زیادی نوسان می‌کند؛ عددی متناسب با خطا بده: ‏N0 := 50 - AI0. فقط Structured Text (عدد صحیح: ‏+ - * / MOD، مقایسه‌ها؛ ‏N0 تا N15 متغیر صحیح‌اند).'),
      { inn: [], out: [], analog: { ai: ['AI0 Level'], aq: ['AQ0 Valve'] } }, [], '',
      { stOnly: true, plant: [
        levelScenario(L2('Constant demand', 'مصرف ثابت'), function () { return 1; }, 8, 60, 300, []),
        levelScenario(L2('Hidden: demand steps up and down', 'پنهان: مصرف بالا و پایین می‌رود'), function (sc) { return sc < 150 ? 1 : sc < 300 ? 1.8 : 0.6; }, 3, 60, 450, [150, 300])] });
    mk('P6', L2('Tank plant (closed loop)', 'مخزن واقعی (حلقه‌بسته)'),
      L2('Now the machine is simulated: your pump Q0 fills a tank, a consumer drains it, and the sensors I0 (above LOW) and I1 (at HIGH) follow the real water level. Keep the level between the marks without overflow, and when a leak appears (pump cannot keep up for 5 s) stop the pump and latch the alarm Q1 until ACK (I2). Scenario 2 has a leak.', 'حالا ماشین شبیه‌سازی می‌شود: پمپ Q0 مخزن را پر می‌کند، مصرف‌کننده آن را خالی می‌کند و سنسورهای I0 (بالای LOW) و I1 (در HIGH) از سطح واقعی آب پیروی می‌کنند. سطح را بین نشانه‌ها نگه دار؛ وقتی نشتی پیدا شد (پمپ ۵ ثانیه نتواند جبران کند) پمپ را خاموش و آلارم Q1 را تا ACK (‏I2) نگه دار. سناریوی ۲ نشتی دارد.'),
      { inn: ['I0 Low ok', 'I1 High', 'I2 Ack'], out: ['Q0 Pump', 'Q1 Alarm'] }, [],
      'Q0 = (!I0 | Q0) & !I1 & !Q1\nTON T0, 50 = Q0\nSET Q1 = T0\nRST Q1 = I2\n',
      { plant: [tankScenario(L2('Normal operation', 'کار عادی'), 0), tankScenario(L2('A leak appears', 'نشتی پیدا می‌شود'), 1)] });
    mk('P7', L2('Three-floor elevator', 'آسانسور سه‌طبقه'),
      L2('Floor sensors I0–I2 are on when the car is exactly at that floor; call buttons I3–I5 are short pulses. Drive the car with Q0 (up) and Q1 (down). Serve every call within 15 s: stop at the floor and stand still for at least 0.5 s (5 scans) so the doors can open. Never run both directions, never leave the shaft. Remember pending calls in M bits. Pass the second hidden scenario too for the second star.', 'سنسورهای طبقه I0 تا I2 وقتی کابین دقیقاً در آن طبقه است روشن‌اند؛ دکمه‌های فراخوان I3 تا I5 پالس کوتاه‌اند. کابین را با Q0 (بالا) و Q1 (پایین) برران. هر فراخوان را ظرف ۱۵ ثانیه جواب بده: در طبقه بایست و دست‌کم ۰٫۵ ثانیه (۵ اسکن) بی‌حرکت بمان تا درها باز شوند، هرگز دو جهت را با هم روشن نکن و از چاه بیرون نرو. فراخوان‌های منتظر را در بیت‌های M نگه دار. برای ستارهٔ دوم سناریوی پنهان دوم را هم پاس کن.'),
      { inn: ['I0 Floor 0', 'I1 Floor 1', 'I2 Floor 2', 'I3 Call 0', 'I4 Call 1', 'I5 Call 2'], out: ['Q0 Up', 'Q1 Down'] }, [],
      'SET M0 = I3\nSET M1 = I4\nSET M2 = I5\nTON T0, 8 = (I0 | I1 | I2) & !Q0 & !Q1\nQ0 = (Q0 | T0 & ((I0 & (M1 | M2)) | (I1 & M2))) & !(I1 & M1) & !I2 & !Q1\nQ1 = (Q1 | T0 & ((I2 & (M1 | M0)) | (I1 & M0))) & !(I1 & M1) & !I0 & !Q0\nRST M0 = I0\nRST M1 = I1\nRST M2 = I2\n',
      { plant: [liftScenario(L2('Rush hour', 'ساعت شلوغی'), [[10, 2], [15, 0], [80, 1], [200, 0], [205, 2], [320, 1]]), liftScenario(L2('Hidden: crossing calls', 'پنهان: فراخوان‌های متقاطع'), [[5, 1], [7, 2], [9, 0], [100, 2], [104, 1], [250, 0]])] });
  }
  plantTasks();
  ST_REFS.P8 = 'N0 := 50 - AI0;\nAQ0 := 25 + 10 * N0;\n';
  T.forEach(function (t) { t.stRef = ST_REFS[t.id]; });
  function judgePlant(task, src, lang) {
    var a = build(src, lang); if (!a.ok) return { stage: 'asm', errors: a.errors, ok: false };
    var tests = task.plant.map(function (sc, n) { var sim = runSim(a, sc); return { n: n + 1, verdict: sim.msg ? 'WA' : 'AC', msg: sim.msg, scan: sim.at, name: sc.name }; });
    var ok = tests[0].verdict === 'AC', all = tests.every(function (x) { return x.verdict === 'AC'; }), par = lang === 'st' && stPar(task) != null ? stPar(task) : refProg(task).size;
    return { stage: 'run', lang: lang === 'st' ? 'st' : 'ld', plant: true, ok: ok, robust: all, tests: tests, rungs: a.size, par: par, stars: [ok, all, all && a.size <= par + 2] };
  }
  function bits(mask, n) { var s = ''; for (var i = n - 1; i >= 0; i--) s += (mask >> i) & 1; return s; }

  return { LIM: LIM, TICK_MS: TICK_MS, assemble: assemble, assembleST: assembleST, Machine: Machine, TASKS: T, judge: judge, runTimeline: runTimeline, robustTimelines: robustTimelines, newSim: newSim, simScan: simScan, runSim: runSim, bits: bits, refProg: refProg };
});
