/* help.js — in-game help: modal guide, assembly reference, glossary, guided tours,
 * and progressive hints (hint → full solution) for every mission. Exposes App.help. */
(function () {
  'use strict';
  var App = window.App, h = App.h, esc = App.esc, CPU = window.CPU, Sol = window.Solutions, Ref = window.Asmref;
  function L(en, fa) { return App.lang === 'fa' ? fa : en; }

  App.addStr({
    help: { en: 'Help', fa: 'راهنما' },
    h_close: { en: 'Close', fa: 'بستن' },
    h_tour: { en: 'Guided tour', fa: 'تور راهنما' },
    h_next: { en: 'Next', fa: 'بعدی' }, h_prev: { en: 'Back', fa: 'قبلی' }, h_done: { en: 'Done', fa: 'تمام' }, h_skip: { en: 'Skip', fa: 'رد کردن' },
    h_first: { en: 'First time here? A 1-minute tour shows where everything is.', fa: 'اولین بار است؟ یک تور ۱ دقیقه‌ای نشان می‌دهد همه‌چیز کجاست.' },
    h_take: { en: 'Take the tour', fa: 'شروع تور' }, h_no: { en: 'No thanks', fa: 'نه، ممنون' },
    h_hint1: { en: '💡 Give me a hint', fa: '💡 یک راهنمایی بده' },
    h_hint2_logic: { en: '🔧 Show the wiring recipe', fa: '🔧 نمایش دستور ساخت مدار' },
    h_hint2_cpu: { en: '🔧 Show a working solution', fa: '🔧 نمایش یک راه‌حل کامل' },
    h_onboard: { en: 'Build the solution on the board', fa: 'حل مرحله را روی بوم بچین' },
    h_confirm_replace: { en: 'Replace the circuit on the board with the solution? (Undo brings yours back.)', fa: 'مدار روی بوم با حل جایگزین شود؟ (با «واگرد» مدار خودت برمی‌گردد.)' },
    h_onboard_done: { en: 'Solution placed. Flip the switches and follow the 0/1 values; press Check when ready.', fa: 'حل چیده شد. کلیدها را بزن و عددهای ۰/۱ را دنبال کن؛ بعد «بررسی» را بزن.' },
    h_sol_star: { en: 'This board was built from the solution, so it counts as one star. Press Clear and build it yourself for the second.', fa: 'این مدار از روی حل چیده شده، پس یک ستاره حساب می‌شود. برای ستارهٔ دوم «پاک‌کردن» را بزن و خودت بساز.' },
    h_confirm_sol: { en: 'Peek at the full solution? You learn more by trying first, but it is always your call.', fa: 'راه‌حل کامل را ببینی؟ اگر اول خودت تلاش کنی بیشتر یاد می‌گیری، ولی انتخاب با خودت است.' },
    h_recipe: { en: 'Wiring recipe (each line is one gate or flip-flop)', fa: 'دستور ساخت (هر خط یک گیت یا فلیپ‌فلاپ)' },
    h_solution: { en: 'A working solution', fa: 'یک راه‌حل کامل' },
    h_load: { en: 'Load into the editor', fa: 'بارگذاری در ادیتور' },
    h_load_ok: { en: 'Loaded. Press Check.', fa: 'بارگذاری شد. «بررسی» را بزن.' },
    h_tested_on: { en: 'Tested on this kind of CPU:', fa: 'روی این نوع CPU آزموده شده:' },
    h_uses: { en: 'Instructions used:', fa: 'دستورهای مصرفی:' },
    h_missing: { en: 'not in your CPU yet: add it in the Design tab', fa: 'هنوز در CPU تو نیست: در تب طراحی اضافه‌اش کن' },
    h_try_sandbox: { en: 'Open in the sandbox', fa: 'باز کردن در محیط آزاد' },
    r_run: { en: '▶ Run it here', fa: '▶ اجرا در همین‌جا' }, r_copy: { en: '📋 Copy', fa: '📋 کپی' }, r_copied: { en: 'Copied', fa: 'کپی شد' },
    r_out: { en: 'Output', fa: 'خروجی' }, r_input: { en: 'Input', fa: 'ورودی' }, r_cycles: { en: 'cycles', fa: 'چرخه' }, r_bytes: { en: 'bytes', fa: 'بایت' },
    r_none: { en: '(nothing)', fa: '(هیچ)' }, r_err: { en: 'Error', fa: 'خطا' }, r_keys: { en: 'Keys held', fa: 'کلیدها' }, r_tone: { en: 'note', fa: 'نت' },
    r_hdr_instr: { en: 'Instruction', fa: 'دستور' }, r_hdr_mean: { en: 'Meaning', fa: 'معنی' }, r_hdr_cyc: { en: 'Cycles', fa: 'چرخه' }, r_hdr_flags: { en: 'Flags', fa: 'پرچم' },
    r_samples: { en: 'Examples (each one is run by the game\'s own tests)', fa: 'مثال‌ها (هرکدام در آزمون‌های خود بازی اجرا شده)' },
    r_cyc_note: { en: 'Cycle counts follow the datasheet as simulated here; a branch shows “not taken / taken”.', fa: 'چرخه‌ها طبق دفترچهٔ داده و همان‌طور که اینجا شبیه‌سازی می‌شوند؛ در پرش «نگرفته / گرفته» آمده است.' }
  });

  // ------------------------------------------------------------------ small builders
  function code(text) { return h('pre', { class: 'hcode', dir: 'ltr' }, text); }
  function html(s) { return h('div', { class: 'hbody', html: s }); }
  function playerCfg() { return App.save.cfg ? CPU.normalize(App.save.cfg) : CPU.normalize(CPU.PRESETS.classic8); }

  function usedMnemonics(src) {
    var seen = {}, out = [];
    src.split('\n').forEach(function (line) {
      var t = line.replace(/(;|\/\/).*$/, '').replace(/^\s*[A-Za-z_.$][\w.$]*\s*:/, '').trim();
      var m = /^([A-Za-z]+)/.exec(t);
      if (m && CPU.BY_MN[m[1].toUpperCase()] && !seen[m[1].toUpperCase()]) { seen[m[1].toUpperCase()] = 1; out.push(m[1].toUpperCase()); }
    });
    return out;
  }

  var NEEDS_TXT = {
    nano: { en: 'Nano-4 preset (4-bit)', fa: 'پیش‌تنظیم Nano-4 (۴ بیتی)' },
    lean: { en: 'Classic-8, RAM trimmed to 32 words, no stack and no MUL', fa: 'Classic-8 با RAM برابر ۳۲ کلمه، بدون پشته و بدون MUL' },
    tiny: { en: '4 registers, 5-bit immediate field, 8 words of RAM, only the instructions the program uses', fa: '۴ رجیستر، فیلد immediate پنج‌بیتی، ۸ کلمه RAM و فقط دستورهایی که برنامه به کار می‌برد' }
  };

  // ------------------------------------------------------------------ progressive hints
  var LOGIC_H1 = {
    B1a: { en: 'Pack your L4 full adder as a block. Use a LOW part for the first Cin, then wire Cout of block 1 into Cin of block 2; the Cout of block 2 is C. 2 blocks x 42 = 84.', fa: 'تمام‌جمع‌کنندهٔ L4 را بلوک کن. برای Cin اول یک قطعهٔ LOW بگذار، بعد Cout بلوک ۱ را به Cin بلوک ۲ وصل کن؛ Cout بلوک ۲ همان C است. ۲ بلوک × ۴۲ = ۸۴.' },
    B1: { en: 'Build one full adder (the L4 circuit: 2 XOR, 2 AND, 1 OR = 42 transistors), save it with “Save as block”, then place four copies. The carry ripples upward: Cout of bit 0 goes to Cin of bit 1, and so on. Bit 0 has nothing coming in, so wire its Cin to a LOW constant. S0..S3 come from the four blocks and C is the last Cout. Four blocks at 42 is 168, the par. Test 0111 + 0001 (sum 1000, the carry travels through three bits) and 1111 + 0001 (sum 0000 with C on).', fa: 'یک تمام‌جمع‌کننده بساز (همان مدار L4: ۲ XOR و ۲ AND و ۱ OR = ۴۲ ترانزیستور)، با «ذخیره به‌عنوان بلوک» بلوکش کن و چهار نسخه بگذار. رقم نقلی از پایین به بالا می‌رود: Cout بیت ۰ به Cin بیت ۱ و همین‌طور تا آخر. به بیت ۰ چیزی نمی‌رسد، پس Cin آن را به ثابت LOW وصل کن. S0 تا S3 از چهار بلوک می‌آیند و C همان Cout آخر است. چهار بلوک ۴۲تایی می‌شود ۱۶۸، همان حد استاندارد. ۰۱۱۱ + ۰۰۰۱ (حاصل ۱۰۰۰ و رقم نقلی از سه بیت رد می‌شود) و ۱۱۱۱ + ۰۰۰۱ (حاصل ۰۰۰۰ و C روشن) را بیازمای.' },
    B2: { en: 'One bit remembers one value. Its flip-flop input is a choice: D_in = (D AND LD) OR (Q AND NOT LD). With LD = 1 the new bit gets through; with LD = 0 the old Q is fed back to itself, so the bit keeps its value. That is 1 NOT (2) + 2 AND (12) + 1 OR (6) + 1 DFF (20) = 40 per bit, 160 for four, the par. Pack one bit with pins D, LD, CLK in and Q out, then use four that share LD and CLK. Test: LD = 1 and a tick loads 1010; then set LD = 0, change D, tick again, and Q must not change.', fa: 'یک بیت یک مقدار را به خاطر می‌سپارد. ورودی فلیپ‌فلاپ آن یک انتخاب است: D_in = (D AND LD) OR (Q AND NOT LD). با LD=۱ بیت جدید رد می‌شود؛ با LD=۰ همان Q قبلی به خودش برمی‌گردد و بیت مقدارش را نگه می‌دارد. می‌شود ۱ NOT (۲) + ۲ AND (۱۲) + ۱ OR (۶) + ۱ DFF (۲۰) = ۴۰ برای هر بیت و ۱۶۰ برای چهار بیت، همان حد استاندارد. یک بیت را با پایه‌های D و LD و CLK به‌عنوان ورودی و Q خروجی بلوک کن و چهار تا بگذار که LD و CLK مشترک دارند. امتحان کن: LD=۱ و یک کلاک ۱۰۱۰ را بار می‌کند؛ بعد LD=۰ کن، D را عوض کن و دوباره کلاک بزن؛ Q نباید تغییر کند.' },
    B2b: { en: 'Y0 is just NOT A0. For the others, ask “do all lower bits equal 1?”: Y1 = A1 XOR A0, then c2 = A1 AND A0 and Y2 = A2 XOR c2, then c3 = A2 AND c2 and Y3 = A3 XOR c3. Reuse c2 inside c3 instead of building the AND again. Six gates, 50 transistors.', fa: 'Y0 فقط NOT A0 است. برای بقیه بپرس «آیا همهٔ بیت‌های پایین‌تر ۱ هستند؟»: Y1 = A1 XOR A0، بعد c2 = A1 AND A0 و Y2 = A2 XOR c2، بعد c3 = A2 AND c2 و Y3 = A3 XOR c3. c2 را داخل c3 دوباره استفاده کن و AND را از نو نساز. شش گیت، ۵۰ ترانزیستور.' },
    B3: { en: 'Borrow the carry idea from the adder: bit k flips when every lower bit is 1. Bit 0 always flips, bit 1 flips when Q0 = 1, bit 2 when Q1 AND Q0, bit 3 when Q2 AND Q1 AND Q0. So D_k = Q_k XOR (the AND of the lower bits). For reset, AND every D with NOT RST; one NOT can serve all four bits. For bit 0, a single NOR(Q0, RST) already does “NOT Q0, and zero on reset”. The reference costs exactly the par of 152. Test: count up to 1111 and tick once more (wraps to 0000), then raise RST in the middle of a count and tick (0000).', fa: 'ایدهٔ رقم نقلی جمع‌کننده را قرض بگیر: بیت k وقتی وارونه می‌شود که همهٔ بیت‌های پایین‌تر ۱ باشند. بیت ۰ همیشه وارونه می‌شود، بیت ۱ وقتی Q0=۱، بیت ۲ وقتی Q1 AND Q0 و بیت ۳ وقتی Q2 AND Q1 AND Q0. پس D_k = Q_k XOR (AND بیت‌های پایین‌تر). برای ریست، هر D را با NOT RST ANDکن؛ یک NOT برای هر چهار بیت کافی است. برای بیت ۰ یک NOR(Q0, RST) هم «NOT Q0» را می‌دهد و هم موقع ریست صفر می‌کند. مرجع دقیقاً همان حد استاندارد ۱۵۲ را می‌خورد. امتحان کن: تا ۱۱۱۱ بشمار و یک کلاک دیگر بزن (به ۰۰۰۰ برمی‌گردد)، بعد وسط شمارش RST را روشن کن و کلاک بزن (۰۰۰۰).' },
    B3b: { en: 'Compute everything: p = A XOR B, sum = p XOR Cin, g = A AND B, o = A OR B. Then choose with multiplexers: first by OP0 (sum or g; o or p), then by OP1. Cout = g OR (p AND Cin). 106 transistors.', fa: 'همه‌چیز را حساب کن: p = A XOR B، sum = p XOR Cin، g = A AND B، o = A OR B. بعد با مولتی‌پلکسر انتخاب کن: اول با OP0 (sum یا g؛ o یا p) و بعد با OP1. Cout = g OR (p AND Cin). ۱۰۶ ترانزیستور.' },
    B4: { en: 'Make one bit-slice, pack it, and use four. In a slice compute all four answers side by side: p = A XOR B, sum = p XOR Cin, g = A AND B, o = A OR B. Note that p is the XOR answer and also part of the sum, so compute it once. Then pick with two layers of 2:1 muxes: OP0 chooses within each pair (sum or AND, OR or XOR), OP1 chooses between the pairs. The adder carry Cout = g OR (p AND Cin) chains from slice to slice, with Cin = LOW on bit 0. The reference costs 424, the par. Test 0110 and 0011: OP = 00 gives 1001 (6 + 3) and OP = 11 gives 0101.', fa: 'یک برش بیتی بساز، بلوکش کن و چهار تا بگذار. در هر برش هر چهار جواب را کنار هم حساب کن: p = A XOR B، sum = p XOR Cin، g = A AND B و o = A OR B. توجه کن p هم جواب XOR است و هم بخشی از جمع، پس فقط یک بار بسازش. بعد با دو لایه مولتی‌پلکسر ۲ به ۱ انتخاب کن: OP0 درون هر جفت انتخاب می‌کند (جمع یا AND، و OR یا XOR) و OP1 بین دو جفت. رقم نقلی جمع Cout = g OR (p AND Cin) از برشی به برش دیگر زنجیر می‌شود و Cin بیت ۰ برابر LOW است. مرجع ۴۲۴ ترانزیستور می‌خورد، همان حد استاندارد. ۰۱۱۰ و ۰۰۱۱ را بیازمای: OP=۰۰ جواب ۱۰۰۱ (۶ + ۳) و OP=۱۱ جواب ۰۱۰۱ می‌دهد.' },
    B6: { en: 'Extend your B4 slice into a subtractor. A − B equals A + NOT B + 1, so XOR every B bit with a SUB signal (SUB = 1 only for OP = 001) and feed SUB into the first carry-in. Keep the final carry out: for ADD, C is that carry; for SUB, C is its complement (1 means A < B, a borrow). AND, OR and XOR work per bit as before. Force every output, C included, to 0 for OP = 101, 110 and 111. The reference costs 552 (par 570). Test 0011 − 0101 (1110 with C on), 0101 − 0011 (0010 with C off) and 1111 + 0001 (0000 with C on). When it passes, the panel below lets you seat it as your CPU’s ALU.', fa: 'برش B4 را به تفریق‌گر گسترش بده. A − B برابر A + NOT B + 1 است، پس هر بیت B را با سیگنال SUB، XOR کن (SUB فقط برای OP=۰۰۱ برابر ۱ است) و SUB را به رقم نقلی ورودی اول بده. رقم نقلی خروجی آخر را نگه دار: در ADD، C همان رقم نقلی است و در SUB متمم آن (۱ یعنی A < B، یعنی قرض). AND و OR و XOR مثل قبل بیت‌به‌بیت‌اند. برای OP=۱۰۱ و ۱۱۰ و ۱۱۱ همهٔ خروجی‌ها، از جمله C، را ۰ کن. مرجع ۵۵۲ ترانزیستور می‌خورد (حد استاندارد ۵۷۰). ۰۰۱۱ − ۰۱۰۱ (حاصل ۱۱۱۰ با C روشن)، ۰۱۰۱ − ۰۰۱۱ (حاصل ۰۰۱۰ با C خاموش) و ۱۱۱۱ + ۰۰۰۱ (حاصل ۰۰۰۰ با C روشن) را بیازمای. وقتی پاس شد، پنل پایین اجازه می‌دهد آن را به‌عنوان ALU پردازنده‌ات بنشانی.' },
    B5: { en: 'Four cells, each one a flip-flop that only listens when it is selected. Cell k keeps its value unless SEL_k = 1: D_in = (D AND SEL) OR (Q AND NOT SEL), the same hold-or-load trick as the register in B2. SEL_k = WE AND dec_k, where dec_k comes from decoding A1 A0 into four lines (the L6 decoder). To read, AND each cell’s Q with its decoder line and OR the four results, so only the addressed cell reaches the output. The reference costs 254, the par. Test: write 1 at address 2 and 0 at address 1, then change the address and read both back.', fa: 'چهار خانه، هرکدام یک فلیپ‌فلاپ که فقط وقتی انتخاب شده باشد گوش می‌کند. خانهٔ k مقدارش را نگه می‌دارد مگر SEL_k=۱ باشد: D_in = (D AND SEL) OR (Q AND NOT SEL)، همان ترفند نگه‌داشتن یا بارکردن ثبات B2. SEL_k = WE AND dec_k که dec_k از رمزگشایی A1 A0 به چهار خط می‌آید (همان دیکودر L6). برای خواندن Q هر خانه را با خط دیکودر خودش ANDکن و چهار نتیجه را OR کن تا فقط خانهٔ آدرس‌شده به خروجی برسد. مرجع ۲۵۴ ترانزیستور می‌خورد، همان حد استاندارد. امتحان کن: در آدرس ۲ مقدار ۱ و در آدرس ۱ مقدار ۰ بنویس، بعد آدرس را عوض کن و هر دو را بخوان.' },
    T0: { en: 'Put a NOT gate on the board, then wire A → NOT → Y. Drag from a right-hand dot to a left-hand dot.', fa: 'یک گیت NOT روی بوم بگذار و A ← NOT ← Y را سیم‌کشی کن. از نقطهٔ سمت راست به نقطهٔ سمت چپ بکش.' },
    L1: { en: 'One AND gate is enough: connect both switches to its two inputs and its output to the LED.', fa: 'یک گیت AND کافی است: هر دو کلید را به دو ورودی‌اش و خروجی‌اش را به LED وصل کن.' },
    L1b: { en: 'Wire A to BOTH inputs of one NAND gate, then its output to Y. NAND(x, x) = NOT x.', fa: 'A را به هر دو ورودی یک گیت NAND وصل کن و خروجی‌اش را به Y. NAND(x, x) = NOT x.' },
    L1c: { en: 'Put one NAND on A and B. Its output is NOT (A AND B). Send that through a second NAND with both inputs tied together: that NOT undoes the first one, so Y = A AND B. Two gates, 8 transistors.', fa: 'یک NAND روی A و B بگذار. خروجی‌اش NOT (A AND B) است. آن را به یک NAND دوم بده که هر دو ورودی‌اش به هم وصل باشد: این NOT اولی را خنثی می‌کند و Y = A AND B می‌شود. دو گیت، ۸ ترانزیستور.' },
    L1d: { en: 'Turn both inputs upside down first: one NAND with both inputs tied to A gives NOT A, another gives NOT B. Then NAND those two together: it is 0 only when both are 1, that is when A and B are both 0. So the result is 1 whenever A or B is 1. Three gates, 12 transistors.', fa: 'اول هر دو ورودی را وارونه کن: یک NAND که هر دو ورودی‌اش به A وصل است NOT A می‌دهد و یکی دیگر NOT B. بعد این دو را با یک NAND ترکیب کن: فقط وقتی ۰ می‌شود که هر دو ۱ باشند، یعنی A و B هر دو ۰ باشند. پس هر وقت A یا B ۱ باشد نتیجه ۱ است. سه گیت، ۱۲ ترانزیستور.' },
    L2: { en: 'Think of XOR as “not both, and not neither”. NAND(A, B) already says “not both”, so start with one NAND on A and B and call it N. Then see what happens if you NAND N with A and, separately, N with B: the first of those gates goes to 0 only for A = 1, B = 0, and the second only for A = 0, B = 1. A final NAND of those two results is 1 whenever either of them is 0, which is exactly XOR. That is 4 NAND gates in total (par 16 transistors), and N is reused by both middle gates, so wire its output to two places. Test the four rows 00, 01, 10, 11 in the live view; the lamp should light only on 01 and 10.', fa: 'XOR را «نه هر دو و نه هیچ‌کدام» ببین. NAND(A, B) همین الان «نه هر دو» را می‌گوید، پس اول یک NAND روی A و B بگذار و اسمش را N بگذار. بعد N را یک بار با A و یک بار جدا با B به NAND بده: گیت اول فقط برای A=۱ و B=۰ صفر می‌شود و گیت دوم فقط برای A=۰ و B=۱. در آخر NAND آن دو نتیجه هر وقت یکی‌شان ۰ باشد ۱ می‌دهد، و این دقیقاً XOR است. جمعاً ۴ گیت NAND می‌شود (حد استاندارد ۱۶ ترانزیستور) و خروجی N باید به دو جا وصل شود چون هر دو گیت میانی از آن استفاده می‌کنند. چهار سطر ۰۰، ۰۱، ۱۰ و ۱۱ را در نمای زنده بیازمای؛ لامپ فقط برای ۰۱ و ۱۰ باید روشن شود.' },
    L2b: { en: 'XNOR is NOT XOR. Build the four NANDs of L2, then add a fifth NAND with both inputs tied to the output: NAND(x, x) = NOT x. Five gates, 20 transistors.', fa: 'XNOR همان NOT از XOR است. چهار NAND مأموریت L2 را بساز و بعد یک NAND پنجم بگذار که هر دو ورودی‌اش به خروجی XOR وصل باشد: NAND(x, x) = NOT x. پنج گیت، ۲۰ ترانزیستور.' },
    L3: { en: 'Write the sums out: 0+0 = 00, 0+1 = 01, 1+0 = 01, 1+1 = 10. The right-hand bit is S and the left-hand bit is C. S is 1 only when the inputs differ, which is XOR. C is 1 only when both are 1, which is AND. Each input feeds two gates, so wire A and B to both. That is one XOR (12 transistors) plus one AND (6), exactly the par of 18. Check 1 + 1: the lamp S must be off and C on.', fa: 'جمع‌ها را بنویس: ۰+۰ = ۰۰، ۰+۱ = ۰۱، ۱+۰ = ۰۱، ۱+۱ = ۱۰. بیت سمت راست S است و بیت سمت چپ C. S فقط وقتی ۱ است که ورودی‌ها فرق کنند، یعنی XOR. C فقط وقتی هر دو ۱ باشند ۱ است، یعنی AND. هر ورودی به دو گیت می‌رود، پس A و B را به هر دو وصل کن. می‌شود یک XOR (۱۲ ترانزیستور) و یک AND (۶ ترانزیستور)، دقیقاً حد استاندارد ۱۸. ۱ + ۱ را امتحان کن: لامپ S خاموش و C روشن می‌شود.' },
    L3b: { en: 'D is the same XOR as in the half adder. The borrow is ‘A is 0 AND B is 1’: put a NOT on A and AND it with B. Total 12 + 2 + 6 = 20.', fa: 'D همان XOR نیم‌جمع‌کننده است. قرض یعنی «A صفر است و B یک است»: روی A یک NOT بگذار و با B آن را AND کن. جمعاً ۱۲ + ۲ + ۶ = ۲۰.' },
    L4: { en: 'Add the three bits in two steps. Step 1: add A and B with a half adder, giving a partial sum X = A XOR B and a carry G = A AND B. Step 2: add Cin to X with a second half adder, giving S = X XOR Cin and a carry H = X AND Cin. A carry leaves the adder if either step produced one, so Cout = G OR H (they can never both be 1). That is 2 XOR, 2 AND and 1 OR: 24 + 12 + 6 = 42 transistors, the par. X feeds two gates, so wire its output to both places. Test 1 + 1 + 1: both S and Cout must be on.', fa: 'سه بیت را در دو مرحله جمع کن. مرحلهٔ ۱: A و B را با یک نیم‌جمع‌کننده جمع کن؛ حاصل جزئی X = A XOR B و رقم نقلی G = A AND B. مرحلهٔ ۲: Cin را با X در نیم‌جمع‌کنندهٔ دوم جمع کن؛ S = X XOR Cin و رقم نقلی H = X AND Cin. اگر هر مرحله رقم نقلی بدهد، از جمع‌کننده بیرون می‌رود، پس Cout = G OR H (این دو هرگز با هم ۱ نمی‌شوند). یعنی ۲ XOR، ۲ AND و ۱ OR: ‏۲۴ + ۱۲ + ۶ = ۴۲ ترانزیستور، همان حد استاندارد. X به دو گیت می‌رود، پس خروجی‌اش را به هر دو جا وصل کن. ۱ + ۱ + ۱ را امتحان کن: هم S و هم Cout باید روشن شوند.' },
    L5: { en: 'A multiplexer is a switch for data: S picks which input reaches Y. Build each side as a gate that only lets its input through. “A AND NOT S” passes A when S is 0 and gives 0 otherwise; “B AND S” passes B when S is 1 and gives 0 otherwise. At any moment one side is 0, so an OR merges them cleanly. Cost: 1 NOT (2) + 2 AND (12) + 1 OR (6) = 20, the par. S feeds both the NOT and the second AND, so wire it twice. Check S = 0 with A = 1, B = 0 (Y on) and S = 1 with the same inputs (Y off).', fa: 'مولتی‌پلکسر کلید داده است: S تعیین می‌کند کدام ورودی به Y برسد. هر طرف را گیتی بساز که فقط ورودی خودش را رد کند. «A AND NOT S» وقتی S=۰ است A را رد می‌کند و وگرنه ۰ می‌دهد؛ «B AND S» وقتی S=۱ است B را رد می‌کند و وگرنه ۰. در هر لحظه یکی از دو طرف ۰ است، پس یک OR آن‌ها را تمیز ترکیب می‌کند. هزینه: ۱ NOT (۲) + ۲ AND (۱۲) + ۱ OR (۶) = ۲۰، همان حد استاندارد. S هم به NOT می‌رود و هم به AND دوم، پس دو بار وصلش کن. امتحان کن: S=۰ با A=۱ و B=۰ (Y روشن) و S=۱ با همین ورودی‌ها (Y خاموش).' },
    L5b: { en: 'Each output is A ANDed with a selector: Y0 = A AND (NOT S), Y1 = A AND S. One NOT and two ANDs: 2 + 6 + 6 = 14.', fa: 'هر خروجی A است که با یک انتخاب‌گر AND شده: Y0 = A AND (NOT S) و Y1 = A AND S. یک NOT و دو AND: ۲ + ۶ + ۶ = ۱۴.' },
    L6: { en: 'A decoder lights exactly one output for each input pair. Each output is an AND that recognizes one pattern: Y3 is A1 AND A0, Y2 is A1 AND (NOT A0), Y1 is (NOT A1) AND A0. Y0 needs both inputs off, and a NOR does that in one gate (4 transistors, cheaper than two NOTs and an AND). Make NOT A1 and NOT A0 once and reuse them. Total: 2 NOT (4) + NOR (4) + 3 AND (18) = 26, the par. Test all four rows: exactly one lamp is on each time, and 00 lights Y0.', fa: 'رمزگشا برای هر جفت ورودی دقیقاً یک خروجی را روشن می‌کند. هر خروجی یک AND است که یک الگو را می‌شناسد: Y3 برابر A1 AND A0 است، Y2 برابر A1 AND (NOT A0) و Y1 برابر (NOT A1) AND A0. Y0 هر دو ورودی خاموش می‌خواهد و یک NOR همین را با یک گیت می‌دهد (۴ ترانزیستور، ارزان‌تر از دو NOT و یک AND). NOT A1 و NOT A0 را یک بار بساز و دوباره استفاده کن. مجموع: ۲ NOT (۴) + NOR (۴) + ۳ AND (۱۸) = ۲۶، همان حد استاندارد. هر چهار سطر را بیازمای: هر بار دقیقاً یک لامپ روشن است و ۰۰ لامپ Y0 را روشن می‌کند.' },
    L7: { en: 'Majority means at least two of the three are on. Split it into two cases: A and B are both on, or C is on together with at least one of A, B. That is (A AND B) OR (C AND (A OR B)). Four gates (2 AND, 2 OR) at 6 each gives 24, the par. The obvious form AB + AC + BC needs 3 ANDs and 2 ORs (30), so this one saves 6 transistors by testing C against a single OR of A and B. Test 1-1-0 (on), 1-0-1 (on), 0-1-0 (off) and 0-0-0 (off).', fa: 'اکثریت یعنی دست‌کم دو تا از سه ورودی روشن باشند. آن را به دو حالت بشکن: A و B هر دو روشن‌اند، یا C همراه دست‌کم یکی از A و B روشن است. یعنی (A AND B) OR (C AND (A OR B)). چهار گیت (۲ AND و ۲ OR) هرکدام ۶ ترانزیستور می‌شود ۲۴، همان حد استاندارد. شکل ساده‌تر AB + AC + BC سه AND و دو OR می‌خواهد (۳۰)، پس این شکل ۶ ترانزیستور صرفه‌جویی می‌کند، چون C فقط با یک OR از A و B سنجیده می‌شود. سه حالت ۱-۱-۰ (روشن)، ۱-۰-۱ (روشن)، ۰-۱-۰ (خاموش) و ۰-۰-۰ (خاموش) را بیازمای.' },
    L7b: { en: 'The numbers 10 to 15 are 1010 to 1111: all have D3 = 1 and at least one of D2, D1 equal to 1. So Y = D3 AND (D2 OR D1). D0 is not needed. 6 + 6 = 12.', fa: 'عددهای ۱۰ تا ۱۵ می‌شوند ۱۰۱۰ تا ۱۱۱۱: همه D3=۱ دارند و دست‌کم یکی از D2 و D1 برابر ۱ است. پس Y = D3 AND (D2 OR D1). D0 لازم نیست. ۶ + ۶ = ۱۲.' },
    L7c: { en: 'Y1 = I3 OR I2. V = any input = Y1 OR I1 OR I0. Y0 is 1 for I3, or for I1 when I2 is off: Y0 = I3 OR (NOT I2 AND I1). 6 + 14 + 12 = 32.', fa: 'Y1 = I3 OR I2. V یعنی هر ورودی: Y1 OR I1 OR I0. Y0 برای I3 برابر ۱ است، یا برای I1 وقتی I2 خاموش است: Y0 = I3 OR (NOT I2 AND I1). ۶ + ۱۴ + ۱۲ = ۳۲.' },
    L7d: { en: 'Two bits are equal when they match: that is XNOR. Take E1 = XNOR(A1, B1) and E0 = XNOR(A0, B0). The numbers are equal only if both pairs match, so EQ = E1 AND E0. Three gates, 30 transistors.', fa: 'دو بیت وقتی برابرند که یکسان باشند: این همان XNOR است. E1 = XNOR(A1, B1) و E0 = XNOR(A0, B0) را بساز. دو عدد فقط وقتی برابرند که هر دو جفت یکسان باشند، پس EQ = E1 AND E0. سه گیت، ۳۰ ترانزیستور.' },
    L8: { en: 'Compare in two layers. Equal bit by bit is XNOR, so E1 = XNOR(A1, B1), E0 = XNOR(A0, B0) and EQ = E1 AND E0. For one bit, “A is bigger” means A AND NOT B. So GT = (A1 AND NOT B1) OR (E1 AND (A0 AND NOT B0)): the high bit decides, and only if the high bits tie does the low bit get a vote. LT is “neither GT nor EQ”, one NOR. The reference uses 10 gates for 62 transistors (par 80, so you have room). Test 10 vs 01 (GT), 01 vs 01 (EQ) and 01 vs 10 (LT).', fa: 'مقایسه را در دو لایه انجام بده. برابری بیت‌به‌بیت XNOR است، پس E1 = XNOR(A1, B1)، E0 = XNOR(A0, B0) و EQ = E1 AND E0. برای یک بیت «A بزرگ‌تر است» یعنی A AND NOT B. پس GT = (A1 AND NOT B1) OR (E1 AND (A0 AND NOT B0)): بیت بالا تصمیم می‌گیرد و فقط اگر بیت‌های بالا برابر بودند نوبت بیت پایین می‌رسد. LT یعنی «نه GT و نه EQ»، یک NOR. مرجع ۱۰ گیت و ۶۲ ترانزیستور دارد (حد استاندارد ۸۰ است، پس جا داری). ۱۰ در برابر ۰۱ (GT)، ۰۱ در برابر ۰۱ (EQ) و ۰۱ در برابر ۱۰ (LT) را بیازمای.' },
    L9: { en: 'Parity is 1 when an odd number of inputs are on, and XOR is exactly that for two bits. XOR is associative, so you can pair them up: P = (A XOR B) XOR (C XOR D). Three XOR gates at 12 transistors is 36, the par. Pairing (a tree) is two gates deep, while a chain A, B, C, D is three deep for the same cost, which matters later for speed. Test 1000 (P on), 1100 (off) and 1110 (on).', fa: 'توازن وقتی ۱ است که تعداد فردی از ورودی‌ها روشن باشند و XOR برای دو بیت دقیقاً همین است. XOR شرکت‌پذیر است، پس می‌توانی جفت‌جفت کنی: P = (A XOR B) XOR (C XOR D). سه XOR با ۱۲ ترانزیستور می‌شود ۳۶، همان حد استاندارد. جفت‌کردن (درختی) دو گیت عمق دارد ولی زنجیرهٔ A، B، C، D با همین هزینه سه گیت عمق می‌گیرد که بعداً روی سرعت اثر دارد. ۱۰۰۰ (P روشن)، ۱۱۰۰ (خاموش) و ۱۱۱۰ (روشن) را بیازمای.' },
    L9b: { en: 'B2 = G2: wire it straight through. B1 = G2 XOR G1. B0 = B1 XOR G0, reusing the B1 result. Two XORs = 24.', fa: 'B2 = G2: مستقیم وصل کن. B1 = G2 XOR G1. B0 = B1 XOR G0 و از همان نتیجهٔ B1 استفاده کن. دو XOR می‌شود ۲۴.' },
    S1: { en: 'Use two NOR gates and wire each output into an input of the other. Gate 1: Q = NOR(R, Qbar). Gate 2: Qbar = NOR(S, Q). This is a loop, and it is the memory. Try it in order: S = 1 makes Q = 1; then set S back to 0 and Q stays 1 because Qbar is holding it; now R = 1 clears Q to 0 and it stays 0 after R returns to 0. Two NORs cost 8 transistors, the par. Do not press S and R together: that is the forbidden state.', fa: 'دو گیت NOR بگذار و خروجی هرکدام را به یکی از ورودی‌های دیگری وصل کن. گیت ۱: Q = NOR(R, Qbar). گیت ۲: Qbar = NOR(S, Q). این یک حلقه است و همین حلقه حافظه است. به ترتیب امتحان کن: S = ۱ می‌کند Q = ۱؛ بعد S را ۰ کن و Q ۱ می‌ماند چون Qbar نگهش داشته؛ حالا R = ۱ می‌کند Q = ۰ و بعد از برگشتن R به ۰ هم ۰ می‌ماند. دو NOR می‌شود ۸ ترانزیستور، همان حد استاندارد. S و R را با هم نزن: حالت ممنوع است.' },
    S1b: { en: 'Use the cross-coupled NAND latch: s = NAND(D, E) and r = NAND(NOT D, E) feed Q = NAND(s, Qb) and Qb = NAND(r, Q). When E = 0 both s and r are 1, so the latch just remembers. One NOT + four NAND = 18.', fa: 'از لچ NAND ضربدری استفاده کن: s = NAND(D, E) و r = NAND(NOT D, E) به Q = NAND(s, Qb) و Qb = NAND(r, Q) می‌روند. وقتی E=۰ است هر دو s و r برابر ۱ می‌شوند و لچ فقط نگه می‌دارد. یک NOT + چهار NAND = ۱۸.' },
    S2: { en: 'A flip-flop copies its D input only on the clock edge. To toggle, D must always be the opposite of the current Q when T = 1, and equal to Q when T = 0. That is exactly D = T XOR Q: wire the flip-flop output Q back into the XOR together with T, and the XOR output into D. One DFF (20) plus one XOR (12) is 32, the par. Test: T = 0 and a clock tick leaves Q unchanged; T = 1 flips it on every tick.', fa: 'فلیپ‌فلاپ فقط در لبهٔ کلاک D را کپی می‌کند. برای وارونه‌شدن باید وقتی T=۱ است D همیشه برعکس Q فعلی باشد و وقتی T=۰ است برابر Q. این دقیقاً D = T XOR Q است: خروجی Q فلیپ‌فلاپ را همراه T به XOR بده و خروجی XOR را به D. یک DFF (۲۰) به‌اضافهٔ یک XOR (۱۲) می‌شود ۳۲، همان حد استاندارد. امتحان کن: با T=۰ یک کلاک Q را عوض نمی‌کند و با T=۱ در هر کلاک وارونه می‌شود.' },
    S3: { en: 'Count 00, 01, 10, 11, 00 and look at each bit. The low bit Q0 flips on every tick, so D0 = NOT Q0. The high bit Q1 flips only when Q0 is 1 (that is when 01 becomes 10 and 11 becomes 00), which is the toggle rule from S2 with T = Q0, so D1 = Q1 XOR Q0. Two flip-flops share the same clock. The reference costs 54 transistors (par 60): 2 DFF, 1 NOT and 1 XOR. Check that after 4 ticks you are back at 00.', fa: 'شمارش ۰۰، ۰۱، ۱۰، ۱۱، ۰۰ را بنویس و هر بیت را جدا ببین. بیت پایین Q0 در هر کلاک وارونه می‌شود، پس D0 = NOT Q0. بیت بالا Q1 فقط وقتی وارونه می‌شود که Q0 برابر ۱ باشد (یعنی ۰۱ به ۱۰ و ۱۱ به ۰۰ می‌رود)؛ این همان قاعدهٔ وارونه‌شدن S2 با T = Q0 است، پس D1 = Q1 XOR Q0. هر دو فلیپ‌فلاپ یک کلاک مشترک دارند. مرجع ۵۴ ترانزیستور می‌خورد (حد استاندارد ۶۰): ۲ DFF و ۱ NOT و ۱ XOR. بررسی کن بعد از ۴ کلاک دوباره به ۰۰ برگردی.' },
    S4: { en: 'A shift register moves every stored bit one place along on each clock tick. Wire the input D to the first flip-flop, the first one’s Q to the second one’s D, and so on down the chain, with the same clock on all four. Four DFFs at 20 is 80, the par. A bit you put in appears at Q0 after one tick and reaches Q3 after four. Test by feeding a single 1 and watching it walk down the row.', fa: 'ثبات شیفت در هر کلاک هر بیت ذخیره‌شده را یک خانه جلو می‌برد. ورودی D را به فلیپ‌فلاپ اول وصل کن، Q اولی را به D دومی و همین‌طور تا آخر، با یک کلاک مشترک برای هر چهار. چهار DFF با ۲۰ ترانزیستور می‌شود ۸۰، همان حد استاندارد. بیتی که وارد می‌کنی بعد از یک کلاک در Q0 دیده می‌شود و بعد از چهار کلاک به Q3 می‌رسد. با دادن یک ۱ تنها بیازمای و ببین چطور در ردیف جلو می‌رود.' },
    S5: { en: 'Give each lamp a state. Use two flip-flops and the sequence 00 = green, 01 = yellow, 10 = red, then back to 00. Decode the lamps from the state: G = NOR(Q1, Q0), Y = Q0 AND NOT Q1, R = Q1 AND NOT Q0. Now work out the next state: from green (00) go to 01, from yellow (01) go to 10, from red (10) go to 00. So D0 = G (it is 1 only when you are in green) and D1 = Y. Nothing sets a flip-flop to 1 from red, so it falls back to 00 by itself. The flip-flops start at 00, which is green. The reference costs 60 transistors (par 90).', fa: 'به هر لامپ یک حالت بده. دو فلیپ‌فلاپ بگذار و دنبالهٔ ۰۰ = سبز، ۰۱ = زرد، ۱۰ = قرمز و بعد دوباره ۰۰ را بساز. لامپ‌ها را از روی حالت رمزگشایی کن: G = NOR(Q1, Q0)، Y = Q0 AND NOT Q1 و R = Q1 AND NOT Q0. حالا حالت بعدی را حساب کن: از سبز (۰۰) به ۰۱، از زرد (۰۱) به ۱۰ و از قرمز (۱۰) به ۰۰. پس D0 = G (فقط وقتی ۱ است که در سبز باشی) و D1 = Y. از قرمز چیزی فلیپ‌فلاپ را ۱ نمی‌کند، پس خودش به ۰۰ برمی‌گردد. فلیپ‌فلاپ‌ها از ۰۰ شروع می‌کنند که سبز است. مرجع ۶۰ ترانزیستور می‌خورد (حد استاندارد ۹۰).' },
  };

  // kind: 'logic' | 'cpu';  st: {level:0..2} owned by the caller;  opts.onLoad(code) for cpu
  function hintsPanel(kind, m, st, opts) {
    opts = opts || {};
    var box = h('div', { class: 'hints' });
    function render() {
      box.innerHTML = ''; box.classList.toggle('open', st.level > 0);
      var hint = kind === 'logic' ? (LOGIC_H1[m.id] && LOGIC_H1[m.id][App.lang]) : (m.hint && m.hint[App.lang]);
      if (st.level >= 1 && hint) box.appendChild(h('div', { class: 'msg warn', text: '💡 ' + hint }));
      if (st.level >= 2) {
        if (kind === 'logic') {
          if (opts.onBoard) box.appendChild(h('div', { class: 'row', style: 'margin-top:6px' }, h('button', { class: 'primary', 'data-sol-board': '1', text: '🧩 ' + App.t('h_onboard'), onclick: opts.onBoard })));
          box.appendChild(h('h4', { text: L('Wiring recipe', 'دستور ساخت') }));
          box.appendChild(h('div', { class: 'dim', style: 'font-size:.8rem', text: App.t('h_recipe') }));
          box.appendChild(code(Sol.FORMULA[m.id] || ''));
        } else {
          var src = Sol.CPU[m.id] || '', cfg = (opts.getCfg ? opts.getCfg() : playerCfg()), need = Sol.CPU_NEEDS[m.id];
          box.appendChild(h('h4', { text: App.t('h_solution') }));
          box.appendChild(code(src));
          var used = usedMnemonics(src);
          box.appendChild(h('div', { class: 'row', style: 'font-size:.8rem' }, h('span', { class: 'dim', text: App.t('h_uses') }),
            used.map(function (u) { var ok = cfg.ops.indexOf(u) >= 0; return h('span', { class: 'badge' + (ok ? ' on' : ''), title: ok ? '' : App.t('h_missing'), text: (ok ? '✓ ' : '✗ ') + u }); })));
          box.appendChild(h('div', { class: 'dim', style: 'font-size:.8rem', text: App.t('h_tested_on') + ' ' + NEEDS_TXT[need][App.lang] }));
          if (opts.onLoad) box.appendChild(h('div', { class: 'row', style: 'margin-top:6px' }, h('button', { text: '⤓ ' + App.t('h_load'), onclick: function () { opts.onLoad(src); App.toast(App.t('h_load_ok')); } })));
        }
      }
      var row = h('div', { class: 'row', style: 'margin-top:6px' });
      if (st.level < 1) row.appendChild(h('button', { class: 'ghost', text: App.t('h_hint1'), onclick: function () { st.level = 1; App.rlog({ k: 'hint', m: m.id, l: 1 }); render(); } }));
      else if (st.level < 2) row.appendChild(h('button', { class: 'ghost', text: App.t(kind === 'logic' ? 'h_hint2_logic' : 'h_hint2_cpu'), onclick: function () {
        if (window.confirm(App.t('h_confirm_sol'))) { st.level = 2; App.rlog({ k: 'hint', m: m.id, l: 2 }); render(); }
      } }));
      box.appendChild(row);
    }
    render();
    return box;
  }

  // ------------------------------------------------------------------ topic content
  var GROUP_NAMES = {
    ctl: ['Control', 'کنترل'], move: ['Move / constants', 'جابه‌جایی و ثابت'], mem: ['Memory', 'حافظه'], alu: ['Arithmetic & compare', 'حساب و مقایسه'],
    logic: ['Logic', 'منطق بیتی'], shift: ['Shift', 'شیفت'], mul: ['Multiply', 'ضرب'], jump: ['Jumps', 'پرش‌ها'], stack: ['Stack & calls', 'پشته و فراخوانی'], io: ['Input / output', 'ورودی/خروجی']
  };

  function topicStart() {
    var d = h('div');
    d.appendChild(html(L(
      '<h3>What is this game?</h3><p>You climb from the smallest building block to a computer of your own: <b>logic gates → memory and counters → your own CPU → programs that run on it</b>. Every mission has a goal and an automatic checker, so you always know if you got it right.</p>' +
      '<h3>Your first 10 minutes</h3><ol><li>Open the <b>Logic Lab</b>, pick mission <b>L1</b>, add an AND gate, wire the two switches into it and its output to the LED, then press <b>Check</b>.</li>' +
      '<li>Do L2–L9 (adders, multiplexer, decoder…), then the memory missions S1–S5.</li>' +
      '<li>Open the <b>CPU Lab</b>. In <b>Design</b> choose your parts and instructions; in <b>Program</b> write assembly for it and solve C1–C10.</li></ol>' +
      '<h3>Stars</h3><p>Logic: ★ correct, ★ small (transistors ≤ target). CPU: ★ correct, ★ fast (clock cycles ≤ target), ★ lean (gates and program size ≤ target). Stars are optional: the next mission unlocks as soon as you solve one.</p>' +
      '<h3>When you are stuck</h3><ul><li>Each mission has <b>hints</b>: first a nudge, then the full recipe or solution. Peeking costs nothing.</li><li>The <b>Guided tour</b> below points at every part of the screen.</li><li>The <b>Glossary</b> explains words like ALU, opcode, flag.</li><li>Your work is saved automatically in this browser. Use <b>Export</b> in <b>⚙ Settings</b> to keep a backup file.</li></ul>',
      '<h3>این بازی چیست؟</h3><p>از کوچک‌ترین قطعه شروع می‌کنی و به کامپیوتر خودت می‌رسی: <b>گیت منطقی ← حافظه و شمارنده ← CPU خودت ← برنامه‌هایی که روی آن اجرا می‌شود</b>. هر مأموریت یک هدف و یک بررسی‌کنندهٔ خودکار دارد، پس همیشه می‌فهمی درست کرده‌ای یا نه.</p>' +
      '<h3>۱۰ دقیقهٔ اول</h3><ol><li><b>آزمایشگاه منطق</b> را باز کن، مأموریت <b>L1</b> را انتخاب کن، یک گیت AND بگذار، دو کلید را به ورودی‌هایش و خروجی‌اش را به LED وصل کن و <b>بررسی</b> را بزن.</li>' +
      '<li>L2 تا L9 (جمع‌کننده، مولتی‌پلکسر، دیکودر…) و بعد مأموریت‌های حافظه S1 تا S5 را حل کن.</li>' +
      '<li>به <b>آزمایشگاه CPU</b> برو. در تب <b>طراحی</b> قطعات و دستورها را انتخاب کن؛ در تب <b>برنامه</b> برایش اسمبلی بنویس و C1 تا C10 را حل کن.</li></ol>' +
      '<h3>ستاره‌ها</h3><p>منطق: ★ درست، ★ کوچک (ترانزیستور ≤ هدف). CPU: ★ درست، ★ سریع (کلاک ≤ هدف)، ★ لاغر (گیت و اندازهٔ برنامه ≤ هدف). ستاره اختیاری است: با حل یک مأموریت، مأموریت بعدی باز می‌شود.</p>' +
      '<h3>وقتی گیر کردی</h3><ul><li>هر مأموریت <b>راهنمایی مرحله‌ای</b> دارد: اول یک اشاره، بعد دستور ساخت یا راه‌حل کامل. دیدنش هیچ جریمه‌ای ندارد.</li><li><b>تور راهنما</b> (پایین) همهٔ بخش‌های صفحه را نشان می‌دهد.</li><li><b>واژه‌نامه</b> کلمه‌هایی مثل ALU، اپکد و پرچم را توضیح می‌دهد.</li><li>کارهایت خودکار در همین مرورگر ذخیره می‌شود. برای نسخهٔ پشتیبان از «خروجی» در <b>⚙ تنظیمات</b> استفاده کن.</li></ul>')));
    d.appendChild(h('div', { class: 'row wrap', style: 'margin-top:8px' },
      h('button', { class: 'primary', text: '🎯 ' + L('Tour: Logic Lab', 'تور آزمایشگاه منطق'), onclick: function () { goTour('logic'); } }),
      h('button', { class: 'primary', text: '🎯 ' + L('Tour: CPU design', 'تور طراحی CPU'), onclick: function () { goTour('design'); } }),
      h('button', { class: 'primary', text: '🎯 ' + L('Tour: programming', 'تور برنامه‌نویسی'), onclick: function () { goTour('program'); } }),
      [['plc', 'PLC', 'PLC'], ['robot', 'Robot', 'ربات'], ['mach', 'AVR / ARM', 'AVR / ARM'], ['chal', 'Challenges', 'چالش‌ها'], ['contest', 'Contest', 'مسابقه'], ['console', 'Console', 'کنسول'], ['chip8', 'CHIP-8', 'CHIP-8'], ['cluster', 'Cluster', 'خوشه'], ['computer', 'Computer', 'کامپیوتر']].map(function (x) {
        return h('button', { text: '🎯 ' + L('Tour: ', 'تور ') + L(x[1], x[2]), 'data-tour-go': x[0], onclick: function () { goTour(x[0]); } }); })));
    return d;
  }

  function topicLogic() {
    return html(L(
      '<h3>Wiring</h3><ul><li><b>Drag from a right-hand dot to a left-hand dot</b> to wire. Dropping on the body of a gate connects to its first free input.</li>' +
      '<li><b>On a phone, tap instead of dragging:</b> tap the right-hand (output) dot, it glows and every input dot you can reach lights up; then tap an input dot, or the part itself for its first free input. Tap empty space or the same dot again to cancel.</li>' +
      '<li>An input pin accepts <b>one</b> wire (a new wire replaces the old one). One output can feed many inputs.</li>' +
      '<li>To <b>move or remove a wire</b>: drag from the input dot it ends on. Drop it on another dot to re-route it, or on empty space to delete it. You can also click a wire and press <b>Delete</b>.</li>' +
      '<li>Drag a part by its body to move it. Parts that belong to a mission (named switches and LEDs) can be moved but not deleted.</li></ul>' +
      '<h3>Switches, clock, LEDs</h3><ul><li>Click a <b>switch</b> to flip it 0/1. Wires and dots turn blue for 1.</li><li>Click the <b>⏱ clock</b> (or the “Clock pulse” button) for one full tick: 0 → 1 → 0.</li><li>An <b>unconnected input</b> (empty dot) reads as 0. The checker warns about those.</li></ul>' +
      '<h3>Memory parts</h3><ul><li><b>DFF</b> (D flip-flop): top pin D, lower pin <b>&gt;</b> is the clock. On every rising clock edge it stores D into Q. Q starts at 0.</li><li>You can wire an output back into an input (a loop). That is how latches work. If a loop never settles, the board warns “oscillates”.</li></ul>' +
      '<h3>Costs</h3><p>Transistors per part: NOT 2, NAND/NOR 4, AND/OR 6, XOR/XNOR 12, DFF 20. “Small” star = total ≤ target.</p>' +
      '<h3>Common mistakes</h3><ul><li>Wire started from an <i>input</i> dot of an unwired pin: nothing happens. Start from an output dot.</li><li>Forgot to connect the output to the LED.</li><li>Used a gate that this mission does not allow (the list under the goal).</li><li>Check shows ✗ rows: compare “expected” and “got” in that row to see which input combination fails.</li></ul>' +
      '<h3>Sandbox</h3><p>Free build with every part. Name the switches and LEDs automatically; once the circuit has ≤ 6 switches, a live truth table appears.</p>',
      '<h3>سیم‌کشی</h3><ul><li><b>از نقطهٔ سمت راست یک قطعه به نقطهٔ سمت چپ قطعهٔ دیگر بکش</b> تا سیم شود. اگر روی بدنهٔ گیت رها کنی به اولین ورودی خالی وصل می‌شود.</li>' +
      '<li><b>روی گوشی به‌جای کشیدن بزن:</b> روی نقطهٔ راست (خروجی) بزن؛ می‌درخشد و همهٔ ورودی‌هایی که می‌شود وصل کرد روشن می‌شوند. بعد روی یک نقطهٔ ورودی بزن، یا روی خود قطعه تا به اولین ورودی خالی وصل شود. برای لغو روی فضای خالی یا دوباره روی همان نقطه بزن.</li>' +
      '<li>هر پایهٔ ورودی <b>یک</b> سیم می‌گیرد (سیم جدید جای قبلی را می‌گیرد). یک خروجی می‌تواند به چند ورودی برود.</li>' +
      '<li>برای <b>جابه‌جایی یا حذف سیم</b>: از نقطهٔ ورودی‌ای که سیم به آن رسیده بکش. روی نقطهٔ دیگر رها کنی مسیرش عوض می‌شود، در جای خالی رها کنی حذف می‌شود. یا روی سیم کلیک کن و <b>Delete</b> بزن.</li>' +
      '<li>قطعه را از بدنه‌اش بکش تا جابه‌جا شود. قطعه‌های مأموریت (کلید و LED نام‌دار) جابه‌جا می‌شوند ولی حذف نمی‌شوند.</li></ul>' +
      '<h3>کلید، کلاک، LED</h3><ul><li>روی <b>کلید</b> کلیک کن تا ۰/۱ شود. سیم‌ها و نقطه‌ها برای ۱ آبی می‌شوند.</li><li>روی <b>⏱ کلاک</b> (یا دکمهٔ «پالس کلاک») کلیک کن تا یک تیک کامل بخورد: ۰ ← ۱ ← ۰.</li><li><b>ورودیِ وصل‌نشده</b> (نقطهٔ خالی) ۰ خوانده می‌شود. بررسی‌کننده دربارهٔ آن‌ها هشدار می‌دهد.</li></ul>' +
      '<h3>قطعه‌های حافظه</h3><ul><li><b>DFF</b> (فلیپ‌فلاپ D): پایهٔ بالا D است و پایهٔ پایین <b>&gt;</b> کلاک. در هر لبهٔ بالارونده D را در Q ذخیره می‌کند. Q از ۰ شروع می‌شود.</li><li>می‌توانی خروجی را به ورودی برگردانی (حلقه). لچ‌ها همین‌طور کار می‌کنند. اگر حلقه هرگز پایدار نشود برد هشدار «نوسان» می‌دهد.</li></ul>' +
      '<h3>هزینه</h3><p>ترانزیستور هر قطعه: NOT ۲، NAND/NOR ۴، AND/OR ۶، XOR/XNOR ۱۲، DFF ۲۰. ستارهٔ «کوچک» یعنی مجموع ≤ هدف.</p>' +
      '<h3>اشتباه‌های رایج</h3><ul><li>کشیدن سیم از نقطهٔ <i>ورودی</i> یک پایهٔ بدون سیم: اتفاقی نمی‌افتد. از نقطهٔ خروجی شروع کن.</li><li>فراموش کردن وصل کردن خروجی به LED.</li><li>استفاده از گیتی که مأموریت اجازه نمی‌دهد (فهرست زیر هدف).</li><li>اگر بررسی ردیف ✗ نشان داد، «انتظار» و «خروجی» همان ردیف را مقایسه کن تا بفهمی کدام ترکیب ورودی غلط است.</li></ul>' +
      '<h3>محیط آزاد</h3><p>ساخت آزاد با همهٔ قطعات. کلیدها و LEDها خودکار نام می‌گیرند و وقتی مدار ≤ ۶ کلید داشته باشد جدول درستی زنده نشان داده می‌شود.</p>'));
  }

  function topicDesign() {
    return html(L(
      '<h3>The idea</h3><p>Every choice makes the CPU more capable <i>and</i> more expensive or slower. Mission stars reward finding a good balance, not the biggest CPU.</p>' +
      '<h3>The settings</h3><ul>' +
      '<li><b>Data width</b>: bits per register. 4 bits hold 0–15, 8 bits 0–255, 16 bits 0–65535. Wider = more gates and a slower ALU.</li>' +
      '<li><b>Registers</b>: the CPU’s fastest scratch space. More registers make programs easier but cost gates and widen every instruction.</li>' +
      '<li><b>Immediate / address field</b>: the number written inside an instruction, used for constants and jump targets. It also sets the <b>program ROM size = 2^bits words</b>. 8 bits means constants up to 255 and programs up to 256 instructions. <b>ROM is usually the biggest cost</b>, so shrink this when your program is short and constants are small.</li>' +
      '<li><b>RAM</b>: data memory for arrays. Only as big as you need.</li>' +
      '<li><b>Stack depth</b>: needed only for CALL, RET, PUSH, POP. Use 0 if you do not use them.</li>' +
      '<li><b>Control style</b>: <i>multi-cycle</i> = fast clock but each instruction takes 3–4 cycles; <i>single-cycle</i> = 1 cycle per instruction but a much slower clock. Real run time = cycles × clock period, which the results panel shows.</li></ul>' +
      '<h3>Instructions and opcodes</h3><ul><li>Tick the instructions you want. Each has its own gate cost; <b>MUL is by far the most expensive</b>.</li><li>Opcodes are assigned automatically. You may type your own numbers; they must be unique. Bigger numbers need more opcode bits and make instructions wider.</li><li>A program can only use instructions your CPU has. Missing one? The assembler says so and you add it here.</li></ul>' +
      '<h3>Instruction word</h3><p>Each instruction is <span class="tag">opcode | rd | rs | imm</span>: which operation, destination register, source register, constant/address. Total width = the ROM word size.</p>' +
      '<h3>Getting a “lean” star</h3><ol><li>Remove instructions you never use (especially MUL and the stack ones).</li><li>Lower RAM to what the mission needs.</li><li>Reduce the immediate field only if your constants and program length still fit.</li><li>Use 0 stack if you never CALL.</li></ol>',
      '<h3>ایده</h3><p>هر انتخاب CPU را قدرتمندتر می‌کند <i>و</i> گران‌تر یا کندتر. ستارهٔ مأموریت‌ها تعادل خوب را پاداش می‌دهد، نه بزرگ‌ترین CPU را.</p>' +
      '<h3>تنظیم‌ها</h3><ul>' +
      '<li><b>عرض داده</b>: تعداد بیت هر رجیستر. ۴ بیت = ۰ تا ۱۵، ۸ بیت = ۰ تا ۲۵۵، ۱۶ بیت = ۰ تا ۶۵۵۳۵. پهن‌تر یعنی گیت بیشتر و ALU کندتر.</li>' +
      '<li><b>رجیسترها</b>: سریع‌ترین جای نگهداری موقت. بیشتر بودنشان برنامه‌نویسی را راحت می‌کند ولی گیت می‌خورد و هر دستور را پهن‌تر می‌کند.</li>' +
      '<li><b>فیلد immediate / آدرس</b>: عددی که داخل خود دستور نوشته می‌شود، برای ثابت‌ها و مقصد پرش. این فیلد <b>اندازهٔ ROM برنامه = ۲ به توان تعداد بیت</b> را هم تعیین می‌کند. ۸ بیت یعنی ثابت تا ۲۵۵ و برنامه تا ۲۵۶ دستور. <b>ROM معمولاً بزرگ‌ترین هزینه است</b>؛ اگر برنامه‌ات کوتاه و ثابت‌هایت کوچک است این را کم کن.</li>' +
      '<li><b>RAM</b>: حافظهٔ داده برای آرایه‌ها. فقط به اندازهٔ لازم.</li>' +
      '<li><b>عمق پشته</b>: فقط برای CALL، RET، PUSH و POP لازم است. اگر استفاده نمی‌کنی ۰ بگذار.</li>' +
      '<li><b>سبک کنترل</b>: <i>چندکلاکی</i> = کلاک سریع ولی هر دستور ۳ تا ۴ کلاک؛ <i>تک‌کلاکی</i> = هر دستور ۱ کلاک ولی کلاک خیلی کندتر. زمان واقعی اجرا = کلاک × دورهٔ کلاک که پنل نتایج نشان می‌دهد.</li></ul>' +
      '<h3>دستورها و اپکد</h3><ul><li>دستورهای دلخواهت را تیک بزن. هرکدام هزینهٔ گیت خودش را دارد؛ <b>MUL با فاصله گران‌ترین است</b>.</li><li>اپکدها خودکار تعیین می‌شوند. می‌توانی عدد دلخواه بنویسی ولی باید یکتا باشد. عددهای بزرگ‌تر بیت اپکد بیشتری می‌خواهند و دستور را پهن‌تر می‌کنند.</li><li>برنامه فقط از دستورهای CPU خودت می‌تواند استفاده کند. دستوری کم است؟ اسمبلر می‌گوید و تو اینجا اضافه‌اش می‌کنی.</li></ul>' +
      '<h3>کلمهٔ دستور</h3><p>هر دستور <span class="tag">اپکد | rd | rs | imm</span> است: کدام عمل، رجیستر مقصد، رجیستر مبدأ، ثابت/آدرس. پهنای کل = اندازهٔ کلمهٔ ROM.</p>' +
      '<h3>گرفتن ستارهٔ «لاغر»</h3><ol><li>دستورهایی که استفاده نمی‌کنی حذف کن (مخصوصاً MUL و دستورهای پشته).</li><li>RAM را به اندازهٔ نیاز مأموریت کم کن.</li><li>فیلد immediate را فقط تا جایی کم کن که ثابت‌ها و طول برنامه هنوز جا شوند.</li><li>اگر CALL نمی‌زنی پشته را ۰ کن.</li></ol>'));
  }

  function opsTable() {
    var cfg = playerCfg(), tb = h('table', { class: 'isa' });
    tb.appendChild(h('tr', null, h('th', { text: L('Instruction', 'دستور') }), h('th', { text: L('Operands', 'عملوندها') }), h('th', { text: L('Meaning', 'معنی') })));
    Object.keys(GROUP_NAMES).forEach(function (g) {
      tb.appendChild(h('tr', { class: 'grp' }, h('td', { colspan: 3, text: GROUP_NAMES[g][App.lang === 'fa' ? 1 : 0] })));
      CPU.OPS.filter(function (o) { return o.grp === g; }).forEach(function (o) {
        var on = cfg.ops.indexOf(o.m) >= 0;
        tb.appendChild(h('tr', { class: on ? '' : 'off' }, h('td', { class: 'mono', text: o.m }), h('td', { class: 'mono dim', text: o.fmt || '—' }),
          h('td', { text: o[App.lang] || o.en }), null));
      });
    });
    return tb;
  }

  function loadExample(ex) {
    App.save.src.sandbox = ex.code; App.save.lastCpu = null; App.save.cpuSub = 'program';
    App.save.inText = ex.input.join(','); App.save.ramText = '';
    App.persist(); close(); App.setTab('cpu');
  }

  function topicAsm() {
    var d = h('div');
    d.appendChild(html(L(
      '<h3>Writing a program</h3><p>One instruction per line: <code>LABEL: MNEMONIC operand, operand ; comment</code>. Registers are <code>R0, R1, …</code> (as many as your CPU has).</p>' +
      '<ul><li><b>Numbers</b>: <code>12</code>, <code>0xFF</code>, <code>0b101</code>, <code>\'A\'</code>; expressions like <code>N+1</code>.</li>' +
      '<li><b>Labels</b> name a place in the program: <code>loop:</code>, then <code>JNZ loop</code>.</li>' +
      '<li><b>Memory</b>: <code>[5]</code> is RAM address 5; <code>[R1]</code> is the address held in R1.</li>' +
      '<li><code>.equ SIZE, 8</code> defines a constant. <code>.data 0, 3, 10, 20</code> puts 3, 10, 20 into RAM starting at address 0.</li>' +
      '<li>Comments start with <code>;</code> or <code>//</code>. Click a line number to set a breakpoint.</li></ul>' +
      '<h3>Flags and jumps (the most common confusion)</h3><ul><li>Only <b>ALU instructions</b> (ADD SUB ADDI INC DEC AND OR XOR NOT SHL SHR CMP CMPI MUL) change the flags. MOV, LDI, LD, ST, IN, OUT never do.</li>' +
      '<li>A jump looks at the flags left by the <b>last ALU instruction before it</b>.</li>' +
      '<li><b>Z</b> = result was 0. <b>C</b> = carry out of an add, or “borrow” in a subtract (the first number was smaller). <b>N</b> = top bit of the result is 1.</li>' +
      '<li>After <code>CMP a, b</code> (computes a − b, keeps only the flags): <code>JZ</code> equal · <code>JNZ</code> different · <code>JC</code> a &lt; b (unsigned) · <code>JNC</code> a ≥ b.</li>' +
      '<li>Loop idiom: <code>DEC R0</code> then <code>JNZ loop</code> repeats until R0 reaches 0.</li><li>Numbers wrap around: on an 8-bit CPU 255 + 1 = 0 with C = 1.</li></ul>' +
      '<h3>Every instruction (greyed = not in your CPU yet)</h3>',
      '<h3>نوشتن برنامه</h3><p>هر خط یک دستور: <code>LABEL: MNEMONIC operand, operand ; توضیح</code>. رجیسترها <code>R0, R1, …</code> هستند (به تعدادی که CPU تو دارد).</p>' +
      '<ul><li><b>عددها</b>: <code>12</code>، <code>0xFF</code>، <code>0b101</code>، <code>\'A\'</code>؛ عبارت مثل <code>N+1</code> هم مجاز است.</li>' +
      '<li><b>برچسب</b> نام یک جا در برنامه است: <code>loop:</code> و بعد <code>JNZ loop</code>.</li>' +
      '<li><b>حافظه</b>: <code>[5]</code> یعنی آدرس ۵ در RAM؛ <code>[R1]</code> یعنی آدرسی که در R1 است.</li>' +
      '<li><code>.equ SIZE, 8</code> یک ثابت تعریف می‌کند. <code>.data 0, 3, 10, 20</code> مقدارهای ۳ و ۱۰ و ۲۰ را از آدرس ۰ در RAM می‌گذارد.</li>' +
      '<li>توضیح با <code>;</code> یا <code>//</code> شروع می‌شود. روی شمارهٔ خط کلیک کن تا نقطهٔ توقف بگذاری.</li></ul>' +
      '<h3>پرچم‌ها و پرش (پرتکرارترین سردرگمی)</h3><ul><li>فقط <b>دستورهای ALU</b> (ADD SUB ADDI INC DEC AND OR XOR NOT SHL SHR CMP CMPI MUL) پرچم را عوض می‌کنند. MOV، LDI، LD، ST، IN و OUT هرگز.</li>' +
      '<li>پرش به پرچمی نگاه می‌کند که <b>آخرین دستور ALU قبل از آن</b> گذاشته است.</li>' +
      '<li><b>Z</b> = نتیجه صفر شد. <b>C</b> = رقم نقلی جمع، یا «قرض» در تفریق (عدد اول کوچک‌تر بود). <b>N</b> = بیت بالای نتیجه ۱ است.</li>' +
      '<li>بعد از <code>CMP a, b</code> (a − b را حساب می‌کند و فقط پرچم را نگه می‌دارد): <code>JZ</code> مساوی · <code>JNZ</code> نامساوی · <code>JC</code> یعنی a &lt; b (بدون علامت) · <code>JNC</code> یعنی a ≥ b.</li>' +
      '<li>الگوی حلقه: <code>DEC R0</code> و بعد <code>JNZ loop</code> تا وقتی R0 به ۰ برسد تکرار می‌کند.</li><li>عددها دور می‌زنند: در CPU هشت‌بیتی ۲۵۵ + ۱ = ۰ با C = ۱.</li></ul>' +
      '<h3>همهٔ دستورها (کم‌رنگ = هنوز در CPU تو نیست)</h3>')));
    d.appendChild(h('div', { style: 'overflow:auto' }, opsTable()));
    d.appendChild(h('h3', { text: L('Examples (tested): load one into the sandbox and press Run', 'مثال‌ها (آزمایش‌شده): یکی را در محیط آزاد بارگذاری کن و اجرا را بزن') }));
    Sol.EXAMPLES.forEach(function (ex) {
      d.appendChild(h('div', { class: 'hex' }, h('div', { class: 'row' }, h('b', { class: 'grow', text: ex[App.lang] }),
        h('button', { text: '▶ ' + App.t('h_try_sandbox'), onclick: function () { loadExample(ex); } })), code(ex.code)));
    });
    d.appendChild(html(L(
      '<h3>Error messages decoded</h3><ul>' +
      '<li><b>“Instruction X is not in your CPU”</b>: tick it in Design, or build it from simpler ones.</li>' +
      '<li><b>“does not fit in the N-bit immediate field”</b>: widen the immediate field in Design, or use a smaller number.</li>' +
      '<li><b>“Program has N instructions but ROM holds only M”</b>: widen the immediate field (it sets the ROM size).</li>' +
      '<li><b>“ran past its last instruction”</b>: add <code>HLT</code> at the end (and on every exit path).</li>' +
      '<li><b>“Cycle limit reached”</b>: probably an endless loop. Step through it and watch which flag the jump sees.</li>' +
      '<li><b>“IN: there is no more input”</b>: you read more values than the test provides.</li></ul>',
      '<h3>پیام‌های خطا به زبان ساده</h3><ul>' +
      '<li><b>«دستور X در CPU تو نیست»</b>: در تب طراحی تیکش بزن یا با دستورهای ساده‌تر بسازش.</li>' +
      '<li><b>«در فیلد immediate N بیتی جا نمی‌شود»</b>: فیلد را در طراحی پهن‌تر کن یا عدد کوچک‌تری بگذار.</li>' +
      '<li><b>«برنامه N دستور دارد ولی ROM فقط M جا دارد»</b>: فیلد immediate را پهن‌تر کن (اندازهٔ ROM را همین تعیین می‌کند).</li>' +
      '<li><b>«از آخرین دستور رد شد»</b>: در انتها (و در هر مسیر خروج) <code>HLT</code> بگذار.</li>' +
      '<li><b>«به سقف کلاک رسید»</b>: احتمالاً حلقهٔ بی‌پایان. قدم‌به‌قدم برو و ببین پرش به کدام پرچم نگاه می‌کند.</li>' +
      '<li><b>«IN: دیگر ورودی‌ای نمانده»</b>: بیشتر از مقدارهای آزمون ورودی خوانده‌ای.</li></ul>')));
    return d;
  }

  function topicDebug() {
    return html(L(
      '<h3>Run, step, reset</h3><ul><li><b>Step</b> runs one instruction. Watch the yellow line in the editor, the registers that flash yellow, and the lit blocks in the diagram.</li>' +
      '<li><b>Run</b> goes at the speed of the slider (up to MAX). <b>Pause</b> stops it; <b>Reset</b> restarts the program with the same input.</li></ul>' +
      '<h3>Breakpoints</h3><p>Click a <b>line number</b> (or a row in the machine-code list) to set a red dot. Run stops just before that instruction. Press Run again to continue.</p>' +
      '<h3>Reading the screen</h3><ul><li><b>PC</b> = address of the next instruction. <b>cycles</b> = clock ticks used so far, which decides the “fast” star.</li>' +
      '<li><b>Flags</b> Z / C / N light up when set.</li><li><b>RAM grid</b> (hex): red = just written, blue = just read, bright = non-zero.</li>' +
      '<li><b>Machine code</b> shows how each instruction is encoded, coloured as opcode / rd / rs / imm.</li><li><b>Output</b> shows every OUT value, and the last one as lit bits (LEDs).</li></ul>' +
      '<h3>Missions</h3><ul><li>The <b>test case</b> menu picks which input the debugger runs. After <b>Check</b>, click a red row to load that failing test into the debugger.</li>' +
      '<li><b>Check</b> runs all tests at once and compares the output, with details for the first failure.</li></ul>',
      '<h3>اجرا، قدم، بازنشانی</h3><ul><li><b>یک قدم</b> یک دستور را اجرا می‌کند. خط زردرنگ ادیتور، رجیسترهایی که زرد چشمک می‌زنند و بلوک‌های روشن نمودار را ببین.</li>' +
      '<li><b>اجرا</b> با سرعت نوار تنظیم (تا MAX) پیش می‌رود. <b>توقف</b> آن را می‌ایستاند؛ <b>بازنشانی</b> برنامه را با همان ورودی از اول شروع می‌کند.</li></ul>' +
      '<h3>نقطهٔ توقف</h3><p>روی <b>شمارهٔ خط</b> (یا یک ردیف از فهرست کد ماشین) کلیک کن تا نقطهٔ قرمز بیفتد. اجرا درست قبل از آن دستور می‌ایستد. دوباره «اجرا» را بزن تا ادامه بدهد.</p>' +
      '<h3>خواندن صفحه</h3><ul><li><b>PC</b> = آدرس دستور بعدی. <b>کلاک</b> = تیک‌های مصرف‌شده تا اینجا که ستارهٔ «سریع» را تعیین می‌کند.</li>' +
      '<li><b>پرچم‌های</b> Z / C / N وقتی ۱ باشند روشن می‌شوند.</li><li><b>جدول RAM</b> (هگز): قرمز = همین الان نوشته شد، آبی = همین الان خوانده شد، روشن = غیرصفر.</li>' +
      '<li><b>کد ماشین</b> نشان می‌دهد هر دستور چطور کد شده، با رنگ‌های اپکد / rd / rs / imm.</li><li><b>خروجی</b> همهٔ مقدارهای OUT را نشان می‌دهد و آخری را به‌صورت بیت‌های روشن (LED).</li></ul>' +
      '<h3>مأموریت‌ها</h3><ul><li>منوی <b>حالت آزمون</b> تعیین می‌کند دیباگر با کدام ورودی اجرا کند. بعد از <b>بررسی</b> روی یک ردیف قرمز کلیک کن تا همان آزمونِ ناموفق در دیباگر بارگذاری شود.</li>' +
      '<li><b>بررسی</b> همهٔ آزمون‌ها را یک‌جا اجرا و خروجی را مقایسه می‌کند و دلیل اولین شکست را می‌گوید.</li></ul>'));
  }

  var GLOSS = [
    ['Gate', 'گیت', 'A tiny circuit that computes one logic function (AND, OR, NOT…) of 0/1 inputs.', 'مدار کوچکی که یک تابع منطقی (AND، OR، NOT…) از ورودی‌های ۰/۱ را حساب می‌کند.'],
    ['Truth table', 'جدول درستی', 'A list of every input combination and the output it must give.', 'فهرست همهٔ ترکیب‌های ورودی و خروجی‌ای که باید بدهند.'],
    ['Transistor', 'ترانزیستور', 'The switch gates are made of. We count them as the “size” of a circuit.', 'کلیدی که گیت‌ها از آن ساخته می‌شوند. تعدادشان را «اندازهٔ» مدار حساب می‌کنیم.'],
    ['Latch / flip-flop', 'لچ / فلیپ‌فلاپ', 'A circuit that remembers one bit. A flip-flop updates only on a clock edge.', 'مداری که یک بیت را به یاد می‌سپارد. فلیپ‌فلاپ فقط در لبهٔ کلاک به‌روز می‌شود.'],
    ['Clock', 'کلاک', 'A steady tick that tells every flip-flop when to update.', 'تیک منظمی که به همهٔ فلیپ‌فلاپ‌ها می‌گوید کی به‌روز شوند.'],
    ['Register', 'رجیستر', 'A tiny fast memory inside the CPU holding one number (R0, R1…).', 'حافظهٔ کوچک و سریع داخل CPU که یک عدد را نگه می‌دارد (R0، R1…).'],
    ['ALU', 'ALU', 'Arithmetic Logic Unit: the part that adds, subtracts, ANDs, shifts…', 'واحد حساب و منطق: بخشی که جمع، تفریق، AND، شیفت و … انجام می‌دهد.'],
    ['PC (program counter)', 'PC (شمارندهٔ برنامه)', 'Holds the address of the next instruction. It normally counts up by 1; jumps overwrite it.', 'آدرس دستور بعدی را نگه می‌دارد. معمولاً یکی یکی بالا می‌رود؛ پرش‌ها مقدارش را عوض می‌کنند.'],
    ['IR (instruction register)', 'IR (ثبات دستور)', 'Holds the instruction currently being executed.', 'دستوری را که در حال اجراست نگه می‌دارد.'],
    ['ROM / RAM', 'ROM / RAM', 'ROM holds your program (read-only while running). RAM holds data you can read and write.', 'ROM برنامهٔ تو را نگه می‌دارد (هنگام اجرا فقط خواندنی). RAM داده‌ای است که می‌توان خواند و نوشت.'],
    ['ISA (instruction set)', 'ISA (مجموعه دستورات)', 'The list of instructions a CPU understands and how they are encoded.', 'فهرست دستورهایی که CPU می‌فهمد و شیوهٔ کدشدنشان.'],
    ['Opcode', 'اپکد', 'The number that says which operation an instruction performs.', 'عددی که می‌گوید دستور کدام عمل را انجام می‌دهد.'],
    ['Immediate', 'مقدار فوری (immediate)', 'A constant written inside the instruction itself, e.g. the 5 in LDI R0, 5.', 'ثابتی که داخل خود دستور نوشته شده، مثل ۵ در LDI R0, 5.'],
    ['Flags (Z, C, N)', 'پرچم‌ها (Z، C، N)', 'Single bits recording the last ALU result: zero, carry/borrow, negative.', 'بیت‌هایی که نتیجهٔ آخرین عمل ALU را ثبت می‌کنند: صفر، رقم نقلی/قرض، منفی.'],
    ['Fetch – decode – execute', 'واکشی – رمزگشایی – اجرا', 'The three steps every CPU repeats: read the instruction, work out what it means, do it.', 'سه کاری که هر CPU مدام تکرار می‌کند: خواندن دستور، فهمیدن معنایش، انجامش.'],
    ['Assembly', 'اسمبلی', 'Human-readable instructions (ADD R0, R1) that the assembler turns into numbers.', 'دستورهای قابل‌خواندن برای آدم (ADD R0, R1) که اسمبلر به عدد تبدیل می‌کند.'],
    ['Clock cycle', 'کلاک (چرخه)', 'One tick of the CPU clock. Programs are timed in cycles.', 'یک تیک ساعت CPU. زمان برنامه‌ها با کلاک سنجیده می‌شود.'],
    ['Stack', 'پشته', 'Last-in-first-out memory used for CALL/RET and PUSH/POP.', 'حافظهٔ آخرین‌ورودی-اولین‌خروجی برای CALL/RET و PUSH/POP.'],
    ['Breakpoint', 'نقطهٔ توقف', 'A marker that pauses the program just before a chosen instruction.', 'نشانه‌ای که برنامه را درست قبل از یک دستور انتخابی متوقف می‌کند.']
  ];
  function topicGloss() {
    var dl = h('dl', { class: 'gloss' });
    GLOSS.forEach(function (g) { dl.appendChild(h('dt', { text: App.lang === 'fa' ? g[1] : g[0] })); dl.appendChild(h('dd', { text: App.lang === 'fa' ? g[3] : g[2] })); });
    return dl;
  }

  function topicFaq() {
    return html(L(
      '<h3>Questions</h3><ul>' +
      '<li><b>A mission is locked.</b> Solve the previous mission, or tick “Open all missions” in ⚙ Settings.</li>' +
      '<li><b>My jump does not loop / always loops.</b> Flags only change on ALU instructions. Check which one ran last before the jump (Step through it).</li>' +
      '<li><b>The answer is right in my head but Check says no.</b> Click the failing row: it loads that test into the debugger so you can step through exactly that input. Remember to handle 0 and edge values.</li>' +
      '<li><b>I get fewer stars than I expected.</b> “Fast” compares clock cycles, “lean” compares gates and program size. Open the Design tab and trim unused instructions, RAM and immediate bits.</li>' +
      '<li><b>Will I lose my work?</b> It is saved in this browser automatically. Clearing browser data or private windows erase it, so press <b>Export</b> now and then. <b>Import</b> restores it on any computer.</li>' +
      '<li><b>It feels slow.</b> Lower the run speed slider, avoid very large RAM (4096+ words) and a 16-bit immediate field, and close other heavy tabs.</li>' +
      '<li><b>Does it need internet?</b> No. The whole game is one file and works offline.</li></ul>' +
      '<h3>Mouse and keys</h3><ul><li>Drag: wire, or move a part · Click a switch: flip · Click a wire/part: select · <b>Delete</b>: remove selection · <b>Esc</b>: close help/tour.</li><li>In the editor: <b>Tab</b> inserts two spaces; click a line number for a breakpoint.</li></ul>',
      '<h3>پرسش‌ها</h3><ul>' +
      '<li><b>مأموریت قفل است.</b> مأموریت قبلی را حل کن یا در ⚙ تنظیمات «باز کردن همهٔ مأموریت‌ها» را تیک بزن.</li>' +
      '<li><b>پرش من حلقه نمی‌زند / همیشه حلقه می‌زند.</b> پرچم‌ها فقط با دستورهای ALU عوض می‌شوند. ببین آخرین دستور ALU قبل از پرش کدام است (قدم‌به‌قدم برو).</li>' +
      '<li><b>جواب در ذهنم درست است ولی بررسی «نه» می‌گوید.</b> روی ردیف ناموفق کلیک کن: همان آزمون در دیباگر بارگذاری می‌شود و می‌توانی دقیقاً با همان ورودی قدم‌به‌قدم بروی. حالت‌های ۰ و مرزی را هم در نظر بگیر.</li>' +
      '<li><b>ستارهٔ کمتر از انتظارم گرفتم.</b> «سریع» کلاک را مقایسه می‌کند و «لاغر» گیت و اندازهٔ برنامه را. تب طراحی را باز کن و دستورها، RAM و بیت‌های immediate اضافه را کم کن.</li>' +
      '<li><b>کارهایم از بین می‌رود؟</b> خودکار در همین مرورگر ذخیره می‌شود. پاک‌کردن اطلاعات مرورگر یا پنجرهٔ خصوصی آن را پاک می‌کند؛ پس گاهی <b>خروجی</b> بگیر. <b>ورودی</b> آن را روی هر کامپیوتر برمی‌گرداند.</li>' +
      '<li><b>کند است.</b> نوار سرعت اجرا را کم کن، از RAM خیلی بزرگ (۴۰۹۶ کلمه به بالا) و فیلد immediate شانزده‌بیتی دوری کن و تب‌های سنگین دیگر را ببند.</li>' +
      '<li><b>اینترنت لازم است؟</b> نه. کل بازی یک فایل است و آفلاین کار می‌کند.</li></ul>' +
      '<h3>ماوس و کلید</h3><ul><li>کشیدن: سیم‌کشی یا جابه‌جایی قطعه · کلیک روی کلید: عوض‌شدن · کلیک روی سیم/قطعه: انتخاب · <b>Delete</b>: حذف انتخاب · <b>Esc</b>: بستن راهنما/تور.</li><li>در ادیتور: <b>Tab</b> دو فاصله می‌گذارد؛ روی شمارهٔ خط کلیک کن تا نقطهٔ توقف بگذاری.</li></ul>'));
  }


  // ------------------------------------------------------------------ language references (AVR / ARM / VM8 / Mini)
  function runSample(id, sm) {
    var inp = sm.input || [], res = { lines: [] }, a, m, i;
    function outLine(label, vals) { res.lines.push(App.t('r_' + label) + ': ' + (vals.length ? vals.join(', ') : App.t('r_none'))); }
    if (id === 'avr') {
      a = window.Avr.assemble(sm.code); if (!a.ok) return { err: a.errors[0].en };
      m = new window.Avr.Machine(a.flash, { input: inp }); m.run(200000); if (m.error) return { err: m.error };
      outLine('input', inp); outLine('out', m.out.map(function (o) { return o.v; })); res.lines.push(m.cycles + ' ' + App.t('r_cycles') + ' · ' + a.size * 2 + ' ' + App.t('r_bytes')); return res;
    }
    if (id === 'arm') {
      a = window.Arm.assemble(sm.code); if (!a.ok) return { err: a.errors[0].en };
      m = new window.Arm.Machine(a.bytes, { input: inp }); m.run(200000); if (m.error) return { err: m.error };
      outLine('input', inp); outLine('out', m.out.map(function (o) { return o.v; })); res.lines.push(m.cycles + ' ' + App.t('r_cycles') + ' · ' + a.size + ' ' + App.t('r_bytes')); return res;
    }
    if (id === 'cavr' || id === 'py') {
      var HL = id === 'py' ? window.Py : window.Cc, cc = HL.compile(sm.code, 'avr'), cr = HL.compile(sm.code, 'arm'); if (!cc.ok) return { err: 'line ' + cc.errors[0].line + ': ' + HL.describe(cc.errors[0], App.lang) };
      if (!cr.ok) return { err: 'ARM line ' + cr.errors[0].line + ': ' + HL.describe(cr.errors[0], App.lang) };
      a = window.Avr.assemble(cc.asm); m = new window.Avr.Machine(a.flash, { input: inp }); m.run(200000); if (m.error) return { err: m.error };
      var a2 = window.Arm.assemble(cr.asm), m2 = new window.Arm.Machine(a2.bytes, { input: inp }); m2.run(200000); if (m2.error) return { err: m2.error };
      outLine('input', inp); outLine('out', m.out.map(function (o) { return o.v; }));
      res.lines.push('AVR · ' + m.cycles + ' ' + App.t('r_cycles') + ' · ' + a.size * 2 + ' ' + App.t('r_bytes'));
      res.lines.push('ARM · ' + m2.cycles + ' ' + App.t('r_cycles') + ' · ' + a2.size + ' ' + App.t('r_bytes') + ' · ' + App.t('r_out') + ': ' + m2.out.map(function (o) { return o.v; }).join(', '));
      res.asm = cc.asm; res.asmTitle = id === 'py' ? L('The assembly the Python compiler made for the AVR', 'اسمبلی ساخته‌شده از پایتون برای AVR') : L('The assembly the C compiler made for the AVR', 'اسمبلی ساخته‌شده از C برای AVR'); res.asm2 = cr.asm; return res;
    }
    if (id === 'mini') {
      var c = window.Mini.compile(sm.code, CPU.PRESETS.classic8); if (!c.ok) return { err: 'line ' + c.errors[0].line + ': ' + c.errors[0].code };
      var cfg = CPU.normalize(CPU.PRESETS.classic8), as = CPU.assemble(c.asm, cfg, CPU.buildISA(cfg)); m = new CPU.Machine(cfg, as, { input: inp }); m.run(200000);
      outLine('input', inp); outLine('out', m.out.map(function (o) { return o.v; })); res.lines.push('Classic-8 · ' + m.cycles + ' ' + App.t('r_cycles')); res.asm = c.asm; return res;
    }
    a = window.Vm8.assemble(sm.code); if (!a.ok) return { err: a.errors[0].en };
    var g = window.Vm8.gameScreens(a.rom, sm.keys || [], sm.frames || 2); res.frames = g.frames; res.tones = g.tones; res.keys = sm.keys || [];
    res.lines.push(App.t('r_keys') + ': ' + (sm.keys || []).slice(0, sm.frames || 2).join(', ')); return res;
  }
  function drawFrame(cv, fr) {
    var x = cv.getContext('2d'), i; x.fillStyle = '#06130a'; x.fillRect(0, 0, 80, 80); x.fillStyle = '#7ee787';
    for (i = 0; i < 256; i++) if (fr && fr[i]) x.fillRect((i % 16) * 5, Math.floor(i / 16) * 5, 4, 4);
  }
  function sampleCard(id, sm) {
    var out = h('div', { class: 'rout', 'data-rout': sm.id }), card = h('div', { class: 'hex', 'data-sample': id + ':' + sm.id });
    function run() {
      out.innerHTML = ''; var r = runSample(id, sm);
      if (r.err) { out.appendChild(h('div', { class: 'msg bad', text: App.t('r_err') + ': ' + r.err })); return; }
      r.lines.forEach(function (ln) { out.appendChild(h('div', { class: 'mono', dir: 'ltr', text: ln })); });
      if (r.frames) {
        var cv = h('canvas', { width: 80, height: 80, class: 'rcv', 'data-rcv': sm.id }), tone = h('span', { class: 'dim mono' }), k = 0;
        out.appendChild(h('div', { class: 'row' }, cv, tone));
        var tick = function () { if (!cv.isConnected) return; drawFrame(cv, r.frames[k % r.frames.length]); var tn = r.tones[k % r.frames.length]; tone.textContent = ' ' + (k % r.frames.length + 1) + '/' + r.frames.length + (tn ? ' · ' + App.t('r_tone') + ' ' + tn : ''); k++; };
        tick(); var iv = setInterval(function () { if (!cv.isConnected) { clearInterval(iv); return; } tick(); }, 450);
      }
      if (r.asm) out.appendChild(h('details', null, h('summary', { text: r.asmTitle || L('The assembly the compiler made for Classic-8', 'اسمبلی ساخته‌شده برای Classic-8') }), code(r.asm)));
      if (r.asm2) out.appendChild(h('details', null, h('summary', { text: L('… and for the ARM', '… و برای ARM') }), code(r.asm2)));
    }
    card.appendChild(h('div', { class: 'row' }, h('b', { class: 'grow', text: sm.title[App.lang] }),
      h('button', { 'data-run': sm.id, text: App.t('r_run'), onclick: run }),
      h('button', { class: 'ghost', text: App.t('r_copy'), onclick: function (e) { var b = e.target; try { App.copy(sm.code); } catch (er) { /* ignore */ } b.textContent = '✓ ' + App.t('r_copied'); setTimeout(function () { b.textContent = App.t('r_copy'); }, 1200); } })));
    card.appendChild(html(sm.why[App.lang])); card.appendChild(code(sm.code)); card.appendChild(out);
    return card;
  }
  function refTable(sec) {
    var wrap = h('div');
    sec.groups.forEach(function (g) {
      var tb = h('table', { class: 'isa' });
      tb.appendChild(h('tr', null, h('th', { text: App.t('r_hdr_instr') }), h('th', { text: App.t('r_hdr_mean') }), h('th', { text: App.t('r_hdr_cyc') }), h('th', { text: App.t('r_hdr_flags') })));
      tb.appendChild(h('tr', { class: 'grp' }, h('td', { colspan: 4, text: g.title[App.lang] })));
      g.rows.forEach(function (r) { tb.appendChild(h('tr', null, h('td', { class: 'mono', dir: 'ltr', text: r[0] }), h('td', { text: r[App.lang === 'fa' ? 2 : 1] }), h('td', { class: 'mono dim', text: r[3] }), h('td', { class: 'mono dim', text: r[4] }))); });
      wrap.appendChild(h('div', { style: 'overflow:auto' }, tb));
    });
    return wrap;
  }
  function topicRef(id) {
    return function () {
      var sec = Ref.SECTIONS[id], d = h('div');
      if (sec.cheat) {
        var cg = h('div', { class: 'cheat', 'data-cheat': id });
        sec.cheat.forEach(function (c) { cg.appendChild(h('div', { class: 'ch' }, h('code', { dir: 'ltr', text: c[0] }), h('span', { text: c[App.lang === 'fa' ? 2 : 1] }))); });
        d.appendChild(h('h3', { text: L('Cheat sheet: the ones you will use every day', 'برگهٔ تقلب: دستورهایی که هر روز لازم می‌شوند') })); d.appendChild(cg);
      }
      d.appendChild(html('<p>' + sec.intro[App.lang] + '</p><ul>' + sec.notes.map(function (n) { return '<li>' + n[App.lang] + '</li>'; }).join('') + '</ul>'));
      if (id === 'vm8') {
        var tb = h('table', { class: 'isa' });
        tb.appendChild(h('tr', null, h('th', { text: App.t('r_hdr_instr') }), h('th', { text: App.t('r_hdr_mean') })));
        window.Vm8.DOC.forEach(function (r) { tb.appendChild(h('tr', null, h('td', { class: 'mono', dir: 'ltr', text: r[0] }), h('td', { class: 'mono', dir: 'ltr', text: r[1] }))); });
        d.appendChild(h('div', { style: 'overflow:auto' }, tb));
      } else if (sec.groups.length) { d.appendChild(refTable(sec)); d.appendChild(h('p', { class: 'dim', text: App.t('r_cyc_note') })); }
      d.appendChild(h('h3', { text: App.t('r_samples') }));
      sec.samples.forEach(function (sm) { d.appendChild(sampleCard(id, sm)); });
      return d;
    };
  }

  function topicModel() {
    return html(L(
      '<p>This game teaches <b>ideas</b>, so every model in it is simplified on purpose. Here is exactly what is real and what is not, so you can trust the first and not mistake the second for a datasheet.</p>' +
      '<h3>What is checked against the real thing</h3><ul>' +
      '<li><b>AVR</b>: real 16-bit opcodes; the flags (C Z N V S H) of add, adc, sub, sbc and cp follow the datasheet equations, and the branches breq, brlo, brlt, brmi and brvs agree with a direct comparison on all 65,536 pairs of bytes. Cycle counts follow the ATmega328P (for example mul 2, lpm 3, rcall 3, call 4, ret 4).</li>' +
      '<li><b>ARM</b>: real 32-bit ARMv4 opcodes; the ten condition codes agree with signed and unsigned comparison, and the flags of adds and subs agree with the arithmetic, on edge values such as 0, 0x7FFFFFFF, 0x80000000 and 0xFFFFFFFF. Cycle counts are an approximation of the ARM7TDMI.</li>' +
      '<li><b>Logic gates</b>: the truth tables are exact.</li></ul>' +
      '<h3>What is simplified</h3><ul>' +
      '<li><b>Transistor counts</b>: NOT 2, NAND and NOR 4, AND and OR 6, XOR 12, flip-flop 20 match a plain static CMOS design. Real chips use cleverer circuits (an XOR can take 8) and the numbers vary by process. Use them to <i>compare</i> your designs, not as factory data.</li>' +
      '<li><b>Clock speed and power</b> are rough estimates from the depth of your gates and the gate count. There is no wire delay, no fan-out and no temperature. The “MHz” of your design is a game number.</li>' +
      '<li><b>The chips</b> are subsets: no interrupts, no timers, no Thumb mode, one input stream and one output stream instead of real pins.</li>' +
      '<li><b>Robot, PLC and the full computer</b>: the physics (wheel speeds, a tank filling, a power budget) is deterministic and simplified. It teaches control logic, not the behaviour of a particular machine.</li>' +
      '<li><b>The clock of the daily challenge</b> is your device clock; changing the date changes the day.</li></ul>' +
      '<h3>What is not measured</h3><p>Nobody has yet measured how much players learn from this game. Stars, titles and hints are design choices, not proven teaching methods. If you use it with a class, a short quiz before and after is a better test than any claim here.</p>',
      '<p>این بازی <b>ایده‌ها</b> را یاد می‌دهد، پس عمداً همهٔ مدل‌هایش ساده‌شده‌اند. اینجا دقیقاً می‌گوییم چه چیزی واقعی است و چه چیزی نه، تا به اولی اعتماد کنی و دومی را با دفترچهٔ داده یکی نگیری.</p>' +
      '<h3>آنچه با واقعیت سنجیده شده</h3><ul>' +
      '<li><b>AVR</b>: کد ماشین ۱۶ بیتی واقعی؛ پرچم‌های (C Z N V S H) دستورهای add و adc و sub و sbc و cp با معادله‌های دفترچهٔ داده می‌خوانند و پرش‌های breq و brlo و brlt و brmi و brvs روی هر ۶۵٬۵۳۶ جفت بایت با مقایسهٔ مستقیم یکی‌اند. چرخه‌ها طبق ATmega328P است (مثلاً mul دو، lpm سه، rcall سه، call چهار، ret چهار).</li>' +
      '<li><b>ARM</b>: کد ماشین ۳۲ بیتی واقعی ARMv4؛ ده کد شرط با مقایسهٔ علامت‌دار و بدون‌علامت و پرچم‌های adds و subs با حساب ریاضی روی مقدارهای مرزی مثل ۰ و 0x7FFFFFFF و 0x80000000 و 0xFFFFFFFF یکی‌اند. چرخه‌ها تقریبی از ARM7TDMI است.</li>' +
      '<li><b>گیت‌های منطقی</b>: جدول درستی دقیق است.</li></ul>' +
      '<h3>آنچه ساده‌شده</h3><ul>' +
      '<li><b>شمار ترانزیستور</b>: NOT دو، NAND و NOR چهار، AND و OR شش، XOR دوازده و فلیپ‌فلاپ بیست با یک طراحی ساده CMOS ایستا می‌خواند. تراشه‌های واقعی مدارهای زیرکانه‌تری دارند (یک XOR می‌تواند هشت باشد) و عددها به فرایند ساخت بستگی دارد. از این‌ها برای <i>مقایسهٔ</i> طراحی‌های خودت استفاده کن، نه به‌عنوان داده‌ٔ کارخانه.</li>' +
      '<li><b>سرعت کلاک و توان</b> تخمین خامی از عمق گیت‌ها و تعدادشان است. تأخیر سیم، بار خروجی و دما نیست. «مگاهرتز» طراحی تو یک عدد بازی است.</li>' +
      '<li><b>تراشه‌ها</b> زیرمجموعه‌اند: بدون وقفه، تایمر و حالت Thumb، و به‌جای پایهٔ واقعی یک رشتهٔ ورودی و یک رشتهٔ خروجی دارند.</li>' +
      '<li><b>ربات و PLC و کامپیوتر کامل</b>: فیزیک (سرعت چرخ، پر شدن مخزن، بودجهٔ توان) قطعی و ساده‌شده است. منطق کنترل را یاد می‌دهد، نه رفتار یک ماشین مشخص.</li>' +
      '<li><b>ساعت چالش روزانه</b> ساعت دستگاه خودت است؛ با عوض‌کردن تاریخ، روز عوض می‌شود.</li></ul>' +
      '<h3>آنچه سنجیده نشده</h3><p>هنوز کسی نسنجیده که بازیکن‌ها از این بازی چقدر یاد می‌گیرند. ستاره و عنوان و راهنما انتخاب‌های طراحی‌اند، نه روش‌های آموزشی ثابت‌شده. اگر با یک کلاس استفاده می‌کنی، یک آزمون کوتاه قبل و بعد از بازی از هر ادعای اینجا بهتر است.</p>'));
  }

  function topicIcons() {
    return html(L(
      '<h3>Program a robot with pictures</h3><p>No typing and no reading of code: tap the big pictures to make a list of orders, then press <b>Run</b>. The robot must collect every star.</p>' +
      '<ul><li><b>⬆ ↺ ↻ ⤴</b> forward, turn left, turn right, jump over one square of water. Left and right are the robot’s own left and right.</li>' +
      '<li><b>🔁 Repeat</b> does what is inside it several times. Tap the number to change it.</li>' +
      '<li><b>🟣 My command</b>: fill its box once, then use it wherever you like (programmers call it a function).</li>' +
      '<li><b>❓ If</b> looks around and chooses; <b>🔂 Until done</b> keeps going until no star is left.</li>' +
      '<li>New orders go into the box with the coloured border: tap a box to choose it. Tap an order to remove it.</li></ul>' +
      '<p><b>★</b> solved, <b>★★★</b> solved with as few orders as the best answer we know. Open “the same program in words” to see how it looks in a written language; when you are comfortable, go on to <b>Python and C school</b>.</p>' +
      '<h3>For a parent or teacher</h3><p>Sit next to a young child for the first levels and ask: “Where is the robot looking? What happens if it turns?” Let them guess, press Run and see. A wrong answer costs nothing.</p>',
      '<h3>با تصویر به ربات برنامه بده</h3><p>نه تایپ لازم است و نه خواندن کد: با زدن نمادهای بزرگ فهرستی از دستورها بساز و <b>اجرا</b> را بزن. ربات باید همهٔ ستاره‌ها را جمع کند.</p>' +
      '<ul><li><b>⬆ ↺ ↻ ⤴</b> جلو، چرخش به چپ، چرخش به راست، پرش از روی یک خانهٔ آب. چپ و راست، چپ و راستِ خودِ ربات است.</li>' +
      '<li><b>🔁 تکرار</b> هرچه داخلش باشد چند بار انجام می‌دهد. برای عوض کردن عدد، روی آن بزن.</li>' +
      '<li><b>🟣 دستور خودم</b>: جعبه‌اش را یک بار پر کن و هرجا خواستی استفاده کن (برنامه‌نویس‌ها به آن تابع می‌گویند).</li>' +
      '<li><b>❓ اگر</b> اطراف را نگاه می‌کند و انتخاب می‌کند؛ <b>🔂 تا تمام شود</b> آن‌قدر ادامه می‌دهد که ستاره‌ای نماند.</li>' +
      '<li>دستور تازه داخل جعبه‌ای می‌رود که دورش رنگی است: برای انتخاب جعبه روی آن بزن. برای برداشتن یک دستور، روی خودش بزن.</li></ul>' +
      '<p><b>★</b> حل شد، <b>★★★</b> با کمترین دستوری که می‌شناسیم حل شد. «همین برنامه به زبان نوشتاری» را باز کن تا ببینی در زبان واقعی چه شکلی است؛ وقتی راحت شدی، برو سراغ <b>آموزش پایتون و C</b>.</p>' +
      '<h3>برای پدر، مادر یا معلم</h3><p>مرحله‌های اول کنار بچه بنشین و بپرس: «ربات به کدام طرف نگاه می‌کند؟ اگر بچرخد چه می‌شود؟» بگذار حدس بزند، اجرا کند و ببیند. جواب غلط هیچ هزینه‌ای ندارد.</p>'));
  }

  var TOPICS = [
    { id: 'start', icon: '🚀', en: 'Quick start', fa: 'شروع سریع', build: topicStart },
    { id: 'icons', icon: '🧸', en: 'Code with pictures', fa: 'کدنویسی با نماد', build: topicIcons },
    { id: 'logic', icon: '🔌', en: 'Logic Lab', fa: 'آزمایشگاه منطق', build: topicLogic },
    { id: 'design', icon: '🛠', en: 'Designing your CPU', fa: 'طراحی CPU', build: topicDesign },
    { id: 'asm', icon: '⌨', en: 'Assembly reference', fa: 'مرجع اسمبلی', build: topicAsm },
    { id: 'avr', icon: '🔧', en: 'AVR assembly', fa: 'اسمبلی AVR', build: topicRef('avr') },
    { id: 'cavr', icon: '🅲', en: 'C for AVR and ARM', fa: 'C برای AVR و ARM', build: topicRef('cavr') },
    { id: 'py', icon: '🐍', en: 'Python for AVR and ARM', fa: 'پایتون برای AVR و ARM', build: topicRef('py') },
    { id: 'arm', icon: '💪', en: 'ARM assembly', fa: 'اسمبلی ARM', build: topicRef('arm') },
    { id: 'vm8', icon: '🎮', en: 'VM8 games', fa: 'بازی‌های VM8', build: topicRef('vm8') },
    { id: 'mini', icon: '🌱', en: 'Mini language', fa: 'زبان Mini', build: topicRef('mini') },
    { id: 'debug', icon: '🐞', en: 'Running & debugging', fa: 'اجرا و اشکال‌یابی', build: topicDebug },
    { id: 'gloss', icon: '📖', en: 'Glossary', fa: 'واژه‌نامه', build: topicGloss },
    { id: 'model', icon: '🔬', en: 'How accurate is it?', fa: 'چقدر دقیق است؟', build: topicModel },
    { id: 'faq', icon: '❓', en: 'FAQ & problems', fa: 'پرسش و مشکل', build: topicFaq }
  ];

  // ------------------------------------------------------------------ modal
  var modal = null;
  function onKey(e) { if (e.key === 'Escape') { if (tourEl) endTour(); else close(); } }
  function close() { if (modal && modal.parentNode) modal.parentNode.removeChild(modal); modal = null; document.removeEventListener('keydown', onKey); }

  function contextTopic() {
    if (App.tab === 'logic') return 'logic';
    if (App.tab === 'icons') return 'icons';
    if (App.tab === 'cpu') return App.save.cpuSub === 'program' ? 'asm' : 'design';
    if (App.tab === 'mach') return (App.save.mach && App.save.mach.lang === 'py') ? 'py' : (App.save.mach && (App.save.mach.lang === 'c' || (App.save.mach.lang === undefined && App.save.mach.clang))) ? 'cavr' : (App.save.mach && App.save.mach.arch === 'arm') ? 'arm' : 'avr';
    if (App.tab === 'robot') return (App.save.robot && App.save.robot.arch === 'arm') ? 'arm' : 'avr';
    if (App.tab === 'console') return (App.save.con && App.save.con.lang === 'mini') ? 'mini' : 'vm8';
    return 'start';
  }

  function open(topic) {
    close();
    topic = topic || contextTopic();
    var body = h('div', { class: 'mbody' }), nav = h('div', { class: 'mnav' });
    function show(id) {
      var tp = TOPICS.filter(function (x) { return x.id === id; })[0] || TOPICS[0];
      Array.prototype.forEach.call(nav.children, function (b) { var on = b.getAttribute('data-id') === tp.id; b.classList.toggle('on', on);
        // on a phone the topics are one scrolling row: bring the chosen one to the middle
        if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft += b.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - b.offsetWidth) / 2; });
      body.innerHTML = ''; body.appendChild(h('h2', { text: tp.icon + ' ' + tp[App.lang] })); body.appendChild(tp.build()); body.scrollTop = 0;
    }
    TOPICS.forEach(function (tp) { nav.appendChild(h('button', { 'data-id': tp.id, text: tp.icon + ' ' + tp[App.lang], onclick: function () { show(tp.id); } })); });
    modal = h('div', { class: 'modal-bg', onclick: function (e) { if (e.target === modal) close(); } },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': App.t('help') },
        h('div', { class: 'mhead' }, h('b', { text: '❓ ' + App.t('help') }), h('button', { class: 'ghost', text: '✕ ' + App.t('h_close'), onclick: close })),
        h('div', { class: 'mgrid' }, nav, body)));
    document.body.appendChild(modal);
    document.addEventListener('keydown', onKey);
    show(topic);
  }

  // ------------------------------------------------------------------ guided tour
  var tourEl = null, tourSteps = [], tourIdx = 0, tourOnResize = null;
  var TOURS = {
    logic: [
      ['.mlist', 'Pick a mission here. Solve one to unlock the next. Each has a 📘 lesson card (explanation, live demo, quiz). The 🧪 sandbox is a free playground.', 'مأموریت را از اینجا انتخاب کن. با حل هر کدام بعدی باز می‌شود. کنار هر مأموریت کارت 📘 درس (توضیح، دمو، خودآزمایی) هست. 🧪 محیط آزاد یک زمین بازی است.'],
      ['.brief', 'The goal is explained here, with the gates you are allowed to use.', 'هدف مأموریت اینجا توضیح داده شده، همراه با گیت‌هایی که اجازه داری.'],
      ['.pal', 'Click a part to drop it on the board.', 'روی یک قطعه کلیک کن تا روی برد بیفتد.'],
      ['.cvwrap', 'The board. Drag from a right-hand dot to a left-hand dot to wire. Click switches to flip them. Blue = 1.', 'برد کار. از نقطهٔ راست به نقطهٔ چپ بکش تا سیم شود. روی کلیدها کلیک کن تا عوض شوند. آبی = ۱.'],
      ['[data-tour="stats"]', 'Your transistor budget is here. Press Check to test every input combination.', 'بودجهٔ ترانزیستور اینجاست. «بررسی» را بزن تا همهٔ ترکیب‌های ورودی آزموده شود.']
    ],
    design: [
      ['.form', 'Set the size of your CPU: data width, registers, RAM, stack and how it is controlled.', 'اندازهٔ CPU را تنظیم کن: عرض داده، رجیستر، RAM، پشته و سبک کنترل.'],
      ['.isa', 'Tick the instructions your CPU will understand. Opcode numbers are yours to choose.', 'دستورهایی را که CPU می‌فهمد تیک بزن. شمارهٔ اپکدها با خودت است.'],
      ['[data-tour="cost"]', 'Live cost: gates, clock speed and power, plus problems with your design in red.', 'هزینهٔ زنده: گیت، سرعت کلاک و توان، و مشکل‌های طراحی با رنگ قرمز.'],
      ['.subtabs button:nth-child(2)', 'When the design is valid, switch to Program to write code for it.', 'وقتی طراحی معتبر شد به «برنامه» برو و برایش کد بنویس.']
    ],
    program: [
      ['.mlist', 'Missions C1–C10. Each one needs a program (and sometimes a leaner CPU).', 'مأموریت‌های C1 تا C10. هرکدام یک برنامه (و گاهی CPU لاغرتر) می‌خواهد.'],
      ['.edwrap', 'Write assembly here. Click a line number to set a breakpoint. Errors appear in red below.', 'اسمبلی را اینجا بنویس. روی شمارهٔ خط کلیک کن تا نقطهٔ توقف بگذاری. خطاها پایین با رنگ قرمز می‌آیند.'],
      ['.ctrl', 'Run, Pause, Step, Reset and speed.', 'اجرا، توقف، یک قدم، بازنشانی و سرعت.'],
      ['[data-tour="check"]', 'Check runs all the tests for this mission.', 'بررسی همهٔ آزمون‌های این مأموریت را اجرا می‌کند.'],
      ['.regs', 'Registers and flags update live. Yellow = just changed.', 'رجیسترها و پرچم‌ها زنده به‌روز می‌شوند. زرد = همین الان عوض شد.'],
      ['.brief', 'Stuck? The hint button gives a nudge first, then a full solution.', 'گیر کردی؟ دکمهٔ راهنمایی اول یک اشاره می‌دهد، بعد راه‌حل کامل.']
    ],
    plc: [
      ['[data-pl-task]', 'Pick a mission. ✦ ones are optional side missions; the stars show your progress.', 'مأموریت را انتخاب کن. ✦ یعنی مأموریت فرعی و اختیاری؛ ستاره‌ها پیشرفتت را نشان می‌دهند.'],
      ['[data-pl-lang]', 'Write the program as ladder text (one rung per line) or as Structured Text. Both run on the same machine.', 'برنامه را به‌صورت نردبان متنی (هر خط یک راگ) یا Structured Text بنویس. هر دو روی یک ماشین اجرا می‌شوند.'],
      ['[data-pl-code]', 'Your program. Every scan the PLC reads the inputs, runs the rungs from top to bottom, then writes the outputs.', 'برنامهٔ تو. در هر اسکن PLC ورودی‌ها را می‌خواند، راگ‌ها را از بالا به پایین اجرا می‌کند و بعد خروجی‌ها را می‌نویسد.'],
      ['[data-pl-asm]', 'Compile & reset reads your code and clears the machine. Errors appear in red with the line number.', '«کامپایل و ریست» کدت را می‌خواند و ماشین را پاک می‌کند. خطاها با شمارهٔ خط و رنگ قرمز می‌آیند.'],
      ['[data-pl-in]', 'The input buttons: click one to press or release it (I0, I1, …).', 'دکمه‌های ورودی: روی هرکدام کلیک کن تا فشرده یا رها شود (I0، I1، …).'],
      ['[data-pl-q]', 'The output lamps light up when your program turns Q0, Q1, … on.', 'لامپ‌های خروجی وقتی روشن می‌شوند که برنامه‌ات Q0، Q1، … را روشن کند.'],
      ['[data-pl-scan]', 'One scan is one PLC cycle (100 ms). Step by hand to see exactly what happens; ◂ goes back.', 'یک اسکن یک چرخهٔ PLC است (۱۰۰ میلی‌ثانیه). دستی جلو برو تا ببینی دقیقاً چه می‌شود؛ ◂ عقب می‌رود.'],
      ['[data-pl-replay]', 'Replay a test: watch your program on a recorded sequence of presses. For machine missions this starts the simulated machine.', 'پخش تست: برنامه‌ات را روی دنبالهٔ ثبت‌شده‌ای از فشارها ببین. در مأموریت‌های ماشین، ماشین شبیه‌سازی‌شده را راه می‌اندازد.'],
      ['[data-pl-judge]', 'Judge runs every test, including hidden ones. Stars: correct on the shown tests, correct on the hidden ones, and compact enough.', 'داوری همهٔ تست‌ها از جمله پنهان را اجرا می‌کند. ستاره‌ها: درست روی تست‌های دیدنی، درست روی پنهان‌ها، و به‌اندازهٔ کافی فشرده.']
    ],
    robot: [
      ['[data-rb-task]', 'Pick a track. Each one needs a smarter program than the last.', 'یک مسیر انتخاب کن. هر مسیر برنامهٔ هوشمندتری از قبلی می‌خواهد.'],
      ['[data-rb-arch]', 'Choose the chip and the language: assembly, Arduino-style C or MicroPython. They all end up as the same machine code.', 'تراشه و زبان را انتخاب کن: اسمبلی، C به سبک آردوینو یا MicroPython. همه در پایان به همان کد ماشین می‌رسند.'],
      ['[data-rb-code]', 'Your program reads the line sensors and drives the two motors. In C or Python the “Example program” button loads a simple line follower.', 'برنامهٔ تو حسگرهای خط را می‌خواند و دو موتور را می‌راند. در C و پایتون دکمهٔ «برنامهٔ نمونه» یک دنبال‌کنندهٔ ساده می‌گذارد.'],
      ['[data-rb-asm]', 'Assemble & reset builds your program and puts the robot back at the start.', '«اسمبل و ریست» برنامه‌ات را می‌سازد و ربات را به شروع برمی‌گرداند.'],
      ['[data-rb-canvas]', 'The track. The dark line is what the sensors read; the robot is drawn with its sensors.', 'پیست. خط تیره همان چیزی است که حسگرها می‌خوانند؛ ربات با حسگرهایش کشیده شده است.'],
      ['[data-rb-play]', 'Run the robot, or step 10 ms at a time to see why it left the line; ◂ goes back.', 'ربات را اجرا کن یا ۱۰ میلی‌ثانیه‌ای جلو برو تا ببینی چرا از خط خارج شد؛ ◂ عقب می‌رود.'],
      ['[data-rb-judge]', 'Judge drives the visible track and a hidden mirrored one. Stars: finishes, finishes both, and is fast enough.', 'داوری هم مسیر دیده‌شده و هم قرینهٔ پنهان را می‌راند. ستاره‌ها: تمام می‌کند، هر دو را تمام می‌کند، و به‌اندازهٔ کافی سریع است.']
    ],
    mach: [
      ['[data-mc-task]', 'Pick a mission: the same task on a tiny AVR (8-bit) or an ARM (32-bit) chip.', 'مأموریت را انتخاب کن: همان کار روی یک تراشهٔ کوچک AVR (۸ بیتی) یا ARM (۳۲ بیتی).'],
      ['[data-mc-arch]', 'Choose the chip and the language: assembly, or C and Python that the game compiles for you.', 'تراشه و زبان را انتخاب کن: اسمبلی، یا C و پایتون که بازی برایت کامپایل می‌کند.'],
      ['[data-mc-code]', 'Your program. The sample input and expected output are shown in the brief above.', 'برنامهٔ تو. ورودی نمونه و خروجی مورد انتظار در توضیح مأموریت بالا آمده است.'],
      ['[data-mc-asm]', 'Assemble & reset builds it. Then step one instruction at a time and watch the registers; ◂ goes back.', '«اسمبل و ریست» آن را می‌سازد. بعد دستور‌به‌دستور جلو برو و رجیسترها را ببین؛ ◂ عقب می‌رود.'],
      ['[data-mc-judge]', 'Judge runs every test. Stars: correct, fast (≤ 1.3× the reference), small (≤ reference + 4 bytes).', 'داوری همهٔ تست‌ها را اجرا می‌کند. ستاره‌ها: درست، سریع (حداکثر ۱٫۳ برابر مرجع)، کوچک (حداکثر مرجع + ۴ بایت).'],
      ['[data-lc]', 'Compare assembly, C and Python for this same task: lines, bytes, cycles. Add your own code as a row.', 'اسمبلی، C و پایتون را برای همین کار مقایسه کن: خط، بایت، چرخه. کد خودت را هم به‌صورت یک ردیف اضافه کن.']
    ],
    chal: [
      ['.mlist', 'Security challenges: each one is a small program with a weakness. Pick one here.', 'چالش‌های امنیتی: هر کدام یک برنامهٔ کوچک با یک ضعف است. یکی را اینجا انتخاب کن.'],
      ['.brief', 'The story and the goal. Read it first: the clue is usually in the wording.', 'داستان و هدف. اول بخوانش: سرنخ معمولاً در همان متن است.'],
      ['[data-ch-in]', 'Type your attack input here (numbers separated by commas). On a phone use the comma button next to it.', 'ورودی حمله‌ات را اینجا بنویس (عددها با ویرگول). روی گوشی از دکمهٔ ویرگول کنارش استفاده کن.'],
      ['[data-ch-run]', 'Run feeds your input to the program and shows what it did.', '«اجرا» ورودی‌ات را به برنامه می‌دهد و نشان می‌دهد چه کرد.'],
      ['[data-hint]', 'Stuck? The hint button gives a nudge first, then more.', 'گیر کردی؟ دکمهٔ راهنمایی اول یک اشاره می‌دهد، بعد بیشتر.']
    ],
    contest: [
      ['.mlist', 'Contest problems: read the statement, write a program, submit. The dots show the difficulty.', 'مسائل مسابقه: صورت را بخوان، برنامه بنویس، ارسال کن. نقطه‌ها سختی را نشان می‌دهند.'],
      ['[data-ct-lang]', 'Choose assembly or Mini (a small high-level language). Your code is judged on hidden tests.', 'اسمبلی یا Mini (یک زبان سطح‌بالای کوچک) را انتخاب کن. کدت روی تست‌های پنهان داوری می‌شود.'],
      ['[data-ct-code]', 'Your solution. The judge runs it on many inputs, so handle the edge cases.', 'راه‌حل تو. داور آن را روی ورودی‌های زیادی اجرا می‌کند، پس حالت‌های مرزی را هم در نظر بگیر.'],
      ['[data-ct-submit]', 'Submit judges your code. You get a verdict per test and your score; personal bests are kept below.', 'ارسال کدت را داوری می‌کند. برای هر تست حکم می‌گیری و امتیازت ثبت می‌شود؛ رکوردهای شخصی پایین نگه داشته می‌شوند.'],
      ['[data-ce-new]', 'You can also write your own problem and share it as a code or a pack.', 'می‌توانی مسئلهٔ خودت را هم بنویسی و به‌صورت کد یا بسته به اشتراک بگذاری.']
    ],
    console: [
      ['[data-cn-interp]', 'The console runs games with an interpreter that YOU write. Start from the reference interpreter if you like.', 'کنسول بازی‌ها را با مفسری اجرا می‌کند که خودت می‌نویسی. اگر خواستی از مفسر مرجع شروع کن.'],
      ['[data-cn-judge]', 'Judge checks your interpreter. Stars: the bundled games match the reference exactly, a hidden opcode test passes, and it is fast.', 'داوری مفسرت را می‌سنجد. ستاره‌ها: بازی‌های همراه دقیقاً مثل مرجع اجرا شوند، یک آزمون پنهان دستورها پاس شود، و سریع باشد.'],
      ['[data-cn-canvas]', 'The screen. Games run here once the console is switched on.', 'صفحهٔ نمایش. بازی‌ها بعد از روشن‌کردن کنسول اینجا اجرا می‌شوند.'],
      ['[data-cn-run]', 'Switch on to run, or step one frame at a time. The arrow buttons are the controller.', 'برای اجرا روشن کن یا فریم‌به‌فریم جلو برو. دکمه‌های جهت همان دسته هستند.'],
      ['[data-cn-rom]', 'Pick a game cartridge to load.', 'یک کارتریج بازی را برای بارگذاری انتخاب کن.'],
      ['[data-cn-gsel]', 'Game-writing missions: you write the game itself in VM8 code, preview it and send it to the console.', 'مأموریت‌های بازی‌نویسی: خودت بازی را به کد VM8 می‌نویسی، پیش‌نمایش می‌بینی و به کنسول می‌فرستی.']
    ],
    chip8: [
      ['[data-c8-rom]', 'CHIP-8 is a real classic virtual computer. Pick a built-in game (even Tetris) or your own program.', 'CHIP-8 یک کامپیوتر مجازی کلاسیک واقعی است. یک بازی آماده (حتی تتریس) یا برنامهٔ خودت را انتخاب کن.'],
      ['[data-c8-canvas]', 'The 64×32 screen.', 'صفحهٔ ۶۴×۳۲.'],
      ['[data-c8-play]', 'Play, or step one frame or one instruction at a time to see how the program works.', 'پخش کن، یا فریم‌به‌فریم یا دستور‌به‌دستور جلو برو تا ببینی برنامه چطور کار می‌کند.'],
      ['[data-c8-pad]', 'The 16-key keypad. The keyboard works too: 1234 / QWER / ASDF / ZXCV.', 'کی‌پد ۱۶ کلیدی. کیبورد هم کار می‌کند: 1234 / QWER / ASDF / ZXCV.'],
      ['[data-c8-code]', 'Write or edit the assembly of the game here, then Assemble & run.', 'اسمبلی بازی را اینجا بنویس یا ویرایش کن، بعد «اسمبل و اجرا» را بزن.']
    ],
    cluster: [
      ['[data-cl-task]', 'A cluster is a grid of tiny cores that pass numbers to each other. Pick a mission.', 'خوشه شبکه‌ای از هسته‌های کوچک است که به هم عدد می‌دهند. یک مأموریت انتخاب کن.'],
      ['[data-cl-cell]', 'Each core has its own tiny program. Arrows show where its input comes from and where its output goes.', 'هر هسته برنامهٔ کوچک خودش را دارد. پیکان‌ها نشان می‌دهند ورودی‌اش از کجا می‌آید و خروجی‌اش به کجا می‌رود.'],
      ['[data-cl-src]', 'Write the program of the selected core here.', 'برنامهٔ هستهٔ انتخاب‌شده را اینجا بنویس.'],
      ['[data-cl-compile]', 'Compile & reset loads every core. Then step one cycle at a time to watch the numbers flow.', '«کامپایل و ریست» همهٔ هسته‌ها را بارگذاری می‌کند. بعد چرخه‌به‌چرخه جلو برو تا جریان عددها را ببینی.'],
      ['[data-cl-judge]', 'Judge runs visible and hidden tests. The third star needs a compact or faster-than-one-core solution.', 'داوری تست‌های دیدنی و پنهان را اجرا می‌کند. ستارهٔ سوم راه‌حل فشرده یا سریع‌تر از یک هسته می‌خواهد.']
    ],
    computer: [
      ['[data-cm-task]', 'Build a whole computer for a scenario, within a price limit.', 'برای یک سناریو یک کامپیوتر کامل بساز، در چارچوب قیمت.'],
      ['[data-cm-sel]', 'Pick the parts around your own CPU: memory, display, speaker.', 'قطعات اطراف CPU خودت را انتخاب کن: حافظه، نمایشگر، بلندگو.'],
      ['[data-cm-check]', 'The checks tell you if the machine can run the game: memory fits, the interpreter works, speed is enough.', 'بررسی‌ها می‌گویند ماشین می‌تواند بازی را اجرا کند یا نه: حافظه جا می‌شود، مفسر کار می‌کند، سرعت کافی است.'],
      ['[data-cm-price]', 'Live price and power. Stars: all requirements met, then with your own interpreter, then within the gold price.', 'قیمت و توان زنده. ستاره‌ها: همهٔ الزام‌ها، بعد با مفسر خودت، بعد در چارچوب قیمت طلایی.'],
      ['[data-cm-hint]', 'Stuck? This suggests an acceptable build.', 'گیر کردی؟ این یک ساخت قابل قبول پیشنهاد می‌دهد.']
    ]
  };

  function endTour() {
    if (tourEl && tourEl.parentNode) tourEl.parentNode.removeChild(tourEl);
    tourEl = null; document.removeEventListener('keydown', onKey);
    if (tourOnResize) { window.removeEventListener('resize', tourOnResize); window.removeEventListener('scroll', tourOnResize, true); tourOnResize = null; }
  }

  function placeTour() {
    if (!tourEl) return;
    var s = tourSteps[tourIdx], el = document.querySelector(s[0]);
    var hole = tourEl.querySelector('.tour-hole'), card = tourEl.querySelector('.tour-card');
    var r = el.getBoundingClientRect(), pad = 6, vw = window.innerWidth, vh = window.innerHeight;
    hole.style.left = (r.left - pad) + 'px'; hole.style.top = (r.top - pad) + 'px';
    hole.style.width = (r.width + 2 * pad) + 'px'; hole.style.height = (r.height + 2 * pad) + 'px';
    var cw = Math.min(340, vw - 24), ch = card.offsetHeight || 150;
    card.style.width = cw + 'px';
    var left = Math.max(12, Math.min(vw - cw - 12, r.left + r.width / 2 - cw / 2));
    var top = r.bottom + pad + 12;
    if (top + ch > vh - 12) top = r.top - pad - 12 - ch;
    if (top < 12) top = Math.max(12, Math.min(vh - ch - 12, vh / 2 - ch / 2)); // target is huge: float the card over it
    card.style.left = left + 'px'; card.style.top = top + 'px';
  }

  function showStep() {
    // skip steps whose target is missing or hidden
    while (tourIdx < tourSteps.length) {
      var el = document.querySelector(tourSteps[tourIdx][0]);
      if (el && el.getBoundingClientRect().width > 0) break;
      tourIdx++;
    }
    if (tourIdx >= tourSteps.length) { endTour(); return; }
    var s = tourSteps[tourIdx], target = document.querySelector(s[0]);
    target.scrollIntoView({ block: 'center', inline: 'nearest' });
    var last = tourIdx === tourSteps.length - 1;
    var card = tourEl.querySelector('.tour-card'); card.innerHTML = '';
    card.appendChild(h('div', { class: 'dim', style: 'font-size:.75rem;direction:ltr;text-align:start', text: (tourIdx + 1) + ' / ' + tourSteps.length }));
    card.appendChild(h('p', { style: 'margin:4px 0 10px', text: App.lang === 'fa' ? s[2] : s[1] }));
    card.appendChild(h('div', { class: 'row' },
      h('button', { class: 'ghost', text: App.t('h_skip'), onclick: endTour }), h('span', { class: 'grow' }),
      tourIdx > 0 ? h('button', { text: App.t('h_prev'), onclick: function () { tourIdx--; showStep(); } }) : null,
      h('button', { class: 'primary', text: last ? App.t('h_done') : App.t('h_next'), onclick: function () { if (last) endTour(); else { tourIdx++; showStep(); } } })));
    setTimeout(placeTour, 30);
  }

  // which tab a tour belongs to, and the key under which "seen" is remembered (logic/cpu keep their old keys)
  var TOUR_TAB = { logic: 'logic', design: 'cpu', program: 'cpu', plc: 'plc', robot: 'robot', mach: 'mach', chal: 'chal', contest: 'contest', console: 'console', chip8: 'chip8', cluster: 'cluster', computer: 'computer' };
  function seenKey(name) { return name === 'logic' ? 'logic' : (name === 'design' || name === 'program') ? 'cpu' : name; }
  function tourFor(tab) { return tab === 'logic' ? 'logic' : tab === 'cpu' ? (App.save.cpuSub === 'program' ? 'program' : 'design') : TOUR_TAB[tab] ? tab : null; }

  function startTour(name) {
    endTour(); close();
    tourSteps = (TOURS[name] || []).slice(); tourIdx = 0;
    App.save.tourSeen = App.save.tourSeen || {}; App.save.tourSeen[seenKey(name)] = true; App.persist();
    tourEl = h('div', { class: 'tour' }, h('div', { class: 'tour-hole' }), h('div', { class: 'tour-card' }));
    document.body.appendChild(tourEl);
    document.addEventListener('keydown', onKey);
    tourOnResize = function () { placeTour(); };
    window.addEventListener('resize', tourOnResize); window.addEventListener('scroll', tourOnResize, true);
    showStep();
  }

  // Switch to the right screen first (the tour needs its elements on screen), then start.
  function goTour(name) {
    var needTab = TOUR_TAB[name] || 'cpu';
    if (name === 'design' || name === 'program') App.save.cpuSub = name;
    if (App.tab !== needTab || name === 'design' || name === 'program') { close(); App.save.cpuSub = name === 'logic' ? App.save.cpuSub : name; App.persist(); App.setTab(needTab); }
    setTimeout(function () { startTour(name); }, 120);
  }

  // Small banner shown once per lab for first-time visitors.
  function banner(tab) {
    var tn = tourFor(tab); if (!tn) return null;
    var key = seenKey(tn);
    App.save.tourSeen = App.save.tourSeen || {};
    if (tab === 'roadmap' || App.save.tourSeen[key]) return null;
    var el = h('div', { class: 'msg good row', 'data-tour-banner': '1' }, h('span', { class: 'grow', text: '🎯 ' + App.t('h_first') }),
      h('button', { class: 'primary', text: App.t('h_take'), onclick: function () { el.remove(); goTour(tn); } }),
      h('button', { class: 'ghost', text: App.t('h_no'), onclick: function () { App.save.tourSeen[key] = true; App.persist(); el.remove(); } }));
    return el;
  }

  App.help = { open: open, close: close, tour: goTour, banner: banner, hintsPanel: hintsPanel };
})();
