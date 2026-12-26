/* ui_robot.js — Robot tab: a line-following robot driven by your own AVR or ARM program. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, R = window.Robot;
  App.addStr({
    tab_robot: { en: 'Robot', fa: 'ربات' },
    rb_intro: { en: 'A robotics-contest classic: a line-following robot. Your AVR or ARM program reads 3 line sensors and drives 2 motors, with nothing else. The microcontroller runs at a scaled-down 100 kHz (1000 cycles = one 10 ms physics tick), so slow code makes a slow robot. Reach the black finish bar and stop. Later tracks add a distance sensor (walls, a box, a maze, a sumo ring).',
      fa: 'یک کلاسیک مسابقات رباتیک: ربات خط‌دنبال‌کن. برنامهٔ AVR یا ARM تو ۳ سنسور خط را می‌خواند و ۲ موتور را می‌راند، همین. میکروکنترلر با کلاک کوچک‌شدهٔ ۱۰۰ کیلوهرتز کار می‌کند (۱۰۰۰ چرخه = یک گام فیزیک ۱۰ میلی‌ثانیه‌ای) پس کد کند یعنی ربات کند. به نوار سیاه پایان برس و بایست. مسیرهای بعدی حسگر فاصله اضافه می‌کنند (دیوار، جعبه، ماز و رینگ سومو).' },
    rb_task: { en: 'Track', fa: 'مسیر' }, rb_arch: { en: 'Chip', fa: 'تراشه' },
    rb_lang: { en: 'Language', fa: 'زبان' }, rb_l_asm: { en: 'Assembly', fa: 'اسمبلی' }, rb_l_py: { en: 'MicroPython', fa: 'MicroPython' }, rb_l_c: { en: 'C (Arduino)', fa: 'C (آردوینو)' }, rb_ex2: { en: 'Register-style example', fa: 'نمونه با ثبات‌ها' }, rb_speed: { en: 'Speed', fa: 'سرعت' }, rb_chart: { en: 'Signals over time (last 4 s): line sensors, wheel speeds, front distance', fa: 'سیگنال‌ها در زمان (۴ ثانیهٔ اخیر): سنسورهای خط، سرعت چرخ‌ها، فاصلهٔ جلو' }, rb_dist: { en: 'distance front / left / right (cm)', fa: 'فاصله جلو / چپ / راست (سانتی‌متر)' },
    rb_comp: { en: '⚙ Compile & reset', fa: '⚙ کامپایل و ریست' }, rb_ex: { en: 'Example program', fa: 'برنامهٔ نمونه' }, rb_ex_pwm: { en: 'The PWM tracks need your own timing loop: there is no ready example here.', fa: 'مسیرهای PWM حلقهٔ زمان‌بندی خودت را می‌خواهند؛ نمونهٔ آماده ندارند.' },
    rb_io_c: { en: 'C, Arduino style: `pinMode` · `digitalRead(pin)` · `digitalWrite(pin, v)` · `analogWrite(pin, 0..255)` · `delay(ms)` with `setup()` and `loop()`. Sensor pins: SENSOR_LEFT 0 · SENSOR_CENTER 1 · SENSOR_RIGHT 2 (1 = black). Motor pins: MOTOR_LEFT 0 · MOTOR_RIGHT 1 (forward) · MOTOR_LEFT_BACK 2 · MOTOR_RIGHT_BACK 3. Only pins 0 and 1 can do PWM. On tracks with obstacles: `analogRead(DISTANCE_FRONT / DISTANCE_LEFT / DISTANCE_RIGHT)` gives centimetres (0..31, 31 = nothing in range). The register style (`PINB` / `PORTB`) works too. Values are 8-bit; the generated assembly is shown after Compile.', fa: 'C به سبک آردوینو: `pinMode` · `digitalRead(pin)` · `digitalWrite(pin, v)` · `analogWrite(pin, 0..255)` · `delay(ms)` همراه با `setup()` و `loop()`. پایه‌های سنسور: SENSOR_LEFT 0 · SENSOR_CENTER 1 · SENSOR_RIGHT 2 (۱ = سیاه). پایه‌های موتور: MOTOR_LEFT 0 · MOTOR_RIGHT 1 (جلو) · MOTOR_LEFT_BACK 2 · MOTOR_RIGHT_BACK 3. فقط پایه‌های ۰ و ۱ PWM دارند. روی مسیرهای دارای مانع: `analogRead(DISTANCE_FRONT / DISTANCE_LEFT / DISTANCE_RIGHT)` فاصله را به سانتی‌متر می‌دهد (۰ تا ۳۱؛ ۳۱ یعنی چیزی در برد نیست). سبک ثبات‌ها (`PINB` / `PORTB`) هم کار می‌کند. مقدارها ۸ بیتی‌اند؛ اسمبلی تولیدشده بعد از «کامپایل» دیده می‌شود.' },
    rb_io_py: { en: 'MicroPython style: `from machine import Pin, PWM` · `Pin(n, Pin.IN)` with `.value()` · `Pin(n, Pin.OUT)` with `.value(v)` / `.on()` / `.off()` · `PWM(Pin(n))` with `.duty(0..255)` · `time.sleep_ms(n)`. Pins: SENSOR_LEFT 0 · SENSOR_CENTER 1 · SENSOR_RIGHT 2 (1 = black); MOTOR_LEFT 0 · MOTOR_RIGHT 1 (forward) · MOTOR_LEFT_BACK 2 · MOTOR_RIGHT_BACK 3. Only pins 0 and 1 can do PWM. On tracks with obstacles: `ADC(Pin(DISTANCE_FRONT)).read()` (also `DISTANCE_LEFT` / `DISTANCE_RIGHT`) gives centimetres (0..31, 31 = nothing in range). The plain `read()` / `write(m)` style works too. This is a small subset, not full MicroPython: 8-bit numbers, no floats, strings or classes.', fa: 'سبک MicroPython: `from machine import Pin, PWM` · `Pin(n, Pin.IN)` با `.value()` · `Pin(n, Pin.OUT)` با `.value(v)` / `.on()` / `.off()` · `PWM(Pin(n))` با `.duty(0..255)` · `time.sleep_ms(n)`. پایه‌ها: SENSOR_LEFT 0 · SENSOR_CENTER 1 · SENSOR_RIGHT 2 (۱ = سیاه)؛ MOTOR_LEFT 0 · MOTOR_RIGHT 1 (جلو) · MOTOR_LEFT_BACK 2 · MOTOR_RIGHT_BACK 3. فقط پایه‌های ۰ و ۱ PWM دارند. روی مسیرهای دارای مانع: ‏`ADC(Pin(DISTANCE_FRONT)).read()` (و `DISTANCE_LEFT` / `DISTANCE_RIGHT`) فاصله را به سانتی‌متر می‌دهد (۰ تا ۳۱؛ ۳۱ یعنی چیزی در برد نیست). سبک ساده‌تر `read()` / `write(m)` هم کار می‌کند. این زیرمجموعهٔ کوچکی است، نه MicroPython کامل: عددهای ۸ بیتی، بدون اعشار، رشته و کلاس.' },
    rb_asm: { en: '⚙ Assemble & reset', fa: '⚙ اسمبل و ریست' }, rb_step: { en: '▸ 10 ms', fa: '▸ ۱۰ میلی‌ثانیه' }, rb_step10: { en: '▸▸ 0.5 s', fa: '▸▸ ۰٫۵ ثانیه' },
    rb_back: { en: '◂ Back', fa: '◂ عقب' }, rb_play: { en: '▶ Run', fa: '▶ اجرا' }, rb_pause: { en: '⏸ Pause', fa: '⏸ توقف' },
    rb_judge: { en: '✔ Judge (visible + hidden track)', fa: '✔ داوری (مسیر دیده‌شده + مسیر پنهان)' }, rb_err: { en: 'Error', fa: 'خطا' },
    rb_io: { en: 'Sensors: bit0 left · bit1 centre · bit2 right (1 = black).  Motors: bit0 left fwd · bit1 right fwd · bit2 left rev · bit3 right rev.  Distance (obstacle tracks): write 64 + n to the output port (n: 0 front, 1 left, 2 right), then read input bits 3..7 = centimetres, 31 = nothing in range.  AVR: `in r16, PINB` / `out PORTB, r17`.  ARM: `swi 2` (→ r0) / `swi 1` (r0).  Finish: all 3 sensors black → stop (AVR `sleep`, ARM `swi 0`).',
      fa: 'سنسورها: بیت۰ چپ · بیت۱ وسط · بیت۲ راست (۱ = سیاه).  موتورها: بیت۰ چپ جلو · بیت۱ راست جلو · بیت۲ چپ عقب · بیت۳ راست عقب.  فاصله (مسیرهای مانع‌دار): عدد ۶۴ + n را به پورت خروجی بنویس (n: ۰ جلو، ۱ چپ، ۲ راست)، بعد بیت‌های ۳ تا ۷ ورودی را بخوان = سانتی‌متر، ۳۱ = چیزی در برد نیست.  AVR: ‏`in r16, PINB` / ‏`out PORTB, r17`.  ARM: ‏`swi 2` (به r0) / ‏`swi 1` (از r0).  پایان: هر ۳ سنسور سیاه ← توقف (AVR: ‏`sleep`، ARM: ‏`swi 0`).' },
    rb_stat: { en: 'time', fa: 'زمان' }, rb_sens: { en: 'sensors', fa: 'سنسورها' }, rb_mot: { en: 'motors', fa: 'موتورها' }, rb_cyc: { en: 'cycles', fa: 'چرخه' },
    rb_finish: { en: 'Finished! Stopped on the bar.', fa: 'تمام شد! روی نوار ایستاد.' }, rb_finish_sumo: { en: 'Done! The block is over the edge.', fa: 'تمام شد! بلوک از لبه رد شد.' }, rb_lost: { en: 'Failed', fa: 'شکست' },
    rb_stars: { en: 'Stars: finish · also finish the hidden mirrored track · fast (≤ 1.3× reference time)', fa: 'ستاره‌ها: به پایان رسیدن · رسیدن در مسیر قرینهٔ پنهان · سریع (حداکثر ۱٫۳ برابر زمان مرجع)' },
    rb_par: { en: 'reference', fa: 'مرجع' },
    rb_learn: { en: 'Ideas to notice', fa: 'نکته‌هایی برای دقت' },
    rb_l1: { en: '1. Polling: there is no interrupt, your loop just reads the sensors again and again. The faster the loop, the sooner the robot reacts.', fa: '۱. پرس‌وجوی مداوم: وقفه‌ای نیست؛ حلقهٔ تو مدام سنسورها را دوباره می‌خواند. هرچه حلقه سریع‌تر، واکنش ربات زودتر.' },
    rb_l2: { en: '2. State: when every sensor is white the sensors alone cannot tell "gap" from "I lost the line". A variable remembering the last reading solves both.', fa: '۲. حالت: وقتی همهٔ سنسورها سفیدند، فقط با سنسور نمی‌شود «شکاف» را از «خط را گم کردم» تشخیص داد. یک متغیر که آخرین خواندن را به یاد دارد هر دو را حل می‌کند.' },
    rb_l3: { en: '3. Bang-bang control: motors are only on or off, so the robot wiggles along the line. A proper PID with PWM is the next level.', fa: '۳. کنترل روشن/خاموش: موتورها فقط روشن یا خاموش‌اند پس ربات روی خط تکان می‌خورد. PID واقعی با PWM مرحلهٔ بعدی است.' },
    rb_l5: { en: '5. PWM (pulse-width modulation) is how a microcontroller makes an "analog" speed from an on/off pin: switch it fast, and the motor feels the average. 50 % on = half speed. Your loop is the timer here: count passes, compare with a duty value, set the bit. A bigger period gives more speed levels but a slower reaction.', fa: '۵. PWM (مدولاسیون پهنای پالس) راهی است که میکروکنترلر از یک پایهٔ روشن/خاموش سرعت «آنالوگ» می‌سازد: سریع قطع و وصلش کن تا موتور میانگین را حس کند. ۵۰ درصد روشن یعنی نصف سرعت. این‌جا حلقهٔ خودت تایمر است: گذرها را بشمار، با یک مقدار روشنی مقایسه کن و بیت را بگذار. دورهٔ بزرگ‌تر سطح سرعت بیشتر ولی واکنش کندتر می‌دهد.' },
    rb_l6: { en: '6. Counting: a bar is an EVENT, not a state. Count the moment the reading changes from "not 7" to 7 (keep a flag for the previous reading), otherwise one bar is counted hundreds of times. Counters and flags are the memory of a state machine.', fa: '۶. شمارش: نوار یک «رویداد» است، نه یک «حالت». لحظه‌ای را بشمار که خواندن از «غیر ۷» به ۷ می‌رود (یک پرچم برای خواندن قبلی نگه دار)، وگرنه یک نوار صدها بار شمرده می‌شود. شمارنده و پرچم حافظهٔ یک ماشین حالت‌اند.' },
    rb_l7: { en: '7. Proportional control: instead of "left or right", keep a number for how far off the line you are and correct by an amount that grows with it. With PWM the two wheels can have any speed, so the robot steers smoothly: P control, the first letter of PID. Too weak and you lose the line, too strong and you oscillate.', fa: '۷. کنترل تناسبی: به‌جای «چپ یا راست»، یک عدد برای اینکه چقدر از خط دوری نگه دار و اصلاح را متناسب با آن بزرگ کن. با PWM هر دو چرخ هر سرعتی می‌توانند داشته باشند و ربات نرم هدایت می‌شود: کنترل P، حرف اول PID. ضعیف باشد خط را گم می‌کنی و قوی باشد نوسان می‌کند.' },
    rb_duty: { en: 'wheel speed L/R', fa: 'سرعت چرخ‌ها چپ/راست' },
    rb_l4: { en: '4. Simplified: flat 2D physics, no wheel slip, no battery. The PWM unit (analogWrite / PWM.duty) is simulated: a wheel runs at its duty fraction of full speed. In assembly or the register style you make PWM yourself by switching a motor bit fast (R6, R7). Real competition robots add slip, battery sag and sensor noise.', fa: '۴. ساده‌شده: فیزیک دو‌بعدی تخت، بدون لغزش چرخ و بدون باتری. واحد PWM (analogWrite / PWM.duty) شبیه‌سازی شده است: چرخ با کسر duty از سرعت کامل می‌چرخد. در اسمبلی یا سبک ثبات‌ها خودت PWM می‌سازی: بیت موتور را سریع قطع و وصل می‌کنی (R6 و R7). ربات‌های مسابقهٔ واقعی لغزش، افت باتری و نویز سنسور هم دارند.' }
  });
  var S = null, timer = null;
  function sv() { var a = App.save.robot = App.save.robot || {}; a.src = a.src || {}; a.stars = a.stars || {}; if (!a.task) a.task = R.TASKS[0].id; if (!a.arch) a.arch = 'avr'; if (a.lang !== 'c' && a.lang !== 'py') a.lang = 'asm'; if (!(a.speed >= 1 && a.speed <= 20)) a.speed = 5; return a; }
  function task() { var id = sv().task; return R.TASKS.filter(function (x) { return x.id === id; })[0] || R.TASKS[0]; }
  function key() { return sv().arch + task().id; }                                  // stars: one per chip and track, whatever the language
  function srcKey() { var a = sv(); return a.arch + (a.lang === 'c' ? 'c' : a.lang === 'py' ? 'p' : '') + task().id; }   // the source text is kept per language
  function hlSkeleton() { var a = sv(); return a.lang === 'c' ? '// Arduino style: sensors SENSOR_LEFT / SENSOR_CENTER / SENSOR_RIGHT (1 = black), motors MOTOR_LEFT / MOTOR_RIGHT\nvoid setup() {\n  pinMode(MOTOR_LEFT, OUTPUT);\n  pinMode(MOTOR_RIGHT, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(MOTOR_LEFT, HIGH);    // both wheels forward\n  digitalWrite(MOTOR_RIGHT, HIGH);\n}\n' : '# MicroPython style: sensors Pin(0..2, Pin.IN), motors Pin(0 left, 1 right, Pin.OUT)\nfrom machine import Pin\n\nleft = Pin(MOTOR_LEFT, Pin.OUT)\nright = Pin(MOTOR_RIGHT, Pin.OUT)\nleft.value(1)    # both wheels forward\nright.value(1)\nwhile True:\n    pass\n'; }
  function skeleton() { return sv().arch === 'avr' ? '; AVR  sensors: in r16, PINB\n;      motors:  out PORTB, r17\n;      stop:    sleep\nloop:\n  in r16, PINB\n  ldi r17, 3\n  out PORTB, r17\n  rjmp loop\n' : '@ ARM  sensors: swi 2  (into r0)\n@      motors:  swi 1  (from r0)\n@      stop:    swi 0\nloop:\n  swi 2\n  mov r0, #3\n  swi 1\n  b loop\n'; }
  function stop() { if (timer) { clearInterval(timer); timer = null; } if (S) S.playing = false; }
  function compile() {
    stop(); S.err = null; S.snaps = []; S.sim = null; var a = sv(), tr = R.toAsm(a.arch, a.lang, S.ta.value), asm;
    if (!tr.ok) { S.err = tr.errors; return; }
    asm = R.compile(a.arch, tr.asm);
    if (!asm.ok) { S.err = asm.errors; return; }
    S.sim = new R.Sim(a.arch, asm, R.build(a.task), 6000); S.bytes = a.arch === 'avr' ? asm.size * 2 : asm.size;
  }
  function tick(n) { var s = S.sim; if (!s) return; for (var i = 0; i < n && s.status === 'run'; i++) { if (s.ticks % 5 === 0 && (!S.snaps.length || S.snaps[S.snaps.length - 1].ticks !== s.ticks)) { S.snaps.push(s.snapshot()); if (S.snaps.length > 600) S.snaps.shift(); } s.tick(); } }
  function bounds(tr) { var xs = [tr.start.x, tr.end[0]], ys = [tr.start.y, tr.end[1]]; tr.paths.forEach(function (p) { p.forEach(function (q) { xs.push(q[0]); ys.push(q[1]); }); }); (tr.rects || []).forEach(function (r) { xs.push(r.x0, r.x1); ys.push(r.y0, r.y1); }); if (tr.ring) { xs.push(-tr.ring.r, tr.ring.r); ys.push(-tr.ring.r, tr.ring.r); } var x0 = Math.min.apply(0, xs) - 120, x1 = Math.max.apply(0, xs) + 120, y0 = Math.min.apply(0, ys) - 120, y1 = Math.max.apply(0, ys) + 120; return { x0: x0, x1: x1, y0: y0, y1: y1 }; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function draw() {
    var cv = S.cv, c = cv.getContext('2d'), tr = S.sim ? S.sim.track : R.build(sv().task), b = bounds(tr), sc = Math.min(cv.width / (b.x1 - b.x0), cv.height / (b.y1 - b.y0)), s = S.sim, gx, gy;
    function X(x) { return (x - b.x0) * sc; } function Y(y) { return cv.height - (y - b.y0) * sc; }
    c.fillStyle = '#e9edf1'; c.fillRect(0, 0, cv.width, cv.height);
    c.strokeStyle = '#d3dae1'; c.lineWidth = 1; c.beginPath();            // floor grid, every 100 mm
    for (gx = Math.ceil(b.x0 / 100) * 100; gx < b.x1; gx += 100) { c.moveTo(X(gx), 0); c.lineTo(X(gx), cv.height); }
    for (gy = Math.ceil(b.y0 / 100) * 100; gy < b.y1; gy += 100) { c.moveTo(0, Y(gy)); c.lineTo(cv.width, Y(gy)); }
    c.stroke();
    if (tr.ring) { c.strokeStyle = '#111827'; c.lineWidth = tr.ring.w * sc; c.beginPath(); c.arc(X(0), Y(0), (tr.ring.r - tr.ring.w / 2) * sc, 0, Math.PI * 2); c.stroke(); }   // the sumo ring: a black edge band
    c.strokeStyle = '#111827'; c.lineWidth = 22 * sc; c.lineCap = 'butt'; c.lineJoin = 'round';
    tr.paths.forEach(function (p) { c.beginPath(); p.forEach(function (q, i) { if (i) c.lineTo(X(q[0]), Y(q[1])); else c.moveTo(X(q[0]), Y(q[1])); }); c.stroke(); });
    tr.bars.forEach(function (bar) { c.save(); c.translate(X(bar.cx), Y(bar.cy)); c.rotate(-bar.th); c.fillStyle = '#111827'; c.fillRect(-bar.len / 2 * sc, -bar.wid / 2 * sc, bar.len * sc, bar.wid * sc); c.restore(); });
    if (tr.rects) tr.rects.forEach(function (r) { c.fillStyle = r.gone ? 'rgba(148,163,184,.22)' : (r.push ? '#2563eb' : r.rm ? '#f59e0b' : '#475569'); c.fillRect(X(r.x0), Y(r.y1), (r.x1 - r.x0) * sc, (r.y1 - r.y0) * sc); if (r.gone) { c.strokeStyle = '#94a3b8'; c.setLineDash([4, 4]); c.strokeRect(X(r.x0), Y(r.y1), (r.x1 - r.x0) * sc, (r.y1 - r.y0) * sc); c.setLineDash([]); } });
    if (tr.start) { c.fillStyle = '#16a34a'; c.font = 'bold ' + Math.max(10, Math.round(11 * Math.min(1.6, sc * 2.2))) + 'px sans-serif'; c.textBaseline = 'bottom'; c.fillText('START', X(tr.start.x) - 18 * sc, Y(tr.start.y) - 48 * sc - 4); }
    if (!s) return;
    if (s.trail.length > 1) { c.strokeStyle = 'rgba(37,99,235,.7)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); s.trail.forEach(function (q, i) { if (i) c.lineTo(X(q[0]), Y(q[1])); else c.moveTo(X(q[0]), Y(q[1])); }); c.stroke(); }
    if (tr.rects) [0, 1, 2].forEach(function (ch) {   // the three distance rays (front amber, sides teal); the selected channel is drawn solid
      var q = s.ray(ch), m = Math.min(310, s.distMm(ch)); c.strokeStyle = ch === 0 ? 'rgba(217,119,6,.85)' : 'rgba(13,148,136,.85)'; c.lineWidth = ch === s.dsel ? 2.5 : 1; c.setLineDash(ch === s.dsel ? [] : [5, 4]);
      c.beginPath(); c.moveTo(X(q.ox), Y(q.oy)); c.lineTo(X(q.ox + q.dx * m), Y(q.oy + q.dy * m)); c.stroke(); c.setLineDash([]);
      if (m < 310) { c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(X(q.ox + q.dx * m), Y(q.oy + q.dy * m), 3.5, 0, 7); c.fill(); }
    });
    var d = s.duty || [0, 0, 0, 0], L = d[0] - d[2], Rt = d[1] - d[3];
    c.save(); c.translate(X(s.x), Y(s.y)); c.rotate(-s.th);
    c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, -44 * sc + 4, -40 * sc + 5, 94 * sc, 80 * sc, 10 * sc); c.fill();      // shadow
    [[-1, L], [1, Rt]].forEach(function (w) {                                                                  // wheels (left is up on screen)
      c.fillStyle = w[1] > 0.02 ? '#22c55e' : (w[1] < -0.02 ? '#f97316' : '#374151'); rr(c, -22 * sc, (w[0] < 0 ? -52 : 36) * sc, 44 * sc, 16 * sc, 4 * sc); c.fill();
    });
    c.fillStyle = '#3b82f6'; c.strokeStyle = '#1e3a8a'; c.lineWidth = 2; rr(c, -44 * sc, -38 * sc, 90 * sc, 76 * sc, 10 * sc); c.fill(); c.stroke();    // body
    c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, -38 * sc, -32 * sc, 78 * sc, 22 * sc, 8 * sc); c.fill();
    c.fillStyle = '#f59e0b'; c.beginPath(); c.moveTo(46 * sc, -16 * sc); c.lineTo(62 * sc, 0); c.lineTo(46 * sc, 16 * sc); c.closePath(); c.fill();   // nose
    [[35, 1], [0, 2], [-35, 4]].forEach(function (q) {
      var on = s.sens & q[1]; c.beginPath(); c.arc(R.SENS_FWD * sc, -q[0] * sc, 6 * sc + 1.5, 0, 7); c.fillStyle = on ? '#ef4444' : '#1f2937';
      if (on) { c.shadowColor = '#ef4444'; c.shadowBlur = 12; } c.fill(); c.shadowBlur = 0;
    });
    c.restore();
  }
  // the strip chart: the last 400 steps (4 s) of the three line sensors, the two wheel speeds and (on tracks with obstacles) the front distance
  function drawChart() {
    var cv = S.chart, c = cv.getContext('2d'), s = S.sim, W = cv.width, H = cv.height, n = 400, hs = s ? s.hist.slice(-n) : [], i, k, x0 = 64, pw = W - x0 - 6, rowH = 16, y;
    var cs = getComputedStyle(document.documentElement), fg = cs.getPropertyValue('--text') || '#e5e7eb';
    c.clearRect(0, 0, W, H); c.fillStyle = '#e9edf1'; c.fillRect(0, 0, W, H); c.font = '12px sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#334155';
    ['L', 'C', 'R'].forEach(function (nm, r) { c.fillText(nm + ' ●', 8, 12 + r * (rowH + 2)); });
    c.fillText('◀ wheel', 8, 12 + 3 * (rowH + 2) + 14); c.fillText('▶ wheel', 8, 12 + 3 * (rowH + 2) + 14 + 40);
    var hasD = s && s.track.rects; if (hasD) c.fillText('cm', 8, H - 28);
    var xs = pw / n;
    for (i = 0; i < hs.length; i++) {
      var h0 = hs[i], x = x0 + (n - hs.length + i) * xs;
      for (k = 0; k < 3; k++) { c.fillStyle = (h0[0] >> k & 1) ? '#111827' : '#cbd5e1'; c.fillRect(x, 4 + k * (rowH + 2), Math.max(1, xs), rowH); }
      [[1, 0], [2, 1]].forEach(function (w) {
        var v = h0[w[0]], mid = 12 + 3 * (rowH + 2) + 14 + w[1] * 40; c.fillStyle = v >= 0 ? '#16a34a' : '#f97316'; var bh = Math.abs(v) * 16; c.fillRect(x, v >= 0 ? mid - bh : mid, Math.max(1, xs), Math.max(1, bh));
      });
    }
    c.strokeStyle = '#94a3b8'; c.lineWidth = 1; [12 + 3 * (rowH + 2) + 14, 12 + 3 * (rowH + 2) + 54].forEach(function (mid) { c.beginPath(); c.moveTo(x0, mid); c.lineTo(W - 6, mid); c.stroke(); });
    if (hasD && hs.length) { c.strokeStyle = '#d97706'; c.lineWidth = 2; c.beginPath(); hs.forEach(function (q, j) { var x = x0 + (n - hs.length + j) * xs, yy = H - 6 - (q[3] / 31) * 44; if (j) c.lineTo(x, yy); else c.moveTo(x, yy); }); c.stroke(); }
  }
  function bits(v, n) { var o = ''; for (var i = n - 1; i >= 0; i--) o += (v >> i) & 1; return o; }
  function info() {
    var s = S.sim, box = h('div');
    if (S.err) box.appendChild(h('div', { class: 'msg bad', 'data-rb-err': '1', text: t('rb_err') + ': ' + S.err.map(function (e) { return 'L' + e.line + ' ' + (e[App.lang] || e.en); }).join(' | ') }));
    if (s) {
      box.appendChild(h('div', { class: 'dim', 'data-rb-ticks': s.ticks, 'data-rb-status': s.status, style: 'unicode-bidi:plaintext;text-align:start', text: t('rb_stat') + ' ' + (s.ticks / 100).toFixed(2) + ' s · ' + t('rb_sens') + ' ' + bits(s.sens, 3) + ' · ' + t('rb_mot') + ' ' + bits(s.cmd, 4) + ' · ' + t('rb_cyc') + ' ' + s.m.cycles + (s.track.pwm ? ' · ' + t('rb_duty') + ' ' + Math.round((s.duty[0] - s.duty[2]) * 100) + '% / ' + Math.round((s.duty[1] - s.duty[3]) * 100) + '%' : '') }));
      if (s.track.rects) box.appendChild(h('div', { class: 'dim', 'data-rb-dist': s.distCm(0) + '/' + s.distCm(1) + '/' + s.distCm(2), style: 'direction:ltr;text-align:start', text: t('rb_dist') + ': ' + s.distCm(0) + ' / ' + s.distCm(1) + ' / ' + s.distCm(2) }));
      if (s.status === 'finish') box.appendChild(h('div', { class: 'msg ok', text: '🏁 ' + t(s.track.ring ? 'rb_finish_sumo' : 'rb_finish') }));
      else if (s.status !== 'run') box.appendChild(h('div', { class: 'msg bad', 'data-rb-fail': '1', text: t('rb_lost') + ': ' + s.msg }));
    }
    return box;
  }
  function judgeView() {
    var r = S.res, box = h('div'); if (!r) return box;
    if (r.stage !== 'run') { box.appendChild(h('div', { class: 'msg bad', 'data-rb-jerr': '1', text: t('rb_err') + ': ' + r.errors.map(function (e) { return 'L' + e.line + ' ' + (e[App.lang] || e.en); }).join(' | ') })); return box; }
    r.tests.forEach(function (x) { box.appendChild(h('div', { class: x.status === 'finish' ? 'good-t' : 'bad-t', style: 'text-align:start', text: '#' + x.n + ' ' + x.name[App.lang] + ' — ' + (x.status === 'finish' ? (x.ticks / 100).toFixed(2) + ' s' : x.msg) })); });
    box.appendChild(h('div', { class: 'msg ' + (r.ok ? 'ok' : 'bad'), 'data-rb-stars': r.stars.map(function (q) { return q ? 1 : 0; }).join(''), style: 'direction:ltr;text-align:left', text: (r.stars[0] ? '★' : '☆') + (r.stars[1] ? '★' : '☆') + (r.stars[2] ? '★' : '☆') + '   ' + t('rb_par') + ' ' + (r.par.ticks / 100).toFixed(2) + ' s · ' + r.bytes + ' B' }));
    box.appendChild(h('div', { class: 'dim', text: t('rb_stars') })); return box;
  }
  function refresh() { draw(); drawChart(); S.info.innerHTML = ''; S.info.appendChild(info()); S.jbox.innerHTML = ''; S.jbox.appendChild(judgeView()); S.btnBack.disabled = !S.snaps.length; S.btnPlay.textContent = S.playing ? t('rb_pause') : t('rb_play'); }
  function mount(main) {
    stop(); var a = sv(); S = { sim: null, snaps: [], err: null, res: null, playing: false };
    main.appendChild(App.intro(t('rb_intro')));
    var selT = h('select', { 'data-rb-task': '1', onchange: function (e) { a.task = e.target.value; App.persist(); App.setTab('robot'); } }, R.TASKS.map(function (x) { return h('option', { value: x.id, selected: x.id === a.task, text: (x.optional ? '✦ ' : '') + x.id + ' · ' + x.title[App.lang] }); }));
    var selA = h('select', { 'data-rb-arch': '1', onchange: function (e) { a.arch = e.target.value; App.persist(); App.setTab('robot'); } }, [['avr', 'AVR'], ['arm', 'ARM']].map(function (x) { return h('option', { value: x[0], selected: x[0] === a.arch, text: x[1] }); }));
    S.ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-rb-code': '1', 'data-kind': a.lang === 'asm' ? a.arch : a.lang, spellcheck: 'false', rows: 16 }); S.ta.value = a.src[srcKey()] != null ? a.src[srcKey()] : (a.lang === 'asm' ? skeleton() : hlSkeleton());
    S.ta.addEventListener('input', function () { a.src[srcKey()] = S.ta.value; App.persist(); });
    S.cv = h('canvas', { width: 960, height: 540, class: 'rbcv', 'data-rb-canvas': '1', role: 'img', 'aria-label': (App.lang === 'en' ? 'Top view of the track and the robot' : 'نمای از بالای مسیر و ربات') }); S.chart = h('canvas', { width: 960, height: 170, class: 'rbcv', 'data-rb-chart': '1', role: 'img', 'aria-label': t('rb_chart') }); S.info = h('div'); S.jbox = App.live(h('div'));
    S.btnBack = h('button', { 'data-rb-back': '1', text: t('rb_back'), onclick: function () { stop(); if (S.sim) { var cur = S.sim.ticks, sn; while (S.snaps.length) { sn = S.snaps.pop(); if (sn.ticks < cur || !S.snaps.length) { S.sim.restore(sn); break; } } } refresh(); } });
    S.btnPlay = h('button', { 'data-rb-play': '1', onclick: function () { if (S.playing) { stop(); refresh(); return; } if (!S.sim) compile(); if (!S.sim) { refresh(); return; } S.playing = true; timer = setInterval(function () { if (!S.cv.isConnected) { stop(); return; } tick(a.speed || 5); if (S.sim.status !== 'run') stop(); refresh(); }, 50); refresh(); } });
    var selL = h('select', { 'data-rb-lang': '1', 'aria-label': t('rb_lang'), onchange: function (e) { a.lang = e.target.value; App.persist(); App.setTab('robot'); } }, [['asm', t('rb_l_asm')], ['c', t('rb_l_c')], ['py', t('rb_l_py')]].map(function (x) { return h('option', { value: x[0], selected: x[0] === a.lang, text: x[1] }); }));
    var bEx = a.lang === 'asm' ? null : h('button', { 'data-rb-ex': '1', text: t('rb_ex'), onclick: function () { S.ta.value = R.apiExample(a.lang, task().id); a.src[srcKey()] = S.ta.value; App.persist(); compile(); refresh(); } });
    var bEx2 = a.lang === 'asm' ? null : h('button', { 'data-rb-ex2': '1', text: t('rb_ex2'), onclick: function () { S.ta.value = R.exampleFor(a.lang, task().id); a.src[srcKey()] = S.ta.value; App.persist(); compile(); refresh(); } });
    var bAsm = h('button', { class: 'primary', 'data-rb-asm': '1', text: a.lang === 'asm' ? t('rb_asm') : t('rb_comp'), onclick: function () { compile(); refresh(); } });
    var bStep = h('button', { 'data-rb-step': '1', text: t('rb_step'), onclick: function () { stop(); if (!S.sim) compile(); tick(1); refresh(); } });
    var bStep2 = h('button', { 'data-rb-step50': '1', text: t('rb_step10'), onclick: function () { stop(); if (!S.sim) compile(); tick(50); refresh(); } });
    var bJ = h('button', { class: 'primary', 'data-rb-judge': '1', text: t('rb_judge'), onclick: function () {
      S.res = R.judge(a.arch, task(), S.ta.value, a.lang);
      if (S.res.stage === 'run') { var n = S.res.stars.filter(Boolean).length, k = key(), old = a.stars[k] || 0; if (n > old) a.stars[k] = n; App.persist(); App.won(n, old); } refresh(); } });
    var total = R.TASKS.reduce(function (s, x) { return s + (a.stars[a.arch + x.id] || 0); }, 0);
    var left = h('div', { class: 'panel' }, h('div', { class: 'row wrap' }, h('label', null, t('rb_task') + ' ', selT), h('label', null, t('rb_arch') + ' ', selA), h('label', null, t('rb_lang') + ' ', selL), h('span', { class: 'dim', 'data-rb-total': total, style: 'direction:ltr', text: '★ ' + total + ' / ' + R.TASKS.length * 3 })),
      h('p', { text: task().brief[App.lang] }), S.ta, h('div', { class: 'row wrap' }, bAsm, bEx, bEx2, bJ, a.lang === 'asm' ? App.solButton('rb', function () { S.ta.value = R.refSrc(a.arch, task().id); S.ta.dispatchEvent(new Event('input')); }) : null), h('p', { class: 'dim', style: a.lang === 'asm' ? 'direction:ltr;text-align:left' : 'unicode-bidi:plaintext;text-align:start', text: a.lang === 'asm' ? t('rb_io') : t(a.lang === 'c' ? 'rb_io_c' : 'rb_io_py') }), S.jbox);
    var slider = h('input', { type: 'range', min: 1, max: 20, value: a.speed || 5, 'data-rb-speed': '1', 'aria-label': t('rb_speed'), oninput: function (e) { a.speed = +e.target.value; spLbl.textContent = '×' + a.speed; App.persist(); } }), spLbl = h('span', { class: 'dim', 'data-rb-speedlbl': '1', text: '×' + (a.speed || 5) });
    var right = h('div', { class: 'panel' }, S.cv, h('div', { class: 'row wrap' }, bStep, bStep2, S.btnBack, S.btnPlay, h('label', { class: 'row', style: 'gap:.3em' }, t('rb_speed'), slider, spLbl)), S.info, h('p', { class: 'dim', style: 'margin:.6em 0 .2em', text: t('rb_chart') }), S.chart);
    main.appendChild(h('div', { class: 'argrid c8grid' }, left, right));
    var learn = h('div', { class: 'panel' }, h('h3', { text: '💡 ' + t('rb_learn') })); ['rb_l1', 'rb_l2', 'rb_l3', 'rb_l4', 'rb_l5', 'rb_l6', 'rb_l7'].forEach(function (k) { learn.appendChild(h('p', { text: t(k) })); });
    main.appendChild(learn); compile(); refresh();
  }
  App.robotLab = { mount: mount };
})();
