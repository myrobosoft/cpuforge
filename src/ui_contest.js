/* ui_contest.js — Contest tab: original practice problems judged on YOUR OWN CPU design, plus an archive of real contests. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, K = window.Contest, CPU = window.CPU;
  function tx(o) { return o[App.lang] || o.en; }
  function fnum(n) { return App.lang === 'fa' ? String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) : String(n); }
  App.addStr({
    tab_contest: { en: 'Contest', fa: 'مسابقه' },
    ct_title: { en: 'Contest practice', fa: 'تمرین مسابقه' },
    ct_intro: { en: 'Original problems in the style of programming olympiads. Your program is judged on the CPU YOU designed in the CPU lab: change the design and the speed, size and even the right to solve a problem change with it. Hidden tests, subtasks with partial points.',
      fa: 'مسائل اصیل به سبک المپیادهای برنامه‌نویسی. برنامهٔ تو روی همان پردازنده‌ای داوری می‌شود که خودت در آزمایشگاه CPU طراحی کرده‌ای: طراحی را عوض کنی، سرعت، اندازه و حتی امکان حل مسئله هم عوض می‌شود. تست‌های پنهان و زیرمسئله با امتیاز جزئی.' },
    ct_problems: { en: 'Problems', fa: 'مسائل' }, ct_archive: { en: 'Archive of real contests', fa: 'بایگانی مسابقه‌های واقعی' },
    ct_samples: { en: 'Samples', fa: 'نمونه‌ها' }, ct_submit: { en: '⚖ Submit', fa: '⚖ ارسال' },
    ct_in: { en: 'input', fa: 'ورودی' }, ct_exp: { en: 'expected', fa: 'انتظار' }, ct_out: { en: 'output', fa: 'خروجی' },
    ct_sub: { en: 'Subtask', fa: 'زیرمسئله' }, ct_pts: { en: 'points', fa: 'امتیاز' }, ct_verdict: { en: 'verdict', fa: 'نتیجه' },
    ct_score: { en: 'Score', fa: 'امتیاز' }, ct_best: { en: 'best', fa: 'بهترین' },
    ct_cpu: { en: 'Judged on your CPU', fa: 'داوری روی پردازندهٔ تو' },
    ct_cyc: { en: 'worst-case cycles', fa: 'بیشترین سیکل' }, ct_size: { en: 'program size', fa: 'اندازهٔ برنامه' },
    ct_gates: { en: 'gates', fa: 'گیت' }, ct_mhz: { en: 'MHz', fa: 'مگاهرتز' },
    ct_design_err: { en: 'Your CPU design cannot run this problem', fa: 'پردازندهٔ تو نمی‌تواند این مسئله را اجرا کند' },
    ct_asm_err: { en: 'Assembly error', fa: 'خطای اسمبلی' },
    ct_fail_note: { en: 'Hidden tests are not shown, only the first failing test number of each subtask.', fa: 'تست‌های پنهان نمایش داده نمی‌شوند، فقط شمارهٔ اولین تست ناموفق هر زیرمسئله.' },
    ct_in_help: { en: 'Read input with IN (one number per IN) and print with OUT. Finish with HLT.', fa: 'ورودی را با IN بخوان (هر IN یک عدد) و با OUT چاپ کن. با HLT تمام کن.' },
    ct_reset: { en: '↺ Empty', fa: '↺ خالی' },
    ct_share: { en: '📋 Copy result', fa: '📋 کپی نتیجه' }, ct_copied: { en: 'Copied', fa: 'کپی شد' },
    ct_trains: { en: 'Trains with', fa: 'تمرین برای' }, ct_note: { en: 'Eligibility (age, team, citizenship) differs per contest and per year: always check the official site.', fa: 'شرایط شرکت (سن، تیم، تابعیت) برای هر مسابقه و هر سال فرق می‌کند: همیشه سایت رسمی را ببین.' },
    ct_orig: { en: 'Problems here are original, written in the style of these contests. No real contest problem is copied; use the official links for the real archives.', fa: 'مسائل این‌جا اصیل و به سبک این مسابقه‌هاست. هیچ مسئلهٔ واقعی کپی نشده؛ برای بایگانی واقعی از لینک‌های رسمی استفاده کن.' },
    ct_kind_prog: { en: 'Programming', fa: 'برنامه‌نویسی' }, ct_kind_ctf: { en: 'Hacking / CTF', fa: 'هک / CTF' }, ct_kind_robot: { en: 'Robotics', fa: 'رباتیک' },
    ct_pb: { en: 'Personal bests (full-score runs)', fa: 'رکوردهای شخصی (اجرای با امتیاز کامل)' },
    ct_pb_none: { en: 'No full-score run yet.', fa: 'هنوز اجرای با امتیاز کامل نداری.' },
    ct_newrec: { en: 'New personal record', fa: 'رکورد شخصی جدید' },
    ct_code: { en: 'Share code', fa: 'کد اشتراک' }, ct_code_copy: { en: '🔗 Copy code', fa: '🔗 کپی کد' },
    ct_cmp: { en: 'Compare a friend’s code', fa: 'مقایسه با کد دوست' }, ct_cmp_btn: { en: 'Compare', fa: 'مقایسه' },
    ct_cmp_you: { en: 'you', fa: 'تو' }, ct_cmp_them: { en: 'them', fa: 'او' },
    ct_cmp_nofull: { en: 'Your own full-score run is needed for a fair comparison.', fa: 'برای مقایسهٔ منصفانه باید خودت هم اجرای با امتیاز کامل داشته باشی.' },
    ct_cmp_notfull: { en: 'That code is not a full-score run.', fa: 'آن کد یک اجرای با امتیاز کامل نیست.' },
    ct_cmp_note: { en: 'Codes only catch typos; they are not proof of a result.', fa: 'کد فقط اشتباه تایپی را می‌گیرد؛ گواه رسمی نتیجه نیست.' },
    ct_err_format: { en: 'Not a valid code.', fa: 'کد معتبر نیست.' }, ct_err_check: { en: 'Code has a typo (check failed).', fa: 'کد غلط تایپی دارد (بررسی ناموفق).' },
    ct_err_problem: { en: 'Unknown problem in code.', fa: 'مسئلهٔ ناشناخته در کد.' }, ct_err_score: { en: 'Impossible score in code.', fa: 'امتیاز غیرممکن در کد.' },
    ce_mine: { en: '🛠 My problems', fa: '🛠 مسائل من' }, ce_new: { en: '+ New problem', fa: '+ مسئلهٔ جدید' }, ce_import: { en: '📥 Import code', fa: '📥 وارد کردن کد' },
    ce_edit_title: { en: 'Problem editor', fa: 'ویرایشگر مسئله' }, ce_title: { en: 'Title', fa: 'عنوان' }, ce_statement: { en: 'Statement', fa: 'صورت مسئله' }, ce_bits: { en: 'Data bits needed', fa: 'بیت داده لازم' },
    ce_tests: { en: 'Tests', fa: 'تست‌ها' }, ce_ref: { en: 'Reference solution (assembly, Classic-8)', fa: 'راه‌حل مرجع (اسمبلی، Classic-8)' },
    ce_fmt: { en: 'Format: "#sample" then lines "input numbers > expected output"; "#sub 30 label" starts a subtask (points must add up to 100). A line without "> …" gets its answer from the reference.', fa: 'قالب: «#sample» و بعد خط‌هایی مثل «اعداد ورودی > خروجی مورد انتظار»؛ «#sub 30 برچسب» یک زیرمسئله می‌آغازد (مجموع امتیازها باید ۱۰۰ شود). خطی که «> …» ندارد، پاسخش را از راه‌حل مرجع می‌گیرد.' },
    ce_fill: { en: '⚡ Fill outputs from reference', fa: '⚡ پر کردن خروجی‌ها از مرجع' }, ce_save: { en: '💾 Save', fa: '💾 ذخیره' }, ce_try: { en: '▶ Solve it', fa: '▶ حل کن' }, ce_del: { en: '🗑 Delete', fa: '🗑 حذف' },
    ce_edit: { en: '✏ Edit', fa: '✏ ویرایش' }, ce_saved: { en: 'Saved', fa: 'ذخیره شد' }, ce_ok: { en: 'Problem is valid.', fa: 'مسئله معتبر است.' },
    ce_codeof: { en: 'Share code (contains the hidden tests — share only with people you want to give the full problem)', fa: 'کد اشتراک (تست‌های پنهان هم در آن است؛ فقط به کسی بده که می‌خواهی مسئلهٔ کامل را داشته باشد)' },
    ce_pasteHere: { en: 'Paste a code starting with CFP1.', fa: 'کدی که با CFP1. شروع می‌شود را بچسبان' }, ce_load: { en: 'Load', fa: 'بارگذاری' }, ce_imported: { en: 'Problem imported', fa: 'مسئله وارد شد' },
    ce_confirm_del: { en: 'Delete this problem and its saved solution?', fa: 'این مسئله و پاسخ ذخیره‌شده‌اش پاک شود؟' }, ce_line: { en: 'line', fa: 'خط' },
    ce_e_number: { en: 'a number must be a whole number from 0 to {max} (got "{v}")', fa: 'عدد باید صحیح از ۰ تا {max} باشد ("{v}" داده شد)' },
    ce_e_directive: { en: 'unknown # directive', fa: 'دستور # ناشناخته' }, ce_e_nosection: { en: 'put #sample or #sub before the tests', fa: 'پیش از تست‌ها #sample یا #sub بگذار' },
    ce_e_arrow: { en: 'only one ">" per line', fa: 'در هر خط فقط یک «>»' }, ce_e_toomany: { en: 'too many numbers in this line', fa: 'اعداد این خط خیلی زیاد است' },
    ce_e_nosample: { en: 'add at least one #sample test', fa: 'دست‌کم یک تست #sample بگذار' }, ce_e_toomanysamples: { en: 'at most 5 samples', fa: 'حداکثر ۵ نمونه' },
    ce_e_nosub: { en: 'add at least one #sub', fa: 'دست‌کم یک #sub بگذار' }, ce_e_toomanysubs: { en: 'at most 5 subtasks', fa: 'حداکثر ۵ زیرمسئله' },
    ce_e_emptysub: { en: 'subtask {n} has no tests', fa: 'زیرمسئلهٔ {n} تست ندارد' }, ce_e_toomanytests: { en: 'subtask {n} has too many tests (max 12)', fa: 'زیرمسئلهٔ {n} تست زیادی دارد (حداکثر ۱۲)' },
    ce_e_pts: { en: 'subtask {n}: points must be 1–100', fa: 'زیرمسئلهٔ {n}: امتیاز باید ۱ تا ۱۰۰ باشد' }, ce_e_total100: { en: 'points add up to {total}, must be 100', fa: 'مجموع امتیازها {total} است، باید ۱۰۰ باشد' },
    ce_e_toolong: { en: 'tests text is too long', fa: 'متن تست‌ها خیلی بلند است' }, ce_e_noref: { en: 'needs "> expected" or a reference solution', fa: 'یا «> خروجی» بنویس یا راه‌حل مرجع بده' },
    ce_e_noexpect: { en: 'expected output is missing (use ⚡ with a reference)', fa: 'خروجی مورد انتظار نیست (⚡ با راه‌حل مرجع را بزن)' },
    ce_e_refasm: { en: 'reference does not assemble: {why}', fa: 'راه‌حل مرجع اسمبل نشد: {why}' }, ce_e_refrun: { en: 'reference failed or did not stop: {why}', fa: 'راه‌حل مرجع خراب شد یا متوقف نشد: {why}' },
    ce_e_refdiff: { en: 'reference prints "{got}" here, not what you wrote', fa: 'مرجع اینجا «{got}» چاپ می‌کند، نه آنچه نوشتی' },
    ce_e_title: { en: 'title is missing or too long (max 60)', fa: 'عنوان نیست یا بلند است (حداکثر ۶۰)' }, ce_e_statement: { en: 'statement is missing or too long (max 800)', fa: 'صورت مسئله نیست یا بلند است (حداکثر ۸۰۰)' }, ce_e_bits: { en: 'data bits must be 4–8', fa: 'بیت داده باید ۴ تا ۸ باشد' },
    ce_x_format: { en: 'Not a valid problem code.', fa: 'کد مسئلهٔ معتبر نیست.' }, ce_x_check: { en: 'Code has a typo (check failed).', fa: 'کد غلط تایپی دارد (بررسی ناموفق).' }, ce_x_invalid: { en: 'The code does not describe a valid problem.', fa: 'کد یک مسئلهٔ معتبر را نمی‌رساند.' },
    mn_lang: { en: 'Language', fa: 'زبان' }, mn_asm: { en: 'Assembly', fa: 'اسمبلی' }, mn_mini: { en: 'Mini (compiled for your CPU)', fa: 'Mini (برای CPU تو کامپایل می‌شود)' },
    mn_help: { en: 'Mini: x = expr; out(expr); x = in(); if (c) { } else { } while (c) { }. Operators + - & | ^, constant shifts << >>, comparisons == != < <= > >=, ! && ||. Variables live in registers; the compiler writes assembly for your design and tells you if it lacks an instruction.', fa: 'Mini: ‎x = expr; ‎out(expr); ‎x = in(); ‎if (c) { } else { } ‎while (c) { }. عملگرها + - & | ^، شیفت ثابت << >>، مقایسه‌ها == != < <= > >=، و ! && ||. متغیرها در ثبات‌ها هستند؛ کامپایلر برای طراحی تو اسمبلی می‌نویسد و اگر دستوری کم باشد می‌گوید.' },
    mn_compiled: { en: 'Compiled assembly', fa: 'اسمبلی کامپایل‌شده' }, mn_vs: { en: 'Hand-written reference: {c} cycles, {s} bytes', fa: 'مرجع دست‌نویس: {c} چرخه، {s} بایت' },
    mn_e_char: { en: 'unexpected character "{c}"', fa: 'نویسهٔ غیرمنتظره «{c}»' }, mn_e_expect: { en: 'expected "{v}" but found "{got}"', fa: 'انتظار «{v}» بود ولی «{got}» آمد' },
    mn_e_expr: { en: 'expected a value but found "{got}"', fa: 'انتظار مقدار بود ولی «{got}» آمد' }, mn_e_stmt: { en: 'a statement cannot start with "{got}"', fa: 'دستور نمی‌تواند با «{got}» شروع شود' },
    mn_e_shiftconst: { en: 'shift amount must be a constant number', fa: 'مقدار شیفت باید عدد ثابت باشد' }, mn_e_undef: { en: 'variable "{name}" is used before it gets a value', fa: 'متغیر «{name}» پیش از مقدارگرفتن استفاده شد' },
    mn_e_regs: { en: '{vars} variables but this CPU has only {regs} registers (one must stay free for temporaries)', fa: '{vars} متغیر داری ولی این CPU فقط {regs} ثبات دارد (یکی باید برای موقت‌ها آزاد بماند)' },
    mn_e_complex: { en: 'expression too complex for the free registers — split it into steps', fa: 'عبارت برای ثبات‌های آزاد خیلی پیچیده است — آن را به چند مرحله بشکن' },
    mn_e_range: { en: 'number {v} does not fit (max {max})', fa: 'عدد {v} جا نمی‌شود (حداکثر {max})' }, mn_e_missing: { en: 'your CPU has no {op} instruction — add it in the CPU designer or write it another way', fa: 'CPU تو دستور {op} ندارد — در طراح CPU اضافه‌اش کن یا طور دیگری بنویس' },
    mn_e_internal: { en: 'internal compiler error: {why}', fa: 'خطای داخلی کامپایلر: {why}' },
    pk_btn: { en: '📦 Challenge packs', fa: '📦 بسته‌های چالش' }, pk_title: { en: 'Challenge packs', fa: 'بسته‌های چالش' },
    pk_intro: { en: 'A pack is one JSON file with several of your problems — hand it to a class or a friend. Importing adds them to “My problems”. Packs contain the hidden tests but never reference solutions.', fa: 'بسته یک فایل JSON با چند مسئلهٔ توست — به کلاس یا دوستت بده. وارد کردن، مسئله‌ها را به «مسائل من» اضافه می‌کند. بسته تست‌های پنهان را دارد ولی هرگز راه‌حل مرجع را ندارد.' },
    pk_export: { en: 'Export', fa: 'صادر کردن' }, pk_import: { en: 'Import', fa: 'وارد کردن' }, pk_name: { en: 'Pack title', fa: 'عنوان بسته' }, pk_author: { en: 'Author', fa: 'نویسنده' },
    pk_none: { en: 'No valid problems yet — create one with “+ New problem”.', fa: 'هنوز مسئلهٔ معتبری نداری — با «+ مسئلهٔ جدید» بساز.' }, pk_dl: { en: '📤 Download pack', fa: '📤 دانلود بسته' }, pk_sample: { en: '📄 Download a sample pack (3 problems)', fa: '📄 دانلود بستهٔ نمونه (۳ مسئله)' },
    pk_pick: { en: 'Pick at least one problem.', fa: 'دست‌کم یک مسئله انتخاب کن.' }, pk_file: { en: 'Choose a pack file', fa: 'فایل بسته را انتخاب کن' }, pk_paste: { en: 'or paste the JSON here', fa: 'یا JSON را اینجا بچسبان' }, pk_load: { en: 'Import', fa: 'وارد کن' },
    pk_added: { en: '{n} problems added from “{t}”', fa: '{n} مسئله از «{t}» اضافه شد' }, pk_skipped: { en: 'Skipped problem {i} “{t}”: {why}', fa: 'مسئلهٔ {i} «{t}» رد شد: {why}' },
    pk_x_format: { en: 'Not a CPU Forge pack file.', fa: 'فایل بستهٔ کارگاه پردازنده نیست.' }, pk_x_check: { en: 'The file was changed or damaged (check failed).', fa: 'فایل تغییر کرده یا خراب است (بررسی ناموفق).' }, pk_x_count: { en: 'A pack must hold 1–30 problems.', fa: 'بسته باید ۱ تا ۳۰ مسئله داشته باشد.' }, pk_x_size: { en: 'File too large.', fa: 'فایل خیلی بزرگ است.' },
    as_track: { en: '🔧 Write your own assembler', fa: '🔧 اسمبلر خودت را بنویس' },
    as_intro: { en: 'Your program receives the TEXT of a VM8 program (one ASCII code per IN, ending with 0) and must print the machine code bytes — exactly what the host assembler produces.', fa: 'برنامهٔ تو «متن» یک برنامهٔ VM8 را می‌گیرد (هر IN یک کد ASCII و پایان با ۰) و باید بایت‌های کد ماشین را چاپ کند — دقیقاً همان‌چیزی که اسمبلر میزبان می‌سازد.' },
    ct_open: { en: 'Open', fa: 'باز کن' }
  });

  var S = null, listBox, mainBox, root;
  App.missionOf.contest = function () { return S && S.id; };
  function st() { App.save.contest = App.save.contest || {}; App.save.contestCode = App.save.contestCode || {}; return App.save.contest; }
  function cfg() { return App.save.cfg ? App.save.cfg : CPU.PRESETS.classic8; }
  function customs() { App.save.customProblems = App.save.customProblems || []; return App.save.customProblems; }
  function customDraft(id) { return customs().filter(function (d) { return d.id === id; })[0] || null; }
  function customProb(id) { var d = customDraft(id); if (!d) return null; var r = window.Custom.toProblem(d, id); return r.ok ? r.problem : null; }
  function prob() { return K.PROBLEMS.filter(function (p) { return p.id === S.id; })[0] || window.AsmTrack.PROBLEMS.filter(function (p) { return p.id === S.id; })[0] || customProb(S.id); }
  function newCustomId() { App.save.customSeq = (App.save.customSeq || 0) + 1; return 'U' + App.save.customSeq; }
  function miniErr(e) { var m = t('mn_e_' + e.code), p = e.p || {}; Object.keys(p).forEach(function (k) { m = m.split('{' + k + '}').join(String(p[k])); }); return (e.line ? t('ce_line') + ' ' + e.line + ': ' : '') + m; }
  function langOf(id) { App.save.contestLang = App.save.contestLang || {}; return App.save.contestLang[id] === 'mini' ? 'mini' : 'asm'; }
  function errText(e) { var m = t('ce_e_' + e.code), p = e.p || {}; Object.keys(p).forEach(function (k) { m = m.split('{' + k + '}').join(String(p[k])); }); return (e.line ? t('ce_line') + ' ' + e.line + ': ' : '') + m; }
  function total() { var s = 0, m = 0; K.PROBLEMS.forEach(function (p) { s += (st()[p.id] && st()[p.id].best) || 0; m += p.maxPoints; }); return [s, m]; }

  function list() {
    var tt = total(), box = h('div', { class: 'panel' }, h('h3', { text: '🏆 ' + t('ct_problems') }),
      h('div', { class: 'dim', 'data-ct-total': tt[0], text: t('ct_score') + ': ' + fnum(tt[0]) + ' / ' + fnum(tt[1]) }));
    var lst = h('div', { class: 'mlist' });
    K.PROBLEMS.forEach(function (p) {
      var b = (st()[p.id] && st()[p.id].best) || 0;
      lst.appendChild(h('button', { class: 'mitem' + (S.view === 'p' && S.id === p.id ? ' on' : ''), 'data-ct': p.id, onclick: function () { S.view = 'p'; S.id = p.id; S.res = null; draw(); } },
        h('span', { text: p.id + ' · ' + tx(p.title) + ' ' }, h('span', { class: 'dim', 'data-lv': App.dots(p.id), title: t('lv_tip'), text: App.dots(p.id) })), h('span', { class: 'st', text: fnum(b) + '/' + fnum(p.maxPoints) + (b === p.maxPoints ? ' ✓' : '') })));
    });
    lst.appendChild(h('h4', { text: t('as_track') }));
    window.AsmTrack.PROBLEMS.forEach(function (p) {
      var b = (st()[p.id] && st()[p.id].best) || 0;
      lst.appendChild(h('button', { class: 'mitem' + (S.view === 'p' && S.id === p.id ? ' on' : ''), 'data-ct': p.id, onclick: function () { S.view = 'p'; S.id = p.id; S.res = null; draw(); } },
        h('span', { text: p.id + ' · ' + tx(p.title) + ' ' }, h('span', { class: 'dim', 'data-lv': App.dots(p.id), title: t('lv_tip'), text: App.dots(p.id) })), h('span', { class: 'st', text: fnum(b) + '/' + fnum(p.maxPoints) + (b === p.maxPoints ? ' ✓' : '') })));
    });
    lst.appendChild(h('h4', { text: t('ce_mine') }));
    var lastPack = null;
    customs().forEach(function (d) {
      if ((d.pack || '') !== (lastPack || '')) { lastPack = d.pack || ''; if (lastPack) lst.appendChild(h('div', { class: 'dim', text: '📦 ' + lastPack })); }
      var b = (st()[d.id] && st()[d.id].best) || 0;
      lst.appendChild(h('button', { class: 'mitem' + ((S.view === 'p' || S.view === 'e') && S.id === d.id ? ' on' : ''), 'data-ct': d.id, onclick: function () { S.id = d.id; S.view = customProb(d.id) ? 'p' : 'e'; S.res = null; draw(); } },
        h('span', { text: d.id + ' · ' + d.title }), h('span', { class: 'st', text: fnum(b) + '/100' + (b === 100 ? ' ✓' : '') })));
    });
    lst.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'ghost', 'data-ce-new': '1', text: t('ce_new'), onclick: function () {
      var id = newCustomId(); customs().push({ id: id, title: '', statement: '', bits: 8, tests: '#sample\n3 > 6\n#sub 100 all\n1 > 2\n', ref: '  IN R0\n  SHL R0\n  OUT R0\n  HLT\n' }); App.persist(); S.id = id; S.view = 'e'; draw();
    } }), h('button', { class: 'ghost', 'data-ce-import': '1', text: t('ce_import'), onclick: function () { S.view = 'i'; draw(); } }), h('button', { class: 'ghost', 'data-ct-packs': '1', text: t('pk_btn'), onclick: function () { S.view = 'k'; draw(); } })));
    lst.appendChild(h('button', { class: 'mitem' + (S.view === 'a' ? ' on' : ''), 'data-ct': 'archive', onclick: function () { S.view = 'a'; draw(); } }, h('span', { text: '📚 ' + t('ct_archive') })));
    box.appendChild(lst);
    return box;
  }

  function pbView(p) {
    var e = st()[p.id] || {}, box = h('div', { class: 'dim', 'data-ct-pb': p.id, style: 'direction:ltr' });
    if (e.cyc == null) { box.style.direction = ''; box.textContent = '🏅 ' + t('ct_pb') + ': ' + t('ct_pb_none'); return box; }
    box.textContent = '🏅 ' + t('ct_pb') + ': ' + t('ct_cyc') + ' ' + e.cyc + ' · ' + t('ct_size') + ' ' + e.size + ' · ' + e.gates + ' ' + t('ct_gates');
    return box;
  }
  function compareView(p, resBox) {
    var inp = h('input', { type: 'text', class: 'asmbox', 'aria-label': App.t('a11y_cmp'), 'data-ct-cmp-in': '1', placeholder: 'CF1-' + p.id + '-…', style: 'direction:ltr;min-height:0' }), out = h('div', { 'data-ct-cmp-out': '1' });
    function go() {
      out.innerHTML = ''; var q = K.parseCode(inp.value);
      if (!q.ok) { out.appendChild(h('div', { class: 'msg bad', text: t('ct_err_' + q.error) })); return; }
      if (q.rec.id !== p.id) { out.appendChild(h('div', { class: 'msg bad', text: t('ct_err_problem') + ' (' + q.rec.id + ')' })); return; }
      if (q.rec.score !== p.maxPoints) { out.appendChild(h('div', { class: 'msg bad', text: t('ct_cmp_notfull') })); return; }
      var c = K.compareRec(st()[p.id], q.rec, p);
      if (!c.fullBoth) { out.appendChild(h('div', { class: 'msg', text: t('ct_cmp_nofull') })); return; }
      var tb = h('table', { class: 'tt', style: 'direction:ltr' }, h('tr', null, h('th', { text: '' }), h('th', { text: t('ct_cmp_you') }), h('th', { text: t('ct_cmp_them') }), h('th', { text: 'Δ' })));
      c.rows.forEach(function (r) { tb.appendChild(h('tr', { 'data-cmp': r.k, class: r.delta < 0 ? 'pass' : r.delta > 0 ? 'fail' : '' }, h('td', { text: t(r.k === 'cyc' ? 'ct_cyc' : r.k === 'size' ? 'ct_size' : 'ct_gates') }), h('td', { text: String(r.mine) }), h('td', { text: String(r.theirs) }), h('td', { text: (r.delta > 0 ? '+' : '') + r.delta }))); });
      out.appendChild(tb);
    }
    return h('div', { class: 'brief' }, h('h4', { text: '🤝 ' + t('ct_cmp') }), h('div', { class: 'row wrap' }, inp, h('button', { class: 'ghost', 'data-ct-cmp': '1', text: t('ct_cmp_btn'), onclick: go })), out, h('div', { class: 'dim', text: t('ct_cmp_note') }));
  }

  function verdictCell(v) { return h('td', { class: v === 'AC' ? 'okc' : 'badc', text: v }); }

  function resultView(r, p) {
    var box = h('div', { 'data-ct-res': '1' });
    if (r.stage === 'design') { box.appendChild(h('div', { class: 'msg bad', text: t('ct_design_err') + ': ' + r.errors.map(function (e) { return e.en; }).join(' | ') })); return box; }
    if (r.stage === 'asm') { box.appendChild(h('div', { class: 'msg bad', text: t('ct_asm_err') + ': ' + r.errors.map(function (e) { return (e.line ? 'L' + e.line + ' ' : '') + (e.en || ''); }).join(' | ') })); return box; }
    var tb = h('table', { class: 'tt', style: 'direction:ltr' });
    tb.appendChild(h('tr', null, h('th', { text: t('ct_sub') }), h('th', { text: t('ct_pts') }), h('th', { text: t('ct_verdict') }), h('th', { text: '' })));
    r.subtasks.forEach(function (s) {
      tb.appendChild(h('tr', { class: s.verdict === 'AC' ? 'pass' : 'fail', 'data-sub': s.n }, h('td', { text: s.n + ' · ' + tx(s.label) }), h('td', { text: s.got + '/' + s.pts }), verdictCell(s.verdict),
        h('td', { text: s.verdict === 'AC' ? s.passed + '/' + s.tests : '#' + s.firstBad })));
    });
    box.appendChild(h('div', { style: 'overflow-x:auto' }, tb));
    box.appendChild(h('div', { class: 'msg ' + (r.ok ? 'good' : ''), 'data-ct-score': r.score, text: t('ct_score') + ': ' + fnum(r.score) + ' / ' + fnum(r.max) }));
    box.appendChild(h('div', { class: 'dim', style: 'direction:ltr', text: t('ct_cpu') + ' "' + (cfg().name || '') + '" · ' + t('ct_cyc') + ' ' + r.cycles + ' · ' + t('ct_size') + ' ' + r.size + ' · ' + r.cost.gates + ' ' + t('ct_gates') + ' · ' + (r.cost.mhz && r.cost.mhz.toFixed ? r.cost.mhz.toFixed(1) : r.cost.mhz) + ' ' + t('ct_mhz') }));
    box.appendChild(h('div', { class: 'dim', text: t('ct_fail_note') }));
    var txt = 'CPU Forge ' + p.id + ' ' + r.score + '/' + r.max + ' | ' + cfg().name + ' | ' + r.cycles + ' cyc | ' + r.size + ' words | ' + r.cost.gates + ' gates';
    if (r.beat && r.beat.length) box.appendChild(h('div', { class: 'msg good', 'data-ct-newrec': r.beat.join(','), text: '🏅 ' + t('ct_newrec') + ': ' + r.beat.map(function (k) { return k === 'score' ? t('ct_score') : t(k === 'cyc' ? 'ct_cyc' : k === 'size' ? 'ct_size' : 'ct_gates'); }).join(', ') }));
    var code = (p.custom || p.noShare) ? null : K.makeCode(p.id, r);
    if (code) box.appendChild(h('div', { class: 'row wrap', style: 'direction:ltr' }, h('code', { 'data-ct-code-val': code, text: code }), h('button', { class: 'ghost', 'data-ct-code-copy': '1', text: t('ct_code_copy'), onclick: function () { try { App.copy(code); } catch (e) {} App.toast(t('ct_copied')); } })));
    box.appendChild(h('button', { class: 'ghost', text: t('ct_share'), onclick: function () { try { App.copy(txt); } catch (e) {} App.toast(t('ct_copied')); } }));
    return box;
  }

  function problemView(p) {
    var box = h('div', { class: 'panel chpanel', 'data-ctpanel': p.id });
    box.appendChild(h('h3', { text: p.id + ' · ' + tx(p.title) }));
    if (p.track) box.appendChild(h('div', { class: 'dim', 'data-as-intro': '1', text: t('as_intro') }));
    if (p.custom) box.appendChild(h('button', { class: 'ghost', 'data-ce-edit': '1', text: t('ce_edit'), onclick: function () { S.view = 'e'; draw(); } }));
    box.appendChild(h('p', { text: tx(p.statement) }));
    box.appendChild(h('p', { class: 'dim', text: t('ct_in_help') + ' (≥ ' + fnum(p.minBits) + ' bit)' }));
    var tb = h('table', { class: 'tt', style: 'direction:ltr' });
    tb.appendChild(h('tr', null, h('th', { text: t('ct_samples') + ' · ' + t('ct_in') }), h('th', { text: t('ct_exp') })));
    p.samples.forEach(function (s) { tb.appendChild(h('tr', null, h('td', { text: s.input.join(' ') }), h('td', { text: s.expectOut.join(' ') }))); });
    box.appendChild(h('div', { style: 'overflow-x:auto' }, tb));
    var sub = h('ul', { class: 'dim' }); p.subtasks.forEach(function (s, i) { sub.appendChild(h('li', { text: (i + 1) + ') ' + tx(s.label) + ' — ' + s.pts + ' ' + t('ct_pts') })); });
    box.appendChild(sub);
    var lang = langOf(p.id), ta = h('textarea', { class: 'asmbox', 'data-ct-code': '1', 'aria-label': 'code', spellcheck: 'false', rows: 16 });
    App.save.contestMini = App.save.contestMini || {};
    function store() { return lang === 'mini' ? App.save.contestMini : App.save.contestCode; }
    ta.value = store()[p.id] != null ? store()[p.id] : '';
    ta.addEventListener('input', function () { store()[p.id] = ta.value; App.persist(); });
    var langSel = h('select', { 'data-ct-lang': '1' }, h('option', { value: 'asm', text: t('mn_asm') }), h('option', { value: 'mini', text: t('mn_mini') })); langSel.value = lang;
    langSel.onchange = function () { App.save.contestLang = App.save.contestLang || {}; App.save.contestLang[p.id] = langSel.value; App.persist(); S.res = null; draw(); };
    var resBox = App.live(h('div')), pbBox = h('div'); pbBox.appendChild(pbView(p));
    if (S.res) resBox.appendChild(resultView(S.res, p));
    function submit() {
      var src = ta.value, compiled = null;
      if (lang === 'mini') {
        compiled = window.Mini.compile(src, cfg());
        if (!compiled.ok) {
          S.res = null; resBox.innerHTML = ''; var ul = h('ul', { 'data-ct-minierr': '1', style: 'color:var(--bad)' }); compiled.errors.slice(0, 10).forEach(function (e) { ul.appendChild(h('li', { text: miniErr(e) })); }); resBox.appendChild(ul); return;
        }
        src = compiled.asm;
      }
      var r = K.judge(p, cfg(), src); S.res = r;
      if (r.stage === 'run') { var u = K.updateRecord(st()[p.id], p, r); var prevBest = (st()[p.id] && st()[p.id].best) || 0; st()[p.id] = u.store; r.beat = u.beat; App.persist(); App.won(r.score >= p.maxPoints ? 3 : 0, prevBest >= p.maxPoints ? 3 : 0); if (r.score >= p.maxPoints && !p.custom && App.dailyDone) App.dailyDone(p.id); if (r.score < p.maxPoints) App.sfx(r.score > 0 ? 'ok' : 'fail'); }
      resBox.innerHTML = ''; resBox.appendChild(resultView(r, p));
      if (compiled) {
        var det = h('details', { 'data-ct-compiled': '1' }, h('summary', { text: t('mn_compiled') }), h('pre', { class: 'asmbox', style: 'direction:ltr;white-space:pre', text: compiled.asm }));
        var ref = K.REF[p.id]; if (ref && !p.custom) { var rr = K.judge(p, cfg(), ref); if (rr.stage === 'run') det.appendChild(h('div', { class: 'dim', text: t('mn_vs').replace('{c}', rr.cycles).replace('{s}', rr.size) })); }
        resBox.appendChild(det);
      }
      pbBox.innerHTML = ''; pbBox.appendChild(pbView(p)); drawList();
    }
    box.appendChild(h('div', { class: 'row wrap' }, h('label', { class: 'row' }, h('span', { class: 'dim', text: t('mn_lang') }), langSel)));
    if (lang === 'mini') box.appendChild(h('div', { class: 'dim', text: t('mn_help') }));
    box.appendChild(ta);
    box.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-ct-submit': '1', text: t('ct_submit'), onclick: submit }),
      h('button', { class: 'ghost', text: t('ct_reset'), onclick: function () { ta.value = ''; App.save.contestCode[p.id] = ''; App.persist(); } })));
    box.appendChild(resBox); box.appendChild(pbBox); if (!p.custom && !p.noShare) box.appendChild(compareView(p, resBox));
    return box;
  }


  function editorView(id) {
    var d = customDraft(id), box = h('div', { class: 'panel chpanel', 'data-ctpanel': 'editor' }, h('h3', { text: t('ce_edit_title') + ' · ' + id })), C = window.Custom;
    var title = h('input', { type: 'text', 'data-ce-title': '1', maxlength: 60, value: d.title, style: 'width:100%' }), st0 = h('textarea', { 'data-ce-statement': '1', rows: 4, maxlength: 800, style: 'width:100%' }),
      bits = h('select', { 'data-ce-bits': '1' }), tests = h('textarea', { class: 'asmbox', 'data-ce-tests': '1', rows: 12, spellcheck: 'false', style: 'direction:ltr' }), ref = h('textarea', { class: 'asmbox', 'data-ce-ref': '1', rows: 8, spellcheck: 'false' }),
      msg = h('div', { 'data-ce-msg': '1' }), codeBox = h('div');
    st0.value = d.statement; tests.value = d.tests; ref.value = d.ref || '';
    [4, 5, 6, 7, 8].forEach(function (b) { bits.appendChild(h('option', { value: b, text: String(b) })); }); bits.value = d.bits;
    function read() { d.title = title.value; d.statement = st0.value; d.bits = +bits.value; d.tests = tests.value; d.ref = ref.value; }
    function report(errs, okText) {
      msg.innerHTML = '';
      if (errs.length) { var ul = h('ul', { class: 'dim', style: 'color:var(--bad)' }); errs.slice(0, 12).forEach(function (e) { ul.appendChild(h('li', { text: errText(e) })); }); msg.appendChild(ul); }
      else if (okText) msg.appendChild(h('div', { class: 'msg good', text: okText }));
    }
    function showCode() {
      codeBox.innerHTML = ''; var r = C.toProblem(d, id);
      if (r.ok) { var code = C.encode(d); codeBox.appendChild(h('div', { class: 'dim', text: t('ce_codeof') })); codeBox.appendChild(h('div', { class: 'row wrap', style: 'direction:ltr' }, h('code', { 'data-ce-code': code, style: 'word-break:break-all', text: code.length > 120 ? code.slice(0, 117) + '…' : code }), h('button', { class: 'ghost', 'data-ce-copy': '1', text: t('ct_code_copy'), onclick: function () { try { App.copy(code); } catch (e) {} App.toast(t('ct_copied')); } }))); }
    }
    function save() { read(); App.persist(); var r = C.toProblem(d, id); report(r.ok ? [] : r.errors, t('ce_ok')); showCode(); drawList(); return r.ok; }
    function fill() { read(); var f = C.fillExpected(d.tests, d.bits, d.ref); if (f.text !== d.tests) { d.tests = f.text; tests.value = f.text; } App.persist(); report(f.errors, t('ce_ok')); showCode(); }
    box.appendChild(h('label', null, h('div', { class: 'dim', text: t('ce_title') }), title));
    box.appendChild(h('label', null, h('div', { class: 'dim', text: t('ce_statement') }), st0));
    box.appendChild(h('label', { class: 'row' }, h('span', { class: 'dim', text: t('ce_bits') }), bits));
    box.appendChild(h('div', { class: 'dim', text: t('ce_fmt') })); box.appendChild(h('label', null, h('div', { class: 'dim', text: t('ce_tests') }), tests));
    box.appendChild(h('label', null, h('div', { class: 'dim', text: t('ce_ref') }), ref));
    box.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'ghost', 'data-ce-fill': '1', text: t('ce_fill'), onclick: fill }), h('button', { class: 'primary', 'data-ce-save': '1', text: t('ce_save'), onclick: save }),
      h('button', { class: 'ghost', 'data-ce-try': '1', text: t('ce_try'), onclick: function () { if (save()) { S.view = 'p'; S.res = null; draw(); } } }),
      h('button', { class: 'ghost', 'data-ce-del': '1', text: t('ce_del'), onclick: function () { if (!window.confirm(t('ce_confirm_del'))) return; App.save.customProblems = customs().filter(function (x) { return x.id !== id; }); delete st()[id]; delete App.save.contestCode[id]; App.persist(); S.view = 'p'; S.id = 'P1'; draw(); } })));
    box.appendChild(msg); box.appendChild(codeBox); showCode();
    return box;
  }

  function importView() {
    var box = h('div', { class: 'panel chpanel', 'data-ctpanel': 'import' }, h('h3', { text: t('ce_import') })), inp = h('textarea', { class: 'asmbox', 'data-ce-in': '1', rows: 4, placeholder: t('ce_pasteHere'), style: 'direction:ltr' }), out = h('div');
    box.appendChild(inp);
    box.appendChild(h('button', { class: 'primary', 'data-ce-load': '1', text: t('ce_load'), onclick: function () {
      out.innerHTML = ''; var r = window.Custom.decode(inp.value);
      if (!r.ok) { out.appendChild(h('div', { class: 'msg bad', text: t('ce_x_' + r.error) })); if (r.errors) r.errors.slice(0, 5).forEach(function (e) { out.appendChild(h('div', { class: 'dim', text: errText(e) })); }); return; }
      var id = newCustomId(); customs().push({ id: id, title: r.draft.title, statement: r.draft.statement, bits: r.draft.bits, tests: r.draft.tests, ref: '' }); App.persist(); App.toast(t('ce_imported')); S.id = id; S.view = 'p'; S.res = null; draw();
    } }));
    box.appendChild(out); return box;
  }


  function download(name, text) {
    var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function packView() {
    var C = window.Custom, box = h('div', { class: 'panel chpanel', 'data-ctpanel': 'packs' }, h('h3', { text: t('pk_title') }), h('p', { class: 'dim', text: t('pk_intro') }));
    // export
    var exp = h('div', { class: 'brief' }, h('h4', { text: '📤 ' + t('pk_export') })), valid = customs().filter(function (d) { return window.Custom.toProblem(d, d.id).ok; }), checks = [];
    var nm = h('input', { type: 'text', 'data-pk-title': '1', maxlength: 60, placeholder: t('pk_name'), style: 'width:100%' }), au = h('input', { type: 'text', 'data-pk-author': '1', maxlength: 60, placeholder: t('pk_author'), style: 'width:100%' }), msg = h('div');
    exp.appendChild(nm); exp.appendChild(au);
    if (!valid.length) exp.appendChild(h('div', { class: 'dim', text: t('pk_none') }));
    valid.forEach(function (d) { var cb = h('input', { type: 'checkbox', 'data-pk-pick': d.id, checked: true }); checks.push([cb, d]); exp.appendChild(h('label', { class: 'row' }, cb, h('span', { text: d.id + ' · ' + d.title }))); });
    exp.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-pk-dl': '1', text: t('pk_dl'), onclick: function () {
      var picked = checks.filter(function (x) { return x[0].checked; }).map(function (x) { return x[1]; }); msg.innerHTML = '';
      if (!picked.length) { msg.appendChild(h('div', { class: 'msg bad', text: t('pk_pick') })); return; }
      download('CPU-Forge-pack.json', C.packExport(picked, { title: nm.value, author: au.value }));
    } }), h('button', { class: 'ghost', 'data-pk-sample': '1', text: t('pk_sample'), onclick: function () { download('CPU-Forge-starter-pack.json', C.samplePack()); } })));
    exp.appendChild(msg); box.appendChild(exp);
    // import
    var imp = h('div', { class: 'brief' }, h('h4', { text: '📥 ' + t('pk_import') })), file = h('input', { type: 'file', accept: '.json,application/json', 'data-pk-file': '1' }), ta = h('textarea', { class: 'asmbox', 'data-pk-text': '1', rows: 5, placeholder: t('pk_paste'), style: 'direction:ltr' }), out = h('div', { 'data-pk-out': '1' });
    file.onchange = function () { var f = file.files && file.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { ta.value = String(fr.result || ''); }; fr.readAsText(f); };
    imp.appendChild(h('div', { class: 'dim', text: t('pk_file') })); imp.appendChild(file); imp.appendChild(ta);
    imp.appendChild(h('button', { class: 'primary', 'data-pk-load': '1', text: t('pk_load'), onclick: function () {
      out.innerHTML = ''; var r = C.packImport(ta.value);
      if (!r.ok) { out.appendChild(h('div', { class: 'msg bad', text: t('pk_x_' + r.error) })); return; }
      r.items.forEach(function (it) { customs().push({ id: newCustomId(), title: it.draft.title, statement: it.draft.statement, bits: it.draft.bits, tests: it.draft.tests, ref: '', pack: r.title || '' }); });
      App.persist(); drawList();
      out.appendChild(h('div', { class: 'msg good', 'data-pk-added': r.items.length, text: t('pk_added').replace('{n}', r.items.length).replace('{t}', r.title) }));
      r.skipped.forEach(function (sk) { out.appendChild(h('div', { class: 'dim', style: 'color:var(--bad)', text: t('pk_skipped').replace('{i}', sk.index).replace('{t}', sk.title).replace('{why}', sk.errors.slice(0, 2).map(errText).join('; ')) })); });
    } })); imp.appendChild(out); box.appendChild(imp);
    return box;
  }

  function archiveView() {
    var box = h('div', { class: 'panel chpanel', 'data-ctpanel': 'archive' }, h('h3', { text: '📚 ' + t('ct_archive') }),
      h('div', { class: 'msg', text: t('ct_orig') }), h('div', { class: 'msg', text: '⚠ ' + t('ct_note') }));
    K.ARCHIVE.forEach(function (a) {
      var c = h('div', { class: 'brief', 'data-arch': a.id }, h('h4', { text: tx(a.name) }), h('span', { class: 'badge', text: t('ct_kind_' + a.kind) }), h('p', { text: tx(a.about) }));
      if (a.links.length) { var row = h('div', { class: 'row wrap' }); a.links.forEach(function (l) { row.appendChild(h('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer', text: '🔗 ' + l.label })); }); c.appendChild(row); }
      if (a.trains.length) c.appendChild(h('div', { class: 'dim', text: t('ct_trains') + ': ' + a.trains.join(', ') }));
      box.appendChild(c);
    });
    return box;
  }

  function drawList() { var n = list(); listBox.replaceWith(n); listBox = n; }
  function draw() { var n = S.view === 'a' ? archiveView() : S.view === 'i' ? importView() : S.view === 'k' ? packView() : S.view === 'e' && customDraft(S.id) ? editorView(S.id) : problemView(prob() || K.PROBLEMS[0]); mainBox.replaceWith(n); mainBox = n; drawList(); }

  function mount(main) {
    st(); S = { view: 'p', id: 'P1', res: null };
    if (App.save.ctOpen) { S.id = App.save.ctOpen; App.save.ctOpen = null; }
    main.appendChild(App.intro(t('ct_intro')));
    listBox = h('div'); mainBox = h('div'); root = h('div', { class: 'chgrid' }, listBox, mainBox);
    main.appendChild(root); listBox.replaceWith(list()); listBox = root.children[0]; draw();
  }
  App.contestLab = { mount: mount };
})();
