/*
 * chip8.js — a CHIP-8 virtual machine + a small assembler. No DOM.
 * CHIP-8 (1970s) is the classic "first game console to emulate": 4 KB RAM, 16 registers, a 64x32 1-bit screen.
 * The ROMs shipped with CPU Forge are written for this project (nothing copied from existing games).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Chip8 = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var W = 64, H = 32;
  var FONT = [0xF0, 0x90, 0x90, 0x90, 0xF0, 0x20, 0x60, 0x20, 0x20, 0x70, 0xF0, 0x10, 0xF0, 0x80, 0xF0, 0xF0, 0x10, 0xF0, 0x10, 0xF0, 0x90, 0x90, 0xF0, 0x10, 0x10, 0xF0, 0x80, 0xF0, 0x10, 0xF0, 0xF0, 0x80, 0xF0, 0x90, 0xF0, 0xF0, 0x10, 0x20, 0x40, 0x40,
    0xF0, 0x90, 0xF0, 0x90, 0xF0, 0xF0, 0x90, 0xF0, 0x10, 0xF0, 0xF0, 0x90, 0xF0, 0x90, 0x90, 0xE0, 0x90, 0xE0, 0x90, 0xE0, 0xF0, 0x80, 0x80, 0x80, 0xF0, 0xE0, 0x90, 0x90, 0x90, 0xE0, 0xF0, 0x80, 0xF0, 0x80, 0xF0, 0xF0, 0x80, 0xF0, 0x80, 0x80];

  function Machine(rom, seed) {
    this.mem = new Uint8Array(4096); this.v = new Uint8Array(16); this.disp = new Uint8Array(W * H);
    this.keys = new Uint8Array(16); this.stack = []; this.i = 0; this.pc = 0x200; this.dt = 0; this.st = 0;
    this.cycles = 0; this.error = null; this.waitKey = -1; this.seed = (seed == null ? 12345 : seed) >>> 0;
    for (var k = 0; k < FONT.length; k++) this.mem[0x50 + k] = FONT[k];
    for (k = 0; k < rom.length && 0x200 + k < 4096; k++) this.mem[0x200 + k] = rom[k];
    this.last = null; this.drew = false;
  }
  Machine.prototype.rnd = function () { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed >>> 24; };
  Machine.prototype.fail = function (m) { this.error = m; return null; };

  Machine.prototype.step = function () {
    if (this.error) return null;
    var pc = this.pc;
    if (pc < 0 || pc > 4094) return this.fail('PC out of memory: ' + pc);
    var op = (this.mem[pc] << 8) | this.mem[pc + 1], x = (op >> 8) & 15, y = (op >> 4) & 15, n = op & 15, nn = op & 255, nnn = op & 0xFFF, v = this.v, t, r;
    if (this.waitKey >= 0) { // FX0A: wait for a key press
      for (t = 0; t < 16; t++) if (this.keys[t]) { v[this.waitKey] = t; this.waitKey = -1; this.pc += 2; break; }
      this.cycles++; return { pc: pc, op: op, text: 'wait for key' };
    }
    this.pc += 2; this.cycles++; this.drew = false;
    switch (op >> 12) {
      case 0:
        if (op === 0x00E0) this.disp.fill(0);
        else if (op === 0x00EE) { if (!this.stack.length) return this.fail('RET with an empty stack at ' + pc); this.pc = this.stack.pop(); }
        else return this.fail('Unknown instruction ' + hex(op, 4) + ' at ' + hex(pc, 3));
        break;
      case 1: this.pc = nnn; break;
      case 2: if (this.stack.length >= 16) return this.fail('Stack overflow at ' + hex(pc, 3)); this.stack.push(this.pc); this.pc = nnn; break;
      case 3: if (v[x] === nn) this.pc += 2; break;
      case 4: if (v[x] !== nn) this.pc += 2; break;
      case 5: if (n !== 0) return this.fail('Unknown instruction ' + hex(op, 4)); if (v[x] === v[y]) this.pc += 2; break;
      case 6: v[x] = nn; break;
      case 7: v[x] = (v[x] + nn) & 255; break;
      case 8:
        switch (n) {
          case 0: v[x] = v[y]; break; case 1: v[x] |= v[y]; break; case 2: v[x] &= v[y]; break; case 3: v[x] ^= v[y]; break;
          case 4: r = v[x] + v[y]; v[x] = r & 255; v[15] = r > 255 ? 1 : 0; break;
          case 5: r = v[x] >= v[y] ? 1 : 0; v[x] = (v[x] - v[y]) & 255; v[15] = r; break;
          case 6: r = v[x] & 1; v[x] >>= 1; v[15] = r; break;
          case 7: r = v[y] >= v[x] ? 1 : 0; v[x] = (v[y] - v[x]) & 255; v[15] = r; break;
          case 14: r = (v[x] >> 7) & 1; v[x] = (v[x] << 1) & 255; v[15] = r; break;
          default: return this.fail('Unknown instruction ' + hex(op, 4) + ' at ' + hex(pc, 3));
        }
        break;
      case 9: if (n !== 0) return this.fail('Unknown instruction ' + hex(op, 4)); if (v[x] !== v[y]) this.pc += 2; break;
      case 10: this.i = nnn; break;
      case 11: this.pc = (nnn + v[0]) & 0xFFF; break;
      case 12: v[x] = this.rnd() & nn; break;
      case 13: {
        var px = v[x] % W, py = v[y] % H, hit = 0;
        for (var row = 0; row < n; row++) {
          var b = this.mem[(this.i + row) & 4095], yy = py + row; if (yy >= H) break;
          for (var c = 0; c < 8; c++) { var xx = px + c; if (xx >= W) break; if ((b >> (7 - c)) & 1) { var k = yy * W + xx; if (this.disp[k]) hit = 1; this.disp[k] ^= 1; } }
        }
        v[15] = hit; this.drew = true; break;
      }
      case 14:
        if (nn === 0x9E) { if (this.keys[v[x] & 15]) this.pc += 2; } else if (nn === 0xA1) { if (!this.keys[v[x] & 15]) this.pc += 2; }
        else return this.fail('Unknown instruction ' + hex(op, 4)); break;
      case 15:
        switch (nn) {
          case 0x07: v[x] = this.dt; break;
          case 0x0A: this.waitKey = x; this.pc -= 2; break;
          case 0x15: this.dt = v[x]; break; case 0x18: this.st = v[x]; break;
          case 0x1E: this.i = (this.i + v[x]) & 0xFFFF; break;
          case 0x29: this.i = 0x50 + (v[x] & 15) * 5; break;
          case 0x33: this.mem[this.i & 4095] = Math.floor(v[x] / 100); this.mem[(this.i + 1) & 4095] = Math.floor(v[x] / 10) % 10; this.mem[(this.i + 2) & 4095] = v[x] % 10; break;
          case 0x55: for (t = 0; t <= x; t++) this.mem[(this.i + t) & 4095] = v[t]; break;
          case 0x65: for (t = 0; t <= x; t++) v[t] = this.mem[(this.i + t) & 4095]; break;
          default: return this.fail('Unknown instruction ' + hex(op, 4) + ' at ' + hex(pc, 3));
        }
        break;
    }
    this.last = { pc: pc, op: op };
    return this.last;
  };
  Machine.prototype.tick60 = function () { if (this.dt > 0) this.dt--; if (this.st > 0) this.st--; };
  // one video frame: n instructions, then the 60 Hz timers
  Machine.prototype.frame = function (n) { for (var k = 0; k < n && !this.error; k++) this.step(); this.tick60(); };
  Machine.prototype.snapshot = function () {
    return { mem: this.mem.slice(), v: this.v.slice(), disp: this.disp.slice(), keys: this.keys.slice(), stack: this.stack.slice(), i: this.i, pc: this.pc, dt: this.dt, st: this.st, cycles: this.cycles, error: this.error, wk: this.waitKey, seed: this.seed };
  };
  Machine.prototype.restore = function (s) {
    this.mem.set(s.mem); this.v.set(s.v); this.disp.set(s.disp); this.keys.set(s.keys); this.stack = s.stack.slice();
    this.i = s.i; this.pc = s.pc; this.dt = s.dt; this.st = s.st; this.cycles = s.cycles; this.error = s.error; this.waitKey = s.wk; this.seed = s.seed;
  };
  function hex(n, w) { var s = n.toString(16).toUpperCase(); while (s.length < w) s = '0' + s; return '0x' + s; }

  function disasm(op) {
    var x = (op >> 8) & 15, y = (op >> 4) & 15, n = op & 15, nn = op & 255, nnn = op & 0xFFF, X = 'V' + x.toString(16).toUpperCase(), Y = 'V' + y.toString(16).toUpperCase();
    switch (op >> 12) {
      case 0: return op === 0x00E0 ? 'CLS' : op === 0x00EE ? 'RET' : '???';
      case 1: return 'JP ' + hex(nnn, 3); case 2: return 'CALL ' + hex(nnn, 3);
      case 3: return 'SE ' + X + ', ' + nn; case 4: return 'SNE ' + X + ', ' + nn; case 5: return 'SE ' + X + ', ' + Y;
      case 6: return 'LD ' + X + ', ' + nn; case 7: return 'ADD ' + X + ', ' + nn;
      case 8: return ({ 0: 'LD', 1: 'OR', 2: 'AND', 3: 'XOR', 4: 'ADD', 5: 'SUB', 6: 'SHR', 7: 'SUBN', 14: 'SHL' }[n] || '???') + ' ' + X + ', ' + Y;
      case 9: return 'SNE ' + X + ', ' + Y; case 10: return 'LD I, ' + hex(nnn, 3); case 11: return 'JP V0, ' + hex(nnn, 3);
      case 12: return 'RND ' + X + ', ' + nn; case 13: return 'DRW ' + X + ', ' + Y + ', ' + n;
      case 14: return nn === 0x9E ? 'SKP ' + X : nn === 0xA1 ? 'SKNP ' + X : '???';
      case 15: return ({ 0x07: 'LD ' + X + ', DT', 0x0A: 'LD ' + X + ', K', 0x15: 'LD DT, ' + X, 0x18: 'LD ST, ' + X, 0x1E: 'ADD I, ' + X, 0x29: 'LD F, ' + X, 0x33: 'LD B, ' + X, 0x55: 'LD [I], ' + X, 0x65: 'LD ' + X + ', [I]' }[nn] || '???');
    }
    return '???';
  }

  // ---- assembler (Cowgod-style mnemonics) -----------------------------------
  function assemble(src) {
    var lines = String(src).split('\n'), items = [], labels = {}, errors = [], addr = 0x200, i;
    function err(l, m) { errors.push({ line: l, en: m }); }
    function reg(s) { var m = /^V([0-9A-F])$/i.exec(s); return m ? parseInt(m[1], 16) : -1; }
    for (i = 0; i < lines.length; i++) {
      var ln = lines[i].replace(/;.*/, '').trim(); if (!ln) continue;
      var lm = /^([A-Za-z_]\w*):\s*(.*)$/.exec(ln);
      if (lm) { if (labels[lm[1]] !== undefined) err(i + 1, 'Duplicate label ' + lm[1]); labels[lm[1]] = addr; ln = lm[2].trim(); if (!ln) continue; }
      var mm = /^(\w+)\s*(.*)$/.exec(ln), op = mm[1].toUpperCase(), args = mm[2] ? mm[2].split(',').map(function (s) { return s.trim(); }) : [];
      if (op === 'DB') { items.push({ line: i + 1, db: args, addr: addr }); addr += args.length; }
      else { items.push({ line: i + 1, op: op, args: args, addr: addr }); addr += 2; }
    }
    function val(s, l) {
      if (s === undefined) { err(l, 'Missing operand'); return 0; }
      if (labels[s] !== undefined) return labels[s];
      var n = /^0x/i.test(s) ? parseInt(s, 16) : /^0b/i.test(s) ? parseInt(s.slice(2), 2) : /^-?\d+$/.test(s) ? parseInt(s, 10) : NaN;
      if (isNaN(n)) { err(l, 'Unknown value "' + s + '"'); return 0; } return n;
    }
    var out = [];
    items.forEach(function (it) {
      var l = it.line, a = it.args, w = null, o = it.op, rx, ry;
      if (it.db) { it.db.forEach(function (s) { out.push(val(s, l) & 255); }); return; }
      function r1() { rx = reg(a[0]); if (rx < 0) err(l, 'Expected a register Vx'); return rx < 0 ? 0 : rx; }
      switch (o) {
        case 'CLS': w = 0x00E0; break; case 'RET': w = 0x00EE; break;
        case 'JP': w = a.length === 2 ? 0xB000 | (val(a[1], l) & 0xFFF) : 0x1000 | (val(a[0], l) & 0xFFF); break;
        case 'CALL': w = 0x2000 | (val(a[0], l) & 0xFFF); break;
        case 'SE': case 'SNE': rx = r1(); ry = reg(a[1]); if (ry >= 0) w = (o === 'SE' ? 0x5000 : 0x9000) | (rx << 8) | (ry << 4); else w = (o === 'SE' ? 0x3000 : 0x4000) | (rx << 8) | (val(a[1], l) & 255); break;
        case 'LD':
          if (/^I$/i.test(a[0])) w = 0xA000 | (val(a[1], l) & 0xFFF);
          else if (/^DT$/i.test(a[0])) w = 0xF015 | (reg(a[1]) << 8); else if (/^ST$/i.test(a[0])) w = 0xF018 | (reg(a[1]) << 8);
          else if (/^F$/i.test(a[0])) w = 0xF029 | (reg(a[1]) << 8); else if (/^B$/i.test(a[0])) w = 0xF033 | (reg(a[1]) << 8);
          else if (/^\[I\]$/i.test(a[0])) w = 0xF055 | (reg(a[1]) << 8);
          else { rx = r1(); if (/^DT$/i.test(a[1])) w = 0xF007 | (rx << 8); else if (/^K$/i.test(a[1])) w = 0xF00A | (rx << 8); else if (/^\[I\]$/i.test(a[1])) w = 0xF065 | (rx << 8); else { ry = reg(a[1]); w = ry >= 0 ? 0x8000 | (rx << 8) | (ry << 4) : 0x6000 | (rx << 8) | (val(a[1], l) & 255); } }
          break;
        case 'ADD': if (/^I$/i.test(a[0])) w = 0xF01E | (reg(a[1]) << 8); else { rx = r1(); ry = reg(a[1]); w = ry >= 0 ? 0x8004 | (rx << 8) | (ry << 4) : 0x7000 | (rx << 8) | (val(a[1], l) & 255); } break;
        case 'OR': case 'AND': case 'XOR': case 'SUB': case 'SUBN': rx = r1(); ry = reg(a[1]); w = 0x8000 | (rx << 8) | (ry << 4) | { OR: 1, AND: 2, XOR: 3, SUB: 5, SUBN: 7 }[o]; break;
        case 'SHR': case 'SHL': rx = r1(); w = 0x8000 | (rx << 8) | (reg(a[1]) << 4 & 0xF0) | (o === 'SHR' ? 6 : 14); if (a.length < 2) w &= ~0xF0; break;
        case 'RND': rx = r1(); w = 0xC000 | (rx << 8) | (val(a[1], l) & 255); break;
        case 'DRW': rx = r1(); ry = reg(a[1]); w = 0xD000 | (rx << 8) | (ry << 4) | (val(a[2], l) & 15); break;
        case 'SKP': rx = r1(); w = 0xE09E | (rx << 8); break; case 'SKNP': rx = r1(); w = 0xE0A1 | (rx << 8); break;
        default: err(l, 'Unknown instruction ' + o);
      }
      if (w !== null) { if ((w & 0xFFFF) !== w || w < 0) err(l, 'Bad operand'); out.push((w >> 8) & 255, w & 255); }
    });
    return { ok: !errors.length, errors: errors, rom: errors.length ? [] : out, labels: labels };
  }

  // ---- ROMs written for this project --------------------------------------
  var ROMS = [];
  ROMS.push({ id: 'bounce', name: { en: 'Bounce (demo)', fa: 'توپ‌پران (نمایشی)' },
    keys: { en: 'no keys: watch the ball bounce', fa: 'کلیدی لازم نیست: توپ را تماشا کن' },
    src: [
      '; a ball (3x3 sprite) bouncing off the walls of the 64x32 screen',
      '  LD V0, 10        ; x', '  LD V1, 5         ; y', '  LD V2, 1         ; dx (1 = right, 255 = left)', '  LD V3, 1         ; dy',
      '  LD I, ball',
      'loop:', '  DRW V0, V1, 3    ; erase (XOR)',
      '  ADD V0, V2', '  ADD V1, V3',
      '  LD V4, 61', '  SE V0, 61', '  SNE V0, 0', '  CALL flipx',
      '  SE V1, 29', '  SNE V1, 0', '  CALL flipy',
      '  DRW V0, V1, 3    ; draw',
      '  LD V5, 1', '  LD DT, V5', 'wait:', '  LD V5, DT', '  SE V5, 0', '  JP wait', '  JP loop',
      'flipx:', '  LD V6, 0', '  SUB V6, V2', '  LD V2, V6', '  RET',
      'flipy:', '  LD V6, 0', '  SUB V6, V3', '  LD V3, V6', '  RET',
      'ball:', '  DB 0xE0, 0xE0, 0xE0'].join('\n') });
  ROMS.push({ id: 'paint', name: { en: 'Paint (sandbox)', fa: 'نقاشی (آزاد)' },
    keys: { en: 'pad 2 (key 2) up · 8 (S) down · 4 (Q) left · 6 (E) right · 5 (W) pen up/down', fa: 'صفحه‌کلید: ۲ (کلید 2) بالا · ۸ (S) پایین · ۴ (Q) چپ · ۶ (E) راست · ۵ (W) قلم بالا/پایین' },
    src: [
      '  LD V0, 32', '  LD V1, 16', '  LD V6, 0         ; pen: 0 up, 1 down (leaves a trail)', '  LD I, dot', '  DRW V0, V1, 1',
      'loop:',
      '  LD V4, 2', '  SKNP V4', '  JP up', '  LD V4, 8', '  SKNP V4', '  JP down', '  LD V4, 4', '  SKNP V4', '  JP left', '  LD V4, 6', '  SKNP V4', '  JP right',
      '  LD V4, 5', '  SKNP V4', '  JP stamp', '  JP loop',
      'up:', '  SE V6, 1', '  DRW V0, V1, 1', '  ADD V1, 255', '  JP show', 'down:', '  SE V6, 1', '  DRW V0, V1, 1', '  ADD V1, 1', '  JP show',
      'left:', '  SE V6, 1', '  DRW V0, V1, 1', '  ADD V0, 255', '  JP show', 'right:', '  SE V6, 1', '  DRW V0, V1, 1', '  ADD V0, 1', '  JP show',
      'show:', '  AND V0, V0', '  LD V5, 63', '  AND V0, V5', '  LD V5, 31', '  AND V1, V5', '  DRW V0, V1, 1', '  CALL pause', '  JP loop',
      'stamp:', '  LD V5, 1', '  XOR V6, V5       ; pen up / down', '  CALL pause', '  JP loop',
      'pause:', '  LD V5, 4', '  LD DT, V5', 'p2:', '  LD V5, DT', '  SE V5, 0', '  JP p2', '  RET',
      'dot:', '  DB 0x80'].join('\n') });
  ROMS.push({ id: 'dodge', name: { en: 'Dodge (game)', fa: 'جاخالی (بازی)' },
    keys: { en: 'pad 4 (Q) left · 6 (E) right. Dodge the falling blocks; your score shows when you are hit', fa: 'صفحه‌کلید: ۴ (Q) چپ · ۶ (E) راست. از بلوک‌های در حال سقوط جاخالی بده؛ امتیاز پس از برخورد نشان داده می‌شود' },
    src: [
      '  LD V0, 30        ; player x', '  LD V1, 29        ; player y (fixed)', '  LD V2, 0         ; block x', '  LD V3, 0         ; block y', '  LD V9, 0         ; score',
      '  RND V2, 63', '  LD VA, 0',
      'frame:',
      '  LD I, player', '  DRW V0, V1, 3   ; erase player',
      '  LD V4, 4', '  SKNP V4', '  ADD V0, 254', '  LD V4, 6', '  SKNP V4', '  ADD V0, 2',
      '  LD V5, 60', '  SUB V5, V0     ; VF = 1 if V0 <= 60', '  SE VF, 1', '  LD V0, 60',
      '  LD V5, 63', '  AND V0, V5',
      '  LD I, player', '  DRW V0, V1, 3  ; draw player',
      '  LD I, block', '  DRW V2, V3, 3  ; erase block',
      '  ADD V3, 2', '  SNE V3, 30', '  CALL newblock',
      '  LD I, block', '  DRW V2, V3, 3  ; draw block',
      '  SE VF, 0', '  JP hit',
      '  LD V6, 2', '  LD DT, V6', 'w:', '  LD V6, DT', '  SE V6, 0', '  JP w', '  JP frame',
      'newblock:', '  LD V3, 0', '  RND V2, 61', '  ADD V9, 1', '  RET',
      'hit:', '  LD I, bomb', '  DRW V0, V1, 3', '  CLS', '  LD V7, 2', '  LD V8, 2', '  LD F, V9', '  DRW V7, V8, 5', 'end:', '  JP end',
      'player:', '  DB 0x40, 0xE0, 0xA0', 'block:', '  DB 0xE0, 0xE0, 0xE0', 'bomb:', '  DB 0xA0, 0x40, 0xA0'].join('\n') });
  ROMS.push({ id: 'tetris', ipf: 100, name: { en: 'Tetris (game)', fa: 'تتریس (بازی)' },
    keys: { en: 'pad 4 (Q) left · 6 (E) right · 5 (W) rotate · 8 (S) drop. Clear rows; 5 restarts after game over. Speed 100 is set for you', fa: 'صفحه‌کلید: ۴ (Q) چپ · ۶ (E) راست · ۵ (W) چرخش · ۸ (S) پایین. ردیف‌ها را پاک کن؛ بعد از باخت ۵ دوباره شروع می‌کند. سرعت ۱۰۰ خودکار تنظیم می‌شود' },
    src: [
      '; TETRIS for the CHIP-8 — keys: 4 = left, 6 = right, 5 = rotate, 8 = soft drop (pad: Q E W S).', '; The playfield is 10 x 16 cells of 2x2 pixels at x = 22..41. The board lives in RAM (1 byte per cell),', '; the screen is only a picture of it. Pieces are 4 cells (dx, dy) around a pivot; rotating maps (dx, dy) -> (-dy, dx).', '; Registers: VB,VC = piece x,y   VD = gravity counter   VE = lines   VA = input cooldown   V0..V9 = scratch.',
      'start:', '  CLS', '  LD VA, 0', 'clr:',
      '; empty the board: ten bytes at a time', '  LD I, zeros', '  LD V9, [I]', '  LD I, board',
      '  ADD I, VA', '  LD [I], V9', '  ADD VA, 10', '  SE VA, 160',
      '  JP clr', '  LD VE, 0', '  CALL redraw', '  CALL spawn',
      '  SE VF, 0', '  JP gameover', '  LD VD, 20', '  LD VA, 0',
      'main:', '; one tick = 1/60 s, timed with the delay timer', '  LD V0, 1', '  LD DT, V0',
      'wait:', '  LD V0, DT', '  SE V0, 0', '  JP wait',
      '; input cooldown: a held key moves the piece about every 4 ticks, not every tick', '  SE VA, 0', '  ADD VA, 255', '  SE VA, 0',
      '  JP gravity', '  LD V0, 4', '  SKNP V0', '  JP left',
      '  LD V0, 6', '  SKNP V0', '  JP right', '  LD V0, 5',
      '  SKNP V0', '  JP rotate', '  LD V0, 8', '  SKNP V0',
      '  JP down', '  JP gravity', 'left:', '  CALL copy_cur_tmp',
      '  LD V8, VB', '  ADD V8, 255', '  LD V9, VC', '  CALL coll',
      '  SE VF, 0', '  JP gravity', '  CALL drawp', '  ADD VB, 255',
      '  CALL drawp', '  LD VA, 4', '  JP gravity', 'right:',
      '  CALL copy_cur_tmp', '  LD V8, VB', '  ADD V8, 1', '  LD V9, VC',
      '  CALL coll', '  SE VF, 0', '  JP gravity', '  CALL drawp',
      '  ADD VB, 1', '  CALL drawp', '  LD VA, 4', '  JP gravity',
      'down:', '; soft drop: make gravity fire on the next step', '  LD VD, 1', '  LD VA, 2',
      '  JP gravity', 'rotate:', '  LD I, pidv', '  LD V0, [I]',
      '; the square (piece 1) never rotates', '  SNE V0, 1', '  JP gravity', '  LD I, cur',
      '  LD V7, [I]', '  LD V8, V0', '  LD V0, 0', '  SUB V0, V1',
      '  LD V1, V8', '  LD V8, V2', '  LD V2, 0', '  SUB V2, V3',
      '  LD V3, V8', '  LD V8, V4', '  LD V4, 0', '  SUB V4, V5',
      '  LD V5, V8', '  LD V8, V6', '  LD V6, 0', '  SUB V6, V7',
      '  LD V7, V8', '  LD I, tmp', '  LD [I], V7', '  LD V8, VB',
      '  LD V9, VC', '  CALL coll', '  SE VF, 0', '  JP gravity',
      '  CALL drawp', '  LD I, tmp', '  LD V7, [I]', '  LD I, cur',
      '  LD [I], V7', '  CALL drawp', '  LD VA, 6', '  JP gravity',
      'gravity:', '  ADD VD, 255', '  SE VD, 0', '  JP main',
      '  LD VD, 20', '  CALL copy_cur_tmp', '  LD V8, VB', '  LD V9, VC',
      '  ADD V9, 1', '  CALL coll', '  SE VF, 0', '  JP land',
      '  CALL drawp', '  ADD VC, 1', '  CALL drawp', '  JP main',
      'land:', '; the piece rests: write it into the board, remove full rows, redraw only if something was removed', '  CALL lock', '  LD VD, VE',
      '  CALL clear_lines', '  SE VD, VE', '  CALL redraw', '  CALL spawn',
      '  SE VF, 0', '  JP gameover', '  LD VD, 20', '  LD VA, 0',
      '  JP main', 'gameover:', '; the new piece does not fit: the board stays on screen, press 5 to play again', '  LD V0, 5',
      '  SKNP V0', '  JP start', '  JP gameover', 'spawn:',
      '; pick a random piece 0..6 (RND gives 0..7: ask again on 7)', 'sp_r:', '  RND V0, 7', '  SE V0, 7',
      '  JP sp_ok', '  JP sp_r', 'sp_ok:', '  LD I, pidv',
      '  LD [I], V0', '  ADD V0, V0', '  ADD V0, V0', '  ADD V0, V0',
      '  LD I, pieces', '  ADD I, V0', '  LD V7, [I]', '  LD I, cur',
      '  LD [I], V7', '  LD VB, 4', '  LD VC, 2', '  CALL copy_cur_tmp',
      '  LD V8, VB', '  LD V9, VC', '  CALL coll', '; blocked: return VF = 1 (the caller ends the game; jumping out of here would leak a stack entry)',
      '  SE VF, 0', '  RET', '  CALL drawp', '  LD VF, 0',
      '  RET', 'copy_cur_tmp:', '  LD I, cur', '  LD V7, [I]',
      '  LD I, tmp', '  LD [I], V7', '  RET', 'coll:',
      '; is piece "tmp" blocked at x=V8, y=V9 ?   VF = 1 when it hits a wall, the floor or a block', '  LD V7, 0', 'cl_loop:', '  LD I, tmp',
      '  ADD I, V7', '  LD V1, [I]', '  ADD V0, V8', '  ADD V1, V9',
      '  LD V2, 9', '  SUB V2, V0', '; VF = 1 when x <= 9 (a negative x wraps to a big number)', '  SE VF, 1',
      '  JP blocked', '  LD V2, 15', '  SUB V2, V1', '  SE VF, 1',
      '  JP blocked', '; cell address = board + y*10 + x', '  LD V2, V1', '  ADD V2, V2',
      '  ADD V2, V2', '  ADD V2, V1', '  ADD V2, V2', '  ADD V2, V0',
      '  LD I, board', '  ADD I, V2', '  LD V0, [I]', '  SE V0, 0',
      '  JP blocked', '  ADD V7, 2', '  SE V7, 8', '  JP cl_loop',
      '  LD VF, 0', '  RET', 'blocked:', '  LD VF, 1',
      '  RET', 'drawp:', '; XOR the 4 cells of the current piece onto the screen (draws it, or erases it when called again)', '  LD V7, 0',
      'dp_loop:', '  LD I, cur', '  ADD I, V7', '  LD V1, [I]',
      '  ADD V0, VB', '  ADD V1, VC', '  ADD V0, V0', '  ADD V1, V1',
      '  ADD V0, 22', '  LD I, cellspr', '  DRW V0, V1, 2', '  ADD V7, 2',
      '  SE V7, 8', '  JP dp_loop', '  RET', 'lock:',
      '; write the 4 cells of the piece into the board', '  LD V7, 0', 'lk_loop:', '  LD I, cur',
      '  ADD I, V7', '  LD V1, [I]', '  ADD V0, VB', '  ADD V1, VC',
      '  LD V2, V1', '  ADD V2, V2', '  ADD V2, V2', '  ADD V2, V1',
      '  ADD V2, V2', '  ADD V2, V0', '  LD I, board', '  ADD I, V2',
      '  LD V0, 1', '  LD [I], V0', '  ADD V7, 2', '  SE V7, 8',
      '  JP lk_loop', '  RET', 'clear_lines:', '; look at every row from the bottom up; a row is full when its ten cells add up to 10',
      '  LD VA, 150', 'cl_next:', '  LD I, board', '  ADD I, VA',
      '  LD V9, [I]', '  ADD V0, V1', '  ADD V0, V2', '  ADD V0, V3',
      '  ADD V0, V4', '  ADD V0, V5', '  ADD V0, V6', '  ADD V0, V7',
      '  ADD V0, V8', '  ADD V0, V9', '  SE V0, 10', '  JP cl_no',
      '  CALL drop_rows', '  ADD VE, 1', '  JP cl_next', 'cl_no:',
      '  SE VA, 0', '  JP cl_dec', '  RET', 'cl_dec:',
      '  ADD VA, 246', '  JP cl_next', 'drop_rows:', '; copy every row above row VA one row down, then empty the top row (a whole row = ten bytes = V0..V9)',
      '  LD VB, VA', 'dr_loop:', '  SE VB, 0', '  JP dr_copy',
      '  LD I, zeros', '  LD V9, [I]', '  LD I, board', '  LD [I], V9',
      '  RET', 'dr_copy:', '  LD VC, VB', '  ADD VC, 246',
      '  LD I, board', '  ADD I, VC', '  LD V9, [I]', '  LD I, board',
      '  ADD I, VB', '  LD [I], V9', '  LD VB, VC', '  JP dr_loop',
      'redraw:', '; clear the screen, draw the walls, the lines counter and every filled cell of the board', '  CLS', '  CALL border',
      '  CALL lines_show', '  LD VA, 0', '  LD VD, 0', 'rd_row:',
      '  LD I, board', '  ADD I, VA', '  LD V9, [I]', '  LD I, cellspr',
      '  LD VB, 22', '  SE V0, 0', '  DRW VB, VD, 2', '  LD VB, 24',
      '  SE V1, 0', '  DRW VB, VD, 2', '  LD VB, 26', '  SE V2, 0',
      '  DRW VB, VD, 2', '  LD VB, 28', '  SE V3, 0', '  DRW VB, VD, 2',
      '  LD VB, 30', '  SE V4, 0', '  DRW VB, VD, 2', '  LD VB, 32',
      '  SE V5, 0', '  DRW VB, VD, 2', '  LD VB, 34', '  SE V6, 0',
      '  DRW VB, VD, 2', '  LD VB, 36', '  SE V7, 0', '  DRW VB, VD, 2',
      '  LD VB, 38', '  SE V8, 0', '  DRW VB, VD, 2', '  LD VB, 40',
      '  SE V9, 0', '  DRW VB, VD, 2', '  ADD VD, 2', '  ADD VA, 10',
      '  SE VA, 160', '  JP rd_row', '  RET', 'border:',
      '  LD I, vline', '  LD V0, 21', '  LD V1, 0', '  DRW V0, V1, 8',
      '  LD V1, 8', '  DRW V0, V1, 8', '  LD V1, 16', '  DRW V0, V1, 8',
      '  LD V1, 24', '  DRW V0, V1, 8', '  LD V0, 42', '  LD V1, 0',
      '  DRW V0, V1, 8', '  LD V1, 8', '  DRW V0, V1, 8', '  LD V1, 16',
      '  DRW V0, V1, 8', '  LD V1, 24', '  DRW V0, V1, 8', '  RET',
      'lines_show:', '; the number of cleared lines, two digits, top left', '  LD I, bcd', '  LD B, VE',
      '  LD V2, [I]', '  LD F, V1', '  LD V3, 3', '  LD V4, 2',
      '  DRW V3, V4, 5', '  LD F, V2', '  LD V3, 9', '  DRW V3, V4, 5',
      '  RET', '; ---- data ----', 'pieces:', '; I, O, T, S, Z, J, L: four (dx, dy) pairs each, 255 = -1',
      '  DB 0xFF, 0x00, 0x00, 0x00, 0x01, 0x00, 0x02, 0x00', '  DB 0x00, 0x00, 0x01, 0x00, 0x00, 0x01, 0x01, 0x01', '  DB 0xFF, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x01', '  DB 0x00, 0x00, 0x01, 0x00, 0xFF, 0x01, 0x00, 0x01',
      '  DB 0xFF, 0x00, 0x00, 0x00, 0x00, 0x01, 0x01, 0x01', '  DB 0xFF, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x01', '  DB 0xFF, 0x00, 0x00, 0x00, 0x01, 0x00, 0xFF, 0x01', 'cellspr:',
      '  DB 0xC0, 0xC0', 'vline:', '  DB 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80', 'zeros:',
      '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', 'bcd:', '  DB 0, 0, 0', 'pidv:',
      '  DB 0', 'cur:', '  DB 0, 0, 0, 0, 0, 0, 0, 0', 'tmp:',
      '  DB 0, 0, 0, 0, 0, 0, 0, 0', 'board:', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0',
      '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0',
      '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0',
      '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0',
      '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0', '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0'].join('\n') });
  ROMS.push({ id: 'river', ipf: 200, name: { en: 'River Patrol (game)', fa: 'گشت رودخانه (بازی)' },
    keys: { en: 'pad 4 (Q) left · 6 (E) right · 5 (W) fire. Stay over the water, shoot boats, fly over the chequered raft for fuel; 5 restarts. Speed 200 is set for you', fa: 'صفحه‌کلید: ۴ (Q) چپ · ۶ (E) راست · ۵ (W) شلیک. روی آب بمان، قایق‌ها را بزن و برای سوخت از روی کلک شطرنجی رد شو؛ ۵ دوباره شروع می‌کند. سرعت ۲۰۰ خودکار تنظیم می‌شود' },
    src: [
      '; RIVER PATROL for the CHIP-8 — fly up the river. 4 = left, 6 = right, 5 = fire (pad: Q E W).',
      '; Stay over the water, shoot the boats, fly over a fuel raft (the chequered one) before the gauge on the right runs out.',
      '; The river is 16 rows of 2 pixels. rows[] holds the x of the left shore for each row; the right shore is 36 further right.',
      '; Scrolling copies every row one step down and redraws only the rows that changed.',
      '; Registers: VB = plane x   VC,VD = boat x,y   VE = boat kind (0 enemy, 1 fuel, 2 gone)',
      ';            V6,V7,V8 = shot on/x/y   V5 = score   V9 = fuel   V4 = tick   V0..V3, VA = scratch',
      'start:',
      '  CLS',
      '  LD V4, 0',
      '  LD V5, 0',
      '  LD V6, 0',
      '  LD VA, 0',
      '; a straight river to begin with',
      'fill:',
      '  LD I, rows',
      '  ADD I, VA',
      '  LD V0, 10',
      '  LD [I], V0',
      '  LD V2, VA',
      '  ADD V2, VA',
      '  LD I, shore',
      '  DRW V0, V2, 2',
      '  ADD V0, 36',
      '  DRW V0, V2, 2',
      '  ADD VA, 1',
      '  SE VA, 16',
      '  JP fill',
      '; fill the fuel gauge',
      '  LD V9, 0',
      '  LD V0, 30',
      '  CALL refuel',
      '  LD VB, 29',
      '  LD I, plane',
      '  LD V0, 27',
      '  DRW VB, V0, 4',
      '  LD VD, 0',
      '  LD VE, 2          ; no boat yet: the first one appears after one screen',
      '',
      '; ---------------- one tick ----------------',
      'main:',
      '  LD V0, 3',
      '  LD DT, V0',
      '  ADD V4, 1',
      '; steer',
      '  LD I, plane',
      '  LD V1, 27',
      '  LD V0, 4',
      '  SKNP V0',
      '  CALL goleft',
      '  LD V0, 6',
      '  SKNP V0',
      '  CALL goright',
      '; fire',
      '  CALL shot',
      '; scroll the river and the boat on every second tick',
      '  LD V0, V4',
      '  LD V1, 1',
      '  AND V0, V1',
      '  SNE V0, 1',
      '  CALL scroll',
      '  CALL hitboat',
      '; touching the boat row?',
      '  SNE VE, 2',
      '  JP shore_check',
      '  LD V2, VD',
      '  LD V3, 25',
      '  SUB V2, V3',
      '  SE VF, 1',
      '  JP shore_check',
      '  LD V2, VC',
      '  ADD V2, 4',
      '  SUB V2, VB',
      '  LD V3, 8',
      '  SUB V3, V2',
      '  SE VF, 1',
      '  JP shore_check',
      '  SNE VE, 0',
      '  JP over           ; rammed an enemy boat',
      '  CALL boat         ; a fuel raft: take it',
      '  LD VE, 2',
      '  LD V0, 6',
      '  LD ST, V0',
      '  LD V0, 8',
      '  CALL refuel',
      'shore_check:',
      '  LD I, rows',
      '  LD V0, 13',
      '  ADD I, V0',
      '  LD V2, [I]        ; V0,V1,V2 = rows 13..15',
      '  LD V1, V0',
      '  CALL aground',
      '  SE VF, 0',
      '  JP over',
      '  LD V1, V2',
      '  CALL aground',
      '  SE VF, 0',
      '  JP over',
      '; burn one unit of fuel every 32 ticks',
      '  LD V0, V4',
      '  LD V1, 31',
      '  AND V0, V1',
      '  SNE V0, 0',
      '  CALL burn',
      '  SNE V9, 0',
      '  JP over',
      'wait:',
      '  LD V0, DT',
      '  SE V0, 0',
      '  JP wait',
      '  JP main',
      '',
      '; ---------------- moving and shooting ----------------',
      'goleft:',
      '  DRW VB, V1, 4',
      '  ADD VB, 254',
      '  DRW VB, V1, 4',
      '  RET',
      'goright:',
      '  DRW VB, V1, 4',
      '  ADD VB, 2',
      '  DRW VB, V1, 4',
      '  RET',
      'shot:',
      '  LD I, bullet',
      '  SNE V6, 1',
      '  JP shotfly',
      '  LD V0, 5',
      '  SKP V0',
      '  RET',
      '  LD V0, 3',
      '  LD ST, V0         ; a short beep',
      '  LD V6, 1',
      '  LD V7, VB',
      '  ADD V7, 2',
      '  LD V8, 25',
      '  DRW V7, V8, 2',
      '  RET',
      'shotfly:',
      '  DRW V7, V8, 2     ; erase',
      '  SNE V8, 1',
      '  JP shotoff',
      '  ADD V8, 252       ; 4 pixels up',
      '  DRW V7, V8, 2',
      '  RET',
      'shotoff:',
      '  LD V6, 0',
      '  RET',
      'hitboat:',
      '  SE V6, 1',
      '  RET',
      '  SNE VE, 2',
      '  RET',
      '  LD V2, V8',
      '  ADD V2, 3',
      '  SUB V2, VD',
      '  LD V3, 7',
      '  SUB V3, V2',
      '  SE VF, 1',
      '  RET',
      '  LD V2, V7',
      '  SUB V2, VC',
      '  LD V3, 4',
      '  SUB V3, V2',
      '  SE VF, 1',
      '  RET',
      '  LD I, bullet',
      '  DRW V7, V8, 2',
      '  LD V6, 0',
      '  CALL boat         ; erase it',
      '  SNE VE, 0',
      '  ADD V5, 1         ; one point per enemy boat (rafts give nothing)',
      '  LD VE, 2',
      '  LD V0, 10',
      '  LD ST, V0         ; hit',
      '  RET',
      '',
      '; ---------------- the river ----------------',
      'scroll:',
      '  CALL boat         ; erase',
      '  LD VA, 15',
      'row:',
      '  LD V0, VA',
      '  ADD V0, 255',
      '  LD I, rows',
      '  ADD I, V0',
      '  LD V1, [I]        ; V0 = row above (new), V1 = this row (old)',
      '  SE V0, V1',
      '  CALL shift',
      '  ADD VA, 255',
      '  SE VA, 0',
      '  JP row',
      '; a new top row: bend left, right, or go straight',
      '  LD I, rows',
      '  LD V0, [I]',
      '  LD V1, V0',
      '  RND V2, 3',
      '  SNE V2, 0',
      '  CALL bendleft',
      '  SNE V2, 1',
      '  CALL bendright',
      '  SE V0, V1',
      '  CALL shift',
      '  ADD VD, 2',
      '  SNE VD, 32',
      '  CALL newboat',
      '  CALL boat         ; draw',
      '  RET',
      'shift:              ; row VA changes its left shore from V1 to V0',
      '  LD I, rows',
      '  ADD I, VA',
      '  LD [I], V0',
      '  LD V2, VA',
      '  ADD V2, VA',
      '  LD I, shore',
      '  DRW V1, V2, 2',
      '  DRW V0, V2, 2',
      '  ADD V1, 36',
      '  ADD V0, 36',
      '  DRW V1, V2, 2',
      '  DRW V0, V2, 2',
      '  RET',
      'bendleft:',
      '  SE V0, 4',
      '  ADD V0, 254',
      '  RET',
      'bendright:',
      '  SE V0, 16',
      '  ADD V0, 2',
      '  RET',
      'newboat:',
      '  LD VD, 0',
      '  RND V0, 3',
      '  LD VE, 0',
      '  SNE V0, 0',
      '  LD VE, 1          ; one in four is a fuel raft',
      '  LD I, rows',
      '  LD V0, [I]',
      '  ADD V0, 8',
      '  RND V1, 23',
      '  ADD V0, V1',
      '  LD VC, V0',
      '  RET',
      'boat:',
      '  SNE VE, 2',
      '  RET',
      '  LD I, enemy',
      '  SNE VE, 1',
      '  LD I, raft',
      '  DRW VC, VD, 2',
      '  RET',
      'aground:            ; V1 = left shore of a row under the plane. VF = 1 if the plane is on land',
      '  ADD V1, 8',
      '  LD V3, VB',
      '  SUB V3, V1',
      '  SE VF, 1',
      '  JP yes',
      '  ADD V1, 23',
      '  SUB V1, VB',
      '  SE VF, 1',
      '  JP yes',
      '  LD VF, 0',
      '  RET',
      'yes:',
      '  LD VF, 1',
      '  RET',
      '',
      '; ---------------- fuel gauge (column 62) ----------------',
      'refuel:             ; add V0 units, at most 30',
      '  LD V1, 62',
      '  LD I, dot',
      'more:',
      '  SNE V9, 30',
      '  RET',
      '  ADD V9, 1',
      '  LD V2, 32',
      '  SUB V2, V9',
      '  DRW V1, V2, 1',
      '  ADD V0, 255',
      '  SE V0, 0',
      '  JP more',
      '  RET',
      'burn:',
      '  LD V1, 62',
      '  LD V2, 32',
      '  SUB V2, V9',
      '  LD I, dot',
      '  DRW V1, V2, 1',
      '  ADD V9, 255',
      '  RET',
      '',
      '; ---------------- game over: the score, then 5 to fly again ----------------',
      'over:',
      '  LD V0, 40',
      '  LD ST, V0         ; crash: a long beep',
      '  CLS',
      '  LD I, digits',
      '  LD B, V5',
      '  LD V2, [I]',
      '  LD V3, 24',
      '  LD V4, 13',
      '  LD F, V0',
      '  DRW V3, V4, 5',
      '  ADD V3, 6',
      '  LD F, V1',
      '  DRW V3, V4, 5',
      '  ADD V3, 6',
      '  LD F, V2',
      '  DRW V3, V4, 5',
      '  LD V0, 5',
      'release:',
      '  SKNP V0',
      '  JP release',
      'again:',
      '  SKP V0',
      '  JP again',
      '  JP start',
      '',
      'plane:',
      '  DB 0x20, 0x70, 0xF8, 0x50',
      'enemy:',
      '  DB 0x70, 0xF8',
      'raft:',
      '  DB 0xA8, 0x50',
      'bullet:',
      '  DB 0x80, 0x80',
      'shore:',
      '  DB 0xFF, 0xFF',
      'dot:',
      '  DB 0x80',
      'digits:',
      '  DB 0, 0, 0',
      'rows:',
      '  DB 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0',
    ].join('\n') });
  ROMS.forEach(function (r) { var a = assemble(r.src); r.rom = a.rom; r.asm = a; });

  return { W: W, H: H, Machine: Machine, assemble: assemble, disasm: disasm, ROMS: ROMS, hex: hex };
});
