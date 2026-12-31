/*
 * asmref.js — the assembly-language REFERENCE data for the in-game help (AVR, ARM, VM8, Mini). No DOM.
 * Every sample program is executed by tests/asmref.test.js (AVR/ARM on their simulators, VM8 on the reference
 * interpreter, Mini compiled for Classic-8), so what the help shows is what the simulators really do.
 *   SECTIONS[id] = { intro, notes[], groups[{ title, rows[[syntax, en, fa, cycles, flags]] }], samples[] }
 *   sample = { id, title:{en,fa}, why:{en,fa}, code, input?, keys?, frames?, expect: { out?, tones?, ... } }
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Asmref = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var AVR = {
    arch: 'avr',
    cheat: [
      ['ldi r16, 5', 'r16 = 5 (constants: r16–r31 only)', 'r16 = ۵ (ثابت فقط در r16 تا r31)'],
      ['mov r1, r2', 'r1 = r2', 'r1 = r2'],
      ['add r1, r2', 'r1 = r1 + r2 (sets C, Z)', 'r1 = r1 + r2 (C و Z را می‌گذارد)'],
      ['dec r1', 'r1 = r1 − 1, Z when it hits 0', 'r1 = r1 − 1، با رسیدن به ۰ Z روشن می‌شود'],
      ['cp r1, r2', 'compare (flags only)', 'مقایسه (فقط پرچم)'],
      ['brne loop', 'jump if Z is clear', 'اگر Z خاموش است بپر'],
      ['brsh / brlo', 'unsigned ≥ / <', 'بزرگ‌تر یا مساوی / کوچک‌تر (بدون علامت)'],
      ['in r16, PINB', 'read the next input', 'ورودی بعدی را بخوان'],
      ['out PORTB, r16', 'write an output', 'یک خروجی بنویس'],
      ['rcall f / ret', 'call / return', 'فراخوانی / بازگشت'],
      ['sleep', 'stop', 'توقف']
    ],
    intro: {
      en: 'AVR is the family of the Arduino Uno chip (ATmega328P). It is an 8-bit RISC chip: 32 registers, one instruction per cycle for most operations, and a separate flash memory for the program. This game simulates a useful subset with the real 16-bit opcodes and the datasheet cycle counts.',
      fa: 'AVR خانوادهٔ تراشهٔ آردوینو اونو (ATmega328P) است. یک تراشهٔ هشت‌بیتی RISC با ۳۲ ثبات، بیشتر دستورها در یک چرخه و حافظهٔ فلش جدا برای برنامه. این بازی زیرمجموعهٔ کاربردی آن را با کد ماشین ۱۶ بیتی واقعی و چرخه‌های دفترچهٔ داده شبیه‌سازی می‌کند.'
    },
    notes: [
      { en: '<b>Registers</b>: <code>r0</code>…<code>r31</code>. Only <code>r16</code>…<code>r31</code> can take an immediate (<code>ldi</code>, <code>subi</code>, <code>cpi</code>, <code>andi</code>, <code>ori</code>). Pairs: <code>X = r27:r26</code>, <code>Y = r29:r28</code>, <code>Z = r31:r30</code> (pointers). <code>mul</code> leaves its answer in <code>r1:r0</code>.',
        fa: '<b>ثبات‌ها</b>: <code>r0</code> تا <code>r31</code>. فقط <code>r16</code> تا <code>r31</code> مقدار فوری می‌گیرند (<code>ldi</code>، <code>subi</code>، <code>cpi</code>، <code>andi</code>، <code>ori</code>). جفت‌ها: <code>X = r27:r26</code>، <code>Y = r29:r28</code>، <code>Z = r31:r30</code> (اشاره‌گر). نتیجهٔ <code>mul</code> در <code>r1:r0</code> می‌ماند.' },
      { en: '<b>Input and output here</b>: <code>in r16, PINB</code> reads the next input value (an error if there is none). <code>out PORTB, r17</code> writes one output value. <code>sleep</code> stops the program. On a real chip these are the pin registers.',
        fa: '<b>ورودی و خروجی در این بازی</b>: <code>in r16, PINB</code> مقدار بعدی ورودی را می‌خواند (اگر نماند خطا می‌دهد). <code>out PORTB, r17</code> یک مقدار خروجی می‌نویسد. <code>sleep</code> برنامه را متوقف می‌کند. روی تراشهٔ واقعی این‌ها ثبات‌های پایه‌اند.' },
      { en: '<b>Memory</b>: flash holds the program and is addressed in <b>words</b> (labels are word addresses). Data SRAM starts at <code>0x0100</code>; the stack starts at the top, <code>0x08FF</code>. <code>lpm</code> reads flash through <code>Z</code> as a <b>byte</b> address, which is twice the word address.',
        fa: '<b>حافظه</b>: فلش برنامه را نگه می‌دارد و بر حسب <b>کلمه</b> آدرس‌دهی می‌شود (برچسب‌ها آدرس کلمه‌اند). SRAM داده از <code>0x0100</code> شروع می‌شود و پشته از بالا، یعنی <code>0x08FF</code>. <code>lpm</code> فلش را با <code>Z</code> به‌صورت آدرس <b>بایت</b> می‌خواند که دو برابر آدرس کلمه است.' },
      { en: '<b>Syntax</b>: <code>label: mnemonic operand, operand ; comment</code>. Numbers: <code>10</code>, <code>0x1F</code>, <code>$1F</code>, <code>0b1010</code>, <code>\'A\'</code>. Directives: <code>.equ NAME = 5</code>, <code>.db 1, 2, 3</code>, <code>.dw 1000</code>, <code>.org 32</code>. Helpers <code>lo8(x)</code> and <code>hi8(x)</code> take the low and high byte. There is no arithmetic inside operands.',
        fa: '<b>نحو</b>: <code>label: mnemonic operand, operand ; توضیح</code>. عددها: <code>10</code>، <code>0x1F</code>، <code>$1F</code>، <code>0b1010</code>، <code>\'A\'</code>. دستورهای اسمبلر: <code>.equ NAME = 5</code>، <code>.db 1, 2, 3</code>، <code>.dw 1000</code>، <code>.org 32</code>. <code>lo8(x)</code> و <code>hi8(x)</code> بایت پایین و بالا را می‌دهند. داخل عملوندها محاسبه نداریم.' },
      { en: '<b>Flags</b> in SREG: <code>C</code> carry/borrow, <code>Z</code> zero, <code>N</code> negative, <code>V</code> signed overflow, <code>S</code> = N xor V (signed less-than), <code>H</code> half-carry. A branch reads the flags left by the instruction before it. <code>mov</code>, <code>ldi</code>, <code>in</code>, <code>out</code>, <code>ld</code>, <code>st</code> never change them.',
        fa: '<b>پرچم‌ها</b> در SREG: <code>C</code> رقم نقلی/قرض، <code>Z</code> صفر، <code>N</code> منفی، <code>V</code> سرریز علامت‌دار، <code>S</code> = N xor V (کوچک‌تر بودن علامت‌دار)، <code>H</code> نقلی نیم‌بایت. پرش به پرچم دستور قبلی نگاه می‌کند. <code>mov</code>، <code>ldi</code>، <code>in</code>، <code>out</code>، <code>ld</code> و <code>st</code> پرچم را عوض نمی‌کنند.' }
    ],
    groups: [
      { title: { en: 'Moving data', fa: 'جابه‌جایی داده' }, rows: [
        ['ldi Rd, K', 'Load a constant (Rd = r16…r31)', 'بارگذاری ثابت (Rd از r16 تا r31)', '1', '—'],
        ['mov Rd, Rr', 'Copy a register', 'کپی ثبات', '1', '—'],
        ['movw Rd, Rr', 'Copy a register pair (even numbers)', 'کپی جفت‌ثبات (شمارهٔ زوج)', '1', '—'],
        ['lds Rd, addr', 'Load a byte from SRAM address', 'خواندن بایت از آدرس SRAM', '2', '—'],
        ['sts addr, Rr', 'Store a byte to SRAM address', 'نوشتن بایت در آدرس SRAM', '2', '—'],
        ['ld Rd, X / X+ / -X', 'Load through a pointer (also Y, Z); + after, - before', 'خواندن با اشاره‌گر (Y و Z هم)؛ + بعد از، - قبل از', '2', '—'],
        ['st X / X+ / -X, Rr', 'Store through a pointer (also Y, Z)', 'نوشتن با اشاره‌گر (Y و Z هم)', '2', '—'],
        ['ld Rd, Y+q / st Z+q, Rr', 'Pointer plus a fixed offset q (0–63), Y or Z only', 'اشاره‌گر به‌اضافهٔ فاصلهٔ ثابت q (۰ تا ۶۳)، فقط Y یا Z', '2', '—'],
        ['lpm Rd, Z / Z+', 'Read a byte of flash at byte address Z', 'خواندن بایت از فلش در آدرس بایت Z', '3', '—'],
        ['in Rd, PINB', 'Read the next input value', 'خواندن مقدار بعدی ورودی', '1', '—'],
        ['out PORTB, Rr', 'Write an output value', 'نوشتن یک مقدار خروجی', '1', '—'],
        ['push Rr / pop Rd', 'Put a register on the stack / take it back', 'گذاشتن ثبات روی پشته / برداشتن آن', '2', '—']
      ] },
      { title: { en: 'Arithmetic', fa: 'محاسبه' }, rows: [
        ['add Rd, Rr', 'Rd = Rd + Rr', 'جمع', '1', 'H Z C N V S'],
        ['adc Rd, Rr', 'Rd = Rd + Rr + C (multi-byte add)', 'جمع با رقم نقلی (جمع چندبایتی)', '1', 'H Z C N V S'],
        ['sub Rd, Rr', 'Rd = Rd − Rr (C = borrow)', 'تفریق (C = قرض)', '1', 'H Z C N V S'],
        ['sbc Rd, Rr', 'Rd = Rd − Rr − C (multi-byte subtract)', 'تفریق با قرض (تفریق چندبایتی)', '1', 'H Z C N V S'],
        ['subi Rd, K / sbci Rd, K', 'Subtract a constant (r16…r31)', 'تفریق ثابت (r16 تا r31)', '1', 'H Z C N V S'],
        ['inc Rd / dec Rd', 'Add or subtract 1 (C is not touched)', 'یکی اضافه یا کم می‌کند (C دست‌نخورده)', '1', 'Z N V S'],
        ['neg Rd', 'Rd = 0 − Rd (two\'s complement)', 'Rd = ۰ − Rd (متمم دو)', '1', 'H Z C N V S'],
        ['mul Rd, Rr', 'r1:r0 = Rd × Rr (unsigned 8×8 → 16 bits)', 'r1:r0 = Rd × Rr (ضرب بدون علامت ۸×۸ به ۱۶ بیت)', '2', 'Z C'],
        ['adiw Rd, K / sbiw Rd, K', '16-bit add/subtract 0–63 on r24, r26, r28, r30', 'جمع/تفریق ۱۶بیتی ۰ تا ۶۳ روی r24 و r26 و r28 و r30', '2', 'Z C N V S'],
        ['clr Rd / ser Rd', 'Rd = 0 / Rd = 255 (ser: r16…r31)', 'Rd = ۰ / Rd = ۲۵۵ (ser فقط r16 تا r31)', '1', 'clr: Z N V S']
      ] },
      { title: { en: 'Logic and shifts', fa: 'منطق و شیفت' }, rows: [
        ['and / or / eor Rd, Rr', 'Bitwise AND / OR / XOR', 'AND / OR / XOR بیتی', '1', 'Z N V S'],
        ['andi / ori Rd, K', 'AND / OR with a constant (r16…r31)', 'AND / OR با ثابت (r16 تا r31)', '1', 'Z N V S'],
        ['sbr / cbr Rd, K', 'Set / clear the bits of mask K', 'روشن / خاموش کردن بیت‌های ماسک K', '1', 'Z N V S'],
        ['com Rd', 'Flip every bit (one\'s complement)', 'وارونهٔ همهٔ بیت‌ها (متمم یک)', '1', 'Z C N V S'],
        ['tst Rd', 'Set Z and N from Rd (Rd AND Rd)', 'Z و N را از Rd می‌گذارد', '1', 'Z N V S'],
        ['lsl / lsr Rd', 'Shift left / right by 1 (×2 / ÷2), the bit that falls out goes to C', 'یک بیت به چپ / راست (×۲ / ÷۲)، بیت خارج‌شده در C', '1', 'Z C N V S'],
        ['rol / ror Rd', 'Rotate through carry (the other half of a 16-bit shift)', 'چرخش از راه رقم نقلی (نیمهٔ دیگر شیفت ۱۶بیتی)', '1', 'Z C N V S'],
        ['asr Rd', 'Shift right keeping the sign bit', 'شیفت به راست با حفظ بیت علامت', '1', 'Z C N V S'],
        ['swap Rd', 'Swap the two nibbles', 'جابه‌جایی دو نیم‌بایت', '1', '—']
      ] },
      { title: { en: 'Compare and skip', fa: 'مقایسه و جهش' }, rows: [
        ['cp Rd, Rr', 'Compute Rd − Rr, keep only the flags', 'Rd − Rr را حساب می‌کند و فقط پرچم را نگه می‌دارد', '1', 'H Z C N V S'],
        ['cpc Rd, Rr', 'Compare with carry (second byte of a 16-bit compare)', 'مقایسه با رقم نقلی (بایت دوم مقایسهٔ ۱۶بیتی)', '1', 'H Z C N V S'],
        ['cpi Rd, K', 'Compare with a constant (r16…r31)', 'مقایسه با ثابت (r16 تا r31)', '1', 'H Z C N V S'],
        ['cpse Rd, Rr', 'Skip the next instruction if Rd = Rr', 'اگر Rd = Rr دستور بعدی را رد کن', '1 / 2 / 3', '—'],
        ['sbrc Rr, b / sbrs Rr, b', 'Skip the next instruction if bit b of Rr is clear / set', 'اگر بیت b از Rr صفر / یک است دستور بعدی را رد کن', '1 / 2 / 3', '—']
      ] },
      { title: { en: 'Jumps and calls', fa: 'پرش و فراخوانی' }, rows: [
        ['rjmp label', 'Jump, ±2048 words', 'پرش، ±۲۰۴۸ کلمه', '2', '—'],
        ['jmp label', 'Jump anywhere (2 words long)', 'پرش به هر جا (دو کلمه‌ای)', '3', '—'],
        ['rcall label / call label', 'Call a subroutine: push the return address, then jump', 'فراخوانی زیربرنامه: آدرس برگشت را روی پشته می‌گذارد و می‌پرد', '3 / 4', '—'],
        ['ret / reti', 'Return: pop the address and jump to it', 'بازگشت: آدرس را از پشته برمی‌دارد و می‌پرد', '4', '—'],
        ['breq / brne', 'Branch if Z set (equal) / clear (not equal)', 'اگر Z روشن (مساوی) / خاموش (نامساوی) بپر', '1 / 2', '—'],
        ['brcs (brlo) / brcc (brsh)', 'Branch if C set (unsigned lower) / clear (same or higher)', 'اگر C روشن (کوچک‌تر، بدون علامت) / خاموش (مساوی یا بزرگ‌تر) بپر', '1 / 2', '—'],
        ['brlt / brge', 'Branch if signed less / greater-or-equal (flag S)', 'اگر کوچک‌تر / بزرگ‌تر یا مساوی (علامت‌دار) بپر (پرچم S)', '1 / 2', '—'],
        ['brmi / brpl / brvs / brvc', 'Branch on N set / clear, V set / clear', 'پرش روی N روشن / خاموش و V روشن / خاموش', '1 / 2', '—'],
        ['nop / sleep / break', 'Do nothing / stop the program / stop (debugger)', 'هیچ‌کاری / توقف برنامه / توقف (اشکال‌یاب)', '1', '—'],
        ['sec clc sez clz sen cln sev clv', 'Set or clear a single flag (also ses cls seh clh set clt)', 'روشن یا خاموش کردن یک پرچم (ses cls seh clh set clt هم)', '1', 'the flag']
      ] }
    ],
    samples: [
      { id: 'sum', title: { en: 'Sum 1 … N (a counting loop)', fa: 'جمع ۱ تا N (حلقهٔ شمارنده)' },
        why: { en: 'The loop idiom: <code>dec</code> sets Z when the counter reaches 0, and <code>brne</code> keeps looping while Z is clear.', fa: 'الگوی حلقه: <code>dec</code> وقتی شمارنده صفر شود Z را روشن می‌کند و <code>brne</code> تا وقتی Z خاموش است برمی‌گردد.' },
        input: [10], expect: { out: [55] },
        code: '        in   r16, PINB      ; r16 = N\n        clr  r17            ; sum = 0\nloop:   add  r17, r16       ; sum = sum + N\n        dec  r16            ; N = N - 1  (Z when it reaches 0)\n        brne loop           ; repeat while N is not 0\n        out  PORTB, r17\n        sleep' },
      { id: 'max', title: { en: 'Larger of two numbers (compare and branch)', fa: 'بزرگ‌تر از دو عدد (مقایسه و پرش)' },
        why: { en: '<code>cp</code> subtracts without keeping the result. <code>brsh</code> (same or higher, unsigned) then looks at C.', fa: '<code>cp</code> تفریق می‌کند ولی نتیجه را نگه نمی‌دارد. بعد <code>brsh</code> (مساوی یا بزرگ‌تر، بدون علامت) به C نگاه می‌کند.' },
        input: [7, 19], expect: { out: [19] },
        code: '        in   r16, PINB\n        in   r17, PINB\n        cp   r16, r17       ; flags from r16 - r17\n        brsh done           ; r16 >= r17 (unsigned): r16 is already the larger\n        mov  r16, r17\ndone:   out  PORTB, r16\n        sleep' },
      { id: 'add16', title: { en: '16-bit addition with carry', fa: 'جمع ۱۶ بیتی با رقم نقلی' },
        why: { en: 'An 8-bit chip adds wide numbers a byte at a time: <code>add</code> the low bytes, then <code>adc</code> the high bytes so the carry travels up. 200 + 100 = 300 = 0x012C, so the output is 44 then 1.', fa: 'تراشهٔ هشت‌بیتی عدد بزرگ را بایت‌به‌بایت جمع می‌کند: اول <code>add</code> برای بایت‌های پایین و بعد <code>adc</code> برای بایت‌های بالا تا رقم نقلی بالا برود. ۲۰۰ + ۱۰۰ = ۳۰۰ = 0x012C پس خروجی ۴۴ و بعد ۱ است.' },
        input: [], expect: { out: [44, 1] },
        code: '        ldi  r16, 200       ; A = 0x00C8: low byte r16, high byte r17\n        ldi  r17, 0\n        ldi  r18, 100       ; B = 0x0064\n        ldi  r19, 0\n        add  r16, r18       ; low bytes; the carry goes into C\n        adc  r17, r19       ; high bytes + carry\n        out  PORTB, r16     ; low byte of 300 = 44\n        out  PORTB, r17     ; high byte = 1\n        sleep' },
      { id: 'call', title: { en: 'A subroutine and a multiply', fa: 'زیربرنامه و ضرب' },
        why: { en: '<code>rcall</code> pushes the return address and <code>ret</code> pops it. <code>mul</code> gives a 16-bit answer in <code>r1:r0</code>: 20 × 20 = 400 = 0x0190, so the output is 144 then 1.', fa: '<code>rcall</code> آدرس برگشت را روی پشته می‌گذارد و <code>ret</code> برش می‌دارد. <code>mul</code> جواب ۱۶بیتی را در <code>r1:r0</code> می‌گذارد: ۲۰ × ۲۰ = ۴۰۰ = 0x0190 پس خروجی ۱۴۴ و بعد ۱ است.' },
        input: [20], expect: { out: [144, 1] },
        code: '        in   r16, PINB\n        rcall square        ; push the return address, jump\n        out  PORTB, r0      ; low byte of the product\n        out  PORTB, r1      ; high byte\n        sleep\nsquare: mul  r16, r16       ; r1:r0 = r16 * r16\n        ret                 ; pop the return address' },
      { id: 'ram', title: { en: 'An array in RAM with the X pointer', fa: 'آرایه در RAM با اشاره‌گر X' },
        why: { en: '<code>st X+</code> stores and then moves the pointer on by one. Rewind X to the start to read the three bytes back and add them: 10 + 20 + 30 = 60.', fa: '<code>st X+</code> می‌نویسد و بعد اشاره‌گر را یکی جلو می‌برد. X را به اول برمی‌گردانیم تا سه بایت را بخوانیم و جمع کنیم: ۱۰ + ۲۰ + ۳۰ = ۶۰.' },
        input: [], expect: { out: [60] },
        code: '        ldi  r26, 0         ; X = 0x0100 (start of SRAM), X is r27:r26\n        ldi  r27, 1\n        ldi  r16, 10\n        st   X+, r16        ; mem[X] = 10, then X = X + 1\n        ldi  r16, 20\n        st   X+, r16\n        ldi  r16, 30\n        st   X, r16\n        ldi  r26, 0         ; rewind X\n        ldi  r27, 1\n        clr  r17            ; sum\n        ldi  r18, 3         ; count\nagain:  ld   r16, X+\n        add  r17, r16\n        dec  r18\n        brne again\n        out  PORTB, r17\n        sleep' },
      { id: 'lpm', title: { en: 'A lookup table in flash (lpm)', fa: 'جدول در فلش (lpm)' },
        why: { en: 'Constants can live in program memory. <code>Z</code> holds a <b>byte</b> address, twice the word address, so a table placed at word 32 by <code>.org 32</code> is at <code>Z = 64</code>.', fa: 'ثابت‌ها را می‌شود در حافظهٔ برنامه گذاشت. <code>Z</code> آدرس <b>بایت</b> است، دو برابر آدرس کلمه؛ پس جدولی که با <code>.org 32</code> در کلمهٔ ۳۲ گذاشته شده در <code>Z = 64</code> است.' },
        input: [], expect: { out: [7, 9] },
        code: '.equ  TAB = 64          ; byte address = 2 x the word address (word 32)\n        ldi  r30, TAB       ; Z = r31:r30\n        ldi  r31, 0\n        lpm  r16, Z+        ; read one byte of flash, then Z = Z + 1\n        out  PORTB, r16\n        lpm  r16, Z\n        out  PORTB, r16\n        sleep\n.org  32                    ; the table starts at word 32\n        .db  7, 9' }
    ]
  };

  var ARM = {
    arch: 'arm',
    cheat: [
      ['mov r0, #5', 'r0 = 5', 'r0 = ۵'],
      ['add r0, r1, r2', 'r0 = r1 + r2', 'r0 = r1 + r2'],
      ['subs r0, r0, #1', 'r0 − 1 and set the flags', 'r0 − 1 و پرچم‌گذاری'],
      ['cmp r0, r1', 'compare (flags only)', 'مقایسه (فقط پرچم)'],
      ['bne loop', 'jump if Z is clear', 'اگر Z خاموش است بپر'],
      ['movlt r0, r1', 'only if signed less-than', 'فقط اگر کوچک‌تر (علامت‌دار)'],
      ['ldr r0, [r1], #4', 'load, then r1 += 4', 'بخوان و بعد r1 += ۴'],
      ['bl f / bx lr', 'call / return', 'فراخوانی / بازگشت'],
      ['push {r4, lr}', 'save registers', 'ذخیرهٔ ثبات‌ها'],
      ['swi 2 / swi 1 / swi 0', 'input r0 / output r0 / stop', 'ورودی r0 / خروجی r0 / توقف']
    ],
    intro: {
      en: 'ARM is the architecture inside almost every phone. This game simulates a classic 32-bit ARM subset (ARMv4, ARM state) with real 32-bit opcodes: 16 registers, and nearly every instruction can be made conditional.',
      fa: 'ARM معماری داخل تقریباً همهٔ گوشی‌هاست. این بازی زیرمجموعه‌ای از ARM کلاسیک ۳۲ بیتی (ARMv4، حالت ARM) را با کد ماشین ۳۲ بیتی واقعی شبیه‌سازی می‌کند: ۱۶ ثبات و تقریباً هر دستور را می‌شود شرطی کرد.'
    },
    notes: [
      { en: '<b>Registers</b>: <code>r0</code>…<code>r12</code> general, <code>r13 = sp</code> (stack pointer, starts at the top of the 64 KB RAM), <code>r14 = lr</code> (link register: the return address), <code>r15 = pc</code>.',
        fa: '<b>ثبات‌ها</b>: <code>r0</code> تا <code>r12</code> عمومی، <code>r13 = sp</code> (اشاره‌گر پشته، از بالای ۶۴ کیلوبایت RAM شروع می‌شود)، <code>r14 = lr</code> (ثبات پیوند: آدرس برگشت)، <code>r15 = pc</code>.' },
      { en: '<b>Input and output here</b>: <code>swi 2</code> reads the next input into <code>r0</code>; <code>swi 1</code> outputs <code>r0</code>; <code>swi 0</code> stops. (On a real ARM, SWI is a system call.)',
        fa: '<b>ورودی و خروجی در این بازی</b>: <code>swi 2</code> ورودی بعدی را در <code>r0</code> می‌خواند؛ <code>swi 1</code> مقدار <code>r0</code> را خروجی می‌دهد؛ <code>swi 0</code> متوقف می‌کند. (در ARM واقعی SWI یک فراخوان سیستمی است.)' },
      { en: '<b>Conditions</b>: add a suffix to any instruction and it runs only if the flags match: <code>eq</code> (Z), <code>ne</code>, <code>cs/hs</code> (C, unsigned ≥), <code>cc/lo</code> (unsigned <), <code>mi</code> (N), <code>pl</code>, <code>vs</code>, <code>vc</code>, <code>hi</code> (unsigned >), <code>ls</code> (unsigned ≤), <code>ge</code>, <code>lt</code>, <code>gt</code>, <code>le</code> (signed). <code>movlt r0, r1</code> is “if less than, r0 = r1” without any branch. A skipped instruction still costs one cycle.',
        fa: '<b>شرط‌ها</b>: به هر دستور پسوندی بچسبان تا فقط وقتی پرچم‌ها بخواند اجرا شود: <code>eq</code> (Z)، <code>ne</code>، <code>cs/hs</code> (C، بزرگ‌تر یا مساوی بدون علامت)، <code>cc/lo</code> (کوچک‌تر بدون علامت)، <code>mi</code> (N)، <code>pl</code>، <code>vs</code>، <code>vc</code>، <code>hi</code> (بزرگ‌تر بدون علامت)، <code>ls</code> (کوچک‌تر یا مساوی بدون علامت)، <code>ge</code>، <code>lt</code>، <code>gt</code>، <code>le</code> (علامت‌دار). <code>movlt r0, r1</code> یعنی «اگر کوچک‌تر بود r0 = r1» بدون هیچ پرشی. دستور ردشده هم یک چرخه می‌خورد.' },
      { en: '<b>Flags</b> (N Z C V) change only when the instruction has the <code>s</code> suffix (<code>subs</code>, <code>adds</code>, <code>movs</code>…); <code>cmp</code>, <code>cmn</code>, <code>tst</code>, <code>teq</code> always set them.',
        fa: '<b>پرچم‌ها</b> (N Z C V) فقط وقتی عوض می‌شوند که دستور پسوند <code>s</code> داشته باشد (<code>subs</code>، <code>adds</code>، <code>movs</code>…)؛ <code>cmp</code> و <code>cmn</code> و <code>tst</code> و <code>teq</code> همیشه پرچم می‌گذارند.' },
      { en: '<b>Operand 2</b> (the last operand of data instructions) can be <code>#constant</code> (an 8-bit value rotated by an even amount, so <code>#255</code> and <code>#0xFF00</code> work but <code>#257</code> does not), a register, a register shifted by a constant (<code>r2, lsl #2</code>), or shifted by another register (<code>r2, lsl r3</code>). Shifts: <code>lsl lsr asr ror</code>. This free shifter is why one instruction can do <code>r1 = r0 × 5</code>.',
        fa: '<b>عملوند دوم</b> (آخرین عملوند دستورهای داده) می‌تواند <code>#imm</code> باشد (مقدار ۸ بیتی که با یک عدد زوج چرخیده؛ پس <code>#255</code> و <code>#0xFF00</code> جواب می‌دهند ولی <code>#257</code> نه)، یک ثبات، ثباتِ شیفت‌خورده با ثابت (<code>r2, lsl #2</code>) یا شیفت با ثبات دیگر (<code>r2, lsl r3</code>). شیفت‌ها: <code>lsl lsr asr ror</code>. همین شیفتر رایگان است که اجازه می‌دهد یک دستور <code>r1 = r0 × 5</code> را حساب کند.' },
      { en: '<b>Memory</b> is one flat 64 KB RAM with the program at address 0; word accesses must be 4-byte aligned. Syntax: <code>label: mnemonic operands @ comment</code> (also <code>;</code> and <code>//</code>). Directives: <code>.word</code>, <code>.byte</code>, <code>.space n</code>, <code>.align</code>, <code>.equ NAME, v</code>. <code>ldr r0, =value</code> loads any 32-bit constant or label address (the assembler adds a literal pool if needed). Thumb mode and interrupts are not simulated.',
        fa: '<b>حافظه</b> یک RAM تخت ۶۴ کیلوبایتی است که برنامه از آدرس ۰ در آن می‌نشیند؛ دسترسی کلمه‌ای باید به مضرب ۴ باشد. نحو: <code>label: mnemonic operands @ توضیح</code> (<code>;</code> و <code>//</code> هم مجازند). دستورهای اسمبلر: <code>.word</code>، <code>.byte</code>، <code>.space n</code>، <code>.align</code>، <code>.equ NAME, v</code>. <code>ldr r0, =value</code> هر ثابت ۳۲ بیتی یا آدرس برچسب را می‌گیرد (اسمبلر در صورت لزوم استخر ثابت می‌سازد). حالت Thumb و وقفه شبیه‌سازی نمی‌شود.' }
    ],
    groups: [
      { title: { en: 'Data processing (all take a condition and an optional s)', fa: 'پردازش داده (همه شرط و s اختیاری می‌گیرند)' }, rows: [
        ['mov Rd, op2', 'Rd = op2', 'Rd = عملوند دوم', '1', 's: N Z C'],
        ['mvn Rd, op2', 'Rd = NOT op2', 'Rd = وارونهٔ عملوند دوم', '1', 's: N Z C'],
        ['add / adc Rd, Rn, op2', 'Rd = Rn + op2 (adc adds the carry too)', 'Rd = Rn + op2 (adc رقم نقلی را هم اضافه می‌کند)', '1', 's: N Z C V'],
        ['sub / sbc Rd, Rn, op2', 'Rd = Rn − op2 (sbc also subtracts the borrow)', 'Rd = Rn − op2 (sbc قرض را هم کم می‌کند)', '1', 's: N Z C V'],
        ['rsb / rsc Rd, Rn, op2', 'Reverse subtract: Rd = op2 − Rn', 'تفریق معکوس: Rd = op2 − Rn', '1', 's: N Z C V'],
        ['and / orr / eor Rd, Rn, op2', 'Bitwise AND / OR / XOR', 'AND / OR / XOR بیتی', '1', 's: N Z C'],
        ['bic Rd, Rn, op2', 'Bit clear: Rd = Rn AND NOT op2', 'پاک کردن بیت: Rd = Rn AND NOT op2', '1', 's: N Z C'],
        ['cmp Rn, op2', 'Rn − op2, flags only', 'Rn − op2 فقط برای پرچم', '1', 'N Z C V'],
        ['cmn Rn, op2', 'Rn + op2, flags only', 'Rn + op2 فقط برای پرچم', '1', 'N Z C V'],
        ['tst / teq Rn, op2', 'AND / XOR, flags only', 'AND / XOR فقط برای پرچم', '1', 'N Z C'],
        ['mul Rd, Rm, Rs', 'Rd = Rm × Rs (low 32 bits). Rd must differ from Rm', 'Rd = Rm × Rs (۳۲ بیت پایین). Rd باید با Rm فرق کند', '2–5', 's: N Z'],
        ['mla Rd, Rm, Rs, Rn', 'Rd = Rm × Rs + Rn', 'Rd = Rm × Rs + Rn', '3–6', 's: N Z'],
        ['nop', 'Do nothing', 'هیچ‌کاری', '1', '—']
      ] },
      { title: { en: 'Load and store', fa: 'خواندن و نوشتن حافظه' }, rows: [
        ['ldr Rd, [Rn]', 'Load a 32-bit word from the address in Rn', 'خواندن کلمهٔ ۳۲ بیتی از آدرس Rn', '3', '—'],
        ['ldr Rd, [Rn, #off]', 'Offset addressing (±4095); add ! to write the address back', 'آدرس‌دهی با فاصله (±۴۰۹۵)؛ با ! آدرس در Rn برمی‌گردد', '3', '—'],
        ['ldr Rd, [Rn], #off', 'Post-index: load, then Rn = Rn + off', 'پس‌افزایش: بخوان و بعد Rn = Rn + off', '3', '—'],
        ['ldr Rd, [Rn, Rm, lsl #2]', 'Register offset, optionally shifted (array index × 4)', 'فاصله با ثبات و شیفت اختیاری (اندیس × ۴)', '3', '—'],
        ['ldr Rd, =value', 'Load any constant or the address of a label', 'بارگذاری هر ثابت یا آدرس یک برچسب', '1 or 3', '—'],
        ['str Rd, [Rn…]', 'Store a word (same address forms)', 'نوشتن یک کلمه (همان شکل‌های آدرس)', '2', '—'],
        ['ldrb / strb', 'Load / store a single byte', 'خواندن / نوشتن یک بایت', '3 / 2', '—'],
        ['push {r4, lr} / pop {r4, lr}', 'Stack (full descending): save / restore several registers', 'پشته: ذخیره / بازیابی چند ثبات', 'n+1 / n+2', '—'],
        ['stmfd / ldmfd Rn!, {list}', 'The long names of push/pop for any base register (also ia, ib, da, db)', 'نام کامل push و pop برای هر ثبات پایه (ia و ib و da و db هم)', 'n+1 / n+2', '—']
      ] },
      { title: { en: 'Branches and system', fa: 'پرش و سیستم' }, rows: [
        ['b label', 'Branch (add a condition: beq, bne, blt …)', 'پرش (با شرط: beq و bne و blt …)', '3 (1 if skipped)', '—'],
        ['bl label', 'Branch with link: lr = return address, then jump (a call)', 'پرش با پیوند: lr = آدرس برگشت و بعد می‌پرد (فراخوانی)', '3', '—'],
        ['bx lr', 'Jump to the address in a register (a return). Odd addresses mean Thumb: error here', 'پرش به آدرس داخل ثبات (بازگشت). آدرس فرد یعنی Thumb: اینجا خطا می‌دهد', '3', '—'],
        ['swi n', 'n = 0 stop · 1 output r0 · 2 read input into r0', 'n = ۰ توقف · ۱ خروجی r0 · ۲ خواندن ورودی در r0', '3', '—']
      ] }
    ],
    samples: [
      { id: 'sum', title: { en: 'Sum 1 … N (a loop with subs)', fa: 'جمع ۱ تا N (حلقه با subs)' },
        why: { en: '<code>subs</code> subtracts <i>and</i> sets the flags, so no separate compare is needed: <code>bne</code> loops while the result was not zero.', fa: '<code>subs</code> هم تفریق می‌کند هم پرچم می‌گذارد، پس مقایسهٔ جدا لازم نیست: <code>bne</code> تا وقتی نتیجه صفر نشده برمی‌گردد.' },
        input: [10], expect: { out: [55] },
        code: '        swi  2              @ r0 = N\n        mov  r1, #0         @ sum\nloop:   add  r1, r1, r0\n        subs r0, r0, #1     @ the s suffix updates the flags\n        bne  loop\n        mov  r0, r1\n        swi  1              @ output r0\n        swi  0' },
      { id: 'max', title: { en: 'Larger of two numbers (conditional execution)', fa: 'بزرگ‌تر از دو عدد (اجرای شرطی)' },
        why: { en: 'No branch at all: <code>movlt</code> runs only when the compare said “less than”. This is how ARM code avoids small jumps.', fa: 'هیچ پرشی نداریم: <code>movlt</code> فقط وقتی اجرا می‌شود که مقایسه بگوید «کوچک‌تر». ARM با همین کار پرش‌های کوچک را حذف می‌کند.' },
        input: [7, 19], expect: { out: [19] },
        code: '        swi  2\n        mov  r1, r0\n        swi  2              @ r0 = the second number\n        cmp  r0, r1\n        movlt r0, r1        @ runs only if r0 < r1 (signed)\n        swi  1\n        swi  0' },
      { id: 'shift', title: { en: 'Multiply by 10 with the barrel shifter', fa: 'ضرب در ۱۰ با شیفتر' },
        why: { en: 'The second operand is shifted for free: <code>r0, lsl #2</code> is 4×r0, so one <code>add</code> makes 5×r0, and a shifted <code>mov</code> doubles it. 7 × 10 = 70.', fa: 'عملوند دوم رایگان شیفت می‌خورد: <code>r0, lsl #2</code> یعنی ۴×r0، پس یک <code>add</code> می‌شود ۵×r0 و یک <code>mov</code> شیفت‌دار آن را دو برابر می‌کند. ۷ × ۱۰ = ۷۰.' },
        input: [7], expect: { out: [70] },
        code: '        swi  2              @ r0 = x\n        add  r1, r0, r0, lsl #2   @ r1 = x + (x << 2) = 5x\n        mov  r0, r1, lsl #1       @ r0 = r1 << 1 = 10x\n        swi  1\n        swi  0' },
      { id: 'func', title: { en: 'A function with bl, push/pop and bx', fa: 'تابع با bl و push/pop و bx' },
        why: { en: '<code>bl</code> puts the return address in <code>lr</code>. A function that uses registers must save them with <code>push</code>, and give them back with <code>pop</code> before <code>bx lr</code>. 12² = 144.', fa: '<code>bl</code> آدرس برگشت را در <code>lr</code> می‌گذارد. تابعی که ثبات مصرف می‌کند باید با <code>push</code> آن‌ها را نگه دارد و پیش از <code>bx lr</code> با <code>pop</code> پس بدهد. ۱۲² = ۱۴۴.' },
        input: [12], expect: { out: [144] },
        code: '        swi  2\n        bl   square         @ lr = return address, jump\n        swi  1\n        swi  0\nsquare: push {r4, lr}       @ save what we are going to use\n        mov  r4, r0\n        mul  r0, r4, r0     @ Rd and Rm must differ on ARMv4\n        pop  {r4, lr}\n        bx   lr' },
      { id: 'array', title: { en: 'Sum a table in memory (post-index load)', fa: 'جمع یک جدول در حافظه (خواندن با پس‌افزایش)' },
        why: { en: '<code>ldr r0, [r1], #4</code> loads and then moves the pointer one word on, all in one instruction. <code>ldr r1, =data</code> gets the table\'s address. 5 + 10 + 15 + 20 = 50.', fa: '<code>ldr r0, [r1], #4</code> می‌خواند و بعد اشاره‌گر را یک کلمه جلو می‌برد، همه در یک دستور. <code>ldr r1, =data</code> آدرس جدول را می‌گیرد. ۵ + ۱۰ + ۱۵ + ۲۰ = ۵۰.' },
        input: [], expect: { out: [50] },
        code: '        ldr  r1, =data      @ pointer to the table\n        mov  r2, #4         @ count\n        mov  r3, #0         @ sum\nagain:  ldr  r0, [r1], #4   @ load, then r1 = r1 + 4\n        add  r3, r3, r0\n        subs r2, r2, #1\n        bne  again\n        mov  r0, r3\n        swi  1\n        swi  0\ndata:   .word 5, 10, 15, 20' }
    ]
  };

  var VM8 = {
    arch: 'vm8',
    intro: {
      en: 'VM8 is the little bytecode console of the “My Console” tab. A game is a list of 2-byte instructions with 8 registers V0…V7 and a 16×16 one-bit screen. You write the <b>games</b> in this language; the <b>interpreter</b> that runs them is the program you write for your own CPU.',
      fa: 'VM8 کنسول کوچک بایت‌کد در تب «کنسول من» است. بازی فهرستی از دستورهای دوبایتی است با ۸ ثبات V0 تا V7 و صفحهٔ ۱۶×۱۶ یک‌بیتی. <b>بازی‌ها</b> را با این زبان می‌نویسی؛ <b>مفسری</b> که آن‌ها را اجرا می‌کند همان برنامه‌ای است که برای CPU خودت می‌نویسی.'
    },
    notes: [
      { en: 'Registers are <code>v0</code>…<code>v7</code>. Constants are 0–255 (<code>0x</code> hex works); arithmetic wraps at 256, so <code>addi v0, 255</code> means “minus one”. Jump targets are labels. Write <code>label:</code> on its own line or before an instruction; comments start with <code>;</code>. A game may be at most 192 bytes (96 instructions).',
        fa: 'ثبات‌ها <code>v0</code> تا <code>v7</code> هستند. ثابت‌ها ۰ تا ۲۵۵ (هگز با <code>0x</code> هم مجاز است)؛ محاسبه در ۲۵۶ دور می‌زند، پس <code>addi v0, 255</code> یعنی «منهای یک». مقصد پرش برچسب است. <code>label:</code> را در خط جدا یا پیش از دستور بنویس؛ توضیح با <code>;</code> شروع می‌شود. اندازهٔ بازی حداکثر ۱۹۲ بایت (۹۶ دستور) است.' },
      { en: '<code>in vx</code> gives the keys of this frame: bit 0 left, bit 1 right, bit 2 up, bit 3 down, bit 4 fire (use <code>and v, 1</code>, <code>and v, 2</code> … to test one). <code>plot</code> <b>toggles</b> a pixel, so draw the same pixel twice to erase it, or <code>cls</code> every frame. Nothing shows until <code>frame</code>.',
        fa: '<code>in vx</code> کلیدهای همین فریم را می‌دهد: بیت ۰ چپ، ۱ راست، ۲ بالا، ۳ پایین، ۴ آتش (برای تست یکی از <code>and v, 1</code> و <code>and v, 2</code> … استفاده کن). <code>plot</code> پیکسل را <b>برعکس</b> می‌کند؛ پس برای پاک کردن همان را دوباره بکش یا هر فریم <code>cls</code> بزن. تا <code>frame</code> نزنی چیزی نشان داده نمی‌شود.' },
      { en: 'There are no compare instructions: to compare, subtract into a spare register (<code>mov v4, v0</code> then <code>sub v4, v7</code>) and test it with <code>jz</code> (equal) or <code>jneg</code> (the result went below zero, ≥ 128).',
        fa: 'دستور مقایسه نداریم: برای مقایسه در یک ثبات اضافه تفریق کن (<code>mov v4, v0</code> و بعد <code>sub v4, v7</code>) و با <code>jz</code> (مساوی) یا <code>jneg</code> (نتیجه منفی شد، ≥ ۱۲۸) بسنج.' }
    ],
    groups: [],   // the instruction table is built from Vm8.DOC so it can never drift from the assembler
    samples: [
      { id: 'diag', title: { en: 'Draw a diagonal line', fa: 'کشیدن یک خط مورب' },
        why: { en: 'A loop with a counter: subtract the end value (16) and stop when the difference is 0 (<code>jnz</code> keeps going while it is not).', fa: 'حلقه با شمارنده: مقدار پایان (۱۶) را کم می‌کنیم و وقتی اختلاف صفر شد می‌ایستیم (<code>jnz</code> تا وقتی صفر نیست ادامه می‌دهد).' },
        keys: [], frames: 2, expect: { pixels: 16 },
        code: '  ldi v0, 0\n  ldi v7, 16\ndraw:\n  plot v0, v0         ; pixel (v0, v0)\n  addi v0, 1\n  mov v1, v0\n  sub v1, v7          ; v1 = v0 - 16\n  jnz v1, draw        ; until v0 reaches 16\n  frame               ; show it\nend:\n  jmp end' },
      { id: 'move', title: { en: 'A dot you move with the keys', fa: 'نقطه‌ای که با کلید حرکت می‌کند' },
        why: { en: 'The standard game loop: clear, draw, show the frame, read the keys, change the position, repeat. Bit tests use <code>and</code> then <code>jz</code>.', fa: 'حلقهٔ استاندارد بازی: پاک کن، بکش، فریم را نشان بده، کلیدها را بخوان، مکان را عوض کن و تکرار کن. تست بیت با <code>and</code> و بعد <code>jz</code> انجام می‌شود.' },
        keys: [2, 2, 1, 0, 0], frames: 4, expect: { dotX: [8, 9, 10, 9] },
        code: '  ldi v0, 8           ; x\n  ldi v1, 8           ; y\nloop:\n  cls\n  plot v0, v1\n  frame\n  in v2               ; keys of this frame\n  mov v3, v2\n  and v3, 1           ; left?\n  jz v3, noleft\n  addi v0, 255        ; x = x - 1\nnoleft:\n  mov v3, v2\n  and v3, 2           ; right?\n  jz v3, noright\n  addi v0, 1          ; x = x + 1\nnoright:\n  jmp loop' },
      { id: 'beep', title: { en: 'A beep on the fire key', fa: 'بوق با کلید آتش' },
        why: { en: '<code>beep vx</code> asks for note <code>vx</code> during the NEXT frame (0 is silence). Note 24 is 220 Hz.', fa: '<code>beep vx</code> نت <code>vx</code> را برای فریم بعدی می‌خواهد (۰ یعنی سکوت). نت ۲۴ برابر ۲۲۰ هرتز است.' },
        keys: [0, 16, 0, 16, 0], frames: 4, expect: { tones: [0, 24, 0, 24] },
        code: 'loop:\n  in v0\n  and v0, 16          ; the fire key\n  jz v0, quiet\n  ldi v1, 24          ; note 24\n  beep v1\nquiet:\n  frame\n  jmp loop' }
    ]
  };

  var MINI = {
    arch: 'mini',
    intro: {
      en: 'Mini is a tiny C-like language that the game compiles into assembly for <b>your own</b> CPU (choose it in Contest and My Console). It is for writing programs faster, and for seeing what a compiler costs you.',
      fa: 'Mini یک زبان کوچک شبیه C است که بازی آن را به اسمبلیِ <b>CPU خودت</b> ترجمه می‌کند (در تب مسابقه و کنسول انتخابش کن). برای نوشتن سریع‌تر برنامه است و برای دیدن این‌که یک کامپایلر چقدر خرج دارد.'
    },
    notes: [
      { en: '<b>Statements</b> end with <code>;</code>: <code>x = expr;</code> · <code>out(expr);</code> · <code>x = in();</code> · <code>mem[i] = expr;</code> · <code>if (cond) { … } else { … }</code> · <code>while (cond) { … }</code>. Variables need no declaration and live in registers; the rest are temporaries. Comments: <code>// …</code>.',
        fa: '<b>دستورها</b> با <code>;</code> تمام می‌شوند: <code>x = expr;</code> · <code>out(expr);</code> · <code>x = in();</code> · <code>mem[i] = expr;</code> · <code>if (cond) { … } else { … }</code> · <code>while (cond) { … }</code>. متغیر نیاز به تعریف ندارد و در ثبات می‌نشیند؛ بقیهٔ ثبات‌ها موقتی‌اند. توضیح: <code>// …</code>.' },
      { en: '<b>Expressions</b>: <code>+ - & | ^</code>, constant shifts <code>x &lt;&lt; 3</code> and <code>x &gt;&gt; 1</code>, parentheses, numbers (<code>10</code>, <code>0xFF</code>), and <code>mem[i]</code> to read RAM. There is no multiply or divide: build them from loops or shifts. <b>Conditions</b>: <code>== != &lt; &lt;= &gt; &gt;=</code> (unsigned), <code>!</code>, <code>&amp;&amp;</code>, <code>||</code> (short-circuit), or just a value (0 is false).',
        fa: '<b>عبارت‌ها</b>: <code>+ - & | ^</code>، شیفت با ثابت <code>x &lt;&lt; 3</code> و <code>x &gt;&gt; 1</code>، پرانتز، عدد (<code>10</code>، <code>0xFF</code>) و <code>mem[i]</code> برای خواندن RAM. ضرب و تقسیم نداریم: از حلقه یا شیفت بساز. <b>شرط‌ها</b>: <code>== != &lt; &lt;= &gt; &gt;=</code> (بدون علامت)، <code>!</code>، <code>&amp;&amp;</code>، <code>||</code> (کوتاه‌مدار) یا فقط یک مقدار (۰ یعنی نادرست).' },
      { en: 'If your CPU lacks an instruction the compiler needs (for example <code>mem[…]</code> needs LDX/STX), it tells you exactly which one, so you can add it in the Design tab.',
        fa: 'اگر CPU تو دستوری را که کامپایلر لازم دارد ندارد (مثلاً <code>mem[…]</code> به LDX و STX نیاز دارد)، دقیقاً می‌گوید کدام است تا در تب طراحی اضافه‌اش کنی.' }
    ],
    groups: [],
    samples: [
      { id: 'sum', title: { en: 'Sum 1 … N', fa: 'جمع ۱ تا N' },
        why: { en: 'The same loop as the assembly samples, in four lines.', fa: 'همان حلقهٔ نمونه‌های اسمبلی، در چهار خط.' },
        input: [10], expect: { out: [55] },
        code: 'n = in();\ns = 0;\nwhile (n != 0) { s = s + n; n = n - 1; }\nout(s);' },
      { id: 'gcd', title: { en: 'Greatest common divisor (Euclid by subtraction)', fa: 'بزرگ‌ترین مقسوم‌علیه مشترک (اقلیدس با تفریق)' },
        why: { en: 'Keep subtracting the smaller from the larger until the two are equal. gcd(48, 18) = 6.', fa: 'کوچک‌تر را از بزرگ‌تر کم می‌کنیم تا دو عدد برابر شوند. ب.م.م (۴۸ و ۱۸) = ۶.' },
        input: [48, 18], expect: { out: [6] },
        code: 'a = in();\nb = in();\nwhile (a != b) {\n  if (a > b) { a = a - b; } else { b = b - a; }\n}\nout(a);' },
      { id: 'array', title: { en: 'An array with mem[ ]', fa: 'آرایه با mem[ ]' },
        why: { en: '<code>mem[i]</code> is RAM indexed by a variable. Read four numbers into memory, then add them up: 3 + 4 + 5 + 6 = 18.', fa: '<code>mem[i]</code> همان RAM با اندیس متغیر است. چهار عدد را در حافظه می‌خوانیم و بعد جمع می‌زنیم: ۳ + ۴ + ۵ + ۶ = ۱۸.' },
        input: [3, 4, 5, 6], expect: { out: [18] },
        code: 'i = 0;\nwhile (i < 4) { mem[i] = in(); i = i + 1; }\ns = 0;\ni = 0;\nwhile (i < 4) { s = s + mem[i]; i = i + 1; }\nout(s);' }
    ]
  };

  var CAVR = {
    arch: 'cavr',
    intro: {
      en: 'The AVR / ARM lab can compile <b>C</b> for the AVR <b>and the ARM</b>: choose <i>Language → C</i> next to the chip. The same C file runs on both, so you can compare the two chips with one program. Press <i>Assemble</i> and the game shows the assembly your C turned into, with your C lines as comments, so you see what each line costs. It is a small subset of C on purpose.',
      fa: 'آزمایشگاه AVR / ARM می‌تواند <b>C</b> را برای AVR <b>و ARM</b> کامپایل کند: کنار تراشه «زبان ← C» را انتخاب کن. همان فایل C روی هر دو تراشه اجرا می‌شود، پس با یک برنامه دو تراشه را مقایسه می‌کنی. «اسمبل» را بزن تا بازی اسمبلی ساخته‌شده از C تو را نشان دهد، با خط‌های C به‌صورت توضیح، تا ببینی هر خط چقدر هزینه دارد. عمداً زیرمجموعهٔ کوچکی از C است.'
    },
    notes: [
      { en: '<b>What you can write</b>: <code>uint8_t</code> (also <code>unsigned char</code>, <code>byte</code>) variables and arrays <code>uint8_t a[8] = {1,2,3};</code> · <code>if/else</code>, <code>while</code>, <code>do/while</code>, <code>for</code>, <code>break</code>, <code>continue</code>, <code>return</code> · <code>= += -= *= /= %= &amp;= |= ^= &lt;&lt;= &gt;&gt;=</code>, <code>x++</code>, <code>x--</code> · <code>+ - * / % &amp; | ^ ~ ! &lt;&lt; &gt;&gt; == != &lt; &lt;= &gt; &gt;= &amp;&amp; || ?:</code> with the real C precedence · functions with parameters · <code>#define NAME 10</code>, <code>#include</code> (ignored), <code>0x1F</code>, <code>0b101</code>, <code>\'A\'</code>.',
        fa: '<b>چه می‌شود نوشت</b>: متغیر و آرایهٔ <code>uint8_t</code> (و <code>unsigned char</code> و <code>byte</code>)، مثل <code>uint8_t a[8] = {1,2,3};</code> · ‏<code>if/else</code>، <code>while</code>، <code>do/while</code>، <code>for</code>، <code>break</code>، <code>continue</code>، <code>return</code> · ‏<code>= += -= *= /= %= &amp;= |= ^= &lt;&lt;= &gt;&gt;=</code>، <code>x++</code>، <code>x--</code> · ‏<code>+ - * / % &amp; | ^ ~ ! &lt;&lt; &gt;&gt; == != &lt; &lt;= &gt; &gt;= &amp;&amp; || ?:</code> با اولویت واقعی C · تابع با پارامتر · ‏<code>#define NAME 10</code>، <code>#include</code> (نادیده)، <code>0x1F</code>، <code>0b101</code>، <code>\'A\'</code>.' },
      { en: '<b>The chip</b>: <code>PINB</code> reads the next input, <code>PORTB = x;</code> writes an output, <code>DDRB</code> exists, and <code>MEM[i]</code> is the data area at 0x0100 that the machine tasks fill (for example task 6).',
        fa: '<b>تراشه</b>: ‏<code>PINB</code> ورودی بعدی را می‌خواند، <code>PORTB = x;</code> خروجی می‌نویسد، <code>DDRB</code> هم هست و <code>MEM[i]</code> ناحیهٔ داده در 0x0100 است که مأموریت‌ها پر می‌کنند (مثلاً مأموریت ۶).' },
      { en: '<b>Different from real C</b> (this matters): every value is <b>8-bit and wraps at 256</b>, with no promotion to <code>int</code>, so <code>200 + 100</code> is 44 and <code>(a + b) &gt; 250</code> compares 44, not 300. A shift by 8 or more gives 0. Dividing by zero gives quotient 255 and remainder = the dividend. Globals start at 0, but <b>local variables are not cleared</b>. There are no pointers, no <code>int</code> (except <code>int main()</code>), no <code>char</code>, no strings.',
        fa: '<b>تفاوت با C واقعی</b> (مهم است): هر مقدار <b>۸ بیتی است و در ۲۵۶ دور می‌زند</b> و ارتقا به <code>int</code> نداریم؛ پس <code>200 + 100</code> می‌شود ۴۴ و <code>(a + b) &gt; 250</code> عدد ۴۴ را مقایسه می‌کند، نه ۳۰۰. شیفت ۸ یا بیشتر ۰ می‌دهد. تقسیم بر صفر خارج‌قسمت ۲۵۵ و باقی‌مانده برابر مقسوم می‌دهد. متغیرهای سراسری از ۰ شروع می‌شوند ولی <b>متغیرهای محلی پاک نمی‌شوند</b>. اشاره‌گر، <code>int</code> (جز <code>int main()</code>)، <code>char</code> و رشته نداریم.' },
      { en: '<b>On the ARM</b>: <code>PINB</code> is <code>swi 2</code> and <code>PORTB = x</code> is <code>swi 1</code>; writes to <code>DDRB</code> are ignored, and <code>PORTB</code>/<code>DDRB</code> cannot be read back (use a variable). Values stay 8-bit: after every add, subtract, multiply or left shift the compiler inserts <code>and r0, r0, #255</code>, which is why the ARM version is longer than the assembly you would write.',
        fa: '<b>روی ARM</b>: ‏<code>PINB</code> همان <code>swi 2</code> و <code>PORTB = x</code> همان <code>swi 1</code> است؛ نوشتن در <code>DDRB</code> نادیده گرفته می‌شود و <code>PORTB</code> و <code>DDRB</code> خواندنی نیستند (متغیر بگذار). مقدارها ۸ بیتی می‌مانند: بعد از هر جمع، تفریق، ضرب یا شیفت چپ کامپایلر <code>and r0, r0, #255</code> می‌گذارد؛ برای همین نسخهٔ ARM از اسمبلی دست‌نویس بلندتر است.' },
      { en: '<b>No recursion</b>: every variable has a fixed place (on the AVR the eight busiest live in r16–r23, on the ARM the seven busiest in r4–r10, the rest in RAM), so there are no stack frames and a function cannot call itself. That also makes the code fast. Compare your cycles with the reference: that gap is what a compiler costs.',
        fa: '<b>بدون بازگشتی</b>: هر متغیر جای ثابت دارد (در AVR هشت متغیر پرکاربرد در r16 تا r23، در ARM هفت متغیر پرکاربرد در r4 تا r10 و بقیه در RAM)، پس قاب پشته نداریم و تابع نمی‌تواند خودش را صدا بزند. همین کد را سریع هم می‌کند. چرخه‌هایت را با مرجع مقایسه کن: این فاصله بهای کامپایلر است.' }
    ],
    groups: [],
    samples: [
      { id: 'sum', title: { en: 'Sum 1 … N', fa: 'جمع ۱ تا N' },
        why: { en: 'Machine task 1 in C. Press Run, then open the generated assembly and look for the <code>add</code>.', fa: 'مأموریت ۱ ماشین‌ها با C. اجرا کن و بعد اسمبلی ساخته‌شده را باز کن و دنبال <code>add</code> بگرد.' },
        input: [10], expect: { out: [55] },
        code: 'void main() {\n  uint8_t n = PINB;\n  uint8_t sum = 0;\n  while (n) {\n    sum += n;\n    n--;\n  }\n  PORTB = sum;\n}' },
      { id: 'func', title: { en: 'Functions: sum of squares', fa: 'تابع: جمع مربع‌ها' },
        why: { en: 'Arguments go into the function\'s own variables, the result comes back in r24. 1² + 2² + … + 6² = 91.', fa: 'آرگومان‌ها در متغیرهای خود تابع می‌روند و نتیجه در r24 برمی‌گردد. ۱² + ۲² + … + ۶² = ۹۱.' },
        input: [6], expect: { out: [91] },
        code: 'uint8_t square(uint8_t x) {\n  return x * x;\n}\n\nuint8_t sumsq(uint8_t n) {\n  uint8_t s = 0;\n  uint8_t i;\n  for (i = 1; i <= n; i++) s += square(i);\n  return s;\n}\n\nvoid main() {\n  PORTB = sumsq(PINB);\n}' },
      { id: 'sort', title: { en: 'Arrays: sort four numbers', fa: 'آرایه: مرتب‌کردن چهار عدد' },
        why: { en: 'Bubble sort. The array lives in RAM, so every <code>v[j]</code> turns into a pointer calculation: see how much longer the assembly is.', fa: 'مرتب‌سازی حبابی. آرایه در RAM است و هر <code>v[j]</code> به محاسبهٔ اشاره‌گر تبدیل می‌شود: ببین اسمبلی چقدر بلندتر می‌شود.' },
        input: [9, 3, 7, 1], expect: { out: [1, 3, 7, 9] },
        code: 'void main() {\n  uint8_t v[4];\n  uint8_t i, j, t;\n  for (i = 0; i < 4; i++) v[i] = PINB;\n  for (i = 0; i < 3; i++)\n    for (j = 0; j < 3 - i; j++)\n      if (v[j] > v[j + 1]) {\n        t = v[j];\n        v[j] = v[j + 1];\n        v[j + 1] = t;\n      }\n  for (i = 0; i < 4; i++) PORTB = v[i];\n}' },
      { id: 'wrap', title: { en: 'Eight bits: where C on the AVR differs from C on a PC', fa: 'هشت بیت: جایی که C روی AVR با C روی کامپیوتر فرق دارد' },
        why: { en: 'Prints 44, 28, 4, 0, 128. On a PC the fourth line would print 1, because there <code>a + b</code> is promoted to a bigger <code>int</code> (300) before the comparison.', fa: 'چاپ می‌کند ۴۴، ۲۸، ۴، ۰، ۱۲۸. روی کامپیوتر خط چهارم ۱ چاپ می‌کرد، چون آنجا <code>a + b</code> پیش از مقایسه به <code>int</code> بزرگ‌تر (۳۰۰) ارتقا می‌یابد.' },
        input: [], expect: { out: [44, 28, 4, 0, 128] },
        code: 'void main() {\n  uint8_t a = 200, b = 100;\n  PORTB = a + b;          // 300 wraps to 44\n  PORTB = a / 7;          // 28\n  PORTB = a % 7;          // 4\n  PORTB = (a + b) > 250;  // compares 44: gives 0\n  PORTB = 1 << 7;         // 128\n}' }
    ]
  };

  var PYS = {
    arch: 'py',
    intro: {
      en: 'The AVR / ARM lab can compile a small <b>Python</b> for the AVR <b>and the ARM</b>: choose <i>Language → Python</i> next to the chip. It is the same idea as C: your program is turned into assembly before it runs, and the game shows you that assembly, so you can see what one Python line costs. The same file runs on both chips.',
      fa: 'آزمایشگاه AVR / ARM می‌تواند یک <b>پایتون</b> کوچک را برای AVR <b>و ARM</b> کامپایل کند: کنار تراشه «زبان ← پایتون» را انتخاب کن. ایده مثل C است: برنامه‌ات پیش از اجرا به اسمبلی تبدیل می‌شود و بازی همان اسمبلی را نشان می‌دهد، پس می‌بینی هر خط پایتون چه هزینه‌ای دارد. همان فایل روی هر دو تراشه اجرا می‌شود.'
    },
    notes: [
      { en: '<b>What you can write</b>: assignments <code>x = 5</code>, <code>a[i] = v</code>, <code>x, y = y, x</code> and <code>+= -= *= //= %= &amp;= |= ^= &lt;&lt;= &gt;&gt;=</code> · <code>if / elif / else</code>, <code>while</code>, <code>for i in range(...)</code> (1, 2 or 3 arguments), <code>break</code>, <code>continue</code>, <code>pass</code> · functions <code>def f(a, b):</code> with <code>return</code> and <code>global x</code> · lists with a fixed size: <code>a = [1, 2, 3]</code> or <code>a = [0] * 8</code>, <code>a[i]</code>, <code>len(a)</code> · <code>+ - * // % &amp; | ^ ~ &lt;&lt; &gt;&gt;</code>, comparisons (also chained: <code>0 &lt; x &lt; 9</code>), <code>and or not</code>, <code>a if c else b</code>, <code>min(a, b)</code>, <code>max(a, b)</code>. Indent with 4 spaces (no tabs).',
        fa: '<b>چه می‌شود نوشت</b>: انتساب <code>x = 5</code> و <code>a[i] = v</code> و <code>x, y = y, x</code> و <code>+= -= *= //= %= &amp;= |= ^= &lt;&lt;= &gt;&gt;=</code> · ‏<code>if / elif / else</code>، <code>while</code>، <code>for i in range(...)</code> (یک تا سه آرگومان)، <code>break</code>، <code>continue</code>، <code>pass</code> · تابع <code>def f(a, b):</code> با <code>return</code> و <code>global x</code> · فهرست با اندازهٔ ثابت: <code>a = [1, 2, 3]</code> یا <code>a = [0] * 8</code>، <code>a[i]</code>، <code>len(a)</code> · ‏<code>+ - * // % &amp; | ^ ~ &lt;&lt; &gt;&gt;</code>، مقایسه‌ها (حتی زنجیره‌ای: <code>0 &lt; x &lt; 9</code>)، <code>and or not</code>، <code>a if c else b</code>، <code>min(a, b)</code> و <code>max(a, b)</code>. تورفتگی را با ۴ فاصله بزن (نه Tab).' },
      { en: '<b>The chip</b>: <code>read()</code> gets the next input, <code>write(x)</code> (or <code>print(x)</code>) sends an output; <code>PINB</code> and <code>PORTB = x</code> work too. <code>MEM[i]</code> is the data area that the machine tasks fill (for example task 6).',
        fa: '<b>تراشه</b>: ‏<code>read()</code> ورودی بعدی را می‌گیرد، <code>write(x)</code> (یا <code>print(x)</code>) خروجی می‌فرستد؛ <code>PINB</code> و <code>PORTB = x</code> هم کار می‌کنند. <code>MEM[i]</code> ناحیهٔ داده‌ای است که مأموریت‌های ماشین‌ها پر می‌کنند (مثلاً مأموریت ۶).' },
      { en: '<b>Different from real Python</b> (this matters): every value is an <b>8-bit number and wraps at 256</b>, so <code>200 + 100</code> is 44 and <code>-1</code> is 255. There are no floats (<code>/</code> is refused: use <code>//</code>), strings, tuples as values, dicts, classes or imports. <code>and</code> / <code>or</code> give 0 or 1, not one of the two operands. <code>x // 0</code> gives 255 instead of an error. A list has a fixed size. A function cannot call itself.',
        fa: '<b>تفاوت با پایتون واقعی</b> (مهم است): هر مقدار یک <b>عدد ۸ بیتی است و در ۲۵۶ دور می‌زند</b>؛ پس <code>200 + 100</code> می‌شود ۴۴ و <code>-1</code> می‌شود ۲۵۵. اعشار نداریم (<code>/</code> رد می‌شود: از <code>//</code> استفاده کن)، و رشته، چندتایی به‌عنوان مقدار، dict، کلاس و import هم نداریم. <code>and</code> و <code>or</code> عدد ۰ یا ۱ می‌دهند، نه یکی از دو طرف. <code>x // 0</code> به‌جای خطا ۲۵۵ می‌دهد. فهرست اندازهٔ ثابت دارد. تابع نمی‌تواند خودش را صدا بزند.' },
      { en: '<b>Variables</b>: a name springs into existence at its first assignment. Inside a function it is <i>local</i> unless you write <code>global name</code>. A name assigned once to a plain number (<code>N = 8</code>) is a constant: it costs nothing and can size a list (<code>[0] * N</code>). The end of <code>range()</code> is worked out once, before the loop; do not assign the loop variable inside the loop.',
        fa: '<b>متغیرها</b>: هر نام در اولین انتسابش به وجود می‌آید. داخل تابع <i>محلی</i> است مگر اینکه <code>global name</code> بنویسی. نامی که فقط یک‌بار عدد ساده گرفته (<code>N = 8</code>) ثابت است: خرجی ندارد و می‌تواند اندازهٔ فهرست باشد (<code>[0] * N</code>). پایان <code>range()</code> یک‌بار پیش از حلقه حساب می‌شود؛ متغیر حلقه را داخل حلقه تغییر نده.' },
      { en: '<b>This is not MicroPython</b>: it has the same look, but programs written for a real board (<code>from machine import Pin</code>, <code>time.sleep()</code>, strings, floats) need changes here. Think of it as a first step: the thinking (loops, lists, functions) carries over, the board library does not.',
        fa: '<b>این MicroPython نیست</b>: ظاهرش شبیه است، ولی برنامه‌ای که برای یک برد واقعی نوشته شده (<code>from machine import Pin</code>، <code>time.sleep()</code>، رشته، اعشار) اینجا باید عوض شود. آن را قدم اول بدان: طرز فکر (حلقه، فهرست، تابع) منتقل می‌شود، کتابخانهٔ برد نه.' }
    ],
    groups: [],
    samples: [
      { id: 'sum', title: { en: 'Sum 1 … N', fa: 'جمع ۱ تا N' },
        why: { en: 'Machine task 1 in Python. Press Run, then open the generated assembly in the AVR / ARM lab and compare it with the C version.', fa: 'مأموریت ۱ ماشین‌ها با پایتون. اجرا کن و بعد در آزمایشگاه AVR / ARM اسمبلی ساخته‌شده را با نسخهٔ C مقایسه کن.' },
        input: [10], expect: { out: [55] },
        code: 'n = read()\ntotal = 0\nwhile n:\n    total += n\n    n -= 1\nwrite(total)' },
      { id: 'func', title: { en: 'Functions: sum of squares', fa: 'تابع: جمع مربع‌ها' },
        why: { en: 'Arguments go into the function\'s own variables and the result comes back. 1² + 2² + … + 6² = 91.', fa: 'آرگومان‌ها در متغیرهای خود تابع می‌روند و نتیجه برمی‌گردد. ۱² + ۲² + … + ۶² = ۹۱.' },
        input: [6], expect: { out: [91] },
        code: 'def square(x):\n    return x * x\n\ndef sumsq(n):\n    s = 0\n    for i in range(1, n + 1):\n        s += square(i)\n    return s\n\nwrite(sumsq(read()))' },
      { id: 'sort', title: { en: 'Lists: sort four numbers', fa: 'فهرست: مرتب‌کردن چهار عدد' },
        why: { en: 'Bubble sort with the Python swap <code>a, b = b, a</code>. The list lives in RAM, so every <code>v[j]</code> becomes a pointer calculation: see how much longer the assembly is.', fa: 'مرتب‌سازی حبابی با تعویض پایتونی <code>a, b = b, a</code>. فهرست در RAM است و هر <code>v[j]</code> به محاسبهٔ اشاره‌گر تبدیل می‌شود: ببین اسمبلی چقدر بلندتر است.' },
        input: [9, 3, 7, 1], expect: { out: [1, 3, 7, 9] },
        code: 'v = [0] * 4\nfor i in range(4):\n    v[i] = read()\nfor i in range(3):\n    for j in range(3 - i):\n        if v[j] > v[j + 1]:\n            v[j], v[j + 1] = v[j + 1], v[j]\nfor i in range(4):\n    write(v[i])' },
      { id: 'wrap', title: { en: 'Eight bits: where this Python differs from Python on a PC', fa: 'هشت بیت: جایی که این پایتون با پایتون کامپیوتر فرق دارد' },
        why: { en: 'Prints 44, 28, 4, 0, 128. On a PC the fourth line would print <code>True</code>, because there <code>200 + 100</code> is 300 and 300 &gt; 250.', fa: 'چاپ می‌کند ۴۴، ۲۸، ۴، ۰، ۱۲۸. روی کامپیوتر خط چهارم <code>True</code> چاپ می‌کرد، چون آنجا <code>200 + 100</code> برابر ۳۰۰ است و ۳۰۰ &gt; ۲۵۰.' },
        input: [], expect: { out: [44, 28, 4, 0, 128] },
        code: 'a = 200\nb = 100\nwrite(a + b)           # 300 wraps to 44\nwrite(a // 7)           # 28\nwrite(a % 7)            # 4\nwrite((a + b) > 250)    # compares 44: gives 0\nwrite(1 << 7)           # 128' }
    ]
  };
  var SECTIONS = { avr: AVR, cavr: CAVR, py: PYS, arm: ARM, vm8: VM8, mini: MINI };
  return { SECTIONS: SECTIONS, ORDER: ['avr', 'cavr', 'py', 'arm', 'vm8', 'mini'] };
});
