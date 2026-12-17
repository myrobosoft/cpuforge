/*
 * arm.js — a classic 32-bit ARM (ARMv4, ARM state) subset: real 32-bit opcodes, assembler, simulator. No DOM.
 * Conditional execution on every instruction, barrel shifter, load/store, block transfers, BL/BX, MUL.
 * Simplifications: flat 64 KB RAM (program at 0), SWI 0 = stop, SWI 1 = output R0, SWI 2 = read input into R0, no Thumb, no interrupts.
 * Cycle counts follow the ARM7TDMI documentation for zero-wait-state memory (approximate).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Arm = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MEM = 65536, MAX_CYCLES = 3000000;
  var CONDS = { eq: 0, ne: 1, cs: 2, hs: 2, cc: 3, lo: 3, mi: 4, pl: 5, vs: 6, vc: 7, hi: 8, ls: 9, ge: 10, lt: 11, gt: 12, le: 13, al: 14 };
  var DP = { and: 0, eor: 1, sub: 2, rsb: 3, add: 4, adc: 5, sbc: 6, rsc: 7, tst: 8, teq: 9, cmp: 10, cmn: 11, orr: 12, mov: 13, bic: 14, mvn: 15 };
  var DPN = Object.keys(DP);
  var SHIFTS = { lsl: 0, lsr: 1, asr: 2, ror: 3 };
  var LMODES = { ia: 1, ib: 1, da: 1, db: 1, fd: 1, ed: 1, fa: 1, ea: 1 };

  function regNum(s) {
    s = String(s || '').trim().toLowerCase(); var m = /^r(\d+)$/.exec(s); if (m && +m[1] < 16) return +m[1];
    var al = { sp: 13, lr: 14, pc: 15, fp: 11, ip: 12, sl: 10, sb: 9 }; return al[s] !== undefined ? al[s] : -1;
  }
  function encImm(v) { v = v >>> 0; for (var rot = 0; rot < 16; rot++) { var r = rot === 0 ? v : ((v << (2 * rot)) | (v >>> (32 - 2 * rot))) >>> 0; if (r <= 255) return { rot: rot, imm: r }; } return null; }
  function ror32(v, n) { n &= 31; return n ? ((v >>> n) | (v << (32 - n))) >>> 0 : v >>> 0; }
  function splitOps(s) { var out = [], d = 0, cur = ''; for (var i = 0; i < s.length; i++) { var c = s[i]; if (c === '[' || c === '{') d++; if (c === ']' || c === '}') d--; if (c === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur.trim()); return out; }

  function parseMnemonic(w) {
    w = w.toLowerCase(); var m, i;
    function cnd(s) { return s === '' ? 14 : CONDS[s] !== undefined ? CONDS[s] : -1; }
    if ((m = /^b([a-z]{0,2})$/.exec(w)) && cnd(m[1]) >= 0) return { kind: 'b', link: false, cond: cnd(m[1]) };
    if ((m = /^bl([a-z]{0,2})$/.exec(w)) && cnd(m[1]) >= 0) return { kind: 'b', link: true, cond: cnd(m[1]) };
    if ((m = /^bx([a-z]{0,2})$/.exec(w)) && cnd(m[1]) >= 0) return { kind: 'bx', cond: cnd(m[1]) };
    if ((m = /^(swi|svc)([a-z]{0,2})$/.exec(w)) && cnd(m[2]) >= 0) return { kind: 'swi', cond: cnd(m[2]) };
    if ((m = /^(push|pop)([a-z]{0,2})$/.exec(w)) && cnd(m[2]) >= 0) return { kind: 'stack', op: m[1], cond: cnd(m[2]) };
    if ((m = /^nop([a-z]{0,2})$/.exec(w)) && cnd(m[1]) >= 0) return { kind: 'nop', cond: cnd(m[1]) };
    if ((m = /^(ldm|stm)([a-z]{2})?([a-z]{2})?$/.exec(w))) {
      var parts = [m[2] || '', m[3] || ''], mode = null, cd = 14, bad = false;
      parts.forEach(function (p) { if (!p) return; if (LMODES[p]) mode = p; else if (CONDS[p] !== undefined) cd = CONDS[p]; else bad = true; });
      if (!bad) return { kind: 'block', load: m[1] === 'ldm', mode: mode || 'ia', cond: cd };
    }
    if ((m = /^(ldr|str)(.*)$/.exec(w))) {
      var rest = m[2], mm;
      if ((mm = /^(b)?([a-z]{2})?$/.exec(rest)) && (!mm[2] || CONDS[mm[2]] !== undefined)) return { kind: 'mem', load: m[1] === 'ldr', byte: !!mm[1], cond: mm[2] ? CONDS[mm[2]] : 14 };
      if ((mm = /^([a-z]{2})(b)$/.exec(rest)) && CONDS[mm[1]] !== undefined) return { kind: 'mem', load: m[1] === 'ldr', byte: true, cond: CONDS[mm[1]] };
    }
    if ((m = /^(mul|mla)(s)?([a-z]{2})?$/.exec(w)) && (!m[3] || CONDS[m[3]] !== undefined)) return { kind: 'mul', acc: m[1] === 'mla', S: !!m[2], cond: m[3] ? CONDS[m[3]] : 14 };
    if ((m = /^(mul|mla)([a-z]{2})(s)$/.exec(w)) && CONDS[m[2]] !== undefined) return { kind: 'mul', acc: m[1] === 'mla', S: true, cond: CONDS[m[2]] };
    for (i = 0; i < DPN.length; i++) {
      var op = DPN[i]; if (w.indexOf(op) !== 0) continue; var rest2 = w.slice(op.length), r2;
      if ((r2 = /^(s)?([a-z]{2})?$/.exec(rest2)) && (!r2[2] || CONDS[r2[2]] !== undefined)) return { kind: 'dp', op: op, S: !!r2[1], cond: r2[2] ? CONDS[r2[2]] : 14 };
      if ((r2 = /^([a-z]{2})(s)$/.exec(rest2)) && CONDS[r2[1]] !== undefined) return { kind: 'dp', op: op, S: true, cond: CONDS[r2[1]] };
    }
    return null;
  }

  function assemble(src) {
    var lines = String(src).split('\n'), errors = [], labels = {}, equs = {}, items = [], addr = 0, i;
    function err(l, m) { errors.push({ line: l, en: m }); }
    function num(s, l, final) {
      s = String(s).trim().replace(/^#/, ''); var m;
      if (equs[s] !== undefined) return equs[s];
      if (/^-?0x[0-9a-f]+$/i.test(s)) return parseInt(s, 16); if (/^0b[01]+$/i.test(s)) return parseInt(s.slice(2), 2); if (/^-?\d+$/.test(s)) return parseInt(s, 10);
      if ((m = /^'(.)'$/.exec(s))) return m[1].charCodeAt(0);
      if (/^[A-Za-z_.]\w*$/.test(s)) { if (labels[s] !== undefined) return labels[s]; if (final) { err(l, 'Unknown label or name "' + s + '"'); return 0; } return null; }
      err(l, 'Cannot understand the value "' + s + '"'); return 0;
    }
    for (i = 0; i < lines.length; i++) {
      var ln = lines[i].replace(/@.*/, '').replace(/;.*/, '').replace(/\/\/.*/, '').trim(); if (!ln) continue;
      var lm; while ((lm = /^([A-Za-z_]\w*):\s*(.*)$/.exec(ln))) { if (labels[lm[1]] !== undefined) err(i + 1, 'Duplicate label ' + lm[1]); labels[lm[1]] = addr; ln = lm[2].trim(); }
      if (!ln) continue;
      var em = /^\.equ\s+(\w+)\s*[=,]\s*(.+)$/i.exec(ln); if (em) { var ev = num(em[2], i + 1, false); if (ev !== null) equs[em[1]] = ev; continue; }
      var mm = /^(\.?\w+)\s*(.*)$/.exec(ln), op = mm[1].toLowerCase(), rest = mm[2];
      if (op === '.word') { var ws = splitOps(rest); addr = (addr + 3) & ~3; items.push({ line: i + 1, dir: 'word', args: ws, addr: addr }); addr += 4 * ws.length; continue; }
      if (op === '.byte') { var bs = splitOps(rest); items.push({ line: i + 1, dir: 'byte', args: bs, addr: addr }); addr += bs.length; continue; }
      if (op === '.space' || op === '.skip') { var n = num(rest, i + 1, false) || 0; items.push({ line: i + 1, dir: 'space', n: n, addr: addr }); addr += n; continue; }
      if (op === '.align') { addr = (addr + 3) & ~3; continue; }
      if (/^\.(text|global|globl|data|thumb|arm|code)$/.test(op)) continue;
      addr = (addr + 3) & ~3;
      items.push({ line: i + 1, op: op, ops: splitOps(rest), addr: addr, text: ln }); addr += 4;
    }
    // labels placed before an instruction must point at its aligned address
    items.forEach(function (it) { if (it.op) Object.keys(labels).forEach(function (k) { if (labels[k] > it.addr - 4 && labels[k] < it.addr && labels[k] % 4) labels[k] = it.addr; }); });
    var codeEnd = (addr + 3) & ~3, pool = [], bytes = [];
    function wr32(a, v) { v >>>= 0; bytes[a] = v & 255; bytes[a + 1] = (v >>> 8) & 255; bytes[a + 2] = (v >>> 16) & 255; bytes[a + 3] = (v >>> 24) & 255; }
    function operand2(ops, from, l, st) {
      var o = ops[from]; if (o === undefined) { err(l, 'Missing operand'); return { bits: 0, I: 0 }; }
      if (o[0] === '#' || /^[-\d]/.test(o)) {
        var v = num(o, l, true) >>> 0, e = encImm(v);
        if (!e) { if (st && st.flip) { var e2 = encImm((~v) >>> 0); if (e2) { st.flipped = true; return { bits: (e2.rot << 8) | e2.imm, I: 1 }; } } err(l, 'The constant ' + (v | 0) + ' cannot be encoded: an ARM immediate is an 8-bit value rotated by an even number of bits. Use another value, build it with several instructions, or LDR Rx, =value.'); return { bits: 0, I: 1 }; }
        return { bits: (e.rot << 8) | e.imm, I: 1 };
      }
      var rm = regNum(o); if (rm < 0) { err(l, 'Expected a register or #constant, got "' + o + '"'); return { bits: 0, I: 0 }; }
      var sh = ops[from + 1]; if (!sh) return { bits: rm, I: 0 };
      var sm = /^(lsl|lsr|asr|ror|rrx)\s*(.*)$/i.exec(sh); if (!sm) { err(l, 'Unknown shift "' + sh + '"'); return { bits: rm, I: 0 }; }
      var t = sm[1].toLowerCase(); if (t === 'rrx') return { bits: (3 << 5) | rm, I: 0 };
      var amt = sm[2].trim(), rs = regNum(amt);
      if (rs >= 0) return { bits: (rs << 8) | (SHIFTS[t] << 5) | 0x10 | rm, I: 0 };
      var k = num(amt, l, true);
      if (t === 'lsl') { if (k < 0 || k > 31) err(l, 'LSL amount must be 0-31'); }
      else { if (k < 1 || k > 32) err(l, t.toUpperCase() + ' amount must be 1-32'); if (k === 32 && t !== 'ror') k = 0; if (t === 'ror' && k === 32) err(l, 'ROR amount must be 1-31'); }
      return { bits: ((k & 31) << 7) | (SHIFTS[t] << 5) | rm, I: 0 };
    }
    items.forEach(function (it) {
      var l = it.line, a = it.addr;
      if (it.dir === 'word') { it.args.forEach(function (s, k) { wr32(a + 4 * k, num(s, l, true)); }); return; }
      if (it.dir === 'byte') { it.args.forEach(function (s, k) { bytes[a + k] = num(s, l, true) & 255; }); return; }
      if (it.dir === 'space') { for (var z = 0; z < it.n; z++) bytes[a + z] = 0; return; }
      var p = parseMnemonic(it.op), ops = it.ops, w = 0;
      if (!p) { err(l, 'Unknown instruction "' + it.op + '"'); return; }
      function R(s) { var r = regNum(s); if (r < 0) { err(l, 'Expected a register r0-r15, got "' + s + '"'); return 0; } return r; }
      var cond = p.cond << 28;
      if (p.kind === 'nop') w = (cond | 0x01A00000) >>> 0;
      else if (p.kind === 'dp') {
        var opc = DP[p.op], Rd = 0, Rn = 0, o2, S = p.S ? 1 : 0, st = {};
        if (p.op === 'mov' || p.op === 'mvn') {
          if (ops.length < 2) err(l, p.op.toUpperCase() + ' needs a destination and a source');
          Rd = R(ops[0]); st.flip = true;
          if (ops[1] && ops[1][0] === '=') { err(l, 'Use LDR Rx, =value for literal loads'); o2 = { bits: 0, I: 0 }; } else o2 = operand2(ops, 1, l, st);
          if (st.flipped) opc = p.op === 'mov' ? DP.mvn : DP.mov;
        } else if (opc >= 8 && opc <= 11) { Rn = R(ops[0]); o2 = operand2(ops, 1, l, null); S = 1; }
        else { if (ops.length < 2) err(l, p.op.toUpperCase() + ' needs operands'); if (ops.length === 2) { Rd = R(ops[0]); Rn = Rd; o2 = operand2(ops, 1, l, null); } else { Rd = R(ops[0]); Rn = R(ops[1]); o2 = operand2(ops, 2, l, null); } }
        w = (cond | (o2.I << 25) | (opc << 21) | (S << 20) | (Rn << 16) | (Rd << 12) | o2.bits) >>> 0;
      }
      else if (p.kind === 'mul') {
        var d = R(ops[0]), m = R(ops[1]), s = R(ops[2]), ac = 0; if (p.acc) ac = R(ops[3]); if (d === m) err(l, 'MUL: Rd and Rm must be different registers on ARMv4');
        w = (cond | (p.acc ? 1 << 21 : 0) | (p.S ? 1 << 20 : 0) | (d << 16) | (ac << 12) | (s << 8) | 0x90 | m) >>> 0;
      }
      else if (p.kind === 'b') {
        var t = num(ops[0], l, true), off = (t - (a + 8)) / 4; if (t % 4) err(l, 'Branch target is not word aligned');
        if (off < -8388608 || off > 8388607) err(l, 'Branch target too far'); w = (cond | 0x0A000000 | (p.link ? 0x01000000 : 0) | (off & 0xFFFFFF)) >>> 0;
      }
      else if (p.kind === 'bx') w = (cond | 0x012FFF10 | R(ops[0])) >>> 0;
      else if (p.kind === 'swi') w = (cond | 0x0F000000 | (num(ops[0] || '0', l, true) & 0xFFFFFF)) >>> 0;
      else if (p.kind === 'stack' || p.kind === 'block') {
        var load, mode, base, wb, listTxt;
        if (p.kind === 'stack') { load = p.op === 'pop'; mode = load ? 'ia' : 'db'; base = 13; wb = true; listTxt = ops[0]; }
        else { load = p.load; var bt = ops[0] || ''; wb = /!$/.test(bt); base = R(bt.replace('!', '')); listTxt = ops[1];
          var map = load ? { ia: 'ia', ib: 'ib', da: 'da', db: 'db', fd: 'ia', ed: 'ib', fa: 'da', ea: 'db' } : { ia: 'ia', ib: 'ib', da: 'da', db: 'db', fd: 'db', ed: 'da', fa: 'ib', ea: 'ia' }; mode = map[p.mode]; }
        var lm2 = /^\{(.*)\}$/.exec(listTxt || ''); if (!lm2) { err(l, 'Expected a register list like {R4, R5, LR}'); return; }
        var mask = 0; lm2[1].split(',').forEach(function (x) { x = x.trim(); if (!x) return; var rg = /^(\w+)-(\w+)$/.exec(x); if (rg) { for (var q = R(rg[1]); q <= R(rg[2]); q++) mask |= 1 << q; } else mask |= 1 << R(x); });
        if (!mask) err(l, 'The register list is empty');
        var PU = { ia: [0, 1], ib: [1, 1], da: [0, 0], db: [1, 0] }[mode];
        w = (cond | 0x08000000 | (PU[0] << 24) | (PU[1] << 23) | (wb ? 1 << 21 : 0) | (load ? 1 << 20 : 0) | (base << 16) | mask) >>> 0;
      }
      else if (p.kind === 'mem') {
        var Rt = R(ops[0]), L = p.load ? 1 : 0, B = p.byte ? 1 : 0, w0 = cond | 0x04000000 | (L << 20) | (B << 22) | (Rt << 12), tx = ops[1] || '';
        var lit = /^=(.+)$/.exec(tx);
        if (lit) {
          if (!p.load) { err(l, 'LDR Rx, =value only works for loads'); return; }
          var lv = num(lit[1], l, true) >>> 0, e3 = encImm(lv);
          if (e3) w = (cond | 0x03A00000 | (Rt << 12) | (e3.rot << 8) | e3.imm) >>> 0;
          else { var e4 = encImm((~lv) >>> 0); if (e4) w = (cond | 0x03E00000 | (Rt << 12) | (e4.rot << 8) | e4.imm) >>> 0;
            else { var pi = pool.indexOf(lv); if (pi < 0) { pool.push(lv); pi = pool.length - 1; } var la = codeEnd + 4 * pi, offp = la - (a + 8); if (offp > 4095) err(l, 'Literal pool is too far away'); w = (w0 | (1 << 24) | (1 << 23) | (15 << 16) | (offp & 0xFFF)) >>> 0; } }
        } else {
          var bm = /^\[\s*([^,\]]+)\s*(?:,\s*(.*?))?\s*\](!)?$/.exec(tx);
          if (!bm) { err(l, 'Expected an address like [R1], [R1, #4], [R1, R2] or [R1, #4]!'); return; }
          var Rn2 = R(bm[1]), offTxt = bm[2] || null, wb2 = bm[3] ? 1 : 0, pre = 1;
          if (ops[2] !== undefined && !offTxt) { pre = 0; offTxt = ops[2]; if (ops[3]) offTxt += ', ' + ops[3]; }
          var U = 1, I = 0, offbits = 0;
          if (offTxt) {
            var ot = offTxt.split(',').map(function (x) { return x.trim(); }), o0 = ot[0];
            if (o0[0] === '#' || /^[-\d]/.test(o0)) { var ov = num(o0, l, true); if (ov < 0) { U = 0; ov = -ov; } if (ov > 4095) err(l, 'Offset must be within ±4095'); offbits = ov & 0xFFF; }
            else { I = 1; if (o0[0] === '-') { U = 0; o0 = o0.slice(1); } offbits = R(o0);
              if (ot[1]) { var sm2 = /^(lsl|lsr|asr|ror)\s*#?(\d+)$/i.exec(ot[1]); if (!sm2) err(l, 'Unknown shift "' + ot[1] + '"'); else offbits |= ((+sm2[2] & 31) << 7) | (SHIFTS[sm2[1].toLowerCase()] << 5); } }
          }
          w = (w0 | (I << 25) | (pre << 24) | (U << 23) | (wb2 << 21) | (Rn2 << 16) | offbits) >>> 0;
        }
      }
      wr32(a, w);
    });
    pool.forEach(function (v, k) { wr32(codeEnd + 4 * k, v); });
    var size = pool.length ? codeEnd + 4 * pool.length : addr; for (i = 0; i < size; i++) if (bytes[i] === undefined) bytes[i] = 0;
    var listing = items.filter(function (x) { return x.op; }).map(function (x) { var v = (bytes[x.addr] | (bytes[x.addr + 1] << 8) | (bytes[x.addr + 2] << 16) | (bytes[x.addr + 3] << 24)) >>> 0; return { line: x.line, addr: x.addr, word: v, text: x.text }; });
    return { ok: !errors.length, errors: errors, bytes: errors.length ? [] : bytes, size: size, labels: labels, listing: listing, words: errors.length ? [] : listing.map(function (x) { return x.word; }) };
  }

  function Machine(bytes, init) { this.prog = bytes.slice(); this.init = init || {}; this.reset(); }
  Machine.prototype.reset = function () {
    this.mem = new Uint8Array(MEM); for (var i = 0; i < this.prog.length; i++) this.mem[i] = this.prog[i];
    var im = this.init.mem || [], base = this.init.memBase || 0x4000; for (i = 0; i < im.length; i++) this.mem[base + i] = im[i] & 255;
    this.r = new Array(16).fill(0); this.r[13] = MEM; this.n = 0; this.z = 0; this.c = 0; this.v = 0;
    this.cycles = 0; this.instrs = 0; this.halted = false; this.error = null; this.input = (this.init.input || []).slice(); this.out = []; this.last = null; this.minSp = MEM;
  };
  Machine.prototype.fail = function (m) { this.error = m; return null; };
  Machine.prototype.rd32 = function (a) { if (a < 0 || a + 4 > MEM) { this.error = 'Memory read outside 0..0xFFFF at 0x' + (a >>> 0).toString(16); return 0; } if (a & 3) { this.error = 'Unaligned word access at 0x' + a.toString(16) + ' (ARM needs addresses divisible by 4)'; return 0; } return (this.mem[a] | (this.mem[a + 1] << 8) | (this.mem[a + 2] << 16) | (this.mem[a + 3] << 24)) >>> 0; };
  Machine.prototype.wr32 = function (a, v) { if (a < 0 || a + 4 > MEM) { this.error = 'Memory write outside 0..0xFFFF at 0x' + (a >>> 0).toString(16); return; } if (a & 3) { this.error = 'Unaligned word access at 0x' + a.toString(16) + ' (ARM needs addresses divisible by 4)'; return; } v >>>= 0; this.mem[a] = v & 255; this.mem[a + 1] = (v >>> 8) & 255; this.mem[a + 2] = (v >>> 16) & 255; this.mem[a + 3] = (v >>> 24) & 255; };
  Machine.prototype.condOk = function (c) {
    switch (c) { case 0: return this.z; case 1: return !this.z; case 2: return this.c; case 3: return !this.c; case 4: return this.n; case 5: return !this.n; case 6: return this.v; case 7: return !this.v;
      case 8: return this.c && !this.z; case 9: return !this.c || this.z; case 10: return this.n === this.v; case 11: return this.n !== this.v; case 12: return !this.z && this.n === this.v; case 13: return this.z || this.n !== this.v; default: return true; }
  };
  Machine.prototype.getReg = function (k, pc) { return k === 15 ? (pc + 8) >>> 0 : this.r[k] >>> 0; };
  Machine.prototype.shift = function (val, type, amt, byReg) {
    val >>>= 0; var c = this.c, res = val;
    if (type === 0) { if (amt === 0) return [val, c]; if (amt < 32) { res = (val << amt) >>> 0; c = (val >>> (32 - amt)) & 1; } else if (amt === 32) { res = 0; c = val & 1; } else { res = 0; c = 0; } }
    else if (type === 1) { if (amt === 0 && !byReg) amt = 32; if (amt === 0) return [val, c]; if (amt < 32) { res = val >>> amt; c = (val >>> (amt - 1)) & 1; } else if (amt === 32) { res = 0; c = (val >>> 31) & 1; } else { res = 0; c = 0; } }
    else if (type === 2) { if (amt === 0 && !byReg) amt = 32; if (amt === 0) return [val, c]; if (amt < 32) { res = ((val | 0) >> amt) >>> 0; c = (val >>> (amt - 1)) & 1; } else { res = (val >>> 31) ? 0xFFFFFFFF : 0; c = (val >>> 31) & 1; } }
    else { if (amt === 0 && !byReg) { res = ((this.c << 31) | (val >>> 1)) >>> 0; c = val & 1; } else if (amt === 0) return [val, c]; else { var k = amt & 31; if (k === 0) { res = val; c = (val >>> 31) & 1; } else { res = ror32(val, k); c = (res >>> 31) & 1; } } }
    return [res >>> 0, c];
  };
  Machine.prototype.step = function () {
    if (this.halted || this.error) return null;
    var pc = this.r[15], ins = this.rd32(pc); if (this.error) return null;
    var cond = ins >>> 28, cyc = 1, next = (pc + 4) >>> 0;
    if (!this.condOk(cond)) { this.r[15] = next; this.cycles += 1; this.instrs++; this.last = { pc: pc, ins: ins, skipped: true, cyc: 1 }; return this.last; }
    var Rn = (ins >>> 16) & 15, Rd = (ins >>> 12) & 15, kind = (ins >>> 25) & 7;
    function setPC(v) { next = (v >>> 0) & ~3; cyc += 2; }
    if ((ins & 0x0FFFFFF0) === 0x012FFF10) { var t = this.getReg(ins & 15, pc); if (t & 1) return this.fail('BX to an odd address means Thumb mode, which is not supported here'); next = t; cyc = 3; }
    else if ((ins & 0x0FC000F0) === 0x00000090) {
      var d = (ins >>> 16) & 15, rn = (ins >>> 12) & 15, rs = (ins >>> 8) & 15, rm = ins & 15, a0 = Math.imul(this.r[rm], this.r[rs]) + (((ins >>> 21) & 1) ? this.r[rn] : 0); a0 >>>= 0;
      this.r[d] = a0; if ((ins >>> 20) & 1) { this.n = a0 >>> 31; this.z = a0 === 0 ? 1 : 0; }
      var sv = this.r[rs] >>> 0, mcy = (sv >>> 8) === 0 || (sv >>> 8) === 0xFFFFFF ? 1 : (sv >>> 16) === 0 || (sv >>> 16) === 0xFFFF ? 2 : (sv >>> 24) === 0 || (sv >>> 24) === 0xFF ? 3 : 4; cyc = 1 + mcy + ((ins >>> 21) & 1);
    }
    else if (kind === 0 || kind === 1) {
      var I = (ins >>> 25) & 1, opc = (ins >>> 21) & 15, S = (ins >>> 20) & 1, op2, sc = this.c, byReg = false;
      if (I) { var rot = ((ins >>> 8) & 15) * 2, imm = ins & 255; op2 = ror32(imm, rot); if (rot) sc = (op2 >>> 31) & 1; }
      else { var rmv = this.getReg(ins & 15, pc), ty = (ins >>> 5) & 3, amt; if ((ins >>> 4) & 1) { byReg = true; amt = this.getReg((ins >>> 8) & 15, pc) & 255; if ((ins & 15) === 15) rmv = (pc + 12) >>> 0; cyc += 1; } else amt = (ins >>> 7) & 31;
        var sr = this.shift(rmv, ty, amt, byReg); op2 = sr[0]; sc = sr[1]; }
      var a = this.getReg(Rn, pc), res = 0, carry = this.c, ov = this.v, logical = false, write = true;
      var add = function (x, y, cin) { var s = x + y + cin, r32 = s >>> 0; carry = s > 0xFFFFFFFF ? 1 : 0; ov = ((~(x ^ y) & (x ^ r32)) >>> 31) & 1; return r32; };
      switch (opc) {
        case 0: res = (a & op2) >>> 0; logical = true; break; case 1: res = (a ^ op2) >>> 0; logical = true; break;
        case 2: res = add(a, (~op2) >>> 0, 1); break; case 3: res = add(op2, (~a) >>> 0, 1); break;
        case 4: res = add(a, op2, 0); break; case 5: res = add(a, op2, this.c); break; case 6: res = add(a, (~op2) >>> 0, this.c); break; case 7: res = add(op2, (~a) >>> 0, this.c); break;
        case 8: res = (a & op2) >>> 0; logical = true; write = false; break; case 9: res = (a ^ op2) >>> 0; logical = true; write = false; break;
        case 10: res = add(a, (~op2) >>> 0, 1); write = false; break; case 11: res = add(a, op2, 0); write = false; break;
        case 12: res = (a | op2) >>> 0; logical = true; break; case 13: res = op2 >>> 0; logical = true; break; case 14: res = (a & ~op2) >>> 0; logical = true; break; default: res = (~op2) >>> 0; logical = true;
      }
      if (S) { this.n = res >>> 31; this.z = res === 0 ? 1 : 0; if (logical) this.c = sc; else { this.c = carry; this.v = ov; } }
      if (write) { if (Rd === 15) setPC(res); else this.r[Rd] = res; }
    }
    else if (kind === 2 || kind === 3) {
      var Ireg = (ins >>> 25) & 1, P = (ins >>> 24) & 1, U = (ins >>> 23) & 1, B = (ins >>> 22) & 1, W = (ins >>> 21) & 1, L = (ins >>> 20) & 1, off;
      if (Ireg) { var sh = this.shift(this.getReg(ins & 15, pc), (ins >>> 5) & 3, (ins >>> 7) & 31, false); off = sh[0]; } else off = ins & 0xFFF;
      var base = this.getReg(Rn, pc), ea = P ? ((U ? base + off : base - off) >>> 0) : base;
      if (L) {
        var val; if (B) { if (ea >= MEM) return this.fail('Memory read outside 0..0xFFFF at 0x' + ea.toString(16)); val = this.mem[ea]; } else { val = this.rd32(ea); if (this.error) return null; }
        if (Rd === 15) setPC(val); else this.r[Rd] = val; cyc += 2;
      } else {
        var sv2 = Rd === 15 ? (pc + 12) >>> 0 : this.r[Rd]; if (B) { if (ea >= MEM) return this.fail('Memory write outside 0..0xFFFF at 0x' + ea.toString(16)); this.mem[ea] = sv2 & 255; } else { this.wr32(ea, sv2); if (this.error) return null; } cyc += 1;
      }
      if (!P) this.r[Rn] = (U ? base + off : base - off) >>> 0; else if (W) this.r[Rn] = ea;
    }
    else if (kind === 4) {
      var P2 = (ins >>> 24) & 1, U2 = (ins >>> 23) & 1, W2 = (ins >>> 21) & 1, L2 = (ins >>> 20) & 1, list = ins & 0xFFFF, cnt = 0, q;
      for (q = 0; q < 16; q++) if ((list >>> q) & 1) cnt++;
      var b0 = this.r[Rn] >>> 0, start = U2 ? (P2 ? b0 + 4 : b0) : (P2 ? b0 - 4 * cnt : b0 - 4 * cnt + 4), ad = start >>> 0;
      for (q = 0; q < 16; q++) if ((list >>> q) & 1) {
        if (L2) { var v2 = this.rd32(ad); if (this.error) return null; if (q === 15) setPC(v2); else this.r[q] = v2; } else { this.wr32(ad, q === 15 ? (pc + 12) >>> 0 : this.r[q]); if (this.error) return null; }
        ad += 4;
      }
      if (W2) this.r[Rn] = (U2 ? b0 + 4 * cnt : b0 - 4 * cnt) >>> 0;
      cyc = L2 ? cnt + 2 + (((list >>> 15) & 1) ? 2 : 0) : cnt + 1;
    }
    else if (kind === 5) { var o24 = ins & 0xFFFFFF; if (o24 & 0x800000) o24 -= 0x1000000; if ((ins >>> 24) & 1) this.r[14] = next; next = (pc + 8 + o24 * 4) >>> 0; cyc = 3; }
    else if (kind === 7 && ((ins >>> 24) & 15) === 15) {
      var sw = ins & 0xFFFFFF; cyc = 3;
      if (sw === 0) { this.halted = true; next = pc; } else if (sw === 1) { if (!this.init.noLog) this.out.push({ v: this.r[0] >>> 0, cycle: this.cycles }); if (this.init.onOut) this.init.onOut(this.r[0] >>> 0); }
      else if (sw === 2) { if (this.init.pins) this.r[0] = this.init.pins() >>> 0; else { if (!this.input.length) return this.fail('SWI 2: there is no more input'); this.r[0] = this.input.shift() >>> 0; } } else return this.fail('Unknown SWI ' + sw + ' (0 = stop, 1 = output R0, 2 = read input into R0)');
    }
    else return this.fail('Unsupported instruction 0x' + ins.toString(16).toUpperCase() + ' at 0x' + pc.toString(16));
    if (this.error) return null;
    if (this.r[13] < this.minSp) this.minSp = this.r[13];
    this.r[15] = next; this.cycles += cyc; this.instrs++; this.last = { pc: pc, ins: ins, cyc: cyc };
    return this.last;
  };
  Machine.prototype.run = function (maxCycles) {
    var lim = this.cycles + (maxCycles || MAX_CYCLES);
    while (!this.halted && !this.error) { if (this.cycles >= lim) return { reason: 'limit' }; this.step(); }
    return { reason: this.error ? 'error' : 'halt' };
  };
  Machine.prototype.snapshot = function () { return { mem: this.mem.slice(), r: this.r.slice(), f: [this.n, this.z, this.c, this.v], cycles: this.cycles, instrs: this.instrs, halted: this.halted, error: this.error, input: this.input.slice(), out: this.out.slice(), last: this.last, minSp: this.minSp }; };
  Machine.prototype.restore = function (s) { this.mem.set(s.mem); this.r = s.r.slice(); this.n = s.f[0]; this.z = s.f[1]; this.c = s.f[2]; this.v = s.f[3]; this.cycles = s.cycles; this.instrs = s.instrs; this.halted = s.halted; this.error = s.error; this.input = s.input.slice(); this.out = s.out.slice(); this.last = s.last; this.minSp = s.minSp; };
  function hex(n, w) { var s = (n >>> 0).toString(16).toUpperCase(); while (s.length < w) s = '0' + s; return s; }
  return { assemble: assemble, Machine: Machine, hex: hex, MEM: MEM, encImm: encImm };
});
