/*
 * avr.js — an 8-bit AVR (ATmega328P-style) subset: real 16-bit opcodes, assembler, simulator with datasheet cycle counts. No DOM.
 * Differences from the real chip: no peripherals/interrupts; PINB (I/O 0x03) reads the next input value, PORTB (I/O 0x05) logs output;
 * SLEEP stops the simulation (the usual "I am done" in tiny programs); SP starts at RAMEND.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Avr = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var RAMEND = 0x08FF, SRAM0 = 0x0100, IO = { PINB: 0x03, DDRB: 0x04, PORTB: 0x05, SPL: 0x3D, SPH: 0x3E, SREG: 0x3F };
  var FLASH_WORDS = 16384, MAX_STEPS = 2000000;
  var SF = { C: 0, Z: 1, N: 2, V: 3, S: 4, H: 5, T: 6, I: 7 };

  // ---------------- assembler ----------------
  function reg(s) {
    s = String(s || '').trim().toLowerCase();
    var m = /^r(\d+)$/.exec(s); if (m && +m[1] < 32) return +m[1];
    var al = { xl: 26, xh: 27, yl: 28, yh: 29, zl: 30, zh: 31 }; return al[s] !== undefined ? al[s] : -1;
  }
  var MODES = { 'x': 'X', 'x+': 'X+', '-x': '-X', 'y': 'Y', 'y+': 'Y+', '-y': '-Y', 'z': 'Z', 'z+': 'Z+', '-z': '-Z' };

  function assemble(src) {
    var lines = String(src).split('\n'), errors = [], labels = {}, equs = {}, items = [], pc = 0, i;
    function err(l, m) { errors.push({ line: l, en: m }); }
    function evalNum(s, l, labelsOk) {
      s = String(s).trim(); var m;
      if (equs[s] !== undefined) return equs[s];
      if (IO[s.toUpperCase()] !== undefined) return IO[s.toUpperCase()];
      if (labelsOk && labels[s] !== undefined) return labels[s];
      if ((m = /^(lo8|hi8)\((.+)\)$/i.exec(s))) { var v = evalNum(m[2], l, labelsOk); return m[1].toLowerCase() === 'lo8' ? v & 255 : (v >> 8) & 255; }
      if (/^0x[0-9a-f]+$/i.test(s)) return parseInt(s, 16); if (/^\$[0-9a-f]+$/i.test(s)) return parseInt(s.slice(1), 16);
      if (/^0b[01]+$/i.test(s)) return parseInt(s.slice(2), 2); if (/^-?\d+$/.test(s)) return parseInt(s, 10);
      if ((m = /^'(.)'$/.exec(s))) return m[1].charCodeAt(0);
      if (/^[A-Za-z_]\w*$/.test(s)) { return { label: s }; }
      err(l, 'Cannot understand the value "' + s + '"'); return 0;
    }
    for (i = 0; i < lines.length; i++) {
      var ln = lines[i].replace(/;.*/, '').replace(/\/\/.*/, '').trim(); if (!ln) continue;
      var lm = /^([A-Za-z_]\w*):\s*(.*)$/.exec(ln);
      if (lm) { if (labels[lm[1]] !== undefined) err(i + 1, 'Duplicate label ' + lm[1]); labels[lm[1]] = pc; ln = lm[2].trim(); if (!ln) continue; }
      var em = /^\.equ\s+(\w+)\s*[=,]\s*(.+)$/i.exec(ln); if (em) { var ev = evalNum(em[2], i + 1, false); if (typeof ev === 'number') equs[em[1]] = ev; continue; }
      var mm = /^(\.?\w+)\s*(.*)$/.exec(ln), op = mm[1].toLowerCase(), args = mm[2] ? mm[2].split(',').map(function (s) { return s.trim(); }) : [];
      if (op === '.db' || op === '.dw') { var n = op === '.db' ? Math.ceil(args.length / 2) : args.length; items.push({ line: i + 1, op: op, args: args, pc: pc, size: n }); pc += n; continue; }
      if (op === '.org') { pc = evalNum(args[0], i + 1, false); continue; }
      var two = /^(jmp|call|lds|sts)$/.test(op); items.push({ line: i + 1, op: op, args: args, pc: pc, size: two ? 2 : 1, text: ln }); pc += two ? 2 : 1;
    }
    var flash = [], listing = [];
    function put(addr, w) { flash[addr] = w & 0xFFFF; }
    items.forEach(function (it) {
      var l = it.line, a = it.args, op = it.op, w = null, start = it.pc;
      function num(s, bits, signed) {
        var v = evalNum(s, l, true); if (typeof v === 'object') { err(l, 'Unknown label or name "' + v.label + '"'); return 0; }
        return v;
      }
      function R(s) { var r = reg(s); if (r < 0) { err(l, 'Expected a register r0-r31, got "' + s + '"'); return 0; } return r; }
      function R16(s) { var r = R(s); if (r < 16) { err(l, op.toUpperCase() + ' needs r16-r31 (got r' + r + ')'); return 16; } return r; }
      function rd5(base, d, r) { return base | ((r & 16) << 5) | (d << 4) | (r & 15); }
      function imm8(base, d, k) { if (k < -128 || k > 255) err(l, 'Constant ' + k + ' does not fit in 8 bits'); k &= 255; return base | ((k & 0xF0) << 4) | ((d - 16) << 4) | (k & 15); }
      function rel(s, bits) { var t = num(s, 0), off = t - (start + 1), lim = 1 << (bits - 1); if (typeof t !== 'number') return 0; if (off < -lim || off >= lim) { err(l, 'Branch target is too far (' + off + ' words, limit ±' + lim + ')'); return 0; } return off & ((1 << bits) - 1); }
      if (it.op === '.db') { var bytes = a.map(function (s) { return num(s, 8) & 255; }); for (var b = 0; b < bytes.length; b += 2) put(start + b / 2, bytes[b] | ((bytes[b + 1] || 0) << 8)); return; }
      if (it.op === '.dw') { a.forEach(function (s, k) { put(start + k, num(s, 16)); }); return; }
      var ALU2 = { add: 0x0C00, adc: 0x1C00, sub: 0x1800, sbc: 0x0800, and: 0x2000, or: 0x2800, eor: 0x2400, mov: 0x2C00, cp: 0x1400, cpc: 0x0400, cpse: 0x1000, mul: 0x9C00 };
      var IMM = { cpi: 0x3000, sbci: 0x4000, subi: 0x5000, ori: 0x6000, andi: 0x7000, ldi: 0xE000 };
      var ONE = { com: 0x9400, neg: 0x9401, swap: 0x9402, inc: 0x9403, asr: 0x9405, lsr: 0x9406, ror: 0x9407, dec: 0x940A };
      var BR = { brcs: [0, 1], brlo: [0, 1], brcc: [0, 0], brsh: [0, 0], breq: [1, 1], brne: [1, 0], brmi: [2, 1], brpl: [2, 0], brvs: [3, 1], brvc: [3, 0], brlt: [4, 1], brge: [4, 0], brhs: [5, 1], brhc: [5, 0], brts: [6, 1], brtc: [6, 0], brie: [7, 1], brid: [7, 0] };
      var FL = { sec: 0x9408, clc: 0x9488, sez: 0x9418, clz: 0x9498, sen: 0x9428, cln: 0x94A8, sev: 0x9438, clv: 0x94B8, ses: 0x9448, cls: 0x94C8, seh: 0x9458, clh: 0x94D8, set: 0x9468, clt: 0x94E8, sei: 0x9478, cli: 0x94F8 };
      if (ALU2[op] !== undefined) { w = rd5(ALU2[op], R(a[0]), R(a[1])); }
      else if (IMM[op] !== undefined) { w = imm8(IMM[op], R16(a[0]), num(a[1], 8)); }
      else if (op === 'sbr') w = imm8(0x6000, R16(a[0]), num(a[1], 8)); else if (op === 'cbr') w = imm8(0x7000, R16(a[0]), (~num(a[1], 8)) & 255);
      else if (op === 'ser') w = imm8(0xE000, R16(a[0]), 255);
      else if (op === 'clr') { var c = R(a[0]); w = rd5(0x2400, c, c); } else if (op === 'lsl') { var c2 = R(a[0]); w = rd5(0x0C00, c2, c2); }
      else if (op === 'rol') { var c3 = R(a[0]); w = rd5(0x1C00, c3, c3); } else if (op === 'tst') { var c4 = R(a[0]); w = rd5(0x2000, c4, c4); }
      else if (ONE[op] !== undefined) w = ONE[op] | (R(a[0]) << 4);
      else if (BR[op]) { var k = rel(a[0], 7); w = (BR[op][1] ? 0xF000 : 0xF400) | (k << 3) | BR[op][0]; }
      else if (op === 'brbs' || op === 'brbc') { var kk = rel(a[1], 7); w = (op === 'brbs' ? 0xF000 : 0xF400) | (kk << 3) | (num(a[0], 3) & 7); }
      else if (op === 'rjmp') w = 0xC000 | rel(a[0], 12); else if (op === 'rcall') w = 0xD000 | rel(a[0], 12);
      else if (op === 'jmp' || op === 'call') { var t = num(a[0], 22); put(start, (op === 'jmp' ? 0x940C : 0x940E)); put(start + 1, t); return; }
      else if (op === 'nop') w = 0; else if (op === 'ret') w = 0x9508; else if (op === 'reti') w = 0x9518; else if (op === 'sleep') w = 0x9588; else if (op === 'break') w = 0x9598;
      else if (FL[op] !== undefined) w = FL[op];
      else if (op === 'movw') { var d1 = R(a[0]), r1 = R(a[1]); if ((d1 | r1) & 1) err(l, 'MOVW needs even registers'); w = 0x0100 | ((d1 >> 1) << 4) | (r1 >> 1); }
      else if (op === 'adiw' || op === 'sbiw') { var d2 = R(a[0]), k2 = num(a[1], 6); if ([24, 26, 28, 30].indexOf(d2) < 0) err(l, op.toUpperCase() + ' works on r24, r26, r28 or r30'); if (k2 < 0 || k2 > 63) err(l, 'Constant must be 0-63'); w = (op === 'adiw' ? 0x9600 : 0x9700) | ((k2 & 0x30) << 2) | (((d2 - 24) >> 1) << 4) | (k2 & 15); }
      else if (op === 'in') { var A = num(a[1], 6); w = 0xB000 | ((A & 0x30) << 5) | (R(a[0]) << 4) | (A & 15); }
      else if (op === 'out') { var A2 = num(a[0], 6); w = 0xB800 | ((A2 & 0x30) << 5) | (R(a[1]) << 4) | (A2 & 15); }
      else if (op === 'push') w = 0x920F | (R(a[0]) << 4); else if (op === 'pop') w = 0x900F | (R(a[0]) << 4);
      else if (op === 'lds' || op === 'sts') { var rg = op === 'lds' ? R(a[0]) : R(a[1]); put(start, (op === 'lds' ? 0x9000 : 0x9200) | (rg << 4)); put(start + 1, num(op === 'lds' ? a[1] : a[0], 16)); return; }
      else if (op === 'lpm') { var md = String(a[1] || 'z').toLowerCase(); w = 0x9004 | (md === 'z+' ? 1 : 0) | (R(a[0]) << 4); if (md !== 'z' && md !== 'z+') err(l, 'LPM supports Z and Z+'); }
      else if (op === 'sbrc' || op === 'sbrs') w = (op === 'sbrc' ? 0xFC00 : 0xFE00) | (R(a[0]) << 4) | (num(a[1], 3) & 7);
      else if (op === 'ld' || op === 'st') {
        var rr = R(op === 'ld' ? a[0] : a[1]), ptr = String(op === 'ld' ? a[1] : a[0]).toLowerCase().replace(/\s+/g, ''), st = op === 'st' ? 0x0200 : 0, base = 0x9000 | st, q = /^([yz])\+(\w+)$/.exec(ptr);
        if (q) { var qv = num(q[2], 6); if (qv < 0 || qv > 63) err(l, 'Displacement must be 0-63'); w = 0x8000 | st | ((qv & 0x20) << 8) | ((qv & 0x18) << 7) | (rr << 4) | (q[1] === 'y' ? 8 : 0) | (qv & 7); }
        else { var tbl = { 'x': 0x0C, 'x+': 0x0D, '-x': 0x0E, 'y+': 0x09, '-y': 0x0A, 'z+': 0x01, '-z': 0x02 };
          if (ptr === 'y') w = 0x8008 | st | (rr << 4); else if (ptr === 'z') w = 0x8000 | st | (rr << 4); else if (tbl[ptr] !== undefined) w = base | (rr << 4) | tbl[ptr]; else err(l, 'Unknown addressing mode "' + ptr + '" (use X, X+, -X, Y, Y+, -Y, Z, Z+, -Z or Y+q / Z+q)'); }
      }
      else err(l, 'Unknown instruction "' + op + '"');
      if (w !== null) put(start, w);
    });
    var size = 0; items.forEach(function (it) { size = Math.max(size, it.pc + it.size); });
    for (i = 0; i < size; i++) if (flash[i] === undefined) flash[i] = 0;
    items.forEach(function (it) { listing.push({ line: it.line, addr: it.pc, words: flash.slice(it.pc, it.pc + it.size), text: it.text || it.op }); });
    return { ok: !errors.length, errors: errors, flash: errors.length ? [] : flash, size: size, labels: labels, listing: listing };
  }

  // ---------------- simulator ----------------
  function Machine(flash, init) {
    this.flash = flash.slice(); while (this.flash.length < 4) this.flash.push(0);
    this.init = init || {}; this.reset();
  }
  Machine.prototype.reset = function () {
    this.mem = new Uint8Array(RAMEND + 1); this.pc = 0; this.cycles = 0; this.instrs = 0; this.halted = false; this.error = null;
    this.input = (this.init.input || []).slice(); this.out = []; this.last = null; this.sreg = 0; this.maxSp = RAMEND;
    var im = this.init.mem || []; for (var i = 0; i < im.length; i++) this.mem[SRAM0 + i] = im[i] & 255;
    this.setSP(RAMEND);
  };
  Machine.prototype.sp = function () { return this.mem[0x5D] | (this.mem[0x5E] << 8); };
  Machine.prototype.setSP = function (v) { this.mem[0x5D] = v & 255; this.mem[0x5E] = (v >> 8) & 255; if (v < this.maxSp) this.maxSp = v; };
  Machine.prototype.fail = function (m) { this.error = m; return null; };
  Machine.prototype.ioRead = function (a) {
    if (a === IO.PINB) { if (this.init.pins) return this.init.pins() & 255; if (!this.input.length) { this.error = 'IN PINB: there is no more input'; return 0; } return this.input.shift() & 255; }
    if (a === IO.SREG) return this.sreg; return this.mem[a + 0x20];
  };
  Machine.prototype.ioWrite = function (a, v) {
    v &= 255; if (a === IO.PORTB) { if (!this.init.noLog) this.out.push({ v: v, cycle: this.cycles }); if (this.init.onOut) this.init.onOut(v); this.mem[a + 0x20] = v; return; }
    if (a === IO.SREG) { this.sreg = v; return; } this.mem[a + 0x20] = v; if (a === IO.SPL || a === IO.SPH) this.setSP(this.sp());
  };
  Machine.prototype.rd = function (addr) { // data space read
    addr &= 0xFFFF; if (addr > RAMEND) { this.error = 'Read outside data memory at 0x' + addr.toString(16); return 0; }
    if (addr >= 0x20 && addr < 0x60) return this.ioRead(addr - 0x20); if (addr === 0x5F) return this.sreg; return this.mem[addr];
  };
  Machine.prototype.wr = function (addr, v) {
    addr &= 0xFFFF; if (addr > RAMEND) { this.error = 'Write outside data memory at 0x' + addr.toString(16); return; }
    if (addr >= 0x20 && addr < 0x60) { this.ioWrite(addr - 0x20, v); return; } this.mem[addr] = v & 255;
  };
  Machine.prototype.flag = function (n) { return (this.sreg >> n) & 1; };
  Machine.prototype.setF = function (n, v) { if (v) this.sreg |= 1 << n; else this.sreg &= ~(1 << n); };
  Machine.prototype.pair = function (lo) { return this.mem[lo] | (this.mem[lo + 1] << 8); };
  Machine.prototype.setPair = function (lo, v) { this.mem[lo] = v & 255; this.mem[lo + 1] = (v >> 8) & 255; };
  Machine.prototype.push = function (b) { var s = this.sp(); if (s < SRAM0) { this.error = 'Stack overflow'; return; } this.mem[s] = b & 255; this.setSP(s - 1); };
  Machine.prototype.pop = function () { var s = this.sp() + 1; if (s > RAMEND) { this.error = 'Stack underflow (POP/RET with an empty stack)'; return 0; } this.setSP(s); return this.mem[s]; };
  Machine.prototype.nzs = function (r) { var n = (r >> 7) & 1; this.setF(SF.N, n); this.setF(SF.Z, (r & 255) === 0); this.setF(SF.S, n ^ this.flag(SF.V)); };

  Machine.prototype.step = function () {
    if (this.halted || this.error) return null;
    var pc = this.pc; if (pc < 0 || pc >= this.flash.length) return this.fail('Program counter left the program at word ' + pc + ' (missing SLEEP or RET?)');
    var op = this.flash[pc], m = this.mem, cyc = 1, next = pc + 1, d, r, K, R, a, b, t;
    var self = this;
    function addF(x, y, c) { R = x + y + c; var r8 = R & 255; self.setF(SF.H, ((x & 15) + (y & 15) + c) > 15); self.setF(SF.V, ((x ^ r8) & (y ^ r8) & 0x80) !== 0); self.setF(SF.C, R > 255); self.setF(SF.S, 0); self.nzs(r8); self.setF(SF.S, self.flag(SF.N) ^ self.flag(SF.V)); return r8; }
    function subF(x, y, c, keepZ) { R = x - y - c; var r8 = R & 255; self.setF(SF.H, ((x & 15) - (y & 15) - c) < 0); self.setF(SF.V, ((x ^ y) & (x ^ r8) & 0x80) !== 0); self.setF(SF.C, R < 0); var z = self.flag(SF.Z); self.nzs(r8); if (keepZ) self.setF(SF.Z, z && r8 === 0); return r8; }
    function logF(r8) { self.setF(SF.V, 0); self.nzs(r8); self.setF(SF.S, self.flag(SF.N)); return r8; }
    function skipLen() { var n = self.flash[pc + 1]; var w = n & 0xFC0F, two = (n & 0xFE0F) === 0x9000 || (n & 0xFE0F) === 0x9200 || (n & 0xFE0C) === 0x940C; return two ? 2 : 1; }
    var hi = op >> 12;
    d = (op >> 4) & 31; r = ((op >> 5) & 16) | (op & 15);
    switch (hi) {
      case 0:
        if (op === 0) break;
        if ((op & 0xFF00) === 0x0100) { var dd = ((op >> 4) & 15) * 2, rr = (op & 15) * 2; m[dd] = m[rr]; m[dd + 1] = m[rr + 1]; break; }
        if ((op & 0xFC00) === 0x0400) { subF(m[d], m[r], this.flag(SF.C), true); break; }
        if ((op & 0xFC00) === 0x0800) { m[d] = subF(m[d], m[r], this.flag(SF.C), true); break; }
        if ((op & 0xFC00) === 0x0C00) { m[d] = addF(m[d], m[r], 0); break; }
        return this.fail('Unsupported instruction 0x' + op.toString(16) + ' at word ' + pc);
      case 1:
        if ((op & 0xFC00) === 0x1000) { if (m[d] === m[r]) { next = pc + 1 + skipLen(); cyc = 1 + skipLen(); } break; }
        if ((op & 0xFC00) === 0x1400) { subF(m[d], m[r], 0, false); break; }
        if ((op & 0xFC00) === 0x1800) { m[d] = subF(m[d], m[r], 0, false); break; }
        m[d] = addF(m[d], m[r], this.flag(SF.C)); break;
      case 2:
        t = op & 0xFC00; if (t === 0x2000) m[d] = logF(m[d] & m[r]); else if (t === 0x2400) m[d] = logF(m[d] ^ m[r]); else if (t === 0x2800) m[d] = logF(m[d] | m[r]); else m[d] = m[r]; break;
      case 3: case 4: case 5: case 6: case 7:
        K = ((op >> 4) & 0xF0) | (op & 15); d = 16 + ((op >> 4) & 15);
        if (hi === 3) subF(m[d], K, 0, false); else if (hi === 4) m[d] = subF(m[d], K, this.flag(SF.C), true); else if (hi === 5) m[d] = subF(m[d], K, 0, false);
        else if (hi === 6) m[d] = logF(m[d] | K); else m[d] = logF(m[d] & K); break;
      case 8: case 10: { // LDD/STD with Y/Z + q
        var q = ((op >> 8) & 0x20) | ((op >> 7) & 0x18) | (op & 7), base = (op & 8) ? this.pair(28) : this.pair(30), addr = base + q;
        if (op & 0x0200) this.wr(addr, m[d]); else m[d] = this.rd(addr); cyc = 2; break; }
      case 9:
        if ((op & 0xFC00) === 0x9C00) { R = m[d] * m[r]; this.setPair(0, R); this.setF(SF.C, (R >> 15) & 1); this.setF(SF.Z, (R & 0xFFFF) === 0); cyc = 2; break; }
        if ((op & 0xFE00) === 0x9000 || (op & 0xFE00) === 0x9200) {
          var store = (op & 0x0200) !== 0, mode = op & 15;
          if (mode === 0) { a = this.flash[pc + 1]; if (store) this.wr(a, m[d]); else m[d] = this.rd(a); next = pc + 2; cyc = 2; break; }
          if (mode === 15) { if (store) this.push(m[d]); else m[d] = this.pop(); cyc = 2; break; }
          if (!store && (mode === 4 || mode === 5)) { var za = this.pair(30); var wd = this.flash[za >> 1]; m[d] = (za & 1) ? (wd >> 8) & 255 : wd & 255; if (mode === 5) this.setPair(30, za + 1); cyc = 3; break; }
          var PTR = { 1: [30, 1], 2: [30, 2], 9: [28, 1], 10: [28, 2], 12: [26, 0], 13: [26, 1], 14: [26, 2] }[mode];
          if (!PTR) return this.fail('Unsupported load/store form 0x' + op.toString(16) + ' at word ' + pc);
          var p = this.pair(PTR[0]);
          if (PTR[1] === 2) p = (p - 1) & 0xFFFF;
          if (store) this.wr(p, m[d]); else m[d] = this.rd(p);
          this.setPair(PTR[0], PTR[1] === 1 ? p + 1 : p); cyc = 2; break;
        }
        if ((op & 0xFE00) === 0x9400) {
          if ((op & 0xFE0C) === 0x940C) { t = this.flash[pc + 1]; if (op & 2) { this.push((pc + 2) & 255); this.push(((pc + 2) >> 8) & 255); cyc = 4; } else cyc = 3; next = t; break; }
          var low = op & 15;
          if ((op & 0xFF8F) === 0x9408) { this.setF((op >> 4) & 7, 1); break; } if ((op & 0xFF8F) === 0x9488) { this.setF((op >> 4) & 7, 0); break; }
          if (op === 0x9508) { var h2 = this.pop(), l2 = this.pop(); next = (h2 << 8) | l2; cyc = 4; break; }
          if (op === 0x9518) { var h3 = this.pop(), l3 = this.pop(); next = (h3 << 8) | l3; cyc = 4; break; }
          if (op === 0x9588) { this.halted = true; next = pc; break; } if (op === 0x9598) { this.halted = true; next = pc; break; }
          if (low === 0) { m[d] = ~m[d] & 255; logF(m[d]); this.setF(SF.C, 1); break; }
          if (low === 1) { R = (0 - m[d]) & 255; this.setF(SF.H, ((R | m[d]) & 8) !== 0); this.setF(SF.V, R === 0x80); this.setF(SF.C, R !== 0); this.nzs(R); this.setF(SF.S, this.flag(SF.N) ^ this.flag(SF.V)); m[d] = R; break; }
          if (low === 2) { m[d] = ((m[d] << 4) | (m[d] >> 4)) & 255; break; }
          if (low === 3) { R = (m[d] + 1) & 255; this.setF(SF.V, R === 0x80); this.nzs(R); this.setF(SF.S, this.flag(SF.N) ^ this.flag(SF.V)); m[d] = R; break; }
          if (low === 10) { R = (m[d] - 1) & 255; this.setF(SF.V, R === 0x7F); this.nzs(R); this.setF(SF.S, this.flag(SF.N) ^ this.flag(SF.V)); m[d] = R; break; }
          if (low === 5 || low === 6 || low === 7) {
            var x = m[d], c = x & 1, nr = low === 6 ? x >> 1 : low === 5 ? (x >> 1) | (x & 128) : (x >> 1) | (this.flag(SF.C) << 7);
            this.setF(SF.C, c); this.setF(SF.N, (nr >> 7) & 1); this.setF(SF.Z, nr === 0); this.setF(SF.V, ((nr >> 7) & 1) ^ c); this.setF(SF.S, this.flag(SF.N) ^ this.flag(SF.V)); m[d] = nr; break;
          }
          return this.fail('Unsupported instruction 0x' + op.toString(16) + ' at word ' + pc);
        }
        if ((op & 0xFF00) === 0x9600 || (op & 0xFF00) === 0x9700) {
          K = ((op >> 2) & 0x30) | (op & 15); var lo2 = 24 + ((op >> 4) & 3) * 2, v = this.pair(lo2), sub = (op & 0x0100) !== 0, res = (sub ? v - K : v + K) & 0xFFFF, v15 = (v >> 15) & 1, r15 = (res >> 15) & 1;
          this.setPair(lo2, res); this.setF(SF.V, sub ? (v15 && !r15) : (!v15 && r15)); this.setF(SF.C, sub ? (r15 && !v15) : (!r15 && v15)); this.setF(SF.N, r15); this.setF(SF.Z, res === 0); this.setF(SF.S, r15 ^ this.flag(SF.V)); cyc = 2; break;
        }
        return this.fail('Unsupported instruction 0x' + op.toString(16) + ' at word ' + pc);
      case 11: { var A = ((op >> 5) & 0x30) | (op & 15); if (op & 0x0800) this.ioWrite(A, m[d]); else { var val = this.ioRead(A); m[d] = val; } break; }
      case 12: case 13: { var k = op & 0xFFF; if (k & 0x800) k -= 0x1000; if (hi === 13) { this.push((pc + 1) & 255); this.push(((pc + 1) >> 8) & 255); cyc = 3; } else cyc = 2; next = pc + 1 + k; break; }
      case 14: K = ((op >> 4) & 0xF0) | (op & 15); m[16 + ((op >> 4) & 15)] = K; break;
      case 15:
        if ((op & 0xFC00) === 0xF000 || (op & 0xFC00) === 0xF400) {
          var kb = (op >> 3) & 0x7F; if (kb & 0x40) kb -= 0x80; var bit = this.flag(op & 7), take = (op & 0x0400) ? !bit : !!bit;
          if (take) { next = pc + 1 + kb; cyc = 2; } break;
        }
        if ((op & 0xFC08) === 0xFC00) { var bv = (m[d] >> (op & 7)) & 1, wantSet = (op & 0x0200) !== 0; if (bv === (wantSet ? 1 : 0)) { next = pc + 1 + skipLen(); cyc = 1 + skipLen(); } break; }
        return this.fail('Unsupported instruction 0x' + op.toString(16) + ' at word ' + pc);
    }
    if (this.error) return null;
    this.pc = next; this.cycles += cyc; this.instrs++; this.last = { pc: pc, op: op, cyc: cyc };
    return this.last;
  };
  Machine.prototype.run = function (maxCycles) {
    var lim = this.cycles + (maxCycles || MAX_STEPS);
    while (!this.halted && !this.error) { if (this.cycles >= lim) return { reason: 'limit' }; this.step(); }
    return { reason: this.error ? 'error' : 'halt' };
  };
  Machine.prototype.snapshot = function () { return { mem: this.mem.slice(), pc: this.pc, cycles: this.cycles, instrs: this.instrs, halted: this.halted, error: this.error, input: this.input.slice(), out: this.out.slice(), sreg: this.sreg, last: this.last, maxSp: this.maxSp }; };
  Machine.prototype.restore = function (s) { this.mem.set(s.mem); this.pc = s.pc; this.cycles = s.cycles; this.instrs = s.instrs; this.halted = s.halted; this.error = s.error; this.input = s.input.slice(); this.out = s.out.slice(); this.sreg = s.sreg; this.last = s.last; this.maxSp = s.maxSp; };

  function hex(n, w) { var s = (n >>> 0).toString(16).toUpperCase(); while (s.length < w) s = '0' + s; return s; }
  return { assemble: assemble, Machine: Machine, IO: IO, SF: SF, RAMEND: RAMEND, SRAM0: SRAM0, hex: hex };
});
