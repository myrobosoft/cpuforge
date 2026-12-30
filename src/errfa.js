/*
 * errfa.js — Persian text for the assembler, PLC and CHIP-8 messages (they are written in English
 * next to the rules that raise them). Pure: no DOM. An unknown message is returned as null.
 */
(function (root) {
  'use strict';
  var T = [
    [/^Unknown instruction "(.+)"$/, 'دستور «{1}» ناشناخته است'],
    [/^Unknown instruction (0x\w+) at (\w+)$/, 'دستور ناشناختهٔ {1} در نشانی {2}'],
    [/^Unknown instruction (\S+)$/, 'دستور «{1}» ناشناخته است'],
    [/^Unsupported instruction (0x\w+) at (?:word )?(\w+)$/, 'دستور {1} در نشانی {2} پشتیبانی نمی‌شود'],
    [/^Unsupported load\/store form (0x\w+) at word (\w+)$/, 'این شکلِ خواندن/نوشتن حافظه ({1}، نشانی {2}) پشتیبانی نمی‌شود'],
    [/^Cannot understand the value "(.*)"$/, 'مقدار «{1}» را نمی‌فهمم'],
    [/^Unknown value "(.*)"$/, 'مقدار «{1}» ناشناخته است'],
    [/^Duplicate label (.+)$/, 'برچسب «{1}» دو بار تعریف شده است'],
    [/^Unknown label or name "(.+)"$/, 'برچسب یا نام «{1}» تعریف نشده است'],
    [/^Expected a register (r0-r\d+), got "(.*)"$/, 'اینجا باید رجیستر ({1}) باشد، نه «{2}»'],
    [/^Expected a register or #constant, got "(.*)"$/, 'اینجا باید رجیستر یا عدد ثابت (#) باشد، نه «{1}»'],
    [/^Expected a register Vx$/, 'اینجا باید رجیستر Vx باشد'],
    [/^(\w+) needs r16-r31 \(got (r\d+)\)$/, 'دستور {1} فقط با r16 تا r31 کار می‌کند (نه {2})'],
    [/^Constant (-?\d+) does not fit in 8 bits$/, 'عدد {1} در ۸ بیت جا نمی‌شود'],
    [/^Branch target is too far.*$/, 'مقصد پرش خیلی دور است'],
    [/^Branch target too far$/, 'مقصد پرش خیلی دور است'],
    [/^Branch target is not word aligned$/, 'مقصد پرش روی مرز کلمه نیست'],
    [/^MOVW needs even registers$/, 'دستور MOVW رجیستر زوج می‌خواهد'],
    [/^(\w+) works on r24, r26, r28 or r30$/, 'دستور {1} فقط با r24، r26، r28 یا r30 کار می‌کند'],
    [/^Constant must be 0-63$/, 'عدد باید بین ۰ و ۶۳ باشد'],
    [/^Displacement must be 0-63$/, 'فاصله باید بین ۰ و ۶۳ باشد'],
    [/^LPM supports Z and Z\+$/, 'دستور LPM فقط Z و Z+ را می‌پذیرد'],
    [/^Unknown addressing mode "(.+?)".*$/, 'شیوهٔ نشانی‌دهی «{1}» ناشناخته است (X، X+، -X، Y، Z یا Y+q)'],
    [/^drove out of the ring$/, 'از رینگ بیرون رفت'],
    [/^hit an obstacle$/, 'به مانع خورد'],
    [/^over the speed limit \((.+) mm\/tick, limit (.+)\)$/, 'از حد سرعت گذشت ({1}، حد {2})'],
    [/^the block is over the edge$/, 'مکعب از لبه بیرون افتاد'],
    [/^turned too sharply: the cup spilled.*$/, 'خیلی تند پیچید و لیوان ریخت'],
    [/^overshot the finish bar$/, 'از نوار پایان رد شد'],
    [/^left the track$/, 'از مسیر بیرون رفت'],
    [/^stopped before the finish$/, 'قبل از پایان ایستاد'],
    [/^too slow \/ never finished$/, 'خیلی کند بود و به پایان نرسید'],
    [/^IN PINB: there is no more input$/, 'IN PINB: ورودی دیگری نمانده است'],
    [/^Program counter left the program.*$/, 'اجرا از انتهای برنامه بیرون رفت (SLEEP یا RET جا نیفتاده؟)'],
    [/^Missing operand$/, 'یک عملوند کم است'],
    [/^Bad operand$/, 'عملوند نادرست است'],
    [/^The constant (-?\d+) cannot be encoded.*$/, 'عدد {1} در یک دستور ARM جا نمی‌شود؛ از LDR Rx, ={1} استفاده کن'],
    [/^Unknown shift "(.+)"$/, 'شیفت «{1}» ناشناخته است'],
    [/^(\w+) amount must be (\d+)-(\d+)$/, 'مقدار {1} باید بین {2} و {3} باشد'],
    [/^(\w+) needs a destination and a source$/, 'دستور {1} مقصد و مبدأ می‌خواهد'],
    [/^Use LDR Rx, =value for literal loads$/, 'برای بارگذاری عدد ثابت بنویس LDR Rx, =عدد'],
    [/^(\w+) needs operands$/, 'دستور {1} عملوند می‌خواهد'],
    [/^MUL: Rd and Rm must be different.*$/, 'در MUL رجیستر مقصد و اولین عملوند باید فرق داشته باشند'],
    [/^Expected a register list.*$/, 'اینجا فهرست رجیستر لازم است، مثل {R4, R5, LR}'],
    [/^The register list is empty$/, 'فهرست رجیستر خالی است'],
    [/^LDR Rx, =value only works for loads$/, 'شکل ‎=عدد فقط با LDR کار می‌کند'],
    [/^Literal pool is too far away$/, 'جدول عددهای ثابت خیلی دور است'],
    [/^Expected an address like.*$/, 'اینجا نشانی لازم است، مثل ‎[R1] یا ‎[R1, #4]'],
    [/^Offset must be within.*$/, 'فاصله باید بین ۴۰۹۵- و ۴۰۹۵ باشد'],
    [/^BX to an odd address.*$/, 'پرش BX به نشانی فرد (حالت Thumb) پشتیبانی نمی‌شود'],
    [/^Memory (read|write) outside 0\.\.0xFFFF at (\w+)$/, 'دسترسی بیرون از حافظه در نشانی {2}'],
    [/^SWI 2: there is no more input$/, 'ورودی دیگری نمانده است (SWI 2)'],
    [/^Unknown SWI (\d+).*$/, 'SWI {1} وجود ندارد (۰ توقف، ۱ خروجی، ۲ ورودی)'],
    // PLC: ladder and structured text
    [/^the expression ends too early$/, 'عبارت ناتمام است'],
    [/^the expression is unfinished$/, 'عبارت ناتمام است'],
    [/^missing \)$/, 'یک پرانتز ) کم است'],
    [/^"(.+)" is not a contact.*$/, '«{1}» کنتاکت نیست (I0، Q0، M0، T0، C0 و ! & |)'],
    [/^(\w+) does not exist \((.+)\)$/, '{1} وجود ندارد ({2})'],
    [/^(\w+) does not exist$/, '{1} وجود ندارد'],
    [/^unexpected character "(.+)"$/, 'نویسهٔ «{1}» اینجا معنی ندارد'],
    [/^unexpected "(.+)" in an expression$/, '«{1}» در این عبارت جا ندارد'],
    [/^unexpected "(.+)"$/, '«{1}» اینجا جا ندارد'],
    [/^"(.+)" is not a bit$/, '«{1}» یک بیت نیست'],
    [/^(I\d+) is an input: .*$/, '{1} ورودی است و نمی‌شود در آن نوشت'],
    [/^(\w+) cannot be a coil here.*$/, '{1} نمی‌تواند خروجیِ این خط باشد (Q یا M بگذار)'],
    [/^double coil: (\w+) is already driven by line (\d+).*$/, '{1} قبلاً در خط {2} مقدار گرفته است؛ همه را در یک خط با | بنویس یا SET/RST به کار ببر'],
    [/^(\w+) already uses SET\/RST.*$/, '{1} قبلاً با SET/RST آمده است؛ کویل ساده با آن قاطی نشود'],
    [/^(\w+) already has a plain coil on line (\d+).*$/, '{1} در خط {2} کویل ساده دارد؛ با SET/RST قاطی نشود'],
    [/^(timer|counter) names are (\S+)$/, 'نام‌های مجاز: {2}'],
    [/^(\w+) is already defined on line (\d+)$/, '{1} قبلاً در خط {2} تعریف شده است'],
    [/^timer preset must be.*$/, 'زمان تایمر باید بین ۱ و ۶۰۰۰ اسکن باشد'],
    [/^counter preset must be.*$/, 'مقدار شمارنده باید بین ۱ و ۹۹۹۹ باشد'],
    [/^cannot read this rung\..*$/, 'این خط را نمی‌فهمم. مثال:  Q0 = (I0 | Q0) & !I1  ·  TON T0, 30 = M0  ·  SET M1 = T0'],
    [/^cannot read this statement\..*$/, 'این دستور را نمی‌فهمم. مثال:  Q0 := I0 AND NOT I1;'],
    [/^(\w+) is used but no (\w+) (?:rung|call) defines it$/, '{1} استفاده شده ولی هیچ {2} آن را تعریف نکرده است'],
    [/^expected (.+) but found "(.+)"$/, 'انتظار {1} بود ولی «{2}» آمده است'],
    [/^expected (.+) at the end of the program$/, 'در پایان برنامه {1} کم است'],
    [/^"(.+)" is not a variable.*$/, '«{1}» متغیر نیست (I، Q، M، T، C، N، AI، AQ)'],
    [/^(\w+) is an input: a program cannot write to it$/, '{1} ورودی است و برنامه نمی‌تواند در آن بنویسد'],
    [/^(\w+) is read-only here.*$/, '{1} فقط خواندنی است'],
    [/^(\w+) must be called at the top level.*$/, '{1} باید بیرون از IF نوشته شود تا هر اسکن اجرا شود'],
    [/^the preset must be a number$/, 'مقدار تنظیم باید عدد باشد'],
    [/^assignment is :=.*$/, 'مقداردهی با := است (یک = تنها یعنی مقایسه)'],
    // CHIP-8 at run time
    [/^PC out of memory: (\w+)$/, 'اجرا از حافظه بیرون رفت ({1})'],
    [/^RET with an empty stack at (\w+)$/, 'RET بدون CALL (پشته خالی است) در {1}'],
    [/^Stack overflow at (\w+)$/, 'پشته پر شد (CALLهای تودرتو) در {1}']
  ];
  function fa(en) {
    for (var i = 0; i < T.length; i++) {
      var m = T[i][0].exec(String(en || ''));
      if (m) return T[i][1].replace(/\{(\d)\}/g, function (all, k) { return m[+k] === undefined ? all : m[+k]; });
    }
    return null;
  }
  var api = { fa: fa };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ErrFa = api;
})(typeof window !== 'undefined' ? window : this);
