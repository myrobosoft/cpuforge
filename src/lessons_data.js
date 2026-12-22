/*
 * lessons_data.js — the teaching text that sits next to every mission, plus a pure
 * "trace" engine used for the CPU "watch it run" demo. No DOM here, so tests can
 * check every lesson (both languages, quiz answers valid, trace runs to HLT).
 *
 * Lesson = { t:{en,fa} title, p:{en:[],fa:[]} paragraphs (small HTML allowed),
 *            key:{en,fa} one-line takeaway, q:{ q:{en,fa}, o:{en:[],fa:[]}, a:index, why:{en,fa} } }
 */
(function (root, factory) {
  var api = factory(
    typeof require === 'function' && typeof module === 'object' ? require('./cpu.js') : root.CPU,
    typeof require === 'function' && typeof module === 'object' ? require('./solutions.js') : root.Solutions
  );
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LessonsData = api;
})(typeof self !== 'undefined' ? self : this, function (CPU, Sol) {
  'use strict';

  // compact builder: titles, paragraphs, key line, question, options, answer index, explanation
  function X(tEn, tFa, pEn, pFa, kEn, kFa, qEn, qFa, oEn, oFa, a, wEn, wFa) {
    return {
      t: { en: tEn, fa: tFa }, p: { en: pEn, fa: pFa }, key: { en: kEn, fa: kFa },
      q: { q: { en: qEn, fa: qFa }, o: { en: oEn, fa: oFa }, a: a, why: { en: wEn, fa: wFa } }
    };
  }

  var LESSONS = {};

  // ------------------------------------------------------------------ Era 1: logic
  LESSONS.B1a = X(
    'Your first block', 'اولین بلوک',
    ['So far you have wired every gate by hand. A <b>block</b> packs a finished circuit into one chip with its own pins, so you can reuse it without redrawing it.', 'Here you build a full adder once, pack it, and drop two copies on the board. Chaining their carry gives a 2-bit adder; with four copies you would have the 4-bit adder of the next mission.', 'Real hardware is built the same way, in layers: gates, then adders, then ALUs, then CPUs.'],
    ['تا اینجا هر گیت را با دست وصل کرده‌ای. <b>بلوک</b> یک مدار تمام‌شده را در یک تراشه با پایه‌های خودش بسته‌بندی می‌کند تا بدون کشیدن دوباره بتوانی از آن استفاده کنی.', 'اینجا یک تمام‌جمع‌کننده می‌سازی، بلوکش می‌کنی و دو نسخه روی تخته می‌گذاری. زنجیر کردن رقم نقلی‌شان جمع‌کنندهٔ ۲ بیتی می‌دهد؛ با چهار نسخه به جمع‌کنندهٔ ۴ بیتی مأموریت بعد می‌رسی.', 'سخت‌افزار واقعی هم همین‌طور لایه‌لایه ساخته می‌شود: گیت، بعد جمع‌کننده، بعد ALU، بعد CPU.'],
    'Build once, pack as a block, reuse many times.', 'یک بار بساز، بلوک کن، چندبار استفاده کن.',
    'How many full adders does a 2-bit adder need?', 'جمع‌کنندهٔ ۲ بیتی به چند تمام‌جمع‌کننده نیاز دارد؟',
    ['1', '2', '4'], ['۱', '۲', '۴'], 1,
    'One full adder per bit: two bits need two.', 'برای هر بیت یک تمام‌جمع‌کننده: دو بیت دو تا می‌خواهد.');

  LESSONS.B1 = X(
    'Abstraction: build once, reuse', 'انتزاع: یک بار بساز، چندبار استفاده کن',
    ['Real chips are built in layers. You do not draw every transistor of a 64-bit adder: someone designs a <b>full adder</b> once and the chip repeats it. Packing a circuit into a <b>block</b> is the same idea.',
      'A 4-bit adder is four full adders in a row. Each adds one bit position and passes a <b>carry</b> to the next. The carry has to travel through all four, which is why long adders are slow (a <i>ripple-carry</i> adder).',
      'The blocks count the transistors inside them, so reuse saves your time, not your budget. The checker still sees the gates within.'],
    ['تراشه‌های واقعی لایه‌لایه ساخته می‌شوند. ترانزیستورهای یک جمع‌کنندهٔ ۶۴ بیتی را یکی‌یکی نمی‌کشند؛ یک نفر یک <b>تمام‌جمع‌کننده</b> را یک بار طراحی می‌کند و تراشه آن را تکرار می‌کند. بسته‌بندی مدار در یک <b>بلوک</b> همین ایده است.',
      'جمع‌کنندهٔ ۴ بیتی چهار تمام‌جمع‌کننده پشت هم است. هرکدام یک جایگاه بیتی را جمع می‌کند و یک <b>رقم نقلی</b> به بعدی می‌دهد. رقم نقلی باید از هر چهار تا رد شود و برای همین جمع‌کننده‌های بلند کندند (جمع‌کنندهٔ <i>ripple-carry</i>).',
      'ترانزیستورهای داخل بلوک هم حساب می‌شوند؛ پس استفادهٔ دوباره وقت تو را می‌گیرد نه بودجه‌ات را. بررسی‌کننده گیت‌های داخل را هم می‌بیند.'],
    'Block = a circuit you trust, used as one part.', 'بلوک = مداری که به آن اطمینان داری و مثل یک قطعه به کار می‌رود.',
    'Adding 1111 + 0001 with a ripple-carry adder: how far does the carry travel?', 'در جمع ۱۱۱۱ + ۰۰۰۱ با جمع‌کنندهٔ ripple-carry، رقم نقلی تا کجا می‌رود؟',
    ['Only the first bit', 'Through all four bits and out as C', 'It never appears'], ['فقط بیت اول', 'از هر چهار بیت می‌گذرد و به‌صورت C بیرون می‌آید', 'اصلاً پیدا نمی‌شود'], 1,
    '15 + 1 = 16 needs a fifth bit: the carry ripples through every full adder and leaves as C.', '۱۵ + ۱ = ۱۶ بیت پنجم می‌خواهد: رقم نقلی از همهٔ تمام‌جمع‌کننده‌ها رد می‌شود و به‌صورت C بیرون می‌آید.');

  LESSONS.B2 = X(
    'A register: memory you can control', 'ثبات: حافظه‌ای که کنترلش می‌کنی',
    ['A flip-flop copies D on every clock edge, so it forgets its old value each tick. A <b>register</b> needs to <i>keep</i> a value until told to change.',
      'The trick is a 2-way choice in front of D: when LD = 1 pick the new data, otherwise pick the flip-flop\'s <b>own output</b>. Feeding the output back in means "load myself again", so nothing changes.',
      'Four such bits sharing LD and CLK are a 4-bit register, the <b>R0, R1…</b> of your CPU.'],
    ['فلیپ‌فلاپ در هر لبهٔ کلاک D را کپی می‌کند، پس هر تیک مقدار قبلی را فراموش می‌کند. <b>ثبات</b> باید مقدار را <i>نگه دارد</i> تا وقتی بگویند عوض کند.',
      'ترفند: قبل از D یک انتخاب دوحالته می‌گذاریم: وقتی LD = ۱ داده‌ٔ جدید را برمی‌دارد، وگرنه <b>خروجی خودِ فلیپ‌فلاپ</b> را. برگرداندن خروجی به ورودی یعنی «دوباره خودم را بارگیری کن»، پس چیزی عوض نمی‌شود.',
      'چهار بیت مثل این که LD و CLK مشترک دارند یک ثبات ۴ بیتی‌اند؛ همان <b>R0، R1 …</b> در CPU تو.'],
    'Hold = feed the output back to the input.', 'نگه‌داشتن = برگرداندن خروجی به ورودی.',
    'LD = 0 and a clock tick arrives. What does the register do?', 'LD = ۰ است و یک تیک کلاک می‌آید. ثبات چه می‌کند؟',
    ['Loads D', 'Clears to 0', 'Keeps its value'], ['D را بارگیری می‌کند', 'صفر می‌شود', 'مقدارش را نگه می‌دارد'], 2,
    'With LD = 0 the mux selects Q itself, so D_in = Q and nothing changes.', 'با LD = ۰ مولتی‌پلکسر خود Q را انتخاب می‌کند، پس D_in = Q و چیزی عوض نمی‌شود.');

  LESSONS.B2b = X(
    'Add one: a 4-bit incrementer', 'یکی اضافه کن: افزایندهٔ ۴ بیتی',
    ['Adding 1 to a binary number is simple: bit 0 always flips, and a higher bit flips only when every bit below it is 1 (that is when the carry reaches it).',
      'So you need a chain: c2 = A1 AND A0, c3 = A2 AND c2, and each output is its input XOR the carry that reaches it. Y0 is just NOT A0.',
      'In the next mission you put four flip-flops behind this circuit and you have a counter. A real adder with two inputs is this circuit with every carry done at once.'],
    ['اضافه‌کردن ۱ به یک عدد دودویی ساده است: بیت ۰ همیشه برعکس می‌شود و بیت بالاتر فقط وقتی برعکس می‌شود که همهٔ بیت‌های زیرش ۱ باشند (یعنی رقم نقلی به آن برسد).',
      'پس یک زنجیره لازم داری: c2 = A1 AND A0 و c3 = A2 AND c2 و هر خروجی برابر ورودی‌اش XOR رقم نقلی‌ای است که به آن می‌رسد. Y0 فقط NOT A0 است.',
      'در مأموریت بعد چهار فلیپ‌فلاپ پشت این مدار می‌گذاری و یک شمارنده داری. جمع‌کنندهٔ واقعی با دو ورودی همین مدار است که همهٔ رقم‌های نقلی را یک‌جا حساب می‌کند.'],
    'Bit k flips when every lower bit is 1.', 'بیت k وقتی برعکس می‌شود که همهٔ بیت‌های پایین‌تر ۱ باشند.',
    'What does the incrementer give for A = 0111?', 'برای A = 0111 افزایننده چه می‌دهد؟',
    ['1000', '0111', '0110'], ['۱۰۰۰', '۰۱۱۱', '۰۱۱۰'], 0,
    'All three lower bits are 1, so the carry runs all the way up: 0111 + 1 = 1000.', 'هر سه بیت پایین ۱ هستند پس رقم نقلی تا بالا می‌رود: ۰۱۱۱ + ۱ = ۱۰۰۰.');

  LESSONS.B3 = X(
    'Counting and resetting', 'شمردن و ریست‌کردن',
    ['A binary counter adds 1 on every tick. Bit 0 always flips. Bit 1 flips when bit 0 is 1. Bit 2 flips when bits 1 <i>and</i> 0 are 1, and so on: it is an adder where the second operand is always 1.',
      'To <b>reset</b>, force every D input to 0 while RST = 1: AND each D with NOT RST. The reset is <i>synchronous</i>: it waits for the clock edge.',
      'After 1111 the counter wraps to 0000 because the carry out of bit 3 is simply dropped. This is your CPU\'s <b>program counter</b>.'],
    ['شمارندهٔ دودویی با هر تیک ۱ جمع می‌کند. بیت ۰ همیشه عوض می‌شود. بیت ۱ وقتی عوض می‌شود که بیت ۰ برابر ۱ باشد. بیت ۲ وقتی که بیت‌های ۱ <i>و</i> ۰ برابر ۱ باشند و همین‌طور بالاتر: جمع‌کننده‌ای که عملوند دومش همیشه ۱ است.',
      'برای <b>ریست</b>، تا وقتی RST = ۱ هر D را ۰ کن: هر D را با NOT RST ANDکن. ریست <i>همگام</i> است: منتظر لبهٔ کلاک می‌ماند.',
      'بعد از ۱۱۱۱ شمارنده به ۰۰۰۰ برمی‌گردد چون رقم نقلی بیت ۳ دور ریخته می‌شود. این همان <b>شمارندهٔ برنامه (PC)</b> در CPU توست.'],
    'Bit k toggles when all lower bits are 1.', 'بیت k وقتی عوض می‌شود که همهٔ بیت‌های پایین‌تر ۱ باشند.',
    'The counter shows 0111. What will it show after the next clock (RST = 0)?', 'شمارنده ۰۱۱۱ را نشان می‌دهد. بعد از کلاک بعدی (RST = ۰) چه می‌شود؟',
    ['1000', '0000', '1111'], ['۱۰۰۰', '۰۰۰۰', '۱۱۱۱'], 0,
    '7 + 1 = 8 = 1000: the carry flips bits 0, 1 and 2 back to 0 and bit 3 to 1.', '۷ + ۱ = ۸ = ۱۰۰۰: رقم نقلی بیت‌های ۰، ۱ و ۲ را ۰ و بیت ۳ را ۱ می‌کند.');

  LESSONS.B6 = X(
    'Seat your own ALU in the CPU', 'ALU خودت را در CPU بنشان',
    ['A real ALU also reports the <b>carry</b>. For addition C is the carry out of bit 3; for subtraction A − B is computed as A + NOT B + 1, and the carry out then means <i>no borrow</i> — so the flag C = 1 when A < B is its complement.',
      'Add / subtract share one adder: XOR every B bit with a SUB control (this flips B) and feed the same SUB into the first carry-in. That one trick turns an adder into an adder-subtractor.',
      'Unused op codes must not do random things: force the outputs to 0 for 101, 110, 111. Hidden defects often live in the codes nobody tests.',
      'When all 2048 rows pass, you can seat the circuit as the ALU of a 4-bit CPU. The CPU then pays your real gate count in transistors, and its clock speed follows the longest gate path of your circuit.'],
    ['یک ALU واقعی <b>رقم نقلی</b> را هم گزارش می‌کند. در جمع، C رقم نقلی بیت ۳ است؛ در تفریق A − B را به شکل A + NOT B + 1 حساب می‌کنند و رقم نقلی یعنی <i>قرض نداشتیم</i> — پس پرچم C = ۱ وقتی A < B است متمم آن است.',
      'جمع و تفریق یک جمع‌کننده را به اشتراک می‌گذارند: هر بیت B را با کنترل SUB، XOR کن (B را وارونه می‌کند) و همان SUB را به رقم نقلی ورودی اولین برش بده. با همین ترفند جمع‌کننده، جمع‌وتفریق‌کننده می‌شود.',
      'کدهای عمل بلااستفاده نباید کار تصادفی بکنند: برای ۱۰۱ و ۱۱۰ و ۱۱۱ خروجی‌ها را صفر کن. عیب‌های پنهان معمولاً در کدهایی هستند که کسی آزمایش نمی‌کند.',
      'وقتی هر ۲۰۴۸ ردیف درست بود می‌توانی مدار را به‌عنوان ALU یک CPU چهاربیتی بنشانی. آن‌وقت CPU تعداد ترانزیستور واقعی مدار تو را می‌پردازد و سرعت کلاکش از طولانی‌ترین مسیر گیت مدار تو می‌آید.'],
    'Subtract = add the inverted B plus 1.', 'تفریق = جمع با B وارونه به‌اضافهٔ ۱.',
    'In your ALU, A = 3 and B = 5 with OP = 001. What is C?', 'در ALU تو A = ۳ و B = ۵ با OP = ۰۰۱ است. C چند است؟',
    ['1 (borrow: A < B)', '0', 'Same as Y3'], ['۱ (قرض: A < B)', '۰', 'برابر Y3'], 0,
    '3 − 5 is negative, so the borrow flag C is 1 and Y = 14 (that is 3 − 5 + 16).', '۳ − ۵ منفی است، پس پرچم قرض C = ۱ می‌شود و Y = ۱۴ است (یعنی ۳ − ۵ + ۱۶).');

  LESSONS.B3b = X(
    'The ALU slice', 'برش ALU',
    ['An ALU does not contain a separate circuit for every operation. It computes <b>all</b> of them at once and a selector chooses which result leaves.', 'One bit of that machine is a <b>slice</b>: it takes A, B and a carry-in, and offers sum, AND, OR and XOR. The carry-out flows to the next slice.', 'Here you design one slice by hand. In the next mission you pack it as a block and chain four of them.'],
    ['ALU برای هر عمل یک مدار جدا ندارد. <b>همه</b> را هم‌زمان حساب می‌کند و یک انتخاب‌گر تعیین می‌کند کدام نتیجه بیرون برود.', 'یک بیت از آن ماشین یک <b>برش</b> است: A و B و رقم نقلی ورودی را می‌گیرد و مجموع، AND، OR و XOR می‌دهد. رقم نقلی خروجی به برش بعدی می‌رود.', 'اینجا یک برش را با دست طراحی می‌کنی. در مأموریت بعد آن را بلوک می‌کنی و چهار تا زنجیر می‌کنی.'],
    'Compute all results, then choose one with a multiplexer.', 'همهٔ نتیجه‌ها را حساب کن و بعد با مولتی‌پلکسر یکی را برگزین.',
    'With OP1 OP0 = 11, what does Y show?', 'با OP1 OP0 = ۱۱ چه چیزی روی Y می‌آید؟',
    ['A + B', 'A OR B', 'A XOR B'], ['A + B', 'A OR B', 'A XOR B'], 2,
    'Code 11 selects XOR in this ALU.', 'در این ALU کد ۱۱ را XOR می‌گیرد.');

  LESSONS.B4 = X(
    'The ALU: one circuit, many operations', 'ALU: یک مدار، چند عمل',
    ['The <b>ALU</b> (arithmetic logic unit) computes several operations in parallel and a <b>multiplexer</b> picks which result leaves, controlled by the opcode bits OP1 OP0.',
      'Per bit you need: sum (XOR, XOR), AND, OR, XOR, plus the carry chain for addition. A "bit-slice" holds all that for one bit; four slices make a 4-bit ALU. The CPU lab\'s ADD, AND, OR, XOR are exactly this.',
      'Choosing the operation is the same trick as choosing an instruction: a few control bits steer the data.'],
    ['<b>ALU</b> (واحد حساب و منطق) چند عمل را موازی حساب می‌کند و یک <b>مولتی‌پلکسر</b> با بیت‌های کد عمل OP1 OP0 انتخاب می‌کند کدام نتیجه بیرون برود.',
      'برای هر بیت لازم است: جمع (دو XOR)، AND، OR، XOR و زنجیرهٔ رقم نقلی برای جمع. «برش بیتی» همهٔ این‌ها را برای یک بیت دارد؛ چهار برش یک ALU ۴ بیتی می‌شود. ADD، AND، OR و XOR در آزمایشگاه CPU دقیقاً همین‌اند.',
      'انتخاب عمل همان ترفند انتخاب دستور است: چند بیت کنترلی داده را هدایت می‌کنند.'],
    'ALU = all operations computed, a mux selects one.', 'ALU = همهٔ عمل‌ها حساب می‌شوند و یک مولتی‌پلکسر یکی را انتخاب می‌کند.',
    'With OP = 11 (XOR) the adder part is still working. Why does that not matter?', 'با OP = ۱۱ (XOR) بخش جمع‌کننده هنوز کار می‌کند. چرا اشکالی ندارد؟',
    ['The mux ignores its result', 'It breaks the answer', 'It cannot run at the same time'], ['مولتی‌پلکسر نتیجه‌اش را نادیده می‌گیرد', 'جواب را خراب می‌کند', 'نمی‌تواند همزمان کار کند'], 0,
    'All results are always computed; only the selected one reaches Y. The unused ones just waste a little power.', 'همهٔ نتیجه‌ها همیشه حساب می‌شوند؛ فقط یکی که انتخاب شده به Y می‌رسد. بقیه کمی توان هدر می‌دهند.');

  LESSONS.B5 = X(
    'RAM: addressable memory', 'RAM: حافظهٔ آدرس‌پذیر',
    ['RAM is many registers plus two pieces of glue. A <b>decoder</b> turns the address into one active line, so only one cell is selected. A <b>multiplexer</b> sends the selected cell\'s value out when reading.',
      'Writing: SEL = WE AND (cell selected). Only that cell loads D on the clock tick; all the others hold. Reading needs no clock: Q simply follows the selected cell (asynchronous read).',
      'Your CPU\'s <code>LD</code>/<code>ST</code> use exactly this: the address picks the word, ST is the write enable. Real RAM does it with millions of cells.'],
    ['RAM چند ثبات به‌علاوهٔ دو چسب است. <b>دیکودر</b> آدرس را به یک خط فعال تبدیل می‌کند تا فقط یک خانه انتخاب شود. <b>مولتی‌پلکسر</b> هنگام خواندن مقدار خانهٔ انتخاب‌شده را بیرون می‌فرستد.',
      'نوشتن: SEL = WE AND (خانه انتخاب‌شده). فقط همان خانه با تیک کلاک D را می‌گیرد و بقیه نگه می‌دارند. خواندن کلاک نمی‌خواهد: Q همیشه دنبال خانهٔ انتخاب‌شده است (خواندن ناهمگام).',
      '<code>LD</code>/<code>ST</code> در CPU تو دقیقاً همین را می‌کنند: آدرس کلمه را انتخاب می‌کند و ST همان فعال‌ساز نوشتن است. RAM واقعی همین کار را با میلیون‌ها خانه می‌کند.'],
    'Decoder selects the cell, mux reads it, WE gates the write.', 'دیکودر خانه را انتخاب می‌کند، مولتی‌پلکسر می‌خواند، WE نوشتن را مجاز می‌کند.',
    'WE = 0 and a clock tick arrives with D = 1 at address 3. What changes?', 'WE = ۰ است و با D = ۱ روی آدرس ۳ یک تیک کلاک می‌آید. چه چیزی عوض می‌شود؟',
    ['Cell 3 becomes 1', 'Nothing', 'All cells become 1'], ['خانهٔ ۳ می‌شود ۱', 'هیچ چیز', 'همهٔ خانه‌ها ۱ می‌شوند'], 1,
    'Without write enable every SEL is 0, so every cell holds its value.', 'بدون فعال‌ساز نوشتن همهٔ SELها ۰ هستند و هر خانه مقدارش را نگه می‌دارد.');

  LESSONS.T0 = X(
    'Your first circuit: the NOT gate', 'اولین مدار: گیت NOT',
    ['A circuit is just parts joined by <b>wires</b>. The <b>switch</b> (input A) sends a 0 or a 1 along its wire, the <b>lamp</b> (output Y) shows what arrives. Click a switch to flip it.',
      'The <b>NOT</b> gate (an <i>inverter</i>) has one input and flips it: 0 becomes 1, 1 becomes 0. It is the simplest gate and costs only 2 transistors.',
      'To wire: press on a <b>dot on the right side</b> of a part (an output) and drag to a <b>dot on the left side</b> of another part (an input).'],
    ['مدار فقط چند قطعه است که با <b>سیم</b> به هم وصل شده‌اند. <b>کلید</b> (ورودی A) روی سیمش ۰ یا ۱ می‌فرستد و <b>لامپ</b> (خروجی Y) آنچه می‌رسد را نشان می‌دهد. روی کلید بزن تا عوض شود.',
      'گیت <b>NOT</b> (وارونه‌ساز) یک ورودی دارد و آن را برعکس می‌کند: ۰ می‌شود ۱ و ۱ می‌شود ۰. ساده‌ترین گیت است و فقط ۲ ترانزیستور خرج دارد.',
      'برای سیم‌کشی: روی <b>نقطهٔ سمت راست</b> یک قطعه (خروجی) بزن و بکش تا <b>نقطهٔ سمت چپ</b> قطعهٔ دیگر (ورودی).'],
    'NOT flips a bit: out = 1 − in.', 'NOT یک بیت را برعکس می‌کند: خروجی = ۱ − ورودی.',
    'The switch A is 1 and goes through a NOT gate. What does the lamp show?', 'کلید A روی ۱ است و از یک گیت NOT می‌گذرد. لامپ چه نشان می‌دهد؟',
    ['Off (0)', 'On (1)', 'It flickers'], ['خاموش (۰)', 'روشن (۱)', 'چشمک می‌زند'], 0,
    'NOT turns 1 into 0, so the lamp is off.', 'NOT مقدار ۱ را ۰ می‌کند، پس لامپ خاموش است.');

  LESSONS.L1 = X(
    'Logic gates: the AND gate', 'گیت‌های منطقی: گیت AND',
    ['Everything inside a computer is built from wires that carry either <b>0</b> (off) or <b>1</b> (on). A <b>logic gate</b> takes one or two such bits and produces one new bit.',
      'The <b>AND</b> gate outputs 1 only when <b>all</b> of its inputs are 1. Think of two switches in a row: current flows only if both are closed.',
      'A <b>truth table</b> lists every input combination with the output it gives. With 2 inputs there are 4 rows, with 3 inputs 8 rows. The checker tests exactly these rows.'],
    ['همه‌چیز داخل کامپیوتر از سیم‌هایی ساخته شده که یا <b>۰</b> (خاموش) یا <b>۱</b> (روشن) را حمل می‌کنند. <b>گیت منطقی</b> یک یا دو بیت می‌گیرد و یک بیت تازه می‌سازد.',
      'گیت <b>AND</b> فقط وقتی ۱ می‌دهد که <b>همهٔ</b> ورودی‌هایش ۱ باشند. دو کلید پشت سر هم را تصور کن: جریان فقط وقتی می‌رود که هر دو بسته باشند.',
      '<b>جدول درستی</b> همهٔ ترکیب‌های ورودی را با خروجی‌شان فهرست می‌کند. با ۲ ورودی ۴ ردیف داریم و با ۳ ورودی ۸ ردیف. بررسی‌کنندهٔ بازی همین ردیف‌ها را آزمایش می‌کند.'],
    'AND means “both”: the output is 1 only for input 11.', 'AND یعنی «هر دو»: خروجی فقط برای ورودی ۱۱ برابر ۱ است.',
    'What does AND give for inputs 1 and 0?', 'گیت AND برای ورودی‌های ۱ و ۰ چه می‌دهد؟',
    ['0', '1', 'It depends on the clock'], ['۰', '۱', 'به کلاک بستگی دارد'], 0,
    'AND needs every input to be 1. One input is 0, so the output is 0.', 'AND می‌خواهد همهٔ ورودی‌ها ۱ باشند. یکی ۰ است، پس خروجی ۰ می‌شود.');

  LESSONS.L1b = X(
    'Warm-up: NOT from NAND', 'گرم‌کن: ساختن NOT از NAND',
    ['A <b>NAND</b> gate is an AND followed by a NOT: its output is 0 only when both inputs are 1, and 1 in every other case. From this mission on you may only use NAND gates. That sounds limiting, but NAND is the building block of real chips.',
      'The trick is to give both inputs of a NAND the <b>same</b> signal. NAND(x, x) is 1 unless x is 1, which is exactly NOT x.',
      'One NAND costs 4 transistors, so this circuit has a par of 4. Next you will use the same idea to build XOR.'],
    ['گیت <b>NAND</b> یعنی AND و بعد NOT: فقط وقتی ۰ می‌دهد که هر دو ورودی ۱ باشند و در بقیهٔ حالت‌ها ۱. از این مأموریت به بعد فقط می‌توانی از گیت NAND استفاده کنی. محدودکننده به نظر می‌رسد ولی NAND آجر ساختمانی تراشه‌های واقعی است.',
      'ترفند این است که به هر دو ورودی NAND <b>یک</b> سیگنال بدهی. NAND(x, x) همیشه ۱ است مگر x برابر ۱ باشد، یعنی دقیقاً NOT x.',
      'یک NAND ۴ ترانزیستور هزینه دارد، پس حد استاندارد این مدار ۴ است. در مأموریت بعد با همین ایده XOR می‌سازی.'],
    'NAND with both inputs tied together is a NOT gate.', 'NAND که هر دو ورودی‌اش به هم وصل باشد، یک گیت NOT است.',
    'What does NAND(1, 1) give?', 'NAND(1, 1) چه می‌دهد؟',
    ['0', '1', 'It floats'], ['۰', '۱', 'معلق می‌ماند'], 0,
    'AND(1, 1) is 1 and NAND inverts it, so the result is 0.', 'AND(1, 1) برابر ۱ است و NAND آن را وارونه می‌کند، پس نتیجه ۰ است.');

  LESSONS.L1c = X(
    'AND from NAND only', 'ساختن AND فقط با NAND',
    ['A NAND gate is an AND followed by a NOT. If you add one more NOT behind it, the two NOTs cancel and you are left with a plain AND.',
      'You already know how to make a NOT out of a NAND (tie both inputs together), so the whole AND is just two NAND gates.',
      'Two gates of 4 transistors each: par 8. Notice that a real AND gate costs 6 transistors, so building AND from NAND is more expensive. The next mission does the same for OR.'],
    ['گیت NAND یعنی AND و بعد NOT. اگر یک NOT دیگر پشتش بگذاری، دو NOT همدیگر را خنثی می‌کنند و یک AND ساده می‌ماند.',
      'ساختن NOT از NAND را از قبل بلدی (هر دو ورودی را به هم وصل کن)، پس کل AND فقط دو گیت NAND است.',
      'دو گیت ۴ ترانزیستوری: حد استاندارد ۸. دقت کن که یک گیت AND واقعی ۶ ترانزیستور است، پس ساختن AND از NAND گران‌تر درمی‌آید. مرحلهٔ بعد همین کار را برای OR می‌کند.'],
    'NAND followed by a NAND with tied inputs is an AND.', 'NAND و بعد یک NAND با ورودی‌های به‌هم‌وصل، یک AND است.',
    'What does NAND(NAND(1, 1), NAND(1, 1)) give?', 'NAND(NAND(1, 1), NAND(1, 1)) چه می‌دهد؟',
    ['1', '0', 'It floats'], ['۱', '۰', 'معلق می‌ماند'], 0,
    'The inner NAND(1, 1) is 0. NAND(0, 0) is 1. So the result is 1, which equals 1 AND 1.', 'NAND داخلی (۱، ۱) برابر ۰ است. NAND(۰، ۰) برابر ۱ است. پس نتیجه ۱ است و با 1 AND 1 می‌خواند.');

  LESSONS.L1d = X(
    'OR from NAND only', 'ساختن OR فقط با NAND',
    ['“A or B” has a mirror twin: it is the same as “not (not A and not B)”. This is one of De Morgan\'s laws.',
      'So flip A and flip B first (two NAND gates with their inputs tied), then feed both to a NAND: it gives 0 only when both flipped signals are 1, i.e. when A and B are both 0.',
      'Three gates, 12 transistors. You have now built NOT, AND and OR from NAND alone, which is why NAND is called universal. Next: XOR.'],
    ['«A یا B» یک دوقلوی آینه‌ای دارد: همان «نه (نه‌A و نه‌B)» است. این یکی از قانون‌های دمورگان است.',
      'پس اول A و B را وارونه کن (دو NAND با ورودی‌های به‌هم‌وصل) و بعد هر دو را به یک NAND بده: فقط وقتی ۰ می‌دهد که هر دو سیگنال وارونه ۱ باشند، یعنی A و B هر دو ۰ باشند.',
      'سه گیت، ۱۲ ترانزیستور. حالا NOT و AND و OR را فقط با NAND ساخته‌ای و برای همین به NAND می‌گویند جامع. مرحلهٔ بعد: XOR.'],
    'OR = NAND of the two inverted inputs (De Morgan).', 'OR یعنی NAND دو ورودی وارونه‌شده (دمورگان).',
    'For A = 0 and B = 1, what do the two inverted signals NOT A and NOT B look like before the last NAND?', 'برای A = 0 و B = 1، دو سیگنال وارونهٔ NOT A و NOT B پیش از NAND آخر چه هستند؟',
    ['1 and 0', '0 and 1', '1 and 1'], ['۱ و ۰', '۰ و ۱', '۱ و ۱'], 0,
    'NOT 0 = 1 and NOT 1 = 0, so the last NAND sees 1 and 0 and returns 1, which is 0 OR 1.', 'NOT ۰ = ۱ و NOT ۱ = ۰، پس NAND آخر ۱ و ۰ را می‌بیند و ۱ برمی‌گرداند که برابر 0 OR 1 است.');

  LESSONS.L2 = X(
    'NAND: the universal gate', 'NAND: گیت همه‌کاره',
    ['<b>NAND</b> means “NOT AND”: the exact opposite of AND. It outputs 0 only when both inputs are 1.',
      'NAND is <b>universal</b>: using only NAND gates you can build NOT, AND, OR, XOR… any circuit at all. Real chips lean on this because a NAND needs just 4 transistors.',
      'Two tricks: tie both inputs of a NAND together and it becomes a <b>NOT</b>. For XOR, compute N = NAND(A, B) once and reuse it twice: P = NAND(A, N), Q = NAND(B, N), Y = NAND(P, Q).'],
    ['<b>NAND</b> یعنی «نقیضِ AND»: دقیقاً برعکس AND. فقط وقتی ۰ می‌دهد که هر دو ورودی ۱ باشند.',
      'NAND <b>جامع</b> است: فقط با گیت NAND می‌توانی NOT، AND، OR، XOR و هر مدار دیگری بسازی. تراشه‌های واقعی هم به همین دلیل زیاد از آن استفاده می‌کنند، چون NAND فقط ۴ ترانزیستور می‌خواهد.',
      'دو ترفند: دو ورودی NAND را به هم وصل کنی <b>NOT</b> می‌شود. برای XOR یک بار N = NAND(A, B) را بساز و دو بار استفاده کن: P = NAND(A, N)، Q = NAND(B, N)، Y = NAND(P, Q).'],
    'Any circuit can be built from NAND alone.', 'هر مداری را می‌شود فقط با NAND ساخت.',
    'What do you get if you wire both inputs of a NAND to the same signal?', 'اگر هر دو ورودی یک NAND را به یک سیگنال وصل کنی چه می‌شود؟',
    ['A NOT gate', 'An AND gate', 'An OR gate'], ['یک گیت NOT', 'یک گیت AND', 'یک گیت OR'], 0,
    'NAND(x, x) is 0 when x = 1 and 1 when x = 0: it inverts x.', 'NAND(x, x) وقتی x=1 است ۰ می‌شود و وقتی x=0 است ۱: یعنی x را وارونه می‌کند.');

  LESSONS.L2b = X(
    'Equality: XNOR', 'برابری: XNOR',
    ['XNOR answers a simple question: are these two bits the <b>same</b>? It is the opposite of XOR, which asks “are they different?”.', 'Comparators, parity checkers and address decoders all start from this one-bit equality test.', 'You already know the trick for the last step: a NAND with both inputs tied together is a NOT. Put one after your XOR.'],
    ['XNOR به یک پرسش ساده جواب می‌دهد: آیا این دو بیت <b>یکسان</b> هستند؟ این گیت عکس XOR است که می‌پرسد «آیا متفاوت‌اند؟».', 'مقایسه‌گرها، بررسی‌کننده‌های توازن و رمزگشاهای آدرس همه از همین آزمون برابری یک‌بیتی شروع می‌شوند.', 'ترفند آخرش را از قبل می‌دانی: NAND که هر دو ورودی‌اش به هم وصل باشد یک NOT است. یکی بعد از XOR بگذار.'],
    'XNOR = 1 when the two inputs are equal.', 'XNOR وقتی ۱ است که دو ورودی برابر باشند.',
    'What does XNOR give for inputs 1 and 1?', 'XNOR برای ورودی‌های ۱ و ۱ چه می‌دهد؟',
    ['0', '1', 'It depends on the order'], ['۰', '۱', 'به ترتیب بستگی دارد'], 1,
    'Both bits are the same, so XNOR gives 1.', 'هر دو بیت یکسان‌اند، پس XNOR برابر ۱ می‌شود.');

  LESSONS.L3 = X(
    'Adding bits: the half adder', 'جمع کردن بیت‌ها: نیم‌جمع‌کننده',
    ['Binary addition is like decimal addition with only two digits: 0+0=0, 0+1=1, 1+0=1 and <b>1+1=10</b> (write 0, carry 1 to the next column).',
      'So an adder needs two outputs: <b>S</b> (the digit you write down) and <b>C</b> (the carry you pass on). S is 1 when the inputs differ, which is exactly <b>XOR</b>. C is 1 only when both are 1, which is <b>AND</b>.',
      'A circuit that adds two single bits is a <b>half adder</b>. It is the first step towards an ALU.'],
    ['جمع دودویی مثل جمع ده‌دهی است، فقط با دو رقم: ۰+۰=۰، ۰+۱=۱، ۱+۰=۱ و <b>۱+۱=۱۰</b> (۰ را بنویس و ۱ را به ستون بعدی ببر).',
      'پس جمع‌کننده دو خروجی لازم دارد: <b>S</b> (رقمی که می‌نویسی) و <b>C</b> (رقم نقلی که به ستون بعد می‌دهی). S وقتی ۱ است که ورودی‌ها فرق کنند، یعنی <b>XOR</b>. C فقط وقتی ۱ است که هر دو ۱ باشند، یعنی <b>AND</b>.',
      'مداری که دو بیت را جمع می‌کند <b>نیم‌جمع‌کننده</b> نام دارد. اولین قدم به‌سوی ALU است.'],
    'Sum = XOR, Carry = AND.', 'حاصل‌جمع = XOR، رقم نقلی = AND.',
    'In binary 1 + 1 gives…', 'در دودویی ۱ + ۱ می‌شود…',
    ['S = 0, C = 1', 'S = 1, C = 0', 'S = 1, C = 1'], ['S = ۰ و C = ۱', 'S = ۱ و C = ۰', 'S = ۱ و C = ۱'], 0,
    '1 + 1 = 10 in binary: the written digit is 0 and the carry is 1.', '۱ + ۱ در دودویی ۱۰ است: رقم نوشته‌شده ۰ و رقم نقلی ۱.');

  LESSONS.L3b = X(
    'Subtraction needs a borrow', 'تفریق به قرض نیاز دارد',
    ['The half adder gave you a sum and a carry. Subtraction has the same shape: a <b>difference</b> bit and a <b>borrow</b> bit.', 'The difference bit is again XOR. The borrow appears in only one case: taking 1 away from 0 (0 - 1), where you must borrow from the next column.', 'Later the ALU will subtract by adding the inverse instead, but this circuit shows why that trick is needed.'],
    ['نیم‌جمع‌کننده یک مجموع و یک رقم نقلی می‌داد. تفریق همین شکل را دارد: یک بیت <b>تفاضل</b> و یک بیت <b>قرض</b>.', 'بیت تفاضل دوباره XOR است. قرض فقط در یک حالت پیش می‌آید: کم‌کردن ۱ از ۰ (۰ − ۱)، که باید از ستون بعدی قرض بگیری.', 'بعداً ALU به‌جای تفریق، وارونه را جمع می‌کند، ولی این مدار نشان می‌دهد چرا به آن ترفند نیاز است.'],
    'Borrow = (NOT A) AND B.', 'قرض = (NOT A) AND B.',
    'For A = 0 and B = 1, what are D and Bo?', 'برای A=۰ و B=۱، مقدار D و Bo چیست؟',
    ['D = 1, Bo = 1', 'D = 0, Bo = 1', 'D = 1, Bo = 0'], ['D=۱ و Bo=۱', 'D=۰ و Bo=۱', 'D=۱ و Bo=۰'], 0,
    '0 - 1 is odd, so D = 1, and you need a borrow, so Bo = 1.', '۰ − ۱ فرد است پس D=۱، و قرض لازم است پس Bo=۱.');

  LESSONS.L4 = X(
    'The full adder', 'تمام‌جمع‌کننده',
    ['To add numbers with several bits, each column must also add the <b>carry</b> that arrives from the column on its right. That makes three inputs: A, B and Cin (<b>c</b>arry <b>in</b>). The two outputs are the sum bit S and Cout (carry <b>out</b>), the carry handed to the next column.',
      'A <b>full adder</b> is two half adders in a row plus an OR gate that merges their two carries.',
      'Chain eight full adders (each carry-out into the next carry-in) and you can add two 8-bit numbers. That chain is the adder inside your CPU’s ALU.'],
    ['برای جمع عددهای چندبیتی، هر ستون باید <b>رقم نقلی</b> ستون سمت راست را هم جمع کند. پس سه ورودی داریم: A و B و Cin (رقم نقلی ورودی، از carry in). دو خروجی هم داریم: بیت مجموع S و Cout (رقم نقلی خروجی)، همان رقمی که به ستون بعدی می‌رسد.',
      '<b>تمام‌جمع‌کننده</b> یعنی دو نیم‌جمع‌کننده پشت سر هم، به‌اضافهٔ یک گیت OR که دو رقم نقلی را یکی می‌کند.',
      'هشت تمام‌جمع‌کننده را زنجیر کن (خروجی نقلی هرکدام به ورودی نقلی بعدی) تا دو عدد ۸ بیتی را جمع کنی. این زنجیره همان جمع‌کنندهٔ داخل ALU پردازندهٔ توست.'],
    'Full adder = 2 half adders + OR. Chain them to add bigger numbers.', 'تمام‌جمع‌کننده = ۲ نیم‌جمع‌کننده + OR. زنجیرشان کن تا عددهای بزرگ‌تر را جمع کنی.',
    'How many full adders do you chain to add two 8-bit numbers?', 'برای جمع دو عدد ۸ بیتی چند تمام‌جمع‌کننده زنجیر می‌کنی؟',
    ['4', '8', '16'], ['۴', '۸', '۱۶'], 1,
    'One per bit column: 8 columns, 8 full adders.', 'برای هر ستون بیت یکی: ۸ ستون، ۸ تمام‌جمع‌کننده.');

  LESSONS.L5 = X(
    'The multiplexer: a data switch', 'مولتی‌پلکسر: کلید انتخاب داده',
    ['A <b>multiplexer</b> (mux) is a selector: a control input <b>S</b> decides which of the data inputs reaches the output, like a railway switch choosing a track.',
      'Muxes are everywhere inside a CPU: choosing which register feeds the ALU, or whether the next PC is “current + 1” or a jump address.',
      'Build it as <b>(A AND NOT S) OR (B AND S)</b>. Only one of the two AND gates can be active at a time, so the OR just passes the winner.'],
    ['<b>مولتی‌پلکسر</b> (mux) یک انتخاب‌گر است: ورودی کنترل <b>S</b> تعیین می‌کند کدام ورودی داده به خروجی برسد، مثل سوزن راه‌آهن که مسیر را انتخاب می‌کند.',
      'مولتی‌پلکسر همه‌جای CPU هست: انتخاب اینکه کدام رجیستر به ALU برود، یا اینکه PC بعدی «فعلی + ۱» باشد یا آدرس پرش.',
      'آن را به‌صورت <b>(A AND NOT S) OR (B AND S)</b> بساز. فقط یکی از دو AND می‌تواند فعال باشد، پس OR فقط برنده را رد می‌کند.'],
    'S picks the input: S = 0 passes A, S = 1 passes B.', 'S ورودی را انتخاب می‌کند: S=۰ یعنی A، S=۱ یعنی B.',
    'With S = 1, the output Y equals…', 'وقتی S = ۱ باشد خروجی Y برابر است با…',
    ['A', 'B', 'Always 0'], ['A', 'B', 'همیشه ۰'], 1,
    'S = 1 selects the second data input, B.', 'S=۱ ورودی دوم یعنی B را انتخاب می‌کند.');

  LESSONS.L5b = X(
    'Demultiplexer: one in, many out', 'دی‌مولتی‌پلکسر: یک ورودی، چند خروجی',
    ['A multiplexer picks one of many inputs. Its mirror image, the <b>demultiplexer</b>, sends one input to one of many outputs.', 'The select line S works like a railway switch: it decides which output receives the signal, and every other output stays 0.', 'Memory uses exactly this idea to deliver the write signal to only the cell you chose.'],
    ['مولتی‌پلکسر یکی از چند ورودی را برمی‌گزیند. تصویر آینه‌ای آن، <b>دی‌مولتی‌پلکسر</b>، یک ورودی را به یکی از چند خروجی می‌فرستد.', 'خط انتخاب S مثل سوزن راه‌آهن کار می‌کند: تعیین می‌کند کدام خروجی سیگنال را بگیرد و بقیه خروجی‌ها ۰ می‌مانند.', 'حافظه دقیقاً از همین ایده استفاده می‌کند تا سیگنال نوشتن فقط به خانهٔ انتخاب‌شده برسد.'],
    'Demux: Yk = A AND (S = k).', 'دی‌مولتی‌پلکسر: Yk = A AND (S = k).',
    'With S = 1 and A = 1, which output is 1?', 'با S=۱ و A=۱ کدام خروجی ۱ است؟',
    ['Y0', 'Y1', 'Both'], ['Y0', 'Y1', 'هر دو'], 1,
    'S = 1 selects Y1, so Y1 follows A and Y0 stays 0.', 'S=۱ خروجی Y1 را انتخاب می‌کند، پس Y1 از A پیروی می‌کند و Y0 صفر می‌ماند.');

  LESSONS.L6 = X(
    'The decoder: from a number to one wire', 'دیکودر: از یک عدد به یک سیم',
    ['A <b>decoder</b> turns an n-bit number into 2ⁿ lines where <b>exactly one</b> is on (“one-hot”). Two bits give four lines.',
      'A CPU’s control unit uses a decoder on the opcode bits: the number in the instruction switches on the single operation (ADD, JMP, …) it asks for.',
      'Each output is one AND of the inputs or their inverses (NOT). For example Y3 = A1 AND A0, and Y0 = NOT A1 AND NOT A0.'],
    ['<b>دیکودر</b> یک عدد n بیتی را به ۲ به توان n خط تبدیل می‌کند که <b>دقیقاً یکی</b> روشن است («تک‌داغ»). دو بیت چهار خط می‌دهد.',
      'واحد کنترل CPU روی بیت‌های اپکد یک دیکودر دارد: عدد داخل دستور، همان یک عملیاتی (ADD، JMP و …) را که می‌خواهد روشن می‌کند.',
      'هر خروجی یک AND از ورودی‌ها یا وارونه‌شان (NOT) است. مثلاً Y3 = A1 AND A0 و Y0 = NOT A1 AND NOT A0.'],
    'A decoder = “which number is this?” as one lit wire.', 'دیکودر یعنی «این چه عددی است؟» به‌صورت یک سیم روشن.',
    'With A1A0 = 10 (two), which output turns on?', 'وقتی A1A0 = ۱۰ (دو) باشد کدام خروجی روشن می‌شود؟',
    ['Y1', 'Y2', 'Y3'], ['Y1', 'Y2', 'Y3'], 1,
    'Binary 10 is the number 2, so output Y2 is the one that lights up.', 'دودویی ۱۰ همان عدد ۲ است، پس خروجی Y2 روشن می‌شود.');

  LESSONS.L7 = X(
    'Designing logic from a rule', 'ساختن مدار از روی یک قاعده',
    ['Gates let you express any rule. <b>Majority of three</b> is true when at least two inputs are true.',
      'A dependable method: write the truth table, find the rows where the output is 1, write each as an AND, join them with OR. Then look for simplifications that use fewer gates, because fewer gates means fewer transistors.',
      'Majority logic shows up in carry circuits and in fault-tolerant hardware, where three copies of a unit “vote” and one broken copy is outvoted.'],
    ['گیت‌ها هر قاعده‌ای را بیان می‌کنند. <b>اکثریت از سه</b> وقتی درست است که دست‌کم دو ورودی درست باشند.',
      'یک روش مطمئن: جدول درستی را بنویس، ردیف‌هایی را که خروجی ۱ است پیدا کن، هرکدام را یک AND کن و همه را با OR به هم بزن. بعد دنبال ساده‌سازی بگرد تا گیت کمتری لازم شود، چون گیت کمتر یعنی ترانزیستور کمتر.',
      'منطق اکثریت در مدار رقم نقلی و در سخت‌افزار مقاوم در برابر خطا دیده می‌شود، جایی که سه نسخه از یک واحد «رأی می‌دهند» و یک نسخهٔ خراب کم می‌آورد.'],
    'Truth table → rows with 1 → AND each → OR them → simplify.', 'جدول درستی ← ردیف‌های ۱ ← هرکدام یک AND ← OR همه ← ساده‌سازی.',
    'Inputs A=1, B=0, C=1: what is the majority output?', 'ورودی‌های A=۱، B=۰، C=۱: خروجی اکثریت چیست؟',
    ['0', '1', 'Undefined'], ['۰', '۱', 'نامعلوم'], 1,
    'Two of the three inputs are 1, which is a majority.', 'دو تا از سه ورودی ۱ هستند، یعنی اکثریت.');

  LESSONS.L7b = X(
    'Simplify: ignore what does not matter', 'ساده‌سازی: آنچه مهم نیست را نادیده بگیر',
    ['A circuit does not have to look at every input in every case. Sometimes an input never changes the answer, and you can leave it out.', 'Here D0 does not matter: 10 and 11 differ only in D0, and both are invalid. Spotting such patterns makes circuits smaller and cheaper.', 'Hardware designers call this <b>minimizing</b> a circuit. Fewer gates mean less area, less power and a faster chip.'],
    ['مدار لازم نیست در هر حالت به همهٔ ورودی‌ها نگاه کند. گاهی یک ورودی هیچ‌وقت جواب را عوض نمی‌کند و می‌شود آن را کنار گذاشت.', 'اینجا D0 مهم نیست: ۱۰ و ۱۱ فقط در D0 فرق دارند و هر دو نامعتبرند. دیدن چنین الگوهایی مدار را کوچک‌تر و ارزان‌تر می‌کند.', 'طراحان سخت‌افزار به این کار <b>کمینه‌سازی</b> می‌گویند. گیت کمتر یعنی مساحت و توان کمتر و تراشهٔ سریع‌تر.'],
    'Drop an input when it never changes the answer.', 'ورودی‌ای که هرگز جواب را عوض نمی‌کند حذف کن.',
    'Which input is not needed for “10 or more”?', 'برای «۱۰ یا بیشتر» کدام ورودی لازم نیست؟',
    ['D3', 'D2', 'D0'], ['D3', 'D2', 'D0'], 2,
    'D3 and D2/D1 decide it. D0 only switches between neighbours such as 10 and 11, which give the same answer.', 'D3 و D2/D1 تعیین می‌کنند. D0 فقط بین همسایه‌هایی مثل ۱۰ و ۱۱ عوض می‌شود که جواب یکسان دارند.');

  LESSONS.L7c = X(
    'Priority: the highest wins', 'اولویت: بالاترین برنده است',
    ['When several requests arrive together a computer must pick one. A <b>priority encoder</b> always answers with the highest-numbered active input.', 'Interrupt controllers work this way: if the keyboard and the timer both ask, the more important one is served first.', 'The valid bit V says whether anybody asked at all, because Y = 00 alone could also mean that input 0 was pressed.'],
    ['وقتی چند درخواست با هم می‌رسند کامپیوتر باید یکی را برگزیند. <b>رمزگذار اولویت</b> همیشه شمارهٔ بالاترین ورودی فعال را جواب می‌دهد.', 'کنترل‌کنندهٔ وقفه همین‌طور کار می‌کند: اگر صفحه‌کلید و زمان‌سنج با هم درخواست بدهند، مهم‌تر اول سرویس می‌گیرد.', 'بیت معتبر V می‌گوید اصلاً کسی درخواست داده یا نه، چون Y=۰۰ تنها می‌تواند به معنی فشرده‌شدن ورودی ۰ هم باشد.'],
    'The highest active input wins; V says whether any input is active.', 'بالاترین ورودی فعال برنده است؛ V می‌گوید ورودی فعالی هست یا نه.',
    'I3 and I1 are both pressed. What is Y1Y0?', 'I3 و I1 هر دو فشرده‌اند. Y1Y0 چیست؟',
    ['11', '01', '10'], ['۱۱', '۰۱', '۱۰'], 0,
    'I3 has the highest priority, so the code is 3 = 11.', 'I3 بالاترین اولویت را دارد، پس کد ۳ یعنی ۱۱ است.');

  LESSONS.L7d = X(
    'Are the two numbers equal?', 'دو عدد برابرند؟',
    ['Two numbers are equal when every bit matches. Two single bits match when they are the same, which is exactly what an XNOR gate tells you.',
      'Check the high bits with one XNOR and the low bits with another, then ask “both matched?” with an AND.',
      'This is half of the comparator in the next mission, and the same idea is how a CPU decides whether two registers are equal.'],
    ['دو عدد وقتی برابرند که همهٔ بیت‌هایشان یکی باشد. دو بیت وقتی یکی‌اند که یکسان باشند و XNOR دقیقاً همین را می‌گوید.',
      'بیت‌های بالا را با یک XNOR و بیت‌های پایین را با XNOR دیگری بسنج و بعد با یک AND بپرس «هر دو یکی بودند؟».',
      'این نیمهٔ مقایسه‌گر مرحلهٔ بعد است و CPU هم همین‌طور تشخیص می‌دهد دو ثبات برابرند یا نه.'],
    'Equal numbers = every bit pair matches (XNOR) AND-ed together.', 'عددهای برابر یعنی هر جفت بیت یکی باشد (XNOR) و همه با AND ترکیب شوند.',
    'For A1A0 = 10 and B1B0 = 11, what do the two XNORs give?', 'برای A1A0 = 10 و B1B0 = 11 دو XNOR چه می‌دهند؟',
    ['1 and 0', '0 and 0', '1 and 1'], ['۱ و ۰', '۰ و ۰', '۱ و ۱'], 0,
    'The high bits (1, 1) match so that XNOR is 1. The low bits (0, 1) differ so that XNOR is 0. The AND is 0: not equal.', 'بیت‌های بالا (۱، ۱) یکی‌اند پس XNOR اول ۱ است. بیت‌های پایین (۰، ۱) فرق دارند پس XNOR دوم ۰ است. AND برابر ۰ می‌شود: برابر نیستند.');

  LESSONS.L8 = X(
    'Comparing numbers', 'مقایسهٔ عددها',
    ['To compare two binary numbers, start at the <b>most significant bit</b>. If those bits differ, they decide the answer; if they match, look at the next bit.',
      'Two bits are equal exactly when <b>XNOR</b> gives 1. The numbers are equal only if every bit pair is equal. A is greater if the high bit wins, or the high bits tie and the low bit wins.',
      'Your CPU’s <b>CMP</b> instruction does the same job: it compares and records the answer in the flags Z (equal) and C (less than).'],
    ['برای مقایسهٔ دو عدد دودویی از <b>پرارزش‌ترین بیت</b> شروع کن. اگر آن بیت‌ها فرق داشتند همان تصمیم می‌گیرد؛ اگر برابر بودند سراغ بیت بعدی برو.',
      'دو بیت دقیقاً وقتی برابرند که <b>XNOR</b> مقدار ۱ بدهد. عددها فقط وقتی برابرند که همهٔ جفت‌بیت‌ها برابر باشند. A بزرگ‌تر است اگر بیت بالا ببرد، یا بیت‌های بالا مساوی باشند و بیت پایین ببرد.',
      'دستور <b>CMP</b> در CPU تو همین کار را می‌کند: مقایسه می‌کند و جواب را در پرچم‌های Z (برابر) و C (کوچک‌تر) ثبت می‌کند.'],
    'Compare from the top bit down; XNOR tests equality of a bit pair.', 'از بیت بالا شروع کن؛ XNOR برابری یک جفت‌بیت را می‌سنجد.',
    'A = 10 (two) and B = 01 (one). Which lamp lights?', 'A = ۱۰ (دو) و B = ۰۱ (یک). کدام لامپ روشن می‌شود؟',
    ['GT', 'EQ', 'LT'], ['GT', 'EQ', 'LT'], 0,
    'A is larger than B, so GT (greater than) is on.', 'A از B بزرگ‌تر است، پس GT (بزرگ‌تر) روشن می‌شود.');

  LESSONS.L9 = X(
    'Parity: detecting errors', 'توازن: تشخیص خطا',
    ['A <b>parity bit</b> is an extra bit added to data so that the total count of 1s is always even (or always odd). If one bit flips in memory or on a wire, the parity no longer matches and the error is caught.',
      '<b>XOR</b> is perfect for this: the XOR of many bits is 1 exactly when the number of 1s is odd. Chain XORs: pairs first, then combine the pairs.',
      'Real memories (ECC RAM), serial links and storage use this idea, in stronger forms.'],
    ['<b>بیت توازن</b> بیت اضافه‌ای است که به داده می‌چسبد تا تعداد کل ۱ها همیشه زوج (یا همیشه فرد) شود. اگر یک بیت در حافظه یا روی سیم برگردد، توازن دیگر نمی‌خواند و خطا گرفته می‌شود.',
      '<b>XOR</b> برای این کار عالی است: XOR چند بیت دقیقاً وقتی ۱ است که تعداد ۱ها فرد باشد. XORها را زنجیر کن: اول جفت‌ها و بعد ترکیب جفت‌ها.',
      'حافظه‌های واقعی (ECC)، ارتباط‌های سریال و ذخیره‌سازی همین ایده را در شکل قوی‌تر به کار می‌برند.'],
    'XOR of bits = “is the count of 1s odd?”', 'XOR چند بیت = «آیا تعداد ۱ها فرد است؟»',
    'Inputs 1, 1, 0, 0: what is P?', 'ورودی‌های ۱، ۱، ۰، ۰: خروجی P چیست؟',
    ['0', '1', 'Cannot tell'], ['۰', '۱', 'معلوم نیست'], 0,
    'There are two 1s, an even count, so the parity output is 0.', 'دو تا ۱ داریم، تعداد زوج، پس خروجی توازن ۰ است.');

  // ------------------------------------------------------------------ Era 2: memory
  LESSONS.L9b = X(
    'Gray code: one step, one bit', 'کد گری: هر گام یک بیت',
    ['In ordinary binary, going from 3 (011) to 4 (100) flips three bits at once. A sensor that reads in the middle of the change can see a wrong number such as 111.', '<b>Gray code</b> numbers the steps so that neighbours differ in exactly one bit. Rotary encoders in robots and mice use it.', 'To use the value you convert it back to binary, and the conversion is a chain of XORs.'],
    ['در دودویی معمولی، رفتن از ۳ (۰۱۱) به ۴ (۱۰۰) سه بیت را با هم عوض می‌کند. حسگری که وسط تغییر می‌خواند ممکن است عدد اشتباهی مثل ۱۱۱ ببیند.', '<b>کد گری</b> گام‌ها را طوری شماره‌گذاری می‌کند که همسایه‌ها دقیقاً در یک بیت فرق داشته باشند. انکودرهای چرخشی ربات‌ها و ماوس‌ها از آن استفاده می‌کنند.', 'برای استفاده از مقدار باید آن را به دودویی برگردانی و این تبدیل زنجیره‌ای از XOR است.'],
    'Binary bit = previous binary bit XOR Gray bit.', 'بیت دودویی = بیت دودویی قبلی XOR بیت گری.',
    'Gray code 110: what is the binary value?', 'کد گری ۱۱۰: مقدار دودویی چیست؟',
    ['100', '110', '101'], ['۱۰۰', '۱۱۰', '۱۰۱'], 0,
    'B2 = 1, B1 = 1 XOR 1 = 0, B0 = 0 XOR 0 = 0, so 100 (four).', 'B2=۱، B1 = ۱ XOR ۱ = ۰، B0 = ۰ XOR ۰ = ۰، پس ۱۰۰ (چهار).');

  LESSONS.S1 = X(
    'Memory from feedback: the SR latch', 'حافظه از بازخورد: لچ SR',
    ['Until now every output depended only on the <i>present</i> inputs (<b>combinational</b> logic). Memory needs <b>feedback</b>: an output wired back into an input, so the circuit can hold its own state.',
      'Two NOR gates feeding each other form an <b>SR latch</b>. <b>S</b> (set) forces Q = 1, <b>R</b> (reset) forces Q = 0, and when both are 0 the loop simply keeps the old value. That is one bit of memory.',
      'Never raise S and R together in a real latch: the result is not well defined.'],
    ['تا اینجا هر خروجی فقط به ورودی‌های <i>همین لحظه</i> بستگی داشت (منطق <b>ترکیبی</b>). حافظه <b>بازخورد</b> می‌خواهد: خروجی‌ای که به ورودی برگردد تا مدار حالت خودش را نگه دارد.',
      'دو گیت NOR که به هم وصل‌اند یک <b>لچ SR</b> می‌سازند. <b>S</b> (Set) خروجی Q را ۱ می‌کند، <b>R</b> (Reset) آن را ۰ می‌کند و وقتی هر دو ۰ باشند حلقه همان مقدار قبلی را نگه می‌دارد. این یک بیت حافظه است.',
      'در لچ واقعی هرگز S و R را هم‌زمان ۱ نکن: نتیجه معلوم نیست.'],
    'Feedback = memory. With S = R = 0 the latch remembers.', 'بازخورد = حافظه. با S=R=۰ لچ به یاد می‌سپارد.',
    'Q was just set to 1. Now S = 0 and R = 0. Q is…', 'Q همین الان ۱ شده است. حالا S=۰ و R=۰. مقدار Q…',
    ['0', '1 (it remembers)', 'Random'], ['۰', '۱ (به یاد می‌سپارد)', 'تصادفی'], 1,
    'With both inputs 0 the loop holds the last value.', 'وقتی هر دو ورودی ۰ باشند حلقه آخرین مقدار را نگه می‌دارد.');

  LESSONS.S1b = X(
    'The data latch: remember on command', 'لچ داده: به فرمان به یاد بسپار',
    ['The SR latch remembers, but you must drive S and R carefully and never use both together. A <b>gated D latch</b> fixes that with one data input D and one enable input E.', 'While E = 1 the latch is “transparent”: Q simply follows D. When E falls to 0 the latch closes and keeps whatever D was at that moment.', 'Registers and memory cells are built from this idea. The flip-flop in the next missions adds a clock edge on top.'],
    ['لچ SR حافظه دارد ولی باید S و R را با دقت بدهی و هرگز با هم نزنی. <b>لچ D با فعال‌ساز</b> این مشکل را با یک ورودی داده D و یک ورودی فعال‌ساز E حل می‌کند.', 'تا وقتی E=۱ است لچ «شفاف» است: Q فقط از D پیروی می‌کند. وقتی E به ۰ می‌افتد لچ بسته می‌شود و هر چه D در آن لحظه بود را نگه می‌دارد.', 'ثبات‌ها و خانه‌های حافظه از همین ایده ساخته می‌شوند. فلیپ‌فلاپ در مأموریت‌های بعدی لبهٔ ساعت را هم به آن اضافه می‌کند.'],
    'D latch: E = 1 copies D, E = 0 remembers.', 'لچ D: E=۱ یعنی کپی D، E=۰ یعنی به‌یادسپاری.',
    'E = 0 and D changes from 0 to 1. What happens to Q?', 'E=۰ است و D از ۰ به ۱ می‌رود. Q چه می‌شود؟',
    ['Q follows D', 'Q does not change', 'Q becomes 0'], ['Q از D پیروی می‌کند', 'Q تغییر نمی‌کند', 'Q صفر می‌شود'], 1,
    'With E = 0 the latch is closed and ignores D.', 'وقتی E=۰ است لچ بسته است و D را نادیده می‌گیرد.');

  LESSONS.S2 = X(
    'The clock and the flip-flop', 'کلاک و فلیپ‌فلاپ',
    ['A <b>clock</b> is a steady pulse that tells the whole circuit <i>when</i> to update. A <b>D flip-flop</b> (DFF) copies its D input into Q only at the <b>rising edge</b> of the clock (0 → 1) and holds it until the next edge.',
      'This makes everything <b>synchronous</b>: all parts change together, in step. That is why a CPU can run at billions of ticks per second without chaos.',
      'To <b>toggle</b> (flip on every tick while T = 1), feed Q back to D through an XOR with T: D = T XOR Q.'],
    ['<b>کلاک</b> یک پالس منظم است که به کل مدار می‌گوید <i>کِی</i> به‌روز شود. <b>فلیپ‌فلاپ D</b> (DFF) فقط در <b>لبهٔ بالارونده</b> کلاک (۰ ← ۱) ورودی D را در Q کپی می‌کند و تا لبهٔ بعدی نگه می‌دارد.',
      'این کار همه‌چیز را <b>همگام</b> می‌کند: همهٔ بخش‌ها با هم و هم‌قدم تغییر می‌کنند. به همین دلیل CPU می‌تواند میلیاردها تیک در ثانیه را بدون هرج‌ومرج اجرا کند.',
      'برای <b>وارونه‌شدن</b> (در هر تیک وقتی T=۱) خروجی Q را از طریق XOR با T به D برگردان: D = T XOR Q.'],
    'A flip-flop changes only on the clock edge, never in between.', 'فلیپ‌فلاپ فقط روی لبهٔ کلاک تغییر می‌کند، نه بین دو لبه.',
    'A DFF has D = 1, but the clock has not ticked yet. Q is…', 'یک DFF ورودی D=۱ دارد ولی کلاک هنوز نزده است. Q برابر است با…',
    ['1 immediately', 'Still its old value', 'Always 0'], ['فوراً ۱', 'هنوز مقدار قبلی', 'همیشه ۰'], 1,
    'Q is only updated at the clock edge.', 'Q فقط روی لبهٔ کلاک به‌روز می‌شود.');

  LESSONS.S3 = X(
    'Counters', 'شمارنده‌ها',
    ['Chain flip-flops with a little logic and you get a <b>counter</b>. Bit 0 toggles on every tick; bit 1 toggles only when bit 0 is 1; and so on, exactly like a car odometer carrying into the next digit.',
      'A 2-bit counter counts 00 → 01 → 10 → 11 and wraps back to 00. A CPU’s <b>program counter (PC)</b> is a counter: after each instruction it moves to the next address, unless a jump loads a new value into it.'],
    ['فلیپ‌فلاپ‌ها را با کمی منطق زنجیر کن تا <b>شمارنده</b> بسازی. بیت ۰ در هر تیک وارونه می‌شود؛ بیت ۱ فقط وقتی بیت ۰ برابر ۱ است؛ و همین‌طور ادامه، دقیقاً مثل کیلومترشمار ماشین که رقم را به ستون بعد می‌برد.',
      'شمارندهٔ ۲ بیتی ۰۰ ← ۰۱ ← ۱۰ ← ۱۱ را می‌شمارد و دوباره به ۰۰ برمی‌گردد. <b>شمارندهٔ برنامه (PC)</b> در CPU یک شمارنده است: بعد از هر دستور به آدرس بعدی می‌رود، مگر اینکه یک پرش مقدار تازه‌ای در آن بریزد.'],
    'A counter is flip-flops that carry into each other. The PC is one.', 'شمارنده یعنی فلیپ‌فلاپ‌هایی که رقم نقلی به هم می‌دهند. PC یکی از آن‌هاست.',
    'A 2-bit counter at 11 gets one more tick. It shows…', 'شمارندهٔ ۲ بیتی روی ۱۱ است و یک تیک دیگر می‌خورد. چه نشان می‌دهد؟',
    ['00', '100', '12'], ['۰۰', '۱۰۰', '۱۲'], 0,
    'Only two bits exist, so it wraps around to 00.', 'فقط دو بیت داریم، پس دور می‌زند و می‌شود ۰۰.');

  LESSONS.S4 = X(
    'Shift registers', 'ثبات‌های شیفت',
    ['A <b>shift register</b> is flip-flops in a row, each storing the value of the one before it. On every tick the whole pattern slides one place along, and a new bit enters at the start.',
      'It is used to turn serial data into parallel data (UART, SPI, USB), as a delay line, and for fast multiply or divide by 2: shifting a binary number left doubles it, shifting right halves it.',
      'Your CPU’s <b>SHL</b> and <b>SHR</b> instructions do exactly this to a register.'],
    ['<b>ثبات شیفت</b> چند فلیپ‌فلاپ پشت سر هم است که هرکدام مقدار قبلی را نگه می‌دارد. با هر تیک کل الگو یک خانه جلو می‌رود و یک بیت تازه از ابتدا وارد می‌شود.',
      'برای تبدیل داده سریال به موازی (UART، SPI، USB)، خط تأخیر و ضرب یا تقسیم سریع در ۲ به کار می‌رود: شیفت عدد دودویی به چپ آن را دو برابر و به راست نصف می‌کند.',
      'دستورهای <b>SHL</b> و <b>SHR</b> در CPU تو دقیقاً همین کار را روی یک رجیستر می‌کنند.'],
    'Shift left = ×2, shift right = ÷2 (in binary).', 'شیفت به چپ = ×۲، شیفت به راست = ÷۲ (در دودویی).',
    'The 4-bit value 0110 shifted one place left (a 0 enters on the right) becomes…', 'مقدار ۴ بیتی ۰۱۱۰ را یک خانه به چپ شیفت بدهیم (۰ از راست وارد می‌شود)، می‌شود…',
    ['1100', '0011', '1001'], ['۱۱۰۰', '۰۰۱۱', '۱۰۰۱'], 0,
    '0110 (six) shifted left becomes 1100 (twelve): doubled.', '۰۱۱۰ (شش) با شیفت به چپ می‌شود ۱۱۰۰ (دوازده): دو برابر.');

  LESSONS.S5 = X(
    'State machines', 'ماشین حالت',
    ['A <b>finite state machine</b> has a small number of <b>states</b>. Flip-flops remember the current state, and logic computes the <i>next</i> state (and the outputs) from it.',
      'Traffic lights, vending machines, network protocols and even a CPU’s control unit are state machines.',
      'Recipe: 1) list the states, 2) give each a binary code (n flip-flops can hold 2ⁿ states), 3) write the next-state logic, 4) decode the state into outputs.'],
    ['<b>ماشین حالت متناهی</b> تعداد کمی <b>حالت</b> دارد. فلیپ‌فلاپ‌ها حالت فعلی را به یاد می‌سپارند و منطق، حالت <i>بعدی</i> (و خروجی‌ها) را از روی آن حساب می‌کند.',
      'چراغ راهنما، دستگاه فروش خودکار، پروتکل‌های شبکه و حتی واحد کنترل CPU همه ماشین حالت‌اند.',
      'دستور کار: ۱) حالت‌ها را فهرست کن، ۲) به هرکدام یک کد دودویی بده (n فلیپ‌فلاپ ۲ به توان n حالت نگه می‌دارد)، ۳) منطق حالت بعدی را بنویس، ۴) حالت را به خروجی‌ها رمزگشایی کن.'],
    'Remember the state in flip-flops, compute the next state with gates.', 'حالت را در فلیپ‌فلاپ‌ها نگه دار و حالت بعدی را با گیت‌ها حساب کن.',
    'How many flip-flops do you need to remember 3 different states?', 'برای به یاد سپردن ۳ حالت متفاوت چند فلیپ‌فلاپ لازم است؟',
    ['1', '2', '3'], ['۱', '۲', '۳'], 1,
    'One flip-flop holds only 2 states; two hold 4, enough for 3.', 'یک فلیپ‌فلاپ فقط ۲ حالت دارد؛ دو تا ۴ حالت دارند که برای ۳ حالت کافی است.');

  // ------------------------------------------------------------------ Era 3: CPU
  LESSONS.C1 = X(
    'What is a program?', 'برنامه چیست؟',
    ['An <b>instruction</b> is a number stored in ROM. A CPU repeats three steps forever: <b>fetch</b> (read the instruction at PC), <b>decode</b> (work out what it means, like your decoder from the logic lab), <b>execute</b> (do it, then move PC on).',
      '<b>IN</b> and <b>OUT</b> connect the CPU to the outside world through <b>ports</b>: a port is a channel where values enter or leave the CPU. IN takes the next value from the input port, OUT sends one to the output port. <b>ADD</b> uses the ALU, the adder you built from gates. <b>Registers</b> (R0, R1…) hold the numbers being worked on.',
      'A program is just a list of instructions run one after another, ending with <b>HLT</b>. Watch the demo below: every row is one instruction.'],
    ['<b>دستور</b> یک عدد ذخیره‌شده در ROM است. CPU سه کار را برای همیشه تکرار می‌کند: <b>واکشی</b> (خواندن دستور محل PC)، <b>رمزگشایی</b> (فهمیدن معنایش، مثل همان دیکودری که در آزمایشگاه منطق ساختی)، <b>اجرا</b> (انجام دادن و جلو بردن PC).',
      '<b>IN</b> و <b>OUT</b> CPU را از راه <b>پورت</b> به دنیای بیرون وصل می‌کنند: پورت مسیری است که مقدارها از آن وارد یا خارج CPU می‌شوند: IN مقدار بعدی را از پورت ورودی می‌گیرد و OUT یک مقدار را به پورت خروجی می‌فرستد. <b>ADD</b> از ALU استفاده می‌کند، همان جمع‌کننده‌ای که از گیت‌ها ساختی. <b>رجیسترها</b> (R0، R1، …) عددهایی را که روی آن‌ها کار می‌شود نگه می‌دارند.',
      'برنامه فقط فهرستی از دستورهاست که یکی‌یکی اجرا می‌شوند و با <b>HLT</b> تمام می‌شوند. نمایش پایین را ببین: هر ردیف یک دستور است.'],
    'Fetch → decode → execute, again and again, until HLT.', 'واکشی ← رمزگشایی ← اجرا، بارها، تا HLT.',
    'Which register-like part tells the CPU which instruction to fetch next?', 'کدام بخش به CPU می‌گوید دستور بعدی را از کجا واکشی کند؟',
    ['The program counter (PC)', 'The output port', 'The ALU'], ['شمارندهٔ برنامه (PC)', 'پورت خروجی', 'ALU'], 0,
    'PC holds the address of the next instruction.', 'PC آدرس دستور بعدی را نگه می‌دارد.');

  LESSONS.C2 = X(
    'Loops and flags', 'حلقه و پرچم‌ها',
    ['A <b>loop</b> is a jump backwards. To stop at the right moment you need a <b>conditional jump</b>, which looks at the flags left by the last ALU instruction.',
      'Pattern: change a counter (INC), compare it with the goal (CMP R1, R0), and jump back if they are different (JNZ loop). CMP subtracts but keeps only the flags: Z = 1 when equal.',
      'Only ALU instructions (ADD, SUB, INC, DEC, CMP…) change flags. MOV, LDI, LD and OUT never do.'],
    ['<b>حلقه</b> یک پرش به عقب است. برای ایستادن در لحظهٔ درست به <b>پرش شرطی</b> نیاز داری که به پرچم‌های آخرین دستور ALU نگاه می‌کند.',
      'الگو: یک شمارنده را عوض کن (INC)، با هدف مقایسه‌اش کن (CMP R1, R0) و اگر فرق داشتند برگرد (JNZ loop). CMP تفریق می‌کند ولی فقط پرچم را نگه می‌دارد: وقتی برابرند Z = ۱.',
      'فقط دستورهای ALU (ADD، SUB، INC، DEC، CMP و …) پرچم را عوض می‌کنند. MOV، LDI، LD و OUT هرگز.'],
    'Loop = counter + compare + conditional jump back.', 'حلقه = شمارنده + مقایسه + پرش شرطی به عقب.',
    'Which of these instructions can change the flags?', 'کدام یک از این دستورها می‌تواند پرچم‌ها را عوض کند؟',
    ['MOV', 'LDI', 'CMP'], ['MOV', 'LDI', 'CMP'], 2,
    'CMP is an ALU instruction; MOV and LDI only move data.', 'CMP دستور ALU است؛ MOV و LDI فقط داده را جابه‌جا می‌کنند.');

  LESSONS.C2b = X(
    'Counting down is cheaper', 'شمارش معکوس ارزان‌تر است',
    ['In C2 you counted up and compared with N each time. Counting <b>down to zero</b> saves the comparison: <b>DEC</b> already updates the zero flag, so <b>JNZ</b> can use it straight away.', 'Fewer instructions per loop means fewer cycles. Real programs count down whenever the order of the numbers does not matter, and that is also why many loops in C are written with a counter that ends at 0.', 'Here the order does matter (N first), so you print the counter before you decrement it.'],
    ['در C2 رو به بالا می‌شمردی و هر بار با N مقایسه می‌کردی. شمارش <b>رو به صفر</b> مقایسه را حذف می‌کند: <b>DEC</b> خودش پرچم صفر را به‌روز می‌کند و <b>JNZ</b> مستقیم از آن استفاده می‌کند.', 'دستور کمتر در هر دور یعنی چرخهٔ کمتر. برنامه‌های واقعی هرجا ترتیب اعداد مهم نباشد رو به پایین می‌شمارند و برای همین بسیاری از حلقه‌ها در C با شمارنده‌ای که به ۰ می‌رسد نوشته می‌شوند.', 'اینجا ترتیب مهم است (اول N)، پس شمارنده را قبل از کم‌کردن چاپ می‌کنی.'],
    'DEC sets the zero flag, so a down-counting loop needs no CMP.', 'DEC پرچم صفر را می‌سازد پس حلقهٔ رو به پایین به CMP نیاز ندارد.',
    'Which instruction ends the loop when the counter reaches 0?', 'کدام دستور وقتی شمارنده به ۰ برسد حلقه را تمام می‌کند؟',
    ['JNZ (it does not jump when Z = 1)', 'OUT', 'HLT inside the loop'], ['JNZ (وقتی Z=۱ است نمی‌پرد)', 'OUT', 'HLT داخل حلقه'], 0,
    'DEC makes Z = 1 at 0, and JNZ only jumps while Z = 0, so the loop falls through.', 'DEC در ۰ مقدار Z=۱ می‌سازد و JNZ فقط وقتی Z=۰ است می‌پرد، پس حلقه تمام می‌شود.');

  LESSONS.C2c = X(
    'The accumulator pattern', 'الگوی انباره',
    ['A register that keeps a <b>running result</b> while a loop goes past the data is called an <b>accumulator</b>. Start it at a neutral value (0 for a sum), add something each round, print it at the end.', 'This is the same shape as the count-down loop you wrote in C2b, with one extra register that collects the total: the thing you add changes every round (N, N−1, … 1) instead of staying constant.', 'There is also a formula, N(N+1)/2, that gives the answer with no loop at all. It needs a multiplication and a division by 2, and your CPU may not have instructions for those, which is why the loop is the practical choice here.'],
    ['رجیستری که وقتی حلقه روی داده‌ها می‌گذرد <b>نتیجهٔ جاری</b> را نگه می‌دارد <b>انباره</b> نام دارد. آن را با مقدار خنثی شروع کن (برای جمع ۰)، هر دور چیزی به آن اضافه کن و آخر چاپش کن.', 'شکلش مثل حلقهٔ شمارش معکوس C2b است، با یک رجیستر اضافه که مجموع را جمع می‌کند: چیزی که اضافه می‌شود هر دور عوض می‌شود (N و N−۱ و … ۱) و ثابت نیست.', 'فرمول N(N+1)/2 هم هست که بدون حلقه جواب می‌دهد. این فرمول ضرب و تقسیم بر ۲ می‌خواهد و ممکن است CPU تو دستوری برایشان نداشته باشد؛ برای همین حلقه انتخاب عملی است.'],
    'An accumulator starts at a neutral value and collects a result round by round.', 'انباره از مقدار خنثی شروع می‌کند و دور به دور نتیجه را جمع می‌کند.',
    'Which starting value is right for an accumulator that sums?', 'مقدار شروع درست برای انبارهٔ جمع کدام است؟',
    ['0', '1', 'N'], ['۰', '۱', 'N'], 0,
    '0 changes nothing when you add to it, so it is the neutral value for a sum.', '۰ در جمع هیچ چیز را عوض نمی‌کند پس مقدار خنثی برای جمع است.');

  LESSONS.C3 = X(
    'Hardware or software? The multiplication trade-off', 'سخت‌افزار یا نرم‌افزار؟ بده‌بستان ضرب',
    ['Your CPU may have no multiply instruction. No problem: <b>a × b is just a added b times</b>, so a loop of ADDs does it.',
      'This is a classic engineering trade-off. A hardware <b>MUL</b> is fast but costs hundreds of extra gates. A software loop costs no hardware but takes many clock cycles. Try both and compare the “gates” and “cycles” numbers in your results.',
      'Always think about the special case b = 0: the loop must run zero times.'],
    ['شاید CPU تو دستور ضرب نداشته باشد. اشکالی ندارد: <b>a × b یعنی a را b بار جمع کنی</b>، پس یک حلقه از ADD کافی است.',
      'این یک بده‌بستان کلاسیک مهندسی است. <b>MUL</b> سخت‌افزاری سریع است ولی چند صد گیت اضافه می‌خورد. حلقهٔ نرم‌افزاری سخت‌افزار اضافه نمی‌خواهد ولی کلاک زیاد می‌برد. هر دو را امتحان کن و اعداد «گیت» و «کلاک» نتایج را مقایسه کن.',
      'همیشه به حالت خاص b = ۰ فکر کن: حلقه باید صفر بار اجرا شود.'],
    'Hardware = fast but costly; software = cheap but slow. Engineers choose.', 'سخت‌افزار = سریع ولی گران؛ نرم‌افزار = ارزان ولی کند. مهندس انتخاب می‌کند.',
    'To compute 3 × 4 by repeated addition, how many times do you add 3?', 'برای محاسبهٔ ۳ × ۴ با جمع تکراری، عدد ۳ را چند بار جمع می‌کنی؟',
    ['3 times', '4 times', '12 times'], ['۳ بار', '۴ بار', '۱۲ بار'], 1,
    'Add 3 four times: 3 + 3 + 3 + 3 = 12.', 'سه را چهار بار جمع کن: ۳ + ۳ + ۳ + ۳ = ۱۲.');

  LESSONS.C4 = X(
    'Registers as variables', 'رجیسترها به‌جای متغیر',
    ['Registers are the CPU’s variables. The <b>Fibonacci</b> sequence needs the previous two values: next = a + b, then slide forward (a becomes b, b becomes next).',
      'With few registers, <b>the order of moves matters</b>: if you overwrite a register too early you lose its old value. Use a spare register as a temporary.',
      'Watch the demo: see which register changes in every row.'],
    ['رجیسترها متغیرهای CPU هستند. دنبالهٔ <b>فیبوناچی</b> دو مقدار قبلی را لازم دارد: بعدی = a + b و بعد جلو می‌رویم (a می‌شود b و b می‌شود بعدی).',
      'وقتی رجیستر کم است <b>ترتیب جابه‌جایی‌ها مهم است</b>: اگر رجیستری را زود بنویسی مقدار قبلی‌اش از دست می‌رود. از یک رجیستر اضافه به‌عنوان موقت استفاده کن.',
      'نمایش پایین را ببین: در هر ردیف کدام رجیستر عوض می‌شود.'],
    'Overwrite a register too soon and the old value is gone; use a temporary.', 'رجیستری را زود بنویسی مقدار قبلی از دست می‌رود؛ از موقت استفاده کن.',
    'The Fibonacci sequence starts 1, 1, … What comes next?', 'دنبالهٔ فیبوناچی با ۱، ۱، … شروع می‌شود. بعدی چیست؟',
    ['2', '3', '1'], ['۲', '۳', '۱'], 0,
    '1 + 1 = 2.', '۱ + ۱ = ۲.');

  LESSONS.C4b = X(
    'Looking at single bits', 'نگاه‌کردن به تک‌تک بیت‌ها',
    ['A number is just a row of bits, and a CPU can look at them one at a time. <b>SHR</b> shifts everything one place to the right and drops the lowest bit into the <b>carry flag</b>, where a conditional jump can see it: <b>JC</b> jumps if the carry flag is 1, <b>JNC</b> jumps if it is 0.', 'Counting the 1 bits is called a <b>population count</b>. It is used in checksums, error-correcting codes, chess programs (the squares a piece attacks are stored as bits) and cryptography.', 'Eight bits means exactly eight rounds, so a second register counts rounds while the first one is being shifted away.'],
    ['عدد فقط ردیفی از بیت‌هاست و CPU می‌تواند یکی‌یکی به آن‌ها نگاه کند. <b>SHR</b> همه‌چیز را یک جا به راست می‌برد و کم‌ارزش‌ترین بیت را در <b>پرچم نقلی</b> می‌اندازد، جایی که پرش شرطی می‌تواند آن را ببیند: <b>JC</b> اگر پرچم نقلی ۱ باشد می‌پرد و <b>JNC</b> اگر ۰ باشد.', 'شمردن بیت‌های ۱ <b>شمارش جمعیت</b> (population count) نام دارد. در کد بررسی، کدهای تصحیح خطا، برنامه‌های شطرنج (خانه‌هایی که مهره می‌زند به‌صورت بیت ذخیره می‌شوند) و رمزنگاری استفاده می‌شود.', 'هشت بیت یعنی دقیقاً هشت دور، پس رجیستر دومی دورها را می‌شمارد در حالی که اولی کم‌کم کنار می‌رود.'],
    'SHR puts the lowest bit in the carry flag, so a loop can test every bit.', 'SHR کم‌ارزش‌ترین بیت را در پرچم نقلی می‌گذارد و حلقه می‌تواند همهٔ بیت‌ها را بیازماید.',
    'After SHR R0, where is the bit that was shifted out?', 'بعد از SHR R0 بیتی که بیرون افتاد کجاست؟',
    ['In the carry flag', 'In R1', 'It is lost'], ['در پرچم نقلی', 'در R1', 'از بین می‌رود'], 0,
    'SHR copies the old lowest bit into C before it discards it.', 'SHR پیش از دور‌انداختن، کم‌ارزش‌ترین بیت قبلی را در C کپی می‌کند.');

  LESSONS.C5 = X(
    'RAM, arrays and pointers', 'RAM، آرایه و اشاره‌گر',
    ['<b>RAM</b> is a long row of numbered boxes. The number is the <b>address</b>. An <b>array</b> is simply consecutive boxes.',
      'A <b>pointer</b> is a register holding an address. <b>LDX R3, [R1]</b> reads the box whose address is in R1; <b>INC R1</b> moves the pointer to the next element.',
      'Pattern for “largest”: keep the best so far, look at each element, replace the best if the new one is bigger. CMP then JC / JNC tells you which is bigger.'],
    ['<b>RAM</b> ردیف بلندی از جعبه‌های شماره‌دار است. شماره همان <b>آدرس</b> است. <b>آرایه</b> فقط چند جعبهٔ پشت سر هم است.',
      '<b>اشاره‌گر</b> رجیستری است که یک آدرس را نگه می‌دارد. <b>LDX R3, [R1]</b> جعبه‌ای را می‌خواند که آدرسش در R1 است؛ <b>INC R1</b> اشاره‌گر را به عنصر بعدی می‌برد.',
      'الگوی «بزرگ‌ترین»: بهترین تا اینجا را نگه دار، هر عنصر را ببین و اگر تازه‌وارد بزرگ‌تر بود جایگزین کن. CMP و بعد JC / JNC می‌گوید کدام بزرگ‌تر است.'],
    'A pointer is a register that holds an address; LDX reads through it.', 'اشاره‌گر رجیستری است که آدرس دارد؛ LDX از طریق آن می‌خواند.',
    'What does LDX R3, [R1] do?', 'دستور LDX R3, [R1] چه می‌کند؟',
    ['Reads RAM at the address held in R1 into R3', 'Writes R3 into RAM', 'Jumps to address R1'], ['RAM را در آدرسی که در R1 است می‌خواند و در R3 می‌گذارد', 'R3 را در RAM می‌نویسد', 'به آدرس R1 می‌پرد'], 0,
    'LDX = load indexed: read through a pointer register.', 'LDX یعنی خواندن با اشاره‌گر: خواندن از طریق یک رجیستر آدرس.');

  LESSONS.C5b = X(
    'Arrays plus accumulators', 'آرایه به‌علاوهٔ انباره',
    ['C5 found the largest number by keeping a “best so far”. The same walk through an array works for almost any question; only the update inside the loop changes. For a <b>sum</b> the update is simply ADD.', 'Two registers do two jobs: a <b>pointer</b> says where you are in RAM, and an <b>accumulator</b> collects the answer. A third counts how many elements are left.', 'Because the pointer and the counter move together you could even drop the counter and compare the pointer with an end address, a common trick in real code.'],
    ['C5 با نگه‌داشتن «بهترین تا اینجا» بزرگ‌ترین عدد را پیدا کرد. همین گشت در آرایه تقریباً برای هر پرسشی کار می‌کند؛ فقط به‌روزرسانی داخل حلقه عوض می‌شود. برای <b>جمع</b> به‌روزرسانی فقط ADD است.', 'دو رجیستر دو کار می‌کنند: <b>اشاره‌گر</b> می‌گوید در RAM کجایی و <b>انباره</b> جواب را جمع می‌کند. رجیستر سوم می‌شمارد چند عنصر مانده است.', 'چون اشاره‌گر و شمارنده با هم جلو می‌روند می‌شود شمارنده را حذف کرد و اشاره‌گر را با آدرس پایان مقایسه کرد، ترفندی رایج در کد واقعی.'],
    'Walk the array with a pointer and collect the answer in an accumulator.', 'آرایه را با اشاره‌گر بپیمای و جواب را در یک انباره جمع کن.',
    'Which part of the loop changes between “largest” and “sum”?', 'کدام بخش حلقه بین «بزرگ‌ترین» و «جمع» فرق می‌کند؟',
    ['The update of the accumulator', 'The pointer', 'The HLT'], ['به‌روزرسانی انباره', 'اشاره‌گر', 'HLT'], 0,
    'The walk is the same; only what you do with each element differs.', 'گشت یکی است؛ فقط کاری که با هر عنصر می‌کنی فرق دارد.');

  LESSONS.C6 = X(
    'Sorting', 'مرتب‌سازی',
    ['<b>Bubble sort</b>: compare neighbours and swap them if they are in the wrong order; repeat until a whole pass makes no swap. The biggest value “bubbles” to the end each pass.',
      'To swap two RAM cells you must <b>read both before writing either</b>, otherwise the first write destroys a value you still need.',
      'Sorting n numbers takes about n² comparisons: double the array and it gets about four times slower. That is why clever algorithms matter.'],
    ['<b>مرتب‌سازی حبابی</b>: همسایه‌ها را مقایسه کن و اگر ترتیبشان غلط بود جابه‌جایشان کن؛ تا وقتی یک دور کامل جابه‌جایی ندارد تکرار کن. در هر دور بزرگ‌ترین مقدار مثل حباب به انتها می‌رود.',
      'برای جابه‌جایی دو خانهٔ RAM باید <b>هر دو را بخوانی و بعد هر دو را بنویسی</b>، وگرنه اولین نوشتن مقداری را خراب می‌کند که هنوز لازم داری.',
      'مرتب‌سازی n عدد حدود n² مقایسه می‌خواهد: آرایه دو برابر شود حدود چهار برابر کندتر می‌شود. به همین دلیل الگوریتم‌های هوشمند مهم‌اند.'],
    'To swap: read both first, then write both.', 'برای جابه‌جایی: اول هر دو را بخوان، بعد هر دو را بنوش.',
    'When swapping two RAM cells, what must you do?', 'هنگام جابه‌جایی دو خانهٔ RAM چه کاری الزامی است؟',
    ['Read both values before writing', 'Write first, then read', 'Use JMP'], ['هر دو مقدار را قبل از نوشتن بخوان', 'اول بنویس بعد بخوان', 'از JMP استفاده کن'], 0,
    'Otherwise the first write overwrites a value you have not saved yet.', 'وگرنه اولین نوشتن مقداری را که هنوز ذخیره نکرده‌ای از بین می‌برد.');

  LESSONS.C7 = X(
    'Primes and nested loops', 'عدد اول و حلقه‌های تودرتو',
    ['A <b>prime</b> has no divisors except 1 and itself. Try every d from 2 upward and check whether d divides n. 0 and 1 are not prime.',
      'There is no divide instruction, so find the remainder with <b>repeated subtraction</b>: subtract d while what is left is at least d. If the remainder ends at 0, d divides n.',
      'A loop inside a loop multiplies the work. That is why the same program takes much longer for n = 251 than for n = 13.'],
    ['<b>عدد اول</b> جز ۱ و خودش مقسوم‌علیه ندارد. هر d را از ۲ به بالا امتحان کن و ببین d، n را عاد می‌کند یا نه. ۰ و ۱ اول نیستند.',
      'دستور تقسیم نداریم، پس باقی‌مانده را با <b>تفریق تکراری</b> پیدا کن: تا وقتی باقی‌مانده دست‌کم d است d را کم کن. اگر باقی‌مانده به ۰ برسد d، n را عاد می‌کند.',
      'حلقه در حلقه کار را چند برابر می‌کند. به همین دلیل همان برنامه برای n = ۲۵۱ خیلی بیشتر از n = ۱۳ طول می‌کشد.'],
    'Remainder = subtract until smaller than the divisor. Loops inside loops cost a lot.', 'باقی‌مانده = تفریق تا وقتی از مقسوم‌علیه کوچک‌تر شود. حلقهٔ تودرتو گران است.',
    'Is 1 a prime number?', 'آیا ۱ عدد اول است؟',
    ['Yes', 'No'], ['بله', 'نه'], 1,
    'Primes must have exactly two divisors; 1 has only one.', 'عدد اول باید دقیقاً دو مقسوم‌علیه داشته باشد؛ ۱ فقط یکی دارد.');

  LESSONS.C7b = X(
    'Euclid, the oldest algorithm', 'اقلیدس، قدیمی‌ترین الگوریتم',
    ['Around 300 BC Euclid noticed that the common divisors of a and b are the same as those of the smaller number and the <b>difference</b>. Repeat until both numbers are equal and you have the greatest common divisor.', 'It is probably the oldest algorithm still in everyday use: it simplifies fractions, appears in cryptography (RSA needs it to choose keys) and decides when two gears mesh evenly.', 'On your CPU it needs only compare and subtract; the loop picks which of the two numbers to reduce.'],
    ['حدود ۳۰۰ سال پیش از میلاد اقلیدس دید که مقسوم‌علیه‌های مشترک a و b همان مقسوم‌علیه‌های عدد کوچک‌تر و <b>تفاضل</b> است. تکرار کن تا دو عدد برابر شوند و بزرگ‌ترین مقسوم‌علیه مشترک را داری.', 'احتمالاً قدیمی‌ترین الگوریتمی است که هنوز روزانه استفاده می‌شود: کسرها را ساده می‌کند، در رمزنگاری می‌آید (RSA برای انتخاب کلید به آن نیاز دارد) و تعیین می‌کند دو چرخ‌دنده کی هماهنگ می‌چرخند.', 'روی CPU تو فقط مقایسه و تفریق می‌خواهد؛ حلقه انتخاب می‌کند کدام عدد کم شود.'],
    'gcd(a, b) = gcd(smaller, difference): subtract until the numbers are equal.', 'gcd(a, b) = gcd(کوچک‌تر، تفاضل): آن‌قدر کم کن تا عددها برابر شوند.',
    'What is gcd(12, 18)?', 'مقدار gcd(12, 18) چیست؟',
    ['3', '6', '12'], ['۳', '۶', '۱۲'], 1,
    '18 − 12 = 6, then 12 − 6 = 6, the two are equal: 6.', '۱۸ − ۱۲ = ۶ و بعد ۱۲ − ۶ = ۶، هر دو برابرند: ۶.');

  LESSONS.C8 = X(
    'Time: counting clock cycles', 'زمان: شمردن کلاک',
    ['A CPU has no wall clock. It measures time by <b>counting its own cycles</b>. A delay loop (DEC, JNZ) burns cycles on purpose.',
      'On a multi-cycle CPU one DEC + JNZ iteration costs about 6 cycles, so N iterations take about 6N cycles. Double N and the delay doubles.',
      '<b>OUT</b> drives the lamps through a port. A traffic light is a small state machine: green → yellow → red, each held for a minimum time. Watch the cycle counter while you step.'],
    ['CPU ساعت دیواری ندارد. زمان را با <b>شمردن کلاک‌های خودش</b> می‌سنجد. حلقهٔ تأخیر (DEC و JNZ) عمداً کلاک مصرف می‌کند.',
      'در CPU چندکلاکی هر دور DEC + JNZ حدود ۶ کلاک می‌برد، پس N دور حدود 6N کلاک. N را دو برابر کنی تأخیر دو برابر می‌شود.',
      '<b>OUT</b> لامپ‌ها را از طریق یک پورت می‌راند. چراغ راهنما یک ماشین حالت کوچک است: سبز ← زرد ← قرمز که هرکدام حداقل مدتی می‌ماند. هنگام قدم‌زدن شمارندهٔ کلاک را ببین.'],
    'Time on a CPU = number of clock cycles. Delay loops burn cycles.', 'زمان در CPU = تعداد کلاک. حلقهٔ تأخیر کلاک می‌سوزاند.',
    'You double the iteration count of a delay loop. The delay…', 'تعداد دورهای یک حلقهٔ تأخیر را دو برابر می‌کنی. تأخیر…',
    ['Doubles', 'Halves', 'Stays the same'], ['دو برابر می‌شود', 'نصف می‌شود', 'ثابت می‌ماند'], 0,
    'Each iteration costs the same number of cycles, so twice the iterations means twice the time.', 'هر دور تعداد ثابتی کلاک می‌برد، پس دو برابر دور یعنی دو برابر زمان.');

  LESSONS.C9 = X(
    'Engineering is choosing what to leave out', 'مهندسی یعنی انتخاب اینکه چه چیزی نباشد',
    ['Real chips have budgets for <b>area, memory and power</b>. Good engineering means giving the program exactly what it needs and nothing more.',
      'Here RAM is limited to 8 words and the gate budget is 3000. Open the Design tab: RAM size, the immediate field (the bits of an instruction that carry a number written right inside it, like the 5 in LDI R0, 5; it sets ROM size = 2^bits) and unused instructions all cost gates. Trim them.',
      'To reverse an array in place use <b>two pointers</b>, one at each end, swapping and moving towards each other until they meet.'],
    ['تراشه‌های واقعی برای <b>مساحت، حافظه و توان</b> بودجه دارند. مهندسی خوب یعنی به برنامه دقیقاً آنچه لازم دارد بدهی و بیشتر نه.',
      'اینجا RAM حداکثر ۸ کلمه و بودجهٔ گیت ۳۰۰۰ است. تب طراحی را باز کن: اندازهٔ RAM، فیلد immediate (بیت‌هایی از دستور که عددی را مستقیم داخل خودش نگه می‌دارند، مثل ۵ در LDI R0, 5؛ که اندازهٔ ROM = ۲ به توان بیت را تعیین می‌کند) و دستورهای بلااستفاده همه گیت می‌خورند. کمشان کن.',
      'برای برعکس‌کردن آرایه در همان‌جا از <b>دو اشاره‌گر</b> استفاده کن، یکی در هر سر، و جابه‌جا کن و به هم نزدیک شو تا به هم برسند.'],
    'Every part costs gates. Give the program only what it needs.', 'هر قطعه گیت می‌خورد. فقط آنچه برنامه لازم دارد را بده.',
    'In the two-pointer reverse, when do you stop swapping?', 'در برعکس‌کردن با دو اشاره‌گر کِی از جابه‌جایی دست می‌کشی؟',
    ['When the pointers meet or cross', 'After exactly 8 swaps', 'Never'], ['وقتی اشاره‌گرها به هم رسیدند یا از هم رد شدند', 'بعد از دقیقاً ۸ جابه‌جایی', 'هرگز'], 0,
    'Once left ≥ right every pair has been swapped.', 'وقتی چپ ≥ راست شد همهٔ جفت‌ها جابه‌جا شده‌اند.');

  LESSONS.C10 = X(
    'A game is a loop', 'بازی یک حلقه است',
    ['Every game repeats: <b>read input → update state → draw → repeat</b>. Here “draw” is OUT to eight LEDs.',
      'The ball’s position is a <b>bit mask</b>: only one bit is 1. <b>SHL</b> moves it one LED right (doubling the number) and <b>SHR</b> moves it left. A direction register and two boundary checks make a tiny state machine.',
      'IN reads the paddle only when the ball arrives at the edge. Watch the LEDs in the output panel while it runs.'],
    ['هر بازی تکرار می‌کند: <b>خواندن ورودی ← به‌روزکردن حالت ← رسم ← تکرار</b>. اینجا «رسم» همان OUT به هشت ال‌ای‌دی است.',
      'موقعیت توپ یک <b>ماسک بیتی</b> است: فقط یک بیت ۱ است. <b>SHL</b> آن را یک ال‌ای‌دی به راست می‌برد (عدد دو برابر می‌شود) و <b>SHR</b> به چپ. یک رجیستر جهت و دو بررسی مرز یک ماشین حالت کوچک می‌سازند.',
      'IN فقط وقتی توپ به لبه می‌رسد پدل را می‌خواند. هنگام اجرا ال‌ای‌دی‌های پنل خروجی را ببین.'],
    'Game = loop of input, update, draw. Position as a bit mask, move it by shifting.', 'بازی = حلقهٔ ورودی، به‌روزرسانی، رسم. موقعیت به‌صورت ماسک بیتی و حرکت با شیفت.',
    'The ball mask is 00001000. After SHL it is…', 'ماسک توپ ۰۰۰۰۱۰۰۰ است. بعد از SHL می‌شود…',
    ['00010000', '00000100', '10000000'], ['۰۰۰۱۰۰۰۰', '۰۰۰۰۰۱۰۰', '۱۰۰۰۰۰۰۰'], 0,
    'Shifting left moves the 1 one place up: 8 becomes 16.', 'شیفت به چپ بیت ۱ را یک خانه بالا می‌برد: ۸ می‌شود ۱۶.');

  // ------------------------------------------------------------------ trace engine
  // The reference CPU each solution was verified on (same as the tests).
  function cfgFor(kind) {
    var classic = CPU.PRESETS.classic8;
    if (kind === 'nano') return CPU.normalize(JSON.parse(JSON.stringify(CPU.PRESETS.nano4)));
    if (kind === 'tiny') return CPU.normalize({ name: 'Tiny', bits: 8, regs: 4, immBits: 5, memWords: 8, stack: 0, micro: 'multi', ops: ['HLT', 'MOV', 'LDI', 'LD', 'LDX', 'STX', 'INC', 'DEC', 'CMP', 'JNC', 'JMP'] });
    return CPU.normalize({ name: 'Lean-8', bits: classic.bits, regs: classic.regs, immBits: classic.immBits, memWords: 32, stack: 0, micro: 'multi',
      ops: CPU.ALL.filter(function (m) { return ['MUL', 'CALL', 'RET', 'PUSH', 'POP'].indexOf(m) < 0; }) });
  }

  // Run the reference solution on test #1 and describe each executed instruction.
  function traceRows(mission, limit) {
    var cfg = cfgFor(Sol.CPU_NEEDS[mission.id]), isa = CPU.buildISA(cfg), asm = CPU.assemble(Sol.CPU[mission.id], cfg, isa);
    if (!asm.ok) return null;
    var tc = mission.tests[0], m = new CPU.Machine(cfg, asm, { mem: tc.mem, input: tc.input }), rows = [];
    while (!m.halted && !m.error && rows.length < limit) {
      var before = m.regs.slice(), pc = m.pc, nout = m.out.length, flagsBefore = m.z + ',' + m.c + ',' + m.n;
      var tr = m.step();
      if (!tr) break;
      var fx = [];
      m.regs.forEach(function (v, i) { if (v !== before[i]) fx.push('R' + i + ': ' + before[i] + ' → ' + v); });
      if (tr.write >= 0) fx.push('RAM[' + tr.write + '] = ' + m.mem[tr.write]);
      if (m.out.length > nout) fx.push('OUT ' + m.out[m.out.length - 1].v);
      if (tr.io === 'in') fx.push('IN');
      if (tr.alu && m.z + ',' + m.c + ',' + m.n !== flagsBefore) fx.push('Z=' + m.z + ' C=' + m.c + ' N=' + m.n);
      if (tr.jumped) fx.push('→ PC ' + m.pc);
      else if (/^J/.test(tr.m)) fx.push('(no jump)');
      rows.push({ n: rows.length + 1, pc: pc, text: CPU.disasm(tr.word, isa), fx: fx, cycles: m.cycles });
    }
    return { rows: rows, done: m.halted || !!m.error, input: tc.input || [], mem: tc.mem || null, total: m.instrs, cfgName: cfg.name, halted: m.halted };
  }

  var DEEP = (typeof require === 'function' && typeof module === 'object') ? require('./deep.js') : (typeof window !== 'undefined' && window.Deep) || {};
  return { DEEP: DEEP, LESSONS: LESSONS, traceRows: traceRows, cfgFor: cfgFor };
});
