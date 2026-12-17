/*
 * vm8.js — "VM8": a tiny original bytecode console that YOU implement on the CPU YOU designed. No DOM.
 *   Host: a 16x16 1-bit screen, a key byte per frame. Guest: games written in VM8 bytecode.
 *   Your CPU's RAM (256 bytes) holds: V0..V7 at 0x00..0x07, your own variables from 0x08, and the ROM at 0x40..0xFF (192 bytes).
 *   Your interpreter (assembly for your CPU) fetches 2-byte instructions, executes them, and talks to the screen through OUT:
 *     PLOT  -> OUT Vx, OUT Vy (pixel toggles) · CLS -> OUT 0xF0, OUT 0 · FRAME -> OUT 0xF1, OUT 0 (show the frame)
 *     IN    -> the key byte of this frame (bit0 left, bit1 right, bit2 up, bit3 down, bit4 fire)
 *     BEEP  -> OUT 0xF2, OUT Vx (a tone for the NEXT frame; 0 = silence; note n sounds at 55·2^(n/12) Hz, n capped at 96)
 *     TIME  -> Vx = frames shown so far (mod 256) — your interpreter counts its own FRAMEs in RAM[9]
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory(isNode ? require('./cpu.js') : root.CPU);
  if (isNode) module.exports = api; else root.Vm8 = api;
})(typeof self !== 'undefined' ? self : this, function (CPU) {
  'use strict';
  var ROM_BASE = 0x40, ROM_MAX = 192, W = 16, H = 16;
  var OPS = { ldi: [0, 'rn'], addi: [1, 'rn'], mov: [2, 'rr'], add: [3, 'rr'], sub: [4, 'rr'], and: [5, 'rn'], jmp: [6, 'l'], jnz: [7, 'rl'], plot: [8, 'rr'], cls: [9, ''], frame: [10, ''], 'in': [11, 'r'], jz: [12, 'rl'], jneg: [13, 'rl'], beep: [14, 'r', 0], time: [14, 'r', 1], hlt: [15, ''] };
  var DOC = [
    ['0 LDI Vx,nn', 'Vx = nn'], ['1 ADDI Vx,nn', 'Vx = Vx + nn (mod 256)'], ['2 MOV Vx,Vy', 'Vx = Vy'], ['3 ADD Vx,Vy', 'Vx = Vx + Vy'], ['4 SUB Vx,Vy', 'Vx = Vx − Vy'],
    ['5 AND Vx,nn', 'Vx = Vx AND nn'], ['6 JMP a', 'pc = a (byte address)'], ['7 JNZ Vx,a', 'if Vx ≠ 0: pc = a'], ['8 PLOT Vx,Vy', 'OUT Vx; OUT Vy'], ['9 CLS', 'OUT 0xF0; OUT 0'],
    ['A FRAME', 'OUT 0xF1; OUT 0'], ['B IN Vx', 'Vx = IN'], ['C JZ Vx,a', 'if Vx = 0: pc = a'], ['D JNEG Vx,a', 'if Vx ≥ 128: pc = a'], ['E BEEP Vx (operand 0)', 'OUT 0xF2; OUT Vx — tone for the next frame (0 = silence)'], ['E TIME Vx (operand 1)', 'Vx = number of frames shown so far (mod 256)'], ['F HLT', 'stop']
  ];

  function assemble(src) {
    var lines = String(src).split('\n'), errors = [], labels = {}, items = [], addr = 0;
    lines.forEach(function (raw, i) {
      var s = raw.replace(/;.*$/, '').trim(), ln = i + 1, m; if (!s) return;
      while ((m = /^([A-Za-z_]\w*):\s*/.exec(s))) { if (labels[m[1]] !== undefined) errors.push({ line: ln, en: 'duplicate label ' + m[1] }); labels[m[1]] = addr; s = s.slice(m[0].length); }
      if (!s) return;
      var mm = /^(\w+)\s*(.*)$/.exec(s), op = mm[1].toLowerCase(), a = mm[2] ? mm[2].split(',').map(function (x) { return x.trim(); }) : [];
      if (!OPS[op]) { errors.push({ line: ln, en: 'unknown instruction "' + mm[1] + '"' }); return; }
      items.push({ op: op, args: a, line: ln, addr: addr }); addr += 2;
    });
    if (addr > ROM_MAX) errors.push({ line: 0, en: 'ROM too big: ' + addr + ' of ' + ROM_MAX + ' bytes' });
    var rom = [];
    function reg(t, ln) { var m = /^v([0-7])$/i.exec(t || ''); if (!m) { errors.push({ line: ln, en: '"' + t + '" is not a register (V0–V7)' }); return 0; } return +m[1]; }
    function num(t, ln) { var v = /^0x[0-9a-f]+$/i.test(t) ? parseInt(t, 16) : /^-?\d+$/.test(t) ? parseInt(t, 10) : NaN; if (isNaN(v)) { errors.push({ line: ln, en: '"' + t + '" is not a number' }); return 0; } return v & 255; }
    function lab(t, ln) { if (labels[t] === undefined) { errors.push({ line: ln, en: 'unknown label "' + t + '"' }); return 0; } return labels[t]; }
    items.forEach(function (it) {
      var d = OPS[it.op], f = d[1], a = it.args, x = 0, n = 0;
      if (a.length !== f.length - (f === 'rn' || f === 'rr' || f === 'rl' ? 0 : 0) && !(f === 'rn' || f === 'rr' || f === 'rl' ? a.length === 2 : f === 'r' || f === 'l' ? a.length === 1 : a.length === 0)) { errors.push({ line: it.line, en: it.op + ' takes ' + (f === 'rn' || f === 'rr' || f === 'rl' ? 2 : f === '' ? 0 : 1) + ' operand(s)' }); }
      else if (f === 'rn') { x = reg(a[0], it.line); n = num(a[1], it.line); } else if (f === 'rr') { x = reg(a[0], it.line); n = reg(a[1], it.line); }
      else if (f === 'l') n = lab(a[0], it.line); else if (f === 'rl') { x = reg(a[0], it.line); n = lab(a[1], it.line); } else if (f === 'r') x = reg(a[0], it.line);
      rom.push((d[0] << 4) | x, d.length > 2 ? d[2] : n);
    });
    return { ok: !errors.length, errors: errors, rom: errors.length ? [] : rom, labels: labels, size: addr };
  }

  // ---- host side: the reference VM (what a correct interpreter must reproduce) ----
  function runRef(rom, keys, frames, maxSteps) {
    var v = [0, 0, 0, 0, 0, 0, 0, 0], pc = 0, out = [], fr = 0, ki = 0, steps = 0, halted = false, lim = maxSteps || 200000;
    while (!halted && fr < frames && steps < lim) {
      var b0 = rom[pc] === undefined ? 0xF0 : rom[pc], nn = rom[pc + 1] || 0, op = b0 >> 4, x = b0 & 15; pc += 2; steps++;
      if (op !== 9 && op !== 10 && op !== 15 && x > 7) { halted = true; break; }
      switch (op) {
        case 0: v[x] = nn; break; case 1: v[x] = (v[x] + nn) & 255; break; case 2: v[x] = v[nn & 7]; break; case 3: v[x] = (v[x] + v[nn & 7]) & 255; break;
        case 4: v[x] = (v[x] - v[nn & 7]) & 255; break; case 5: v[x] &= nn; break; case 6: pc = nn; break; case 7: if (v[x]) pc = nn; break;
        case 8: out.push(v[x], v[nn & 7]); break; case 9: out.push(0xF0, 0); break; case 10: out.push(0xF1, 0); fr++; break;
        case 11: v[x] = keys[ki++] || 0; break; case 12: if (!v[x]) pc = nn; break; case 13: if (v[x] >= 128) pc = nn; break; case 14: if (nn === 0) out.push(0xF2, v[x]); else if (nn === 1) v[x] = fr & 255; else halted = true; break; default: halted = true;
      }
    }
    return { out: out, steps: steps, frames: fr, halted: halted };
  }
  // decode an OUT stream into frames: each frame is a 256-length pixel array
  function decode(out) {
    var scr = new Uint8Array(W * H), frames = [];
    for (var i = 0; i + 1 < out.length; i += 2) {
      var a = out[i], b = out[i + 1];
      if (a === 0xF0) scr.fill(0); else if (a === 0xF1) frames.push(scr.slice()); else if (a < W) scr[(b & 15) * W + a] ^= 1;
    }
    return frames;
  }

  // per-frame tones from an OUT stream: the last BEEP before each FRAME sounds with that frame (0 = silence); a BEEP lasts one frame
  function tones(out) {
    var res = [], cur = 0;
    for (var i = 0; i + 1 < out.length; i += 2) { if (out[i] === 0xF2) cur = out[i + 1]; else if (out[i] === 0xF1) { res.push(cur); cur = 0; } }
    return res;
  }
  function noteHz(n) { n = Math.max(0, Math.min(96, n | 0)); return n ? 55 * Math.pow(2, n / 12) : 0; }

  // ---- ROMs (original) ----
  var ROMS = [
    { id: 'bounce', name: { en: 'Bouncing ball', fa: 'توپ فنری' }, frames: 40, keys: false, src:
      '  ldi v0, 3\n  ldi v1, 5\n  ldi v2, 1\n  ldi v3, 1\n  ldi v7, 15\nloop:\n  cls\n  plot v0, v1\n  frame\n  mov v4, v0\n  sub v4, v7\n  jz v4, flipx\n  jz v0, flipx\ncontx:\n  mov v4, v1\n  sub v4, v7\n  jz v4, flipy\n  jz v1, flipy\nconty:\n  add v0, v2\n  add v1, v3\n  jmp loop\nflipx:\n  ldi v5, 0\n  sub v5, v2\n  mov v2, v5\n  jmp contx\nflipy:\n  ldi v5, 0\n  sub v5, v3\n  mov v3, v5\n  jmp conty\n' },
    { id: 'paddle', name: { en: 'Paddle (keys)', fa: 'پدل (کلیدها)' }, frames: 40, keys: true, src:
      '  ldi v4, 6\n  ldi v5, 14\nloop:\n  in v6\n  mov v3, v6\n  and v3, 1\n  jz v3, noleft\n  addi v4, 255\nnoleft:\n  mov v3, v6\n  and v3, 2\n  jz v3, noright\n  addi v4, 1\nnoright:\n  and v4, 15\n  cls\n  plot v4, v5\n  mov v0, v4\n  addi v0, 1\n  and v0, 15\n  plot v0, v5\n  mov v0, v4\n  addi v0, 2\n  and v0, 15\n  plot v0, v5\n  frame\n  jmp loop\n' },
    { id: 'counter', name: { en: 'Binary counter', fa: 'شمارندهٔ دودویی' }, frames: 24, keys: false, src:
      '  ldi v0, 0\nloop:\n  cls\n  ldi v6, 8\n  ldi v7, 4\n  mov v5, v0\n  and v5, 1\n  jz v5, b1\n  plot v6, v7\nb1:\n  addi v6, 255\n  mov v5, v0\n  and v5, 2\n  jz v5, b2\n  plot v6, v7\nb2:\n  addi v6, 255\n  mov v5, v0\n  and v5, 4\n  jz v5, b3\n  plot v6, v7\nb3:\n  addi v6, 255\n  mov v5, v0\n  and v5, 8\n  jz v5, b4\n  plot v6, v7\nb4:\n  frame\n  addi v0, 1\n  jmp loop\n' }
  ];
  var TORTURE = { id: 'torture', name: { en: 'Hidden: opcode torture test', fa: 'پنهان: آزمون فشار دستورها' }, frames: 1, keys: true, src:
    '  ldi v0, 200\n  ldi v1, 100\n  add v0, v1\n  plot v0, v1\n  sub v0, v1\n  plot v0, v1\n  addi v0, 100\n  mov v2, v0\n  and v2, 15\n  plot v2, v0\n  in v3\n  plot v3, v2\n  ldi v4, 0\n  jz v4, l1\n  ldi v5, 99\nl1:\n  plot v5, v4\n  jneg v0, bad\n  ldi v6, 200\n  jneg v6, l2\nbad:\n  plot v6, v6\nl2:\n  plot v6, v0\n  ldi v7, 3\nl3:\n  addi v7, 255\n  plot v7, v7\n  jnz v7, l3\n  jmp l4\n  ldi v1, 1\nl4:\n  cls\n  frame\n  hlt\n' };
  // optional bonus ROM: exercises BEEP and TIME (an interpreter written before R4.4 still passes the main stars)
  var EXTRA = [{ id: 'jingle', name: { en: 'Jingle (sound + timer)', fa: 'آهنگک (صدا و تایمر)' }, frames: 32, keys: false, src:
    '  ldi v4, 15\nloop:\n  cls\n  time v0\n  mov v1, v0\n  and v1, 7\n  mov v2, v1\n  add v2, v1\n  addi v2, 12\n  beep v2\n  plot v1, v1\n  mov v3, v0\n  and v3, 8\n  jz v3, off\n  plot v4, v4\noff:\n  frame\n  jmp loop\n' }];
  ROMS.concat([TORTURE], EXTRA).forEach(function (r) { var a = assemble(r.src); r.asm = a; r.rom = a.rom; });
  function keyScript(rom, frames) { var k = [], i; for (i = 0; i < frames * 2 + 8; i++) k.push(rom.keys ? (i % 12 < 5 ? 2 : i % 12 < 8 ? 1 : 0) : 0); if (rom.id === 'torture') k[0] = 77; return k; }
  function image(rom) { var m = new Array(256).fill(0); for (var i = 0; i < rom.length; i++) m[ROM_BASE + i] = rom[i]; return m; }

  // ---- reference interpreter written for the stock Classic-8 (a starting point and the par to beat) ----
  var REF_INTERP =
    '; VM8 interpreter for a Classic-8-like CPU\n; RAM: V0..V7 = 0..7, vpc = 8, frame counter = 9, ROM at 0x40.\n  LDI R7, 7\n  LDI R6, 0\n  ST [8], R6          ; vpc = 0\nfetch:\n  LD R0, [8]\n  ADDI R0, 64         ; address of the instruction in RAM\n  LDX R1, [R0]        ; byte 0: opcode<<4 | x\n  INC R0\n  LDX R2, [R0]        ; byte 1: operand\n  LD R3, [8]\n  ADDI R3, 2\n  ST [8], R3          ; vpc += 2\n  MOV R3, R1\n  SHR R3\n  SHR R3\n  SHR R3\n  SHR R3              ; R3 = opcode\n  MOV R4, R1\n  LDI R6, 15\n  AND R4, R6          ; R4 = x (address of Vx!)\n' +
    '  CMPI R3, 0\n  JZ op_ldi\n  CMPI R3, 1\n  JZ op_addi\n  CMPI R3, 2\n  JZ op_mov\n  CMPI R3, 3\n  JZ op_add\n  CMPI R3, 4\n  JZ op_sub\n  CMPI R3, 5\n  JZ op_and\n  CMPI R3, 6\n  JZ op_jmp\n  CMPI R3, 7\n  JZ op_jnz\n  CMPI R3, 8\n  JZ op_plot\n  CMPI R3, 9\n  JZ op_cls\n  CMPI R3, 10\n  JZ op_frame\n  CMPI R3, 11\n  JZ op_in\n  CMPI R3, 12\n  JZ op_jz\n  CMPI R3, 13\n  JZ op_jneg\n  CMPI R3, 14\n  JZ op_ext\n  HLT\n' +
    'op_ldi:\n  STX [R4], R2\n  JMP fetch\nop_addi:\n  LDX R5, [R4]\n  ADD R5, R2\n  STX [R4], R5\n  JMP fetch\nop_mov:\n  AND R2, R7\n  LDX R5, [R2]\n  STX [R4], R5\n  JMP fetch\nop_add:\n  AND R2, R7\n  LDX R6, [R2]\n  LDX R5, [R4]\n  ADD R5, R6\n  STX [R4], R5\n  JMP fetch\nop_sub:\n  AND R2, R7\n  LDX R6, [R2]\n  LDX R5, [R4]\n  SUB R5, R6\n  STX [R4], R5\n  JMP fetch\nop_and:\n  LDX R5, [R4]\n  AND R5, R2\n  STX [R4], R5\n  JMP fetch\nop_jmp:\n  ST [8], R2\n  JMP fetch\nop_jnz:\n  LDX R5, [R4]\n  CMPI R5, 0\n  JZ fetch\n  ST [8], R2\n  JMP fetch\nop_jz:\n  LDX R5, [R4]\n  CMPI R5, 0\n  JNZ fetch\n  ST [8], R2\n  JMP fetch\nop_jneg:\n  LDX R5, [R4]\n  CMPI R5, 0\n  JN taken\n  JMP fetch\ntaken:\n  ST [8], R2\n  JMP fetch\nop_plot:\n  LDX R5, [R4]\n  OUT R5\n  AND R2, R7\n  LDX R5, [R2]\n  OUT R5\n  JMP fetch\nop_cls:\n  LDI R5, 240\n  OUT R5\n  LDI R5, 0\n  OUT R5\n  JMP fetch\nop_frame:\n  LDI R5, 241\n  OUT R5\n  LDI R5, 0\n  OUT R5\n  LD R5, [9]          ; frame counter for TIME\n  INC R5\n  ST [9], R5\n  JMP fetch\nop_in:\n  IN R5\n  STX [R4], R5\n  JMP fetch\nop_ext:\n  CMPI R2, 0\n  JZ op_beep\n  CMPI R2, 1\n  JZ op_time\n  HLT\nop_beep:\n  LDI R5, 242\n  OUT R5\n  LDX R5, [R4]\n  OUT R5\n  JMP fetch\nop_time:\n  LD R5, [9]\n  STX [R4], R5\n  JMP fetch\n';


  // ---- game-writing missions: you write VM8 games; the host VM judges the screens frame by frame ----
  function L2(en, fa) { return { en: en, fa: fa }; }
  function lcgKeys(seed, n, mask) { var a = seed >>> 0, k = []; for (var i = 0; i < n; i++) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; k.push((a >>> 20) & mask); } return k; }
  function patKeys(n, pat) { var k = []; for (var i = 0; i < n; i++) k.push(pat[i % pat.length]); return k; }
  var GAMES = [
    { id: 'G1', title: L2('Diagonal', 'قطر صفحه'), frames: 1, keys: [[0]], hidden: [[0]],
      brief: L2('In the first frame draw the 16 pixels of the main diagonal (0,0) … (15,15), then FRAME. Nothing else on the screen.', 'در فریم اول ۱۶ پیکسل قطر اصلی (۰,۰) تا (۱۵,۱۵) را بکش و FRAME بزن. هیچ چیز دیگری روی صفحه نباشد.'),
      ref: '  ldi v0, 0\n  ldi v1, 16\nl:\n  plot v0, v0\n  addi v0, 1\n  addi v1, 255\n  jnz v1, l\n  frame\n  hlt\n' },
    { id: 'G2', title: L2('Runner', 'دونده'), frames: 40, keys: [patKeys(90, [0])], hidden: [patKeys(90, [0])],
      brief: L2('A single pixel on row 8 starts at x = 0 and moves one column right every frame; after x = 15 it wraps to 0. Each frame shows only that pixel. Run forever.', 'یک پیکسل روی ردیف ۸ از x = 0 شروع می‌کند و هر فریم یک ستون به راست می‌رود؛ بعد از x = 15 به ۰ برمی‌گردد. هر فریم فقط همین پیکسل را نشان می‌دهد. تا ابد ادامه بده.'),
      ref: '  ldi v0, 0\n  ldi v1, 8\nloop:\n  cls\n  plot v0, v1\n  frame\n  addi v0, 1\n  and v0, 15\n  jmp loop\n' },
    { id: 'G3', title: L2('Steer a dot', 'هدایت یک نقطه'), frames: 50, keys: [patKeys(120, [2, 2, 2, 2, 4, 4, 1, 1, 1, 8, 8, 0, 3, 5])], hidden: [lcgKeys(7, 120, 15), patKeys(120, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 3, 12])],
      brief: L2('A pixel starts at (8,8). Every frame read the keys and move it: left (bit0) x−1, then right (bit1) x+1, then up (bit2) y−1, then down (bit3) y+1, in that order. The pixel never leaves the 16×16 screen: a move that would leave it is ignored. Each frame shows only the pixel.', 'یک پیکسل از (۸,۸) شروع می‌کند. هر فریم کلیدها را بخوان و حرکتش بده: چپ (بیت۰) x−۱، بعد راست (بیت۱) x+۱، بعد بالا (بیت۲) y−۱، بعد پایین (بیت۳) y+۱، به همین ترتیب. پیکسل هرگز از صفحهٔ ۱۶×۱۶ بیرون نمی‌رود: حرکتی که بیرونش ببرد نادیده گرفته می‌شود. هر فریم فقط همین پیکسل را نشان می‌دهد.'),
      ref: '  ldi v0, 8\n  ldi v1, 8\nloop:\n  in v2\n  mov v3, v2\n  and v3, 1\n  jz v3, a\n  jz v0, a\n  addi v0, 255\na:\n  mov v3, v2\n  and v3, 2\n  jz v3, b\n  mov v4, v0\n  addi v4, 241\n  jz v4, b\n  addi v0, 1\nb:\n  mov v3, v2\n  and v3, 4\n  jz v3, c\n  jz v1, c\n  addi v1, 255\nc:\n  and v2, 8\n  jz v2, d\n  mov v4, v1\n  addi v4, 241\n  jz v4, d\n  addi v1, 1\nd:\n  cls\n  plot v0, v1\n  frame\n  jmp loop\n' },
    { id: 'G4', title: L2('Fire counter', 'شمارندهٔ آتش'), frames: 40, keys: [patKeys(100, [0, 16, 16, 0, 0, 16, 0])], hidden: [lcgKeys(3, 100, 31), patKeys(100, [16])],
      brief: L2('Count the frames in which the fire key (bit4) is down, up to a maximum of 16. After counting, draw that many pixels on row 0 from x = 0 (a bar) and FRAME. Each frame shows only the bar.', 'تعداد فریم‌هایی را که کلید آتش (بیت۴) پایین است بشمار، حداکثر تا ۱۶. بعد از شمارش به همان تعداد پیکسل روی ردیف ۰ از x = 0 بکش (یک نوار) و FRAME بزن. هر فریم فقط نوار را نشان می‌دهد.'),
      ref: '  ldi v0, 0\nloop:\n  in v1\n  and v1, 16\n  jz v1, nofire\n  mov v2, v0\n  addi v2, 240\n  jz v2, nofire\n  addi v0, 1\nnofire:\n  cls\n  ldi v3, 0\n  ldi v5, 0\n  mov v4, v0\nbar:\n  jz v4, done\n  plot v3, v5\n  addi v3, 1\n  addi v4, 255\n  jmp bar\ndone:\n  frame\n  jmp loop\n' },
    { id: 'G4b', title: L2('Bouncing ball', 'توپ فنری'), frames: 60, keys: [patKeys(120, [0])], hidden: [patKeys(120, [0, 0, 0, 0, 0, 0, 0, 16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 16, 0, 0]), lcgKeys(7, 120, 31)],
      brief: L2('A bridge to the paddle game. The ball starts at (4,2) with velocity (+1,+1). Every frame: (a) read the keys; if fire (bit4) is down, put the ball back at (4,2) with velocity (+1,+1). (b) Move the ball by its velocity. (c) If the ball x is 0 or 15 then dx = −dx; if its y is 0 or 15 then dy = −dy. (d) Clear the screen, plot the ball, FRAME. Nothing else on the screen.', 'پلی به بازی پدل. توپ از (۴,۲) با سرعت (+۱,+۱) شروع می‌کند. در هر فریم: (الف) کلیدها را بخوان؛ اگر آتش (بیت۴) پایین است توپ را به (۴,۲) با سرعت (+۱,+۱) برگردان. (ب) توپ را به اندازهٔ سرعتش حرکت بده. (پ) اگر x توپ ۰ یا ۱۵ است dx = −dx؛ اگر y آن ۰ یا ۱۵ است dy = −dy. (ت) صفحه را پاک کن، توپ را بکش و FRAME بزن. هیچ چیز دیگری روی صفحه نباشد.'),
      ref: '  ldi v0, 4\n  ldi v1, 2\n  ldi v2, 1\n  ldi v3, 1\nloop:\n  in v5\n  and v5, 16\n  jz v5, move\n  ldi v0, 4\n  ldi v1, 2\n  ldi v2, 1\n  ldi v3, 1\nmove:\n  add v0, v2\n  add v1, v3\n  jz v0, flipx\n  mov v4, v0\n  addi v4, 241\n  jz v4, flipx\nchky:\n  jz v1, flipy\n  mov v4, v1\n  addi v4, 241\n  jz v4, flipy\ndraw:\n  cls\n  plot v0, v1\n  frame\n  jmp loop\nflipx:\n  ldi v4, 0\n  sub v4, v2\n  mov v2, v4\n  jmp chky\nflipy:\n  ldi v4, 0\n  sub v4, v3\n  mov v3, v4\n  jmp draw\n' },
    { id: 'G5', title: L2('Paddle and ball', 'توپ و پدل'), frames: 60, keys: [patKeys(160, [2, 2, 2, 2, 2, 0, 1, 1, 1, 0, 0, 0, 2, 2])], hidden: [lcgKeys(5, 160, 3), patKeys(160, [0]), patKeys(160, [1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0])],
      brief: L2('Paddle: 3 pixels on row 15, left end px starts at 6, moves with left (bit0) / right (bit1) keys (left first), clamped to 0…13. Ball starts at (4,2) with velocity (+1,+1). Every frame: (a) move the paddle, (b) move the ball by its velocity, (c) if ball x is 0 or 15 then dx = −dx; if ball y is 0 then dy = +1, (d) if ball y is 14: when px ≤ x ≤ px+2 then dy = −1, otherwise the ball resets to (4,2) with velocity (+1,+1). (e) clear, draw paddle and ball, FRAME.', 'پدل: ۳ پیکسل روی ردیف ۱۵، سر چپ آن px از ۶ شروع می‌شود و با کلید چپ (بیت۰) / راست (بیت۱) (اول چپ) حرکت می‌کند و در بازهٔ ۰ تا ۱۳ می‌ماند. توپ از (۴,۲) با سرعت (+۱,+۱) شروع می‌کند. هر فریم: (الف) پدل را حرکت بده، (ب) توپ را به اندازهٔ سرعتش حرکت بده، (پ) اگر x توپ ۰ یا ۱۵ است dx = −dx؛ اگر y توپ ۰ است dy = +۱، (ت) اگر y توپ ۱۴ است: اگر px ≤ x ≤ px+۲ آن‌گاه dy = −۱ وگرنه توپ به (۴,۲) با سرعت (+۱,+۱) برمی‌گردد. (ث) صفحه را پاک کن، پدل و توپ را بکش و FRAME بزن.'),
      ref: '  ldi v0, 6\n  ldi v1, 4\n  ldi v2, 2\n  ldi v3, 1\n  ldi v4, 1\nloop:\n  in v5\n  mov v6, v5\n  and v6, 1\n  jz v6, nl\n  jz v0, nl\n  addi v0, 255\nnl:\n  and v5, 2\n  jz v5, nr\n  mov v6, v0\n  addi v6, 243\n  jz v6, nr\n  addi v0, 1\nnr:\n  add v1, v3\n  add v2, v4\n  jz v1, flipx\n  mov v6, v1\n  addi v6, 241\n  jz v6, flipx\nchky:\n  jz v2, top\nchkp:\n  mov v6, v2\n  addi v6, 242\n  jz v6, paddle\ndraw:\n  cls\n  ldi v7, 15\n  plot v0, v7\n  mov v6, v0\n  addi v6, 1\n  plot v6, v7\n  addi v6, 1\n  plot v6, v7\n  plot v1, v2\n  frame\n  jmp loop\nflipx:\n  ldi v6, 0\n  sub v6, v3\n  mov v3, v6\n  jmp chky\ntop:\n  ldi v4, 1\n  jmp chkp\npaddle:\n  mov v6, v1\n  sub v6, v0\n  jneg v6, miss\n  addi v6, 253\n  jneg v6, hit\nmiss:\n  ldi v1, 4\n  ldi v2, 2\n  ldi v3, 1\n  ldi v4, 1\n  jmp draw\nhit:\n  ldi v4, 255\n  jmp draw\n' },
    { id: 'G6', title: L2('Beep on fire', 'بوق با آتش'), frames: 40, keys: [patKeys(100, [0, 16, 16, 0, 0, 16, 0, 1])], hidden: [lcgKeys(11, 100, 31), patKeys(100, [16]), patKeys(100, [0])],
      brief: L2('Every frame: read the keys, clear the screen; if the fire key (bit4) is down, BEEP note 24 and plot the pixel (0,0). Then FRAME. A frame without fire has no tone and an empty screen. (BEEP Vx sounds the note held in Vx during the next frame.)', 'در هر فریم: کلیدها را بخوان و صفحه را پاک کن؛ اگر کلید آتش (بیت ۴) پایین است نت ۲۴ را BEEP کن و پیکسل (۰,۰) را بکش. بعد FRAME. فریمی که آتش ندارد بی‌صدا و با صفحهٔ خالی است. (BEEP Vx نتی را که در Vx است در فریم بعدی می‌نوازد.)'),
      ref: '  ldi v3, 24\n  ldi v5, 0\nloop:\n  in v1\n  and v1, 16\n  cls\n  jz v1, quiet\n  beep v3\n  plot v5, v5\nquiet:\n  frame\n  jmp loop\n' },
    { id: 'G7', title: L2('Blinker with a metronome', 'چشمک‌زن با مترونوم'), frames: 48, keys: [patKeys(120, [0])], hidden: [patKeys(120, [0])],
      brief: L2('Every frame: read TIME (the number of frames shown so far). Clear the screen. If TIME has bit 2 set (TIME AND 4 ≠ 0) plot the pixel (8,8). Always BEEP note (TIME AND 15) + 12. Then FRAME. Run forever.', 'در هر فریم: TIME (تعداد فریم‌های نشان‌داده‌شده تا حالا) را بخوان. صفحه را پاک کن. اگر بیت ۲ در TIME روشن است (TIME AND 4 ≠ ۰) پیکسل (۸,۸) را بکش. همیشه نت (TIME AND 15) + ۱۲ را BEEP کن. بعد FRAME. بی‌پایان ادامه بده.'),
      ref: '  ldi v7, 8\nloop:\n  cls\n  time v0\n  mov v1, v0\n  and v1, 4\n  jz v1, off\n  plot v7, v7\noff:\n  and v0, 15\n  addi v0, 12\n  beep v0\n  frame\n  jmp loop\n' }
  ];
  function gameScreens(rom, keys, frames) { var r = runRef(rom, keys, frames, 400000); return { frames: decode(r.out), tones: tones(r.out), steps: r.steps, done: r.frames, halted: r.halted }; }
  var _gref = {};
  function gameRef(g) { return _gref[g.id] || (_gref[g.id] = assemble(g.ref)); }
  function judgeGame(g, src) {
    var a = assemble(src); if (!a.ok) return { stage: 'asm', errors: a.errors, ok: false };
    var ref = gameRef(g), tests = [], sets = g.keys.concat(g.hidden);
    sets.forEach(function (keys, n) {
      var exp = gameScreens(ref.rom, keys, g.frames), got = gameScreens(a.rom, keys, g.frames), verdict = 'AC', at = 0, i, j;
      if (got.frames.length < g.frames) { verdict = got.steps >= 400000 ? 'TLE' : 'WA'; at = got.frames.length + 1; }
      else for (i = 0; i < g.frames && verdict === 'AC'; i++) {
        for (j = 0; j < 256; j++) if (got.frames[i][j] !== exp.frames[i][j]) { verdict = 'WA'; at = i + 1; break; }
        if (verdict === 'AC' && (got.tones[i] || 0) !== (exp.tones[i] || 0)) { verdict = 'WA'; at = i + 1; }
      }
      tests.push({ n: n + 1, hidden: n >= g.keys.length, verdict: verdict, frame: at, steps: got.steps });
    });
    var vis = tests.filter(function (x) { return !x.hidden; }).every(function (x) { return x.verdict === 'AC'; }), all = tests.every(function (x) { return x.verdict === 'AC'; });
    return { stage: 'run', ok: vis, tests: tests, size: a.size, par: ref.size, stars: [vis, all, all && a.size <= ref.size + 8] };
  }

  // ---- run a ROM through the player's interpreter on the player's CPU ----
  function ov(o) { return o && typeof o === 'object' ? o.v : o; }
  function runOnCpu(cfg, asm, rom, frames, opts) {
    opts = opts || {}; var keys = opts.keys || keyScript(rom, frames), m = new CPU.Machine(cfg, asm, { mem: image(rom.rom), input: keys }), maxC = opts.maxCycles || 4000000, fr = 0, fc = [], lastLen = 0;
    while (!m.halted && !m.error && m.cycles < maxC && fr < frames) {
      m.step();
      if (m.out.length !== lastLen) { lastLen = m.out.length; if (lastLen % 2 === 0 && ov(m.out[lastLen - 2]) === 0xF1) { fr++; fc.push(m.cycles); } }
    }
    return { out: m.out.map(ov), cycles: m.cycles, instrs: m.instrs, frames: fr, frameCycles: fc, error: m.error, halted: m.halted, machine: m };
  }
  function judge(cfg, src) {
    var c = CPU.normalize(cfg), isa = CPU.buildISA(c), asm = CPU.assemble(src, c, isa); if (!asm.ok) return { stage: 'asm', errors: asm.errors, ok: false };
    var tests = [], list = ROMS.concat([TORTURE]), cost = CPU.cost(c), avg = null, refSteps = null;
    list.forEach(function (rom, n) {
      var ref = runRef(rom.rom, keyScript(rom, rom.frames), rom.frames), r = runOnCpu(c, asm, rom, rom.frames), verdict = 'AC', at = -1, i;
      if (r.error) verdict = 'RE'; else if (r.frames < rom.frames && !(rom.id === 'torture' && r.halted)) verdict = r.cycles >= 4000000 ? 'TLE' : 'WA';
      if (verdict === 'AC') { for (i = 0; i < ref.out.length; i++) if (r.out[i] !== ref.out[i]) { verdict = 'WA'; at = i; break; } if (verdict === 'AC' && r.out.length > ref.out.length) { verdict = 'WA'; at = ref.out.length; } }
      var t = { n: n + 1, id: rom.id, name: rom.name, verdict: verdict, at: at, error: r.error, cycles: r.cycles, hidden: rom.id === 'torture' };
      if (rom.id === 'bounce') { t.cpi = verdict === 'AC' ? r.cycles / ref.steps : null; refSteps = ref.steps; t.fpc = r.frameCycles.length ? r.cycles / r.frames : null; }
      tests.push(t);
    });
    var vis = tests.filter(function (x) { return !x.hidden; }).every(function (x) { return x.verdict === 'AC'; }), all = tests.every(function (x) { return x.verdict === 'AC'; });
    var bonus = null;
    EXTRA.forEach(function (rom) {
      var ref = runRef(rom.rom, keyScript(rom, rom.frames), rom.frames), r = runOnCpu(c, asm, rom, rom.frames), verdict = 'AC', at = -1, i;
      if (r.error) verdict = 'RE'; else if (r.frames < rom.frames) verdict = r.cycles >= 4000000 ? 'TLE' : 'WA';
      if (verdict === 'AC') { for (i = 0; i < ref.out.length; i++) if (r.out[i] !== ref.out[i]) { verdict = 'WA'; at = i; break; } if (verdict === 'AC' && r.out.length > ref.out.length) { verdict = 'WA'; at = ref.out.length; } }
      bonus = { id: rom.id, name: rom.name, verdict: verdict, at: at, error: r.error, cycles: r.cycles, ok: verdict === 'AC' };
    });
    var b = tests[0], refCpi = refCpiValue(), fast = vis && b.cpi != null && b.cpi <= refCpi * 1.3;
    var fps = b.fpc ? cost.mhz * 1e6 / b.fpc : null;
    return { stage: 'run', ok: vis, tests: tests, bonus: bonus, stars: [vis, all, fast], cpi: b.cpi, refCpi: refCpi, fps: fps, mhz: cost.mhz, size: asm.program ? asm.program.length : asm.words.length, cost: cost };
  }
  var _rc = null;
  function refCpiValue() { if (_rc === null) { var c = CPU.normalize(CPU.PRESETS.classic8), asm = CPU.assemble(REF_INTERP, c, CPU.buildISA(c)), rom = ROMS[0], ref = runRef(rom.rom, keyScript(rom, rom.frames), rom.frames), r = runOnCpu(c, asm, rom, rom.frames); _rc = r.cycles / ref.steps; } return _rc; }

  return { tones: tones, noteHz: noteHz, EXTRA: EXTRA, ROM_BASE: ROM_BASE, ROM_MAX: ROM_MAX, W: W, H: H, DOC: DOC, assemble: assemble, runRef: runRef, decode: decode, ROMS: ROMS, TORTURE: TORTURE, keyScript: keyScript, image: image, REF_INTERP: REF_INTERP, runOnCpu: runOnCpu, judge: judge, refCpi: refCpiValue, GAMES: GAMES, judgeGame: judgeGame, gameScreens: gameScreens };
});
