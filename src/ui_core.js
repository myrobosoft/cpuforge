/* ui_core.js — shared UI helpers: i18n, storage, DOM builder. Exposes window.App. */
(function () {
  'use strict';
  var App = window.App = { lang: 'en', tab: 'roadmap', listeners: [] };

  // ------------------------------------------------------------- strings
  var STR = {
    title: { en: 'CPU Forge', fa: 'کارگاه پردازنده' },
    tagline: { en: 'From a single gate to your own computer', fa: 'از یک گیت ساده تا کامپیوتر خودت' },
    w_hw: { en: 'Hardware', fa: 'سخت‌افزار' }, w_sw: { en: 'Software', fa: 'نرم‌افزار' }, w_ctl: { en: 'Control', fa: 'کنترل' }, w_mk: { en: 'Make', fa: 'ساخت' }, w_nav: { en: 'Worlds', fa: 'دنیاها' },
    tab_roadmap: { en: 'Roadmap', fa: 'نقشه راه' },
    tab_logic: { en: 'Logic Lab', fa: 'آزمایشگاه منطق' },
    tab_cpu: { en: 'CPU Lab', fa: 'آزمایشگاه CPU' },
    best_t: { en: 'Your best', fa: 'بهترین نتیجهٔ تو' }, par_t: { en: 'standard', fa: 'حد استاندارد' }, next_m: { en: 'Next mission', fa: 'مأموریت بعدی' },
    cb: { en: 'Colour-blind friendly signals', fa: 'سیگنال‌های مناسب کوررنگی' }, cb_hint: { en: 'Wires and lamps also differ by line style: solid and thick = 1, dotted and thin = 0 (blue/orange colours too)', fa: 'سیم و لامپ علاوه بر رنگ از روی شکل خط هم فرق می‌کنند: پیوسته و ضخیم = ۱، نقطه‌چین و نازک = ۰ (رنگ آبی و نارنجی هم)' },
    calm: { en: 'Calm mode', fa: 'حالت آرام' }, calm_hint: { en: 'Hides the daily challenge, streak, rank and achievement pop-ups', fa: 'چالش روزانه، رشتهٔ روزها، درجه و اعلان دستاوردها را پنهان می‌کند' },
    cc_title: { en: 'Share this circuit (code)', fa: 'اشتراک مدار (کد)' }, cc_copy: { en: 'Copy code', fa: 'کپی کد' }, cc_load: { en: 'Load code', fa: 'بارگذاری کد' },
    cc_ph: { en: 'Paste a friend’s circuit code here, or press “Copy code” to get yours', fa: 'کد مدار دوستت را اینجا بچسبان، یا با «کپی کد» کد خودت را بگیر' },
    cc_copied: { en: 'Code copied. Send it to a friend (it works for this mission only).', fa: 'کد کپی شد. برای دوستت بفرست (فقط برای همین مأموریت کار می‌کند).' },
    cp_none: { en: 'Select some parts first (drag a box, or Shift+click). Parts that belong to the mission cannot be copied.', fa: 'اول چند قطعه را انتخاب کن (یک کادر بکش یا Shift+کلیک). قطعه‌های خود مأموریت کپی نمی‌شوند.' },
    cp_copied: { en: 'Copied %n parts. Press Ctrl+V to paste.', fa: '%n قطعه کپی شد. برای چسباندن Ctrl+V را بزن.' },
    cp_empty: { en: 'Nothing copied yet. Select parts and press Ctrl+C.', fa: 'هنوز چیزی کپی نشده. قطعه‌ها را انتخاب کن و Ctrl+C بزن.' },
    cp_pasted: { en: 'Pasted %n parts.', fa: '%n قطعه چسبانده شد.' }, cp_skipped: { en: '%n skipped (a mission keeps its own inputs, outputs and clock).', fa: '%n قطعه رد شد (ورودی، خروجی و کلاک هر مأموریت ثابت است).' },
    cp_nothing: { en: 'Nothing could be pasted here.', fa: 'اینجا چیزی نمی‌شود چسباند.' }, cp_locked: { en: '%n parts belong to the mission and were kept.', fa: '%n قطعه جزو مأموریت است و نگه داشته شد.' },
    cc_link: { en: 'Copy link', fa: 'کپی لینک' }, cc_linked: { en: 'Link copied. Anyone who opens it lands on this circuit (no install, no account).', fa: 'لینک کپی شد. هر کس بازش کند همین مدار را می‌بیند (بدون نصب و حساب).' },
    cc_link_locked: { en: 'That shared circuit is for a mission you have not unlocked yet. Open ⚙ and tick "unlock all" to look at it.', fa: 'این مدار برای مأموریتی است که هنوز بازش نکرده‌ای. از ⚙ «باز کردن همه» را بزن تا ببینی.' },
    cc_link_ok: { en: 'Shared circuit opened. Your own circuit for this mission is kept until you change this one.', fa: 'مدار اشتراکی باز شد. مدار خودت برای این مأموریت تا وقتی این را تغییر ندهی سر جایش می‌ماند.' },
    cc_link_bad: { en: 'The shared link is damaged or incomplete.', fa: 'لینک اشتراک خراب یا ناقص است.' },
    cc_loaded: { en: 'Circuit loaded. You can undo it.', fa: 'مدار بارگذاری شد. می‌توانی واگردش کنی.' },
    cc_err_format: { en: 'That is not a circuit code.', fa: 'این کد مدار نیست.' }, cc_err_check: { en: 'The code has a typo (check failed).', fa: 'کد غلط‌تایپی دارد (بررسی ناموفق).' },
    cc_err_mission: { en: 'That code is for a different mission.', fa: 'این کد برای مأموریت دیگری است.' }, cc_err_type: { en: 'The code uses a part this game does not know.', fa: 'کد قطعه‌ای دارد که بازی نمی‌شناسد.' },
    cc_err_board: { en: 'The code does not fit this mission’s board.', fa: 'کد با تختهٔ این مأموریت جور نیست.' }, cc_err_blocks: { en: 'Circuits with packed blocks cannot be shared yet.', fa: 'مدارهای دارای بلوک بسته‌بندی‌شده هنوز قابل اشتراک نیستند.' },
    cr_title: { en: 'Class report (teacher)', fa: 'گزارش کلاس (معلم)' },
    cr_about: { en: 'Choose the exported research files of your students (one per student). They are read only in this browser and compared here: who solved what, hints used, and which missions the class is stuck on.', fa: 'فایل‌های خروجی حالت پژوهش دانش‌آموزان را انتخاب کن (یکی برای هر نفر). فقط در همین مرورگر خوانده و مقایسه می‌شوند: چه کسی چه چیزی را حل کرده، چند راهنما گرفته و کلاس در کدام مأموریت‌ها گیر کرده.' },
    cr_loaded: { en: '{n} students loaded', fa: '{n} دانش‌آموز بارگذاری شد' }, cr_skipped: { en: '{n} files skipped (not research files)', fa: '{n} فایل رد شد (فایل پژوهش نبود)' },
    cr_student: { en: 'Student', fa: 'شناسه' }, cr_start: { en: 'Start', fa: 'شروع' }, cr_min: { en: 'Minutes', fa: 'دقیقه' }, cr_solved: { en: 'Solved', fa: 'حل‌شده' }, cr_stars: { en: 'Stars', fa: 'ستاره' }, cr_hints: { en: 'Hints', fa: 'راهنما' },
    cr_mission: { en: 'Mission', fa: 'مأموریت' }, cr_tried: { en: 'Tried', fa: 'امتحان' }, cr_ok: { en: 'Solved', fa: 'حل' }, cr_avgh: { en: 'Avg hints', fa: 'میانگین راهنما' }, cr_med: { en: 'Median s to solve', fa: 'میانه ثانیه تا حل' }, cr_stuck: { en: 'Less than half solved it', fa: 'کمتر از نیمی حل کرده‌اند' },
    card_make: { en: 'Make a progress card', fa: 'ساخت کارت پیشرفت' }, card_save: { en: 'Save / share image', fa: 'ذخیره / اشتراک عکس' },
    settings: { en: 'Settings and data', fa: 'تنظیمات و داده‌ها' },
    lang_btn: { en: 'فارسی', fa: 'English' },
    unlock_all: { en: 'Open all missions', fa: 'باز کردن همهٔ مأموریت‌ها' },
    export: { en: 'Export', fa: 'خروجی' }, import: { en: 'Import', fa: 'ورودی' },
    reset_all: { en: 'Reset progress', fa: 'پاک‌کردن پیشرفت' },
    upd_ready: { en: 'A new version was downloaded. Reload to use it (your progress is kept).', fa: 'نسخهٔ تازه دانلود شد. برای استفاده دوباره بارگذاری کن (پیشرفتت می‌ماند).' },
    upd_reload: { en: 'Reload now', fa: 'همین الان' }, upd_later: { en: 'Later', fa: 'بعداً' },
    upd_check: { en: 'Check for updates', fa: 'نسخهٔ تازه‌ای هست؟' }, upd_checking: { en: 'Checking…', fa: 'در حال بررسی…' },
    upd_new: { en: 'A newer release is available: version', fa: 'نسخهٔ تازه‌تری منتشر شده:' }, upd_get: { en: 'Download it', fa: 'دریافت' },
    upd_ok: { en: 'You have the latest release', fa: 'آخرین نسخهٔ منتشرشده را داری' }, upd_fail: { en: 'Could not check (offline?)', fa: 'بررسی نشد (آفلاینی؟)' },
    upd_note: { en: 'Contacts github.com only when you press the button. On the web, updates load by themselves. On Android, install the new APK. Use Export (above) first to keep a copy of your progress.', fa: 'فقط وقتی دکمه را بزنی به github.com وصل می‌شود. در وب نسخهٔ تازه خودکار بارگذاری می‌شود. در اندروید باید APK تازه را نصب کنی. قبلش از «خروجی» (بالا) یک نسخهٔ پشتیبان از پیشرفتت بگیر.' },
    about: { en: 'About', fa: 'درباره' }, about_by: { en: 'Made by', fa: 'ساخته‌شده توسط' }, about_src: { en: 'Source code and issues', fa: 'کد منبع و گزارش مشکل' }, about_ver: { en: 'Version', fa: 'نسخه' },
    confirm_reset: { en: 'Delete ALL saved progress and designs?', fa: 'همهٔ پیشرفت و طراحی‌های ذخیره‌شده پاک شود؟' },
    imported: { en: 'Imported.', fa: 'بارگذاری شد.' }, bad_file: { en: 'That file is not a valid save.', fa: 'این فایل ذخیرهٔ معتبری نیست.' },

    // roadmap
    rm_intro: {
      en: 'Climb the tech tree: start with single logic gates, build memory and counters, design your own CPU, then program it. Everything runs offline in this one page.',
      fa: 'از درخت فناوری بالا برو: با گیت‌های منطقی شروع کن، حافظه و شمارنده بساز، CPU خودت را طراحی کن و روی آن برنامه بنویس. همه‌چیز آفلاین و داخل همین یک صفحه اجرا می‌شود.'
    },
    rm_available: { en: 'Playable now', fa: 'همین حالا قابل بازی' },
    rm_planned: { en: 'Planned', fa: 'در برنامه' },
    rm_open: { en: 'Open', fa: 'باز کن' },
    rm_missions: { en: 'missions', fa: 'مأموریت' },
    rm_how: { en: 'How to play', fa: 'راهنمای بازی' },
    rm_how1: { en: 'Logic Lab: pick a mission, add gates from the palette, drag from a gate’s right dot to another gate’s left dot to wire. Click a switch to flip it. Press “Check” to test every input combination.', fa: 'آزمایشگاه منطق: یک مأموریت انتخاب کن، گیت‌ها را از جعبه‌ابزار اضافه کن، از نقطهٔ راست یک گیت به نقطهٔ چپ گیت دیگر بکش تا سیم‌کشی شود. روی کلید کلیک کن تا عوض شود. با «بررسی» همهٔ حالت‌های ورودی آزموده می‌شود.' },
    rm_how2: { en: 'CPU Lab → Design: choose data width, registers, RAM and which instructions exist. Every choice costs gates and changes clock speed. You can even change the opcode numbers.', fa: 'آزمایشگاه CPU ← طراحی: عرض داده، تعداد رجیستر، RAM و دستورهای موجود را انتخاب کن. هر انتخاب گیت و زمان کلاک را عوض می‌کند. حتی می‌توانی شمارهٔ اپکدها را تغییر بدهی.' },
    rm_how3: { en: 'CPU Lab → Program: write assembly for the CPU you just designed. The assembler is generated from your instruction set. Step through it and watch registers, flags and RAM change.', fa: 'آزمایشگاه CPU ← برنامه: برای همان CPU که ساختی اسمبلی بنویس. اسمبلر از روی مجموعه دستورات خودت ساخته می‌شود. قدم‌به‌قدم اجرا کن و تغییر رجیسترها، پرچم‌ها و RAM را ببین.' },
    rm_fde: { en: 'Fetch → Decode → Execute: every CPU repeats three steps. Fetch reads the instruction at PC from ROM into IR; decode splits it into opcode, registers and constant; execute does the work and updates PC.', fa: 'واکشی ← رمزگشایی ← اجرا: هر CPU سه کار را مدام تکرار می‌کند. واکشی دستور محل PC را از ROM به IR می‌آورد؛ رمزگشایی آن را به اپکد، رجیستر و عدد ثابت می‌شکند؛ اجرا کار را انجام می‌دهد و PC را به‌روز می‌کند.' },

    // eras
    era1: { en: 'Era 1 — Logic gates', fa: 'عصر ۱ — گیت‌های منطقی' },
    era1d: { en: 'NAND, XOR, adders, multiplexers, decoders, comparators. Wiring, truth tables, transistor budgets.', fa: 'NAND، XOR، جمع‌کننده، مولتی‌پلکسر، دیکودر، مقایسه‌گر. سیم‌کشی، جدول درستی و بودجهٔ ترانزیستور.' },
    era2: { en: 'Era 2 — Memory & sequential logic', fa: 'عصر ۲ — حافظه و مدارهای ترتیبی' },
    era2d: { en: 'Latches, flip-flops, counters, shift registers, a traffic-light state machine.', fa: 'لچ، فلیپ‌فلاپ، شمارنده، ثبات شیفت و ماشین حالت چراغ راهنما.' },
    eraB: { en: 'Era 1½ — Building with blocks', fa: 'عصر ۱٫۵ — ساختن با بلوک‌ها' },
    rows_summary: { en: 'rows checked', fa: 'سطر بررسی شد' },
    rows_wrong: { en: 'wrong (first ones shown)', fa: 'غلط (چند مورد اول)' },
    era3: { en: 'Era 3 — Design your own CPU', fa: 'عصر ۳ — طراحی CPU خودت' },
    era3d: { en: 'Registers, ALU, instruction set, cost vs speed, then assembly programs: adding, loops, sorting, primes, Pong.', fa: 'رجیستر، ALU، مجموعه دستورات، هزینه در برابر سرعت و بعد برنامه‌های اسمبلی: جمع، حلقه، مرتب‌سازی، اعداد اول و پونگ.' },
    rl_title: { en: 'This is what you are building toward', fa: 'این چیزی است که قرار است بسازی' },
    rl_text: { en: 'These games are running right now on a real CPU design (Classic-8), one instruction at a time. You will design the processor, write the interpreter that runs the games, and then they run on a machine that is yours.', fa: 'این بازی‌ها همین حالا روی یک طراحی واقعی CPU (Classic-8) و دستور به دستور اجرا می‌شوند. تو خودت پردازنده را طراحی می‌کنی، مفسری می‌نویسی که بازی‌ها را اجرا کند و بعد بازی‌ها روی ماشین خودت می‌دوند.' },
    rl_cpf: { en: 'cycles per frame', fa: 'چرخه در هر فریم' }, rl_go: { en: 'My console', fa: 'کنسول من' },
    pf_title: { en: 'Rank', fa: 'درجه' }, pf_ach: { en: 'Achievements', fa: 'دستاوردها' }, ach_new: { en: 'New achievement', fa: 'دستاورد جدید' },
    pf_next: { en: '{n} more stars to “{t}”', fa: '{n} ستارهٔ دیگر تا «{t}»' }, pf_max: { en: 'Top rank reached!', fa: 'به بالاترین درجه رسیده‌ای!' },
    dl_title: { en: 'Daily challenge', fa: 'چالش امروز' }, dl_streak: { en: '{n}-day streak', fa: 'رشتهٔ {n} روزه' }, dl_best: { en: 'best {n}', fa: 'رکورد {n}' },
    dl_go: { en: 'Solve today’s problem', fa: 'مسئلهٔ امروز را حل کن' }, dl_again: { en: 'Open again', fa: 'دوباره باز کن' }, dl_ok: { en: 'Done for today — come back tomorrow!', fa: 'امروز تمام شد؛ فردا برگرد!' },
    dl_todo: { en: 'Full score keeps your streak alive.', fa: 'با امتیاز کامل رشته‌ات ادامه پیدا می‌کند.' }, dl_done: { en: 'Daily challenge done! {n}-day streak', fa: 'چالش روزانه حل شد! رشتهٔ {n} روزه' },
    les_go: { en: 'Lesson', fa: 'درس' },
    rs_title: { en: '🔬 Research mode (optional)', fa: '🔬 حالت پژوهش (اختیاری)' },
    rs_about: { en: 'For a teacher or researcher. When on, this device keeps an anonymous local timeline: which tab and mission, when, the stars of each judging and how often hints were opened. It never stores your code, name or any text, and nothing is sent anywhere: you export a file yourself.', fa: 'برای معلم یا پژوهشگر. وقتی روشن باشد این دستگاه یک خط زمانی بی‌نام و محلی نگه می‌دارد: کدام تب و مأموریت، چه وقت، ستارهٔ هر داوری و دفعات باز شدن راهنما. هرگز کد، نام یا متنی ذخیره نمی‌کند و چیزی به جایی فرستاده نمی‌شود؛ پرونده را خودت خروجی می‌گیری.' },
    rs_on: { en: '▶ Start recording', fa: '▶ شروع ثبت' }, rs_off: { en: '⏹ Stop (keep data)', fa: '⏹ توقف (داده می‌ماند)' },
    rs_export: { en: '⬇ Export JSON', fa: '⬇ خروجی JSON' }, rs_clear: { en: '🗑 Delete the timeline', fa: '🗑 حذف خط زمانی' },
    rs_state_on: { en: 'Recording · {n} events', fa: 'در حال ثبت · {n} رویداد' }, rs_state_off: { en: 'Not recording', fa: 'ثبت خاموش است' },
    rs_confirm: { en: 'Delete the recorded timeline from this device?', fa: 'خط زمانی ثبت‌شده از این دستگاه حذف شود؟' },
    lv_tip: { en: 'Difficulty guide: ● easy, ●● medium, ●●● hard', fa: 'راهنمای سختی: ● آسان، ●● متوسط، ●●● سخت' },
    mute: { en: 'Sound on/off', fa: 'صدا روشن/خاموش' },
    rm_continue: { en: 'Continue', fa: 'ادامه' }, rm_start: { en: 'Start playing', fa: 'شروع بازی' }, rm_free: { en: 'All guided missions are done — try the lab you have played least.', fa: 'همهٔ مأموریت‌های مرحله‌ای تمام شد: سراغ آزمایشگاهی برو که کم‌تر بازی کرده‌ای.' },
    era4: { en: 'Era 4 — Microcontrollers (AVR and ARM)', fa: 'عصر ۴ — میکروکنترلر (AVR و ARM)' },
    era4d: { en: 'Real machine code for an ATmega328P-style AVR and an ARMv4 core: six missions, hex listings, and a cycle/byte/time table against your own CPU.', fa: 'کد ماشین واقعی برای AVR به سبک ATmega328P و هستهٔ ARMv4: شش مأموریت، فهرست هگز و جدول چرخه، بایت و زمان در برابر CPU خودت.' },
    era5: { en: 'Era 5 — Control and robotics', fa: 'عصر ۵ — کنترل صنعتی و رباتیک' },
    era5d: { en: 'A PLC with ladder logic and Structured Text, a line-following robot with PWM, and a multi-core cluster.', fa: 'PLC با نردبان و Structured Text، ربات خط‌دنبال‌کن با PWM و خوشهٔ چندهسته‌ای.' },
    era6: { en: 'Era 6 — The full computer', fa: 'عصر ۶ — کامپیوتر کامل' },
    era6d: { en: 'Write the interpreter of a game console for your own CPU, play games on it with sound, then build the whole computer inside a budget.', fa: 'مفسر یک کنسول بازی را برای CPU خودت بنویس، رویش با صدا بازی کن و بعد کل کامپیوتر را با بودجه بساز.' },

    // shared
    mission: { en: 'Mission', fa: 'مأموریت' }, sandbox: { en: 'Sandbox (free build)', fa: 'محیط آزاد' },
    check: { en: 'Check', fa: 'بررسی' }, clear: { en: 'Clear', fa: 'پاک‌کردن' },
    solved: { en: 'Solved!', fa: 'حل شد!' }, not_yet: { en: 'Not yet', fa: 'هنوز نه' },
    locked: { en: 'Locked: solve the previous mission first', fa: 'قفل: اول مأموریت قبلی را حل کن' },
    stars: { en: 'stars', fa: 'ستاره' },
    // logic lab
    palette: { en: 'Parts', fa: 'قطعات' },
    p_in: { en: 'Switch', fa: 'کلید' }, p_out: { en: 'LED', fa: 'LED' }, p_clk: { en: 'Clock', fa: 'کلاک' },
    p_high: { en: '1', fa: '۱' }, p_low: { en: '0', fa: '۰' },
    undo: { en: 'Undo', fa: 'واگرد' }, redo: { en: 'Redo', fa: 'ازنو' },
    del: { en: 'Delete', fa: 'حذف' }, pulse: { en: 'Clock pulse', fa: 'پالس کلاک' },
    blk_title: { en: 'Your blocks', fa: 'بلوک‌های تو' },
    blk_pack: { en: '📦 Save this circuit as a block', fa: '📦 ذخیرهٔ این مدار به‌عنوان بلوک' },
    blk_name: { en: 'Name for the new block:', fa: 'نام بلوک جدید:' },
    blk_saved: { en: 'Block saved. Find it under “Your blocks”.', fa: 'بلوک ذخیره شد. در «بلوک‌های تو» پیدایش کن.' },
    blk_del: { en: 'Delete this block? Circuits that use it will lose it.', fa: 'این بلوک حذف شود؟ مدارهایی که از آن استفاده کرده‌اند آن را از دست می‌دهند.' },
    blk_noout: { en: 'Add at least one LED (output) first.', fa: 'اول دست‌کم یک LED (خروجی) بگذار.' },
    blk_noname: { en: 'Every switch and LED needs a name.', fa: 'هر کلید و هر LED باید نام داشته باشد.' },
    blk_dupname: { en: 'Two pins have the same name.', fa: 'دو پایه نام یکسان دارند.' },
    blk_hint: { en: 'Pack a finished circuit once, then reuse it as a single part. Pins = its switches (left) and LEDs (right).', fa: 'یک مدار تمام‌شده را یک بار بسته‌بندی کن و بعد مثل یک قطعه ازش استفاده کن. پایه‌ها = کلیدها (چپ) و LEDها (راست).' },
    more: { en: 'More…', fa: 'بیشتر…' }, less: { en: 'Less', fa: 'کمتر' },
    tu_all: { en: 'All steps', fa: 'همهٔ مرحله‌ها' },
    tu_title: { en: 'Do it yourself', fa: 'خودت انجام بده' },
    tu1: { en: 'Press the NOT button above the board to place a NOT gate.', fa: 'دکمهٔ NOT بالای بوم را بزن تا یک گیت NOT روی بوم بیاید.' },
    tu2: { en: 'Wire switch A to the NOT gate: drag from the dot on the right of A to the dot on the left of NOT.', fa: 'کلید A را به NOT وصل کن: از نقطهٔ سمت راست A بکش تا نقطهٔ سمت چپ NOT.' },
    tu3: { en: 'Wire the NOT gate to the lamp Y: drag from the dot on the right of NOT to the dot on the left of Y (or tap the first dot, then the second).', fa: 'NOT را به لامپ Y وصل کن: از نقطهٔ سمت راست NOT تا نقطهٔ سمت چپ Y بکش (یا اول روی نقطهٔ اول بزن، بعد روی دوم).' },
    tu4: { en: 'Click switch A so it shows A = 1. The lamp should turn off (NOT flips it).', fa: 'روی کلید A بزن تا A = 1 شود. لامپ باید خاموش شود (NOT آن را برعکس می‌کند).' },
    tu5: { en: 'Press ✔ Check (right panel) to finish the tutorial.', fa: 'دکمهٔ ✔ بررسی (پنل کنار) را بزن تا آموزش تمام شود.' },
    tu_done: { en: 'Well done! You built a circuit. Next: mission L1.', fa: 'آفرین! اولین مدارت را ساختی. بعدی: مأموریت L1.' },
    full: { en: 'Full screen', fa: 'تمام‌صفحه' }, full_exit: { en: 'Exit', fa: 'خروج' },
    bread: { en: 'Breadboard', fa: 'بردبورد' }, bread_hint: { en: 'Draw the circuit as real parts on a breadboard', fa: 'مدار را به شکل قطعه‌های واقعی روی بردبورد نشان بده' },
    light_theme: { en: 'Light theme', fa: 'تم روشن' },
    sol_show: { en: '🧩 Show a solution', fa: '🧩 نمایش حل مرحله' },
    sol_confirm: { en: 'Replace your code with a working solution? You learn more by trying first, but it is your call.', fa: 'کد تو با یک حل درست جایگزین شود؟ اگر اول خودت تلاش کنی بیشتر یاد می‌گیری، ولی انتخاب با توست.' },
    vals: { en: 'Values', fa: 'مقدار' }, vals_hint: { en: 'Show the 0/1 on every wire and gate output', fa: 'نمایش ۰/۱ روی هر سیم و خروجی گیت' },
    rotate_hint: { en: 'Tip: turn your phone sideways for a wider board', fa: 'پیشنهاد: گوشی را افقی کن تا بوم پهن‌تر شود' },
    zoom_hint: { en: 'Drag empty space to move the board', fa: 'برای جابه‌جایی بوم، فضای خالی را بکش' },
    hint_kb: { en: 'Keyboard: Tab to the board, then [ ] select · arrows move · Enter flips a switch · W wires · E picks a wire · Delete removes · drag a box or Shift+click to select several, Ctrl+C / Ctrl+V copies them · ? reads help aloud.', fa: 'کیبورد: با Tab به تخته برو؛ [ ] انتخاب · فلش‌ها جابه‌جایی · Enter زدن کلید · W سیم‌کشی · E انتخاب سیم · Delete حذف · ? خواندن راهنما. برای انتخاب چند قطعه یک کادر بکش یا Shift+کلیک بزن؛ Ctrl+C و Ctrl+V کپی می‌کند.' },
    selmode: { en: 'Select', fa: 'انتخاب' },
    selmode_hint: { en: 'Selection mode: tap parts to add or remove them, drag on empty space to box-select', fa: 'حالت انتخاب: روی قطعه‌ها بزن تا اضافه یا حذف شوند؛ روی فضای خالی بکش تا کادر انتخاب بسازی' },
    selmode_on: { en: 'Selection mode on: tap parts or drag a box. Tap Select again to go back.', fa: 'حالت انتخاب روشن شد: روی قطعه‌ها بزن یا کادر بکش. برای برگشت دوباره «انتخاب» را بزن.' },
    selmode_off: { en: 'Selection mode off', fa: 'حالت انتخاب خاموش شد' },
    wire_armed: { en: 'Source picked. Now tap an input dot (or the part itself). Tap empty space to cancel.', fa: 'مبدأ انتخاب شد. حالا روی یک نقطهٔ ورودی (یا خود قطعه) بزن. برای لغو روی فضای خالی بزن.' },
    hint_wire: { en: 'Drag from a right dot to a left dot to wire, or tap the right dot and then the left dot. Click a switch to flip it. Select a part or wire + Delete to remove.', fa: 'از نقطهٔ راست به نقطهٔ چپ بکش تا سیم شود، یا اول روی نقطهٔ راست و بعد روی نقطهٔ چپ بزن. روی کلید کلیک کن تا عوض شود. قطعه یا سیم را انتخاب کن و Delete بزن.' },
    transistors: { en: 'transistors', fa: 'ترانزیستور' }, par: { en: 'par', fa: 'هدف' },
    gates_used: { en: 'gates', fa: 'گیت' },
    truth: { en: 'Truth table', fa: 'جدول درستی' }, expected: { en: 'expected', fa: 'انتظار' }, got: { en: 'got', fa: 'خروجی' },
    step: { en: 'Step', fa: 'قدم' }, osc: { en: 'The circuit oscillates and never settles', fa: 'مدار نوسان می‌کند و هیچ‌وقت پایدار نمی‌شود' },
    ach_correct: { en: 'Correct', fa: 'درست' }, ach_lean: { en: 'Small (≤ par)', fa: 'کوچک (≤ هدف)' },
    ach_fast: { en: 'Fast (cycles ≤ par)', fa: 'سریع (کلاک ≤ هدف)' }, ach_leanc: { en: 'Lean (gates & size ≤ par)', fa: 'لاغر (گیت و اندازه ≤ هدف)' },
    sandbox_note: { en: 'Free build: every part is available. Inputs and LEDs are named automatically; the truth table below updates live.', fa: 'ساخت آزاد: همهٔ قطعات در دسترس‌اند. ورودی‌ها و LEDها خودکار نام می‌گیرند و جدول درستی زنده به‌روز می‌شود.' },
    allowed: { en: 'Allowed gates', fa: 'گیت‌های مجاز' },
    // cpu lab
    sub_design: { en: 'Design', fa: 'طراحی' }, sub_program: { en: 'Program', fa: 'برنامه' },
    preset: { en: 'Start from', fa: 'شروع از' }, custom: { en: 'Custom', fa: 'سفارشی' },
    f_name: { en: 'Name', fa: 'نام' }, f_bits: { en: 'Data width (bits)', fa: 'عرض داده (بیت)' },
    f_regs: { en: 'Registers', fa: 'تعداد رجیستر' }, f_imm: { en: 'Immediate / address field (bits)', fa: 'فیلد immediate / آدرس (بیت)' },
    f_ram: { en: 'RAM (words)', fa: 'RAM (کلمه)' }, f_stack: { en: 'Stack depth', fa: 'عمق پشته' },
    f_micro: { en: 'Control style', fa: 'سبک کنترل' },
    m_multi_tip: { en: 'Each instruction takes 3 or more clock cycles, but the clock can be faster.', fa: 'هر دستور ۳ کلاک یا بیشتر می‌گیرد، ولی کلاک می‌تواند سریع‌تر باشد.' },
    m_multi: { en: 'Multi-cycle (faster clock)', fa: 'چندکلاکی (کلاک سریع‌تر)' },
    m_single: { en: 'Single-cycle (1 cycle, slow clock)', fa: 'تک‌کلاکی (۱ کلاک، کلاک کند)' },
    isa_title: { en: 'Instruction set', fa: 'مجموعه دستورات' },
    isa_all: { en: 'All', fa: 'همه' }, isa_none: { en: 'None', fa: 'هیچ‌کدام' }, isa_basic: { en: 'Basic', fa: 'پایه' },
    col_on: { en: 'On', fa: 'فعال' }, col_op: { en: 'Opcode', fa: 'اپکد' }, col_mn: { en: 'Mnemonic', fa: 'نماد' },
    col_args: { en: 'Operands', fa: 'عملوندها' }, col_desc: { en: 'Meaning', fa: 'معنی' },
    datasheet: { en: 'Datasheet', fa: 'دفترچهٔ فنی' }, word_fmt: { en: 'Instruction word', fa: 'قالب دستور' }, bits: { en: 'bits', fa: 'بیت' },
    f_opcode: { en: 'opcode', fa: 'اپکد' }, f_rd: { en: 'rd', fa: 'rd' }, f_rs: { en: 'rs', fa: 'rs' }, f_immf: { en: 'imm', fa: 'imm' },
    cost: { en: 'Hardware cost', fa: 'هزینهٔ سخت‌افزار' }, total_gates: { en: 'Gates', fa: 'گیت' },
    clock: { en: 'Clock', fa: 'کلاک' }, power: { en: 'Power', fa: 'توان' },
    rom_words: { en: 'program ROM', fa: 'ROM برنامه' }, words: { en: 'words', fa: 'کلمه' },
    part_regs: { en: 'Registers', fa: 'رجیسترها' }, part_alu: { en: 'ALU', fa: 'ALU' }, part_flags: { en: 'Flags', fa: 'پرچم‌ها' },
    part_pc: { en: 'Program counter', fa: 'شمارندهٔ برنامه' }, part_ir: { en: 'Instruction register', fa: 'ثبات دستور' },
    part_ctrl: { en: 'Control unit', fa: 'واحد کنترل' }, part_ram: { en: 'RAM', fa: 'RAM' }, part_rom: { en: 'ROM', fa: 'ROM' },
    part_stack: { en: 'Stack', fa: 'پشته' }, part_io: { en: 'I/O', fa: 'ورودی/خروجی' },
    design_ok: { en: 'Design is valid', fa: 'طراحی معتبر است' },
    diagram: { en: 'Block diagram', fa: 'نمودار بلوکی' },
    // program tab
    editor: { en: 'Assembly', fa: 'اسمبلی' }, run: { en: 'Run', fa: 'اجرا' }, pause: { en: 'Pause', fa: 'توقف' },
    stepb: { en: 'Step', fa: 'یک قدم' }, reset: { en: 'Reset', fa: 'بازنشانی' }, speed: { en: 'Speed', fa: 'سرعت' },
    regs_t: { en: 'Registers', fa: 'رجیسترها' }, flags_t: { en: 'Flags', fa: 'پرچم‌ها' }, ram_t: { en: 'RAM', fa: 'RAM' },
    out_t: { en: 'Output', fa: 'خروجی' }, in_t: { en: 'Input values (comma separated)', fa: 'مقادیر ورودی (با کاما)' },
    ram_init: { en: 'Initial RAM (comma separated, from address 0)', fa: 'RAM اولیه (با کاما، از آدرس ۰)' },
    cycles: { en: 'cycles', fa: 'کلاک' }, instrs: { en: 'instructions', fa: 'دستور' }, stack_t: { en: 'Stack', fa: 'پشته' },
    listing: { en: 'Machine code', fa: 'کد ماشین' }, test_case: { en: 'Test case', fa: 'حالت آزمون' },
    halted: { en: 'Halted', fa: 'متوقف شد' }, running: { en: 'Running…', fa: 'در حال اجرا…' },
    hit_bp: { en: 'Breakpoint', fa: 'نقطهٔ توقف' }, hit_limit: { en: 'Cycle limit reached — infinite loop?', fa: 'به سقف کلاک رسید — حلقهٔ بی‌پایان؟' },
    asm_ok: { en: 'Assembled', fa: 'اسمبل شد' }, asm_words: { en: 'instructions', fa: 'دستور' },
    fix_design: { en: 'Fix the CPU design first (Design tab)', fa: 'اول طراحی CPU را درست کن (تب طراحی)' },
    mission_needs: { en: 'This mission needs', fa: 'این مأموریت می‌خواهد' },
    need_bits: { en: 'at least {0} data bits', fa: 'دست‌کم {0} بیت داده' },
    need_mem: { en: 'RAM ≤ {0} words', fa: 'RAM ≤ {0} کلمه' }, need_gates: { en: 'hardware ≤ {0} gates', fa: 'سخت‌افزار ≤ {0} گیت' },
    results: { en: 'Results', fa: 'نتایج' }, test_pass: { en: 'pass', fa: 'درست' }, test_fail: { en: 'fail', fa: 'غلط' },
    r_out: { en: 'Wrong output', fa: 'خروجی غلط' }, r_mem: { en: 'Wrong RAM contents', fa: 'محتوای RAM غلط' },
    r_timeout: { en: 'Ran out of cycles (limit {0})', fa: 'کلاک تمام شد (سقف {0})' },
    r_gap: { en: 'Output #{0} stayed on only {1} cycles (needs {2})', fa: 'خروجی شمارهٔ {0} فقط {1} کلاک روشن ماند (لازم {2})' },
    m_cycles: { en: 'Slowest test', fa: 'کندترین آزمون' }, m_size: { en: 'Program size', fa: 'اندازهٔ برنامه' },
    m_gates: { en: 'Hardware', fa: 'سخت‌افزار' }, m_time: { en: 'Run time', fa: 'زمان اجرا' },
    hint_t: { en: 'Hint', fa: 'راهنمایی' }, show_hint: { en: 'Show hint', fa: 'نمایش راهنمایی' },
    asm_help: { en: 'Syntax: LABEL:  MNEMONIC op, op   ; comment.   .equ NAME, value    .data addr, v1, v2…   Numbers: 12, 0xFF, 0b101, \'A\'.', fa: 'نحو: ‏LABEL:  MNEMONIC op, op   ; توضیح.   ‏.equ NAME, value    ‏.data addr, v1, v2…   عددها: ‏12، ‏0xFF، ‏0b101، ‏\'A\'.' },
    sample: { en: 'Load a sample program', fa: 'بارگذاری برنامهٔ نمونه' },
    kb: { en: 'ROM contents', fa: 'محتوای ROM' }
  };

  App.addStr = function (o) { for (var k in o) STR[k] = o[k]; };
  // names read out by screen readers for controls that have no visible caption
  App.addStr({
    a11y_code: { en: 'Code editor', fa: 'ویرایشگر کد' }, a11y_interp: { en: 'Interpreter code', fa: 'کد مفسر' }, a11y_game: { en: 'Game code', fa: 'کد بازی' },
    a11y_rom: { en: 'Choose a program', fa: 'انتخاب برنامه' }, a11y_circuit: { en: 'Circuit code', fa: 'کد مدار' }, a11y_test: { en: 'Choose a test', fa: 'انتخاب تست' },
    a11y_input: { en: 'Your input', fa: 'ورودی تو' }, a11y_cmp: { en: 'Result code to compare', fa: 'کد نتیجه برای مقایسه' }, a11y_classfile: { en: 'Class result files', fa: 'فایل‌های نتیجهٔ کلاس' }
  });

  App.t = function (key) {
    var e = STR[key];
    var s = e ? (e[App.lang] || e.en) : key;
    for (var i = 1; i < arguments.length; i++) s = s.replace('{' + (i - 1) + '}', arguments[i]);
    return s;
  };

  // Engine messages {code,en,p}: Persian templates keyed by code.
  var FA = {
    bits: function () { return 'عرض داده باید ۴، ۸ یا ۱۶ بیت باشد'; },
    regs: function () { return 'تعداد رجیسترها باید ۲، ۴، ۸ یا ۱۶ باشد'; },
    immbits: function () { return 'فیلد immediate/آدرس باید بین ۴ تا ۱۶ بیت باشد'; },
    memsize: function () { return 'اندازهٔ RAM باید توانی از ۲ بین ۴ تا ۶۵۵۳۶ کلمه باشد'; },
    stacksize: function () { return 'عمق پشته باید ۰ تا ۳۲ باشد'; },
    noops: function () { return 'پردازندهٔ تو هنوز هیچ دستوری ندارد'; },
    badop: function (p) { return 'اپکد ' + p.m + ' باید عدد صحیح ≥ ۰ باشد'; },
    dupop: function (p) { return 'اپکد ' + p.n + ' هم برای ' + p.a + ' و هم برای ' + p.b + ' استفاده شده'; },
    nostack: function () { return 'CALL/RET/PUSH/POP پشته می‌خواهند ولی عمق پشته ۰ است'; },
    nohlt: function () { return 'دستور HLT نداری: برنامه‌ها نمی‌توانند درست متوقف شوند'; },
    smallimm: function (p) { return 'ثابت‌ها فقط ' + p.n + ' بیت‌اند (حداکثر ' + p.max + ')'; },
    directreach: function (p) { return 'LD/ST فقط ' + p.n + ' کلمهٔ اول RAM را می‌بینند'; },
    ptrreach: function (p) { return 'رجیستر اشاره‌گر فقط ' + p.n + ' کلمهٔ اول RAM را می‌بیند'; },
    duplabel: function (p) { return 'برچسب «' + p.name + '» دو بار تعریف شده'; },
    equsyntax: function () { return 'شکل درست: .equ NAME, value'; },
    badexpr: function (p) { return 'نمی‌توانم «' + p.s + '» را محاسبه کنم'; },
    datafit: function (p) { return 'مقدار ' + p.v + ' در ' + p.bits + ' بیت جا نمی‌شود'; },
    datarange: function () { return '.data بیرون از RAM می‌رود'; },
    baddir: function (p) { return 'دستور ناشناختهٔ «.' + p.d + '» (فقط .equ و .data)'; },
    syntax: function () { return 'این خط قابل فهم نیست'; },
    toolong: function (p) { return 'برنامه ' + p.n + ' دستور دارد ولی ROM فقط ' + p.max + ' جا دارد'; },
    notenabled: function (p) { return 'دستور ' + p.m + ' در CPU تو نیست. در تب طراحی اضافه‌اش کن یا با دستورهای ساده‌تر بسازش'; },
    unknownop: function (p) { return 'دستور ناشناخته «' + p.m + '»'; },
    argcount: function (p) { return p.m + ' دقیقاً ' + p.n + ' عملوند می‌خواهد: ' + (p.fmt || 'هیچ'); },
    needbracket: function (p) { return p.m + ' عملوند حافظه می‌خواهد، مثل [' + p.s + ']'; },
    nobracket: function (p) { return p.m + ' اینجا عملوند حافظه [..] نمی‌گیرد'; },
    notreg: function (p) { return 'انتظار رجیستر (R0 تا R' + p.max + ') داشتم ولی «' + p.s + '» پیدا کردم'; },
    regrange: function (p) { return 'R' + p.idx + ' وجود ندارد: این CPU ' + p.n + ' رجیستر دارد (R0 تا R' + (p.n - 1) + ')'; },
    wantnum: function (p) { return p.m + ' اینجا عدد یا برچسب می‌خواهد، نه رجیستر'; },
    undef: function (p) { return 'برچسب یا ثابت «' + p.name + '» تعریف نشده'; },
    bigconst: function (p) { return 'ثابت ' + p.v + ' در ' + p.bits + ' بیت داده جا نمی‌شود'; },
    negaddr: function () { return 'آدرس نمی‌تواند منفی باشد'; },
    immfit: function (p) { return 'مقدار ' + p.v + ' در فیلد ' + p.bits + ' بیتی immediate جا نمی‌شود (حداکثر ' + p.max + '). فیلد را در تب طراحی پهن‌تر کن'; },
    pcrun: function () { return 'برنامه از آخرین دستور رد شد (HLT فراموش شده؟)'; },
    illegal: function (p) { return 'دستور غیرمجاز در آدرس ' + p.pc + ' (اپکد ' + p.op + ' در ISA نیست)'; },
    memrange: function (p) { return 'آدرس ' + p.addr + ' بیرون از RAM است (' + p.size + ' کلمه)'; },
    stackover: function (p) { return 'سرریز پشته (عمق ' + p.n + ')'; },
    stackunder: function () { return 'خالی بودن پشته هنگام RET/POP'; },
    noinput: function () { return 'IN: دیگر ورودی‌ای نمانده'; },
    minbits: function (p) { return 'این مأموریت دست‌کم ' + p.need + ' بیت داده می‌خواهد (CPU تو ' + p.have + ' دارد)'; },
    maxmem: function (p) { return 'RAM اینجا حداکثر ' + p.max + ' کلمه است (مال تو: ' + p.have + ')'; },
    maxgates: function (p) { return 'بودجهٔ سخت‌افزار ' + p.max + ' گیت است (مال تو: ' + p.have + ')'; },
    missingio: function (p) { return '«' + p.name + '» از برد حذف شده'; },
    needblock: function (p) { return 'دست‌کم ' + p.need + ' بلوک بسته‌بندی‌شده لازم است (تو ' + p.have + ' تا گذاشته‌ای). یک مدار را با «📦 ذخیرهٔ به‌عنوان بلوک» بلوک کن'; },
    badgate: function (p) { return 'گیت ' + p.t + ' در این مأموریت مجاز نیست'; },
    floating: function () { return 'یک پایهٔ ورودی وصل نیست (۰ خوانده می‌شود)'; },
    wrong: function () { return 'بعضی ردیف‌ها هنوز درست نیستند'; }
  };
  App.msg = function (m) {
    if (!m) return '';
    if (App.lang === 'fa' && FA[m.code]) return FA[m.code](m.p || {});
    return m.en;
  };

  // ------------------------------------------------------------- storage
  var KEY = 'cpuforge.v1', mem = null;
  function blank() { return { codeschool: {}, asmschool: {}, bugs: {}, story: {}, quick: { best: 0, stars: 0 }, icons: { stars: {}, prog: {}, last: '' }, chal: {}, chalCode: {}, contest: {}, contestCode: {}, arcade: null, blocks: {}, zoom: 0, vals: true, bread: false, light: false, lang: 'en', unlockAll: false, logic: {}, cpu: {}, circuits: {}, cfg: null, src: {} }; }
  App.save = blank();
  // A hand-edited or half-written save must never brick the game: every key keeps the TYPE of its default
  // (plain object stays a plain object, string a string, ...). Anything else falls back to the default.
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  App.sanitizeSave = function (o) {
    var d = blank(), out = blank(), k;
    if (!isObj(o)) return out;
    for (k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k) || k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (Object.prototype.hasOwnProperty.call(d, k) && d[k] !== null && typeof d[k] !== 'undefined') {
        var want = isObj(d[k]) ? 'object' : typeof d[k];
        if (want === 'object' ? !isObj(o[k]) : typeof o[k] !== want) continue; // wrong type: keep default
      }
      out[k] = o[k];
    }
    // keys whose default is null may hold an object, but never a bare string / number
    if (out.cfg !== null && !isObj(out.cfg)) out.cfg = null;
    if (out.arcade !== null && !isObj(out.arcade)) out.arcade = null;
    if (out.lang !== 'en') out.lang = 'fa';
    return out;
  };
  function load() {
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (e) { raw = mem; }
    if (raw) { try { App.save = App.sanitizeSave(JSON.parse(raw)); } catch (e) { App.save = blank(); } }
  }
  var timer = null;
  App.flush = function () { // write now (before a reload)
    clearTimeout(timer);
    var s = JSON.stringify(App.save);
    mem = s;
    try { window.localStorage.setItem(KEY, s); } catch (e) { /* private mode etc. */ }
  };
  App.persist = function () {
    clearTimeout(timer);
    timer = setTimeout(App.flush, 200);
  };
  // Ask the browser not to evict our storage (Safari drops idle site data after about 7 days). Once, and only when there is progress to protect.
  App.askPersist = function () {
    var s = App.save; if (s.persistAsked) return;
    var has = ['logic', 'cpu'].some(function (k) { var o = s[k] || {}; return Object.keys(o).some(function (id) { return o[id] && o[id].stars > 0; }); });
    if (!has) return;
    s.persistAsked = true; App.persist();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* not available */ }
  };
  App.importSave = function (text) {
    var o = JSON.parse(text);
    if (!o || typeof o !== 'object' || (o.logic === undefined && o.cpu === undefined && o.cfg === undefined)) throw new Error('bad');
    App.save = App.sanitizeSave(o);
    App.persist();
  };
  App.resetSave = function () { App.save = blank(); App.persist(); };
  load();
  // Default language is English; a saved choice wins; ?lang=fa or ?lang=en picks the language for that visit (handy for sharing a Persian link).
  App.lang = App.save.lang === 'fa' ? 'fa' : 'en';
  try { var qm = /[?&]lang=(fa|en)\b/.exec(location.search); if (qm) App.lang = qm[1]; } catch (e) { /* no location */ }

  // ------------------------------------------------------------- DOM helpers
  App.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  // `code` inside text becomes <code class="ic">: left-to-right and isolated, so Latin code inside a Persian sentence keeps its order
  App.rich = function (text) {
    var f = document.createDocumentFragment(), parts = String(text).split('`'), i;
    for (i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      if (i % 2 === 1 && i < parts.length - 1) { var c = document.createElement('code'); c.className = 'ic'; c.textContent = parts[i]; f.appendChild(c); }
      else f.appendChild(document.createTextNode(i % 2 === 1 ? '`' + parts[i] : parts[i]));
    }
    return f;
  };
  // isolates a left-to-right run (numbers, code) so it keeps its order inside a Persian sentence
  App.num = function (n) { return App.lang === 'fa' ? String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) : String(n); };
  App.ltr = function (s) { return '\u2066' + s + '\u2069'; };
  // A line made of Persian labels and numbers must read right to left, with each number/code run kept in its own
  // left-to-right island. (Forcing the whole line left to right scrambles it: lists come out backwards.)
  var FA_LETTER = /[\u0621-\u064a\u067e-\u06cc]/;
  App.bidi = function (s) {
    return s.split(/(\s+·\s+|\s{3,}|\n)/).map(isolate).join('');
  };
  function isolate(part) {
    return part.replace(/[^\u0600-\u06ff\u200c\n]+/g, function (run) {
      var m = /^([\s:·+=,;.—–]*)([\s\S]*?)([\s:·+=,;—–-]*)$/.exec(run);
      return m[2] && /[A-Za-z0-9]/.test(m[2]) ? m[1] + App.ltr(m[2]) + m[3] : run;
    });
  }
  App.h = function (tag, attrs) {
    var el = document.createElement(tag);
    if (attrs && App.lang === 'fa' && typeof attrs.style === 'string' && typeof attrs.text === 'string' && /direction:\s*ltr/.test(attrs.style) && FA_LETTER.test(attrs.text) && attrs.text.indexOf('\u2066') < 0) {
      attrs = Object.assign({}, attrs, { style: attrs.style.replace(/direction:\s*ltr;?/, '').replace(/text-align:\s*(left|start);?/, ''), dir: 'rtl', text: App.bidi(attrs.text) });
    }
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') { if (typeof v === 'string' && v.indexOf('`') >= 0) { el.textContent = ''; el.appendChild(App.rich(v)); } else el.textContent = v; }
      else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
      else el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  };
  App.$ = function (s, r) { return (r || document).querySelector(s); };
  // "show a solution": asks first, then lets the lab put a working one in its editor
  App.solButton = function (lab, apply) {
    return App.h('button', { class: 'ghost', 'data-sol': lab, text: App.t('sol_show'), onclick: function () {
      if (!window.confirm(App.t('sol_confirm'))) return;
      App.rlog({ k: 'hint', m: lab, l: 3 }); apply();
    } });
  };
  // a lab's "what is this" paragraph: one line until asked for, so the work area starts near the top
  App.intro = function (text) {
    return App.h('details', { class: 'msg labintro' }, App.h('summary', { text: 'ⓘ ' + App.t('about_lab') }), App.h('p', { text: text }));
  };
  App.toast = function (text) {
    var box = document.getElementById('toasts');
    if (!box) { box = App.h('div', { id: 'toasts', class: 'toasts' }); document.body.appendChild(box); }
    var t = App.h('div', { class: 'toast', text: text });
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 2400);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2900);
  };
  App.stars = function (n, max) {
    var s = '';
    for (var i = 0; i < max; i++) s += i < n ? '★' : '☆';
    return s;
  };

  // ---- feel: sound effects, a burst of particles and a star banner when something is solved ----
  var AC = null;
  function audio() {
    try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!AC) AC = new C(); if (AC.state === 'suspended' && AC.resume) AC.resume(); return AC; } catch (e) { return null; }
  }
  function beep(c, f, t0, d, type, g) {
    var o = c.createOscillator(), v = c.createGain(); o.type = type || 'sine'; o.frequency.value = f;
    v.gain.setValueAtTime(0.0001, t0); v.gain.exponentialRampToValueAtTime(g || 0.05, t0 + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(v); v.connect(c.destination); o.start(t0); o.stop(t0 + d + 0.02);
  }
  App.muted = function () { return !!(App.save && App.save.mute); };
  App.sfx = function (name, n) {
    if (App.muted()) return; var c = audio(); if (!c) return; var t0 = c.currentTime + 0.01, i;
    if (name === 'click') beep(c, 620, t0, 0.04, 'square', 0.02);
    else if (name === 'buzz') beep(c, 440, t0, Math.max(0.04, n || 0.1), 'square', 0.03); // the CHIP-8 sound timer; n = seconds
    else if (name === 'ok') { beep(c, 523, t0, 0.09, 'triangle', 0.05); beep(c, 659, t0 + 0.08, 0.12, 'triangle', 0.05); }
    else if (name === 'fail') { beep(c, 196, t0, 0.16, 'sawtooth', 0.035); beep(c, 147, t0 + 0.12, 0.22, 'sawtooth', 0.035); }
    else if (name === 'win') { var seq = [523, 659, 784, 1047, 1319]; for (i = 0; i < Math.min(5, 2 + (n || 1)); i++) beep(c, seq[i], t0 + i * 0.09, i === Math.min(5, 2 + (n || 1)) - 1 ? 0.35 : 0.13, 'triangle', 0.06); }
  };
  function reduced() { try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  App.celebrate = function (n) {
    n = n || 1; if (reduced()) return;
    var layer = App.h('div', { class: 'burst', 'aria-hidden': 'true', 'data-burst': String(n) }), i, cols = ['#ffd24a', '#4ad2ff', '#7dff9a', '#ff7aa8', '#ffffff'], cnt = 14 + n * 10;
    for (i = 0; i < cnt; i++) {
      var a = Math.random() * Math.PI * 2, r = 90 + Math.random() * (110 + n * 40), sp = App.h('i', { style: '--dx:' + Math.round(Math.cos(a) * r) + 'px;--dy:' + Math.round(Math.sin(a) * r - 40) + 'px;--rot:' + Math.round(Math.random() * 540 - 270) + 'deg;background:' + cols[i % cols.length] + ';animation-delay:' + Math.round(Math.random() * 90) + 'ms' });
      layer.appendChild(sp);
    }
    layer.appendChild(App.h('b', { class: 'winstars', text: App.stars(n, Math.max(n, 3)) }));
    document.body.appendChild(layer); setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 1500);
    try { if (navigator.vibrate && !App.muted()) navigator.vibrate(n >= 3 ? [30, 40, 30, 40, 60] : 30); } catch (e) { /* ignore */ }
  };
  // n = stars earned now, old = stars before; quiet = only celebrate improvements (live scorecards)
  // ---- opt-in research timeline (see research.js): off unless a teacher/player switched it on
  // Difficulty guide shown next to contest / assembly-track / PLC missions: 1–3 dots. Contest and assembly levels follow the
  // size of the reference solution (<=14 lines or 24 bytes: 1; <=24 lines or ~100 bytes: 2; bigger: 3); PLC levels are by
  // concept (latch, interlock, counter: 1; timers and alarms: 2; closed loops, elevator, analog: 3). A guide, not a promise.
  App.LEVELS = { P2: 1, P3: 1, P5: 1, P4: 2, P1: 2, P6: 3, A1: 1, A2: 2, A3: 2, A4: 3, A5: 3, PL1: 1, PL1b: 1, PL2b: 2, PL2c: 1, PL3b: 2, PL4b: 2, PL2: 1, PL4: 1, PL5: 2, PL3: 2, PL6: 3, PL7: 3, PL8: 3 };
  App.dots = function (key) { var n = App.LEVELS[key]; return n ? '●●●'.slice(0, n) + '○○○'.slice(0, 3 - n) : ''; };
  // Copy text; the returned promise can be rejected (permissions), which must never surface as an error.
  // Phones with a Persian keyboard type Persian / Arabic-Indic digits and the Arabic comma; turn them into plain ASCII
  // so every "numbers with commas" field accepts them. Also maps the Arabic comma, decimal and thousands marks.
  App.normDigits = function (s) {
    return String(s == null ? '' : s).replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u060C\u066B\u066C\u061B]/g, ',');
  };
  // A small "," button for a text field: the phone's numeric keypad has no comma, and this works on any keyboard.
  App.commaButton = function (inp) {
    return App.h('button', { type: 'button', class: 'ghost', 'data-comma': '1', 'aria-label': App.lang === 'fa' ? 'درج ویرگول' : 'Insert comma', text: ',',
      style: 'min-width:2.6em;font-weight:700',
      onmousedown: function (e) { e.preventDefault(); },
      onclick: function () {
        var v = inp.value, a = inp.selectionStart == null ? v.length : inp.selectionStart, b = inp.selectionEnd == null ? a : inp.selectionEnd;
        var ins = ', '; inp.value = v.slice(0, a) + ins + v.slice(b); var pos = a + ins.length;
        try { inp.focus(); inp.setSelectionRange(pos, pos); } catch (e) {}
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      } });
  };
  App.copy = function (text) { try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(function () { /* the user can still select and copy */ }); } catch (e) { /* ignore */ } };
  App.missionOf = {};   // a tab module can register how to read its CURRENT mission (more exact than the saved one)
  App.curMission = function (tab) {
    var fn = App.missionOf[tab || App.tab]; if (fn) { try { var v = fn(); if (v) return String(v); } catch (e) { /* fall back to the save */ } }
    var sv = App.save || {}, g = function (o, k) { return o && o[k] ? String(o[k]) : ''; };
    switch (tab || App.tab) {
      case 'logic': return g(sv, 'lastLogic'); case 'cpu': return g(sv, 'lastCpu'); case 'chal': return g(sv, 'lastChal');
      case 'mach': return g(sv.mach, 'task'); case 'robot': return g(sv.robot, 'task'); case 'plc': return g(sv.plc, 'task');
      case 'cluster': return g(sv.cluster, 'task'); case 'computer': return g(sv.comp, 'task'); case 'gfx': return g(sv.gfx, 'last');
      default: return '';
    }
  };
  App.rlog = function (ev) {
    try {
      if (!App.save.research || App.save.research.rec === false || !window.Research) return;
      ev.tab = ev.tab || App.tab; if (ev.m === undefined) ev.m = App.curMission(ev.tab);
      if (window.Research.record(App.save.research, ev, Date.now())) App.persist();
    } catch (e) { /* the log must never break the game */ }
  };
  // Screen-reader announcer: one polite live region for the whole page. Result boxes also carry aria-live (see App.live).
  var announcer = null;
  App.announce = function (msg) {
    try {
      if (!announcer) {
        announcer = document.createElement('div'); announcer.setAttribute('role', 'status'); announcer.setAttribute('aria-live', 'polite'); announcer.setAttribute('aria-atomic', 'true');
        announcer.setAttribute('data-announcer', '1');
        announcer.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0';
        document.body.appendChild(announcer);
      }
      announcer.textContent = ''; setTimeout(function () { announcer.textContent = String(msg); }, 30);
    } catch (e) { /* never let accessibility code break the game */ }
  };
  // mark a result container as a polite live region (judge verdicts, errors) — returns the element
  App.live = function (el) { el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); return el; };
  App.won = function (n, old, quiet) {
    App.rlog({ k: 'judge', s: n, p: old || 0 });
    App.announce(App.lang === 'en' ? (n > 0 ? 'Solved: ' + n + (n === 1 ? ' star' : ' stars') : 'Not solved yet') : (n > 0 ? 'حل شد: ' + n + ' ستاره' : 'هنوز حل نشده'));
    if (App.checkAch) setTimeout(App.checkAch, 60);
    if (n > (old || 0)) { App.sfx('win', n); App.celebrate(n); }
    else if (quiet) return;
    else if (n > 0) App.sfx('ok');
    else App.sfx('fail');
  };
  App.fmt = function (x, d) { return (Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toString(); };
})();
