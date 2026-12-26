/* ui_mach.js — Machines tab: real AVR (8-bit) and ARM (32-bit) assembly with missions and a cross-architecture comparison. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, AVR = window.Avr, ARM = window.Arm, MC = window.Machines, CC = window.Cc, PY = window.Py, LC = window.LangCmp;
  function hx(n, w) { var s = (n >>> 0).toString(16).toUpperCase(); while (s.length < w) s = '0' + s; return s; }
  App.addStr({
    tab_mach: { en: 'AVR / ARM', fa: 'AVR / ARM' },
    mc_intro: { en: 'Real chips, real opcodes. AVR (the Arduino Uno chip: 8-bit, 32 registers) and ARM (phones and robots: 32-bit, 16 registers, every instruction can be conditional). Solve the same missions on both, watch registers and flags change, then compare cycles, bytes and time with each other and with the CPU you designed.',
      fa: 'تراشه‌های واقعی با کد ماشین واقعی. AVR (تراشهٔ آردوینو اونو: ۸ بیتی، ۳۲ ثبات) و ARM (گوشی و ربات: ۳۲ بیتی، ۱۶ ثبات، هر دستور می‌تواند شرطی باشد). یک مأموریت را روی هر دو حل کن، تغییر ثبات‌ها و پرچم‌ها را ببین، بعد چرخه، بایت و زمان را با هم و با CPU طراحی‌شدهٔ خودت مقایسه کن.' },
    mc_task: { en: 'Mission', fa: 'مأموریت' }, mc_arch: { en: 'Chip', fa: 'تراشه' },
    mc_asm: { en: '⚙ Assemble & reset', fa: '⚙ اسمبل و ریست' }, mc_step: { en: '▸ Step', fa: '▸ یک دستور' }, mc_back: { en: '◂ Back', fa: '◂ عقب' },
    mc_run: { en: '⏵ Run to end', fa: '⏵ اجرا تا پایان' }, mc_submit: { en: '✔ Judge (hidden tests)', fa: '✔ داوری (تست‌های پنهان)' },
    mc_err: { en: 'Assembly error', fa: 'خطای اسمبلی' }, mc_regs: { en: 'Registers & flags', fa: 'ثبات‌ها و پرچم‌ها' },
    mc_mem: { en: 'Memory (first bytes of the data area)', fa: 'حافظه (بایت‌های اول ناحیهٔ داده)' },
    mc_out: { en: 'Output', fa: 'خروجی' }, mc_in: { en: 'Input (sample)', fa: 'ورودی (نمونه)' },
    mc_cyc: { en: 'cycles', fa: 'چرخه' }, mc_ins: { en: 'instructions', fa: 'دستور' }, mc_halt: { en: 'halted', fa: 'متوقف' },
    mc_list: { en: 'Listing (address · machine code · source)', fa: 'فهرست (آدرس · کد ماشین · متن)' },
    mc_cmp: { en: 'Compare with the references', fa: 'مقایسه با راه‌حل‌های مرجع' }, mc_cmpnote: { en: 'Reference solutions on the benchmark input. Time = cycles ÷ clock. AVR assumed 16 MHz, ARM 50 MHz, your CPU at its estimated clock.', fa: 'راه‌حل‌های مرجع روی ورودی محک. زمان = چرخه ÷ کلاک. AVR با ۱۶ مگاهرتز، ARM با ۵۰ مگاهرتز و CPU تو با کلاک تخمینی‌اش.' },
    mc_col: { en: 'chip', fa: 'تراشه' }, mc_us: { en: 'µs', fa: 'µs' }, mc_bytes: { en: 'bytes', fa: 'بایت' },
    mc_stars: { en: 'Stars: correct · fast (≤1.3× reference) · small (≤ reference + 4 bytes)', fa: 'ستاره‌ها: درست · سریع (حداکثر ۱٫۳ برابر مرجع) · کوچک (حداکثر مرجع + ۴ بایت)' },
    mc_par: { en: 'reference', fa: 'مرجع' }, mc_worst: { en: 'worst case', fa: 'بدترین حالت' },
    mc_data: { en: 'Where is the data? AVR: RAM from `0x0100`; ARM: RAM from `0x4000`. Input: AVR `in r16, PINB`, ARM `swi 2`. Output: AVR `out PORTB, r17`, ARM `swi 1` (from R0). Stop: AVR `sleep`, ARM `swi 0`.', fa: 'داده کجاست؟ در AVR از `0x0100` و در ARM از `0x4000` شروع می‌شود (RAM). ورودی: در AVR دستور `in r16, PINB` و در ARM دستور `swi 2`. خروجی: در AVR `out PORTB, r17` و در ARM `swi 1` (از R0). توقف: در AVR `sleep` و در ARM `swi 0`.' },
    mc_cheat_avr: { en: 'AVR: ldi r16,5 · mov · add/adc/sub/subi · inc/dec · and/or/eor · lsl/lsr/rol/ror · cp/cpi + breq/brne/brlo/brsh · rjmp/rcall/ret · ld/st X Y Z · lds/sts · push/pop · mul · adiw', fa: 'AVR: ‏ldi r16,5 · mov · add/adc/sub/subi · inc/dec · and/or/eor · lsl/lsr/rol/ror · cp/cpi + breq/brne/brlo/brsh · rjmp/rcall/ret · ld/st X Y Z · lds/sts · push/pop · mul · adiw' },
    mc_cheat_arm: { en: 'ARM: mov/mvn · add/sub/rsb/and/orr/eor/bic · cmp/tst · suffix S sets flags, suffix EQ/NE/GT/LT/CS… makes it conditional · shifts: add r0,r1,r2,lsl #2 · ldr/str(b) · ldm/stm/push/pop · b/bl/bx · mul/mla', fa: 'ARM: ‏mov/mvn · add/sub/rsb/and/orr/eor/bic · cmp/tst · پسوند S پرچم را تنظیم می‌کند، پسوند EQ/NE/GT/LT/CS… دستور را شرطی می‌کند · شیفت: add r0,r1,r2,lsl #2 · ldr/str(b) · ldm/stm/push/pop · b/bl/bx · mul/mla' },
    mc_learn: { en: 'Four ideas to notice', fa: 'چهار نکته برای دقت' },
    mc_l1: { en: '1. RISC vs CISC: both are RISC-style load/store machines, but AVR keeps 8-bit values and needs several instructions for 16 or 32 bits; ARM does 32 bits at once.', fa: '۱. هر دو سبک RISC و بار/ذخیره‌اند، اما AVR با مقادیر ۸ بیتی کار می‌کند و برای ۱۶ یا ۳۲ بیت چند دستور لازم دارد؛ ARM ۳۲ بیت را یک‌جا انجام می‌دهد.' },
    mc_l2: { en: '2. Conditional execution: on ARM `subgt r0,r0,r1` runs only if the flags say "greater". Short if-bodies need no branch, and a branch costs 3 cycles.', fa: '۲. اجرای شرطی: در ARM دستور `subgt r0,r0,r1` فقط وقتی پرچم‌ها «بزرگ‌تر» را نشان دهند اجرا می‌شود. بدنهٔ کوتاه if شاخه نمی‌خواهد و هر شاخه ۳ چرخه هزینه دارد.' },
    mc_l3: { en: '3. Barrel shifter: ARM can shift one operand for free inside any instruction (`add r0,r1,r1,lsl #2` = r1×5).', fa: '۳. شیفتر بشکه‌ای: ARM می‌تواند یکی از عملوندها را داخل هر دستور مجانی شیفت دهد (`add r0,r1,r1,lsl #2` یعنی r1×5).' },
    mc_l4: { en: '4. Code density: AVR opcodes are 16-bit, ARM opcodes 32-bit — AVR programs are often smaller, ARM programs often run in fewer microseconds because of the clock.', fa: '۴. فشردگی کد: دستورهای AVR ۱۶ بیتی و ARM ۳۲ بیتی است — برنامهٔ AVR اغلب کوچک‌تر است و برنامهٔ ARM به‌خاطر کلاک اغلب زودتر تمام می‌شود.' },
    mc_model: { en: 'Simplified model: no interrupts, timers or Thumb mode; ARM cycle counts follow an ARM7TDMI-style estimate.', fa: 'مدل ساده‌شده: بدون وقفه، تایمر و حالت Thumb؛ چرخه‌های ARM تخمینی به سبک ARM7TDMI است.' },
    mc_skeleton_avr: { en: '; AVR  read:  in r16, PINB\n;      write: out PORTB, r17\n;      stop:  sleep\n', fa: '; AVR  read:  in r16, PINB\n;      write: out PORTB, r17\n;      stop:  sleep\n' },
    mc_skeleton_arm: { en: '@ ARM  read:  swi 2   (into r0)\n@      write: swi 1   (from r0)\n@      stop:  swi 0\n', fa: '@ ARM  read:  swi 2   (into r0)\n@      write: swi 1   (from r0)\n@      stop:  swi 0\n' },
    mc_lang: { en: 'Language', fa: 'زبان' }, mc_lang_asm: { en: 'Assembly', fa: 'اسمبلی' }, mc_lang_c: { en: 'C (compiled)', fa: 'C (کامپایل‌شده)' },
    lc_title: { en: 'Assembly, C and Python compared', fa: 'مقایسهٔ اسمبلی، C و پایتون' },
    lc_intro: { en: 'The same task, the same hidden tests, on the chip you chose. Each row is a reference program in one language. Fewer lines means less to write; fewer bytes and cycles means less work for the chip.', fa: 'همین مأموریت، همین تست‌های پنهان، روی تراشه‌ای که انتخاب کرده‌ای. هر ردیف برنامهٔ مرجع یک زبان است. خط کمتر یعنی نوشتن کمتر؛ بایت و چرخهٔ کمتر یعنی کار کمتر برای تراشه.' },
    lc_lang: { en: 'Language', fa: 'زبان' }, lc_lines: { en: 'Lines', fa: 'خط' }, lc_vs: { en: 'vs assembly', fa: 'نسبت به اسمبلی' },
    lc_asm: { en: 'Assembly', fa: 'اسمبلی' }, lc_c: { en: 'C', fa: 'C' }, lc_py: { en: 'Python', fa: 'پایتون' }, lc_mine: { en: 'Your code', fa: 'کد تو' },
    lc_btn: { en: '➕ Add my current code to the table', fa: '➕ کد فعلی من را به جدول اضافه کن' },
    lc_wrong: { en: 'runs, but gives wrong answers', fa: 'اجرا می‌شود ولی جواب غلط می‌دهد' },
    lc_src: { en: 'Show the three reference programs', fa: 'نمایش سه برنامهٔ مرجع' },
    lc_gen: { en: 'what the compiler made', fa: 'آنچه کامپایلر ساخت' },
    lc_ratio: { en: '{n}: {l}× the lines, {b}× the bytes, {c}× the cycles of assembly.', fa: '{n}: ‏{l}× خط، {b}× بایت و {c}× چرخهٔ اسمبلی.' },
    lc_short: { en: 'Here the assembly is the shortest too: it uses an instruction of the chip (like the hardware multiplier) that C and this Python cannot name, so the compiler has to build it from a loop.', fa: 'اینجا اسمبلی از نظر خط هم کوتاه‌تر است: از یک دستور خود تراشه (مثل ضرب‌کنندهٔ سخت‌افزاری) استفاده می‌کند که C و این پایتون نمی‌توانند نامش را ببرند، پس کامپایلر باید آن را با حلقه بسازد.' },
    lc_moral: { en: 'The pattern: a higher language costs more bytes and cycles but fewer lines. Where the chip has a special instruction, hand-written assembly wins by a lot.', fa: 'الگو: زبان بالاتر بایت و چرخهٔ بیشتر ولی خط کمتر می‌خواهد. جایی که تراشه دستور ویژه دارد، اسمبلی دست‌نویس با اختلاف زیاد برنده است.' },
    mc_lang_py: { en: 'Python (compiled)', fa: 'پایتون (کامپایل‌شده)' }, mc_perr: { en: 'Python error', fa: 'خطای پایتون' }, mc_pex: { en: '📄 Load the Python example', fa: '📄 بارگذاری نمونهٔ پایتون' },
    mc_pgen: { en: 'Generated assembly (this is what your Python became)', fa: 'اسمبلی ساخته‌شده (پایتون تو به این تبدیل شد)' },
    mc_pnote: { en: 'This is a small Python for the chips, not MicroPython: every value is an 8-bit number, no floats, strings or imports. It is compiled to assembly before it runs, so it costs more than hand-written assembly — compare with the reference below.', fa: 'این یک پایتون کوچک برای تراشه‌هاست، نه MicroPython: هر مقدار عدد ۸ بیتی است، بدون اعشار، رشته و import. پیش از اجرا به اسمبلی کامپایل می‌شود و بیشتر از اسمبلی دست‌نویس خرج می‌کند — با مرجع پایین مقایسه کن.' },
    mc_cheat_py: { en: 'Python: x = read()  write(x) · if/elif/else · while · for i in range(..) · break/continue · def f(a): return · lists a = [0] * 8, a[i], len(a) · x, y = y, x · + - * // % & | ^ ~ << >> == != < <= > >= and or not · MEM[i] = the data area · values are 8-bit and wrap at 256 · no floats, strings, imports, recursion', fa: 'پایتون: ‏x = read()  write(x) · if/elif/else · while · for i in range(..) · break/continue · def f(a): return · فهرست a = [0] * 8، a[i]، len(a) · x, y = y, x · + - * // % & | ^ ~ << >> == != < <= > >= and or not · MEM[i] = ناحیهٔ داده · مقدارها ۸ بیتی‌اند و در ۲۵۶ دور می‌زنند · بدون اعشار، رشته، import و بازگشتی' },
    mc_cerr: { en: 'C error', fa: 'خطای C' }, mc_cex: { en: '📄 Load the C example', fa: '📄 بارگذاری نمونهٔ C' },
    mc_cgen: { en: 'Generated assembly (this is what your C became)', fa: 'اسمبلی ساخته‌شده (C تو به این تبدیل شد)' },
    mc_cvars: { en: 'Where the variables live', fa: 'متغیرها کجا هستند' },
    mc_cnote: { en: 'C usually costs more cycles and bytes than hand-written assembly — compare with the reference below: that gap is what the compiler pays for convenience.', fa: 'C معمولاً چرخه و بایت بیشتری از اسمبلی دست‌نویس می‌خواهد — با مرجع پایین مقایسه کن: این فاصله بهای راحتی کامپایلر است.' },
    mc_cheat_c: { en: 'C: uint8_t x = PINB;  PORTB = x;  if/else · while · do · for · break/continue · functions · a[i] · + - * / % & | ^ ~ << >> == != < <= > >= && || ?: · MEM[i] = the data area (0x0100) · no int, no pointers, no recursion · every value is 8-bit and wraps at 256', fa: 'C: ‏uint8_t x = PINB;  PORTB = x;  if/else · while · do · for · break/continue · تابع · a[i] · + - * / % & | ^ ~ << >> == != < <= > >= && || ?: · ‏MEM[i] = ناحیهٔ داده (0x0100) · بدون int و اشاره‌گر و بازگشتی · هر مقدار ۸ بیتی است و در ۲۵۶ دور می‌زند' },
    mc_notrun: { en: 'Assemble first.', fa: 'اول اسمبل کن.' }, mc_ref_show: { en: 'Show reference solution (ends the stars challenge)', fa: 'نمایش راه‌حل مرجع (ستاره‌ها را از دست می‌دهد)' }
  });
  var S = null;
  function sv() { var a = App.save.mach = App.save.mach || {}; a.src = a.src || {}; a.stars = a.stars || {}; if (!a.task) a.task = MC.TASKS[0].id; if (!a.arch) a.arch = 'avr'; if (typeof a.clang !== 'boolean') a.clang = false; if (typeof a.lang !== 'string') a.lang = a.clang ? 'c' : 'asm'; return a; }
  // the language of the editor: 'asm', 'c' or 'py' (the last two are compiled to assembly first)
  function hl() { var l = sv().lang; return l === 'c' && CC ? CC : l === 'py' && PY ? PY : null; }
  function isHL() { return !!hl(); }
  function isPy() { return hl() === PY && !!PY; }
  function errKey() { return isPy() ? 'mc_perr' : isHL() ? 'mc_cerr' : 'mc_err'; }
  function srcKey() { return isHL() ? sv().arch + (isPy() ? 'p' : 'c') + task().id : key(); }
  function compileC(src) { // -> { ok, asm, info } | { ok:false, errors:[{line,en}] }
    var H = hl(), c = H.compile(src, sv().arch); if (c.ok) return c;
    return { ok: false, errors: c.errors.map(function (e) { return { line: e.line, en: H.describe(e, App.lang) }; }) };
  }
  function task() { var id = sv().task; return MC.TASKS.filter(function (x) { return x.id === id; })[0] || MC.TASKS[0]; }
  function key() { return sv().arch + task().id; }
  function srcText() { var a = sv(), k = srcKey(); return a.src[k] != null ? a.src[k] : (isHL() ? hl().SKELETON : t(a.arch === 'avr' ? 'mc_skeleton_avr' : 'mc_skeleton_arm')); }

  function reset() {
    var a = sv(), tk = task(), src = S.ta ? S.ta.value : srcText(), asm; S.err = null; S.snaps = []; S.asm = null; S.m = null; S.cres = null;
    if (isHL()) { var cc = compileC(src); if (!cc.ok) { S.err = cc.errors; return; } S.cres = cc; src = cc.asm; }
    if (a.arch === 'avr') { asm = AVR.assemble(src); if (!asm.ok) { S.err = asm.errors; return; } S.asm = asm; S.m = new AVR.Machine(asm.flash, { input: tk.bench.input, mem: tk.bench.mem || [] }); }
    else { asm = ARM.assemble(src); if (!asm.ok) { S.err = asm.errors; return; } S.asm = asm; S.m = new ARM.Machine(asm.bytes, { input: tk.bench.input, mem: tk.bench.mem || [] }); }
  }
  function doStep() { var m = S.m; if (!m || m.halted || m.error) return; S.snaps.push(m.snapshot()); if (S.snaps.length > 2000) S.snaps.shift(); m.step(); }
  function regsView() {
    var m = S.m, a = sv(), box = h('div', { style: 'direction:ltr;text-align:left;overflow-x:auto' });
    if (!m) { box.appendChild(h('div', { class: 'dim', text: t('mc_notrun') })); return box; }
    var tb = h('table', { class: 'tt' }), n = a.arch === 'avr' ? 32 : 16, per = a.arch === 'avr' ? 8 : 4, i, j;
    for (i = 0; i < n; i += per) {
      var r1 = h('tr'), r2 = h('tr');
      for (j = i; j < i + per; j++) {
        var nm = a.arch === 'avr' ? 'r' + j : (j === 13 ? 'sp' : j === 14 ? 'lr' : j === 15 ? 'pc' : 'r' + j);
        var v = a.arch === 'avr' ? m.mem[j] : (j === 15 ? m.r[15] : m.r[j]);
        r1.appendChild(h('th', { text: nm })); r2.appendChild(h('td', { text: a.arch === 'avr' ? v + ' · ' + hx(v, 2) : hx(v, 8) }));
      }
      tb.appendChild(r1); tb.appendChild(r2);
    }
    box.appendChild(tb);
    var fl;
    if (a.arch === 'avr') { var s = m.sreg; fl = 'PC=' + hx(m.pc, 4) + '  SP=' + hx(m.mem[0x5D] | (m.mem[0x5E] << 8), 4) + '  I T H S V N Z C = ' + [7, 6, 5, 4, 3, 2, 1, 0].map(function (b) { return (s >> b) & 1; }).join(' '); }
    else fl = 'PC=' + hx(m.r[15], 4) + '  N=' + m.n + ' Z=' + m.z + ' C=' + m.c + ' V=' + m.v;
    box.appendChild(h('div', { class: 'dim', 'data-mc-flags': '1', text: fl }));
    return box;
  }
  function memView() {
    var m = S.m, a = sv(), box = h('div', { class: 'dim', style: 'direction:ltr;text-align:left;font-family:monospace;overflow-x:auto' });
    if (!m) return box; var base = a.arch === 'avr' ? 0x100 : 0x4000, s = '', i;
    for (i = 0; i < 24; i++) { if (i % 12 === 0) s += (i ? '\n' : '') + hx(base + i, 4) + ': '; s += hx(m.mem[base + i], 2) + ' '; }
    box.style.whiteSpace = 'pre'; box.textContent = s; return box;
  }
  function listView() {
    var box = h('div', { style: 'direction:ltr;text-align:left;font-family:monospace;font-size:.85em;max-height:260px;overflow:auto;white-space:pre' });
    if (!S.asm) return box; var a = sv(), m = S.m, curPc = m ? (a.arch === 'avr' ? m.pc : m.r[15]) : -1, lines = [];
    S.asm.listing.forEach(function (x) {
      var hex = a.arch === 'avr' ? x.words.map(function (w) { return hx(w, 4); }).join(' ') : hx(x.word, 8), at = a.arch === 'avr' ? x.addr : x.addr, cur = at === curPc;
      lines.push((cur ? '▶ ' : '  ') + hx(at, 4) + '  ' + hex + (a.arch === 'avr' ? '      ' : '  ') + String(x.text).trim());
    });
    box.textContent = lines.join('\n'); return box;
  }
  function genView() {
    var d = h('details', { 'data-mc-gen': '1', open: true }, h('summary', { text: t(isPy() ? 'mc_pgen' : 'mc_cgen') })), vs = S.cres.info.vars.filter(function (v) { return v.name !== 'MEM'; });
    d.appendChild(h('pre', { style: 'direction:ltr;text-align:left;max-height:240px;overflow:auto;font-size:.85em', text: S.cres.asm }));
    d.appendChild(h('div', { class: 'dim', style: 'direction:ltr;text-align:left', 'data-mc-vars': '1', text: t('mc_cvars') + ': ' + vs.map(function (v) { return (v.fn ? v.fn + '.' : '') + v.name + ' → ' + v.where + (v.kind === 'array' ? '[' + v.size + ']' : ''); }).join(' · ') }));
    return d;
  }
  // the chip on a little board: the value waiting on the input port (switches) and the last value written to the output port (LEDs)
  function chipView() {
    var m = S.m, a = sv(), avr = a.arch === 'avr', inp = m ? m.input : task().bench.input || [];
    var box = h('div', { class: 'artbox' });
    box.innerHTML = window.Art.chip({ arch: a.arch, inName: avr ? 'PINB' : 'IN', outName: avr ? 'PORTB' : 'OUT', inV: inp && inp.length ? inp[0] : (task().bench.input || []).slice(-1)[0],
      outV: m && m.out.length ? m.out[m.out.length - 1].v : null, running: !!(m && m.instrs && !m.halted && !m.error) });
    return box;
  }
  function stateView() {
    var m = S.m, box = h('div');
    if (S.cres) box.appendChild(genView());
    if (S.err) box.appendChild(h('div', { class: 'msg bad', 'data-mc-err': '1', text: t(errKey()) + ': ' + S.err.map(function (e) { return 'L' + e.line + ' ' + e.en; }).join(' | ') }));
    if (m && m.error) box.appendChild(h('div', { class: 'msg bad', 'data-mc-crash': '1', text: m.error }));
    box.appendChild(chipView());
    box.appendChild(h('h4', { text: t('mc_regs') })); box.appendChild(regsView());
    if (m) box.appendChild(h('div', { class: 'dim', 'data-mc-cycles': m.cycles, style: 'direction:ltr;text-align:left', text: t('mc_cyc') + ': ' + m.cycles + ' · ' + t('mc_ins') + ': ' + m.instrs + (m.halted ? ' · ' + t('mc_halt') : '') }));
    box.appendChild(h('div', { class: 'dim', style: 'direction:ltr;text-align:left', text: t('mc_in') + ': [' + (task().bench.input || []).join(', ') + ']   ' + t('mc_out') + ': [' + (m ? m.out.map(function (o) { return o.v; }).join(', ') : '') + ']', 'data-mc-out': m ? m.out.map(function (o) { return o.v; }).join(',') : '' }));
    box.appendChild(h('h4', { text: t('mc_mem') })); box.appendChild(memView());
    box.appendChild(h('h4', { text: t('mc_list') })); box.appendChild(listView());
    return box;
  }
  function judgeView() {
    var box = h('div'), r = S.res; if (!r) return box;
    if (r.stage !== 'run') { box.appendChild(h('div', { class: 'msg bad', 'data-mc-jerr': '1', text: t(errKey()) + (r.errors ? ': ' + r.errors.map(function (e) { return 'L' + e.line + ' ' + e.en; }).join(' | ') : '') })); return box; }
    var tb = h('table', { class: 'tt', style: 'direction:ltr' });
    r.tests.forEach(function (x) { tb.appendChild(h('tr', null, h('td', { text: '#' + x.n }), h('td', { class: x.verdict === 'AC' ? 'ok' : 'bad', text: x.verdict + (x.error ? ' — ' + x.error : '') }), h('td', { text: x.cycles + ' ' + t('mc_cyc') }))); });
    box.appendChild(h('div', { style: 'overflow-x:auto' }, tb));
    box.appendChild(h('div', { class: 'msg ' + (r.ok ? 'ok' : 'bad'), 'data-mc-stars': r.stars.map(function (s) { return s ? 1 : 0; }).join(''), style: 'direction:ltr;text-align:left',
      text: (r.stars[0] ? '★' : '☆') + (r.stars[1] ? '★' : '☆') + (r.stars[2] ? '★' : '☆') + '   ' + t('mc_worst') + ' ' + r.worst + ' ' + t('mc_cyc') + ' / ' + t('mc_par') + ' ' + r.par.worst + ' · ' + r.bytes + ' B / ' + t('mc_par') + ' ' + r.par.bytes + ' B' }));
    box.appendChild(h('div', { class: 'dim', text: t('mc_stars') }));
    return box;
  }
  function cmpView() {
    var box = h('div'), tk = task(), cfg = App.save.cfg ? App.save.cfg : CPU_PRESET(), rows = MC.compare(tk, cfg, window.Contest);
    var tb = h('table', { class: 'tt', style: 'direction:ltr', 'data-mc-cmp': '1' });
    tb.appendChild(h('tr', null, h('th', { text: t('mc_col') }), h('th', { text: t('mc_cyc') }), h('th', { text: t('mc_bytes') }), h('th', { text: 'MHz' }), h('th', { text: t('mc_us') })));
    rows.forEach(function (r) {
      if (r.skip) return;
      tb.appendChild(h('tr', null, h('td', { text: r.name }), h('td', { text: r.ok ? r.cycles : '—' }), h('td', { text: r.ok ? r.bytes : '—' }), h('td', { text: r.ok ? (+r.mhz).toFixed(0) : '—' }), h('td', { text: r.ok ? (+r.us).toFixed(1) : (r.note || '✗') })));
    });
    box.appendChild(h('div', { style: 'overflow-x:auto' }, tb)); box.appendChild(h('div', { class: 'dim', text: t('mc_cmpnote') }));
    return box;
  }
  // assembly vs C vs Python for this task on this chip: the three reference programs, plus the learner's own program on request
  function langView() {
    var box = h('div'); if (!LC || !CC || !PY) return box;
    var a = sv(), tk = task(), M = { Machines: MC, Cc: CC, Py: PY }, rows = LC.compare(tk, a.arch, M);
    if (S.mine && S.mine.key === a.arch + tk.id) rows.push(S.mine.row);
    var base = rows[0], tb = h('table', { class: 'tt', style: 'direction:ltr', 'data-lc-table': '1' });
    tb.appendChild(h('tr', null, h('th', { text: t('lc_lang') }), h('th', { text: t('lc_lines') }), h('th', { text: t('mc_bytes') }), h('th', { text: t('mc_cyc') }), h('th', { text: '★' }), h('th', { text: t('lc_vs') })));
    function name(r) { return (r.mine ? t('lc_mine') + ' · ' : '') + t('lc_' + r.lang); }
    rows.forEach(function (r) {
      var good = r.ok && r.correct, vs = good && base && base.ok && r !== base ? '×' + (r.bytes / base.bytes).toFixed(1) + ' B · ×' + (r.cycles / base.cycles).toFixed(1) + ' ' + t('mc_cyc') : '';
      var note = !r.ok ? (r.errorLine ? 'L' + r.errorLine + ' ' : '') + r.error : r.correct ? '' : t('lc_wrong');
      tb.appendChild(h('tr', { 'data-lc-row': r.lang + (r.mine ? '-mine' : ''), 'data-lc-ok': good ? '1' : '0' }, h('td', { text: name(r) }), h('td', { text: String(r.lines) }), h('td', { text: good ? r.bytes : '—' }), h('td', { text: good ? r.cycles : '—' }),
        h('td', { text: good ? '★'.repeat(r.stars) : '' }), h('td', { class: good ? '' : 'bad', text: note || vs })));
    });
    box.appendChild(h('p', { class: 'dim', text: t('lc_intro') })); box.appendChild(h('div', { style: 'overflow-x:auto' }, tb));
    var ins = LC.insight(rows.filter(function (r) { return !r.mine; }));
    ['c', 'py'].forEach(function (l) { var x = ins[l]; if (x) box.appendChild(h('p', { 'data-lc-ratio': l, text: t('lc_ratio').replace('{n}', t('lc_' + l)).replace('{l}', x.lines).replace('{b}', x.bytes).replace('{c}', x.cycles) })); });
    var c0 = rows.filter(function (r) { return r.lang === 'c' && !r.mine; })[0];
    box.appendChild(h('p', { class: 'dim', 'data-lc-moral': base && c0 && base.lines < c0.lines ? 'short' : 'normal', text: t(base && c0 && base.lines < c0.lines ? 'lc_short' : 'lc_moral') }));
    box.appendChild(h('div', { class: 'row wrap' }, h('button', { 'data-lc-mine': '1', text: t('lc_btn'), onclick: function () {
      var cur = sv(), lang = cur.lang === 'c' || cur.lang === 'py' ? cur.lang : 'asm';
      S.mine = { key: cur.arch + tk.id, row: LC.mine(S.ta.value, lang, task(), cur.arch, M) }; renderLang(); } })));
    var d = h('details', { 'data-lc-src': '1' }, h('summary', { text: t('lc_src') }));
    rows.filter(function (r) { return !r.mine; }).forEach(function (r) {
      d.appendChild(h('h4', { text: name(r) })); d.appendChild(h('pre', { style: 'direction:ltr;text-align:left;overflow:auto;font-size:.85em', text: r.source }));
      if (r.asm) d.appendChild(h('details', null, h('summary', { text: t('lc_gen') }), h('pre', { style: 'direction:ltr;text-align:left;overflow:auto;font-size:.8em;max-height:220px', text: r.asm })));
    });
    box.appendChild(d); return box;
  }
  function renderLang() { if (!S.lbox) return; var open = S.lbox.querySelector('[data-lc-src]'), was = open && open.open; S.lbox.innerHTML = ''; S.lbox.appendChild(langView()); var again = S.lbox.querySelector('[data-lc-src]'); if (again && was) again.open = true; }
  function CPU_PRESET() { return window.CPU.PRESETS.classic8; }

  function refresh() { S.state.innerHTML = ''; S.state.appendChild(stateView()); S.jbox.innerHTML = ''; S.jbox.appendChild(judgeView()); S.back.disabled = !S.snaps.length; }
  function mount(main) {
    var a = sv(); S = { m: null, snaps: [], err: null, asm: null, res: null, ta: null };
    main.appendChild(App.intro(t('mc_intro')));
    var selT = h('select', { 'data-mc-task': '1', onchange: function (e) { a.task = e.target.value; App.persist(); App.setTab('mach'); } }, MC.TASKS.map(function (x) { return h('option', { value: x.id, selected: x.id === a.task, text: x.id + ' · ' + x.title[App.lang] }); }));
    var selA = h('select', { 'data-mc-arch': '1', onchange: function (e) { a.arch = e.target.value; App.persist(); App.setTab('mach'); } }, [['avr', 'AVR (8-bit)'], ['arm', 'ARM (32-bit)']].map(function (x) { return h('option', { value: x[0], selected: x[0] === a.arch, text: x[1] }); }));
    var langs = [['asm', t('mc_lang_asm')]]; if (CC) langs.push(['c', t('mc_lang_c')]); if (PY) langs.push(['py', t('mc_lang_py')]);
    var selL = CC || PY ? h('label', null, t('mc_lang') + ' ', h('select', { 'data-mc-lang': '1', onchange: function (e) { a.lang = e.target.value; a.clang = a.lang === 'c'; App.persist(); App.setTab('mach'); } }, langs.map(function (x) { return h('option', { value: x[0], selected: x[0] === a.lang, text: x[1] }); }))) : null;
    S.ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-mc-code': '1', 'data-kind': isHL() ? (isPy() ? 'py' : 'c') : sv().arch, spellcheck: 'false', rows: 18 }); S.ta.value = srcText();
    S.ta.addEventListener('input', function () { a.src[srcKey()] = S.ta.value; App.persist(); });
    S.state = h('div'); S.jbox = App.live(h('div'));
    S.back = h('button', { 'data-mc-back': '1', text: t('mc_back'), onclick: function () { if (S.snaps.length && S.m) S.m.restore(S.snaps.pop()); refresh(); } });
    var bAsm = h('button', { class: 'primary', 'data-mc-asm': '1', text: t('mc_asm'), onclick: function () { reset(); refresh(); } });
    var bStep = h('button', { 'data-mc-step': '1', text: t('mc_step'), onclick: function () { if (!S.m) { reset(); } doStep(); refresh(); } });
    var bRun = h('button', { 'data-mc-run': '1', text: t('mc_run'), onclick: function () { if (!S.m) reset(); if (S.m) { S.m.run(3000000); } refresh(); } });
    var bJ = h('button', { class: 'primary', 'data-mc-judge': '1', text: t('mc_submit'), onclick: function () {
      if (isHL()) { var cj = compileC(S.ta.value); S.res = cj.ok ? MC.judge(a.arch, task(), cj.asm) : { stage: 'asm', errors: cj.errors }; } else S.res = MC.judge(a.arch, task(), S.ta.value);
      if (S.res.stage === 'run') { var st = S.res.stars, k = key(), old = a.stars[k] || 0, n = st.filter(Boolean).length; if (n > old) a.stars[k] = n; App.persist(); App.won(n, old); }
      refresh(); } });
    var done = MC.TASKS.reduce(function (s, x) { return s + (a.stars[a.arch + x.id] || 0); }, 0);
    var left = h('div', { class: 'panel' },
      h('div', { class: 'row wrap' }, h('label', null, t('mc_task') + ' ', selT), h('label', null, t('mc_arch') + ' ', selA), selL, h('span', { class: 'dim', 'data-mc-total': done, style: 'direction:ltr', text: '★ ' + done + ' / ' + MC.TASKS.length * 3 })),
      h('p', { text: task().brief[App.lang] }), h('p', { class: 'dim', text: t('mc_data') }),
      S.ta, h('div', { class: 'row wrap' }, bAsm, bStep, S.back, bRun, bJ, !isHL() && task().ref && task().ref[a.arch] ? App.solButton('mc', function () { S.ta.value = task().ref[a.arch]; S.ta.dispatchEvent(new Event('input')); }) : null, isHL() ? h('button', { 'data-mc-cex': '1', text: t(isPy() ? 'mc_pex' : 'mc_cex'), onclick: function () { var H = hl(); S.ta.value = (isPy() ? H.REF_PY : H.REF_C)[task().id] || H.SKELETON; a.src[srcKey()] = S.ta.value; App.persist(); } }) : null),
      h('p', { class: 'dim', style: 'direction:ltr;text-align:left', text: t(isPy() ? 'mc_cheat_py' : isHL() ? 'mc_cheat_c' : a.arch === 'avr' ? 'mc_cheat_avr' : 'mc_cheat_arm') }),
      isHL() ? h('p', { class: 'dim', text: t(isPy() ? 'mc_pnote' : 'mc_cnote') }) : null, S.jbox);
    var right = h('div', { class: 'panel' }, S.state);
    main.appendChild(h('div', { class: 'argrid c8grid' }, left, right));
    main.appendChild(h('div', { class: 'panel' }, h('h3', { text: '📊 ' + t('mc_cmp') }), cmpView()));
    S.lbox = h('div', { 'data-lc': '1' }); main.appendChild(h('div', { class: 'panel' }, h('h3', { text: '🔤 ' + t('lc_title') }), S.lbox)); renderLang();
    var learn = h('div', { class: 'panel' }, h('h3', { text: '💡 ' + t('mc_learn') }));
    ['mc_l1', 'mc_l2', 'mc_l3', 'mc_l4'].forEach(function (k) { learn.appendChild(h('p', { text: t(k) })); });
    learn.appendChild(h('p', { class: 'dim', text: t('mc_model') })); main.appendChild(learn);
    refresh();
  }
  App.machLab = { mount: mount };
})();
