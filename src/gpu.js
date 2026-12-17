/*
 * gpu.js — "Graphics Lab": a tiny 16x16 display chip fed by the OUT port of the PLAYER'S OWN CPU.
 * The CPU sends a command stream; the chip owns the framebuffer. No DOM.
 *   1 x y            PLOT  set one pixel
 *   2 x y w h        RECT  fill a rectangle (hardware fill: one command instead of w*h pixel writes)
 *   3                CLEAR
 * Each mission gives a target picture; stars: correct, fast, small (par taken from the reference solution).
 */
(function (root, factory) {
  var api = factory(typeof module === 'object' && module.exports ? require('./cpu.js') : root.CPU);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Gpu = api;
})(typeof self !== 'undefined' ? self : this, function (CPU) {
  'use strict';
  var N = 16, MAX_CYCLES = 200000;
  function L2(en, fa) { return { en: en, fa: fa }; }
  var CMD = { 1: { n: 'PLOT', args: 2 }, 2: { n: 'RECT', args: 4 }, 3: { n: 'CLEAR', args: 0 } };

  function newFB() { var f = []; for (var i = 0; i < N * N; i++) f.push(0); return f; }
  // Execute the command stream. Returns { fb, cmds:[{n,args}], error }
  function execute(outs, allowed) {
    var fb = newFB(), cmds = [], i = 0;
    while (i < outs.length) {
      var c = outs[i], d = CMD[c];
      if (!d || (allowed && allowed.indexOf(d.n) < 0)) return { fb: fb, cmds: cmds, error: { code: 'badcmd', en: (d ? d.n + ' is not available in this mission' : 'Unknown GPU command ' + c) + ' (output #' + (i + 1) + ')', at: i } };
      if (i + 1 + d.args > outs.length) return { fb: fb, cmds: cmds, error: { code: 'incomplete', en: d.n + ' needs ' + d.args + ' values but the program stopped (output #' + (i + 1) + ')', at: i } };
      var a = outs.slice(i + 1, i + 1 + d.args);
      if (d.n === 'PLOT') {
        if (a[0] >= N || a[1] >= N) return { fb: fb, cmds: cmds, error: { code: 'range', en: 'PLOT outside the 16x16 screen: (' + a[0] + ', ' + a[1] + ')', at: i } };
        fb[a[1] * N + a[0]] = 1;
      } else if (d.n === 'RECT') {
        if (a[0] + a[2] > N || a[1] + a[3] > N) return { fb: fb, cmds: cmds, error: { code: 'range', en: 'RECT does not fit on the 16x16 screen', at: i } };
        for (var y = a[1]; y < a[1] + a[3]; y++) for (var x = a[0]; x < a[0] + a[2]; x++) fb[y * N + x] = 1;
      } else if (d.n === 'CLEAR') fb = newFB();
      cmds.push({ n: d.n, args: a }); i += 1 + d.args;
    }
    return { fb: fb, cmds: cmds, error: null };
  }

  function bitmap(f) { var fb = newFB(); for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) fb[y * N + x] = f(x, y) ? 1 : 0; return fb; }
  var HEART = [0x66, 0xFF, 0xFF, 0xFF, 0x7E, 0x3C, 0x18, 0x00];
  var M = [];
  M.push({ id: 'G1', allowed: ['PLOT'], mem: null, title: L2('Draw a diagonal', 'یک قطر بکش'),
    brief: L2('Light the pixels (0,0), (1,1) … (15,15) with PLOT: send 1, x, y for each. Count with a register and loop.', 'پیکسل‌های (۰،۰)، (۱،۱) … (۱۵،۱۵) را با PLOT روشن کن: برای هرکدام ۱، x، y بفرست. با یک ثبات بشمار و حلقه بزن.'),
    target: bitmap(function (x, y) { return x === y; }),
    lesson: L2('A display chip only understands commands. Your CPU turns an idea ("a diagonal") into a stream of numbers, one command at a time. The chip keeps the picture in its own memory, the <b>framebuffer</b>, so the CPU can move on to other work.', 'تراشهٔ نمایش فقط فرمان می‌فهمد. CPU تو یک ایده («قطر») را به جریانی از عددها تبدیل می‌کند، فرمان به فرمان. تراشه تصویر را در حافظهٔ خودش، <b>فریم‌بافر</b>، نگه می‌دارد و CPU آزاد می‌شود.'),
    ref: '  LDI R0, 0\n  LDI R1, 1       ; PLOT\n  LDI R2, 16\nloop:\n  OUT R1\n  OUT R0          ; x\n  OUT R0          ; y\n  INC R0\n  CMP R0, R2\n  JNZ loop\n  HLT\n' });
  M.push({ id: 'G2', allowed: ['PLOT'], mem: null, title: L2('A picture frame', 'قاب تصویر'),
    brief: L2('Draw the border of the screen: all pixels with x or y equal to 0 or 15. Drawing a pixel twice is fine.', 'حاشیهٔ صفحه را بکش: همهٔ پیکسل‌هایی که x یا y آن‌ها ۰ یا ۱۵ است. کشیدن دوبارهٔ یک پیکسل اشکالی ندارد.'),
    target: bitmap(function (x, y) { return x === 0 || y === 0 || x === 15 || y === 15; }),
    lesson: L2('Four lines share one loop counter. Reusing a loop for several outputs is how real drivers keep programs small. Notice how many numbers cross the OUT port: that traffic is the real cost of drawing.', 'چهار خط یک شمارندهٔ حلقه را به اشتراک می‌گذارند. استفادهٔ مجدد از حلقه برای چند خروجی راه کوچک‌نگه‌داشتن برنامه در درایورهای واقعی است. ببین چند عدد از درگاه OUT می‌گذرد: همین ترافیک هزینهٔ واقعی کشیدن است.'),
    ref: '  LDI R0, 0\n  LDI R1, 1\n  LDI R2, 0\n  LDI R3, 15\n  LDI R4, 16\nloop:\n  OUT R1\n  OUT R0\n  OUT R2\n  OUT R1\n  OUT R0\n  OUT R3\n  OUT R1\n  OUT R2\n  OUT R0\n  OUT R1\n  OUT R3\n  OUT R0\n  INC R0\n  CMP R0, R4\n  JNZ loop\n  HLT\n' });
  M.push({ id: 'G3', allowed: ['PLOT'], mem: null, title: L2('Checkerboard', 'صفحهٔ شطرنج'),
    brief: L2('Light every pixel whose x + y is even. Two nested loops, and a test on the lowest bit of x + y.', 'هر پیکسلی که x + y آن زوج است را روشن کن. دو حلقهٔ تودرتو و آزمودن کم‌ارزش‌ترین بیت x + y.'),
    target: bitmap(function (x, y) { return (x + y) % 2 === 0; }),
    lesson: L2('Pixels are addressed by (x, y), but loops count one number at a time, so a picture needs a <i>nested</i> loop. 128 pixels means 128 × 3 values through the port. Real GPUs avoid this by running thousands of tiny programs in parallel.', 'پیکسل‌ها با (x, y) آدرس می‌خورند ولی حلقه‌ها یک عدد را می‌شمارند، پس تصویر حلقهٔ <i>تودرتو</i> می‌خواهد. ۱۲۸ پیکسل یعنی ۱۲۸ × ۳ مقدار از درگاه. GPUهای واقعی با اجرای هزاران برنامهٔ کوچک هم‌زمان از این وضع فرار می‌کنند.'),
    ref: '  LDI R1, 1\n  LDI R4, 16\n  LDI R2, 0\nyl:\n  LDI R0, 0\nxl:\n  MOV R3, R0\n  ADD R3, R2\n  SHR R3\n  JC skip\n  OUT R1\n  OUT R0\n  OUT R2\nskip:\n  INC R0\n  CMP R0, R4\n  JNZ xl\n  INC R2\n  CMP R2, R4\n  JNZ yl\n  HLT\n' });
  M.push({ id: 'G4', allowed: ['PLOT', 'RECT'], mem: null, title: L2('A solid square — use the hardware', 'مربع توپر — از سخت‌افزار کمک بگیر'),
    brief: L2('Fill the 8×8 square whose top-left corner is (4,4). You may use PLOT or RECT (2, x, y, w, h). Compare the cycles of the two approaches!', 'مربع ۸×۸ با گوشهٔ بالا-چپ (۴،۴) را پر کن. می‌توانی از PLOT یا RECT (۲، x، y، w، h) استفاده کنی. کلاک دو روش را مقایسه کن!'),
    target: bitmap(function (x, y) { return x >= 4 && x < 12 && y >= 4 && y < 12; }),
    lesson: L2('RECT is <b>hardware acceleration</b>: 5 numbers instead of 64 × 3 = 192. The chip does the looping in silicon at its own speed. That trade (more gates in the chip, fewer cycles on the CPU) is exactly why graphics cards exist.', 'RECT یعنی <b>شتاب‌دهی سخت‌افزاری</b>: ۵ عدد به‌جای ۶۴ × ۳ = ۱۹۲ عدد. تراشه حلقه را در سیلیکون و با سرعت خودش اجرا می‌کند. این مبادله (گیت بیشتر در تراشه، کلاک کمتر روی CPU) دقیقاً دلیل وجود کارت گرافیک است.'),
    ref: '  LDI R0, 2       ; RECT\n  LDI R1, 4\n  LDI R2, 8\n  OUT R0\n  OUT R1          ; x\n  OUT R1          ; y\n  OUT R2          ; w\n  OUT R2          ; h\n  HLT\n' });
  M.push({ id: 'G5', allowed: ['PLOT', 'RECT'], mem: HEART, title: L2('Blit a sprite', 'نمایش اسپرایت'),
    brief: L2('RAM[0..7] holds an 8×8 picture, one byte per row (the leftmost pixel is bit 7). Draw it with its top-left corner at (4,4). This is what a sprite blitter does.', 'RAM[0..7] یک تصویر ۸×۸ دارد، هر ردیف یک بایت (چپ‌ترین پیکسل بیت ۷). آن را با گوشهٔ بالا-چپ در (۴،۴) بکش. کاری که یک «بلیتر» اسپرایت انجام می‌دهد.'),
    target: bitmap(function (x, y) { var r = y - 4, c = x - 4; return r >= 0 && r < 8 && c >= 0 && c < 8 && ((HEART[r] >> (7 - c)) & 1); }),
    lesson: L2('Sprites are the building block of 2D games: small pictures stored as bytes and copied onto the screen at a position. Shifting a row byte left and testing the carry reads its pixels one by one: the same trick as in your Arcade game.', 'اسپرایت‌ها بلوک سازندهٔ بازی‌های دوبعدی‌اند: تصویرهای کوچک که به‌صورت بایت ذخیره می‌شوند و در یک موقعیت روی صفحه کپی می‌شوند. شیفت چپ بایت ردیف و آزمودن رقم نقلی پیکسل‌ها را یکی‌یکی می‌خواند: همان ترفند بازی تب بازی.'),
    ref: '  LDI R5, 0\n  LDI R1, 1\nrowl:\n  LDX R6, [R5]\n  LDI R0, 0\ncoll:\n  SHL R6\n  JNC next\n  MOV R2, R0\n  ADDI R2, 4\n  MOV R3, R5\n  ADDI R3, 4\n  OUT R1\n  OUT R2\n  OUT R3\nnext:\n  INC R0\n  CMPI R0, 8\n  JNZ coll\n  INC R5\n  CMPI R5, 8\n  JNZ rowl\n  HLT\n' });

  function diff(a, b) { var n = 0; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; }

  function runOnce(m, cfgIn, source) {
    var cfg = CPU.normalize(cfgIn), isa = CPU.buildISA(cfg), res = { stage: 'run', errors: [], ok: false };
    if (!isa.ok) { res.stage = 'design'; res.errors = isa.errors; return res; }
    var asm = CPU.assemble(source, cfg, isa);
    if (!asm.ok) { res.stage = 'asm'; res.errors = asm.errors; return res; }
    var mach = new CPU.Machine(cfg, asm, { mem: m.mem || [] }), r = mach.run(MAX_CYCLES);
    res.cycles = mach.cycles; res.size = asm.program.length; res.cost = CPU.cost(cfg, isa);
    res.outs = mach.out.map(function (o) { return o.v; });
    if (r.reason === 'limit') { res.errors = [{ en: 'The program ran for more than ' + MAX_CYCLES + ' cycles' }]; res.stage = 'limit'; }
    else if (r.reason === 'error') { res.errors = [mach.error]; res.stage = 'crash'; }
    var ex = execute(res.outs, m.allowed); res.fb = ex.fb; res.cmds = ex.cmds;
    if (ex.error) { res.gpuError = ex.error; if (res.stage === 'run') res.stage = 'gpu'; }
    res.diff = diff(ex.fb, m.target);
    return res;
  }
  var CLASSIC = CPU.PRESETS.classic8;
  M.forEach(function (m) { var r = runOnce(m, CLASSIC, m.ref); m.parCycles = Math.ceil(r.cycles * 1.3); m.parWords = r.size + 2; m.refCycles = r.cycles; m.refOuts = r.outs.length; });

  // the player's CPU runs the program; stars: 1 correct, 2 fast (cycles <= par), 3 small (words <= par)
  function judge(m, cfg, source) {
    var r = runOnce(m, cfg, source);
    r.correct = r.stage === 'run' && r.diff === 0;
    r.stars = r.correct ? [true, r.cycles <= m.parCycles, r.size <= m.parWords] : [false, false, false];
    return r;
  }

  return { N: N, MISSIONS: M, execute: execute, judge: judge, runOnce: runOnce, CMD: CMD };
});
