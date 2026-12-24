/*
 * missions.js — mission definitions (EN/FA) and the automatic checkers.
 *
 * Logic missions (Era 1 & 2): the board comes pre-wired with locked, named
 * IN / OUT / CLK nodes. The checker tests every input combination (or a
 * scripted clock sequence) and counts transistors.
 *
 * CPU missions: the player's own CPU + assembly program is run against
 * deterministic test cases (inputs, initial RAM, expected output / RAM).
 */
(function (root, factory) {
  var api = factory(
    typeof require === 'function' && typeof module === 'object' ? require('./logic.js') : root.Logic,
    typeof require === 'function' && typeof module === 'object' ? require('./cpu.js') : root.CPU
  );
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Missions = api;
})(typeof self !== 'undefined' ? self : this, function (Logic, CPU) {
  'use strict';

  function B(p, v) { var o = {}; for (var k = 0; k < 4; k++) o[p + k] = (v >> k) & 1; return o; }
  var PAR_B1 = 168, PAR_B2 = 160, PAR_B3 = 152, PAR_B4 = 424, PAR_B5 = 254, PAR_B6 = 570;
  var COMB = ['NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
  var SEQ = COMB.concat(['DFF']);

  // ---------------------------------------------------------------- logic missions
  var LOGIC = [
    {
      id: 'T0', era: 1, kind: 'comb', tutorial: true, inputs: ['A'], outputs: ['Y'], allowed: ['NOT'], par: 2,
      fn: function (i) { return [i[0] ^ 1]; },
      title: { en: 'Tutorial: your first circuit', fa: 'آموزش: اولین مدار تو' },
      brief: {
        en: 'Make the lamp Y do the OPPOSITE of switch A (lamp on when the switch is off). One NOT gate does it. Follow the checklist below: each step ticks itself when you get it right.',
        fa: 'لامپ Y را طوری کن که برعکس کلید A رفتار کند (کلید خاموش ← لامپ روشن). یک گیت NOT کافی است. چک‌لیست زیر را دنبال کن: هر قدم که درست انجام شود خودش تیک می‌خورد.'
      }
    },
    {
      id: 'L1', era: 1, kind: 'comb', inputs: ['A', 'B'], outputs: ['Y'], allowed: COMB, par: 6,
      fn: function (i) { return [i[0] & i[1]]; },
      title: { en: 'Both switches', fa: 'هر دو کلید' },
      brief: {
        en: 'Lamp Y must light only when BOTH switches A and B are on. Drop an AND gate, then drag from an output dot (right side) to an input dot (left side) to wire it.',
        fa: 'لامپ Y فقط وقتی روشن شود که هر دو کلید A و B روشن باشند. یک گیت AND بگذار و از نقطهٔ خروجی (سمت راست) به نقطهٔ ورودی (سمت چپ) بکش تا سیم‌کشی شود.'
      }
    },
    {
      id: 'L1b', era: 1, kind: 'comb', inputs: ['A'], outputs: ['Y'], allowed: ['NAND'], par: 4,
      fn: function (i) { return [i[0] ^ 1]; },
      title: { en: 'Warm-up: NOT from NAND', fa: 'گرم‌کن: NOT فقط با NAND' },
      brief: {
        en: 'Only NAND gates are allowed from here on. Make Y the opposite of A using NAND alone. Hint: what happens if both inputs of a NAND carry the same signal?',
        fa: 'از اینجا به بعد فقط گیت NAND مجاز است. با NAND تنها کاری کن که Y برعکس A باشد. راهنمایی: اگر هر دو ورودی یک NAND یک سیگنال را بگیرند چه می‌شود؟'
      }
    },
    {
      id: 'L1c', era: 1, kind: 'comb', inputs: ['A', 'B'], outputs: ['Y'], allowed: ['NAND'], par: 8,
      fn: function (i) { return [i[0] & i[1]]; },
      title: { en: 'AND from NAND only', fa: 'AND فقط با NAND' },
      brief: {
        en: 'Make Y = A AND B using only NAND gates. Hint: NAND is AND followed by NOT. You already know how to make a NOT from a NAND.',
        fa: 'فقط با گیت NAND کاری کن که Y = A AND B شود. راهنمایی: NAND یعنی AND و بعد NOT. ساختن NOT از NAND را از قبل بلدی.'
      }
    },
    {
      id: 'L1d', era: 1, kind: 'comb', inputs: ['A', 'B'], outputs: ['Y'], allowed: ['NAND'], par: 12,
      fn: function (i) { return [i[0] | i[1]]; },
      title: { en: 'OR from NAND only', fa: 'OR فقط با NAND' },
      brief: {
        en: 'Make Y = A OR B using only NAND gates. Hint: “A or B” is the same as “not (not A and not B)”. Three NANDs are enough.',
        fa: 'فقط با گیت NAND کاری کن که Y = A OR B شود. راهنمایی: «A یا B» یعنی «نه (نه‌A و نه‌B)». سه NAND کافی است.'
      }
    },
    {
      id: 'L2', era: 1, kind: 'comb', inputs: ['A', 'B'], outputs: ['Y'], allowed: ['NAND'], par: 16,
      fn: function (i) { return [i[0] ^ i[1]]; },
      title: { en: 'XOR from NAND only', fa: 'XOR فقط با NAND' },
      brief: {
        en: 'Y is 1 when A and B differ. You may only use NAND gates — NAND is “universal”: every other gate, and so every circuit, can be built from it. Hint: four NANDs are enough.',
        fa: 'Y وقتی ۱ است که A و B متفاوت باشند. فقط گیت NAND مجاز است؛ NAND «جامع» است، یعنی هر گیت دیگری و در نتیجه هر مداری را می‌شود فقط با آن ساخت. راهنمایی: چهار NAND کافی است.'
      }
    },
    {
      id: 'L2b', era: 1, kind: 'comb', optional: true, after: 'L2', inputs: ['A', 'B'], outputs: ['Y'], allowed: ['NAND'], par: 20,
      fn: function (i) { return [i[0] === i[1] ? 1 : 0]; },
      title: { en: 'Same or different? (XNOR from NAND)', fa: 'یکسان یا متفاوت؟ (XNOR فقط با NAND)' },
      brief: {
        en: 'Make Y = 1 exactly when A and B are the SAME (00 or 11): an equality detector, XNOR. Only NAND gates again. Hint: build XOR as in L2, then flip it.',
        fa: 'کاری کن Y فقط وقتی ۱ باشد که A و B «یکسان» باشند (۰۰ یا ۱۱): آشکارساز برابری، یعنی XNOR. دوباره فقط NAND. راهنمایی: XOR را مثل L2 بساز و بعد وارونه‌اش کن.'
      }
    },
    {
      id: 'L3', era: 1, kind: 'comb', inputs: ['A', 'B'], outputs: ['S', 'C'], allowed: COMB, par: 18,
      fn: function (i) { return [i[0] ^ i[1], i[0] & i[1]]; },
      title: { en: 'Half adder', fa: 'نیم‌جمع‌کننده' },
      brief: {
        en: 'Add two 1-bit numbers. S is the sum bit, C is the carry (1+1 = 10 in binary).',
        fa: 'دو عدد ۱ بیتی را جمع کن. S بیت حاصل‌جمع و C رقم نقلی است (۱+۱ در دودویی می‌شود ۱۰).'
      }
    },
    {
      id: 'L3b', era: 1, kind: 'comb', optional: true, after: 'L3', inputs: ['A', 'B'], outputs: ['D', 'Bo'], allowed: COMB, par: 20,
      fn: function (i) { return [i[0] ^ i[1], (i[0] ^ 1) & i[1]]; },
      title: { en: 'Half subtractor', fa: 'نیم‌تفریق‌کننده' },
      brief: {
        en: 'Subtract B from A (one bit each). D is the difference bit and Bo (borrow) is 1 when you must borrow: A = 0 and B = 1.',
        fa: 'B را از A کم کن (هرکدام یک بیت). D بیت تفاضل است و Bo (قرض) وقتی ۱ است که باید قرض بگیری: A=۰ و B=۱.'
      }
    },
    {
      id: 'L4', era: 1, kind: 'comb', inputs: ['A', 'B', 'Cin'], outputs: ['S', 'Cout'], allowed: COMB, par: 42,
      fn: function (i) { var t = i[0] + i[1] + i[2]; return [t & 1, t >> 1]; },
      title: { en: 'Full adder', fa: 'تمام‌جمع‌کننده' },
      brief: {
        en: 'Add A + B + Cin. This is the building block of every ALU: chain eight of them and you can add 8-bit numbers.',
        fa: 'A + B + Cin را جمع کن. این بلوک سازندهٔ هر ALU است: هشت‌تا را زنجیر کنی، جمع ۸ بیتی داری.'
      }
    },
    {
      id: 'L5', era: 1, kind: 'comb', inputs: ['A', 'B', 'S'], outputs: ['Y'], allowed: COMB, par: 20,
      fn: function (i) { return [i[2] ? i[1] : i[0]]; },
      title: { en: '2-to-1 multiplexer', fa: 'مولتی‌پلکسر ۲ به ۱' },
      brief: {
        en: 'A selector switch: when S = 0 the output Y copies A, when S = 1 it copies B. Muxes route data inside every CPU.',
        fa: 'کلید انتخاب‌گر: وقتی S=0 خروجی Y همان A است و وقتی S=1 همان B. مولتی‌پلکسر در هر CPU مسیر داده را تعیین می‌کند.'
      }
    },
    {
      id: 'L5b', era: 1, kind: 'comb', optional: true, after: 'L5', inputs: ['A', 'S'], outputs: ['Y0', 'Y1'], allowed: COMB, par: 14,
      fn: function (i) { return [i[0] & (i[1] ^ 1), i[0] & i[1]]; },
      title: { en: 'Demultiplexer (one in, two out)', fa: 'دی‌مولتی‌پلکسر (یک ورودی، دو خروجی)' },
      brief: {
        en: 'A demultiplexer sends one signal to one of two places. Y0 = A when S = 0, Y1 = A when S = 1, and the other output stays 0.',
        fa: 'دی‌مولتی‌پلکسر یک سیگنال را به یکی از دو جا می‌فرستد. وقتی S=۰ است Y0 برابر A می‌شود و وقتی S=۱ است Y1 برابر A می‌شود؛ خروجی دیگر ۰ می‌ماند.'
      }
    },
    {
      id: 'L6', era: 1, kind: 'comb', inputs: ['A1', 'A0'], outputs: ['Y0', 'Y1', 'Y2', 'Y3'], allowed: COMB, par: 26,
      fn: function (i) { var k = i[0] * 2 + i[1]; return [k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0, k === 3 ? 1 : 0]; },
      title: { en: '2-to-4 decoder', fa: 'دیکودر ۲ به ۴' },
      brief: {
        en: 'Turn the 2-bit number A1A0 into four lines where exactly one is on: Y0 for 00, Y1 for 01, Y2 for 10, Y3 for 11. This is how a control unit decodes an opcode.',
        fa: 'عدد دوبیتی A1A0 را به چهار خط تبدیل کن که دقیقاً یکی روشن است: Y0 برای ۰۰، Y1 برای ۰۱، Y2 برای ۱۰، Y3 برای ۱۱. واحد کنترل همین‌طور اپکد را رمزگشایی می‌کند.'
      }
    },
    {
      id: 'L7', era: 1, kind: 'comb', inputs: ['A', 'B', 'C'], outputs: ['Y'], allowed: COMB, par: 24,
      fn: function (i) { return [(i[0] + i[1] + i[2]) >= 2 ? 1 : 0]; },
      title: { en: 'Majority vote', fa: 'رأی اکثریت' },
      brief: {
        en: 'Y is on when at least two of the three switches are on.',
        fa: 'Y وقتی روشن است که حداقل دو تا از سه کلید روشن باشند.'
      }
    },
    {
      id: 'L7b', era: 1, kind: 'comb', optional: true, after: 'L7', inputs: ['D3', 'D2', 'D1', 'D0'], outputs: ['Y'], allowed: COMB, par: 12,
      fn: function (i) { return [(i[0] * 8 + i[1] * 4 + i[2] * 2 + i[3]) >= 10 ? 1 : 0]; },
      title: { en: 'Is it a decimal digit? (10 or more)', fa: 'رقم ده‌دهی است؟ (۱۰ یا بیشتر)' },
      brief: {
        en: 'Four bits count to 15, but a decimal digit only goes to 9. Make Y = 1 when the number D3D2D1D0 is 10 or more (not a valid digit). Hint: you do not need all four inputs.',
        fa: 'چهار بیت تا ۱۵ می‌شمارد ولی رقم ده‌دهی فقط تا ۹. کاری کن Y وقتی ۱ شود که عدد D3D2D1D0 برابر ۱۰ یا بیشتر باشد (رقم نامعتبر). راهنمایی: به هر چهار ورودی نیاز نداری.'
      }
    },
    {
      id: 'L7c', era: 1, kind: 'comb', optional: true, after: 'L7', inputs: ['I3', 'I2', 'I1', 'I0'], outputs: ['Y1', 'Y0', 'V'], allowed: COMB, par: 32,
      fn: function (i) { return i[0] ? [1, 1, 1] : i[1] ? [1, 0, 1] : i[2] ? [0, 1, 1] : i[3] ? [0, 0, 1] : [0, 0, 0]; },
      title: { en: 'Priority encoder (highest wins)', fa: 'رمزگذار اولویت (بالاترین برنده است)' },
      brief: {
        en: 'Several buttons may be pressed together. Report the HIGHEST one as a 2-bit number Y1Y0, and set V = 1 when any button is pressed (otherwise Y = 00 and V = 0). Example: I2 and I0 pressed gives Y = 10.',
        fa: 'ممکن است چند دکمه با هم فشرده شوند. «بالاترین» را به‌صورت عدد دوبیتی Y1Y0 گزارش بده و V را ۱ کن وقتی هر دکمه‌ای فشرده است (وگرنه Y=۰۰ و V=۰). مثال: فشردن I2 و I0 می‌شود Y=۱۰.'
      }
    },
    {
      id: 'L7d', era: 1, kind: 'comb', inputs: ['A1', 'A0', 'B1', 'B0'], outputs: ['EQ'], allowed: COMB, par: 30,
      fn: function (i) { return [(i[0] === i[2] && i[1] === i[3]) ? 1 : 0]; },
      title: { en: 'Are the two numbers equal?', fa: 'دو عدد برابرند؟' },
      brief: {
        en: 'EQ is 1 when the 2-bit number A1A0 equals B1B0. Hint: two bits are equal when they are the same, and the whole numbers are equal when both bit pairs match. This is the first half of the comparator that comes next.',
        fa: 'EQ وقتی ۱ است که عدد ۲ بیتی A1A0 با B1B0 برابر باشد. راهنمایی: دو بیت وقتی برابرند که یکسان باشند و دو عدد وقتی برابرند که هر دو جفت بیت یکسان باشند. این نیمهٔ اول مقایسه‌گر مرحلهٔ بعد است.'
      }
    },
    {
      id: 'L8', era: 1, kind: 'comb', inputs: ['A1', 'A0', 'B1', 'B0'], outputs: ['GT', 'EQ', 'LT'], allowed: COMB, par: 80,
      fn: function (i) {
        var a = i[0] * 2 + i[1], b = i[2] * 2 + i[3];
        return [a > b ? 1 : 0, a === b ? 1 : 0, a < b ? 1 : 0];
      },
      title: { en: '2-bit comparator', fa: 'مقایسه‌گر ۲ بیتی' },
      brief: {
        en: 'Compare the number A1A0 with B1B0: GT when A > B, EQ when equal, LT when A < B. Exactly one lamp is on.',
        fa: 'عدد A1A0 را با B1B0 مقایسه کن: GT اگر A>B، EQ اگر برابر، LT اگر A<B. همیشه دقیقاً یک لامپ روشن است.'
      }
    },
    {
      id: 'L9', era: 1, kind: 'comb', inputs: ['A', 'B', 'C', 'D'], outputs: ['P'], allowed: COMB, par: 36,
      fn: function (i) { return [i[0] ^ i[1] ^ i[2] ^ i[3]]; },
      title: { en: '4-bit parity', fa: 'توازن ۴ بیتی' },
      brief: {
        en: 'P is 1 when an odd number of inputs are on. (Used for error detection in memories and links.)',
        fa: 'P وقتی ۱ است که تعداد ورودی‌های روشن فرد باشد. (برای تشخیص خطا در حافظه و ارتباطات.)'
      }
    },
    // ---- Era 2: memory and sequential logic
    {
      id: 'L9b', era: 1, kind: 'comb', optional: true, after: 'L9', inputs: ['G2', 'G1', 'G0'], outputs: ['B2', 'B1', 'B0'], allowed: COMB, par: 24,
      fn: function (i) { var b1 = i[0] ^ i[1]; return [i[0], b1, b1 ^ i[2]]; },
      title: { en: 'Gray code to binary', fa: 'کد گری به دودویی' },
      brief: {
        en: 'Gray code changes only one bit between neighbouring numbers, so sensors never read garbage between steps. Convert a 3-bit Gray code G2G1G0 to ordinary binary B2B1B0. Hint: the top bit stays the same; each other bit is the previous binary bit XOR the Gray bit.',
        fa: 'کد گری بین دو عدد کنار هم فقط یک بیت عوض می‌شود، پس حسگرها میان گام‌ها مقدار اشتباه نمی‌خوانند. کد گری ۳ بیتی G2G1G0 را به دودویی B2B1B0 تبدیل کن. راهنمایی: بیت بالا همان می‌ماند؛ هر بیت دیگر برابر است با بیت دودویی قبلی XOR بیت گری.'
      }
    },
    {
      id: 'S1', era: 2, kind: 'seq', clock: false, inputs: ['S', 'R'], outputs: ['Q'], allowed: ['NOR', 'NAND', 'NOT', 'AND', 'OR'], par: 8,
      steps: [
        { set: { S: 1, R: 0 }, expect: { Q: 1 } },
        { set: { S: 0, R: 0 }, expect: { Q: 1 } },
        { set: { S: 0, R: 1 }, expect: { Q: 0 } },
        { set: { S: 0, R: 0 }, expect: { Q: 0 } },
        { set: { S: 1, R: 0 }, expect: { Q: 1 } },
        { set: { S: 0, R: 0 }, expect: { Q: 1 } }
      ],
      title: { en: 'SR latch (1 bit of memory)', fa: 'لچ SR (یک بیت حافظه)' },
      brief: {
        en: 'Build memory out of gates! S (set) makes Q = 1, R (reset) makes Q = 0, and when both are 0 Q must REMEMBER its value. Two NOR gates feeding each other is enough — wiring an output back to an input is allowed.',
        fa: 'از گیت‌ها حافظه بساز! S (Set) خروجی Q را ۱ می‌کند، R (Reset) آن را ۰ می‌کند و وقتی هر دو ۰ باشند Q باید مقدارش را «به یاد بسپارد». دو گیت NOR که خروجی‌شان به ورودی هم برگشته کافی است.'
      }
    },
    {
      id: 'S1b', era: 2, kind: 'seq', optional: true, after: 'S1', clock: false, inputs: ['D', 'E'], outputs: ['Q'], allowed: ['NOR', 'NAND', 'NOT', 'AND', 'OR'], par: 18,
      steps: [
        { set: { D: 1, E: 1 }, expect: { Q: 1 } },
        { set: { D: 1, E: 0 }, expect: { Q: 1 } },
        { set: { D: 0, E: 0 }, expect: { Q: 1 } },
        { set: { D: 0, E: 1 }, expect: { Q: 0 } },
        { set: { D: 1, E: 1 }, expect: { Q: 1 } },
        { set: { D: 0, E: 1 }, expect: { Q: 0 } },
        { set: { D: 0, E: 0 }, expect: { Q: 0 } },
        { set: { D: 1, E: 0 }, expect: { Q: 0 } },
        { set: { D: 1, E: 1 }, expect: { Q: 1 } },
        { set: { D: 1, E: 0 }, expect: { Q: 1 } }
      ],
      title: { en: 'Gated D latch', fa: 'لچ داده با فعال‌ساز (D latch)' },
      brief: {
        en: 'A latch that stores one data bit D. While E (enable) is 1 the latch is open and Q follows D; when E drops to 0 it closes and Q keeps its last value. Build it from an SR latch plus gates that turn D and E into set and reset signals.',
        fa: 'لچی که یک بیت داده D را نگه می‌دارد. تا وقتی E (فعال‌ساز) برابر ۱ است لچ باز است و Q از D پیروی می‌کند؛ وقتی E به ۰ می‌افتد بسته می‌شود و Q آخرین مقدار را نگه می‌دارد. آن را از یک لچ SR و چند گیت بساز که D و E را به سیگنال‌های Set و Reset تبدیل کنند.'
      }
    },
    {
      id: 'S2', era: 2, kind: 'seq', clock: true, inputs: ['T'], outputs: ['Q'], allowed: SEQ, par: 32,
      steps: [
        { set: { T: 1 }, clock: true, expect: { Q: 1 } },
        { clock: true, expect: { Q: 0 } },
        { set: { T: 0 }, clock: true, expect: { Q: 0 } },
        { set: { T: 1 }, clock: true, expect: { Q: 1 } },
        { set: { T: 0 }, clock: true, expect: { Q: 1 } },
        { set: { T: 1 }, clock: true, expect: { Q: 0 } }
      ],
      title: { en: 'Toggle flip-flop', fa: 'فلیپ‌فلاپ T' },
      brief: {
        en: 'On every clock tick: if T = 1, Q flips; if T = 0, Q stays. The D flip-flop (DFF) copies its D input to Q on each rising clock edge. Q starts at 0.',
        fa: 'با هر تیک کلاک: اگر T=1 باشد Q وارونه می‌شود و اگر T=0 باشد ثابت می‌ماند. فلیپ‌فلاپ DFF در هر لبهٔ بالارونده ورودی D را در Q ذخیره می‌کند. Q از ۰ شروع می‌شود.'
      }
    },
    {
      id: 'S3', era: 2, kind: 'seq', clock: true, inputs: [], outputs: ['Q1', 'Q0'], allowed: SEQ, par: 60,
      steps: [
        { expect: { Q1: 0, Q0: 0 } },
        { clock: true, expect: { Q1: 0, Q0: 1 } },
        { clock: true, expect: { Q1: 1, Q0: 0 } },
        { clock: true, expect: { Q1: 1, Q0: 1 } },
        { clock: true, expect: { Q1: 0, Q0: 0 } },
        { clock: true, expect: { Q1: 0, Q0: 1 } }
      ],
      title: { en: '2-bit counter', fa: 'شمارندهٔ ۲ بیتی' },
      brief: {
        en: 'Every clock tick adds one to Q1Q0: 00 → 01 → 10 → 11 → 00. This is a program counter in miniature.',
        fa: 'با هر کلاک، Q1Q0 یکی زیاد شود: ۰۰ ← ۰۱ ← ۱۰ ← ۱۱ ← ۰۰. این یک شمارندهٔ برنامه (PC) کوچک است.'
      }
    },
    {
      id: 'S4', era: 2, kind: 'seq', clock: true, inputs: ['D'], outputs: ['Q0', 'Q1', 'Q2', 'Q3'], allowed: SEQ, par: 80,
      steps: [
        { set: { D: 1 }, clock: true, expect: { Q0: 1, Q1: 0, Q2: 0, Q3: 0 } },
        { set: { D: 0 }, clock: true, expect: { Q0: 0, Q1: 1, Q2: 0, Q3: 0 } },
        { set: { D: 1 }, clock: true, expect: { Q0: 1, Q1: 0, Q2: 1, Q3: 0 } },
        { set: { D: 1 }, clock: true, expect: { Q0: 1, Q1: 1, Q2: 0, Q3: 1 } },
        { set: { D: 0 }, clock: true, expect: { Q0: 0, Q1: 1, Q2: 1, Q3: 0 } },
        { set: { D: 0 }, clock: true, expect: { Q0: 0, Q1: 0, Q2: 1, Q3: 1 } }
      ],
      title: { en: '4-bit shift register', fa: 'ثبات شیفت ۴ بیتی' },
      brief: {
        en: 'On every clock tick the new bit D enters Q0 and every older bit moves one place along: Q0 → Q1 → Q2 → Q3.',
        fa: 'با هر کلاک بیت جدید D وارد Q0 می‌شود و بیت‌های قبلی یک خانه جلو می‌روند: Q0 ← Q1 ← Q2 ← Q3.'
      }
    },
    {
      id: 'S5', era: 2, kind: 'seq', clock: true, inputs: [], outputs: ['G', 'Y', 'R'], allowed: SEQ, par: 90,
      steps: [
        { expect: { G: 1, Y: 0, R: 0 } },
        { clock: true, expect: { G: 0, Y: 1, R: 0 } },
        { clock: true, expect: { G: 0, Y: 0, R: 1 } },
        { clock: true, expect: { G: 1, Y: 0, R: 0 } },
        { clock: true, expect: { G: 0, Y: 1, R: 0 } }
      ],
      title: { en: 'Traffic light (state machine)', fa: 'چراغ راهنما (ماشین حالت)' },
      brief: {
        en: 'Each clock tick moves the light Green → Yellow → Red → Green… with exactly one lamp on. It starts on green. Hint: two flip-flops give you four states; decode them with gates.',
        fa: 'با هر کلاک چراغ از سبز ← زرد ← قرمز ← سبز… می‌رود و همیشه فقط یک لامپ روشن است. شروع از سبز. راهنمایی: دو فلیپ‌فلاپ چهار حالت می‌دهند؛ آن‌ها را با گیت رمزگشایی کن.'
      }
    },

    // ---- era B: building with blocks (pack a circuit once, reuse it) ----
    {
      id: 'B1a', era: 'B', kind: 'comb', optional: true, after: 'L4', needBlocks: 2, inputs: ['A1', 'A0', 'B1', 'B0'], outputs: ['C', 'S1', 'S0'], allowed: COMB, par: 84,
      fn: function (i) { var s = (i[0] * 2 + i[1]) + (i[2] * 2 + i[3]); return [(s >> 2) & 1, (s >> 1) & 1, s & 1]; },
      title: { en: 'Your first block: 2-bit adder', fa: 'اولین بلوک: جمع‌کنندهٔ ۲ بیتی' },
      brief: {
        en: 'Add two 2-bit numbers A1A0 + B1B0 giving C S1 S0. Build ONE full adder (mission L4), save it with “📦 Save as block”, then place two copies and chain the carry. The first Cin is LOW (0).',
        fa: 'دو عدد ۲ بیتی A1A0 + B1B0 را جمع کن و C S1 S0 بده. فقط یک تمام‌جمع‌کننده بساز (مأموریت L4)، با «📦 ذخیرهٔ به‌عنوان بلوک» ذخیره‌اش کن، بعد دو نسخه بگذار و رقم نقلی را زنجیر کن. Cin اولی LOW (۰) است.'
      }
    },
    {
      id: 'B1', era: 'B', kind: 'comb', needBlocks: 2, inputs: ['A3', 'A2', 'A1', 'A0', 'B3', 'B2', 'B1', 'B0'], outputs: ['C', 'S3', 'S2', 'S1', 'S0'], allowed: COMB, par: PAR_B1,
      fn: function (i) { var a = i[0] * 8 + i[1] * 4 + i[2] * 2 + i[3], b = i[4] * 8 + i[5] * 4 + i[6] * 2 + i[7], s = a + b; return [(s >> 4) & 1, (s >> 3) & 1, (s >> 2) & 1, (s >> 1) & 1, s & 1]; },
      title: { en: '4-bit adder from blocks', fa: 'جمع‌کنندهٔ ۴ بیتی از بلوک' },
      brief: {
        en: 'Add two 4-bit numbers A3..A0 + B3..B0 → C S3..S0. Build ONE full adder (mission L4), save it with “📦 Save as block”, then place four of them and chain the carry. Use at least 2 blocks.',
        fa: 'دو عدد ۴ بیتی A3..A0 + B3..B0 را جمع کن ← C S3..S0. فقط یک تمام‌جمع‌کننده بساز (مأموریت L4)، با «📦 ذخیرهٔ به‌عنوان بلوک» ذخیره‌اش کن و چهار تا از آن را زنجیره کن (رقم نقلی هر کدام به بعدی). دست‌کم ۲ بلوک استفاده کن.'
      }
    },
    {
      id: 'B2', era: 'B', kind: 'seq', clock: true, needBlocks: 2, inputs: ['D3', 'D2', 'D1', 'D0', 'LD'], outputs: ['Q3', 'Q2', 'Q1', 'Q0'], allowed: SEQ, par: PAR_B2,
      steps: (function () {
        var st = [{ expect: B('Q', 0) }];
        [[10, 1, 10], [5, 0, 10], [5, 1, 5], [15, 1, 15], [0, 0, 15], [9, 1, 9]].forEach(function (x) {
          var set = B('D', x[0]); set.LD = x[1]; st.push({ set: set, clock: true, expect: B('Q', x[2]) });
        });
        return st;
      })(),
      title: { en: '4-bit register with Load', fa: 'ثبات ۴ بیتی با Load' },
      brief: {
        en: 'A register remembers 4 bits. On each clock: if LD = 1 it copies D3..D0, otherwise it keeps its value. Build one bit (mux + flip-flop), pack it, and use four. At least 2 blocks.',
        fa: 'ثبات ۴ بیت را به یاد می‌سپارد. با هر کلاک: اگر LD = ۱ مقدار D3..D0 را برمی‌دارد، وگرنه مقدارش را نگه می‌دارد. یک بیت (مولتی‌پلکسر + فلیپ‌فلاپ) بساز، بلوکش کن و چهار تا بگذار. دست‌کم ۲ بلوک.'
      }
    },
    {
      id: 'B2b', era: 'B', kind: 'comb', inputs: ['A3', 'A2', 'A1', 'A0'], outputs: ['Y3', 'Y2', 'Y1', 'Y0'], allowed: COMB, par: 50,
      fn: function (i) { var v = ((i[0] << 3 | i[1] << 2 | i[2] << 1 | i[3]) + 1) & 15; return [v >> 3 & 1, v >> 2 & 1, v >> 1 & 1, v & 1]; },
      title: { en: 'Add one: a 4-bit incrementer', fa: 'یکی اضافه کن: افزایندهٔ ۴ بیتی' },
      brief: {
        en: 'Y = A + 1 (15 + 1 wraps to 0). Bit 0 always flips. Bit k flips when every lower bit is 1, so it is the carry idea from the adder. This is the heart of the counter in the next mission.',
        fa: 'Y = A + ۱ (۱۵ + ۱ دوباره ۰ می‌شود). بیت ۰ همیشه برعکس می‌شود. بیت k وقتی برعکس می‌شود که همهٔ بیت‌های پایین‌تر ۱ باشند، همان ایدهٔ رقم نقلی جمع‌کننده. این قلب شمارندهٔ مرحلهٔ بعد است.'
      }
    },
    {
      id: 'B3', era: 'B', kind: 'seq', clock: true, inputs: ['RST'], outputs: ['Q3', 'Q2', 'Q1', 'Q0'], allowed: SEQ, par: PAR_B3,
      steps: (function () {
        var st = [{ expect: B('Q', 0) }, { set: { RST: 1 }, clock: true, expect: B('Q', 0) }], i;
        for (i = 1; i <= 19; i++) st.push({ set: { RST: 0 }, clock: true, expect: B('Q', i % 16) });
        st.push({ set: { RST: 1 }, clock: true, expect: B('Q', 0) });
        st.push({ set: { RST: 0 }, clock: true, expect: B('Q', 1) });
        return st;
      })(),
      title: { en: '4-bit counter with Reset', fa: 'شمارندهٔ ۴ بیتی با Reset' },
      brief: {
        en: 'Count 0..15 and wrap around. While RST = 1 the next clock forces 0000. Bit k flips when all lower bits are 1 — the carry idea from the adder.',
        fa: 'از ۰ تا ۱۵ بشمار و دوباره از ۰. وقتی RST = ۱ کلاک بعدی همه را ۰۰۰۰ می‌کند. بیت k وقتی عوض می‌شود که همهٔ بیت‌های پایین‌تر ۱ باشند، همان ایدهٔ رقم نقلی جمع‌کننده.'
      }
    },
    {
      id: 'B3b', era: 'B', kind: 'comb', optional: true, after: 'B2', inputs: ['A', 'B', 'Cin', 'OP1', 'OP0'], outputs: ['Y', 'Cout'], allowed: COMB, par: 106,
      fn: function (i) {
        var a = i[0], b = i[1], c = i[2], op = i[3] * 2 + i[4], s = a + b + c;
        var y = op === 0 ? s & 1 : op === 1 ? a & b : op === 2 ? a | b : a ^ b;
        return [y, s >> 1];
      },
      title: { en: 'ALU slice (one bit)', fa: 'برش ALU (یک بیت)' },
      brief: {
        en: 'One bit of an ALU. OP1 OP0 chooses what Y shows: 00 = A + B + Cin (the sum bit), 01 = A AND B, 10 = A OR B, 11 = A XOR B. Cout is always the carry of A + B + Cin. Four of these chained become the 4-bit ALU of the next mission.',
        fa: 'یک بیت از یک ALU. OP1 OP0 مشخص می‌کند Y چه نشان دهد: ۰۰ = A + B + Cin (بیت مجموع)، ۰۱ = A AND B، ۱۰ = A OR B، ۱۱ = A XOR B. Cout همیشه رقم نقلی A + B + Cin است. چهار تا از اینها زنجیر شوند ALU چهار بیتی مأموریت بعد می‌شود.'
      }
    },
    {
      id: 'B4', era: 'B', kind: 'comb', needBlocks: 2, inputs: ['A3', 'A2', 'A1', 'A0', 'B3', 'B2', 'B1', 'B0', 'OP1', 'OP0'], outputs: ['Y3', 'Y2', 'Y1', 'Y0'], allowed: COMB, par: PAR_B4,
      fn: function (i) {
        var a = i[0] * 8 + i[1] * 4 + i[2] * 2 + i[3], b = i[4] * 8 + i[5] * 4 + i[6] * 2 + i[7], op = i[8] * 2 + i[9];
        var y = op === 0 ? a + b : op === 1 ? a & b : op === 2 ? a | b : a ^ b; y &= 15;
        return [(y >> 3) & 1, (y >> 2) & 1, (y >> 1) & 1, y & 1];
      },
      title: { en: '4-bit ALU', fa: 'ALU چهار بیتی' },
      brief: {
        en: 'OP1 OP0 picks the operation on A and B: 00 = A + B, 01 = A AND B, 10 = A OR B, 11 = A XOR B (result is 4 bits; the carry is dropped). Build one bit-slice with a carry in/out, pack it, use four.',
        fa: 'OP1 OP0 عمل را روی A و B انتخاب می‌کند: ۰۰ = A + B، ۰۱ = A AND B، ۱۰ = A OR B، ۱۱ = A XOR B (نتیجه ۴ بیت است و رقم نقلی دور ریخته می‌شود). یک برش یک‌بیتی با ورودی و خروجی رقم نقلی بساز، بلوکش کن و چهار تا بگذار.'
      }
    },
    {
      id: 'B5', era: 'B', kind: 'seq', clock: true, inputs: ['A1', 'A0', 'D', 'WE'], outputs: ['Q'], allowed: SEQ, par: PAR_B5,
      steps: [
        { expect: { Q: 0 } },
        { set: { A1: 1, A0: 0, D: 1, WE: 1 }, clock: true, expect: { Q: 1 } },
        { set: { A1: 0, A0: 0, D: 1, WE: 1 }, clock: true, expect: { Q: 1 } },
        { set: { A1: 0, A0: 1, WE: 0 }, expect: { Q: 0 } },
        { set: { A1: 1, A0: 0, WE: 0 }, expect: { Q: 1 } },
        { set: { A1: 1, A0: 0, D: 0, WE: 1 }, clock: true, expect: { Q: 0 } },
        { set: { A1: 0, A0: 0, WE: 0 }, expect: { Q: 1 } },
        { set: { A1: 1, A0: 1, WE: 0 }, expect: { Q: 0 } },
        { set: { A1: 1, A0: 1, D: 1, WE: 0 }, clock: true, expect: { Q: 0 } }
      ],
      title: { en: 'RAM: 4 words × 1 bit', fa: 'RAM ۴ کلمه × ۱ بیت' },
      brief: {
        en: 'Address A1A0 picks one of 4 cells. Q always shows the selected cell. On a clock tick, if WE = 1 the selected cell stores D; other cells keep their value. Decoder + enable-flip-flop + 4:1 mux.',
        fa: 'آدرس A1A0 یکی از ۴ خانه را انتخاب می‌کند. Q همیشه خانهٔ انتخاب‌شده را نشان می‌دهد. با کلاک، اگر WE = ۱ باشد خانهٔ انتخاب‌شده D را ذخیره می‌کند و بقیه مقدارشان را نگه می‌دارند. دیکودر + فلیپ‌فلاپ با Enable + مولتی‌پلکسر ۴ به ۱.'
      }
    },
    {
      id: 'B6', era: 'B', kind: 'comb', needBlocks: 2, inputs: ['A3', 'A2', 'A1', 'A0', 'B3', 'B2', 'B1', 'B0', 'OP2', 'OP1', 'OP0'], outputs: ['C', 'Y3', 'Y2', 'Y1', 'Y0'], allowed: COMB, par: PAR_B6,
      fn: function (i) {
        var a = i[0] * 8 + i[1] * 4 + i[2] * 2 + i[3], b = i[4] * 8 + i[5] * 4 + i[6] * 2 + i[7], op = i[8] * 4 + i[9] * 2 + i[10], y = 0, c = 0;
        if (op === 0) { y = a + b; c = y > 15 ? 1 : 0; } else if (op === 1) { y = a - b; c = a < b ? 1 : 0; }
        else if (op === 2) y = a & b; else if (op === 3) y = a | b; else if (op === 4) y = a ^ b;
        y &= 15;
        return [c, (y >> 3) & 1, (y >> 2) & 1, (y >> 1) & 1, y & 1];
      },
      title: { en: 'Your CPU\'s ALU (with subtract and carry)', fa: 'ALU پردازندهٔ تو (با تفریق و رقم نقلی)' },
      brief: {
        en: 'OP2 OP1 OP0 picks the operation on 4-bit A and B: 000 = A + B (C = carry out), 001 = A − B (C = 1 when A < B, the borrow), 010 = AND, 011 = OR, 100 = XOR. Codes 101, 110 and 111 must give all zeros (C = 0, Y = 0). C is 0 for AND, OR and XOR. When it passes, press “Use as my CPU ALU” in the sandbox panel: your own gates will then run every ADD, SUB, AND, OR and XOR of a 4-bit CPU.',
        fa: 'OP2 OP1 OP0 عمل را روی A و B (چهار بیتی) انتخاب می‌کند: ۰۰۰ = A + B (C رقم نقلی خروجی)، ۰۰۱ = A − B (وقتی A < B است C = ۱ می‌شود؛ قرض)، ۰۱۰ = AND، ۰۱۱ = OR، ۱۰۰ = XOR. کدهای ۱۰۱، ۱۱۰ و ۱۱۱ باید همه‌چیز را صفر کنند (C = ۰ و Y = ۰). در AND و OR و XOR مقدار C صفر است. وقتی قبول شد، در پنل محیط آزاد دکمهٔ «به‌عنوان ALU پردازنده‌ام» را بزن: از آن پس گیت‌های خودت همهٔ ADD و SUB و AND و OR و XOR یک CPU چهاربیتی را اجرا می‌کنند.'
      }
    }
  ];

  // Pre-wired board with locked, named inputs / outputs (and a clock).
  // opts.narrow (phones): the lamps sit closer to the switches (x 560 instead of 800), so the board can be shown larger on a narrow screen
  function boardFor(mission, opts) {
    var c = Logic.create(), y = 0, ox = opts && opts.narrow ? 560 : 800;
    var ins = mission.inputs.length + (mission.clock ? 1 : 0);
    var n = Math.max(ins, mission.outputs.length), step = Math.max(38, Math.min(70, Math.floor(440 / Math.max(1, n)))), y0 = 40;
    mission.inputs.forEach(function (name, k) {
      Logic.addNode(c, 'IN', 40, y0 + k * step, { name: name, locked: true });
    });
    if (mission.clock) Logic.addNode(c, 'CLK', 40, y0 + mission.inputs.length * step, { name: 'CLK', locked: true });
    mission.outputs.forEach(function (name, k) {
      Logic.addNode(c, 'OUT', ox, y0 + k * step, { name: name, locked: true });
    });
    return c;
  }

  function msg(code, en, p) { return CPU.M(code, en, p); }

  function checkLogic(mission, circuit) {
    var res = { ok: false, rows: [], messages: [], warnings: [], transistors: 0, par: mission.par, achievements: { correct: false, lean: false } };
    var c = Logic.cost(circuit);
    res.transistors = c.transistors;
    var byName = {};
    circuit.nodes.forEach(function (n) { if (n.name) byName[n.name] = n; });
    var need = mission.inputs.map(function (n) { return [n, 'IN']; })
      .concat(mission.outputs.map(function (n) { return [n, 'OUT']; }));
    if (mission.clock) need.push(['CLK', 'CLK']);
    need.forEach(function (p) {
      if (!byName[p[0]] || byName[p[0]].type !== p[1]) res.messages.push(msg('missingio', 'The ' + p[1] + ' "' + p[0] + '" is missing from the board', { name: p[0] }));
    });
    Object.keys(c.byType).forEach(function (t) {
      if (mission.allowed.indexOf(t) < 0) res.messages.push(msg('badgate', 'Gate type ' + t + ' is not allowed in this mission', { t: t }));
    });
    if (mission.needBlocks) {
      var nb = circuit.nodes.filter(function (n) { return n.type === 'BLK'; }).length;
      if (nb < mission.needBlocks) res.messages.push(msg('needblock', 'Use at least ' + mission.needBlocks + ' packed blocks (you used ' + nb + ')', { need: mission.needBlocks, have: nb }));
    }
    if (res.messages.length) return res;

    Logic.validate(circuit).forEach(function (f) {
      if (f.type !== 'IN') res.warnings.push(msg('floating', 'An input pin is not connected (it reads as 0)', { id: f.id, pin: f.pin }));
    });

    var allOk = true;
    if (mission.kind === 'comb') {
      var rows = Logic.truthTable(circuit, mission.inputs, mission.outputs);
      rows.forEach(function (r) {
        var exp = mission.fn(r.in);
        var ok = !r.osc && exp.every(function (v, k) { return v === r.out[k]; });
        if (!ok) allOk = false;
        res.rows.push({ in: r.in, expect: exp, got: r.out, ok: ok });
      });
    } else {
      var sim = new Logic.Sim(circuit);
      mission.steps.forEach(function (s, idx) {
        sim.update(s.set || {});
        if (s.clock) sim.pulse('CLK');
        var exp = [], got = [], ok = !sim.oscillating;
        mission.outputs.forEach(function (o) {
          if (s.expect[o] !== undefined) {
            exp.push(s.expect[o]); got.push(sim.get(o));
            if (sim.get(o) !== s.expect[o]) ok = false;
          } else { exp.push(null); got.push(sim.get(o)); }
        });
        if (!ok) allOk = false;
        res.rows.push({ step: idx + 1, set: s.set || {}, clock: !!s.clock, expect: exp, got: got, ok: ok });
      });
    }
    if (!allOk) res.messages.push(msg('wrong', 'Some rows do not match yet', {}));
    res.ok = allOk;
    res.achievements.correct = allOk;
    res.achievements.lean = allOk && c.transistors <= mission.par;
    return res;
  }

  // ------------------------------------------------------------------- CPU missions
  function lcg(seed) {
    var s = seed >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  function pongRef(paddle) {
    var out = [], x = 3, dir = 1, pi = 0;
    for (var f = 0; f < 20; f++) {
      out.push(1 << x);
      x += dir;
      if (x === 7) {
        var p = paddle[pi++];
        if (!p) { out.push(255); return out; }
        dir = -1;
      } else if (x === 0) dir = 1;
    }
    return out;
  }

  function fib(n) { var a = 1, b = 1, o = []; for (var i = 0; i < n; i++) { o.push(a); var t = a + b; a = b; b = t; } return o; }
  function isPrime(n) { if (n < 2) return 0; for (var d = 2; d * d <= n; d++) if (n % d === 0) return 0; return 1; }
  function seqDown(n) { var o = []; for (var i = n; i >= 1; i--) o.push(i); return o; }
  function popcount(n) { var c = 0; while (n) { c += n & 1; n >>= 1; } return c; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function seqTo(n) { var o = []; for (var i = 1; i <= n; i++) o.push(i); return o; }
  function sortedCopy(a) { return a.slice().sort(function (x, y) { return x - y; }); }

  function arrTest(arr, mode) {
    var mem = [arr.length].concat(arr);
    if (mode === 'max') return { mem: mem, input: [], expectOut: [Math.max.apply(null, arr)] };
    if (mode === 'sum') return { mem: mem, input: [], expectOut: [arr.reduce(function (x, y) { return x + y; }, 0)] };
    var res = mode === 'sort' ? sortedCopy(arr) : arr.slice().reverse();
    return { mem: mem, input: [], expectMem: { 0: [arr.length].concat(res) } };
  }

  var CPU_MISSIONS = [
    {
      id: 'C1', minBits: 4,
      title: { en: 'Add two numbers', fa: 'جمع دو عدد' },
      brief: {
        en: 'Read two numbers from the input port (IN), add them, and send the sum to the output port (OUT), then stop (HLT).',
        fa: 'دو عدد را از پورت ورودی (IN) بخوان، جمع کن و حاصل را به پورت خروجی (OUT) بفرست، سپس توقف (HLT).'
      },
      io: { en: 'Input: a, b   Output: a + b', fa: 'ورودی: a و b   خروجی: a + b' },
      hint: { en: 'IN R0 · IN R1 · ADD R0, R1 · OUT R0 · HLT', fa: 'IN R0 ← IN R1 ← ADD R0, R1 ← OUT R0 ← HLT' },
      limits: { maxCycles: 5000 }, par: { cycles: 30, size: 5, gates: 1100 },
      tests: [[1, 2, 3], [0, 0, 0], [7, 8, 15], [5, 5, 10], [9, 6, 15]].map(function (t) { return { input: [t[0], t[1]], expectOut: [t[2]] }; })
    },
    {
      id: 'C2', minBits: 4,
      title: { en: 'Count 1 to N', fa: 'شمارش از ۱ تا N' },
      brief: {
        en: 'Read N from the input. Output the numbers 1, 2, 3, … N (one OUT per number). You need a loop: a compare and a conditional jump.',
        fa: 'عدد N را از ورودی بخوان. اعداد ۱، ۲، ۳، … تا N را (با یک OUT برای هر عدد) خروجی بده. حلقه لازم است: مقایسه و پرش شرطی.'
      },
      io: { en: 'Input: N   Output: 1, 2, …, N', fa: 'ورودی: N   خروجی: ۱ تا N' },
      hint: { en: 'Keep a counter in a register; CMP it with N and JNZ back to the loop.', fa: 'شمارنده را در یک رجیستر نگه دار؛ با N مقایسه کن (CMP) و با JNZ به ابتدای حلقه برگرد.' },
      limits: { maxCycles: 20000 }, par: { cycles: 200, size: 8, gates: 1100 },
      tests: [1, 3, 5, 9, 12].map(function (n) { return { input: [n], expectOut: seqTo(n) }; })
    },
    {
      id: 'C2b', minBits: 4, optional: true, after: 'C2',
      title: { en: 'Countdown', fa: 'شمارش معکوس' },
      brief: {
        en: 'Read N (1 to 9) from the input. Output N, N-1, … 1, one OUT per number. A loop that counts DOWN can stop itself: DEC sets the zero flag, so no CMP is needed.',
        fa: 'عدد N (از ۱ تا ۹) را از ورودی بخوان. N و N−۱ و … تا ۱ را خروجی بده، با یک OUT برای هر عدد. حلقه‌ای که رو به پایین می‌شمارد خودش می‌ایستد: DEC پرچم صفر را می‌سازد و CMP لازم نیست.'
      },
      io: { en: 'Input: N   Output: N, N−1, …, 1', fa: 'ورودی: N   خروجی: N تا ۱' },
      hint: { en: 'OUT the counter, DEC it, and JNZ back to the loop while it is not zero.', fa: 'شمارنده را OUT کن، DEC بزن و تا وقتی صفر نشده با JNZ به حلقه برگرد.' },
      limits: { maxCycles: 5000 }, par: { cycles: 100, size: 5, gates: 1100 },
      tests: [1, 2, 5, 9, 7].map(function (n) { return { input: [n], expectOut: seqDown(n) }; })
    },
    {
      id: 'C2c', minBits: 8, optional: true, after: 'C2',
      title: { en: 'Sum of 1 to N', fa: 'جمع ۱ تا N' },
      brief: {
        en: 'Read N (1 to 20). Output 1 + 2 + … + N (at most 210, so it fits in 8 bits). Keep a running total in one register and count N down in another.',
        fa: 'عدد N (از ۱ تا ۲۰) را بخوان. حاصل ۱ + ۲ + … + N را خروجی بده (حداکثر ۲۱۰ است و در ۸ بیت جا می‌شود). مجموع تا اینجا را در یک رجیستر نگه دار و N را در رجیستر دیگری رو به پایین بشمار.'
      },
      io: { en: 'Input: N   Output: 1 + 2 + … + N', fa: 'ورودی: N   خروجی: ۱ + ۲ + … + N' },
      hint: { en: 'Start the total at 0; each round ADD the counter to it, then DEC the counter and JNZ.', fa: 'مجموع را از ۰ شروع کن؛ هر دور شمارنده را به آن ADD کن، بعد DEC و JNZ بزن.' },
      limits: { maxCycles: 20000 }, par: { cycles: 200, size: 8, gates: 4200 },
      tests: [1, 5, 10, 20, 13].map(function (n) { return { input: [n], expectOut: [n * (n + 1) / 2] }; })
    },
    {
      id: 'C3', minBits: 8,
      title: { en: 'Multiply without MUL', fa: 'ضرب بدون دستور ضرب' },
      brief: {
        en: 'Read a and b, output a × b. Multiplication is just repeated addition — build it from a loop. (Or add MUL to your CPU: it works, but it costs gates!)',
        fa: 'a و b را بخوان و a × b را خروجی بده. ضرب همان جمع تکراری است — با یک حلقه بساز. (یا MUL را به CPU اضافه کن: کار می‌کند ولی گیت زیادی می‌خورد!)'
      },
      io: { en: 'Input: a, b   Output: a × b (fits in 8 bits)', fa: 'ورودی: a و b   خروجی: a × b (در ۸ بیت جا می‌شود)' },
      hint: { en: 'Add a to an accumulator b times. Watch out for b = 0.', fa: 'a را b بار به یک انباره اضافه کن. مراقب b=۰ باش.' },
      limits: { maxCycles: 60000 }, par: { cycles: 3200, size: 10, gates: 4200 },
      tests: [[3, 4], [0, 9], [7, 7], [15, 17], [12, 10], [1, 200], [9, 0]].map(function (t) { return { input: [t[0], t[1]], expectOut: [t[0] * t[1]] }; })
    },
    {
      id: 'C4', minBits: 8,
      title: { en: 'Fibonacci', fa: 'فیبوناچی' },
      brief: {
        en: 'Read N. Output the first N Fibonacci numbers: 1, 1, 2, 3, 5, 8, …',
        fa: 'N را بخوان. N عدد اول فیبوناچی را خروجی بده: ۱، ۱، ۲، ۳، ۵، ۸، …'
      },
      io: { en: 'Input: N (≤ 13)   Output: F1 … FN', fa: 'ورودی: N (حداکثر ۱۳)   خروجی: F1 تا FN' },
      hint: { en: 'Two registers hold the last two numbers; each step: next = a + b, then shift them along.', fa: 'دو رجیستر دو عدد آخر را نگه می‌دارند؛ هر قدم: بعدی = a + b و سپس جابه‌جایی.' },
      limits: { maxCycles: 40000 }, par: { cycles: 500, size: 14, gates: 4200 },
      tests: [1, 2, 5, 10, 13].map(function (n) { return { input: [n], expectOut: fib(n) }; })
    },
    {
      id: 'C4b', minBits: 8, optional: true, after: 'C4',
      title: { en: 'Count the 1 bits', fa: 'شمارش بیت‌های یک' },
      brief: {
        en: 'Read a number n (0 to 255) and output how many of its 8 bits are 1. SHR moves the lowest bit into the carry flag: test it with JC / JNC and count.',
        fa: 'عدد n (از ۰ تا ۲۵۵) را بخوان و تعداد بیت‌های ۱ از ۸ بیتش را خروجی بده. SHR کم‌ارزش‌ترین بیت را به پرچم نقلی می‌برد: با JC / JNC آن را بیازما و بشمار.'
      },
      io: { en: 'Input: n   Output: number of 1 bits', fa: 'ورودی: n   خروجی: تعداد بیت‌های ۱' },
      hint: { en: 'Repeat 8 times: SHR the number; if C = 1, INC the count. Use a second register as the 8-round counter.', fa: 'هشت بار تکرار کن: عدد را SHR کن؛ اگر C = 1 بود شمارنده را INC کن. یک رجیستر دیگر را شمارندهٔ هشت دور بگیر.' },
      limits: { maxCycles: 20000 }, par: { cycles: 140, size: 11, gates: 4200 },
      tests: [0, 1, 7, 128, 255, 170, 85].map(function (n) { return { input: [n], expectOut: [popcount(n)] }; })
    },
    {
      id: 'C5', minBits: 8,
      title: { en: 'Largest in the array', fa: 'بزرگ‌ترین عدد آرایه' },
      brief: {
        en: 'RAM[0] holds the length n, RAM[1..n] hold the numbers. Output the largest one. You will need to read RAM through a pointer register (LDX).',
        fa: 'RAM[0] طول آرایه n است و RAM[1..n] خود اعداد. بزرگ‌ترین را خروجی بده. باید RAM را از طریق رجیستر اشاره‌گر بخوانی (LDX).'
      },
      io: { en: 'RAM: n, a1…an   Output: max', fa: 'RAM: ‏n و a1…an   خروجی: بیشینه' },
      hint: { en: 'Walk a pointer from 1 to n. CMP + JC/JNC tell you which is bigger (C = borrow).', fa: 'یک اشاره‌گر را از ۱ تا n جلو ببر. CMP و JC/JNC نشان می‌دهند کدام بزرگ‌تر است (C = قرض).' },
      limits: { maxCycles: 40000 }, par: { cycles: 700, size: 18, gates: 4200 },
      tests: [[5], [3, 9, 2], [200, 7, 199, 201, 0], [1, 1, 1, 1], [0, 5, 0, 4, 0, 3, 0, 2]].map(function (a) { return arrTest(a, 'max'); })
    },
    {
      id: 'C5b', minBits: 8, optional: true, after: 'C5',
      title: { en: 'Sum of the array', fa: 'جمع آرایه' },
      brief: {
        en: 'RAM[0] holds the length n, RAM[1..n] hold the numbers; their total is at most 255. Output the sum.',
        fa: 'RAM[0] طول آرایه n است و RAM[1..n] اعداد؛ جمع آن‌ها حداکثر ۲۵۵ است. جمع را خروجی بده.'
      },
      io: { en: 'RAM: n, a1…an   Output: sum', fa: 'RAM: ‏n و a1…an   خروجی: جمع' },
      hint: { en: 'Walk a pointer like in C5, but ADD every element to a total instead of comparing.', fa: 'مثل C5 یک اشاره‌گر را جلو ببر ولی به‌جای مقایسه هر عنصر را به یک مجموع ADD کن.' },
      limits: { maxCycles: 20000 }, par: { cycles: 120, size: 12, gates: 4200 },
      tests: [[5], [3, 9, 2], [100, 50, 25, 10], [1, 1, 1, 1, 1, 1], [0, 200, 0, 50]].map(function (a) { return arrTest(a, 'sum'); })
    },
    {
      id: 'C6', minBits: 8,
      title: { en: 'Sort the array', fa: 'مرتب‌سازی آرایه' },
      brief: {
        en: 'RAM[0] = n, RAM[1..n] = numbers. Sort them in place into ascending order (smallest first). Bubble sort or selection sort both work.',
        fa: 'RAM[0]=n و RAM[1..n] اعداد. آن‌ها را همان‌جا به‌صورت صعودی (کوچک‌ترین اول) مرتب کن. مرتب‌سازی حبابی یا انتخابی هر دو جواب می‌دهند.'
      },
      io: { en: 'RAM: n, a1…an   Result: RAM sorted', fa: 'RAM: ‏n و a1…an   نتیجه: RAM مرتب‌شده' },
      hint: { en: 'Compare neighbours with LDX, swap them with STX, repeat until no swap happens.', fa: 'همسایه‌ها را با LDX بخوان، با STX جابه‌جا کن و تا وقتی جابه‌جایی نمانده تکرار کن.' },
      limits: { maxCycles: 400000 }, par: { cycles: 14000, size: 30, gates: 4200 },
      tests: [[3, 1, 2], [5], [9, 8, 7, 6, 5, 4, 3, 2], [1, 2, 3, 4], [200, 3, 200, 0, 255, 17, 17, 1]].map(function (a) { return arrTest(a, 'sort'); })
    },
    {
      id: 'C7', minBits: 8,
      title: { en: 'Is it prime?', fa: 'آیا عدد اول است؟' },
      brief: {
        en: 'Read n. Output 1 if n is prime, otherwise 0. (0 and 1 are not prime.) There is no divide instruction — find remainders by repeated subtraction.',
        fa: 'n را بخوان. اگر اول است ۱ و در غیر این صورت ۰ خروجی بده. (۰ و ۱ اول نیستند.) دستور تقسیم نداریم — باقی‌مانده را با تفریق تکراری پیدا کن.'
      },
      io: { en: 'Input: n (0–255)   Output: 1 or 0', fa: 'ورودی: n (۰ تا ۲۵۵)   خروجی: ۱ یا ۰' },
      hint: { en: 'Try every divisor d from 2 upward; subtract d from n until what is left is < d.', fa: 'هر مقسوم‌علیه d از ۲ به بالا را امتحان کن؛ d را از n کم کن تا باقی‌مانده کمتر از d شود.' },
      limits: { maxCycles: 3000000 }, par: { cycles: 60000, size: 24, gates: 4200 },
      tests: [2, 3, 4, 9, 13, 25, 97, 100, 127, 251, 255, 1, 0, 221].map(function (n) { return { input: [n], expectOut: [isPrime(n)] }; })
    },
    {
      id: 'C7b', minBits: 8, optional: true, after: 'C7',
      title: { en: 'Greatest common divisor', fa: 'بزرگ‌ترین مقسوم‌علیه مشترک' },
      brief: {
        en: 'Read a and b (1 to 255). Output their greatest common divisor. Euclid’s trick: subtract the smaller from the larger until the two are equal; that value is the answer.',
        fa: 'a و b (از ۱ تا ۲۵۵) را بخوان و بزرگ‌ترین مقسوم‌علیه مشترکشان را خروجی بده. ترفند اقلیدس: کوچک‌تر را از بزرگ‌تر کم کن تا دو عدد برابر شوند؛ آن مقدار جواب است.'
      },
      io: { en: 'Input: a, b   Output: gcd(a, b)', fa: 'ورودی: a و b   خروجی: gcd(a, b)' },
      hint: { en: 'Loop: CMP a, b. Equal means done. If a < b (C = 1) do b = b − a, otherwise a = a − b.', fa: 'حلقه: CMP a, b. برابر یعنی تمام. اگر a < b بود (C = 1) b = b − a را بکن وگرنه a = a − b.' },
      limits: { maxCycles: 200000 }, par: { cycles: 4000, size: 12, gates: 4200 },
      tests: [[12, 18], [17, 5], [100, 75], [255, 1], [48, 48], [1, 200]].map(function (t) { return { input: t, expectOut: [gcd(t[0], t[1])] }; })
    },
    {
      id: 'C8', minBits: 8,
      title: { en: 'Traffic light controller', fa: 'کنترل چراغ راهنما' },
      brief: {
        en: 'Read n. Run n light cycles. Each cycle sends 1 (green), then 2 (yellow), then 4 (red) to the output port, and each light must stay on long enough: green ≥ 30 clock cycles, yellow ≥ 10, red ≥ 30 (counted until the next OUT, or until HLT for the last one). Use delay loops!',
        fa: 'n را بخوان. n چرخهٔ چراغ اجرا کن. هر چرخه به‌ترتیب ۱ (سبز)، ۲ (زرد) و ۴ (قرمز) را به خروجی می‌فرستد و هر چراغ باید به‌اندازهٔ کافی روشن بماند: سبز دست‌کم ۳۰ کلاک، زرد ۱۰، قرمز ۳۰ (تا OUT بعدی؛ برای آخری تا HLT). از حلقهٔ تأخیر استفاده کن!'
      },
      io: { en: 'Input: n (1–3)   Output: (1, 2, 4) × n with delays', fa: 'ورودی: n (۱ تا ۳)   خروجی: (۱، ۲، ۴) × n همراه با تأخیر' },
      hint: { en: 'A delay is a loop that does nothing but DEC and JNZ. Clock cycles are what count — check the cycle counter.', fa: 'تأخیر یعنی حلقه‌ای که فقط DEC و JNZ می‌کند. شمارندهٔ کلاک را زیر نظر داشته باش.' },
      limits: { maxCycles: 50000 }, par: { cycles: 600, size: 20, gates: 4200 },
      tests: [1, 2, 3].map(function (n) {
        var o = []; for (var i = 0; i < n; i++) o.push(1, 2, 4);
        return { input: [n], expectOut: o, minGaps: [30, 10, 30] };
      })
    },
    {
      id: 'C9', minBits: 8,
      title: { en: 'Reverse it — in tiny RAM', fa: 'برعکس کن — با RAM کوچک' },
      brief: {
        en: 'RAM[0] = n (≤ 6), RAM[1..n] = numbers. Reverse the numbers in place. But your CPU may have at most 8 words of RAM and at most 3000 gates — trim your design!',
        fa: 'RAM[0]=n (حداکثر ۶) و RAM[1..n] اعداد. آن‌ها را همان‌جا برعکس کن. اما CPU تو حداکثر ۸ کلمه RAM و ۳۰۰۰ گیت می‌تواند داشته باشد — طراحی را لاغر کن!'
      },
      io: { en: 'RAM: n, a1…an   Result: RAM reversed', fa: 'RAM: ‏n و a1…an   نتیجه: RAM برعکس‌شده' },
      hint: { en: 'Shrink RAM to 8 words, shrink the immediate field (ROM size!) and drop unused instructions.', fa: 'RAM را ۸ کلمه کن، فیلد immediate (اندازهٔ ROM!) را کوچک کن و دستورهای بلااستفاده را بردار.' },
      limits: { maxCycles: 20000, maxMem: 8, maxGates: 3000 }, par: { cycles: 400, size: 22, gates: 1500 },
      tests: [[1], [1, 2], [1, 2, 3], [4, 5, 6, 7], [9, 8, 7, 6, 5], [1, 2, 3, 4, 5, 6]].map(function (a) { return arrTest(a, 'rev'); })
    },
    {
      id: 'C10', minBits: 8,
      title: { en: 'Final: LED Pong', fa: 'مرحلهٔ نهایی: پونگ LED' },
      brief: {
        en: 'A ball bounces along 8 LEDs (OUT bit x lit = ball at position x, so the output is 1 << x). It starts at x = 3 moving right. Run 20 frames: each frame OUT the ball, then move it one step. When the ball ARRIVES at x = 7, read the paddle with IN: 0 = miss → OUT 255 (all LEDs) and HLT; otherwise it bounces back. At x = 0 it bounces right. After 20 frames HLT.',
        fa: 'یک توپ روی ۸ ال‌ای‌دی می‌پرد (خروجی = ۱ << x یعنی توپ در موقعیت x). از x=۳ به سمت راست شروع می‌کند. ۲۰ فریم اجرا کن: هر فریم ابتدا توپ را OUT کن، بعد یک قدم حرکت بده. وقتی توپ به x=۷ رسید با IN پدل را بخوان: ۰ یعنی باخت ← OUT 255 (همهٔ ال‌ای‌دی‌ها) و HLT؛ وگرنه برمی‌گردد. در x=۰ به راست برمی‌گردد. بعد از ۲۰ فریم HLT.'
      },
      io: { en: 'Input: paddle values (read only when the ball reaches 7)   Output: 20 frames', fa: 'ورودی: مقادیر پدل (فقط وقتی توپ به ۷ می‌رسد)   خروجی: ۲۰ فریم' },
      hint: { en: 'Keep the ball as a bit mask and move it with SHL / SHR. Direction can be a flag register.', fa: 'توپ را به‌صورت ماسک بیتی نگه دار و با SHL / SHR حرکت بده. جهت را در یک رجیستر نگه دار.' },
      limits: { maxCycles: 20000 }, par: { cycles: 700, size: 24, gates: 4200 },
      tests: [[1, 1, 1], [1, 0, 1], [0, 1, 1], [1, 1, 0], [1, 1, 1, 1]].map(function (p) { return { input: p, expectOut: pongRef(p) }; })
    }
  ];

  function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  // Run ONE test case. Returns {pass, reason?, got, expected, cycles}.
  function runCpuTest(mission, test, cfg, asm) {
    var m = new CPU.Machine(cfg, asm, { mem: test.mem, input: test.input });
    var r = m.run(mission.limits.maxCycles);
    var got = m.out.map(function (o) { return o.v; });
    var res = { pass: false, got: got, expected: test.expectOut || null, cycles: m.cycles, instrs: m.instrs, input: test.input, mem: test.mem };
    if (r.reason === 'error') { res.reason = { kind: 'error', err: m.error }; return res; }
    if (r.reason === 'limit') { res.reason = { kind: 'timeout', max: mission.limits.maxCycles }; return res; }
    if (test.expectOut && !arraysEqual(got, test.expectOut)) { res.reason = { kind: 'out' }; return res; }
    if (test.expectMem) {
      for (var a in test.expectMem) {
        var want = test.expectMem[a], base = +a;
        var have = m.mem.slice(base, base + want.length);
        res.gotMem = have; res.expectedMem = want; res.memBase = base;
        if (!arraysEqual(have, want)) { res.reason = { kind: 'mem' }; return res; }
      }
    }
    if (test.minGaps) {
      for (var i = 0; i < m.out.length; i++) {
        var end = (i + 1 < m.out.length) ? m.out[i + 1].cycle : m.cycles;
        var gap = end - m.out[i].cycle, need = test.minGaps[i % test.minGaps.length];
        if (gap < need) { res.reason = { kind: 'gap', index: i, gap: gap, need: need }; return res; }
      }
    }
    res.pass = true;
    return res;
  }

  function checkCpu(mission, cfgIn, source) {
    var cfg = CPU.normalize(cfgIn);
    var res = { ok: false, stage: null, errors: [], tests: [], metrics: null, achievements: { correct: false, fast: false, lean: false } };
    var isa = CPU.buildISA(cfg);
    if (!isa.ok) { res.stage = 'design'; res.errors = isa.errors; return res; }
    var cost = CPU.cost(cfg, isa);
    var L = mission.limits;
    if (cfg.bits < mission.minBits) res.errors.push(msg('minbits', 'This mission needs at least ' + mission.minBits + ' data bits (your CPU has ' + cfg.bits + ')', { need: mission.minBits, have: cfg.bits }));
    if (L.maxMem && cfg.memWords > L.maxMem) res.errors.push(msg('maxmem', 'RAM is limited to ' + L.maxMem + ' words here (yours: ' + cfg.memWords + ')', { max: L.maxMem, have: cfg.memWords }));
    if (L.maxGates && cost.gates > L.maxGates) res.errors.push(msg('maxgates', 'Hardware budget is ' + L.maxGates + ' gates (yours: ' + cost.gates + ')', { max: L.maxGates, have: cost.gates }));
    if (res.errors.length) { res.stage = 'design'; return res; }
    var asm = CPU.assemble(source, cfg, isa);
    if (!asm.ok) { res.stage = 'asm'; res.errors = asm.errors; return res; }
    res.stage = 'run';
    var worst = 0, allPass = true;
    mission.tests.forEach(function (t) {
      var r = runCpuTest(mission, t, cfg, asm);
      res.tests.push(r);
      if (!r.pass) allPass = false;
      if (r.cycles > worst) worst = r.cycles;
    });
    res.metrics = {
      cycles: worst, size: asm.program.length, gates: cost.gates, mhz: cost.mhz,
      timeUs: worst * cost.periodNs / 1000, powerMw: cost.powerMw
    };
    res.ok = allPass;
    res.achievements.correct = allPass;
    res.achievements.fast = allPass && worst <= mission.par.cycles;
    res.achievements.lean = allPass && cost.gates <= mission.par.gates && asm.program.length <= mission.par.size;
    return res;
  }

  // Smoother difficulty curve: after the half adder (L3) the combinational missions L4…L9 are all open,
  // so a player is not forced through the full adder (the hardest of them, 42 transistors) before the
  // gentler multiplexer, decoder or majority. A mission also still opens the old way, after the one before it.
  var AFTER = { B3: 'B2', L2: 'L1b', L4: 'L3', L5: 'L3', L6: 'L3', L7: 'L3', L8: 'L3', L9: 'L3' };
  // ---- the ONE unlock rule (logic and CPU lists share it; the UI and the hub's "next step" both call it) ----
  // prevMain: the closest earlier mission on the main path (side missions never gate it).
  function prevMain(list, k) { k--; while (k > 0 && list[k].optional) k--; return k; }
  // starsOf(id) -> stars earned so far. Side (optional) missions open once the mission they branch from is solved;
  // main missions open once the previous MAIN mission is solved (a tutorial never blocks), or via the AFTER alternative.
  function isUnlocked(list, i, starsOf, unlockAll) {
    var m = list[i];
    if (unlockAll || i === 0) return true;
    if (m.optional) return starsOf(m.after) > 0;
    var j = prevMain(list, i);
    if (list[j].tutorial) return true;
    if (starsOf(list[j].id) > 0) return true;
    var alt = AFTER[m.id];
    return !!alt && starsOf(alt) > 0;
  }
  return {
    prevMain: prevMain, isUnlocked: isUnlocked,
    AFTER: AFTER, LOGIC: LOGIC, CPU: CPU_MISSIONS, boardFor: boardFor,
    checkLogic: checkLogic, checkCpu: checkCpu, runCpuTest: runCpuTest, pongRef: pongRef
  };
});
