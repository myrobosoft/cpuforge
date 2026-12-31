/* ui_codeschool.js — the Python and C school screen. Lessons, compiling and judging are in codeschool.js. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, S = window.CodeSchool;
  App.addStr({
    tab_codeschool: { en: 'Python and C school', fa: 'آموزش پایتون و C' },
    cds_intro: { en: 'Never programmed? Pick a language and start at lesson 1. Each lesson has a short explanation, an example you can run one line at a time while you watch the variables, and an exercise. The races at the end reward small programs. The programs really run on a simulated 8-bit chip, so numbers go from 0 to 255.', fa: 'تا حالا برنامه ننوشته‌ای؟ یک زبان انتخاب کن و از درس ۱ شروع کن. هر درس یک توضیح کوتاه دارد، یک نمونه که می‌توانی خط‌به‌خط اجرایش کنی و متغیرها را ببینی، و یک تمرین. مسابقه‌های آخر به برنامه‌های کوچک امتیاز می‌دهند. برنامه‌ها واقعاً روی یک تراشهٔ ۸ بیتیِ شبیه‌سازی‌شده اجرا می‌شوند، پس عددها از ۰ تا ۲۵۵ اند.' },
    cds_lang: { en: 'Language', fa: 'زبان' },
    cds_vars: { en: 'Variables', fa: 'متغیرها' },
    cds_asm: { en: 'What the chip actually runs (assembly)', fa: 'چیزی که تراشه واقعاً اجرا می‌کند (اسمبلی)' },
    cds_ok: { en: 'Correct! Your program takes {0} words of the chip\'s memory.', fa: 'درست است! برنامه‌ات {0} کلمه از حافظهٔ تراشه جا می‌گیرد.' },
    cds_race_ok: { en: 'Correct! {0} words on the chip (the short answer takes {1}).', fa: 'درست است! {0} کلمه روی تراشه (جواب کوتاه {1} کلمه است).' },
    cds_toomany: { en: 'Still running after many steps: is the loop missing its way out?', fa: 'بعد از گام‌های زیاد هنوز تمام نشده: حلقه راه خروج ندارد؟' },
    cds_noinput: { en: 'the program asked for more input than there is', fa: 'برنامه بیشتر از تعداد ورودی‌ها خواند' }
  });
  var NAME = { py: 'Python', c: 'C' };
  function sv() {
    var a = App.save.codeschool = App.save.codeschool || {}; a.src = a.src || {}; a.stars = a.stars || {}; a.cur = a.cur || {};
    if (S.LANGS.indexOf(a.lang) < 0) a.lang = 'py';
    if (!S.lessons(a.lang).some(function (l) { return l.id === a.cur[a.lang]; })) a.cur[a.lang] = S.lessons(a.lang)[0].id;
    return a;
  }
  App.missionOf.codeschool = function () { var a = sv(); return a.cur[a.lang]; };
  // number lists keep their left-to-right order inside a Persian sentence
  function nums(list) { return list.length ? '\u2066' + list.join(', ') + '\u2069' : t('as_none'); }
  function runErr(e) { return /no more input/.test(e) ? t('cds_noinput') : App.errText(e); }
  // shows one program running: the source with the next line marked, the variables, input and output
  function runner(lang, getSrc, input, id) {
    var box = h('div', { class: 'as-run', 'data-as-runner': id }), m = null, prog = null, steps = 0;
    function reset() { prog = S.compile(lang, getSrc(), App.lang); m = prog.ok ? S.machine(prog, input) : null; steps = 0; draw(); }
    function step() { if (!m || m.halted || m.error || steps >= 2000) return false; S.step(prog, m); steps++; return true; }
    function draw() {
      box.textContent = '';
      box.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-as-step': id, text: t('as_step'), onclick: function () { if (!m) reset(); else { step(); draw(); } } }),
        h('button', { 'data-as-go': id, text: t('as_run'), onclick: function () { if (!m || m.halted) reset(); while (step()); draw(); } }),
        h('button', { class: 'ghost', 'data-as-reset': id, text: t('as_restart'), onclick: reset })));
      if (prog && !prog.ok) { box.appendChild(App.errBox(prog.errors, { text: function (e) { return e.en; } })); return; }
      if (!m) return;
      var next = !m.halted && !m.error ? S.lineAt(prog, m) : 0;
      var code = h('pre', { class: 'as-code', dir: 'ltr' });
      getSrc().replace(/\s+$/, '').split('\n').forEach(function (l, i) { code.appendChild(h('span', { class: i + 1 === next ? 'on' : '', 'data-as-line': i + 1 === next ? String(i + 1) : null, text: (i + 1 === next ? '▶ ' : '  ') + l + '\n' })); });
      box.appendChild(code);
      var vars = S.vars(prog, m);
      if (vars.length) {
        var row = h('div', { class: 'as-regs', dir: 'ltr' });
        vars.forEach(function (v) { var name = (v.fn ? v.fn + '.' : '') + v.name, val = v.array ? '[' + v.values.join(', ') + ']' : String(v.values[0]); row.appendChild(h('span', { 'data-as-var': name }, h('small', { text: name }), h('b', { text: val }))); });
        box.appendChild(h('div', { class: 'dim', text: t('cds_vars') })); box.appendChild(row);
      }
      if (input.length) box.appendChild(h('div', { class: 'dim' }, h('span', { text: t('as_input') + ': ' }), h('bdi', { dir: 'ltr', text: m.input.join('  ') || '—' })));
      box.appendChild(h('div', { 'data-as-out': id }, h('b', { text: t('as_output') + ': ' }), h('bdi', { dir: 'ltr', text: m.out.map(function (o) { return o.v; }).join('  ') || '—' })));
      if (m.halted) box.appendChild(h('div', { class: 'msg ok', 'data-as-halted': id, text: t('as_halted') }));
      else if (m.error) box.appendChild(h('div', { class: 'msg bad', text: runErr(m.error) }));
      else if (steps >= 2000) box.appendChild(h('div', { class: 'msg bad', text: t('cds_toomany') }));
      box.appendChild(h('details', { class: 'cs-asm' }, h('summary', { text: t('cds_asm') }), h('pre', { class: 'as-code', dir: 'ltr', text: prog.asm })));
    }
    draw(); box.restart = reset;
    return box;
  }
  function mount(main) {
    var a = sv(), lang = a.lang, ui = App.lang, all = S.lessons(lang), ix = 0; all.forEach(function (l, i) { if (l.id === a.cur[lang]) ix = i; });
    var les = all[ix];
    var again = function () { main.textContent = ''; mount(main); };
    function go(id) { a.cur[lang] = id; App.persist(); App.sfx('click'); again(); var w = main.querySelector('.as-work'); if (w) w.scrollIntoView({ block: 'start' }); }
    main.appendChild(App.intro(t('cds_intro')));
    main.appendChild(h('div', { class: 'row wrap', role: 'group', 'aria-label': t('cds_lang') }, S.LANGS.map(function (k) {
      return h('button', { class: k === lang ? 'primary' : '', 'data-cs-lang': k, 'aria-pressed': String(k === lang), text: NAME[k], onclick: function () {
        // stay on the same exercise in the other language
        a.cur[k] = S.lessons(k)[ix].id; a.lang = k; App.persist(); App.sfx('click'); again(); } });
    })));
    var list = h('div', { class: 'panel mlist' }, all.map(function (l, i) {
      var n = a.stars[l.id] || 0;
      return h('button', { class: 'mitem' + (l === les ? ' on' : '') + (n === 3 ? ' full' : n ? ' done' : ''), 'data-as': l.id, onclick: function () { go(l.id); } },
        h('span', { text: (l.race ? '🏁 ' : App.num(i + 1) + '. ') + l.title[ui] }), h('span', { class: 'mstars', text: n ? '★'.repeat(n) : '' }));
    }));
    var work = h('div', { class: 'panel as-work' }, h('h3', { text: (les.race ? '🏁 ' : App.num(ix + 1) + '. ') + les.title[ui] }));
    les.text[ui].forEach(function (p) { work.appendChild(h('p', { text: p })); });
    if (les.demo) { work.appendChild(h('h4', { text: t('as_example') })); var demo = runner(lang, function () { return les.demo; }, les.input, 'demo'); work.appendChild(h('pre', { class: 'as-code as-src', dir: 'ltr', text: les.demo })); work.appendChild(demo);
      demo.addEventListener('click', function () { var src = work.querySelector('.as-src'); if (src) src.remove(); }); }
    work.appendChild(h('h4', { text: les.race ? '🏁 ' + t('as_race') : t('as_exercise') }));
    work.appendChild(h('p', { 'data-as-task': '1', class: 'msg', text: les.task[ui] }));
    var ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-as-code': '1', 'data-kind': lang, 'data-words': S.WORDS[lang].join(' '), spellcheck: 'false', autocapitalize: 'off', rows: Math.max(8, les.starter.split('\n').length + 4), dir: 'ltr', style: 'width:100%' });
    ta.value = a.src[les.id] != null ? a.src[les.id] : les.starter;
    var mine = runner(lang, function () { return ta.value; }, les.tests[0].in, 'mine'); mine.hidden = true;
    ta.addEventListener('input', function () { a.src[les.id] = ta.value; App.persist(); if (!mine.hidden) mine.restart(); });
    var out = App.live(h('div')), hint = h('div');
    function check() {
      var r = S.judge(lang, les, ta.value, App.lang), old = a.stars[les.id] || 0;
      out.textContent = '';
      if (r.stage === 'compile') { out.appendChild(App.errBox(r.errors, { editor: ta, text: function (e) { return e.en; }, attrs: { 'data-as-res': 'syntax' } })); App.sfx('fail'); return; }
      if (!r.solved) {
        var f = r.tests.filter(function (x) { return !x.ok; })[0], inp = nums(f.in);
        out.appendChild(h('div', { class: 'msg bad', 'data-as-res': 'no', text: f.why === 'loop' ? t('as_bad_loop', inp) : f.why === 'out' ? t('as_bad_out', inp, nums(f.want), nums(f.got)) : t('as_bad_err', inp, runErr(f.why)) })); App.sfx('fail'); return;
      }
      if (r.stars > old) { a.stars[les.id] = r.stars; App.persist(); }
      out.appendChild(h('div', { class: 'msg ok', 'data-as-res': 'ok', text: '★'.repeat(r.stars) + ' ' + (les.race ? t('cds_race_ok', r.size, r.par) : t('cds_ok', r.size)) }));
      if (ix + 1 < all.length) out.appendChild(h('button', { class: 'primary', 'data-as-nextles': '1', text: t('as_nextles'), onclick: function () { go(all[ix + 1].id); } }));
      var item = list.querySelector('[data-as="' + les.id + '"]'); item.classList.add(a.stars[les.id] === 3 ? 'full' : 'done'); item.querySelector('.mstars').textContent = '★'.repeat(a.stars[les.id]);
      App.won(r.stars, old);
    }
    [ta, h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-as-check': '1', text: t('as_check'), onclick: check }),
      h('button', { 'data-as-watch': '1', text: t('as_watch'), onclick: function () { mine.hidden = false; mine.restart(); mine.scrollIntoView({ block: 'nearest' }); } }),
      h('button', { 'data-as-hint': '1', text: t('as_hint'), onclick: function () { hint.textContent = ''; hint.appendChild(h('p', { class: 'msg', text: les.hint[ui] })); App.rlog({ k: 'hint', m: les.id, l: 1 }); } }),
      App.solButton(les.id, function () { ta.value = les.solution; a.src[les.id] = ta.value; App.persist(); if (!mine.hidden) mine.restart(); })),
    out, hint, mine].forEach(function (el) { work.appendChild(el); });
    main.appendChild(h('div', { class: 'argrid c8grid' }, list, work));
  }
  App.codeSchool = { mount: mount };
})();
