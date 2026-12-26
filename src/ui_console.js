/* ui_console.js — Console tab: write the VM8 interpreter for YOUR CPU and play games on it. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, V = window.Vm8, CPU = window.CPU;
  App.addStr({
    tab_console: { en: 'My Console', fa: 'کنسول من' },
    cn_intro: { en: 'The big bridge: your CPU is not a toy any more. VM8 is a tiny game console that exists only as bytecode. YOU write its interpreter in the assembly of the CPU you designed; then games written for VM8 run on your processor, one fetch–decode–execute loop at a time. A faster CPU or a smarter interpreter means a faster console.',
      fa: 'پل بزرگ: CPU تو دیگر اسباب‌بازی نیست. VM8 یک کنسول بازی کوچک است که فقط به شکل بایت‌کد وجود دارد. مفسر آن را خودت به اسمبلی همان CPU طراحی‌کرده‌ات می‌نویسی؛ بعد بازی‌های VM8 روی پردازندهٔ تو اجرا می‌شوند، با یک حلقهٔ واکشی–رمزگشایی–اجرا. CPU سریع‌تر یا مفسر هوشمندتر یعنی کنسول سریع‌تر.' },
    cn_spec: { en: 'VM8 specification', fa: 'مشخصات VM8' },
    cn_memmap: { en: 'Your CPU RAM (256 bytes): V0–V7 at 0x00–0x07 · your own variables from 0x08 · game ROM at 0x40–0xFF (2 bytes per instruction: opcode<<4 | x, operand). Output (OUT, two values each): BEEP = 0xF2, note · PLOT x,y = (x, y) · CLS = (0xF0, 0) · FRAME = (0xF1, 0). IN = key byte of this frame: bit0 left, bit1 right, bit2 up, bit3 down, bit4 fire. Screen 16×16, pixels toggle (XOR).',
      fa: 'RAM پردازندهٔ تو (۲۵۶ بایت): ‏V0–V7 در آدرس ۰x۰۰–۰x۰۷ · متغیرهای خودت از ۰x۰۸ · ROM بازی در ۰x۴۰–۰xFF (هر دستور ۲ بایت: opcode<<4 | x و عملوند). خروجی (OUT، هر بار دو مقدار): ‏PLOT x,y = ‏(x, y) · ‏CLS = ‏(0xF0, 0) · ‏FRAME = ‏(0xF1, 0). ‏IN = بایت کلید این فریم: بیت۰ چپ، بیت۱ راست، بیت۲ بالا، بیت۳ پایین، بیت۴ آتش. صفحه ۱۶×۱۶ و پیکسل‌ها XOR می‌شوند.' },
    cn_interp: { en: 'Your interpreter (assembly of your CPU)', fa: 'مفسر تو (اسمبلی CPU خودت)' }, cn_game: { en: 'Game (VM8 assembly)', fa: 'بازی (اسمبلی VM8)' },
    cn_load: { en: 'Load game', fa: 'بارگذاری بازی' }, cn_ref: { en: '💡 Load a reference interpreter (spoiler)', fa: '💡 بارگذاری مفسر مرجع (لو‌دادن راه‌حل)' },
    cn_run: { en: '▶ Power on', fa: '▶ روشن کردن' }, cn_pause: { en: '⏸ Pause', fa: '⏸ توقف' }, cn_judge: { en: '✔ Judge my interpreter', fa: '✔ داوری مفسر' },
    cn_err: { en: 'Error', fa: 'خطا' }, cn_cpu: { en: 'CPU', fa: 'پردازنده' }, cn_cpf: { en: 'cycles per frame', fa: 'چرخه در هر فریم' }, cn_fps: { en: 'possible frame rate', fa: 'نرخ فریم ممکن' },
    cn_frames: { en: 'frames', fa: 'فریم' }, cn_keys: { en: 'Keys: ← → ↑ ↓ / WASD, Space = fire', fa: 'کلیدها: ← → ↑ ↓ / WASD و فاصله = آتش' },
    cn_stars: { en: 'Stars: bundled games match the reference exactly · hidden opcode torture test passes · fast (≤ 1.3× the reference interpreter’s cycles per VM instruction)', fa: 'ستاره‌ها: بازی‌های همراه دقیقاً مثل مرجع اجرا شوند · آزمون پنهان فشار دستورها پاس شود · سریع (حداکثر ۱٫۳ برابر چرخهٔ هر دستور VM در مفسر مرجع)' },
    cn_cpi: { en: 'cycles per VM instruction', fa: 'چرخه در هر دستور VM' }, cn_par: { en: 'reference', fa: 'مرجع' },
    cn_snd: { en: 'Sound', fa: 'صدا' }, cn_tone: { en: 'tone', fa: 'نت' }, cn_silent: { en: 'silent', fa: 'بی‌صدا' },
    cn_bonus: { en: 'Bonus: sound + timer (BEEP / TIME)', fa: 'جایزه: صدا و تایمر (BEEP / TIME)' },
    cn_bonus_ok: { en: 'your interpreter plays the jingle exactly like the reference', fa: 'مفسر تو آهنگک را دقیقاً مثل مرجع می‌نوازد' },
    cn_bonus_no: { en: 'not yet: your interpreter needs opcode E — operand 0 = BEEP (OUT 0xF2, then OUT Vx), operand 1 = TIME (Vx = frames shown so far, counted by you at each FRAME)', fa: 'هنوز نه: مفسرت باید کد عمل E را بفهمد — عملوند ۰ = BEEP (OUT 0xF2 و بعد OUT Vx)، عملوند ۱ = TIME (Vx = تعداد فریم‌های نشان‌داده‌شده تا حالا؛ خودت در هر FRAME می‌شماری)' },
    cn_snd_note: { en: 'The browser plays one square-wave tone per frame (note n sounds at 55·2^(n/12) Hz). Sound is judged on the data you send, so it counts even when muted.', fa: 'مرورگر برای هر فریم یک صدای موج مربعی می‌نوازد (نت n با بسامد ۵۵·۲^(n/۱۲) هرتز). داوری روی داده‌ای است که می‌فرستی، پس بی‌صدا هم حساب می‌شود.' },
    cn_nofr: { en: 'No FRAME came out within the cycle budget: is your loop stuck or are you not sending 0xF1, 0?', fa: 'در بودجهٔ چرخه هیچ FRAME‌ای خارج نشد: حلقه‌ات گیر کرده یا ۰xF1 و ۰ را نمی‌فرستی؟' },
    cn_halt: { en: 'The CPU halted.', fa: 'پردازنده متوقف شد.' },
    cn_gm: { en: 'Game missions: write VM8 games', fa: 'مأموریت‌های بازی‌نویسی: بازی VM8 بنویس' }, cn_gm_note: { en: 'You are the game programmer now. The host checks every frame of your game pixel by pixel against the reference, on visible and hidden key scripts. Use the preview to watch it, then send it to your console to run it on your own CPU.', fa: 'حالا تو برنامه‌نویس بازی هستی. میزبان هر فریم بازی‌ات را پیکسل‌به‌پیکسل با مرجع روی اسکریپت‌های کلید دیده‌شده و پنهان مقایسه می‌کند. با پیش‌نمایش ببین، بعد برای اجرا روی CPU خودت به کنسول بفرست.' },
    cn_prev: { en: '▶ Preview', fa: '▶ پیش‌نمایش' }, cn_send: { en: '➜ Send to my console', fa: '➜ فرستادن به کنسولم' }, cn_gjudge: { en: '✔ Judge game', fa: '✔ داوری بازی' }, cn_gstars: { en: 'Stars: visible keys correct · hidden key scripts correct · compact (≤ reference + 8 bytes)', fa: 'ستاره‌ها: کلیدهای دیده‌شده درست · اسکریپت‌های کلید پنهان درست · فشرده (حداکثر مرجع + ۸ بایت)' }, cn_stopped: { en: 'the game stopped before enough frames', fa: 'بازی پیش از رسیدن به فریم کافی متوقف شد' },
    cn_learn: { en: 'What you just built', fa: 'چه ساخته‌ای' },
    cn_l1: { en: 'An emulator/virtual machine is exactly this loop: fetch bytes, decode the opcode, do the work, repeat. Every console emulator, every JVM and every game scripting engine works this way.', fa: 'شبیه‌ساز یا ماشین مجازی دقیقاً همین حلقه است: بایت‌ها را بخوان، opcode را رمزگشایی کن، کار را انجام بده و تکرار کن. هر شبیه‌ساز کنسول، هر JVM و هر موتور اسکریپت بازی همین‌طور کار می‌کند.' },
    cn_l2: { en: 'Dispatch cost matters: a chain of compares costs more cycles for the later opcodes. Reordering by frequency, or a smarter decode, is real emulator optimization.', fa: 'هزینهٔ توزیع مهم است: زنجیرهٔ مقایسه برای opcodeهای آخر چرخهٔ بیشتری می‌خورد. چیدن به‌ترتیب تکرار یا رمزگشایی هوشمندتر همان بهینه‌سازی واقعی شبیه‌سازهاست.' },
    cn_l4: { en: 'Sound and a timer need no new hardware: BEEP is just another pair on the OUT port (0xF2, note) and TIME is a counter your interpreter keeps in RAM[9] (add 1 at every FRAME). Real consoles do the same with sound registers and a vertical-blank counter; “one tone per frame” is how the first game-console chips worked.', fa: 'صدا و تایمر سخت‌افزار تازه نمی‌خواهند: BEEP فقط یک جفت دیگر روی درگاه OUT است (۰xF2 و نت) و TIME شمارنده‌ای است که مفسر تو در RAM[9] نگه می‌دارد (در هر FRAME یکی اضافه کن). کنسول‌های واقعی همین کار را با ثبات‌های صدا و شمارندهٔ بازگشت عمودی می‌کنند؛ «یک نت در هر فریم» همان روشی است که تراشه‌های اولین کنسول‌ها کار می‌کردند.' },
    cn_l5: { en: 'You can write the interpreter in Mini too: the compiler turns it into assembly for your CPU, and the compiled code is shown under the judge result. Compare its cycles per frame with the hand-written reference: that gap is what a compiler costs you.', fa: 'مفسر را می‌توانی با Mini هم بنویسی: کامپایلر آن را به اسمبلی CPU خودت تبدیل می‌کند و کد ساخته‌شده زیر نتیجهٔ داوری نشان داده می‌شود. چرخه در هر فریم آن را با مرجع دست‌نویس مقایسه کن؛ این فاصله هزینهٔ کامپایلر است.' },
    cn_l3: { en: 'Your CPU design shows up here: without LDX/STX the interpreter is painful, a single-cycle design or wider datapath changes the frame rate. Go back to the CPU lab and compare.', fa: 'طراحی CPU تو این‌جا اثرش را نشان می‌دهد: بدون LDX/STX نوشتن مفسر دردناک است و طراحی تک‌چرخه یا مسیر داده پهن‌تر نرخ فریم را عوض می‌کند. به آزمایشگاه CPU برگرد و مقایسه کن.' }
  });
  var S = null, timer = null, keyMask = 0, keyHandler = null;
  function cfg() { return App.save.cfg ? App.save.cfg : CPU.PRESETS.classic8; }
  function sv() { var a = App.save.con = App.save.con || {}; if (a.game == null) a.game = V.ROMS[0].src; if (a.interp == null) a.interp = '; Write the VM8 interpreter for your CPU here.\n; State: V0..V7 in RAM 0..7, your vpc in RAM[8], ROM at RAM[0x40..].\nfetch:\n  ; load the 2 bytes at ROM[vpc], advance vpc, decode, execute, JMP fetch\n  JMP fetch\n'; a.stars = a.stars || 0; return a; }
  function cnLang() { return sv().lang === 'mini' ? 'mini' : 'asm'; }
  function miniStub() { return '// Write the VM8 interpreter in Mini (compiled for YOUR CPU).\n// State: V0..V7 = mem[0..7], vpc = mem[8], frame counter = mem[9], ROM at mem[64..].\n// out(240)/out(0) = clear, out(241)/out(0) = frame, out(242)/out(note) = beep, in() = keys.\nvpc = 0;\nrun = 1;\nwhile (run) {\n  a = mem[vpc + 64];\n  b = mem[vpc + 65];\n  vpc = vpc + 2;\n  run = 0;\n}'; }
  function errList(errs) { return errs.map(function (e) { var m = App.t('mn_e_' + e.code), p = e.p || {}; Object.keys(p).forEach(function (k) { m = m.split('{' + k + '}').join(String(p[k])); }); return { line: e.line || 0, en: m, code: e.code }; }); }
  // the CPU assembly to run: the player's own assembly, or Mini compiled for the player's CPU
  function cpuSource() {
    if (cnLang() !== 'mini') return { ok: true, asm: S.ita.value };
    var r = window.Mini.compile(S.ita.value, cfg());
    if (!r.ok) return { ok: false, errors: errList(r.errors) };
    return { ok: true, asm: r.asm };
  }
  function stop() { if (G.timer) { clearInterval(G.timer); G.timer = null; } if (timer) { clearInterval(timer); timer = null; } if (S) S.playing = false; if (keyHandler) { document.removeEventListener('keydown', keyHandler.d); document.removeEventListener('keyup', keyHandler.u); keyHandler = null; } keyMask = 0; }

  function boot() {
    stop(); S.err = null; S.m = null; S.frames = 0; S.scr = new Uint8Array(256); S.shown = new Uint8Array(256); S.outIdx = 0; S.cpf = null; S.msg = ''; S.tone = 0; S.pend = 0;
    var c = CPU.normalize(cfg()), isa = CPU.buildISA(c), g = V.assemble(S.gta.value);
    if (!g.ok) { S.err = 'VM8 game, ' + g.errors.map(function (e) { return 'L' + e.line + ' ' + e.en; }).join(' | '); return false; }
    var cs = cpuSource(); if (!cs.ok) { S.err = 'Mini, ' + cs.errors.map(function (e) { return 'L' + e.line + ' ' + e.en; }).join(' | '); return false; }
    var asm = CPU.assemble(cs.asm, c, isa);
    if (!asm.ok) { S.err = 'CPU, ' + asm.errors.map(function (e) { return 'L' + e.line + ' ' + (e.en || e.code); }).join(' | '); return false; }
    S.cfgc = c; S.m = new CPU.Machine(c, asm, { mem: V.image(g.rom), input: [0, 0, 0, 0] }); S.lastFrameCycles = 0; return true;
  }
  var AC = null;
  function soundOn() { return sv().sound !== false; }
  function audioReady() {
    try { if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return false; AC = new C(); } if (AC.state === 'suspended') AC.resume(); return true; } catch (e) { return false; }
  }
  function playTone(n) {
    if (!n || !soundOn() || !audioReady()) return;
    try {
      var o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime;
      o.type = 'square'; o.frequency.value = V.noteHz(n); g.gain.setValueAtTime(0.04, t0); g.gain.linearRampToValueAtTime(0, t0 + 0.075);
      o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 0.08);
    } catch (e) { /* no audio */ }
  }
  function ov(o) { return o && typeof o === 'object' ? o.v : o; }
  function stepFrame() {
    var m = S.m; if (!m || S.msg) return; m.input = [keyMask, keyMask, keyMask, keyMask]; var budget = m.cycles + 300000, got = false;
    while (!m.halted && !m.error && m.cycles < budget && !got) {
      m.step();
      while (S.outIdx + 1 < m.out.length) {
        var a = ov(m.out[S.outIdx]), b = ov(m.out[S.outIdx + 1]); S.outIdx += 2;
        if (a === 0xF0) S.scr.fill(0); else if (a === 0xF2) S.pend = b; else if (a === 0xF1) { S.shown = S.scr.slice(); S.tone = S.pend || 0; S.pend = 0; playTone(S.tone); S.frames++; S.cpf = m.cycles - S.lastFrameCycles; S.lastFrameCycles = m.cycles; got = true; } else if (a < 16) S.scr[(b & 15) * 16 + a] ^= 1;
      }
    }
    if (m.error) S.msg = t('cn_err') + ': ' + (m.error.en || m.error.code || m.error); else if (m.halted && !got) S.msg = t('cn_halt'); else if (!got) S.msg = t('cn_nofr');
  }
  function draw() {
    var cv = S.cv, c = cv.getContext('2d'), s = cv.width / 16; c.fillStyle = '#06130a'; c.fillRect(0, 0, cv.width, cv.height);
    for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { c.fillStyle = S.shown[y * 16 + x] ? '#7cfc9a' : '#0c2415'; c.fillRect(x * s + 1, y * s + 1, s - 2, s - 2); }
  }
  function info() {
    var box = h('div'), c = CPU.cost(cfg());
    if (S.err) box.appendChild(h('div', { class: 'msg bad', 'data-cn-err': '1', text: t('cn_err') + ': ' + S.err }));
    if (S.msg) box.appendChild(h('div', { class: 'msg bad', 'data-cn-msg': '1', text: S.msg }));
    var fps = S.cpf ? c.mhz * 1e6 / S.cpf : null;
    box.appendChild(h('div', { class: 'dim', 'data-cn-frames': S.frames, style: 'direction:ltr;text-align:left', text: t('cn_cpu') + ' "' + (cfg().name || '') + '" · ' + c.mhz.toFixed(1) + ' MHz · ' + t('cn_frames') + ' ' + S.frames + (S.cpf ? ' · ' + t('cn_cpf') + ' ' + S.cpf + ' · ' + t('cn_fps') + ' ' + Math.round(fps) + ' fps' : '') }));
    box.appendChild(h('div', { class: 'dim', 'data-cn-tone': S.tone || 0, style: 'unicode-bidi:plaintext', text: (S.tone ? '🔊 ' + t('cn_tone') + ' ' + S.tone + ' · ' + Math.round(V.noteHz(S.tone)) + ' Hz' : '🔇 ' + t('cn_silent')) }));
    box.appendChild(h('div', { class: 'dim', text: t('cn_keys') }));
    return box;
  }
  function judgeView() {
    var r = S.res, box = h('div'); if (!r) return box;
    if (r.stage !== 'run') { box.appendChild(h('div', { class: 'msg bad', 'data-cn-jerr': '1', text: t('cn_err') + ': ' + r.errors.map(function (e) { return 'L' + e.line + ' ' + (e.en || e.code); }).join(' | ') })); return box; }
    r.tests.forEach(function (x) { box.appendChild(h('div', { class: x.verdict === 'AC' ? 'good-t' : 'bad-t', style: 'text-align:start', text: '#' + x.n + ' ' + x.name[App.lang] + ' — ' + x.verdict + (x.at >= 0 ? ' (output #' + x.at + ')' : '') + (x.error ? ' ' + (x.error.en || '') : '') })); });
    box.appendChild(h('div', { class: 'msg ' + (r.ok ? 'ok' : 'bad'), 'data-cn-stars': r.stars.map(function (q) { return q ? 1 : 0; }).join(''), style: 'direction:ltr;text-align:left', text: (r.stars[0] ? '★' : '☆') + (r.stars[1] ? '★' : '☆') + (r.stars[2] ? '★' : '☆') + (r.cpi ? '   ' + t('cn_cpi') + ': ' + r.cpi.toFixed(1) + ' / ' + t('cn_par') + ' ' + r.refCpi.toFixed(1) : '') }));
    if (r.bonus) box.appendChild(h('div', { class: 'msg ' + (r.bonus.ok ? 'ok' : 'bad'), 'data-cn-bonus': r.bonus.ok ? 1 : 0, text: '🎵 ' + t('cn_bonus') + ': ' + (r.bonus.ok ? '✓ ' + t('cn_bonus_ok') : '✗ ' + (r.bonus.verdict !== 'AC' ? r.bonus.verdict + ' — ' : '') + t('cn_bonus_no')) }));
    box.appendChild(h('div', { class: 'dim', text: t('cn_stars') })); return box;
  }
  function refresh() { draw(); S.info.innerHTML = ''; S.info.appendChild(info()); S.jbox.innerHTML = ''; S.jbox.appendChild(judgeView()); if (S.compiled) S.jbox.appendChild(h('details', { 'data-cn-compiled': '1' }, h('summary', { text: t('mn_compiled') }), h('pre', { class: 'asmbox', style: 'direction:ltr;white-space:pre', text: S.compiled }))); S.btnRun.textContent = S.playing ? t('cn_pause') : t('cn_run'); }
  function keyDown(e, down) {
    var map = { ArrowLeft: 1, a: 1, ArrowRight: 2, d: 2, ArrowUp: 4, w: 4, ArrowDown: 8, s: 8, ' ': 16 }, b = map[e.key]; if (!b) return;
    if (e.target && /TEXTAREA|INPUT|SELECT/.test(e.target.tagName)) return; e.preventDefault(); keyMask = down ? (keyMask | b) : (keyMask & ~b);
  }
  var G = { timer: null };
  function gamePanel(a, romSel) {
    a.gsrc = a.gsrc || {}; a.gstars = a.gstars || {}; a.gid = a.gid || V.GAMES[0].id;
    function cur() { return V.GAMES.filter(function (x) { return x.id === a.gid; })[0] || V.GAMES[0]; }
    var g = cur(), box = h('div', { class: 'panel', 'data-cn-gpanel': '1' }), jbox = App.live(h('div')), cv = h('canvas', { width: 224, height: 224, class: 'arcv', 'data-cn-gcanvas': '1', role: 'img', 'aria-label': (App.lang === 'en' ? 'Game preview' : 'پیش‌نمایش بازی') }), info = h('div', { class: 'dim' });
    var ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_game'), 'data-cn-gcode': '1', spellcheck: 'false', rows: 12 }); ta.value = a.gsrc[g.id] != null ? a.gsrc[g.id] : '; ' + g.title.en + '\n';
    ta.addEventListener('input', function () { a.gsrc[g.id] = ta.value; App.persist(); });
    function gstop() { if (G.timer) { clearInterval(G.timer); G.timer = null; } }
    function drawFrame(fr) { var c = cv.getContext('2d'), s = cv.width / 16; c.fillStyle = '#06130a'; c.fillRect(0, 0, cv.width, cv.height); for (var i = 0; i < 256; i++) { c.fillStyle = fr && fr[i] ? '#7cfc9a' : '#0c2415'; c.fillRect((i % 16) * s + 1, Math.floor(i / 16) * s + 1, s - 2, s - 2); } }
    var sel = h('select', { 'data-cn-gsel': '1', onchange: function (e) { a.gid = e.target.value; App.persist(); App.setTab('console'); } }, V.GAMES.map(function (x) { return h('option', { value: x.id, selected: x.id === a.gid, text: x.id + ' · ' + x.title[App.lang] }); }));
    var total = V.GAMES.reduce(function (n, x) { return n + (a.gstars[x.id] || 0); }, 0);
    var bPrev = h('button', { 'data-cn-gprev': '1', text: t('cn_prev'), onclick: function () {
      gstop(); var as = V.assemble(ta.value); jbox.innerHTML = '';
      if (!as.ok) { jbox.appendChild(h('div', { class: 'msg bad', 'data-cn-gerr': '1', text: t('cn_err') + ': ' + as.errors.map(function (e) { return 'L' + e.line + ' ' + e.en; }).join(' | ') })); return; }
      var r = V.gameScreens(as.rom, g.keys[0], g.frames), i = 0; info.textContent = r.frames.length + ' / ' + g.frames + ' ' + t('cn_frames') + (r.frames.length < g.frames ? ' — ' + t('cn_stopped') : ''); info.setAttribute('data-cn-gframes', r.frames.length);
      if (!r.frames.length) { drawFrame(null); return; } if (soundOn()) audioReady(); G.timer = setInterval(function () { if (!cv.isConnected) { gstop(); return; } var k = i % r.frames.length; drawFrame(r.frames[k]); playTone(r.tones[k]); info.setAttribute('data-cn-gtone', r.tones[k] || 0); i++; }, 110); } });
    var bSend = h('button', { 'data-cn-gsend': '1', text: t('cn_send'), onclick: function () { S.gta.value = ta.value; a.game = ta.value; S.m = null; App.persist(); window.scrollTo(0, 0); } });
    var bJ = h('button', { class: 'primary', 'data-cn-gjudge': '1', text: t('cn_gjudge'), onclick: function () {
      gstop(); var r = V.judgeGame(g, ta.value); jbox.innerHTML = '';
      if (r.stage !== 'run') { jbox.appendChild(h('div', { class: 'msg bad', 'data-cn-gerr': '1', text: t('cn_err') + ': ' + r.errors.map(function (e) { return 'L' + e.line + ' ' + e.en; }).join(' | ') })); return; }
      r.tests.forEach(function (x) { jbox.appendChild(h('div', { class: x.verdict === 'AC' ? 'good-t' : 'bad-t', style: 'direction:ltr;text-align:left', text: '#' + x.n + (x.hidden ? ' (hidden)' : '') + ' ' + x.verdict + (x.verdict === 'AC' ? '' : ' — frame ' + x.frame) })); });
      var n = r.stars.filter(Boolean).length, o0 = a.gstars[g.id] || 0; if (n > o0) { a.gstars[g.id] = n; App.persist(); } App.won(n, o0);
      jbox.appendChild(h('div', { class: 'msg ' + (r.ok ? 'ok' : 'bad'), 'data-cn-gstars': r.stars.map(function (q) { return q ? 1 : 0; }).join(''), style: 'direction:ltr;text-align:left', text: (r.stars[0] ? '★' : '☆') + (r.stars[1] ? '★' : '☆') + (r.stars[2] ? '★' : '☆') + '   ' + r.size + ' B / ' + r.par + ' B' }));
      jbox.appendChild(h('div', { class: 'dim', text: t('cn_gstars') })); } });
    drawFrame(null);
    box.appendChild(h('h3', { text: '🎮 ' + t('cn_gm') })); box.appendChild(h('p', { class: 'dim', text: t('cn_gm_note') }));
    box.appendChild(h('div', { class: 'row wrap' }, h('label', null, sel), h('span', { class: 'dim', style: 'direction:ltr', 'data-cn-gtotal': total, text: '★ ' + total + ' / ' + V.GAMES.length * 3 })));
    box.appendChild(h('p', { text: g.brief[App.lang] }));
    box.appendChild(h('div', { class: 'argrid c8grid' }, h('div', null, ta, h('div', { class: 'row wrap' }, bPrev, bJ, bSend), jbox), h('div', null, cv, info)));
    box.appendChild(App.spritePanel('vm8', { get: function () { return ta.value; }, set: function (txt) { ta.value = txt; a.gsrc[g.id] = txt; App.persist(); }, append: function (txt) { ta.value = ta.value.replace(/\s+$/, '') + '\n' + txt; a.gsrc[g.id] = ta.value; App.persist(); } }));
    return box;
  }
  function mount(main) {
    function mountAgain() { while (main.firstChild) main.removeChild(main.firstChild); mount(main); }
    stop(); var a = sv(); S = { m: null, err: null, msg: '', res: null, playing: false, frames: 0, scr: new Uint8Array(256), shown: new Uint8Array(256), outIdx: 0, cpf: null };
    main.appendChild(App.intro(t('cn_intro')));
    var spec = h('details', { class: 'panel' }, h('summary', { text: t('cn_spec') }), h('p', { class: 'dim', text: t('cn_memmap') }));
    var tb = h('table', { class: 'tt', style: 'direction:ltr' }); V.DOC.forEach(function (d) { tb.appendChild(h('tr', null, h('td', { text: d[0] }), h('td', { text: d[1] }))); }); spec.appendChild(h('div', { style: 'overflow-x:auto' }, tb)); main.appendChild(spec);
    S.ita = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_interp'), 'data-cn-interp': '1', spellcheck: 'false', rows: 18 }); S.ita.value = cnLang() === 'mini' ? (a.interpMini != null ? a.interpMini : miniStub()) : a.interp; S.ita.addEventListener('input', function () { if (cnLang() === 'mini') a.interpMini = S.ita.value; else a.interp = S.ita.value; S.m = null; App.persist(); });
    S.gta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_game'), 'data-cn-game': '1', spellcheck: 'false', rows: 12 }); S.gta.value = a.game; S.gta.addEventListener('input', function () { a.game = S.gta.value; S.m = null; App.persist(); });
    var sel = h('select', { 'aria-label': App.t('a11y_rom'), 'data-cn-rom': '1' }, V.ROMS.concat(V.EXTRA).map(function (r, i) { return h('option', { value: i, text: r.name[App.lang] }); }));
    var bLoad = h('button', { 'data-cn-load': '1', text: t('cn_load'), onclick: function () { S.gta.value = V.ROMS.concat(V.EXTRA)[+sel.value].src; a.game = S.gta.value; App.persist(); stop(); S.m = null; refresh(); } });
    var bRef = h('button', { class: 'ghost', 'data-cn-ref': '1', text: t('cn_ref'), onclick: function () { if (cnLang() === 'mini') { S.ita.value = window.Mini.VM8_REF; a.interpMini = S.ita.value; } else { S.ita.value = V.REF_INTERP; a.interp = S.ita.value; } S.m = null; App.persist(); } });
    S.cv = h('canvas', { width: 320, height: 320, class: 'arcv', 'data-cn-canvas': '1', role: 'img', 'aria-label': (App.lang === 'en' ? 'Console screen' : 'صفحهٔ کنسول') }); S.info = h('div'); S.jbox = App.live(h('div'));
    S.btnRun = h('button', { class: 'primary', 'data-cn-run': '1', onclick: function () {
      if (S.playing) { stop(); refresh(); return; } if (soundOn()) audioReady(); if (!S.m || S.m.halted || S.msg) { if (!boot()) { refresh(); return; } } S.playing = true;
      keyHandler = { d: function (e) { keyDown(e, true); }, u: function (e) { keyDown(e, false); } }; document.addEventListener('keydown', keyHandler.d); document.addEventListener('keyup', keyHandler.u);
      timer = setInterval(function () { if (!S.cv.isConnected) { stop(); return; } stepFrame(); if (S.msg) stop(); refresh(); }, 80); refresh(); } });
    var bSnd = h('button', { class: 'ghost', 'data-cn-sound': soundOn() ? 1 : 0, text: (soundOn() ? '🔊 ' : '🔇 ') + t('cn_snd'), onclick: function (e) {
      a.sound = !soundOn(); App.persist(); e.target.textContent = (soundOn() ? '🔊 ' : '🔇 ') + t('cn_snd'); e.target.setAttribute('data-cn-sound', soundOn() ? 1 : 0); if (soundOn()) audioReady(); } });
    var bStep = h('button', { 'data-cn-step': '1', text: '▸ 1 ' + t('cn_frames'), onclick: function () { stop(); if (!S.m || S.msg) { if (!boot()) { refresh(); return; } } stepFrame(); refresh(); } });
    var bJ = h('button', { class: 'primary', 'data-cn-judge': '1', text: t('cn_judge'), onclick: function () { stop(); var cs = cpuSource(); S.res = cs.ok ? V.judge(cfg(), cs.asm) : { stage: 'asm', ok: false, errors: cs.errors }; S.compiled = cnLang() === 'mini' && cs.ok ? cs.asm : null; if (S.res.stage === 'run') { var n = S.res.stars.filter(Boolean).length, o1 = a.stars; if (n > a.stars) { a.stars = n; App.persist(); } App.won(n, o1); } else App.won(0, 0); refresh(); } });
    var pad = h('div', { class: 'row wrap' }, [['◀', 1], ['▲', 4], ['▼', 8], ['▶', 2], ['●', 16]].map(function (k) { return h('button', { text: k[0], 'data-cn-key': k[1], onpointerdown: function (e) { e.preventDefault(); keyMask |= k[1]; }, onpointerup: function () { keyMask &= ~k[1]; }, onpointerleave: function () { keyMask &= ~k[1]; } }); }));
    var langSel = h('select', { 'data-cn-lang': '1', 'aria-label': t('mn_lang') }, h('option', { value: 'asm', text: t('mn_asm') }), h('option', { value: 'mini', text: t('mn_mini') })); langSel.value = cnLang();
    langSel.onchange = function () { stop(); a.lang = langSel.value; S.ita.value = cnLang() === 'mini' ? (a.interpMini != null ? a.interpMini : miniStub()) : a.interp; S.m = null; S.res = null; S.compiled = null; App.persist(); mountAgain(); };
    var left = h('div', { class: 'panel' }, h('h4', { text: t('cn_interp') + '  ★ ' + a.stars + ' / 3' }), h('div', { class: 'row wrap' }, h('label', { class: 'row' }, h('span', { class: 'dim', text: t('mn_lang') }), langSel)), S.ita, h('div', { class: 'row wrap' }, bJ, bRef), S.jbox);
    pad.className = 'dpad';
    var device = h('div', { class: 'handheld' }, h('div', { class: 'bezel' }, S.cv), h('div', { class: 'brand', text: 'VM8' }), pad);
    var right = h('div', { class: 'panel' }, device, h('div', { class: 'row wrap' }, S.btnRun, bStep, bSnd), S.info, h('p', { class: 'dim', text: t('cn_snd_note') }), h('h4', { text: t('cn_game') }), h('div', { class: 'row wrap' }, sel, bLoad), S.gta);
    main.appendChild(h('div', { class: 'argrid c8grid' }, left, right));
    main.appendChild(gamePanel(a, sel));
    var learn = h('div', { class: 'panel' }, h('h3', { text: '💡 ' + t('cn_learn') })); ['cn_l1', 'cn_l2', 'cn_l3', 'cn_l4', 'cn_l5'].forEach(function (k) { learn.appendChild(h('p', { text: t(k) })); }); main.appendChild(learn);
    refresh();
  }
  App.consoleLab = { mount: mount };
})();
