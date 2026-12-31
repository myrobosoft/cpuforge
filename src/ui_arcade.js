/* ui_arcade.js — Arcade tab: run "Maze Bot" on YOUR CPU, frame by frame, and redesign the character. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, A = window.Arcade, CPU = window.CPU;
  function L(en, fa) { return App.lang === 'fa' ? fa : en; }
  function fnum(n) { return App.lang === 'fa' ? String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) : String(n); }
  App.addStr({
    tab_arcade: { en: 'Arcade', fa: 'بازی' },
    ar_intro: { en: 'Your CPU runs a real game. Every frame is a pass of your program: it reads the joystick (IN), moves the characters and reports their positions (OUT). Step frame by frame, rewind, read the registers, rewrite the code, redraw the character. The faster your CPU design, the higher the frame rate.',
      fa: 'پردازندهٔ تو یک بازی واقعی را اجرا می‌کند. هر فریم یک دور از برنامهٔ توست: جوی‌استیک را می‌خواند (IN)، شخصیت‌ها را جابه‌جا می‌کند و جایشان را گزارش می‌دهد (OUT). فریم‌به‌فریم جلو برو، به عقب برگرد، ثبات‌ها را بخوان، کد را عوض کن و شخصیت را دوباره بکش. هرچه طراحی CPU سریع‌تر باشد نرخ فریم بالاتر است.' },
    ar_frame: { en: 'frame', fa: 'فریم' }, ar_score: { en: 'score', fa: 'امتیاز' }, ar_cyc: { en: 'cycles this frame', fa: 'کلاک این فریم' },
    ar_fps: { en: 'fps your CPU can reach', fa: 'fps قابل‌دستیابی با CPU تو' },
    ar_back: { en: '⏮ Frame back', fa: '⏮ یک فریم عقب' }, ar_step: { en: '⏭ Next frame', fa: '⏭ فریم بعد' },
    ar_instr: { en: '▸ One instruction', fa: '▸ یک دستور' }, ar_play: { en: '▶ Play', fa: '▶ پخش' }, ar_pause: { en: '⏸ Pause', fa: '⏸ توقف' },
    ar_reset: { en: '↺ Restart', fa: '↺ از اول' }, ar_speed: { en: 'speed (frames/s)', fa: 'سرعت (فریم/ثانیه)' },
    ar_keys: { en: 'Arrows / WASD or the pad. When paused, a press = one frame. While playing, the last direction keeps going.', fa: 'کلیدهای جهت / WASD یا دکمه‌ها. در حالت توقف هر فشار = یک فریم. هنگام پخش آخرین جهت ادامه می‌یابد.' },
    ar_code: { en: 'Game program (runs on your CPU)', fa: 'برنامهٔ بازی (روی CPU تو اجرا می‌شود)' },
    ar_apply: { en: '⚙ Assemble & restart', fa: '⚙ اسمبل و شروع دوباره' }, ar_orig: { en: '↺ Original program', fa: '↺ برنامهٔ اصلی' },
    ar_err: { en: 'The game cannot start', fa: 'بازی شروع نمی‌شود' },
    ar_regs: { en: 'Inside the CPU', fa: 'درون CPU' },
    ar_char: { en: 'Character studio', fa: 'کارگاه شخصیت' }, ar_p0: { en: 'Player, frame A', fa: 'بازیکن، فریم A' }, ar_p1: { en: 'Player, frame B', fa: 'بازیکن، فریم B' }, ar_g: { en: 'Enemy', fa: 'دشمن' },
    ar_col_p: { en: 'player colour', fa: 'رنگ بازیکن' }, ar_col_g: { en: 'enemy colour', fa: 'رنگ دشمن' }, ar_col_w: { en: 'walls', fa: 'دیوار' },
    ar_presets: { en: 'Ready-made looks', fa: 'ظاهرهای آماده' },
    ar_maze: { en: 'Maze editor (click a cell)', fa: 'ویرایش‌گر هزارتو (روی خانه کلیک کن)' },
    ar_win: { en: 'All pellets eaten — you win!', fa: 'همهٔ دانه‌ها خورده شد — بردی!' }, ar_lose: { en: 'Caught!', fa: 'گرفتار شدی!' },
    ar_halt: { en: 'The program halted', fa: 'برنامه متوقف شد' }, ar_crash: { en: 'The CPU stopped with an error', fa: 'CPU با خطا متوقف شد' },
    ar_proto: { en: 'The program did not output 5 values this frame (px, py, gx, gy, status).', fa: 'برنامه در این فریم ۵ مقدار (px، py، gx، gy، status) خروجی نداد.' },
    ar_slow: { en: 'The frame did not finish within 20000 cycles.', fa: 'فریم در ۲۰۰۰۰ کلاک تمام نشد.' },
    ar_lag: { en: 'Too slow for a smooth game: below 30 fps. Try a faster CPU design or a leaner program.', fa: 'برای بازی روان کند است: کمتر از ۳۰ fps. طراحی سریع‌تر یا برنامهٔ کوتاه‌تر امتحان کن.' },
    ar_lock: { en: 'locked', fa: 'قفل' },
    ar_chs: { en: 'Game challenges', fa: 'چالش‌های بازی' },
    ac1_t: { en: 'A1 · Speed run', fa: 'A1 · سرعت' },
    ac1_b: { en: 'Make the game program faster without changing its behaviour: the 60-frame test run must give exactly the same positions, with at most 90% (★★) or 80% (★★★) of the starter\'s total cycles. Hint: the wall test spends most of its time in a shifting loop; a small lookup table in RAM can replace it.', fa: 'برنامهٔ بازی را بدون تغییر رفتار سریع‌تر کن: اجرای آزمایشی ۶۰ فریمی باید دقیقاً همان جاها را بدهد و حداکثر ۹۰٪ (★★) یا ۸۰٪ (★★★) کلاک برنامهٔ اولیه را بگیرد. راهنمایی: آزمون دیوار بیشترین وقت را در یک حلقهٔ شیفت می‌گذراند؛ یک جدول کوچک در RAM می‌تواند جایش را بگیرد.' },
    ac2_t: { en: 'A2 · Capture the flag: walk through a wall', fa: 'A2 · پرچم: عبور از دیوار' },
    ac2_b: { en: 'This build of the game has a bug in its movement code (read the source below). Find a joystick sequence of at most 20 frames that puts the player inside a wall cell. Joystick values: 1 up, 2 down, 4 left, 8 right; they can be added together.', fa: 'این نسخهٔ بازی در کد حرکتش اشکال دارد (متن را پایین بخوان). دنباله‌ای حداکثر ۲۰ فریمی از جوی‌استیک پیدا کن که بازیکن را داخل یک خانهٔ دیوار ببرد. مقدارها: ۱ بالا، ۲ پایین، ۴ چپ، ۸ راست؛ می‌توان آن‌ها را با هم جمع کرد.' },
    ac3_t: { en: 'A3 · Patch the bug', fa: 'A3 · وصلهٔ اشکال' },
    ac3_b: { en: 'Fix the buggy build so that no joystick input can ever put the player in a wall, while the normal 60-frame run stays identical.', fa: 'نسخهٔ معیوب را طوری درست کن که هیچ ورودی جوی‌استیکی بازیکن را داخل دیوار نبرد و اجرای عادی ۶۰ فریمی هم دقیقاً مثل قبل بماند.' },
    ac_check: { en: '✔ Check', fa: '✔ بررسی' }, ac_input: { en: 'Joystick sequence (numbers, comma separated)', fa: 'دنبالهٔ جوی‌استیک (عددها با ویرگول)' },
    ac_same: { en: 'Same behaviour as the starter', fa: 'رفتار مثل برنامهٔ اولیه' }, ac_diff: { en: 'Behaviour changed: positions differ from the starter\'s run', fa: 'رفتار عوض شده: جاها با اجرای برنامهٔ اولیه فرق دارد' },
    ac_cyc: { en: 'total cycles', fa: 'کل کلاک' }, ac_of: { en: 'of the starter', fa: 'از برنامهٔ اولیه' },
    ac_flag: { en: 'Flag captured!', fa: 'پرچم گرفته شد!' }, ac_nowall: { en: 'Not inside a wall yet. Path:', fa: 'هنوز داخل دیوار نیستی. مسیر:' },
    ac_inwall: { en: 'Still possible: the player enters a wall at frame', fa: 'هنوز ممکن است: بازیکن در فریم زیر داخل دیوار می‌رود:' }, ac_fixed: { en: 'Patched! No input gets through, and normal play is unchanged.', fa: 'وصله شد! هیچ ورودی رد نمی‌شود و بازی عادی دست‌نخورده است.' },
    ac_badseq: { en: 'Enter 1 to 20 numbers between 0 and 15.', fa: 'بین ۱ تا ۲۰ عدد از ۰ تا ۱۵ وارد کن.' }, ac_reveal: { en: 'Show a solution', fa: 'نمایش پاسخ' }
  });

  var P = [
    { n: { en: 'Robot', fa: 'ربات' }, p0: [0x18, 0x3C, 0x5A, 0x7E, 0x7E, 0x3C, 0x24, 0x66], p1: [0x18, 0x3C, 0x5A, 0x7E, 0x7E, 0x3C, 0x24, 0x24] },
    { n: { en: 'Smiley', fa: 'خنده' }, p0: [0x3C, 0x7E, 0xDB, 0xFF, 0xDB, 0xE7, 0x7E, 0x3C], p1: [0x3C, 0x7E, 0xDB, 0xFF, 0xFF, 0xC3, 0x7E, 0x3C] },
    { n: { en: 'Cat', fa: 'گربه' }, p0: [0x42, 0x7E, 0xDB, 0xFF, 0xFF, 0x7E, 0x3C, 0x00], p1: [0x42, 0x7E, 0xDB, 0xFF, 0xE7, 0x7E, 0x3C, 0x00] },
    { n: { en: 'Rocket', fa: 'موشک' }, p0: [0x18, 0x18, 0x3C, 0x3C, 0x7E, 0x7E, 0x66, 0x24], p1: [0x18, 0x18, 0x3C, 0x3C, 0x7E, 0x7E, 0x66, 0x42] }
  ];

  var S = null, timer = null, keyHandler = null;
  function sv() {
    var a = App.save.arcade = App.save.arcade || {};
    if (a.code == null) a.code = A.PROGRAM;
    if (!a.maze) a.maze = A.DEFAULT_MAZE.slice();
    if (!a.sprites) a.sprites = { p0: A.SPRITES.p0.slice(), p1: A.SPRITES.p1.slice(), g: A.SPRITES.g.slice() };
    if (!a.col) a.col = { p: '#4ade80', g: '#f87171', w: '#3b82f6' };
    return a;
  }
  function cfg() { return App.save.cfg ? App.save.cfg : CPU.PRESETS.classic8; }

  function newGame() {
    var a = sv();
    S.game = new A.Game(cfg(), a.code, a.maze); S.snaps = []; S.face = 1; S.dir = 0; stop();
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } if (S) S.playing = false; }

  function doFrame(joy) {
    var g = S.game; if (!g.ok || g.done || g.m.halted) { stop(); return; }
    S.snaps.push(g.snapshot()); if (S.snaps.length > 300) S.snaps.shift();
    if (joy === 4) S.face = -1; else if (joy === 8) S.face = 1;
    var had = g.score;
    g.stepFrame(joy);
    if (g.done) { stop(); App.sfx(g.done === 'win' ? 'win' : 'fail', 3); } else if (g.score > had) App.sfx('click'); // pellet, caught, all eaten
  }

  // ---- drawing -------------------------------------------------------------
  function drawSprite(ctx, rows, x0, y0, cell, color, flip) {
    var px = cell / 8; ctx.fillStyle = color;
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) {
      if ((rows[r] >> (7 - c)) & 1) { var cc = flip ? 7 - c : c; ctx.fillRect(x0 + cc * px, y0 + r * px, Math.ceil(px), Math.ceil(px)); }
    }
  }
  function paint() {
    var g = S.game, a = sv(), cv = S.cv, ctx = cv.getContext('2d'), cell = cv.width / 8;
    ctx.fillStyle = '#0a0f15'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (!g.ok) return;
    var maze = g.maze, reach = {}; A.openCells(maze).forEach(function (k) { reach[k] = 1; });
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      if ((maze[y] >> x) & 1) { ctx.fillStyle = a.col.w; ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2); }
      else if (reach[y * 8 + x] && !g.eaten[y * 8 + x]) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(x * cell + cell / 2, y * cell + cell / 2, cell / 10, 0, 7); ctx.fill(); }
    }
    var s = g.state, anim = g.frame % 2 ? a.sprites.p1 : a.sprites.p0;
    drawSprite(ctx, a.sprites.g, s.gx * cell, s.gy * cell, cell, a.col.g, false);
    drawSprite(ctx, anim, s.px * cell, s.py * cell, cell, a.col.p, S.face < 0);
    if (g.done) {
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, cv.height / 2 - 28, cv.width, 56);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(g.done === 'win' ? t('ar_win') : g.done === 'caught' ? t('ar_lose') : g.done === 'error' ? t('ar_crash') : t('ar_halt'), cv.width / 2, cv.height / 2 + 8);
    }
  }

  function info() {
    var g = S.game, box = S.info; box.innerHTML = '';
    if (!g.ok) {
      box.appendChild(App.errBox(g.errors, { title: t('ar_err'), editor: document.querySelector('[data-ar-code]'), attrs: { 'data-ar-err': '1' } }));
      return;
    }
    var fps = g.fps();
    box.appendChild(h('div', { class: 'ar-stats', 'data-ar-frame': g.frame, 'data-ar-score': g.score, 'data-ar-px': g.state.px, 'data-ar-py': g.state.py, 'data-ar-done': g.done || '' },
      h('span', null, t('ar_frame') + ': ', h('b', { text: fnum(g.frame) })), h('span', null, t('ar_score') + ': ', h('b', { text: fnum(g.score) })),
      h('span', null, t('ar_cyc') + ': ', h('b', { text: fnum(g.cyclesLast) })),
      h('span', null, t('ar_fps') + ': ', h('b', { text: App.ltr(Math.round(fps / 1000) + 'k') })),
      h('span', { class: 'dim', text: App.ltr(g.cfg.name + ' · ' + g.cost.gates + ' gates · ' + g.cost.mhz.toFixed(0) + ' MHz') })));
    if (fps && fps < 30) box.appendChild(h('div', { class: 'msg bad', text: t('ar_lag') }));
    if (g.warn === 'protocol') box.appendChild(h('div', { class: 'msg bad', text: t('ar_proto') }));
    if (g.warn === 'frame-limit') box.appendChild(h('div', { class: 'msg bad', text: t('ar_slow') }));
    if (g.m.error) box.appendChild(h('div', { class: 'msg bad', text: t('ar_crash') + ': ' + App.errText(g.m.error) }));
  }

  function regs() {
    var g = S.game, box = S.regsBox; box.innerHTML = '';
    if (!g.ok) return;
    var m = g.m, tb = h('table', { class: 'tt', style: 'direction:ltr' }), hd = h('tr'), vr = h('tr');
    m.regs.forEach(function (v, i) { hd.appendChild(h('th', { text: 'R' + i })); vr.appendChild(h('td', { text: v })); });
    hd.appendChild(h('th', { text: 'PC' })); vr.appendChild(h('td', { text: m.pc }));
    hd.appendChild(h('th', { text: 'Z C N' })); vr.appendChild(h('td', { text: m.z + ' ' + m.c + ' ' + m.n }));
    tb.appendChild(hd); tb.appendChild(vr);
    box.appendChild(h('div', { style: 'overflow-x:auto' }, tb));
    var mt = h('div', { class: 'dim', style: 'direction:ltr;text-align:left', text: 'RAM[0..8] = ' + m.mem.slice(0, 9).join(' ') + (m.last ? '   last: ' + m.last.m : '') });
    box.appendChild(mt);
  }

  function refresh() { paint(); info(); regs(); S.btnPlay.textContent = S.playing ? t('ar_pause') : t('ar_play'); S.btnBack.disabled = !S.snaps.length; }

  function tick() {
    if (!S.cv.isConnected) { stop(); return; }
    doFrame(S.dir); refresh();
  }
  function play() {
    if (S.playing) { stop(); refresh(); return; }
    if (!S.game.ok || S.game.done) return;
    S.playing = true; timer = setInterval(tick, 1000 / S.speed); refresh();
  }
  function press(joy) {
    if (S.playing) { S.dir = joy; return; }
    doFrame(joy); refresh();
  }

  // ---- editors ---------------------------------------------------------------
  function spriteEditor(key) {
    var a = sv(), box = h('div', { class: 'spr' }), grid = h('div', { class: 'sprgrid', 'data-ar-spr': key });
    function draw() {
      grid.innerHTML = '';
      for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) (function (r, c) {
        var on = (a.sprites[key][r] >> (7 - c)) & 1;
        grid.appendChild(h('button', { class: 'px' + (on ? ' on' : ''), 'data-px': key + ':' + r + ':' + c, 'aria-label': key + ' ' + (r + 1) + ',' + (c + 1), 'aria-pressed': on ? 'true' : 'false', onclick: function () { a.sprites[key][r] ^= 1 << (7 - c); App.persist(); draw(); paint(); } }));
      })(r, c);
    }
    draw(); box.appendChild(h('div', { class: 'dim', text: t('ar_' + key) })); box.appendChild(grid); return box;
  }
  function mazeEditor() {
    var a = sv(), grid = h('div', { class: 'mzgrid', 'data-ar-maze': '1' }), msg = h('div');
    function draw() {
      grid.innerHTML = ''; msg.innerHTML = '';
      for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) (function (x, y) {
        var wall = (a.maze[y] >> x) & 1, border = x === 0 || y === 0 || x === 7 || y === 7, start = (x === 1 && y === 1) || (x === 6 && y === 6);
        grid.appendChild(h('button', { class: 'mz' + (wall ? ' wall' : '') + (border || start ? ' lock' : ''), 'data-mz': x + ',' + y, 'aria-label': (x + 1) + ',' + (y + 1) + (wall ? ' ▮' : ''), text: start ? (x === 1 ? '▶' : '☠') : '', title: border || start ? t('ar_lock') : '',
          onclick: function () { if (border || start) return; a.maze[y] ^= 1 << x; App.persist(); newGame(); draw(); refresh(); } }));
      })(x, y);
    }
    draw(); return h('div', null, h('div', { class: 'dim', text: t('ar_maze') }), grid, msg);
  }

  function chSave() { var a = sv(); a.ch = a.ch || { code: {}, done: {} }; return a.ch; }
  function challenges() {
    var c = chSave(), box = h('div', { class: 'panel', 'data-ar-challenges': '1' }, h('h3', { text: '🏁 ' + t('ar_chs') }));
    function det(id, title, body) { var d = h('details', { class: 'lesson', 'data-ac': id }); d.appendChild(h('summary', { text: title + (c.done[id] ? ' ✓' : '') })); d.appendChild(h('p', { text: body })); return d; }
    function codeBox(id, start) {
      var ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-ac-code': id, spellcheck: 'false', rows: 14 }); ta.value = c.code[id] != null ? c.code[id] : start;
      ta.addEventListener('input', function () { c.code[id] = ta.value; App.persist(); }); return ta;
    }
    function errs(r, ed) { return App.errBox(r.errors, { editor: ed, attrs: { 'data-ac-err': '1' } }); }
    // A1
    var d1 = det('A1', t('ac1_t'), t('ac1_b')), t1 = codeBox('A1', A.PROGRAM), r1 = h('div', { 'data-ac-res': 'A1' });
    d1.appendChild(t1); d1.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-ac-check': 'A1', text: t('ac_check'), onclick: function () {
      var r = A.judgeSpeed(cfg(), t1.value); r1.innerHTML = '';
      if (r.stage !== 'run') { r1.appendChild(errs(r, t1)); return; }
      r1.appendChild(h('div', { class: 'msg ' + (r.same ? 'good' : 'bad'), 'data-ac-stars': r.stars.filter(Boolean).length, text: (r.same ? '✓ ' + t('ac_same') : '✗ ' + t('ac_diff')) }));
      if (r.same) r1.appendChild(h('div', { class: 'dim', text: (r.stars[0] ? '★' : '☆') + (r.stars[1] ? '★' : '☆') + (r.stars[2] ? '★' : '☆') + '  ' + t('ac_cyc') + ': ' + fnum(r.cycles) + ' (' + fnum(Math.round(r.ratio * 100)) + '% ' + t('ac_of') + ')' }));
      var n = r.stars.filter(Boolean).length; if (n > (c.done.A1 || 0)) { c.done.A1 = n; App.persist(); }
    } }), h('button', { class: 'ghost', text: t('ar_orig'), onclick: function () { t1.value = A.PROGRAM; c.code.A1 = A.PROGRAM; App.persist(); } }),
      h('button', { class: 'ghost', text: t('ac_reveal'), onclick: function () { if (window.confirm(t('ch_reveal_ok'))) { t1.value = A.OPT; c.code.A1 = A.OPT; App.persist(); } } })));
    d1.appendChild(r1); box.appendChild(d1);
    // A2
    var d2 = det('A2', t('ac2_t'), t('ac2_b')), r2 = h('div', { 'data-ac-res': 'A2' }), inp = h('input', { type: 'text', 'aria-label': App.t('a11y_input'), inputmode: 'text', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', 'data-ac-seq': '1', style: 'min-width:14em;direction:ltr', placeholder: '8, 8, 2' });
    d2.appendChild(h('pre', { class: 'asmsrc', 'data-ln-start': '25', text: A.BUGGY.split('\n').slice(24, 62).join('\n') }));
    function go() {
      var parts = App.normDigits(inp.value).split(/[\s,;]+/).filter(Boolean), seq = parts.map(Number); r2.innerHTML = '';
      if (!parts.length || seq.some(function (n) { return !/^\d+$/.test(String(n)) || n < 0 || n > 15; }) || seq.length > 20) { r2.appendChild(h('div', { class: 'msg bad', text: t('ac_badseq') })); return; }
      var r = A.judgeAttack(cfg(), seq);
      if (r.ok) { c.done.A2 = 1; App.persist(); r2.appendChild(h('div', { class: 'msg good flagbox', 'data-ac-flag': r.flag }, h('b', { text: '🚩 ' + t('ac_flag') + '  ' }), h('code', { text: r.flag }))); }
      else r2.appendChild(h('div', { class: 'dim', style: 'direction:ltr', text: t('ac_nowall') + ' ' + (r.path || []).map(function (p) { return '(' + p + ')'; }).join(' → ') }));
    }
    d2.appendChild(h('label', { text: t('ac_input') })); d2.appendChild(h('div', { class: 'row wrap' }, inp, App.commaButton(inp), h('button', { class: 'primary', 'data-ac-check': 'A2', text: t('ac_check'), onclick: go })));
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); }); d2.appendChild(r2); box.appendChild(d2);
    // A3
    var d3 = det('A3', t('ac3_t'), t('ac3_b')), t3 = codeBox('A3', A.BUGGY), r3 = h('div', { 'data-ac-res': 'A3' });
    d3.appendChild(t3); d3.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-ac-check': 'A3', text: t('ac_check'), onclick: function () {
      var r = A.judgeFix(cfg(), t3.value); r3.innerHTML = '';
      if (r.stage !== 'run') { r3.appendChild(errs(r, t3)); return; }
      if (r.ok) { c.done.A3 = 1; App.persist(); r3.appendChild(h('div', { class: 'msg good flagbox', 'data-ac-fixed': '1', text: '✓ ' + t('ac_fixed') })); }
      else { if (r.inWall !== null) r3.appendChild(h('div', { class: 'msg bad', text: t('ac_inwall') + ' ' + fnum(r.inWall) })); if (!r.same) r3.appendChild(h('div', { class: 'msg bad', text: t('ac_diff') })); }
    } }), h('button', { class: 'ghost', text: t('ar_orig'), onclick: function () { t3.value = A.BUGGY; c.code.A3 = A.BUGGY; App.persist(); } })));
    d3.appendChild(r3); box.appendChild(d3);
    return box;
  }

  function mount(main) {
    stop(); sv();
    S = { game: null, snaps: [], playing: false, dir: 0, face: 1, speed: 4 };
    newGame();
    var a = sv();
    main.appendChild(App.intro(t('ar_intro')));
    S.cv = h('canvas', { width: 320, height: 320, class: 'arcv', 'data-ar-canvas': '1', role: 'img', 'aria-label': (App.lang === 'en' ? 'Game screen' : 'صفحهٔ بازی') });
    S.info = h('div'); S.regsBox = h('div');
    S.btnPlay = h('button', { class: 'primary', 'data-ar-play': '1', onclick: play });
    S.btnBack = h('button', { 'data-ar-back': '1', text: t('ar_back'), onclick: function () { stop(); if (S.snaps.length) { S.game.restore(S.snaps.pop()); } refresh(); } });
    var step = h('button', { 'data-ar-step': '1', text: t('ar_step'), onclick: function () { stop(); doFrame(0); refresh(); } });
    var instr = h('button', { class: 'ghost', 'data-ar-instr': '1', text: t('ar_instr'), onclick: function () { stop(); S.game.stepInstr(); refresh(); } });
    var rst = h('button', { class: 'ghost', 'data-ar-reset': '1', text: t('ar_reset'), onclick: function () { newGame(); refresh(); } });
    var sp = h('select', { 'data-ar-speed': '1', onchange: function (e) { S.speed = +e.target.value; if (S.playing) { stop(); play(); } } }, [1, 2, 4, 8, 15].map(function (v) { return h('option', { value: v, selected: v === S.speed, text: String(v) }); }));
    function dbtn(label, joy, k) { return h('button', { class: 'dpad', 'data-ar-dir': k, text: label, onclick: function () { press(joy); } }); }
    var pad = h('div', { class: 'dpadbox' }, h('span'), dbtn('▲', 1, 'up'), h('span'), dbtn('◀', 4, 'left'), dbtn('▼', 2, 'down'), dbtn('▶', 8, 'right'));
    var left = h('div', { class: 'panel' }, S.cv, S.info,
      h('div', { class: 'row wrap' }, S.btnBack, step, S.btnPlay, instr, rst),
      h('div', { class: 'row wrap' }, h('label', null, t('ar_speed') + ' ', sp)), pad, h('p', { class: 'dim', text: t('ar_keys') }),
      h('h4', { text: '🧠 ' + t('ar_regs') }), S.regsBox);
    var ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-ar-code': '1', spellcheck: 'false', rows: 26 }); ta.value = a.code;
    ta.addEventListener('input', function () { a.code = ta.value; App.persist(); });
    var code = h('div', { class: 'panel' }, h('h3', { text: '🕹 ' + t('ar_code') }), ta,
      h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-ar-apply': '1', text: t('ar_apply'), onclick: function () { newGame(); refresh(); } }),
        h('button', { class: 'ghost', text: t('ar_orig'), onclick: function () { a.code = A.PROGRAM; ta.value = a.code; App.persist(); newGame(); refresh(); } })));
    var colors = h('div', { class: 'row wrap' });
    [['p', 'ar_col_p'], ['g', 'ar_col_g'], ['w', 'ar_col_w']].forEach(function (c) {
      colors.appendChild(h('label', null, t(c[1]) + ' ', h('input', { type: 'color', value: a.col[c[0]], 'data-ar-col': c[0], oninput: function (e) { a.col[c[0]] = e.target.value; App.persist(); paint(); } })));
    });
    var presets = h('div', { class: 'row wrap' }, h('span', { class: 'dim', text: t('ar_presets') + ':' }));
    P.forEach(function (p, i) { presets.appendChild(h('button', { class: 'ghost', 'data-ar-preset': i, text: p.n[App.lang], onclick: function () { a.sprites.p0 = p.p0.slice(); a.sprites.p1 = p.p1.slice(); App.persist(); renderStudio(); paint(); } })); });
    var studio = h('div', { class: 'panel' });
    function renderStudio() {
      studio.innerHTML = '';
      studio.appendChild(h('h3', { text: '🎨 ' + t('ar_char') })); studio.appendChild(presets); studio.appendChild(colors);
      studio.appendChild(h('div', { class: 'sprrow' }, spriteEditor('p0'), spriteEditor('p1'), spriteEditor('g')));
      studio.appendChild(mazeEditor());
    }
    renderStudio();
    main.appendChild(h('div', { class: 'argrid' }, left, h('div', null, code, studio)));
    main.appendChild(challenges());
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    keyHandler = function (e) {
      if (App.tab !== 'arcade' || /^(TEXTAREA|INPUT|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
      var k = { ArrowUp: 1, w: 1, ArrowDown: 2, s: 2, ArrowLeft: 4, a: 4, ArrowRight: 8, d: 8 }[e.key];
      if (k) { e.preventDefault(); press(k); }
    };
    document.addEventListener('keydown', keyHandler);
    refresh();
  }
  App.arcadeLab = { mount: mount, stop: stop };
})();
