/*
 * asmtrack.js — R4.2: "Write your own assembler". Four contest-style problems in which YOUR program (on YOUR CPU)
 * reads the source text of a VM8 program, one ASCII byte per IN (the text ends with a 0 byte) and prints the machine code bytes.
 * The expected output always comes from the host's own VM8 assembler, so a correct answer is a working assembler.
 * Same shape as Contest problems, so Contest.judge runs them unchanged (with a larger cycle budget).
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory(isNode ? require('./vm8.js') : root.Vm8, isNode ? require('./mini.js') : root.Mini);
  if (isNode) module.exports = api; else root.AsmTrack = api;
})(typeof self !== 'undefined' ? self : this, function (Vm8, Mini) {
  'use strict';
  var L2 = function (en, fa) { return { en: en, fa: fa }; };
  function lcg(seed) { var a = seed >>> 0; return function (n) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return (a >>> 8) % n; }; }
  function codes(str) { var o = []; for (var i = 0; i < str.length; i++) o.push(str.charCodeAt(i)); o.push(0); return o; }
  var HEX = '0123456789ABCDEF';

  // ---- generators (deterministic) ----
  function hexSrc(r, n, letters) { var t = []; for (var i = 0; i < n; i++) { var s = ''; for (var k = 0; k < 2; k++) s += letters ? HEX[r(16)] : HEX[r(10)]; t.push(s); } return t.join(' '); }
  function hexBytes(src) { return src.split(' ').map(function (x) { return parseInt(x, 16); }); }
  function decSrc(r, n, maxDigits) { var t = [], sep = [' ', '\n']; for (var i = 0; i < n; i++) { var hi = maxDigits === 1 ? 9 : maxDigits === 2 ? 99 : 255; t.push(String(r(hi + 1))); } var out = t[0]; for (i = 1; i < t.length; i++) out += sep[r(2)] + t[i]; return out; }
  function decBytes(src) { return src.split(/[ \n]/).map(Number); }

  var NOARG = ['CLS', 'FRAME', 'HLT'];
  function instr(r, kind) {
    var v = function () { return 'V' + r(8); };
    if (kind === 'noarg') return NOARG[r(3)];
    if (kind === 'in') return 'IN ' + v();
    if (kind === 'rn') return ['LDI ', 'ADDI ', 'AND '][r(3)] + v() + ',' + r(256);
    if (kind === 'rr') return ['MOV ', 'ADD ', 'SUB ', 'PLOT '][r(4)] + v() + ',' + v();
    var all = ['noarg', 'in', 'rn', 'rr']; return instr(r, all[r(4)]);
  }
  function prog(r, n, kinds) { var l = []; for (var i = 0; i < n; i++) l.push(instr(r, kinds[r(kinds.length)])); return l.join('\n'); }
  // labels: backward references only. A label line is one letter and ':'; jumps use the letter.
  function labelProg(r, nLabels, withJumps) {
    var lines = [], defined = [], count = 0, L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', used = 0, total = 4 + r(5);
    for (var i = 0; i < total; i++) {
      if (used < nLabels && r(3) === 0) { var l = L[used++]; defined.push(l); lines.push(l + ':'); continue; }
      if (defined.length && withJumps && r(3) === 0) {
        var t = defined[r(defined.length)], k = r(4);
        lines.push(k === 0 ? 'JMP ' + t : ['JNZ ', 'JZ ', 'JNEG '][k - 1] + 'V' + r(8) + ',' + t); count++; continue;
      }
      lines.push(instr(r, ['noarg', 'in', 'rn', 'rr'][r(4)])); count++;
    }
    if (!defined.length) { lines.unshift('A:'); defined.push('A'); }
    lines.push('JNZ V' + r(8) + ',' + defined[r(defined.length)]);   // always end on an instruction, and make sure a jump is used
    return lines.join('\n');
  }
  // labels may be defined anywhere; jumps may point forward or backward. All nL labels are defined exactly once.
  function labelProgFwd(r, nL, jumps) {
    var L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', letters = L.slice(0, nL).split(''), body = [], total = 4 + r(5), i;
    for (i = 0; i < total; i++) {
      if (jumps && r(3) === 0) { var t = letters[r(nL)], k = r(4); body.push(k === 0 ? 'JMP ' + t : ['JNZ ', 'JZ ', 'JNEG '][k - 1] + 'V' + r(8) + ',' + t); }
      else body.push(instr(r, ['noarg', 'in', 'rn', 'rr'][r(4)]));
    }
    body.push(instr(r, 'in'));                                   // always end on an instruction
    letters.forEach(function (l) { body.splice(r(body.length), 0, l + ':'); });
    var txt = body.join('\n'); if (!/\bJ(MP|NZ|Z|NEG) /.test(txt)) body.splice(1 + r(body.length - 1), 0, 'JMP ' + letters[r(nL)]);
    return body.join('\n');
  }
  function twice(src) { return src + String.fromCharCode(1) + src; }
  function romOf(src) { var a = Vm8.assemble(src); if (!a.ok) throw new Error('track generator made bad source: ' + JSON.stringify(a.errors) + '\n' + src); return a.rom; }
  function mk(srcs, toBytes, dbl) { return srcs.map(function (s) { return { input: codes(dbl ? twice(s) : s), expectOut: toBytes(s) }; }); }

  var P = [];
  function R(seed) { return lcg(seed); }
  function many(f, n) { var l = []; for (var i = 0; i < n; i++) l.push(f(i)); return l; }
  P.push({ id: 'A1', minBits: 8, maxCycles: 400000,
    title: L2('Hex to bytes', 'هگز به بایت'), brief: L2('first step of an assembler: numbers', 'گام اول اسمبلر: عددها'),
    statement: L2('The input is text, one ASCII code per IN, ending with a 0 byte: hex byte pairs written with the digits 0–9 and capital letters A–F, separated by exactly one space (e.g. "3F 0A"). Print the value of each pair as one byte. ASCII: "0"=48 … "9"=57, "A"=65 … "F"=70, space=32.', 'ورودی متن است، هر بار IN یک کد ASCII، و با بایت ۰ تمام می‌شود: جفت‌های هگز با رقم‌های ۰ تا ۹ و حروف بزرگ A تا F که با دقیقاً یک فاصله جدا شده‌اند (مثل «3F 0A»). مقدار هر جفت را به‌صورت یک بایت چاپ کن. ASCII: «0»=۴۸ تا «9»=۵۷، «A»=۶۵ تا «F»=۷۰، فاصله=۳۲.'),
    samples: [['3F 0A', hexBytes('3F 0A')], ['FF', [255]]],
    subtasks: [{ pts: 20, label: L2('digits only, ≤ 3 bytes', 'فقط رقم، حداکثر ۳ بایت'), srcs: many(function (i) { return hexSrc(R(10 + i), 1 + i % 3, false); }, 8) },
      { pts: 30, label: L2('with letters A–F', 'با حروف A تا F'), srcs: many(function (i) { return hexSrc(R(40 + i), 1 + i % 5, true); }, 10) },
      { pts: 50, label: L2('up to 12 bytes', 'تا ۱۲ بایت'), srcs: many(function (i) { return hexSrc(R(70 + i), 6 + i % 7, true); }, 8).concat(['00', 'FF FF FF', 'A0 0A B1 1B C2 2C D3 3D E4 4E F5 5F']) }], conv: hexBytes });
  P.push({ id: 'A2', minBits: 8, maxCycles: 400000,
    title: L2('Decimal numbers', 'عددهای ده‌دهی'), brief: L2('numbers with several digits', 'عددهای چندرقمی'),
    statement: L2('The text holds decimal numbers (0–255) separated by exactly one space or one newline (10), ending with a 0 byte. Print each number as one byte. Multiplying by 10 without MUL: ×10 = ×8 + ×2.', 'متن عددهای ده‌دهی (۰ تا ۲۵۵) است که با دقیقاً یک فاصله یا یک خط جدید (۱۰) جدا شده‌اند و با بایت ۰ تمام می‌شود. هر عدد را یک بایت چاپ کن. ضرب در ۱۰ بدون MUL: ×۱۰ = ×۸ + ×۲.'),
    samples: [['7 42', [7, 42]], ['255\n0\n100', [255, 0, 100]]],
    subtasks: [{ pts: 20, label: L2('one digit', 'تک‌رقمی'), srcs: many(function (i) { return decSrc(R(100 + i), 1 + i % 4, 1); }, 8) },
      { pts: 30, label: L2('up to two digits', 'تا دو رقم'), srcs: many(function (i) { return decSrc(R(130 + i), 1 + i % 5, 2); }, 10) },
      { pts: 50, label: L2('up to three digits', 'تا سه رقم'), srcs: many(function (i) { return decSrc(R(160 + i), 2 + i % 6, 3); }, 8).concat(['255', '0 0 0', '100\n200\n255\n99']) }], conv: decBytes });
  P.push({ id: 'A3', minBits: 8, maxCycles: 600000,
    title: L2('Instruction encoder', 'کدکنندهٔ دستور'), brief: L2('mnemonics → machine code', 'مِنِمونیک به کد ماشین'),
    statement: L2('The text is a VM8 program without labels, one instruction per line (newline = 10, no trailing newline), then a 0 byte. Instructions: LDI Vx,n · ADDI Vx,n · AND Vx,n · MOV Vx,Vy · ADD Vx,Vy · SUB Vx,Vy · PLOT Vx,Vy · IN Vx · CLS · FRAME · HLT. Registers are V0–V7, n is decimal. Print the machine code: two bytes per instruction, exactly what the host assembler makes (see the VM8 reference in the Console tab: opcode in the high nibble of byte 1, register x in the low nibble; byte 2 is n, or the second register).', 'متن یک برنامهٔ VM8 بدون برچسب است، هر خط یک دستور (خط جدید = ۱۰، بدون خط جدید پایانی) و بعد بایت ۰. دستورها: LDI Vx,n · ADDI Vx,n · AND Vx,n · MOV Vx,Vy · ADD Vx,Vy · SUB Vx,Vy · PLOT Vx,Vy · IN Vx · CLS · FRAME · HLT. ثبات‌ها V0 تا V7 و n ده‌دهی است. کد ماشین را چاپ کن: دو بایت برای هر دستور، دقیقاً مثل اسمبلر میزبان (مرجع VM8 در تب کنسول: کد عملیات در نیمهٔ بالای بایت اول، ثبات x در نیمهٔ پایین؛ بایت دوم n یا ثبات دوم است).'),
    samples: [['CLS', romOf('CLS')], ['LDI V3,25\nADD V3,V3', romOf('LDI V3,25\nADD V3,V3')]],
    subtasks: [{ pts: 20, label: L2('CLS, FRAME, HLT, IN', 'CLS و FRAME و HLT و IN'), srcs: many(function (i) { return prog(R(200 + i), 1 + i % 5, ['noarg', 'in']); }, 8) },
      { pts: 30, label: L2('LDI, ADDI, AND (numbers)', 'LDI و ADDI و AND (عدد)'), srcs: many(function (i) { return prog(R(230 + i), 1 + i % 5, ['rn']); }, 8).concat(['LDI V0,0', 'ADDI V7,255\nAND V7,128']) },
      { pts: 50, label: L2('every instruction', 'همهٔ دستورها'), srcs: many(function (i) { return prog(R(260 + i), 3 + i % 7, ['noarg', 'in', 'rn', 'rr']); }, 10).concat(['PLOT V0,V7\nFRAME\nHLT']) }], conv: romOf });
  P.push({ id: 'A4', minBits: 8, maxCycles: 900000,
    title: L2('Labels and jumps', 'برچسب و پرش'), brief: L2('the real thing: labels', 'اسمبلر واقعی: برچسب'),
    statement: L2('Everything from the previous problem, plus labels and jumps. A label line is one capital letter and ":" (e.g. "A:") and produces no code; its value is the byte address of the next instruction (2 × instructions so far). Jumps: JMP L · JNZ Vx,L · JZ Vx,L · JNEG Vx,L, where L is a label letter that is ALWAYS defined earlier (backward jumps only). Jump encoding: opcodes 6, 7, 12 (0xC), 13 (0xD); the label address is byte 2. Hint: a 26-entry table in RAM indexed by letter − 65.', 'همهٔ مسئلهٔ قبلی، به‌علاوهٔ برچسب و پرش. خط برچسب یک حرف بزرگ و «:» است (مثل «A:») و کدی نمی‌سازد؛ مقدارش آدرس بایتی دستور بعدی است (۲ × تعداد دستورهای قبلی). پرش‌ها: JMP L · JNZ Vx,L · JZ Vx,L · JNEG Vx,L که L حرف برچسبی است که همیشه پیش‌تر تعریف شده (فقط پرش به عقب). کدگذاری پرش: کد عملیات ۶ و ۷ و ۱۲ (0xC) و ۱۳ (0xD)؛ آدرس برچسب بایت دوم است. راهنما: جدولی ۲۶تایی در RAM با اندیس «حرف − ۶۵».'),
    samples: [['A:\nIN V0\nJNZ V0,A', romOf('A:\nIN V0\nJNZ V0,A')], ['CLS\nL:\nFRAME\nJMP L', romOf('CLS\nL:\nFRAME\nJMP L')]],
    subtasks: [{ pts: 20, label: L2('no labels (like the previous problem)', 'بدون برچسب (مثل مسئلهٔ قبل)'), srcs: many(function (i) { return prog(R(300 + i), 2 + i % 6, ['noarg', 'in', 'rn', 'rr']); }, 8) },
      { pts: 30, label: L2('one label, one jump', 'یک برچسب و یک پرش'), srcs: many(function (i) { var r = R(330 + i); return ['A:', prog(r, 1 + i % 4, ['in', 'rn', 'rr']), 'JNZ V' + r(8) + ',A'].join('\n'); }, 8) },
      { pts: 50, label: L2('several labels, all four jumps', 'چند برچسب و هر چهار پرش'), srcs: many(function (i) { return labelProg(R(360 + i), 1 + i % 4, true); }, 10).concat(['A:\nB:\nJMP A\nJZ V1,B\nJNEG V2,A\nJNZ V3,B', 'LDI V0,5\nL:\nADDI V0,255\nJNZ V0,L\nHLT']) }], conv: romOf });

  P.push({ id: 'A5', minBits: 8, maxCycles: 1500000, twoPass: true,
    title: L2('Two passes: forward jumps', 'دو گذر: پرش به جلو'), brief: L2('labels defined later', 'برچسبِ بعداً تعریف‌شده'),
    statement: L2('Like the previous problem, but a jump may name a label that is defined LATER in the program. An assembler solves this with two passes, so the host sends the source TWICE: the text, then one byte with value 1, then the same text again, then a 0. Pass 1: only measure addresses and fill the label table. Pass 2: print the code. Print nothing during pass 1.', 'مثل مسئلهٔ قبل، ولی یک پرش می‌تواند برچسبی را بنامد که «بعداً» در برنامه تعریف می‌شود. اسمبلر این را با دو گذر حل می‌کند، پس میزبان متن را «دو بار» می‌فرستد: متن، بعد یک بایت با مقدار ۱، بعد دوباره همان متن، بعد ۰. گذر اول: فقط آدرس‌ها را بشمار و جدول برچسب را پر کن. گذر دوم: کد را چاپ کن. در گذر اول چیزی چاپ نکن.'),
    samples: [[twice('JMP E\nIN V0\nE:\nHLT'), romOf('JMP E\nIN V0\nE:\nHLT'), true], [twice('A:\nIN V0\nJNZ V0,A'), romOf('A:\nIN V0\nJNZ V0,A'), true]],
    subtasks: [{ pts: 20, label: L2('no labels, source sent twice', 'بدون برچسب، متن دوبار'), srcs: many(function (i) { return prog(R(400 + i), 2 + i % 6, ['noarg', 'in', 'rn', 'rr']); }, 6) },
      { pts: 30, label: L2('one forward jump', 'یک پرش به جلو'), srcs: many(function (i) { var r = R(430 + i); return ['JNZ V' + r(8) + ',F', prog(r, 1 + i % 4, ['in', 'rn', 'rr']), 'F:', 'HLT'].join('\n'); }, 8) },
      { pts: 50, label: L2('forward and backward, up to 4 labels', 'جلو و عقب، تا ۴ برچسب'), srcs: many(function (i) { return labelProgFwd(R(460 + i), 1 + i % 4, true); }, 10).concat(['JMP B\nA:\nIN V0\nHLT\nB:\nJZ V0,A', 'A:\nB:\nC:\nJMP C\nJNEG V1,A\nJZ V2,B']) }], conv: romOf });

  P.forEach(function (p) {
    p.noShare = true; p.track = 'asm';
    p.samples = p.samples.map(function (s) { return { input: codes(s[0]), expectOut: s[1] }; });
    p.subtasks = p.subtasks.map(function (s) { return { pts: s.pts, label: s.label, tests: mk(s.srcs, p.conv, p.twoPass) }; });
    p.maxPoints = p.subtasks.reduce(function (a, s) { return a + s.pts; }, 0);
  });

  // ---- Mini reference solutions (they must earn full marks) ----
  var REF = {};
  REF.A1 = 'c = in();\nwhile (c != 0) {\n  if (c >= 65) { v = c - 55; } else { v = c - 48; }\n  c = in();\n  v = v << 4;\n  if (c >= 65) { v = v + c - 55; } else { v = v + c - 48; }\n  out(v);\n  c = in();\n  if (c != 0) { c = in(); }\n}\n';
  REF.A2 = 'c = in();\nwhile (c != 0) {\n  v = 0;\n  while (c >= 48) {\n    v = (v << 3) + (v << 1) + c - 48;\n    c = in();\n  }\n  out(v);\n  if (c != 0) { c = in(); }\n}\n';
  var INSTR = [
    '  op = 99; i = 0;',
    '  while (c >= 65) {',
    '    if (i == 0) {',
    '      f = c;',
    '      if (c == 76) { op = 0; } else if (c == 77) { op = 2; } else if (c == 83) { op = 4; } else if (c == 80) { op = 8; }',
    '      else if (c == 67) { op = 9; } else if (c == 70) { op = 10; } else if (c == 73) { op = 11; } else if (c == 72) { op = 15; }',
    '      else if (c == 74) { op = 6; } else { op = 5; }',
    '    } else if (i == 1) {',
    '      if (op == 5 && c == 68) { op = 3; }',
    '      if (op == 6) { if (c == 90) { op = 12; } else if (c == 78) { op = 7; } }',
    '    } else if (i == 2) {',
    '      if (op == 7 && c == 69) { op = 13; }',
    '    } else if (i == 3) {',
    '      if (op == 3 && c == 73) { op = 1; }',
    '    }',
    '    i = i + 1; c = in();',
    '  }'
  ];
  REF.A3 = ['c = in();', 'while (c != 0) {'].concat(INSTR).concat([
    '  x = 0; n = 0;',
    '  if (c == 32) {',
    '    c = in();',
    '    x = in() - 48;',
    '    c = in();',
    '    if (c == 44) {',
    '      c = in();',
    '      if (c == 86) { n = in() - 48; c = in(); }',
    '      else { while (c >= 48) { n = (n << 3) + (n << 1) + c - 48; c = in(); } }',
    '    }',
    '  }',
    '  out((op << 4) | x); out(n);',
    '  if (c != 0) { c = in(); }',
    '}', ''
  ]).join('\n');
  REF.A4 = ['mem[40] = 0;', 'c = in();', 'while (c != 0) {'].concat(INSTR).concat([
    '  if (c == 58) {',
    '    mem[f - 65] = mem[40];',
    '    c = in();',
    '    if (c != 0) { c = in(); }',
    '  } else {',
    '    x = 0; n = 0;',
    '    if (c == 32) {',
    '      c = in();',
    '      if (op == 6) { n = mem[c - 65]; c = in(); }',
    '      else {',
    '        x = in() - 48;',
    '        c = in();',
    '        if (c == 44) {',
    '          c = in();',
    '          if (op == 7 || op >= 12) { n = mem[c - 65]; c = in(); }',
    '          else if (c == 86) { n = in() - 48; c = in(); }',
    '          else { while (c >= 48) { n = (n << 3) + (n << 1) + c - 48; c = in(); } }',
    '        }',
    '      }',
    '    }',
    '    out((op << 4) | x); out(n);',
    '    mem[40] = mem[40] + 2;',
    '    if (c != 0) { c = in(); }',
    '  }',
    '}', ''
  ]).join('\n');
  REF.A5 = ['mem[40] = 0; mem[41] = 0;', 'c = in();', 'while (c != 0) {', '  if (c == 1) { mem[40] = 0; mem[41] = 1; c = in(); }', '  else {'].concat(INSTR.map(function (l) { return '  ' + l; })).concat([
    '    if (c == 58) {',
    '      if (mem[41] == 0) { mem[f - 65] = mem[40]; }',
    '      c = in();',
    '      if (c == 10) { c = in(); }',
    '    } else {',
    '      x = 0; n = 0;',
    '      if (c == 32) {',
    '        c = in();',
    '        if (op == 6) { n = mem[c - 65]; c = in(); }',
    '        else {',
    '          x = in() - 48;',
    '          c = in();',
    '          if (c == 44) {',
    '            c = in();',
    '            if (op == 7 || op >= 12) { n = mem[c - 65]; c = in(); }',
    '            else if (c == 86) { n = in() - 48; c = in(); }',
    '            else { while (c >= 48) { n = (n << 3) + (n << 1) + c - 48; c = in(); } }',
    '          }',
    '        }',
    '      }',
    '      if (mem[41] == 1) { out((op << 4) | x); out(n); }',
    '      mem[40] = mem[40] + 2;',
    '      if (c == 10) { c = in(); }',
    '    }',
    '  }',
    '}', ''
  ]).join('\n');

  return { PROBLEMS: P, REF: REF, codes: codes };
});
