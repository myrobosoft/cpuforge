/*
 * challenges.js — CTF-style security challenges that run on the player's own kind of CPU (Classic-8).
 * No DOM. Everything happens inside the simulator: nothing here touches a real system.
 * attack  = read / probe a program and find the input that breaks it
 * defend  = patch a vulnerable program so the attack stops working
 */
(function (root, factory) {
  var api = factory(typeof module === 'object' && module.exports ? require('./cpu.js') : root.CPU);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Challenges = api;
})(typeof self !== 'undefined' ? self : this, function (CPU) {
  'use strict';
  var MAX_CYCLES = 5000;
  function cfg() { return CPU.normalize(CPU.PRESETS.classic8); }

  var SRC = {};
  SRC.X1 = [
    '  IN R0              ; a',
    '  IN R1              ; b',
    '  IN R2              ; c',
    '  MOV R3, R0',
    '  ADD R3, R1         ; a + b',
    '  CMPI R3, 100',
    '  JNZ bad',
    '  MOV R4, R1',
    '  XOR R4, R2         ; b xor c',
    '  CMPI R4, 90',
    '  JNZ bad',
    '  CMPI R2, 7',
    '  JNZ bad',
    '  LDI R5, 1          ; access granted',
    '  OUT R5',
    '  HLT',
    'bad:',
    '  LDI R5, 0          ; access denied',
    '  OUT R5',
    '  HLT', ''].join('\n');
  SRC.X2 = [
    '  .data 0, 104, 123, 126   ; the encrypted message (3 bytes)',
    '  IN R0                    ; the key',
    '  LDI R1, 0',
    'loop:',
    '  LDX R2, [R1]',
    '  XOR R2, R0               ; decrypt = encrypt',
    '  OUT R2',
    '  INC R1',
    '  CMPI R1, 3',
    '  JNZ loop',
    '  HLT', ''].join('\n');
  SRC.X3 = [
    '  .data 0, 4, 7, 2         ; the secret PIN',
    '  LDI R1, 0',
    'next:',
    '  IN R2                    ; one guessed digit',
    '  LDX R3, [R1]',
    '  CMP R2, R3',
    '  JNZ bad                  ; stop at the first wrong digit',
    '  INC R1',
    '  CMPI R1, 3',
    '  JNZ next',
    '  LDI R4, 1',
    '  OUT R4',
    '  HLT',
    'bad:',
    '  LDI R4, 0',
    '  OUT R4',
    '  HLT', ''].join('\n');
  SRC.X4 = [
    '  .data 4, 0         ; RAM[4] = admin flag (0 = normal user)',
    '  IN R0              ; how many words to copy',
    '  LDI R1, 0          ; i',
    'copy:',
    '  CMP R1, R0',
    '  JZ done',
    '  IN R2',
    '  STX [R1], R2       ; buffer[i] = word   (the buffer is RAM[0..3])',
    '  INC R1',
    '  JMP copy',
    'done:',
    '  LD R3, [4]         ; admin flag',
    '  CMPI R3, 0',
    '  JZ user',
    '  LDI R4, 42         ; the secret',
    '  OUT R4',
    '  HLT',
    'user:',
    '  LDI R4, 0',
    '  OUT R4',
    '  HLT', ''].join('\n');

  // Reference fixes (the tests run these; the game can reveal them after a confirmation)
  var FIX = {};
  FIX.X5 = [
    '  .data 0, 4, 7, 2',
    '  LDI R1, 0',
    '  LDI R5, 0          ; collects every difference',
    'next:',
    '  IN R2',
    '  LDX R3, [R1]',
    '  XOR R2, R3         ; 0 when the digit is right',
    '  OR R5, R2',
    '  INC R1',
    '  CMPI R1, 3',
    '  JNZ next           ; always 3 rounds, right or wrong',
    '  CMPI R5, 0',
    '  JZ good',
    '  LDI R4, 0',
    '  JMP end',
    'good:',
    '  LDI R4, 1',
    '  NOP                ; both paths must take the same time',
    'end:',
    '  OUT R4',
    '  HLT', ''].join('\n');
  FIX.X6 = SRC.X4.replace('  IN R0              ; how many words to copy\n',
    '  IN R0              ; how many words to copy\n  CMPI R0, 5\n  JC ok              ; fewer than 5: fine\n  LDI R0, 4          ; clamp to the buffer size\nok:\n');

  var PIN = [[4, 7, 2], [0, 0, 0], [4, 0, 0], [4, 7, 0], [9, 7, 2], [4, 7, 9]];
  var L2 = function (en, fa) { return { en: en, fa: fa }; };

  var LIST = [
    { id: 'X1', kind: 'attack', flag: 'FLAG{read-the-code}', showSource: true, source: SRC.X1, expectOut: [1], nIn: 3, solution: [7, 93, 7],
      title: L2('Crackme: find the password', 'کرک‌می: رمز را پیدا کن'),
      brief: L2('The program asks for three numbers a, b, c and prints 1 if they are the secret combination. Read the assembly and work out the numbers (decimal, comma separated). You can test guesses with Run.',
        'برنامه سه عدد a و b و c می‌گیرد و اگر ترکیب درست بود ۱ چاپ می‌کند. اسمبلی را بخوان و اعداد را به دست بیاور (ده‌دهی، با ویرگول جدا). با «اجرا» حدس‌هایت را امتحان کن.'),
      hint: [L2('Three conditions must all hold: a+b = 100, b xor c = 90, c = 7. Start from c.', 'سه شرط باید با هم برقرار باشد: a+b = ۱۰۰، b xor c = ۹۰، c = ۷. از c شروع کن.'),
        L2('XOR undoes itself: b = 90 xor 7. Then a = 100 − b.', 'XOR خودش را خنثی می‌کند: b = ۹۰ xor ۷. بعد a = ۱۰۰ − b.')],
      lesson: { p: L2(['<b>Reverse engineering</b> means working out what a program does without being told. With assembly you can do it by hand: every CMPI/JNZ pair is one <i>condition</i>, and the secret is the input that satisfies all of them.', 'Real crackmes are the same idea with thousands of instructions, which is why people use tools to read them. Here the whole logic fits on one screen.'],
        ['<b>مهندسی معکوس</b> یعنی فهمیدن کار یک برنامه بدون اینکه کسی بگوید. در اسمبلی می‌شود با دست انجامش داد: هر جفت CMPI/JNZ یک <i>شرط</i> است و رمز ورودی‌ای است که همهٔ شرط‌ها را برقرار کند.', 'کرک‌می‌های واقعی همین ایده با هزاران دستورند و برای همین از ابزار برای خواندنشان استفاده می‌کنند. اینجا همهٔ منطق در یک صفحه جا می‌شود.']),
        key: L2('A check is just a condition on the input: solve the conditions.', 'هر بررسی فقط یک شرط روی ورودی است: شرط‌ها را حل کن.') } },
    { id: 'X2', kind: 'attack', flag: 'FLAG{xor-is-reversible}', showSource: true, source: SRC.X2, expectOut: [67, 80, 85], nIn: 1, solution: [43],
      title: L2('XOR cipher: find the key', 'رمز XOR: کلید را پیدا کن'),
      brief: L2('The program decrypts three secret bytes with the key you type (one number). The real message starts with the letter C, whose ASCII code is 67, then P (80) and U (85). Find the key that makes the output 67, 80, 85.',
        'برنامه سه بایت رمزشده را با کلیدی که می‌دهی (یک عدد) رمزگشایی می‌کند. پیام واقعی با حرف C شروع می‌شود (کد ASCII آن ۶۷ است)، بعد P (۸۰) و U (۸۵). کلیدی را پیدا کن که خروجی ۶۷، ۸۰، ۸۵ شود.'),
      hint: [L2('The first encrypted byte is 104 and its plaintext should be 67. What key turns 104 into 67 with XOR?', 'اولین بایت رمزشده ۱۰۴ است و متن اصلی باید ۶۷ شود. چه کلیدی با XOR ۱۰۴ را ۶۷ می‌کند؟'),
        L2('key = 104 xor 67. Check the other two bytes with Run.', 'کلید = ۱۰۴ xor ۶۷. دو بایت دیگر را با «اجرا» بررسی کن.')],
      lesson: { p: L2(['XOR with the same key twice gives back the original: (m xor k) xor k = m. So the same operation encrypts and decrypts.', 'If you know even <i>one</i> plaintext byte (a <b>known-plaintext attack</b>) you get the key: k = cipher xor plain. That is why a single repeating byte is a very weak key.'],
        ['XOR با همان کلید دو بار، اصل را برمی‌گرداند: (m xor k) xor k = m. پس همان عمل هم رمز می‌کند و هم رمزگشایی.', 'اگر حتی <i>یک</i> بایت از متن اصلی را بدانی (<b>حملهٔ متن‌معلوم</b>) کلید را داری: k = رمزشده xor اصلی. برای همین یک کلید بایتیِ تکراری خیلی ضعیف است.']),
        key: L2('k = cipher xor plain, so a short repeating key protects nothing.', 'k = رمزشده xor اصلی؛ پس کلید کوتاه تکراری چیزی را محافظت نمی‌کند.') } },
    { id: 'X3', kind: 'attack', flag: 'FLAG{time-tells-secrets}', showSource: false, source: null, expectOut: [1], nIn: 3, solution: [4, 7, 2], leak: true,
      title: L2('Timing attack: crack the PIN', 'حملهٔ زمانی: پین را بشکن'),
      brief: L2('A black box checks a 3-digit PIN (each digit 0–9) and only prints 1 or 0. You cannot see its code, but Run also shows how many clock cycles it took. Find the PIN with far fewer than 1000 guesses.',
        'یک جعبه‌سیاه پین ۳ رقمی (هر رقم ۰ تا ۹) را بررسی می‌کند و فقط ۱ یا ۰ چاپ می‌کند. کدش را نمی‌بینی ولی «اجرا» تعداد سیکل کلاک را هم نشان می‌دهد. پین را با خیلی کمتر از ۱۰۰۰ حدس پیدا کن.'),
      hint: [L2('Try 0,0,0 then 1,0,0 then 2,0,0 … Compare the cycles. Which first digit makes it slower?', 'اول ۰،۰،۰ بعد ۱،۰،۰ بعد ۲،۰،۰ … سیکل‌ها را مقایسه کن. کدام رقم اول آن را کندتر می‌کند؟'),
        L2('A slower run means one more digit was right. Fix the first digit, then do the same for the second, then the third. At most 30 guesses.', 'اجرای کندتر یعنی یک رقم بیشتر درست بوده. رقم اول را ثابت کن، همین کار را برای دوم و سوم تکرار کن. حداکثر ۳۰ حدس.')],
      lesson: { p: L2(['A <b>side channel</b> leaks information through something other than the answer: here, time. The checker stops at the first wrong digit, so a longer run means a longer correct prefix.', 'That turns 10×10×10 = 1000 guesses into 10+10+10 = 30. Real systems have leaked keys this way. The fix is to do the <i>same work</i> whether the guess is right or wrong (next challenge).'],
        ['<b>کانال جانبی</b> یعنی افشای اطلاعات از راهی غیر از جواب: اینجا زمان. بررسی‌کننده در اولین رقم غلط می‌ایستد، پس اجرای طولانی‌تر یعنی پیشوند درست بلندتر.', 'این کار ۱۰×۱۰×۱۰ = ۱۰۰۰ حدس را به ۱۰+۱۰+۱۰ = ۳۰ می‌رساند. سامانه‌های واقعی با همین راه کلید لو داده‌اند. درمان: چه حدس درست باشد چه غلط <i>همان‌قدر کار</i> انجام بده (چالش بعدی).']),
        key: L2('If run time depends on the secret, time is a way to read it.', 'اگر زمان اجرا به رمز وابسته باشد، زمان راهی برای خواندن رمز است.') } },
    { id: 'X4', kind: 'attack', flag: 'FLAG{mind-the-buffer}', showSource: true, source: SRC.X4, expectOut: [42], nIn: 0, solution: [5, 1, 1, 1, 1, 1],
      title: L2('Buffer overflow: become admin', 'سرریز بافر: ادمین شو'),
      brief: L2('The program copies the words you send into a 4-word buffer (RAM 0–3). Input = first the count, then that many words, e.g. 2, 7, 8. Make it print the secret 42. You never get to set the admin flag directly.',
        'برنامه کلماتی که می‌فرستی را در بافری ۴ کلمه‌ای (RAM خانهٔ ۰ تا ۳) کپی می‌کند. ورودی = اول تعداد، بعد همان‌قدر کلمه، مثلاً ۲، ۷، ۸. کاری کن که راز ۴۲ را چاپ کند. مستقیم نمی‌توانی پرچم ادمین را تنظیم کنی.'),
      hint: [L2('Look at where the admin flag lives (RAM 4) and where the buffer ends (RAM 3). The code never checks the count.', 'ببین پرچم ادمین کجاست (RAM خانهٔ ۴) و بافر کجا تمام می‌شود (خانهٔ ۳). کد هیچ‌جا تعداد را بررسی نمی‌کند.'),
        L2('Send a count of 5 with five non-zero words. The fifth lands on RAM[4].', 'تعداد ۵ را با پنج کلمهٔ غیر صفر بفرست. کلمهٔ پنجم روی RAM[4] می‌نشیند.')],
      lesson: { p: L2(['A <b>buffer overflow</b> happens when code writes more data than the space reserved for it, spilling into the neighbouring memory. Here the neighbour is a permission flag.', 'The bug is one missing check: <code>count &lt;= 4</code>. Memory-safe languages and bounds checks exist to stop exactly this. Next challenge: you patch it.'],
        ['<b>سرریز بافر</b> وقتی رخ می‌دهد که کد بیشتر از جای رزروشده داده بنویسد و به حافظهٔ همسایه سرریز کند. اینجا همسایه یک پرچم دسترسی است.', 'اشکال فقط یک بررسی جاافتاده است: <code>count &lt;= 4</code>. زبان‌های حافظه‌امن و بررسی مرز برای جلوگیری از همین ساخته شده‌اند. چالش بعد: خودت وصله‌اش می‌کنی.']),
        key: L2('Always check lengths before copying into a fixed buffer.', 'پیش از کپی در بافر ثابت، همیشه طول را بررسی کن.') } },
    { id: 'X5', kind: 'defend', flag: 'FLAG{constant-time}', source: SRC.X3, equalCycles: true, solution: FIX.X5,
      tests: PIN.map(function (p, i) { return { input: p, expectOut: [i === 0 ? 1 : 0] }; }),
      title: L2('Defence: make the checker constant-time', 'دفاع: بررسی‌کننده را هم‌زمان کن'),
      brief: L2('Here is the PIN checker from the timing attack. Edit it so it still prints the right answer but takes exactly the same number of cycles for every guess, right or wrong. Hint: do not branch on each digit.',
        'این همان بررسی‌کنندهٔ پین از حملهٔ زمانی است. ویرایشش کن تا جواب درست را چاپ کند ولی برای هر حدس، درست یا غلط، دقیقاً همان تعداد سیکل طول بکشد. نکته: روی هر رقم پرش نکن.'),
      hint: [L2('Always read all three digits. Collect the differences (XOR) into one register with OR instead of jumping out early.', 'همیشه هر سه رقم را بخوان. به‌جای خروج زودهنگام، تفاوت‌ها (XOR) را با OR در یک رجیستر جمع کن.'),
        L2('After the loop, one branch decides 1 or 0. Make both paths the same length (pad one with NOP).', 'بعد از حلقه، یک پرش ۱ یا ۰ را تعیین می‌کند. هر دو مسیر را هم‌طول کن (یکی را با NOP پر کن).')],
      lesson: { p: L2(['<b>Constant-time</b> code does the same operations whatever the secret is. No early exit, no branch whose length depends on secret data.', 'In this simulator every instruction has a fixed cost, so "same number of instructions on every path" means "same time". Real CPUs have caches and more, which makes this much harder.'],
        ['کد <b>زمان‌ثابت</b> هر رمزی باشد همان عمل‌ها را انجام می‌دهد: بدون خروج زودهنگام و بدون پرشی که طولش به داده‌ٔ محرمانه بستگی دارد.', 'در این شبیه‌ساز هر دستور هزینهٔ ثابت دارد، پس «در هر مسیر همان تعداد دستور» یعنی «همان زمان». CPUهای واقعی کش و چیزهای دیگر دارند و این کار را خیلی سخت‌تر می‌کند.']),
        key: L2('Same work on every path: no secret-dependent branching.', 'در هر مسیر همان کار: بدون پرش وابسته به رمز.') } },
    { id: 'X6', kind: 'defend', flag: 'FLAG{bounds-checked}', source: SRC.X4, solution: FIX.X6,
      tests: [
        { input: [5, 1, 1, 1, 1, 1], expectOut: [0], expectMem: { 4: [0] } },
        { input: [9, 5, 5, 5, 5, 5, 5, 5, 5, 5], expectOut: [0], expectMem: { 4: [0] } },
        { input: [3, 9, 8, 7], expectOut: [0], expectMem: { 0: [9, 8, 7, 0, 0] } },
        { input: [4, 1, 2, 3, 4], expectOut: [0], expectMem: { 0: [1, 2, 3, 4, 0] } }
      ],
      title: L2('Defence: patch the buffer overflow', 'دفاع: سرریز بافر را وصله کن'),
      brief: L2('Fix the program from the overflow challenge so no input can change the admin flag (RAM 4), while normal inputs of up to 4 words still fill the buffer correctly.',
        'برنامهٔ چالش سرریز را اصلاح کن تا هیچ ورودی‌ای نتواند پرچم ادمین (RAM خانهٔ ۴) را عوض کند، ولی ورودی‌های عادی تا ۴ کلمه همچنان بافر را درست پر کنند.'),
      hint: [L2('Right after reading the count, compare it with 5. If it is too big, do something safe.', 'درست بعد از خواندن تعداد، آن را با ۵ مقایسه کن. اگر بزرگ بود کاری امن بکن.'),
        L2('CMPI R0, 5 then JC ok (carry = smaller). Otherwise LDI R0, 4 to copy only 4 words.', 'CMPI R0, 5 و بعد JC ok (کری = کوچک‌تر). وگرنه LDI R0, 4 تا فقط ۴ کلمه کپی شود.')],
      lesson: { p: L2(['A <b>bounds check</b> compares an index or length with the size of the space before using it. Clamping (use at most 4) or rejecting (stop) are both fine as long as the neighbour memory is never touched.', 'Every patch deserves a test for the <i>attack input</i> and for the <i>normal inputs</i>: a fix that breaks normal use is not a fix.'],
        ['<b>بررسی مرز</b> یعنی پیش از استفاده، اندیس یا طول را با اندازهٔ فضا مقایسه کنی. محدودکردن (حداکثر ۴) یا ردکردن (توقف) هر دو خوب‌اند به شرطی که حافظهٔ همسایه هرگز لمس نشود.', 'هر وصله باید هم با <i>ورودی حمله</i> و هم با <i>ورودی‌های عادی</i> آزموده شود: وصله‌ای که کار عادی را خراب کند وصله نیست.']),
        key: L2('Check the length, then copy; test both the attack and normal use.', 'اول طول را بررسی کن، بعد کپی؛ هم حمله را بیازمای هم استفادهٔ عادی را.') } }
  ];

  function runOnce(source, input, memInit) {
    var c = cfg(), r = CPU.runProgram(c, source, { input: input, mem: memInit }, MAX_CYCLES);
    if (!r.ok) return { ok: false, errors: r.asm.errors };
    var m = r.machine;
    return { ok: true, reason: r.result.reason, error: m.error, out: m.out.map(function (o) { return o.v; }), cycles: m.cycles, mem: m.mem.slice(0, 16), instrs: m.instrs };
  }

  // attack: run the vulnerable program on the player's input
  function probe(ch, input) {
    var res = runOnce(ch.source || SRC.X3, input);
    if (!res.ok) return res;
    res.pass = res.reason === 'halt' && res.out.length === ch.expectOut.length && res.out.every(function (v, i) { return v === ch.expectOut[i]; });
    return res;
  }

  // defend: judge the player's patched source
  function judgeDefend(ch, source) {
    var out = { ok: false, stage: 'run', errors: [], tests: [], cyclesEqual: null };
    var tests = ch.tests.map(function (t) {
      var r = runOnce(source, t.input);
      if (!r.ok) { out.stage = 'asm'; out.errors = r.errors; return null; }
      var pass = r.reason === 'halt' && r.out.length === t.expectOut.length && r.out.every(function (v, i) { return v === t.expectOut[i]; });
      if (pass && t.expectMem) {
        for (var a in t.expectMem) {
          var want = t.expectMem[a], base = +a;
          for (var i = 0; i < want.length; i++) if (r.mem[base + i] !== want[i]) pass = false;
        }
      }
      return { input: t.input, expectOut: t.expectOut, out: r.out, cycles: r.cycles, pass: pass, reason: r.reason, error: r.error };
    });
    if (out.stage === 'asm') return out;
    out.tests = tests;
    var allPass = tests.every(function (t) { return t.pass; });
    if (ch.equalCycles) {
      out.cyclesEqual = tests.every(function (t) { return t.cycles === tests[0].cycles; });
    }
    out.ok = allPass && (ch.equalCycles ? out.cyclesEqual : true);
    return out;
  }

  return { LIST: LIST, SRC: SRC, FIX: FIX, probe: probe, judgeDefend: judgeDefend, runOnce: runOnce, cfg: cfg };
});
