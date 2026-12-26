/* ui_cluster.js — Cluster tab (R4.5): a small multi-core machine. Each core has its own program and talks to its neighbours through blocking ports. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, C = window.Cluster;
  App.addStr({
    tab_cluster: { en: 'Cluster', fa: 'خوشه' },
    cl_intro: { en: 'Many small cores instead of one big one. Every core runs its own short program (≤ 10 instructions) and can only talk to its four neighbours (W E N S) through ports: a read waits until the neighbour offers a value, a write waits until the neighbour takes it. That waiting is both the power (a pipeline or lanes work in parallel) and the danger (two cores waiting for each other = deadlock). Real many-core chips and GPUs work on the same idea.', fa: 'به‌جای یک هستهٔ بزرگ، چند هستهٔ کوچک. هر هسته برنامهٔ کوتاه خودش را دارد (حداکثر ۱۰ دستور) و فقط با چهار همسایه‌اش (W E N S) از راه درگاه حرف می‌زند: خواندن صبر می‌کند تا همسایه مقداری بدهد و نوشتن صبر می‌کند تا همسایه آن را بردارد. همین صبر هم نقطهٔ قوت است (خط لوله یا خط‌های موازی هم‌زمان کار می‌کنند) و هم خطر (دو هستهٔ منتظر هم = بن‌بست). تراشه‌های چندهسته‌ای و GPU روی همین ایده کار می‌کنند.' },
    cl_task: { en: 'Mission', fa: 'مأموریت' }, cl_compile: { en: '⚙ Compile & reset', fa: '⚙ کامپایل و ریست' }, cl_step: { en: '▸ 1 cycle', fa: '▸ ۱ چرخه' },
    cl_back: { en: '◂ Back', fa: '◂ عقب' }, cl_play: { en: '▶ Run', fa: '▶ اجرا' }, cl_pause: { en: '⏸ Pause', fa: '⏸ توقف' },
    cl_judge: { en: '✔ Judge (hidden tests)', fa: '✔ داوری (تست‌های پنهان)' }, cl_err: { en: 'Compile error', fa: 'خطای کامپایل' },
    cl_core: { en: 'core', fa: 'هسته' }, cl_in: { en: 'IN', fa: 'ورودی' }, cl_out: { en: 'OUT', fa: 'خروجی' },
    cl_input: { en: 'Input stream', fa: 'رشتهٔ ورودی' }, cl_want: { en: 'Expected output', fa: 'خروجی مورد انتظار' }, cl_got: { en: 'Your output', fa: 'خروجی تو' },
    cl_cycles: { en: 'cycles', fa: 'چرخه' }, cl_status: { en: 'status', fa: 'وضعیت' },
    st_run: { en: 'running', fa: 'در حال اجرا' }, st_done: { en: 'done ✓', fa: 'تمام ✓' }, st_deadlock: { en: 'DEADLOCK — every core is waiting', fa: 'بن‌بست — همهٔ هسته‌ها منتظرند' }, st_timeout: { en: 'time limit reached', fa: 'به حد زمانی رسید' }, st_error: { en: 'compile error', fa: 'خطای کامپایل' },
    cs_run: { en: 'run', fa: 'اجرا' }, cs_rwait: { en: 'waits to read', fa: 'منتظر خواندن' }, cs_wwait: { en: 'waits to be read', fa: 'منتظر برداشتن' }, cs_idle: { en: 'no program', fa: 'بدون برنامه' },
    cl_syntax: { en: 'MOV s,d · ADD s,d · SUB s,d (d += s / d −= s) · NEG · SWP · NOP · JMP l · JEZ l · JNZ l · JGZ l · JLZ l (they test X)   s: number | X | Y | NIL | IN | W E N S   d: X | Y | NIL | OUT | W E N S   Values stay within −999…999.', fa: 'MOV s,d · ADD s,d · SUB s,d (‏d += s / d −= s) · NEG · SWP · NOP · JMP l · JEZ l · JNZ l · JGZ l · JLZ l (روی X تصمیم می‌گیرند)   s: عدد | X | Y | NIL | IN | W E N S   d: X | Y | NIL | OUT | W E N S   مقدارها در بازهٔ −۹۹۹…۹۹۹ می‌مانند.' },
    cl_stars: { en: 'Stars: correct on the visible test · correct on every hidden test · mission 3rd star (see the brief: compact or faster than one core)', fa: 'ستاره‌ها: درست روی تست دیدنی · درست روی همهٔ تست‌های پنهان · ستارهٔ سوم مأموریت (در شرح: فشرده یا سریع‌تر از یک هسته)' },
    cl_size: { en: 'instructions', fa: 'دستور' }, cl_par: { en: 'reference', fa: 'مرجع' },
    cl_one: { en: '1️⃣ Try on one core', fa: '1️⃣ امتحان با یک هسته' }, cl_many: { en: '🧩 Back to the grid', fa: '🧩 برگشت به شبکه' },
    cl_one_title: { en: 'One core: IN and OUT are on the same core', fa: 'یک هسته: IN و OUT روی همان هسته‌اند' },
    cl_one_res: { en: 'one core: {c} cycles in total on all tests', fa: 'یک هسته: روی همهٔ تست‌ها در مجموع {c} چرخه' }, cl_one_bad: { en: 'your one-core program is not correct yet', fa: 'برنامهٔ تک‌هسته‌ای تو هنوز درست نیست' },
    cl_one_cmp: { en: 'reference one-core program: {r} cycles (visible test). Your grid, last judged: {g} cycles.', fa: 'برنامهٔ مرجع تک‌هسته‌ای: {r} چرخه (تست دیدنی). شبکهٔ تو در آخرین داوری: {g} چرخه.' },
    cl_vs: { en: 'cycles vs one-core reference', fa: 'چرخه نسبت به مرجع تک‌هسته‌ای' },
    cl_learn: { en: 'Ideas to notice', fa: 'نکته‌هایی برای دقت' },
    cl_l1: { en: '1. Pipeline: split a job into stages on neighbouring cores; while core 2 works on item 1, core 1 already works on item 2. The slowest stage sets the speed.', fa: '۱. خط لوله: کار را به مرحله‌هایی روی هسته‌های همسایه تقسیم کن؛ وقتی هستهٔ ۲ روی کالای ۱ کار می‌کند، هستهٔ ۱ روی کالای ۲ کار می‌کند. کندترین مرحله سرعت را تعیین می‌کند.' },
    cl_l2: { en: '2. Data parallelism: give alternate items to identical workers and collect results in the same order. Two workers are not 2× faster — handing out and collecting costs cycles (Amdahl’s law).', fa: '۲. موازی‌سازی داده: کالاها را یکی‌درمیان به کارگرهای یکسان بده و نتیجه‌ها را با همان ترتیب جمع کن. دو کارگر دو برابر سریع‌تر نیستند — پخش و جمع کردن هم چرخه می‌خورد (قانون آمدال).' },
    cl_l3: { en: '3. Deadlock: if A waits to read from B while B waits to read from A, nothing ever moves. The machine detects it and stops. Design the order of reads and writes so that someone can always go first.', fa: '۳. بن‌بست: اگر A منتظر خواندن از B باشد و B منتظر خواندن از A، هیچ‌چیز تکان نمی‌خورد. ماشین آن را تشخیص می‌دهد و می‌ایستد. ترتیب خواندن و نوشتن را طوری بچین که همیشه یکی بتواند اول برود.' },
    cl_l4: { en: '4. Small programs, big machine: a single-core run is simpler, but when the work per item is large (a loop of adds here) more cores win. When the work is tiny, the communication costs more than it saves — try mission 1 on one core.', fa: '۴. برنامه‌های کوچک، ماشین بزرگ: اجرای تک‌هسته‌ای ساده‌تر است، ولی وقتی کار هر کالا زیاد است (اینجا حلقهٔ جمع) هسته‌های بیشتر برنده‌اند. وقتی کار ناچیز است، هزینهٔ ارتباط بیشتر از سودش است — مأموریت ۱ را با یک هسته امتحان کن.' },
    ce_unknown: { en: 'unknown instruction “{t}”', fa: 'دستور ناشناخته «{t}»' }, ce_argc: { en: '{op} needs {n} operand(s)', fa: '{op} به {n} عملوند نیاز دارد' },
    ce_noport: { en: 'there is no neighbour on side {d}', fa: 'در سمت {d} همسایه‌ای نیست' }, ce_noin: { en: 'only the IN core can read IN', fa: 'فقط هستهٔ IN می‌تواند IN را بخواند' },
    ce_noout: { en: 'only the OUT core can write OUT', fa: 'فقط هستهٔ OUT می‌تواند در OUT بنویسد' }, ce_regdst: { en: '{op} needs X or Y as destination', fa: '{op} مقصد X یا Y می‌خواهد' },
    ce_nolabel: { en: 'unknown label “{l}”', fa: 'برچسب ناشناخته «{l}»' }, ce_range: { en: 'number {v} is outside −999…999', fa: 'عدد {v} بیرون از بازهٔ −۹۹۹…۹۹۹ است' },
    ce_toolong: { en: '{n} instructions, the limit is {max}', fa: '{n} دستور؛ حد مجاز {max} است' }, ce_duplabel: { en: 'label “{l}” defined twice', fa: 'برچسب «{l}» دوبار تعریف شده' },
    ce_operand: { en: 'bad {side} “{t}”', fa: '{side} نامعتبر «{t}»' }
  });
  var S = null, timer = null;
  function sv() { var a = App.save.cluster = App.save.cluster || {}; a.src = a.src || {}; a.one = a.one || {}; a.stars = a.stars || {}; a.last = a.last || {}; if (!a.task) a.task = C.TASKS[0].id; return a; }
  function task() { var id = sv().task; return C.TASKS.filter(function (x) { return x.id === id; })[0] || C.TASKS[0]; }
  function stop() { if (timer) { clearInterval(timer); timer = null; } if (S) S.playing = false; }
  function fill(s, p) { Object.keys(p || {}).forEach(function (k) { s = s.split('{' + k + '}').join(String(p[k])); }); return s; }
  function spec() { return S.single ? task().single : task().grid; }
  function nCores() { var sp = spec(); return sp.cols * sp.rows; }
  function srcs() { var a = sv(), tk = task(); if (S.single) return [a.one[tk.id] != null ? a.one[tk.id] : '; ' + t('cl_one_title') + '\n']; var arr = a.src[tk.id] || []; var out = []; for (var i = 0; i < nCores(); i++) out.push(arr[i] != null ? arr[i] : defaultSrc(i)); return out; }
  function defaultSrc(i) { var sp = spec(), c = i % sp.cols, r = Math.floor(i / sp.cols), rl = C.role(sp, i); return '; ' + t('cl_core') + ' (' + c + ',' + r + ')' + (rl.isIn ? ' · IN' : '') + (rl.isOut ? ' · OUT' : '') + '\n'; }
  function errText(e) { var p = e.p || {}; return fill(t('ce_' + e.code), p); }
  function input() { return task().visible[0]; }
  function expLen() { return task().expect(input()).length; }

  function compile() {
    stop(); S.snaps = []; S.err = null; var m = new C.Machine(spec(), srcs(), input());
    if (m.errors.length) { S.err = m.errors; S.m = null; return; } S.m = m;
  }
  function step() { var m = S.m; if (!m || m.status !== 'run') return; S.snaps.push(m.snapshot()); if (S.snaps.length > 4000) S.snaps.shift(); m.step(expLen()); }

  function cell(i) {
    var sp = spec(), c = i % sp.cols, r = Math.floor(i / sp.cols), rl = C.role(sp, i), core = S.m ? S.m.cores[i] : null;
    var tag = core ? t('cs_' + (core.state === 'idle' ? 'idle' : core.state)) : '';
    var offers = S.m ? Object.keys(S.m.offers[i]).map(function (d) { return '→' + d + ' ' + S.m.offers[i][d]; }).join('  ') : '';
    var ta = S.tas[i];
    var box = h('div', { class: 'clcell', 'data-cl-cell': i },
      h('div', { class: 'row wrap', style: 'justify-content:space-between' },
        h('b', { text: t('cl_core') + ' (' + c + ',' + r + ')' }), h('span', { class: 'dim', style: 'direction:ltr' }, (rl.isIn ? '⬅ ' + t('cl_in') + '  ' : '') + (rl.isOut ? t('cl_out') + ' ➡' : ''))),
      ta,
      h('div', { class: 'dim', style: 'direction:ltr;text-align:left', 'data-cl-reg': i, text: core ? 'X=' + core.x + '  Y=' + core.y + '  pc=' + core.pc + (core.prog[core.pc] ? ' (L' + core.prog[core.pc].line + ')' : '') : 'X=0  Y=0' }),
      h('div', { class: 'dim', 'data-cl-state': i, text: tag + (offers ? '   ' + offers : '') }),
      h('div', { class: 'clports' }));
    return box;
  }
  function ioView() {
    var m = S.m, box = h('div'), inp = input(), want = task().expect(inp), done = m ? m.inIdx : 0;
    box.appendChild(h('div', { class: 'dim', style: 'direction:ltr;text-align:left', text: t('cl_input') + ': ' + inp.map(function (v, k) { return k < done ? '·' + v : v; }).join(' ') }));
    box.appendChild(h('div', { class: 'dim', style: 'direction:ltr;text-align:left', text: t('cl_want') + ': ' + want.join(' ') }));
    var out = m ? m.out : [], okSoFar = out.every(function (v, k) { return v === want[k]; });
    box.appendChild(h('div', { class: okSoFar ? 'good-t' : 'bad-t', 'data-cl-out': out.join(','), style: 'direction:ltr;text-align:left', text: t('cl_got') + ': ' + out.join(' ') }));
    var st = m ? m.status : 'error';
    box.appendChild(h('div', { class: 'msg ' + (st === 'done' ? 'ok' : (st === 'deadlock' || st === 'timeout' ? 'bad' : '')), 'data-cl-status': st, 'data-cl-cycles': m ? m.cycles : 0, style: 'direction:ltr;text-align:left', text: t('cl_cycles') + ': ' + (m ? m.cycles : 0) + '   ' + t('cl_status') + ': ' + t('st_' + st) }));
    return box;
  }
  function judgeView() {
    var r = S.res, box = h('div'); if (!r) return box;
    if (r.stage !== 'run') { box.appendChild(h('div', { class: 'msg bad', 'data-cl-jerr': '1', text: t('cl_err') + ': ' + r.errors.map(function (e) { return t('cl_core') + e.core + (e.line ? ' L' + e.line : '') + ' ' + errText(e); }).join(' | ') })); return box; }
    var tk = task();
    r.tests.forEach(function (x) {
      var extra = ''; if (tk.single && x.verdict === 'AC') extra = '   (' + t('cl_vs') + ': ' + x.cycles + ' / ' + C.baseline(tk, x.n - 1) + ')';
      box.appendChild(h('div', { class: x.verdict === 'AC' ? 'good-t' : 'bad-t', style: 'direction:ltr;text-align:left', text: '#' + x.n + (x.hidden ? ' 🔒' : '') + ' ' + x.verdict + ' — ' + x.cycles + ' ' + t('cl_cycles') + (x.at >= 0 ? ' · #' + x.at + ': ' + x.got + ' ≠ ' + x.want : '') + extra }));
    });
    box.appendChild(h('div', { class: 'msg ' + (r.ok ? 'ok' : 'bad'), 'data-cl-stars': r.stars.map(function (s) { return s ? 1 : 0; }).join(''), style: 'direction:ltr;text-align:left', text: (r.stars[0] ? '★' : '☆') + (r.stars[1] ? '★' : '☆') + (r.stars[2] ? '★' : '☆') + '   ' + t('cl_size') + ': ' + r.size + ' / ' + t('cl_par') + ' ' + r.par }));
    box.appendChild(h('div', { class: 'dim', text: t('cl_stars') })); return box;
  }
  function oneView() {
    var box = h('div'); if (!S.one) return box;
    box.appendChild(h('div', { class: 'msg ' + (S.one.ok ? 'ok' : 'bad'), 'data-cl-one': S.one.ok ? S.one.total : 'bad', text: S.one.err ? t('cl_err') + ': ' + S.one.err.map(function (e) { return 'L' + e.line + ' ' + errText(e); }).join(' | ') : (S.one.ok ? fill(t('cl_one_res'), { c: S.one.total }) : t('cl_one_bad')) }));
    var a = sv(), tk = task();
    box.appendChild(h('div', { class: 'dim', text: fill(t('cl_one_cmp'), { r: C.baseline(tk, 0), g: a.last[tk.id] != null ? a.last[tk.id] : '—' }) })); return box;
  }
  function refresh() {
    S.errBox.innerHTML = ''; if (S.err) S.errBox.appendChild(h('div', { class: 'msg bad', 'data-cl-err': '1', text: t('cl_err') + ': ' + S.err.map(function (e) { return t('cl_core') + e.core + (e.line ? ' L' + e.line : '') + ' ' + errText(e); }).join(' | ') }));
    var sp = spec(); S.cells.forEach(function (_, i) {
      var core = S.m ? S.m.cores[i] : null, regs = S.cellEls[i].querySelector('[data-cl-reg]'), st = S.cellEls[i].querySelector('[data-cl-state]');
      regs.textContent = core ? 'X=' + core.x + '  Y=' + core.y + '  pc=' + core.pc + (core.prog[core.pc] ? ' (L' + core.prog[core.pc].line + ')' : '') : 'X=0  Y=0';
      st.textContent = (core ? t('cs_' + (core.state === 'idle' ? 'idle' : core.state)) : '') + (S.m ? Object.keys(S.m.offers[i]).map(function (d) { return '   →' + d + ' ' + S.m.offers[i][d]; }).join('') : '');
      S.cellEls[i].className = 'clcell' + (core && core.state === 'run' ? ' hot' : core && (core.state === 'rwait' || core.state === 'wwait') ? ' wait' : '');
      // a value on its way to a neighbour sits on that edge of the core
      var ports = S.cellEls[i].querySelector('.clports'); ports.innerHTML = '';
      if (S.m) Object.keys(S.m.offers[i]).forEach(function (d) {
        var k = d.toUpperCase(), arrow = { N: '▲', S: '▼', E: '▶', W: '◀' }[k]; if (!arrow) return;
        ports.appendChild(h('span', { class: 'clport ' + k, text: (k === 'W' ? arrow + ' ' : '') + S.m.offers[i][d] + (k === 'W' ? '' : ' ' + arrow) }));
      });
    });
    S.ioBox.innerHTML = ''; S.ioBox.appendChild(ioView()); S.jbox.innerHTML = ''; S.jbox.appendChild(S.single ? oneView() : judgeView());
    var tt = C.TASKS.reduce(function (q, x) { return q + (sv().stars[x.id] || 0); }, 0); S.totalEl.setAttribute('data-cl-total', tt); S.totalEl.textContent = '★ ' + tt + ' / ' + C.TASKS.length * 3;
    S.btnBack.disabled = !S.snaps.length; S.btnPlay.textContent = S.playing ? t('cl_pause') : t('cl_play');
  }
  function mount(main) {
    stop(); var a = sv(), tk = task();
    S = { m: null, snaps: [], err: null, res: null, one: null, single: false, playing: false, cells: [], cellEls: [], tas: [] };
    function buildGrid() {
      var sp = spec(), arr = S.single ? null : (a.src[tk.id] = a.src[tk.id] || []), s0 = srcs();
      S.tas = []; S.cells = []; S.cellEls = [];
      var grid = h('div', { class: 'clgrid', style: 'display:grid;gap:.6rem;direction:ltr;grid-template-columns:repeat(' + sp.cols + ',minmax(0,1fr))' });
      for (var i = 0; i < sp.cols * sp.rows; i++) {
        (function (i) {
          var ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code') + ' ' + (i + 1), 'data-cl-src': i, spellcheck: 'false', rows: 10, style: 'width:100%;min-height:11rem' }); ta.value = s0[i];
          ta.addEventListener('input', function () { if (S.single) a.one[tk.id] = ta.value; else { a.src[tk.id] = a.src[tk.id] || []; a.src[tk.id][i] = ta.value; } App.persist(); });
          S.tas.push(ta);
        })(i);
      }
      for (i = 0; i < sp.cols * sp.rows; i++) { var el = cell(i); S.cells.push(el); S.cellEls.push(el); grid.appendChild(el); }
      S.gridBox.innerHTML = ''; S.gridBox.appendChild(grid);
    }
    var selT = h('select', { 'data-cl-task': '1', onchange: function (e) { a.task = e.target.value; App.persist(); App.setTab('cluster'); } }, C.TASKS.map(function (x) { return h('option', { value: x.id, selected: x.id === a.task, text: x.id + ' · ' + x.title[App.lang] + (a.stars[x.id] ? '  ' + '★'.repeat(a.stars[x.id]) : '') }); }));
    S.errBox = h('div'); S.ioBox = h('div'); S.jbox = App.live(h('div')); S.gridBox = h('div');
    S.btnBack = h('button', { 'data-cl-back': '1', text: t('cl_back'), onclick: function () { stop(); if (S.snaps.length && S.m) S.m.restore(S.snaps.pop()); refresh(); } });
    S.btnPlay = h('button', { 'data-cl-play': '1', onclick: function () {
      if (S.playing) { stop(); refresh(); return; } if (!S.m) compile(); if (!S.m) { refresh(); return; }
      S.playing = true; timer = setInterval(function () { if (!S.ioBox.isConnected) { stop(); return; } for (var k = 0; k < 2; k++) step(); if (!S.m || S.m.status !== 'run') stop(); refresh(); }, 70); refresh(); } });
    var bStep = h('button', { 'data-cl-step': '1', text: t('cl_step'), onclick: function () { stop(); if (!S.m) compile(); step(); refresh(); } });
    var bComp = h('button', { class: 'primary', 'data-cl-compile': '1', text: t('cl_compile'), onclick: function () { compile(); refresh(); } });
    var bJ = h('button', { class: 'primary', 'data-cl-judge': '1', text: t('cl_judge'), onclick: function () {
      stop();
      if (S.single) { S.one = C.judgeSingle(tk, srcs()[0]); var e0 = S.one && S.one.tests.filter(function (x) { return x.error; })[0]; if (e0) S.one.err = e0.error; refresh(); return; }
      S.res = C.judge(tk, srcs());
      if (S.res.stage === 'run') { var n = S.res.stars.filter(Boolean).length, old = a.stars[tk.id] || 0; if (n > old) a.stars[tk.id] = n; App.won(n, old); var all = S.res.tests.every(function (x) { return x.verdict === 'AC'; }); if (all) a.last[tk.id] = S.res.tests[0].cycles; App.persist(); }
      refresh(); } });
    var bOne = tk.single ? h('button', { class: 'ghost', 'data-cl-single': '1', text: t('cl_one'), onclick: function () {
      stop(); S.single = !S.single; S.one = null; S.res = null; bOne.textContent = t(S.single ? 'cl_many' : 'cl_one'); bOne.setAttribute('data-cl-single', S.single ? 'on' : '1'); compile(); buildGrid(); refresh(); } }) : null;
    var total = C.TASKS.reduce(function (s, x) { return s + (a.stars[x.id] || 0); }, 0);
    main.appendChild(App.intro(t('cl_intro')));
    var top = h('div', { class: 'panel' }, h('div', { class: 'row wrap' }, h('label', null, t('cl_task') + ' ', selT), (S.totalEl = h('span', { class: 'dim', 'data-cl-total': total, style: 'direction:ltr', text: '★ ' + total + ' / ' + C.TASKS.length * 3 }))),
      h('p', { text: tk.brief[App.lang] }), h('p', { class: 'dim', style: 'direction:ltr;text-align:left', text: t('cl_syntax') }));
    main.appendChild(top);
    var bSol = tk.ref ? App.solButton('cl', function () {
      if (S.single) { if (bOne) bOne.click(); }
      S.tas.forEach(function (ta, i) { ta.value = tk.ref[i] || ''; ta.dispatchEvent(new Event('input')); }); compile(); refresh(); }) : null;
    var work = h('div', { class: 'panel' }, S.gridBox, h('div', { class: 'row wrap' }, bComp, bStep, S.btnBack, S.btnPlay, bJ, bSol, bOne), S.errBox, S.ioBox, S.jbox);
    main.appendChild(work);
    var learn = h('div', { class: 'panel' }, h('h3', { text: '💡 ' + t('cl_learn') })); ['cl_l1', 'cl_l2', 'cl_l3', 'cl_l4'].forEach(function (k) { learn.appendChild(h('p', { text: t(k) })); });
    main.appendChild(learn); compile(); buildGrid(); refresh();
  }
  App.clusterLab = { mount: mount };
})();
