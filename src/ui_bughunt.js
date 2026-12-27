/* ui_bughunt.js — the "Find the fault" lab. Puzzles and judging are in bughunt.js. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, B = window.BugHunt;
  App.addStr({
    tab_bughunt: { en: 'Find the fault', fa: 'خرابی را پیدا کن' },
    bg_intro: { en: 'Each program had one mistake planted in it. Read what goes wrong, find the line, fix only that. Changing little earns three stars.', fa: 'در هر برنامه یک اشتباه کاشته شده. بخوان چه چیزی خراب است، خطِ مقصر را پیدا کن و فقط همان را درست کن. هرچه کمتر عوض کنی ستارهٔ بیشتر می‌گیری.' },
    bg_goal: { en: 'What it should do', fa: 'برنامه باید چه کند' },
    bg_io_robot: { en: 'Sensors come in PINB: bit 0 left, bit 1 centre, bit 2 right (1 = black). Motors go to PORTB: 1 left, 2 right, 3 both; 6 spins left, 9 spins right.', fa: 'سنسورها در PINB می‌آیند: بیت ۰ چپ، بیت ۱ وسط، بیت ۲ راست (۱ یعنی سیاه). موتورها روی PORTB: ۱ چپ، ۲ راست، ۳ هر دو؛ ۶ چرخش درجا به چپ و ۹ به راست.' },
    bg_symptom: { en: 'What goes wrong', fa: 'چه چیزی خراب است' },
    bg_check: { en: '✔ Check', fa: '✔ بررسی' },
    bg_reset: { en: '↺ Broken version', fa: '↺ نسخهٔ خراب' },
    bg_hint: { en: '💡 Hint', fa: '💡 راهنمایی' },
    bg_ok: { en: 'Fixed! {0} changed line(s).', fa: 'درست شد! {0} خط عوض شده.' },
    bg_no: { en: 'Still broken: {0} of {1} tests pass.', fa: 'هنوز خراب است: {0} از {1} آزمون گذشت.' },
    bg_syntax: { en: 'Line {0}: {1}', fa: 'خط {0}: {1}' }
  });
  function sv() { var a = App.save.bugs = App.save.bugs || {}; a.src = a.src || {}; a.stars = a.stars || {}; if (!B.BUGS.some(function (b) { return b.id === a.cur; })) a.cur = B.BUGS[0].id; return a; }
  App.missionOf.bughunt = function () { return sv().cur; };
  var LANG = { plc: 'PLC', avr: 'AVR', arm: 'ARM' };
  function tagOf(b) { return b.kind === 'plc' ? LANG.plc : (b.kind === 'robot' ? '🤖 ' : '') + LANG[b.arch]; }
  function mount(main) {
    var a = sv(), bug = B.BUGS.filter(function (b) { return b.id === a.cur; })[0], lang = App.lang, task = B.taskOf(bug);
    var again = function () { main.textContent = ''; mount(main); };
    main.appendChild(App.intro(t('bg_intro')));
    var list = h('div', { class: 'panel mlist' }, B.BUGS.map(function (b) {
      var n = a.stars[b.id] || 0;
      return h('button', { class: 'mitem' + (b === bug ? ' on' : '') + (n === 3 ? ' full' : n ? ' done' : ''), 'data-bg': b.id, onclick: function () { a.cur = b.id; App.persist(); App.sfx('click'); again(); var w = main.querySelector('.bg-work'); if (w) w.scrollIntoView({ block: 'start' }); } },
        h('span', { text: b.id + ' · ' + tagOf(b) + ' · ' + B.taskOf(b).title[lang] }), h('span', { class: 'mstars', text: n ? '★'.repeat(n) : '' }));
    }));
    var ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-bg-code': '1', 'data-kind': bug.kind === 'plc' ? 'il' : bug.arch, spellcheck: 'false', rows: Math.min(18, B.clean(bug).split('\n').length + 2), style: 'width:100%' });
    ta.value = a.src[bug.id] != null ? a.src[bug.id] : B.broken(bug);
    ta.addEventListener('input', function () { a.src[bug.id] = ta.value; App.persist(); });
    var out = App.live(h('div', { 'data-bg-out': '1' })), hint = h('div');
    function check() {
      var r = B.judge(bug, ta.value), res = r.res, old = a.stars[bug.id] || 0;
      out.textContent = '';
      if (res.stage === 'asm') { var e = res.errors[0] || {}; out.appendChild(h('div', { class: 'msg bad', 'data-bg-res': 'syntax', text: t('bg_syntax', e.line || '?', e[lang] || e.en || '') })); App.sfx('fail'); return; }
      if (!r.solved) { var ok = res.tests.filter(function (x) { return x.verdict === 'AC' || x.status === 'ok' || x.ok === true; }).length; out.appendChild(h('div', { class: 'msg bad', 'data-bg-res': 'no', text: t('bg_no', ok, res.tests.length) })); App.sfx('fail'); return; }
      if (r.stars > old) { a.stars[bug.id] = r.stars; App.persist(); }
      out.appendChild(h('div', { class: 'msg ok', 'data-bg-res': 'ok', text: '★'.repeat(r.stars) + ' ' + t('bg_ok', r.changed) }));
      var item = list.querySelector('[data-bg="' + bug.id + '"]'); item.classList.add(a.stars[bug.id] === 3 ? 'full' : 'done'); item.querySelector('.mstars').textContent = '★'.repeat(a.stars[bug.id]);
      App.won(r.stars, old);
    }
    var work = h('div', { class: 'panel bg-work' },
      h('h3', { text: bug.id + ' · ' + task.title[lang] }),
      h('p', { class: 'dim' }, h('b', { text: t('bg_goal') + ': ' }), document.createTextNode(task.brief[lang])),
      bug.kind === 'robot' ? h('p', { class: 'dim', text: t('bg_io_robot') }) : null,
      h('p', { class: 'msg bad', 'data-bg-story': '1' }, h('b', { text: t('bg_symptom') + ': ' }), document.createTextNode(bug.story[lang])),
      ta,
      h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-bg-check': '1', text: t('bg_check'), onclick: check }),
        h('button', { 'data-bg-hint': '1', text: t('bg_hint'), onclick: function () { hint.textContent = ''; hint.appendChild(h('p', { class: 'msg', text: bug.hint[lang] })); App.rlog({ k: 'hint', m: bug.id, l: 1 }); } }),
        h('button', { class: 'ghost', 'data-bg-reset': '1', text: t('bg_reset'), onclick: function () { delete a.src[bug.id]; App.persist(); again(); } }),
        App.solButton(bug.id, function () { ta.value = B.clean(bug); a.src[bug.id] = ta.value; App.persist(); })),
      out, hint);
    main.appendChild(h('div', { class: 'argrid c8grid bg' }, list, work));
  }
  App.bugLab = { mount: mount };
})();
