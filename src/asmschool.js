/* asmschool.js — the assembly workshop: short lessons, one exercise each, and three races. No DOM.
 * Everything runs on the game's Classic 8-bit CPU, whatever CPU the player has designed. */
(function (root) {
  'use strict';
  var node = typeof require === 'function' && typeof module !== 'undefined';
  var C = node ? require('./cpu.js') : root.CPU;
  function L(en, fa) { return { en: en, fa: fa }; }
  function T(inp, out) { return { in: inp, out: out }; }
  var LESSONS = [
    { id: 'W1', title: L('Registers and your first output', 'رجیستر و اولین خروجی'),
      text: L(['A processor keeps the numbers it works on in small boxes called registers: R0 to R7.',
        'LDI R0, 5 puts the number 5 into R0. OUT R0 sends R0 to the screen. HLT stops the program. Every program must end with HLT.',
        'One line is one order. The text after ; is a note for people; the processor ignores it.'],
        ['پردازنده عددهایی را که رویشان کار می‌کند در خانه‌های کوچکی به اسم «رجیستر» نگه می‌دارد: از R0 تا R7.',
        'دستور LDI R0, 5 عدد ۵ را در R0 می‌گذارد. دستور OUT R0 مقدار R0 را روی خروجی می‌فرستد. دستور HLT برنامه را تمام می‌کند. هر برنامه باید به HLT برسد.',
        'هر خط یک دستور است. نوشتهٔ بعد از ; یادداشتِ آدم است و پردازنده آن را نمی‌خواند.']),
      demo: 'LDI R0, 5     ; R0 = 5\nOUT R0        ; show it\nHLT', input: [],
      task: L('Show the number 7, then the number 9.', 'اول عدد ۷ و بعد عدد ۹ را در خروجی نشان بده.'),
      starter: '; write your program here\n\nHLT\n', solution: 'LDI R0, 7\nOUT R0\nLDI R0, 9\nOUT R0\nHLT\n',
      hint: L('Load a number, OUT it, then do the same for the second one.', 'یک عدد را بارگذاری کن و OUT کن، بعد همین کار را برای عدد دوم تکرار کن.'),
      tests: [T([], [7, 9])] },
    { id: 'W2', title: L('Reading input', 'خواندن ورودی'),
      text: L(['IN R0 takes the next number waiting at the input and puts it into R0.', 'Each IN takes one number. A second IN takes the next one.'],
        ['دستور IN R0 عددِ بعدیِ منتظر در ورودی را برمی‌دارد و در R0 می‌گذارد.', 'هر IN یک عدد برمی‌دارد. IN دوم عدد بعدی را می‌گیرد.']),
      demo: 'IN R0         ; read a number\nOUT R0        ; show it back\nHLT', input: [42],
      task: L('Read two numbers and show them in the opposite order.', 'دو عدد بخوان و آن‌ها را برعکس نشان بده (اول دومی).'),
      starter: 'IN R0\n\nHLT\n', solution: 'IN R0\nIN R1\nOUT R1\nOUT R0\nHLT\n',
      hint: L('Keep the first number in R0 and put the second one in another register.', 'عدد اول را در R0 نگه دار و دومی را در رجیستر دیگری بگذار.'),
      tests: [T([3, 8], [8, 3]), T([100, 1], [1, 100]), T([0, 5], [5, 0])] },
    { id: 'W3', title: L('Adding and subtracting', 'جمع و تفریق'),
      text: L(['ADD R0, R1 means R0 = R0 + R1. The result goes into the FIRST register.', 'SUB R0, R1 means R0 = R0 − R1.', 'Registers hold 8 bits: 0 to 255. After 255 comes 0 again.'],
        ['دستور ADD R0, R1 یعنی R0 = R0 + R1. نتیجه در رجیستر «اول» می‌نشیند.', 'دستور SUB R0, R1 یعنی R0 = R0 − R1.', 'هر رجیستر ۸ بیت است: از ۰ تا ۲۵۵. بعد از ۲۵۵ دوباره ۰ می‌آید.']),
      demo: 'LDI R0, 10\nLDI R1, 3\nSUB R0, R1    ; R0 = 10 - 3\nOUT R0\nHLT', input: [],
      task: L('Read a and b. Show a + b, then a − b.', 'دو عدد a و b بخوان. اول a + b و بعد a − b را نشان بده.'),
      starter: 'IN R0         ; a\nIN R1         ; b\n\nHLT\n', solution: 'IN R0\nIN R1\nMOV R2, R0\nADD R2, R1\nOUT R2\nSUB R0, R1\nOUT R0\nHLT\n',
      hint: L('ADD destroys the first register. Copy a first with MOV R2, R0.', 'ADD رجیستر اول را عوض می‌کند. اول با MOV R2, R0 از a یک کپی بگیر.'),
      tests: [T([9, 4], [13, 5]), T([50, 20], [70, 30]), T([7, 7], [14, 0])] },
    { id: 'W4', title: L('Copy, add one, constants', 'کپی، یکی بیشتر، عدد ثابت'),
      text: L(['MOV R1, R0 copies R0 into R1 (R0 does not change).', 'INC R0 adds one, DEC R0 takes one away. ADDI R0, 10 adds the constant 10.'],
        ['دستور MOV R1, R0 مقدار R0 را در R1 کپی می‌کند (R0 عوض نمی‌شود).', 'دستور INC R0 یکی اضافه و DEC R0 یکی کم می‌کند. دستور ADDI R0, 10 عدد ثابت ۱۰ را اضافه می‌کند.']),
      demo: 'LDI R0, 4\nMOV R1, R0\nINC R1\nADDI R0, 10\nOUT R0\nOUT R1\nHLT', input: [],
      task: L('Read n and show 2 × n + 1.', 'عدد n را بخوان و ۲ × n + ۱ را نشان بده.'),
      starter: 'IN R0\n\nHLT\n', solution: 'IN R0\nADD R0, R0\nINC R0\nOUT R0\nHLT\n',
      hint: L('Two times n is n + n.', 'دو برابرِ n همان n + n است.'),
      tests: [T([1], [3]), T([20], [41]), T([100], [201])] },
    { id: 'W5', title: L('Jumping: labels and JMP', 'پرش: برچسب و JMP'),
      text: L(['Lines run from top to bottom. A label is a name you give to a line, written with a colon: loop:', 'JMP loop goes back to that line. This is how programs repeat.', 'A loop needs a way out, or it never ends. The next lesson gives you one.'],
        ['خط‌ها از بالا به پایین اجرا می‌شوند. «برچسب» اسمی است که روی یک خط می‌گذاری و بعدش دونقطه می‌آید: loop:', 'دستور JMP loop به همان خط برمی‌گردد. برنامه‌ها همین‌طور کاری را تکرار می‌کنند.', 'حلقه باید راه خروج داشته باشد وگرنه تمام نمی‌شود. درس بعد همین را می‌دهد.']),
      demo: 'LDI R0, 1\n  JMP skip\n  OUT R0      ; never runs\nskip:\n  INC R0\n  OUT R0\n  HLT', input: [],
      task: L('This program should show only 1, but it shows 1 and 2. Add one JMP so the second OUT is skipped.', 'این برنامه باید فقط ۱ را نشان بدهد ولی ۱ و ۲ را نشان می‌دهد. یک JMP اضافه کن تا OUT دوم اجرا نشود.'),
      starter: 'LDI R0, 1\n  OUT R0\n\n  INC R0\n  OUT R0\nend:\n  HLT\n', solution: 'LDI R0, 1\n  OUT R0\n  JMP end\n  INC R0\n  OUT R0\nend:\n  HLT\n',
      hint: L('Jump to the label that is already there.', 'به همان برچسبی بپر که از قبل هست.'),
      tests: [T([], [1])] },
    { id: 'W6', title: L('Deciding: compare and branch', 'تصمیم: مقایسه و پرش شرطی'),
      text: L(['CMP R0, R1 compares two registers. It changes no number; it only sets the flags.', 'JZ label jumps if they were equal. JNZ jumps if they differed. JC jumps if R0 was SMALLER than R1. JNC jumps if R0 was bigger or equal.', 'If the jump does not happen, the next line runs.'],
        ['دستور CMP R0, R1 دو رجیستر را مقایسه می‌کند. هیچ عددی عوض نمی‌شود و فقط «پرچم‌ها» تنظیم می‌شوند.', 'دستور JZ اگر برابر بودند می‌پرد. JNZ اگر نابرابر بودند. JC اگر R0 «کوچک‌تر» از R1 بود. JNC اگر بزرگ‌تر یا برابر بود.', 'اگر پرش انجام نشود، خط بعد اجرا می‌شود.']),
      demo: 'IN R0\n  LDI R1, 10\n  CMP R0, R1\n  JC small    ; R0 < 10\n  OUT R1\n  HLT\nsmall:\n  OUT R0\n  HLT', input: [4],
      task: L('Read two numbers and show the bigger one.', 'دو عدد بخوان و عدد بزرگ‌تر را نشان بده.'),
      starter: 'IN R0\nIN R1\nCMP R0, R1\n\nHLT\n', solution: 'IN R0\nIN R1\nCMP R0, R1\nJNC done\nMOV R0, R1\ndone:\nOUT R0\nHLT\n',
      hint: L('If R0 is smaller (carry set), copy R1 over it. Then there is only one OUT.', 'اگر R0 کوچک‌تر بود، R1 را رویش کپی کن. آن وقت یک OUT کافی است.'),
      tests: [T([3, 9], [9]), T([200, 7], [200]), T([5, 5], [5]), T([0, 1], [1])] },
    { id: 'W7', title: L('Loops that count', 'حلقهٔ شمارنده'),
      text: L(['DEC sets the Z flag when the result becomes 0. So "DEC R0 then JNZ loop" repeats R0 times.', 'This pair is the most common loop in assembly.'],
        ['دستور DEC وقتی نتیجه صفر شود پرچم Z را روشن می‌کند. پس «DEC R0 و بعد JNZ loop» به تعداد R0 بار تکرار می‌کند.', 'این دو خط پرتکرارترین حلقه در اسمبلی‌اند.']),
      demo: 'LDI R0, 3\nloop:\n  OUT R0      ; 3, 2, 1\n  DEC R0\n  JNZ loop\n  HLT', input: [],
      task: L('Read n (1 to 20). Show 1 + 2 + … + n.', 'عدد n (از ۱ تا ۲۰) را بخوان و ۱ + ۲ + … + n را نشان بده.'),
      starter: 'IN R0\nLDI R1, 0     ; the sum\nloop:\n\nHLT\n', solution: 'IN R0\nLDI R1, 0\nloop:\nADD R1, R0\nDEC R0\nJNZ loop\nOUT R1\nHLT\n',
      hint: L('In each round add R0 to the sum, then count R0 down.', 'در هر دور R0 را به مجموع اضافه کن و بعد R0 را یکی کم کن.'),
      tests: [T([1], [1]), T([4], [10]), T([20], [210])] },
    { id: 'W8', title: L('Memory: ST and LD', 'حافظه: ST و LD'),
      text: L(['Registers are few. RAM has many more boxes, each with an address.', 'ST [10], R0 stores R0 at address 10. LD R1, [10] reads it back.'],
        ['رجیسترها کم‌اند. حافظه (RAM) خانه‌های خیلی بیشتری دارد و هر خانه یک «نشانی» دارد.', 'دستور ST [10], R0 مقدار R0 را در نشانی ۱۰ می‌نویسد. دستور LD R1, [10] آن را برمی‌گرداند.']),
      demo: 'LDI R0, 25\nST [10], R0\nLDI R0, 0\nLD R1, [10]\nOUT R1\nHLT', input: [],
      task: L('Read a number, save it at address 0, read a second number, then show the first and the second.', 'یک عدد بخوان و در نشانی ۰ نگه دار. عدد دوم را بخوان. بعد اول و دوم را به ترتیب نشان بده.'),
      starter: 'IN R0\nST [0], R0\n\nHLT\n', solution: 'IN R0\nST [0], R0\nIN R0\nST [1], R0\nLD R0, [0]\nOUT R0\nLD R0, [1]\nOUT R0\nHLT\n',
      hint: L('R0 is needed again, so save the second number too.', 'دوباره به R0 نیاز داری، پس عدد دوم را هم ذخیره کن.'),
      tests: [T([6, 2], [6, 2]), T([90, 91], [90, 91])] },
    { id: 'W9', title: L('Lists: pointers', 'فهرست‌ها: اشاره‌گر'),
      text: L(['LDX R1, [R2] reads the box whose address is inside R2. Change R2 and the same line reads another box.', '.data 0, 4, 8, 15 fills RAM from address 0 before the program starts.'],
        ['دستور LDX R1, [R2] خانه‌ای را می‌خواند که نشانی‌اش داخل R2 است. R2 را عوض کن تا همان خط خانهٔ دیگری بخواند.', 'خطِ ‎.data 0, 4, 8, 15 پیش از شروع برنامه، حافظه را از نشانی ۰ پر می‌کند.']),
      demo: '.data 0, 4, 8, 15\n  LDI R2, 0\n  LDX R1, [R2]\n  OUT R1\n  INC R2\n  LDX R1, [R2]\n  OUT R1\n  HLT', input: [],
      task: L('RAM holds 5 numbers at addresses 0 to 4. Show their sum.', 'در نشانی‌های ۰ تا ۴ حافظه پنج عدد هست. مجموعشان را نشان بده.'),
      starter: '.data 0, 3, 1, 4, 1, 5\nLDI R2, 0     ; pointer\nLDI R3, 5     ; how many\nLDI R0, 0     ; sum\nloop:\n\nHLT\n',
      solution: '.data 0, 3, 1, 4, 1, 5\nLDI R2, 0\nLDI R3, 5\nLDI R0, 0\nloop:\nLDX R1, [R2]\nADD R0, R1\nINC R2\nDEC R3\nJNZ loop\nOUT R0\nHLT\n',
      hint: L('Each round: read with LDX, add, move the pointer, count down.', 'در هر دور: با LDX بخوان، جمع کن، اشاره‌گر را جلو ببر، شمارنده را کم کن.'),
      tests: [T([], [14])] },
    { id: 'W10', title: L('Reusing code: CALL and RET', 'استفادهٔ دوباره: CALL و RET'),
      text: L(['CALL name jumps to a piece of code and remembers where it came from. RET goes back there.', 'This is a function: write it once, use it many times.'],
        ['دستور CALL name به تکه‌ای از برنامه می‌پرد و یادش می‌ماند از کجا آمده. دستور RET به همان‌جا برمی‌گردد.', 'این همان «تابع» است: یک بار بنویس و چند بار استفاده کن.']),
      demo: 'LDI R0, 2\n  CALL double\n  CALL double\n  OUT R0\n  HLT\ndouble:\n  ADD R0, R0\n  RET', input: [],
      task: L('Write a function that makes R0 four times bigger plus 1, and use it for two inputs: show f(a), then f(b). f(x) = 4x + 1.', 'تابعی بنویس که f(x) = 4x + 1 را در R0 حساب کند، و آن را برای دو ورودی صدا بزن: اول f(a) و بعد f(b) را نشان بده.'),
      starter: 'IN R0\nCALL f\nOUT R0\n\nHLT\nf:\n\nRET\n', solution: 'IN R0\nCALL f\nOUT R0\nIN R0\nCALL f\nOUT R0\nHLT\nf:\nADD R0, R0\nADD R0, R0\nINC R0\nRET\n',
      hint: L('Doubling twice makes four times.', 'دو بار دوبرابرکردن یعنی چهار برابر.'),
      tests: [T([1, 2], [5, 9]), T([10, 0], [41, 1]), T([60, 3], [241, 13])] },
    { id: 'R1', race: true, title: L('Race 1: how many are even?', 'مسابقه ۱: چند تا زوج‌اند؟'),
      text: L(['No new instructions. Solve it, then make it short: fewer instructions earn more stars.', 'AND with 1 keeps only the lowest bit.'], ['دستور تازه‌ای نیست. اول حل کن، بعد کوتاهش کن: برنامهٔ کوتاه‌تر ستارهٔ بیشتر دارد.', 'دستور AND با ۱ فقط کم‌ارزش‌ترین بیت را نگه می‌دارد.']),
      task: L('The first input is n (1 to 8), then n numbers follow. Show how many of them are even.', 'ورودی اول n (۱ تا ۸) است و بعدش n عدد می‌آید. بگو چند تایشان زوج‌اند.'),
      starter: 'IN R0         ; n\n\nHLT\n', solution: 'IN R0\nLDI R1, 0\nLDI R2, 1\nloop:\nIN R3\nAND R3, R2\nJNZ odd\nINC R1\nodd:\nDEC R0\nJNZ loop\nOUT R1\nHLT\n',
      hint: L('x AND 1 is 0 for an even x.', 'اگر x زوج باشد، x AND 1 صفر است.'),
      tests: [T([3, 2, 3, 4], [2]), T([1, 7], [0]), T([5, 0, 0, 1, 9, 8], [3]), T([4, 10, 20, 30, 40], [4])] },
    { id: 'R2', race: true, title: L('Race 2: multiply', 'مسابقه ۲: ضرب'),
      text: L(['This CPU has no multiply instruction. Make one from addition.', 'Watch out for zero.'], ['این پردازنده دستور ضرب ندارد. خودت آن را با جمع بساز.', 'حواست به صفر باشد.']),
      task: L('Read a and b (a × b fits in 0 to 255) and show a × b.', 'دو عدد a و b بخوان (حاصل ضرب از ۲۵۵ بیشتر نمی‌شود) و a × b را نشان بده.'),
      starter: 'IN R0\nIN R1\n\nHLT\n', solution: 'IN R0\nIN R1\nLDI R2, 0\nCMPI R1, 0\nJZ done\nloop:\nADD R2, R0\nDEC R1\nJNZ loop\ndone:\nOUT R2\nHLT\n',
      hint: L('Add a to the result b times. CMPI R1, 0 checks for zero first.', 'مقدار a را b بار به نتیجه اضافه کن. اول با CMPI R1, 0 صفر را بررسی کن.'),
      tests: [T([3, 4], [12]), T([10, 25], [250]), T([7, 0], [0]), T([0, 9], [0]), T([1, 255], [255])] },
    { id: 'R3', race: true, title: L('Race 3: the largest of many', 'مسابقه ۳: بزرگ‌ترینِ چند عدد'),
      text: L(['Numbers arrive one by one. Keep only what you need.'], ['عددها یکی‌یکی می‌آیند. فقط چیزی را که لازم داری نگه دار.']),
      task: L('The input is a list of numbers that ends with 0. Show the largest one.', 'ورودی فهرستی از عددهاست که با ۰ تمام می‌شود. بزرگ‌ترین عدد را نشان بده.'),
      starter: 'LDI R1, 0     ; best so far\nloop:\n  IN R0\n\nHLT\n', solution: 'LDI R1, 0\nloop:\nIN R0\nCMPI R0, 0\nJZ done\nCMP R1, R0\nJNC loop\nMOV R1, R0\nJMP loop\ndone:\nOUT R1\nHLT\n',
      hint: L('Compare the best with the new number; replace the best only when it is smaller.', 'بهترین را با عدد تازه مقایسه کن و فقط وقتی کوچک‌تر بود عوضش کن.'),
      tests: [T([4, 9, 2, 0], [9]), T([200, 7, 0], [200]), T([1, 0], [1]), T([5, 6, 7, 8, 0], [8])] }
  ];
  // one look for every listing: instructions indented, labels and .data at the margin
  function tidy(s) { return s.split('\n').map(function (l) { var x = l.trim(); return !x || /^([A-Za-z_]\w*:|\.|;)/.test(x) ? x : '  ' + x; }).join('\n'); }
  LESSONS.forEach(function (l) { ['demo', 'starter', 'solution'].forEach(function (k) { if (l[k]) l[k] = tidy(l[k]); }); });
  var cfg = null, isa = null;
  function cpu() { if (!cfg) { cfg = C.normalize(C.PRESETS.classic8); isa = C.buildISA(cfg); } return { cfg: cfg, isa: isa }; }
  function assemble(src) { var c = cpu(); return C.assemble(src, c.cfg, c.isa); }
  function machine(asm, input) { return new C.Machine(cpu().cfg, asm, { input: input }); }
  function val(o) { return typeof o === 'object' ? o.v : o; }
  function size(src) { var a = assemble(src); return a.ok ? a.program.length : 0; }
  // every test must give exactly the expected outputs and stop at HLT; short programs earn more
  function judge(lesson, src) {
    var a = assemble(src);
    if (!a.ok) return { stage: 'asm', errors: a.errors, solved: false, stars: 0 };
    var tests = lesson.tests.map(function (t) {
      var m = machine(a, t.in); m.run(20000);
      var halted = m.halted && !m.error, got = m.out.map(val), ok = halted && got.join(',') === t.out.join(',');
      return { in: t.in, want: t.out, got: got.slice(0, 12), ok: ok, why: ok ? '' : m.error ? m.error.en : !m.halted ? 'loop' : 'out' };
    });
    var solved = tests.every(function (t) { return t.ok; }), n = a.program.length, par = size(lesson.solution);
    var stars = !solved ? 0 : n <= par ? 3 : (!lesson.race || n <= par + 3) ? 2 : 1;
    return { stage: 'run', tests: tests, solved: solved, stars: stars, size: n, par: par };
  }
  var api = { val: val, LESSONS: LESSONS, assemble: assemble, machine: machine, judge: judge, words: function () { return cpu().isa.list.map(function (o) { return o.m; }); } };
  if (node) module.exports = api; else root.AsmSchool = api;
})(this);
