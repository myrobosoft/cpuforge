/* lessons.js — the 📘 lesson card shown next to each mission (text, live demo, quiz). */
(function () {
  'use strict';
  var App = window.App, h = App.h, LD = window.LessonsData;
  function L(en, fa) { return App.lang === 'fa' ? fa : en; }
  App.addStr({
    les_title: { en: 'Lesson', fa: 'درس' }, les_key: { en: 'Key idea', fa: 'نکتهٔ کلیدی' },
    les_demo: { en: 'Try it', fa: 'امتحان کن' }, les_quiz: { en: 'Quick check', fa: 'خودآزمایی' },
    les_next: { en: 'Next step ▶', fa: 'قدم بعدی ▶' }, les_reset: { en: '↺ Restart', fa: '↺ از اول' },
    les_more: { en: 'Show more steps', fa: 'نمایش قدم‌های بیشتر' }, les_right: { en: 'Correct!', fa: 'درست!' },
    les_wrong: { en: 'Not quite.', fa: 'نه کاملاً.' },
    dp_title: { en: 'Deep dive', fa: 'ژرف‌نگری' }, dp_why: { en: 'Why it matters', fa: 'چرا مهم است' },
    dp_worked: { en: 'Worked example', fa: 'مثال گام‌به‌گام' }, dp_mist: { en: 'Common mistakes', fa: 'اشتباه‌های رایج' },
    dp_further: { en: 'Going further', fa: 'گامی فراتر' }, dp_try: { en: 'Try this', fa: 'خودت امتحان کن' },
    dp_quiz: { en: 'More questions', fa: 'پرسش‌های بیشتر' }
  });
  function num(n) { return App.lang === 'fa' ? String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) : String(n); }

  function html(s) { var d = h('div'); d.innerHTML = s; return d; }

  function explorer(m) {
    var vals = m.inputs.map(function () { return 0; }), box = h('div', { class: 'demo' });
    function draw() {
      box.innerHTML = '';
      var out = m.fn(vals), row = h('div', { class: 'row wrap', style: 'direction:ltr;gap:8px;align-items:center' });
      m.inputs.forEach(function (n, i) {
        row.appendChild(h('button', { class: 'tog' + (vals[i] ? ' on' : ''), text: n + ' = ' + vals[i], onclick: function () { vals[i] ^= 1; draw(); } }));
      });
      row.appendChild(h('span', { text: '→' }));
      m.outputs.forEach(function (n, i) { row.appendChild(h('span', { class: 'led pill' + (out[i] ? ' on' : ''), text: n + ' = ' + out[i] })); });
      box.appendChild(row);
      if (m.inputs.length > 4) { box.appendChild(h('p', { class: 'dim', text: L('Too many inputs for a full truth table — flip the switches and watch the outputs.', 'ورودی‌ها برای جدول کامل زیاد است؛ کلیدها را بزن و خروجی را ببین.') })); return; }
      var tb = h('table', { class: 'tt', style: 'direction:ltr' }), hd = h('tr');
      m.inputs.concat(m.outputs).forEach(function (n) { hd.appendChild(h('th', { text: n })); });
      tb.appendChild(hd);
      for (var k = 0; k < (1 << m.inputs.length); k++) {
        var iv = m.inputs.map(function (_, i) { return (k >> (m.inputs.length - 1 - i)) & 1; }), ov = m.fn(iv);
        var cur = iv.every(function (v, i) { return v === vals[i]; }), tr = h('tr', { class: cur ? 'cur' : '' });
        iv.concat(ov).forEach(function (v) { tr.appendChild(h('td', { text: v })); });
        tb.appendChild(tr);
      }
      box.appendChild(tb);
    }
    draw(); return box;
  }

  function stepper(m) {
    var i = -1, box = h('div', { class: 'demo' });
    function draw() {
      box.innerHTML = '';
      var tb = h('table', { class: 'tt', style: 'direction:ltr' }), hd = h('tr');
      ['#'].concat(m.inputs, m.clock ? ['CLK'] : [], m.outputs).forEach(function (n) { hd.appendChild(h('th', { text: n })); });
      tb.appendChild(hd);
      m.steps.forEach(function (s, k) {
        if (k > i) return;
        var tr = h('tr', { class: k === i ? 'cur' : '' });
        tr.appendChild(h('td', { text: k + 1 }));
        m.inputs.forEach(function (n) { tr.appendChild(h('td', { text: s.set && s.set[n] !== undefined ? s.set[n] : '' })); });
        if (m.clock) tr.appendChild(h('td', { text: s.clock ? '⏶' : '' }));
        m.outputs.forEach(function (n) { tr.appendChild(h('td', { text: s.expect && s.expect[n] !== undefined ? s.expect[n] : '' })); });
        tb.appendChild(tr);
      });
      box.appendChild(h('p', { class: 'dim', text: L('Each row is one moment in time. Watch how the output keeps or changes its value.', 'هر ردیف یک لحظه از زمان است. ببین خروجی چه وقت مقدارش را نگه می‌دارد و چه وقت عوض می‌کند.') }));
      if (i >= 0) box.appendChild(tb);
      box.appendChild(h('div', { class: 'row' },
        i < m.steps.length - 1 ? h('button', { class: 'primary', text: App.t('les_next'), onclick: function () { i++; draw(); } }) : null,
        i >= 0 ? h('button', { class: 'ghost', text: App.t('les_reset'), onclick: function () { i = -1; draw(); } }) : null));
    }
    draw(); return box;
  }

  function tracer(m) {
    var box = h('div', { class: 'demo' }), limit = 12, data = null;
    function draw() {
      box.innerHTML = '';
      data = LD.traceRows(m, limit);
      if (!data) { box.appendChild(h('p', { class: 'dim', text: '—' })); return; }
      box.appendChild(h('p', { class: 'dim', text: L('The reference program running on test #1, one instruction per row (CPU: ' + data.cfgName + ').', 'برنامهٔ مرجع روی آزمون شمارهٔ ۱، هر ردیف یک دستور (پردازنده: ' + data.cfgName + ').') }));
      var tb = h('table', { class: 'tt trace', style: 'direction:ltr;text-align:left' });
      tb.appendChild(h('tr', null, h('th', { text: '#' }), h('th', { text: 'PC' }), h('th', { text: L('instruction', 'دستور') }), h('th', { text: L('effect', 'اثر') })));
      data.rows.forEach(function (r) {
        tb.appendChild(h('tr', null, h('td', { text: r.n }), h('td', { text: r.pc }), h('td', { class: 'mono', text: r.text }), h('td', { class: 'mono', text: r.fx.join(', ') })));
      });
      box.appendChild(tb);
      if (data.total > limit) box.appendChild(h('button', { class: 'ghost', text: App.t('les_more') + ' (' + num(data.total) + ')', onclick: function () { limit += 25; draw(); } }));
    }
    draw(); return box;
  }

  function quiz(m, les, qid) {
    var q = les.o ? les : les.q, box = h('div', { class: 'quiz' }), save = App.save.quiz = App.save.quiz || {}, sk = qid || m.id;
    box.appendChild(h('div', { class: 'qq', text: q.q[App.lang] }));
    var fb = h('div', { class: 'qfb' }), btns = [];
    q.o[App.lang].forEach(function (o, i) {
      var b = h('button', { class: 'qopt', text: o, onclick: function () {
        var ok = i === q.a; btns.forEach(function (x, k) { x.classList.remove('good', 'bad'); if (k === q.a && ok) x.classList.add('good'); }); 
        if (!ok) b.classList.add('bad'); else save[sk] = 1, App.persist();
        fb.textContent = (ok ? App.t('les_right') : App.t('les_wrong')) + ' ' + q.why[App.lang]; fb.className = 'qfb ' + (ok ? 'good' : 'bad');
      } });
      btns.push(b); box.appendChild(b);
    });
    box.appendChild(fb);
    if (save[sk]) fb.textContent = '✓ ' + q.why[App.lang], fb.className = 'qfb good';
    return box;
  }

  function deepDive(m, dp) {
    var d = h('details', { class: 'lesson deep', 'data-deep': m.id }), st = (App.save.deepOpen = App.save.deepOpen || {});
    d.open = !!st[m.id];
    d.addEventListener('toggle', function () { st[m.id] = d.open ? 1 : 0; App.persist(); });
    d.appendChild(h('summary', { text: '🔬 ' + App.t('dp_title') }));
    function paras(list) { list.forEach(function (p) { d.appendChild(html('<p>' + p + '</p>').firstChild); }); }
    function bullets(list) { var ul = h('ul'); list.forEach(function (p) { ul.appendChild(html('<li>' + p + '</li>').firstChild); }); d.appendChild(ul); }
    if (dp.why) { d.appendChild(h('h4', { text: '🌍 ' + App.t('dp_why') })); paras(dp.why[App.lang]); }
    if (dp.worked) {
      d.appendChild(h('h4', { text: '✍ ' + App.t('dp_worked') + ': ' + dp.worked.t[App.lang] }));
      var ol = h('ol', { class: 'worked' }); dp.worked.steps[App.lang].forEach(function (p) { ol.appendChild(html('<li>' + p + '</li>').firstChild); }); d.appendChild(ol);
    }
    if (dp.mistakes) { d.appendChild(h('h4', { text: '⚠ ' + App.t('dp_mist') })); bullets(dp.mistakes[App.lang]); }
    if (dp.further) { d.appendChild(h('h4', { text: '🚀 ' + App.t('dp_further') })); bullets(dp.further[App.lang]); }
    if (dp.try) d.appendChild(h('div', { class: 'keyline', text: '🎯 ' + App.t('dp_try') + ': ' + dp.try[App.lang] }));
    if (dp.quiz && dp.quiz.length) { d.appendChild(h('h4', { text: '❓ ' + App.t('dp_quiz') })); dp.quiz.forEach(function (q, i) { d.appendChild(quiz(m, q, m.id + '#' + (i + 1))); }); }
    return d;
  }

  function card(kind, m) {
    var les = LD && LD.LESSONS[m.id]; if (!les) return h('span');
    var done = (kind === 'logic' ? App.save.logic[m.id] : App.save.cpu[m.id]);
    var d = h('details', { class: 'lesson', 'data-lesson': m.id });
    var key = 'lesson_' + m.id, st = (App.save.lessonOpen = App.save.lessonOpen || {});
    d.open = st[m.id] === undefined ? !done : !!st[m.id];
    d.addEventListener('toggle', function () { st[m.id] = d.open ? 1 : 0; App.persist(); });
    d.appendChild(h('summary', { text: '📘 ' + App.t('les_title') + ': ' + les.t[App.lang] + (App.save.quiz && App.save.quiz[m.id] ? ' ✓' : '') }));
    les.p[App.lang].forEach(function (p) { d.appendChild(html('<p>' + p + '</p>').firstChild); });
    d.appendChild(h('div', { class: 'keyline', text: '💡 ' + App.t('les_key') + ': ' + les.key[App.lang] }));
    d.appendChild(h('h4', { text: '🧪 ' + App.t('les_demo') }));
    d.appendChild(kind === 'cpu' ? tracer(m) : (m.kind === 'seq' ? stepper(m) : explorer(m)));
    d.appendChild(h('h4', { text: '❓ ' + App.t('les_quiz') }));
    d.appendChild(quiz(m, les));
    var dp = LD.DEEP && LD.DEEP[m.id]; if (dp) d.appendChild(deepDive(m, dp));
    return d;
  }
  App.lessons = { card: card };
})();
