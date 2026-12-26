/* ui_chal.js — Challenges tab: CTF-style attack / defend puzzles that run inside the simulator. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, Ch = window.Challenges;
  function L(en, fa) { return App.lang === 'fa' ? fa : en; }
  function tx(o) { return o[App.lang] || o.en; }
  function fnum(n) { return App.lang === 'fa' ? String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) : String(n); }
  App.addStr({
    tab_chal: { en: 'Challenges', fa: 'چالش‌ها' },
    ch_title: { en: 'Security challenges', fa: 'چالش‌های امنیتی' },
    ch_attack: { en: 'ATTACK', fa: 'حمله' }, ch_defend: { en: 'DEFENCE', fa: 'دفاع' },
    ch_intro: { en: 'CTF-style puzzles for beginners. Everything runs inside the simulated CPU: nothing here touches a real system. Attack a program to understand a weakness, then patch it.',
      fa: 'معماهایی به سبک CTF برای تازه‌کارها. همه‌چیز داخل CPU شبیه‌سازی‌شده اجرا می‌شود و به هیچ سامانهٔ واقعی دست نمی‌زند. اول به یک برنامه حمله کن تا ضعفش را بفهمی، بعد وصله‌اش کن.' },
    ch_src: { en: 'Program (read it!)', fa: 'برنامه (بخوانش!)' },
    ch_black: { en: '🔒 Black box: the code is hidden. Only inputs, outputs and the cycle counter are visible.', fa: '🔒 جعبهٔ سیاه: کد پنهان است. فقط ورودی، خروجی و شمارندهٔ سیکل دیده می‌شود.' },
    ch_input: { en: 'Your input (numbers, comma separated)', fa: 'ورودی تو (اعداد با ویرگول)' },
    ch_run: { en: '▶ Run', fa: '▶ اجرا' }, ch_check: { en: '✔ Check my patch', fa: '✔ بررسی وصله' },
    ch_reset: { en: '↺ Original code', fa: '↺ کد اصلی' },
    ch_out: { en: 'output', fa: 'خروجی' }, ch_cyc: { en: 'cycles', fa: 'سیکل' }, ch_in: { en: 'input', fa: 'ورودی' },
    ch_hist: { en: 'Your probes', fa: 'آزمایش‌های تو' },
    ch_hint: { en: '💡 Hint', fa: '💡 راهنمایی' }, ch_reveal: { en: 'Show the answer', fa: 'نمایش پاسخ' },
    ch_reveal_ok: { en: 'Show the answer? You will not get the satisfaction of solving it yourself.', fa: 'پاسخ نمایش داده شود؟ لذت حل‌کردنش را از دست می‌دهی.' },
    ch_flag: { en: 'Flag captured!', fa: 'پرچم گرفته شد!' },
    ch_tries: { en: 'guesses used', fa: 'حدس استفاده شد' },
    ch_bad_in: { en: 'Enter whole numbers 0–255, separated by commas.', fa: 'عددهای صحیح ۰ تا ۲۵۵ را با ویرگول وارد کن.' },
    ch_need_n: { en: 'This challenge needs exactly {n} numbers.', fa: 'این چالش دقیقاً {n} عدد می‌خواهد.' },
    ch_no: { en: 'Not yet: the program did not give the expected output.', fa: 'هنوز نه: برنامه خروجی مورد نظر را نداد.' },
    ch_err: { en: 'The program stopped with an error', fa: 'برنامه با خطا متوقف شد' },
    ch_eq: { en: 'Same cycle count for every guess', fa: 'سیکل یکسان برای همهٔ حدس‌ها' },
    ch_leak: { en: 'The cycle count still depends on the guess: that leaks the PIN.', fa: 'تعداد سیکل هنوز به حدس بستگی دارد: همین پین را لو می‌دهد.' },
    ch_asmerr: { en: 'Assembly error', fa: 'خطای اسمبلی' },
    ch_lesson: { en: 'Lesson', fa: 'درس' }, ch_key: { en: 'Key idea', fa: 'نکتهٔ کلیدی' },
    ch_ethics: { en: 'Only ever practise on systems you own or have permission to test. These puzzles are simulated for exactly that reason.', fa: 'فقط روی سامانه‌هایی تمرین کن که مال خودت است یا اجازهٔ آزمودنشان را داری. این معماها برای همین شبیه‌سازی شده‌اند.' }
  });

  var CS = null;
  App.missionOf.chal = function () { return CS && CS.id; };

  function st() { App.save.chal = App.save.chal || {}; App.save.chalCode = App.save.chalCode || {}; return App.save.chal; }
  function cur() { return Ch.LIST.filter(function (c) { return c.id === CS.id; })[0]; }

  function parse(txt, ch) {
    var parts = App.normDigits(txt).split(/[\s,;]+/).filter(Boolean), nums = [];
    for (var i = 0; i < parts.length; i++) {
      if (!/^\d+$/.test(parts[i]) || +parts[i] > 255) return { err: t('ch_bad_in') };
      nums.push(+parts[i]);
    }
    if (ch.nIn && nums.length !== ch.nIn) return { err: t('ch_need_n').replace('{n}', fnum(ch.nIn)) };
    if (!nums.length) return { err: t('ch_bad_in') };
    return { nums: nums };
  }

  function list() {
    var box = h('div', { class: 'panel' }, h('h3', { text: '🏴 ' + t('ch_title') }));
    var lst = h('div', { class: 'mlist' });
    Ch.LIST.forEach(function (c) {
      var done = st()[c.id] && st()[c.id].solved;
      lst.appendChild(h('button', { class: 'mitem' + (CS.id === c.id ? ' on' : ''), 'data-ch': c.id, onclick: function () { CS.id = c.id; App.save.lastChal = c.id; App.persist(); draw(); } },
        h('span', { text: c.id + ' · ' + tx(c.title) }), h('span', { class: 'st', text: (c.kind === 'attack' ? '⚔ ' : '🛡 ') + (done ? '✓' : '') })));
    });
    box.appendChild(lst);
    box.appendChild(h('p', { class: 'dim', style: 'font-size:.8rem', text: t('ch_ethics') }));
    return box;
  }

  function lesson(c, done) {
    var d = h('details', { class: 'lesson' });
    d.open = !done;
    d.appendChild(h('summary', { text: '📘 ' + t('ch_lesson') }));
    c.lesson.p[App.lang].forEach(function (p) { var e = h('p'); e.innerHTML = p; d.appendChild(e); });
    d.appendChild(h('div', { class: 'keyline', text: '💡 ' + t('ch_key') + ': ' + tx(c.lesson.key) }));
    return d;
  }

  function hints(c) {
    var box = h('div', { class: 'row wrap' }), shown = CS.hint[c.id] || 0;
    box.appendChild(h('div', { class: 'hints' }));
    var out = h('div', { class: 'hintlist' });
    function paint() {
      out.innerHTML = '';
      for (var i = 0; i < shown; i++) out.appendChild(h('div', { class: 'msg', text: '💡 ' + tx(c.hint[i]) }));
    }
    var b = h('button', { class: 'ghost', 'data-hint': '1', text: t('ch_hint') + ' (' + fnum(Math.min(shown + 1, c.hint.length)) + '/' + fnum(c.hint.length) + ')', onclick: function () {
      if (shown < c.hint.length) { shown++; CS.hint[c.id] = shown; paint(); if (shown >= c.hint.length) b.disabled = true; }
    } });
    if (shown >= c.hint.length) b.disabled = true;
    paint();
    var r = h('button', { class: 'ghost', text: t('ch_reveal'), onclick: function () {
      if (!window.confirm(t('ch_reveal_ok'))) return;
      if (c.kind === 'attack') { CS.fill = c.solution.join(', '); draw(); }
      else { App.save.chalCode[c.id] = c.solution; CS.code = c.solution; draw(); }
    } });
    box.appendChild(b); box.appendChild(r);
    return h('div', null, box, out);
  }

  function won(c, extra) {
    var s = st(); s[c.id] = s[c.id] || {};
    var first = !s[c.id].solved; s[c.id].solved = true;
    if (extra && extra.tries && (!s[c.id].tries || extra.tries < s[c.id].tries)) s[c.id].tries = extra.tries;
    App.persist();
    return h('div', { class: 'msg good flagbox', 'data-flag': c.flag },
      h('b', { text: '🚩 ' + t('ch_flag') + '  ' }), h('code', { text: c.flag }),
      extra && extra.tries ? h('div', { class: 'dim', text: fnum(extra.tries) + ' ' + t('ch_tries') + (c.leak ? ' (' + L('brute force: up to 1000', 'حمله با آزمون‌وخطا: تا ۱۰۰۰') + ')' : '') }) : null);
  }

  function attackPanel(c, box) {
    var hist = CS.hist[c.id] = CS.hist[c.id] || [];
    var done = st()[c.id] && st()[c.id].solved;
    box.appendChild(lesson(c, done));
    box.appendChild(h('div', { class: 'brief' }, h('h3', { text: c.id + ' · ' + tx(c.title) }), h('p', { text: tx(c.brief) })));
    box.appendChild(h('h4', { text: t('ch_src') }));
    if (c.showSource) box.appendChild(h('pre', { class: 'asmsrc', text: c.source }));
    else box.appendChild(h('div', { class: 'msg', text: t('ch_black') }));
    var inp = h('input', { type: 'text', inputmode: 'text', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': App.t('a11y_input'), 'data-ch-in': '1', placeholder: '7, 93, 7', style: 'min-width:14em;direction:ltr', value: CS.fill || '' });
    var res = h('div', { 'data-ch-res': '1' });
    function run() {
      var p = parse(inp.value, c); res.innerHTML = '';
      if (p.err) { res.appendChild(h('div', { class: 'msg bad', text: p.err })); return; }
      var r = Ch.probe(c, p.nums);
      if (!r.ok) { res.appendChild(h('div', { class: 'msg bad', text: t('ch_asmerr') })); return; }
      hist.unshift({ input: p.nums.join(','), out: r.out.join(','), cycles: r.cycles, err: r.reason === 'error' }); if (hist.length > 15) hist.pop();
      CS.tries[c.id] = (CS.tries[c.id] || 0) + 1;
      if (r.reason === 'error') res.appendChild(h('div', { class: 'msg bad', text: t('ch_err') + ': ' + (r.error && r.error.en || '') }));
      res.appendChild(h('div', { class: 'row', style: 'gap:16px' },
        h('span', null, t('ch_out') + ': ', h('code', { text: '[' + r.out.join(', ') + ']' })), h('span', null, t('ch_cyc') + ': ', h('code', { 'data-cycles': r.cycles, text: String(r.cycles) }))));
      if (r.pass) res.appendChild(won(c, { tries: CS.tries[c.id] })); else if (r.reason !== 'error') res.appendChild(h('div', { class: 'dim', text: t('ch_no') }));
      drawHist();
    }
    var histBox = h('div');
    function drawHist() {
      histBox.innerHTML = '';
      if (!hist.length) return;
      var tb = h('table', { class: 'tt', style: 'direction:ltr' });
      tb.appendChild(h('tr', null, h('th', { text: t('ch_in') }), h('th', { text: t('ch_out') }), h('th', { text: t('ch_cyc') })));
      hist.forEach(function (x) { tb.appendChild(h('tr', null, h('td', { text: x.input }), h('td', { text: x.err ? '⚠' : x.out }), h('td', { text: x.cycles }))); });
      histBox.appendChild(h('h4', { text: t('ch_hist') })); histBox.appendChild(h('div', { style: 'overflow-x:auto' }, tb));
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    box.appendChild(h('label', { text: t('ch_input') }));
    box.appendChild(h('div', { class: 'row wrap' }, inp, App.commaButton(inp), h('button', { class: 'primary', 'data-ch-run': '1', text: t('ch_run'), onclick: run })));
    box.appendChild(res); box.appendChild(histBox); drawHist();
    if (done && !hist.length) box.appendChild(won(c, { tries: st()[c.id].tries }));
    box.appendChild(hints(c));
  }

  function defendPanel(c, box) {
    var done = st()[c.id] && st()[c.id].solved;
    box.appendChild(lesson(c, done));
    box.appendChild(h('div', { class: 'brief' }, h('h3', { text: c.id + ' · ' + tx(c.title) }), h('p', { text: tx(c.brief) })));
    var ta = h('textarea', { class: 'asmbox', 'data-ch-code': '1', spellcheck: 'false', rows: 22 });
    ta.value = CS.code != null ? CS.code : (App.save.chalCode[c.id] != null ? App.save.chalCode[c.id] : c.source);
    ta.addEventListener('input', function () { CS.code = ta.value; App.save.chalCode[c.id] = ta.value; App.persist(); });
    var res = h('div', { 'data-ch-res': '1' });
    function check() {
      res.innerHTML = '';
      var r = Ch.judgeDefend(c, ta.value);
      if (r.stage === 'asm') {
        res.appendChild(h('div', { class: 'msg bad', text: t('ch_asmerr') + ': ' + r.errors.map(function (e) { return (e.line ? 'L' + e.line + ' ' : '') + (e.en || ''); }).join(' | ') })); return;
      }
      var tb = h('table', { class: 'tt', style: 'direction:ltr' });
      tb.appendChild(h('tr', null, h('th', { text: t('ch_in') }), h('th', { text: L('expected', 'انتظار') }), h('th', { text: t('ch_out') }), h('th', { text: t('ch_cyc') }), h('th', { text: '' })));
      r.tests.forEach(function (x) {
        tb.appendChild(h('tr', { class: x.pass ? 'pass' : 'fail' }, h('td', { text: x.input.join(',') }), h('td', { text: x.expectOut.join(',') }),
          h('td', { text: x.reason === 'error' ? '⚠' : x.out.join(',') }), h('td', { text: x.cycles }), h('td', { text: x.pass ? '✓' : '✗' })));
      });
      res.appendChild(h('div', { style: 'overflow-x:auto' }, tb));
      if (c.equalCycles) res.appendChild(h('div', { class: 'msg ' + (r.cyclesEqual ? 'good' : 'bad'), text: (r.cyclesEqual ? '✓ ' : '✗ ') + (r.cyclesEqual ? t('ch_eq') : t('ch_leak')) }));
      if (r.ok) res.appendChild(won(c)); else res.appendChild(h('div', { class: 'dim', text: t('ch_no') }));
      drawList();
    }
    box.appendChild(ta);
    box.appendChild(h('div', { class: 'row wrap' },
      h('button', { class: 'primary', 'data-ch-check': '1', text: t('ch_check'), onclick: check }),
      h('button', { class: 'ghost', text: t('ch_reset'), onclick: function () { CS.code = c.source; App.save.chalCode[c.id] = c.source; App.persist(); draw(); } })));
    box.appendChild(res);
    if (done) box.appendChild(won(c));
    box.appendChild(hints(c));
  }

  var listBox, mainBox, root;
  function drawList() { var n = list(); listBox.replaceWith(n); listBox = n; }
  function draw() {
    var c = cur(), box = h('div', { class: 'panel chpanel', 'data-chpanel': c.id });
    var kind = h('span', { class: 'badge on', text: c.kind === 'attack' ? '⚔ ' + t('ch_attack') : '🛡 ' + t('ch_defend') });
    box.appendChild(h('div', { class: 'row' }, kind));
    (c.kind === 'attack' ? attackPanel : defendPanel)(c, box);
    mainBox.replaceWith(box); mainBox = box;
    drawList(); CS.fill = null;
  }

  function mount(main) {
    st();
    CS = { id: App.save.lastChal && Ch.LIST.some(function (c) { return c.id === App.save.lastChal; }) ? App.save.lastChal : 'X1', hist: {}, tries: {}, hint: {}, code: null, fill: null };
    main.appendChild(App.intro(t('ch_intro')));
    listBox = h('div'); mainBox = h('div');
    root = h('div', { class: 'chgrid' }, listBox, mainBox);
    main.appendChild(root);
    listBox.replaceWith(list()); listBox = root.children[0];
    draw();
  }
  App.chalLab = { mount: mount };
})();
