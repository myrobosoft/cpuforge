/*
 * cpu.js — the CPU designer engine.
 *
 * Pipeline:  config (what the player designs)
 *              -> buildISA()  : opcodes, instruction width, validation
 *              -> cost()      : gates, clock period, power
 *              -> assemble()  : assembler generated from THAT player's ISA
 *              -> Machine     : deterministic simulator, runs the encoded words
 *
 * Instruction word layout (fixed by the config):  [ opcode | rd | rs | imm ]
 *   opcode bits = enough for the largest opcode number
 *   rd, rs      = log2(register count) bits each
 *   imm         = immBits (also the program address width: ROM has 2^immBits words)
 *
 * Flags: Z (zero), C (carry on add / borrow on sub-compare), N (top bit set).
 * Only ALU instructions change flags. Moves, loads, stores and I/O never do.
 *
 * All errors/warnings are objects {code, en, p} so the UI can translate them.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CPU = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function M(code, en, p) { return { code: code, en: en, p: p || {} }; }
  function pow2(n) { return Math.pow(2, n); }
  function log2ceil(n) { var b = 0; while (pow2(b) < n) b++; return b; }
  function isPow2(n) { return n > 0 && Math.floor(n) === n && pow2(log2ceil(n)) === n; }

  // grp is used for cost accounting and for the block diagram highlight.
  var OPS = [
    { m: 'NOP', fmt: '', grp: 'ctl', en: 'Do nothing', fa: 'هیچ کاری نکن' },
    { m: 'HLT', fmt: '', grp: 'ctl', en: 'Stop the CPU', fa: 'توقف پردازنده' },
    { m: 'MOV', fmt: 'rd,rs', grp: 'move', en: 'rd ← rs', fa: 'کپی رجیستر: rd ← rs' },
    { m: 'LDI', fmt: 'rd,imm', grp: 'move', en: 'rd ← constant', fa: 'بارگذاری عدد ثابت در rd' },
    { m: 'LD', fmt: 'rd,[imm]', grp: 'mem', en: 'rd ← RAM[address]', fa: 'خواندن از RAM با آدرس ثابت' },
    { m: 'ST', fmt: '[imm],rs', grp: 'mem', en: 'RAM[address] ← rs', fa: 'نوشتن در RAM با آدرس ثابت' },
    { m: 'LDX', fmt: 'rd,[rs]', grp: 'mem', en: 'rd ← RAM[rs] (pointer)', fa: 'خواندن از RAM با آدرس داخل رجیستر' },
    { m: 'STX', fmt: '[rd],rs', grp: 'mem', en: 'RAM[rd] ← rs (pointer)', fa: 'نوشتن در RAM با آدرس داخل رجیستر' },
    { m: 'ADD', fmt: 'rd,rs', grp: 'alu', en: 'rd ← rd + rs (sets Z,C,N)', fa: 'جمع: rd ← rd + rs' },
    { m: 'SUB', fmt: 'rd,rs', grp: 'alu', en: 'rd ← rd − rs (C = borrow)', fa: 'تفریق: rd ← rd − rs' },
    { m: 'ADDI', fmt: 'rd,imm', grp: 'alu', en: 'rd ← rd + constant', fa: 'جمع با عدد ثابت' },
    { m: 'INC', fmt: 'rd', grp: 'alu', en: 'rd ← rd + 1', fa: 'یکی اضافه کن' },
    { m: 'DEC', fmt: 'rd', grp: 'alu', en: 'rd ← rd − 1', fa: 'یکی کم کن' },
    { m: 'AND', fmt: 'rd,rs', grp: 'logic', en: 'rd ← rd AND rs', fa: 'و بیتی' },
    { m: 'OR', fmt: 'rd,rs', grp: 'logic', en: 'rd ← rd OR rs', fa: 'یا بیتی' },
    { m: 'XOR', fmt: 'rd,rs', grp: 'logic', en: 'rd ← rd XOR rs', fa: 'یای انحصاری بیتی' },
    { m: 'NOT', fmt: 'rd', grp: 'logic', en: 'rd ← NOT rd', fa: 'نقیض بیتی' },
    { m: 'SHL', fmt: 'rd', grp: 'shift', en: 'shift left 1 (C = old top bit)', fa: 'شیفت به چپ یک بیت' },
    { m: 'SHR', fmt: 'rd', grp: 'shift', en: 'shift right 1 (C = old low bit)', fa: 'شیفت به راست یک بیت' },
    { m: 'CMP', fmt: 'rd,rs', grp: 'alu', en: 'compare rd − rs (flags only)', fa: 'مقایسه (فقط پرچم‌ها)' },
    { m: 'CMPI', fmt: 'rd,imm', grp: 'alu', en: 'compare rd − constant', fa: 'مقایسه با عدد ثابت' },
    { m: 'MUL', fmt: 'rd,rs', grp: 'mul', en: 'rd ← rd × rs (C = overflow)', fa: 'ضرب (گران!)' },
    { m: 'JMP', fmt: 'imm', grp: 'jump', en: 'jump always', fa: 'پرش بی‌قید' },
    { m: 'JZ', fmt: 'imm', grp: 'jump', en: 'jump if Z=1', fa: 'پرش اگر صفر' },
    { m: 'JNZ', fmt: 'imm', grp: 'jump', en: 'jump if Z=0', fa: 'پرش اگر صفر نباشد' },
    { m: 'JC', fmt: 'imm', grp: 'jump', en: 'jump if C=1', fa: 'پرش اگر رقم نقلی/قرض' },
    { m: 'JNC', fmt: 'imm', grp: 'jump', en: 'jump if C=0', fa: 'پرش اگر رقم نقلی/قرض نباشد' },
    { m: 'JN', fmt: 'imm', grp: 'jump', en: 'jump if N=1', fa: 'پرش اگر منفی (بیت بالا ۱)' },
    { m: 'CALL', fmt: 'imm', grp: 'stack', en: 'call subroutine (needs stack)', fa: 'فراخوانی زیربرنامه' },
    { m: 'RET', fmt: '', grp: 'stack', en: 'return from subroutine', fa: 'بازگشت از زیربرنامه' },
    { m: 'PUSH', fmt: 'rd', grp: 'stack', en: 'push rd on the stack', fa: 'گذاشتن rd روی پشته' },
    { m: 'POP', fmt: 'rd', grp: 'stack', en: 'pop the stack into rd', fa: 'برداشتن از پشته در rd' },
    { m: 'IN', fmt: 'rd', grp: 'io', en: 'rd ← next input value', fa: 'خواندن مقدار بعدی ورودی' },
    { m: 'OUT', fmt: 'rd', grp: 'io', en: 'send rd to the output port', fa: 'ارسال rd به خروجی' }
  ];
  var BY_MN = {};
  OPS.forEach(function (o) { BY_MN[o.m] = o; });
  var ALL = OPS.map(function (o) { return o.m; });
  function without(list, drop) { return list.filter(function (m) { return drop.indexOf(m) < 0; }); }

  var PRESETS = {
    nano4: {
      name: 'Nano-4', bits: 4, regs: 4, immBits: 6, memWords: 16, stack: 0, micro: 'multi',
      ops: ['NOP', 'HLT', 'MOV', 'LDI', 'LD', 'ST', 'ADD', 'SUB', 'INC', 'DEC', 'CMP', 'JMP', 'JZ', 'JNZ', 'JC', 'IN', 'OUT']
    },
    classic8: {
      name: 'Classic-8', bits: 8, regs: 8, immBits: 8, memWords: 256, stack: 4, micro: 'multi',
      ops: without(ALL, ['MUL'])
    },
    full8: {
      name: 'Everything-8', bits: 8, regs: 8, immBits: 8, memWords: 256, stack: 8, micro: 'multi',
      ops: ALL.slice()
    }
  };

  // The player's own gate-level ALU (set by the UI / tests). { eval(op,a,b)->{r,c}, transistors, gates, depth }; op: 0 ADD 1 SUB 2 AND 3 OR 4 XOR
  var customAlu = null;
  function setCustomAlu(a) { customAlu = a || null; }
  function getCustomAlu() { return customAlu; }

  function normalize(cfg) {
    cfg = cfg || {};
    return {
      name: cfg.name || 'My CPU',
      bits: +cfg.bits || 8,
      regs: +cfg.regs || 8,
      immBits: +cfg.immBits || 8,
      memWords: +cfg.memWords || 256,
      stack: (cfg.stack === undefined || cfg.stack === null || cfg.stack === '') ? 8 : +cfg.stack,
      micro: cfg.micro === 'single' ? 'single' : 'multi',
      alu: cfg.alu === 'custom' ? 'custom' : 'builtin',
      ops: Array.isArray(cfg.ops) ? cfg.ops.slice() : ALL.slice(),
      opcodes: Object.assign({}, cfg.opcodes || {})
    };
  }

  // ---- ISA --------------------------------------------------------------------
  function buildISA(cfg) {
    cfg = normalize(cfg);
    var errors = [], warnings = [];
    if ([4, 8, 16].indexOf(cfg.bits) < 0) errors.push(M('bits', 'Data width must be 4, 8 or 16 bits'));
    if (cfg.alu === 'custom') {
      if (cfg.bits !== 4) errors.push(M('alubits', 'The gate-level ALU is 4-bit: set the data width to 4 or switch back to the built-in ALU'));
      else if (!customAlu) errors.push(M('noalu', 'No gate-level ALU saved yet: build one in the Logic lab (mission B6) and press “Use as my CPU ALU”, or switch back to the built-in ALU'));
    }
    if ([2, 4, 8, 16].indexOf(cfg.regs) < 0) errors.push(M('regs', 'Register count must be 2, 4, 8 or 16'));
    if (!(cfg.immBits >= 4 && cfg.immBits <= 16)) errors.push(M('immbits', 'Immediate/address field must be 4–16 bits'));
    if (!(isPow2(cfg.memWords) && cfg.memWords >= 4 && cfg.memWords <= 65536)) errors.push(M('memsize', 'RAM size must be a power of two between 4 and 65536 words'));
    if (!(cfg.stack >= 0 && cfg.stack <= 32 && Math.floor(cfg.stack) === cfg.stack)) errors.push(M('stacksize', 'Stack depth must be 0–32'));

    var enabled = OPS.filter(function (o) { return cfg.ops.indexOf(o.m) >= 0; });
    if (!enabled.length) errors.push(M('noops', 'Your CPU has no instructions yet'));

    var used = {}, byMn = {};
    enabled.forEach(function (o) {
      var ov = cfg.opcodes[o.m];
      if (ov === undefined || ov === null || ov === '') return;
      ov = +ov;
      if (!(ov >= 0 && Math.floor(ov) === ov)) errors.push(M('badop', 'Opcode for ' + o.m + ' must be a whole number ≥ 0', { m: o.m }));
      else if (used[ov] !== undefined) errors.push(M('dupop', 'Opcode ' + ov + ' is used by both ' + used[ov] + ' and ' + o.m, { n: ov, a: used[ov], b: o.m }));
      else { used[ov] = o.m; byMn[o.m] = ov; }
    });
    var next = 0;
    enabled.forEach(function (o) {
      if (byMn[o.m] !== undefined) return;
      while (used[next] !== undefined) next++;
      used[next] = o.m; byMn[o.m] = next;
    });

    var list = enabled.map(function (o) { return { m: o.m, op: byMn[o.m], def: o }; })
      .sort(function (a, b) { return a.op - b.op; });
    var byOpcode = {}, maxOp = 0;
    list.forEach(function (e) { byOpcode[e.op] = e; if (e.op > maxOp) maxOp = e.op; });

    var opBits = Math.max(1, log2ceil(maxOp + 1));
    var regBits = Math.max(1, log2ceil(cfg.regs));
    var width = opBits + 2 * regBits + cfg.immBits;
    var has = {};
    list.forEach(function (e) { has[e.m] = true; });

    if (cfg.stack === 0 && (has.CALL || has.RET || has.PUSH || has.POP)) {
      errors.push(M('nostack', 'CALL/RET/PUSH/POP need a stack, but stack depth is 0'));
    }
    if (enabled.length && !has.HLT) warnings.push(M('nohlt', 'No HLT instruction: programs cannot stop cleanly'));
    if (cfg.immBits < cfg.bits && (has.LDI || has.ADDI || has.CMPI)) {
      warnings.push(M('smallimm', 'Constants are only ' + cfg.immBits + ' bits wide (max ' + (pow2(cfg.immBits) - 1) + ')', { n: cfg.immBits, max: pow2(cfg.immBits) - 1 }));
    }
    if (cfg.memWords > pow2(cfg.immBits) && (has.LD || has.ST)) {
      warnings.push(M('directreach', 'LD/ST can only reach the first ' + pow2(cfg.immBits) + ' RAM words', { n: pow2(cfg.immBits) }));
    }
    if (cfg.memWords > pow2(cfg.bits) && (has.LDX || has.STX)) {
      warnings.push(M('ptrreach', 'Pointer registers can only reach the first ' + pow2(cfg.bits) + ' RAM words', { n: pow2(cfg.bits) }));
    }
    return {
      ok: errors.length === 0, errors: errors, warnings: warnings, list: list, byMn: byMn,
      byOpcode: byOpcode, opBits: opBits, regBits: regBits, immBits: cfg.immBits,
      width: width, progWords: pow2(cfg.immBits), has: has
    };
  }

  // ---- cost model ---------------------------------------------------------------
  // Numbers are "gate equivalents"; they are a game model, not a synthesis result.
  function cyclesFor(cfg, m) {
    if (cfg.micro === 'single') return 1;
    var c = 3; // fetch, decode, execute
    var g = BY_MN[m] ? BY_MN[m].grp : 'ctl';
    if (g === 'mem' || g === 'stack' || g === 'io') c += 1;
    if (g === 'mul') c += cfg.bits; // iterative shift-and-add multiplier
    return c;
  }

  function cost(cfg, isa) {
    cfg = normalize(cfg);
    isa = isa || buildISA(cfg);
    var B = cfg.bits, has = isa.has || {};
    function any() { for (var i = 0; i < arguments.length; i++) if (has[arguments[i]]) return true; return false; }
    var p = {};
    p.regs = cfg.regs * B * 5;
    var alu = 0;
    if (any('ADD', 'SUB', 'ADDI', 'INC', 'DEC', 'CMP', 'CMPI')) alu += B * 5;
    if (any('SUB', 'CMP', 'CMPI', 'DEC')) alu += B * 1.5;
    if (any('INC', 'DEC')) alu += B;
    if (has.AND) alu += B;
    if (has.OR) alu += B;
    if (has.XOR) alu += B * 2;
    if (has.NOT) alu += B;
    if (has.SHL) alu += B * 1.5;
    if (has.SHR) alu += B * 1.5;
    if (has.MUL) alu += cfg.micro === 'single' ? B * B * 14 : B * B * 8;
    var galu = (cfg.alu === 'custom' && B === 4 && customAlu) ? customAlu : null;
    if (galu) {
      // the player's own gate-level ALU replaces the built-in arithmetic/logic block (NOT / shifts / multiplier stay)
      alu = Math.round(galu.transistors / 4) + (has.NOT ? B : 0) + (has.SHL ? B * 1.5 : 0) + (has.SHR ? B * 1.5 : 0) +
        (has.MUL ? (cfg.micro === 'single' ? B * B * 14 : B * B * 8) : 0);
    }
    p.alu = Math.round(alu);
    p.flags = any('ADD', 'SUB', 'ADDI', 'INC', 'DEC', 'CMP', 'CMPI', 'AND', 'OR', 'XOR', 'NOT', 'SHL', 'SHR', 'MUL') ? 15 : 0;
    p.pc = isa.immBits * 8;
    p.ir = isa.width * 5;
    p.ctrl = isa.list.length * 6 + isa.opBits * 4 +
      (cfg.micro === 'multi' ? 40 + B * 10 : Math.round(alu * 0.25));
    p.ram = Math.round(cfg.memWords * B * 1.5);
    p.rom = Math.round(isa.progWords * isa.width * 0.5);
    p.stack = cfg.stack > 0 ? cfg.stack * Math.max(isa.immBits, B) * 5 + 20 : 0;
    p.io = (has.IN ? B * 2 : 0) + (has.OUT ? B * 2 : 0);
    var gates = 0;
    for (var k in p) gates += p[k];

    var lg = Math.log(cfg.memWords) / Math.LN2;
    var tAlu = 2 + 0.55 * B + ((has.MUL && cfg.micro === 'single') ? 1.1 * B : 0);
    if (galu) tAlu = Math.max(tAlu * 0 + 0.5 + 0.28 * galu.depth, 1.5) + ((has.MUL && cfg.micro === 'single') ? 1.1 * B : 0);
    var tMem = 3 + 0.25 * lg;
    var tFetch = 2.5 + 0.2 * isa.immBits;
    var tDec = 1.5 + 0.1 * isa.opBits;
    var period = cfg.micro === 'multi'
      ? Math.max(tAlu, tMem, tFetch, tDec) + 1
      : tFetch + tDec + tAlu + tMem + 1;
    var mhz = 1000 / period;
    return {
      parts: p, gates: Math.round(gates), periodNs: period, mhz: mhz,
      powerMw: gates * mhz * 0.00004
    };
  }

  // ---- encoding ---------------------------------------------------------------------
  function encode(isa, op, rd, rs, imm) {
    return ((op * pow2(isa.regBits) + rd) * pow2(isa.regBits) + rs) * pow2(isa.immBits) + imm;
  }
  function decode(word, isa) {
    var iw = pow2(isa.immBits), rw = pow2(isa.regBits);
    var imm = word % iw, t = Math.floor(word / iw);
    var rs = t % rw; t = Math.floor(t / rw);
    var rd = t % rw, op = Math.floor(t / rw);
    return { op: op, rd: rd, rs: rs, imm: imm, e: isa.byOpcode[op] || null };
  }
  function fmtOperands(fmt, rd, rs, imm) {
    if (!fmt) return '';
    return fmt.split(',').map(function (k) {
      switch (k) {
        case 'rd': return 'R' + rd;
        case 'rs': return 'R' + rs;
        case 'imm': return String(imm);
        case '[imm]': return '[' + imm + ']';
        case '[rs]': return '[R' + rs + ']';
        case '[rd]': return '[R' + rd + ']';
      }
      return '?';
    }).join(', ');
  }
  function disasm(word, isa) {
    var d = decode(word, isa);
    if (!d.e) return '???';
    var ops = fmtOperands(d.e.def.fmt, d.rd, d.rs, d.imm);
    return d.e.m + (ops ? ' ' + ops : '');
  }

  // ---- assembler ------------------------------------------------------------------------
  // numbers: 12, 0x1F, 0b101, 'A';  expressions: label+1, N-1;  comments: ; or //
  function evalExpr(s, syms) {
    s = s.trim();
    if (!s) return { err: 'empty' };
    var re = /\s*([+-])?\s*(0x[0-9a-f]+|0b[01]+|\d+|'[^']'|[a-z_.$][\w.$]*)\s*/iy;
    var pos = 0, total = 0, first = true, m;
    while (pos < s.length) {
      re.lastIndex = pos;
      m = re.exec(s);
      if (!m) return { err: 'syntax' };
      var sign = m[1] || '', tok = m[2], v;
      if (!first && !sign) return { err: 'syntax' };
      if (/^0x/i.test(tok)) v = parseInt(tok.slice(2), 16);
      else if (/^0b/i.test(tok)) v = parseInt(tok.slice(2), 2);
      else if (/^\d/.test(tok)) v = parseInt(tok, 10);
      else if (tok.charAt(0) === "'") v = tok.charCodeAt(1);
      else {
        var key = tok.toLowerCase();
        if (!Object.prototype.hasOwnProperty.call(syms, key)) return { err: 'undef', name: tok };
        v = syms[key];
      }
      total += sign === '-' ? -v : v;
      first = false; pos = re.lastIndex;
    }
    return { value: total };
  }

  function assemble(source, cfg, isa) {
    cfg = normalize(cfg);
    isa = isa || buildISA(cfg);
    var errors = [], warnings = [], lines = String(source || '').split(/\r?\n/);
    var stmts = [], syms = {}, labels = {}, dataInit = [], addr = 0, i;
    function err(line, code, en, p) { var e = M(code, en, p); e.line = line; errors.push(e); }

    // pass 1: labels, constants, directives, collect instructions
    for (var ln = 0; ln < lines.length; ln++) {
      var raw = lines[ln];
      var text = raw.replace(/(;|\/\/).*$/, '').trim();
      var lineNo = ln + 1, mm;
      if (!text) continue;
      while ((mm = /^([A-Za-z_.$][\w.$]*)\s*:\s*/.exec(text))) {
        var lab = mm[1].toLowerCase();
        if (Object.prototype.hasOwnProperty.call(syms, lab)) err(lineNo, 'duplabel', 'Label "' + mm[1] + '" is defined twice', { name: mm[1] });
        else { syms[lab] = addr; labels[lab] = addr; }
        text = text.slice(mm[0].length);
      }
      if (!text) continue;
      if (text.charAt(0) === '.') {
        var dm = /^\.([a-z]+)\s*(.*)$/i.exec(text);
        var dir = dm ? dm[1].toLowerCase() : '', rest = dm ? dm[2] : '';
        if (dir === 'equ') {
          var em = /^([A-Za-z_.$][\w.$]*)\s*,?\s*(.+)$/.exec(rest);
          if (!em) { err(lineNo, 'equsyntax', 'Use: .equ NAME, value', {}); continue; }
          var ev = evalExpr(em[2], syms);
          if (ev.err) { err(lineNo, 'badexpr', 'Cannot evaluate "' + em[2] + '"', { s: em[2] }); continue; }
          syms[em[1].toLowerCase()] = ev.value;
        } else if (dir === 'data') {
          var parts = rest.split(','), vals = [], a0 = null, okd = true;
          for (i = 0; i < parts.length; i++) {
            var r = evalExpr(parts[i], syms);
            if (r.err) { err(lineNo, 'badexpr', 'Cannot evaluate "' + parts[i].trim() + '"', { s: parts[i].trim() }); okd = false; break; }
            var v = r.value;
            if (i === 0) a0 = v;
            else {
              if (v < 0) v += pow2(cfg.bits);
              if (v < 0 || v >= pow2(cfg.bits)) { err(lineNo, 'datafit', 'Value ' + r.value + ' does not fit in ' + cfg.bits + ' bits', { v: r.value, bits: cfg.bits }); okd = false; break; }
              vals.push(v);
            }
          }
          if (okd && (a0 === null || a0 < 0 || a0 + vals.length > cfg.memWords)) { err(lineNo, 'datarange', '.data goes outside RAM', {}); okd = false; }
          if (okd) dataInit.push({ addr: a0, values: vals });
        } else {
          err(lineNo, 'baddir', 'Unknown directive ".' + dir + '" (use .equ or .data)', { d: dir });
        }
        continue;
      }
      var im = /^([A-Za-z]+)\s*(.*)$/.exec(text);
      if (!im) { err(lineNo, 'syntax', 'Cannot understand this line', {}); continue; }
      stmts.push({
        line: lineNo, addr: addr, mn: im[1].toUpperCase(),
        operands: im[2].trim() ? im[2].split(',').map(function (s) { return s.trim(); }) : [], text: raw.trim()
      });
      addr++;
    }
    if (stmts.length > isa.progWords) {
      err(stmts[isa.progWords].line, 'toolong', 'Program has ' + stmts.length + ' instructions but ROM holds only ' + isa.progWords, { n: stmts.length, max: isa.progWords });
    }

    function parseReg(tok) {
      var m = /^r(\d+)$/i.exec(tok);
      if (!m) return { bad: 'notreg' };
      var idx = parseInt(m[1], 10);
      if (idx >= cfg.regs) return { bad: 'regrange', idx: idx };
      return { v: idx };
    }

    // pass 2: encode
    var words = [], program = [];
    stmts.forEach(function (s) {
      var e = isa.byMn[s.mn] !== undefined ? isa.byOpcode[isa.byMn[s.mn]] : null;
      if (!e) {
        if (BY_MN[s.mn]) err(s.line, 'notenabled', 'Instruction ' + s.mn + ' is not in your CPU. Add it in the Design tab or build it from simpler instructions', { m: s.mn });
        else err(s.line, 'unknownop', 'Unknown instruction "' + s.mn + '"', { m: s.mn });
        return;
      }
      var kinds = e.def.fmt ? e.def.fmt.split(',') : [];
      if (s.operands.length !== kinds.length) {
        err(s.line, 'argcount', s.mn + ' takes ' + kinds.length + ' operand(s): ' + (e.def.fmt || 'none'), { m: s.mn, n: kinds.length, fmt: e.def.fmt });
        return;
      }
      var rd = 0, rs = 0, imm = 0, good = true;
      kinds.forEach(function (k, idx) {
        if (!good) return;
        var tok = s.operands[idx];
        var bracket = /^\[(.*)\]$/.exec(tok);
        var inner = bracket ? bracket[1].trim() : tok;
        var base = k.replace(/[\[\]]/g, '');
        if (k.charAt(0) === '[' && !bracket) { err(s.line, 'needbracket', s.mn + ' needs a memory operand like [' + tok + ']', { m: s.mn, s: tok }); good = false; return; }
        if (k.charAt(0) !== '[' && bracket) { err(s.line, 'nobracket', s.mn + ' does not take a memory operand [..] here', { m: s.mn }); good = false; return; }
        if (base === 'rd' || base === 'rs') {
          var rr = parseReg(inner);
          if (rr.bad === 'notreg') { err(s.line, 'notreg', 'Expected a register (R0–R' + (cfg.regs - 1) + ') but found "' + tok + '"', { s: tok, max: cfg.regs - 1 }); good = false; return; }
          if (rr.bad === 'regrange') { err(s.line, 'regrange', 'R' + rr.idx + ' does not exist: this CPU has ' + cfg.regs + ' registers (R0–R' + (cfg.regs - 1) + ')', { idx: rr.idx, n: cfg.regs }); good = false; return; }
          if (base === 'rd') rd = rr.v; else rs = rr.v;
        } else {
          if (/^r\d+$/i.test(inner)) { err(s.line, 'wantnum', s.mn + ' expects a number or label here, not a register', { m: s.mn }); good = false; return; }
          var r = evalExpr(inner, syms);
          if (r.err === 'undef') {
            var near = '';
            err(s.line, 'undef', 'Unknown label or constant "' + r.name + '"' + near, { name: r.name }); good = false; return;
          }
          if (r.err) { err(s.line, 'badexpr', 'Cannot evaluate "' + inner + '"', { s: inner }); good = false; return; }
          var val = r.value, isData = (s.mn === 'LDI' || s.mn === 'ADDI' || s.mn === 'CMPI');
          if (isData) {
            if (val < 0) {
              if (val < -pow2(cfg.bits - 1)) { err(s.line, 'bigconst', 'Constant ' + val + ' is too small for ' + cfg.bits + ' bits', { v: val, bits: cfg.bits }); good = false; return; }
              val += pow2(cfg.bits);
            } else if (val >= pow2(cfg.bits)) { err(s.line, 'bigconst', 'Constant ' + val + ' does not fit in ' + cfg.bits + ' data bits (max ' + (pow2(cfg.bits) - 1) + ')', { v: val, bits: cfg.bits, max: pow2(cfg.bits) - 1 }); good = false; return; }
          } else if (val < 0) { err(s.line, 'negaddr', 'Address cannot be negative', {}); good = false; return; }
          if (val >= pow2(cfg.immBits)) {
            err(s.line, 'immfit', 'Value ' + r.value + ' does not fit in the ' + cfg.immBits + '-bit immediate field (max ' + (pow2(cfg.immBits) - 1) + '). Widen the field in the Design tab', { v: r.value, bits: cfg.immBits, max: pow2(cfg.immBits) - 1 });
            good = false; return;
          }
          imm = val;
        }
      });
      if (!good) return;
      var word = encode(isa, e.op, rd, rs, imm);
      words.push(word);
      program.push({ addr: s.addr, mn: s.mn, op: e.op, rd: rd, rs: rs, imm: imm, line: s.line, text: s.text, word: word });
    });

    return {
      ok: errors.length === 0, errors: errors, warnings: warnings, words: errors.length ? [] : words,
      program: program, labels: labels, symbols: syms, dataInit: dataInit, isa: isa
    };
  }

  // ---- machine ----------------------------------------------------------------------------
  function Machine(cfg, asm, init) {
    this.cfg = normalize(cfg);
    this.isa = asm.isa || buildISA(this.cfg);
    this.words = asm.words || [];
    this.dec = this.words.map(function (w) { return decode(w, this.isa); }, this);
    this.mask = pow2(this.cfg.bits) - 1;
    this.msb = pow2(this.cfg.bits - 1);
    this.galu = (this.cfg.alu === 'custom' && this.cfg.bits === 4) ? customAlu : null;
    this.init = init || {};
    this.dataInit = asm.dataInit || [];
    this.cyc = {};
    for (var k in BY_MN) this.cyc[k] = cyclesFor(this.cfg, k);
    this.reset();
  }

  Machine.prototype.reset = function () {
    var c = this.cfg, mask = this.mask, i;
    this.regs = []; for (i = 0; i < c.regs; i++) this.regs.push(0);
    this.mem = []; for (i = 0; i < c.memWords; i++) this.mem.push(0);
    for (i = 0; i < this.dataInit.length; i++) {
      var d = this.dataInit[i];
      for (var j = 0; j < d.values.length; j++) this.mem[d.addr + j] = d.values[j] & mask;
    }
    var im = this.init.mem || [];
    for (i = 0; i < im.length && i < this.mem.length; i++) this.mem[i] = im[i] & mask;
    this.pc = 0; this.z = 0; this.c = 0; this.n = 0;
    this.stack = [];
    this.input = (this.init.input || []).slice();
    this.out = [];
    this.cycles = 0; this.instrs = 0;
    this.halted = false; this.error = null; this.last = null;
    this.touched = {}; // RAM addresses written, for the UI
  };

  Machine.prototype.fail = function (e) { this.error = e; return null; };

  Machine.prototype.flags = function (res, carry) {
    this.z = res === 0 ? 1 : 0;
    this.n = (res & this.msb) ? 1 : 0;
    this.c = carry ? 1 : 0;
  };

  Machine.prototype.step = function () {
    if (this.halted || this.error) return null;
    var pc = this.pc;
    if (pc < 0 || pc >= this.dec.length) return this.fail(M('pcrun', 'The program ran past its last instruction (is there a HLT?)', { pc: pc }));
    var d = this.dec[pc];
    if (!d.e) return this.fail(M('illegal', 'Illegal instruction at ' + pc + ' (opcode ' + d.op + ' is not in your ISA)', { pc: pc, op: d.op }));
    var m = d.e.m, mask = this.mask, r = this.regs, rd = d.rd, rs = d.rs, imm = d.imm;
    var tr = { pc: pc, m: m, rd: rd, rs: rs, imm: imm, word: this.words[pc], read: -1, write: -1, wreg: -1, jumped: false, alu: false, io: null, grp: d.e.def.grp };
    var next = pc + 1, a, b, res, addr, p;
    this.cycles += this.cyc[m];
    switch (m) {
      case 'NOP': break;
      case 'HLT': this.halted = true; next = pc; break;
      case 'MOV': r[rd] = r[rs]; tr.wreg = rd; break;
      case 'LDI': r[rd] = imm & mask; tr.wreg = rd; break;
      case 'LD': case 'LDX':
        addr = (m === 'LD') ? imm : r[rs];
        if (addr >= this.mem.length) return this.fail(M('memrange', 'Memory address ' + addr + ' is outside RAM (' + this.mem.length + ' words)', { addr: addr, size: this.mem.length, pc: pc }));
        r[rd] = this.mem[addr]; tr.wreg = rd; tr.read = addr; break;
      case 'ST': case 'STX':
        addr = (m === 'ST') ? imm : r[rd];
        if (addr >= this.mem.length) return this.fail(M('memrange', 'Memory address ' + addr + ' is outside RAM (' + this.mem.length + ' words)', { addr: addr, size: this.mem.length, pc: pc }));
        this.mem[addr] = r[rs]; tr.write = addr; this.touched[addr] = true; break;
      case 'ADD': case 'ADDI': case 'INC':
        a = r[rd]; b = (m === 'ADD') ? r[rs] : (m === 'INC' ? 1 : imm & mask);
        if (this.galu) { var g0 = this.galu.eval(0, a, b); res = g0.r; r[rd] = res; this.flags(res, g0.c); tr.wreg = rd; tr.alu = true; break; }
        p = a + b; res = p & mask; r[rd] = res; this.flags(res, p > mask); tr.wreg = rd; tr.alu = true; break;
      case 'SUB': case 'DEC': case 'CMP': case 'CMPI':
        a = r[rd]; b = (m === 'SUB' || m === 'CMP') ? r[rs] : (m === 'DEC' ? 1 : imm & mask);
        if (this.galu) { var g1 = this.galu.eval(1, a, b); res = g1.r; if (m === 'SUB' || m === 'DEC') { r[rd] = res; tr.wreg = rd; } this.flags(res, g1.c); tr.alu = true; break; }
        res = (a - b + mask + 1) & mask;
        if (m === 'SUB' || m === 'DEC') { r[rd] = res; tr.wreg = rd; }
        this.flags(res, a < b); tr.alu = true; break;
      case 'AND': if (this.galu) { var g2 = this.galu.eval(2, r[rd], r[rs]); r[rd] = g2.r; this.flags(g2.r, g2.c); } else { r[rd] = r[rd] & r[rs]; this.flags(r[rd], 0); } tr.wreg = rd; tr.alu = true; break;
      case 'OR': if (this.galu) { var g3 = this.galu.eval(3, r[rd], r[rs]); r[rd] = g3.r; this.flags(g3.r, g3.c); } else { r[rd] = r[rd] | r[rs]; this.flags(r[rd], 0); } tr.wreg = rd; tr.alu = true; break;
      case 'XOR': if (this.galu) { var g4 = this.galu.eval(4, r[rd], r[rs]); r[rd] = g4.r; this.flags(g4.r, g4.c); } else { r[rd] = r[rd] ^ r[rs]; this.flags(r[rd], 0); } tr.wreg = rd; tr.alu = true; break;
      case 'NOT': r[rd] = (~r[rd]) & mask; this.flags(r[rd], 0); tr.wreg = rd; tr.alu = true; break;
      case 'SHL': a = r[rd]; r[rd] = (a * 2) & mask; this.flags(r[rd], a & this.msb); tr.wreg = rd; tr.alu = true; break;
      case 'SHR': a = r[rd]; r[rd] = a >>> 1; this.flags(r[rd], a & 1); tr.wreg = rd; tr.alu = true; break;
      case 'MUL': p = r[rd] * r[rs]; res = p % (mask + 1); r[rd] = res; this.flags(res, p > mask); tr.wreg = rd; tr.alu = true; break;
      case 'JMP': next = imm; tr.jumped = true; break;
      case 'JZ': if (this.z) { next = imm; tr.jumped = true; } break;
      case 'JNZ': if (!this.z) { next = imm; tr.jumped = true; } break;
      case 'JC': if (this.c) { next = imm; tr.jumped = true; } break;
      case 'JNC': if (!this.c) { next = imm; tr.jumped = true; } break;
      case 'JN': if (this.n) { next = imm; tr.jumped = true; } break;
      case 'CALL':
        if (this.stack.length >= this.cfg.stack) return this.fail(M('stackover', 'Stack overflow (depth ' + this.cfg.stack + ')', { n: this.cfg.stack, pc: pc }));
        this.stack.push(pc + 1); next = imm; tr.jumped = true; break;
      case 'RET':
        if (!this.stack.length) return this.fail(M('stackunder', 'RET with an empty stack', { pc: pc }));
        next = this.stack.pop(); tr.jumped = true; break;
      case 'PUSH':
        if (this.stack.length >= this.cfg.stack) return this.fail(M('stackover', 'Stack overflow (depth ' + this.cfg.stack + ')', { n: this.cfg.stack, pc: pc }));
        this.stack.push(r[rd]); break;
      case 'POP':
        if (!this.stack.length) return this.fail(M('stackunder', 'POP from an empty stack', { pc: pc }));
        r[rd] = this.stack.pop() & mask; tr.wreg = rd; break;
      case 'IN':
        if (!this.input.length) return this.fail(M('noinput', 'IN: there is no more input to read', { pc: pc }));
        r[rd] = this.input.shift() & mask; tr.wreg = rd; tr.io = 'in'; break;
      case 'OUT':
        this.out.push({ v: r[rd], cycle: this.cycles }); tr.io = 'out'; break;
    }
    this.pc = next;
    this.instrs++;
    this.last = tr;
    return tr;
  };

  // breakpoints: object keyed by instruction address. Stops BEFORE executing it.
  Machine.prototype.run = function (maxCycles, breakpoints) {
    var limit = this.cycles + maxCycles, first = true;
    while (!this.halted && !this.error) {
      if (this.cycles >= limit) return { reason: 'limit' };
      if (breakpoints && !first && breakpoints[this.pc]) return { reason: 'break' };
      first = false;
      this.step();
    }
    return { reason: this.error ? 'error' : 'halt' };
  };

  // One-shot helper: assemble + run.
  function runProgram(cfg, source, init, maxCycles) {
    var c = normalize(cfg), isa = buildISA(c);
    var asm = assemble(source, c, isa);
    if (!asm.ok) return { asm: asm, ok: false };
    var m = new Machine(c, asm, init);
    var r = m.run(maxCycles || 1000000);
    return { asm: asm, machine: m, result: r, ok: true };
  }

  return {
    OPS: OPS, BY_MN: BY_MN, ALL: ALL, PRESETS: PRESETS, M: M,
    normalize: normalize, buildISA: buildISA, cost: cost, cyclesFor: cyclesFor,
    encode: encode, decode: decode, disasm: disasm, evalExpr: evalExpr,
    assemble: assemble, setCustomAlu: setCustomAlu, getCustomAlu: getCustomAlu, Machine: Machine, runProgram: runProgram
  };
});
