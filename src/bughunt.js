/* bughunt.js — "Find the fault": working programs with one planted mistake, checked by the labs' own judges. No DOM. */
(function (root) {
  'use strict';
  var node = typeof require === 'function' && typeof module !== 'undefined';
  var P = node ? require('./plc.js') : root.Plc, M = node ? require('./machines.js') : root.Machines, R = node ? require('./robot.js') : root.Robot;
  // [good, bad]: the planted mistake is made by replacing "good" with "bad" in the reference program
  var BUGS = [
    { id: 'F1', kind: 'plc', task: 'P1', swap: [['& !I1', '& I1']],
      story: { en: 'The START button does nothing: the motor never runs.', fa: 'دکمهٔ START کاری نمی‌کند: موتور هیچ‌وقت راه نمی‌افتد.' },
      hint: { en: 'When nobody touches STOP, what value does its part of the line have?', fa: 'وقتی کسی به STOP دست نزده، قسمتِ مربوط به آن در خط چه مقداری دارد؟' } },
    { id: 'F2', kind: 'plc', task: 'P2', swap: [['& !I2 & !Q0', '& !I2']],
      story: { en: 'Danger: forward and reverse can sometimes run together.', fa: 'خطر: گاهی موتور هم‌زمان فرمان جلو و عقب می‌گیرد.' },
      hint: { en: 'Each direction must be blocked while the other one runs. Compare the two lines.', fa: 'هر جهت باید وقتی جهتِ دیگر کار می‌کند قفل باشد. دو خط را با هم مقایسه کن.' } },
    { id: 'F3', kind: 'plc', task: 'P2b', swap: [['(Q0 & !^I0) | (!Q0 & ^I0)', '(Q0 & !I0) | (!Q0 & I0)']],
      story: { en: 'While the button is held, the lamp flickers instead of switching once.', fa: 'تا دکمه را نگه داری، چراغ به‌جای یک بار عوض‌شدن چشمک می‌زند.' },
      hint: { en: 'The program must react to the moment of pressing, not to the button being down (^I0).', fa: 'برنامه باید به لحظهٔ فشردن واکنش نشان دهد، نه به پایین‌بودنِ دکمه (‎^I0).' } },
    { id: 'F4', kind: 'plc', task: 'P3', swap: [['RST M1 = T1', 'RST M1 = T2']],
      story: { en: 'The traffic light shows two lamps together.', fa: 'چراغ راهنما دو لامپ را با هم روشن می‌کند.' },
      hint: { en: 'Every step must switch itself off when its own timer finishes.', fa: 'هر مرحله باید با تمام‌شدن تایمرِ خودش خاموش شود.' } },
    { id: 'F5', kind: 'mach', arch: 'avr', task: 'M1', swap: [['add r17, r16\n  dec r16', 'dec r16\n  add r17, r16']],
      story: { en: 'The sum of 1 … N is always N too small.', fa: 'مجموع ۱ تا N همیشه به‌اندازهٔ N کم است.' },
      hint: { en: 'Follow r16 through the first round of the loop.', fa: 'مقدار r16 را در دور اول حلقه دنبال کن.' } },
    { id: 'F6', kind: 'mach', arch: 'arm', task: 'M1', swap: [['subnes', 'subne']],
      story: { en: 'The program never finishes.', fa: 'برنامه هیچ‌وقت تمام نمی‌شود.' },
      hint: { en: 'Which instruction is supposed to change the flags that bne looks at?', fa: 'کدام دستور باید پرچم‌هایی را که bne می‌خواند عوض کند؟' } },
    { id: 'F7', kind: 'mach', arch: 'avr', task: 'M3', swap: [['brcc loop', 'brcs loop']],
      story: { en: 'It counts the zeros instead of the ones (and sometimes less).', fa: 'به‌جای یک‌ها، چیز دیگری می‌شمارد.' },
      hint: { en: 'When should the program skip the counter: carry set or carry clear?', fa: 'چه وقت باید از روی شمارنده پرید: وقتی Carry یک است یا صفر؟' } },
    { id: 'F8', kind: 'mach', arch: 'avr', task: 'M2', swap: [['brlo less', 'brlt less']],
      story: { en: 'Small numbers work, big ones give a wrong answer.', fa: 'برای عددهای کوچک درست است، برای بزرگ‌ها غلط.' },
      hint: { en: 'Is 200 bigger or smaller than 100 if the byte is read as signed?', fa: 'اگر بایت علامت‌دار خوانده شود، ۲۰۰ از ۱۰۰ بزرگ‌تر است یا کوچک‌تر؟' } },
    { id: 'F9', kind: 'mach', arch: 'avr', task: 'M4', swap: [['brsh keep', 'brge keep']],
      story: { en: 'The "largest" number is sometimes not the largest.', fa: '«بزرگ‌ترین» عدد گاهی بزرگ‌ترین نیست.' },
      hint: { en: 'These numbers are 0–255. Which branches compare unsigned?', fa: 'این عددها ۰ تا ۲۵۵ هستند. کدام پرش‌ها بدون علامت مقایسه می‌کنند؟' } },
    { id: 'F10', kind: 'robot', arch: 'avr', task: 'R1', swap: [['cpi r16, 7', 'cpi r16, 5']],
      story: { en: 'The robot does not stop on the finish bar.', fa: 'ربات روی نوار پایان نمی‌ایستد.' },
      hint: { en: 'Three sensors on black: which number is that?', fa: 'وقتی هر سه سنسور روی سیاه‌اند، عدد خوانده‌شده چند است؟' } },
    { id: 'F11', kind: 'robot', arch: 'avr', task: 'R2', swap: [['  mov r21, r16\n', '']],
      story: { en: 'At a sharp corner the robot drives straight off the line.', fa: 'ربات سرِ پیچ‌های تند صاف از خط بیرون می‌رود.' },
      hint: { en: 'When the line is lost, the program asks what it saw last. Who writes that down?', fa: 'وقتی خط گم می‌شود، برنامه می‌پرسد آخرین بار چه دیده. چه کسی آن را یادداشت می‌کند؟' } }
  ];
  function taskOf(b) { var list = b.kind === 'plc' ? P.TASKS : b.kind === 'mach' ? M.TASKS : R.TASKS; return list.filter(function (x) { return x.id === b.task; })[0]; }
  // the reference without its comments (they would give the answer away)
  function clean(b) {
    var k = taskOf(b), src = b.kind === 'plc' ? k.ref : b.kind === 'mach' ? k.ref[b.arch] : R.REF[b.arch];
    if (b.kind !== 'plc') src = src.split('\n').map(function (l) { return l.replace(b.arch === 'arm' ? /\s*@.*$/ : /\s*;.*$/, ''); }).filter(function (l) { return l.trim(); }).join('\n');
    return src.replace(/\s+$/, '') + '\n';
  }
  function broken(b) { return b.swap.reduce(function (s, w) { return s.replace(w[0], w[1]); }, clean(b)); }
  // how many lines differ (order counts): lines outside the longest common subsequence, the larger side
  function changed(a, b) {
    var f = function (s) { return s.split('\n').map(function (l) { return l.replace(/\s+/g, '').toLowerCase(); }).filter(Boolean); };
    var x = f(a), y = f(b), row = [], i, j, diag, t;
    for (j = 0; j <= y.length; j++) row[j] = 0;
    for (i = 1; i <= x.length; i++) for (j = 1, diag = 0; j <= y.length; j++) { t = row[j]; row[j] = x[i - 1] === y[j - 1] ? diag + 1 : Math.max(row[j], row[j - 1]); diag = t; }
    return Math.max(x.length, y.length) - row[y.length];
  }
  // fixing the one mistake is worth three stars; rewriting more of the program is worth less
  function judge(b, src) {
    var k = taskOf(b), r = b.kind === 'plc' ? P.judge(k, src, 'il') : b.kind === 'mach' ? M.judge(b.arch, k, src) : R.judge(b.arch, k, src, 'asm');
    var solved = !!(r.stars && r.stars[0]), n = changed(broken(b), src);
    return { solved: solved, changed: n, stars: !solved ? 0 : n <= 2 ? 3 : n <= 4 ? 2 : 1, res: r };
  }
  var api = { BUGS: BUGS, taskOf: taskOf, clean: clean, broken: broken, changed: changed, judge: judge };
  if (node) module.exports = api; else root.BugHunt = api;
})(this);
