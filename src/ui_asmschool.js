/* ui_asmschool.js — the assembly workshop screen. Lessons and judging are in asmschool.js. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, S = window.AsmSchool;
  App.addStr({
    tab_asmschool: { en: 'Assembly school', fa: 'آموزش اسمبلی' },
    as_intro: { en: 'Never written assembly? Start at lesson 1. Each lesson has a short explanation, an example you can run one line at a time, and an exercise. The three races at the end rank you by program length.', fa: 'تا حالا اسمبلی ننوشته‌ای؟ از درس ۱ شروع کن. هر درس یک توضیح کوتاه دارد، یک نمونه که می‌توانی خط‌به‌خط اجرایش کنی، و یک تمرین. سه مسابقهٔ آخر به کوتاهیِ برنامه‌ات امتیاز می‌دهند.' },
    as_example: { en: 'Example: run it one line at a time', fa: 'نمونه: خط‌به‌خط اجرایش کن' },
    as_exercise: { en: 'Your turn', fa: 'نوبت تو' },
    as_race: { en: 'Race', fa: 'مسابقه' },
    as_step: { en: '▶ One step', fa: '▶ یک گام' },
    as_run: { en: '⏩ Run', fa: '⏩ اجرا' },
    as_restart: { en: '↺ Start again', fa: '↺ از اول' },
    as_watch: { en: '👁 Step through my program', fa: '👁 برنامه‌ام را گام‌به‌گام ببینم' },
    as_check: { en: '✔ Check', fa: '✔ بررسی' },
    as_hint: { en: '💡 Hint', fa: '💡 راهنمایی' },
    as_input: { en: 'Input waiting', fa: 'ورودیِ منتظر' },
    as_output: { en: 'Output', fa: 'خروجی' },
    as_next: { en: 'Next line', fa: 'خط بعدی' },
    as_halted: { en: 'The program has finished.', fa: 'برنامه تمام شد.' },
    as_toomany: { en: 'Still running after 2000 steps: is the loop missing its way out?', fa: 'بعد از ۲۰۰۰ گام هنوز تمام نشده: حلقه راه خروج ندارد؟' },
    as_ok: { en: 'Correct! {0} instructions (the short answer has {1}).', fa: 'درست است! {0} دستور (جواب کوتاه {1} دستور دارد).' },
    as_bad_out: { en: 'For input {0} the output should be {1}, but it is {2}.', fa: 'برای ورودی {0} خروجی باید {1} باشد ولی {2} است.' },
    as_bad_loop: { en: 'For input {0} the program never finishes.', fa: 'برای ورودی {0} برنامه تمام نمی‌شود.' },
    as_bad_err: { en: 'For input {0}: {1}', fa: 'برای ورودی {0}: {1}' },
    as_none: { en: 'nothing', fa: 'هیچ' },
    as_syntax: { en: 'Line {0}: {1}', fa: 'خط {0}: {1}' },
    as_nextles: { en: 'Next lesson ▶', fa: 'درس بعدی ▶' }
  });
  function sv() { var a = App.save.asmschool = App.save.asmschool || {}; a.src = a.src || {}; a.stars = a.stars || {}; if (!S.LESSONS.some(function (l) { return l.id === a.cur; })) a.cur = S.LESSONS[0].id; return a; }
  App.missionOf.asmschool = function () { return sv().cur; };
  // number lists keep their left-to-right order inside a Persian sentence
  function nums(list) { return list.length ? '\u2066' + list.join(', ') + '\u2069' : t('as_none'); }
  function syntax(e) { return t('as_syntax', e.line || '?', App.errText(e)); }
  // shows one program running: the source with the next line marked, registers, flags, input and output
  function runner(getSrc, input, id) {
    var box = h('div', { class: 'as-run', 'data-as-runner': id }), m = null, asm = null, steps = 0;
    function reset() { asm = S.assemble(getSrc()); m = asm.ok ? S.machine(asm, input) : null; steps = 0; draw(); }
    function step() { if (!m || m.halted || m.error || steps >= 2000) return false; m.step(); steps++; return true; }
    function draw() {
      box.textContent = '';
      box.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-as-step': id, text: t('as_step'), onclick: function () { if (!m) reset(); else { step(); draw(); } } }),
        h('button', { 'data-as-go': id, text: t('as_run'), onclick: function () { if (!m || m.halted) reset(); while (step()); draw(); } }),
        h('button', { class: 'ghost', 'data-as-reset': id, text: t('as_restart'), onclick: reset })));
      if (asm && !asm.ok) { box.appendChild(h('div', { class: 'msg bad', text: syntax(asm.errors[0]) })); return; }
      if (!m) return;
      var at = asm.program[m.pc], next = !m.halted && !m.error && at ? at.line : 0;
      var code = h('pre', { class: 'as-code', dir: 'ltr' });
      getSrc().replace(/\s+$/, '').split('\n').forEach(function (l, i) { code.appendChild(h('span', { class: i + 1 === next ? 'on' : '', 'data-as-line': i + 1 === next ? String(i + 1) : null, text: (i + 1 === next ? '▶ ' : '  ') + l + '\n' })); });
      box.appendChild(code);
      var used = {}; asm.program.forEach(function (p) { if (/R\d/.test(p.text)) p.text.match(/R\d/g).forEach(function (r) { used[r] = 1; }); });
      var regs = h('div', { class: 'as-regs', dir: 'ltr' });
      m.regs.forEach(function (v, i) { if (used['R' + i]) regs.appendChild(h('span', { 'data-as-reg': 'R' + i }, h('small', { text: 'R' + i }), h('b', { text: String(v) }))); });
      ['Z', 'C', 'N'].forEach(function (f) { regs.appendChild(h('span', { class: 'flag' + (m[f.toLowerCase()] ? ' on' : '') }, h('small', { text: f }), h('b', { text: String(m[f.toLowerCase()]) }))); });
      box.appendChild(regs);
      var ram = []; for (var a = 0; a < 16; a++) if (m.mem[a] || m.touched[a]) ram.push('[' + a + '] ' + m.mem[a]);
      if (ram.length) box.appendChild(h('div', { class: 'dim', dir: 'ltr', text: 'RAM  ' + ram.join('   ') }));
      if (input.length) box.appendChild(h('div', { class: 'dim' }, h('span', { text: t('as_input') + ': ' }), h('bdi', { dir: 'ltr', text: m.input.join('  ') || '—' })));
      box.appendChild(h('div', { 'data-as-out': id }, h('b', { text: t('as_output') + ': ' }), h('bdi', { dir: 'ltr', text: m.out.map(S.val).join('  ') || '—' })));
      if (m.halted) box.appendChild(h('div', { class: 'msg ok', 'data-as-halted': id, text: t('as_halted') }));
      else if (m.error) box.appendChild(h('div', { class: 'msg bad', text: m.error[App.lang] || m.error.en }));
      else if (steps >= 2000) box.appendChild(h('div', { class: 'msg bad', text: t('as_toomany') }));
    }
    draw(); box.restart = reset;
    return box;
  }
  function mount(main) {
    var a = sv(), lang = App.lang, ix = 0; S.LESSONS.forEach(function (l, i) { if (l.id === a.cur) ix = i; });
    var les = S.LESSONS[ix];
    var again = function () { main.textContent = ''; mount(main); };
    function go(id) { a.cur = id; App.persist(); App.sfx('click'); again(); var w = main.querySelector('.as-work'); if (w) w.scrollIntoView({ block: 'start' }); }
    main.appendChild(App.intro(t('as_intro')));
    var list = h('div', { class: 'panel mlist' }, S.LESSONS.map(function (l, i) {
      var n = a.stars[l.id] || 0;
      return h('button', { class: 'mitem' + (l === les ? ' on' : '') + (n === 3 ? ' full' : n ? ' done' : ''), 'data-as': l.id, onclick: function () { go(l.id); } },
        h('span', { text: (l.race ? '🏁 ' : App.num(i + 1) + '. ') + l.title[lang] }), h('span', { class: 'mstars', text: n ? '★'.repeat(n) : '' }));
    }));
    var work = h('div', { class: 'panel as-work' }, h('h3', { text: (les.race ? '🏁 ' : App.num(ix + 1) + '. ') + les.title[lang] }));
    les.text[lang].forEach(function (p) { work.appendChild(h('p', { text: p })); });
    if (les.demo) { work.appendChild(h('h4', { text: t('as_example') })); var demo = runner(function () { return les.demo; }, les.input, 'demo'); work.appendChild(h('pre', { class: 'as-code as-src', dir: 'ltr', text: les.demo })); work.appendChild(demo);
      demo.addEventListener('click', function () { var src = work.querySelector('.as-src'); if (src) src.remove(); }); }
    work.appendChild(h('h4', { text: les.race ? '🏁 ' + t('as_race') : t('as_exercise') }));
    work.appendChild(h('p', { 'data-as-task': '1', class: 'msg', text: les.task[lang] }));
    var ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-as-code': '1', 'data-kind': 'asm', 'data-words': S.words().join(' '), spellcheck: 'false', rows: Math.max(8, les.starter.split('\n').length + 4), dir: 'ltr', style: 'width:100%' });
    ta.value = a.src[les.id] != null ? a.src[les.id] : les.starter;
    var mine = runner(function () { return ta.value; }, les.tests[0].in, 'mine'); mine.hidden = true;
    ta.addEventListener('input', function () { a.src[les.id] = ta.value; App.persist(); if (!mine.hidden) mine.restart(); });
    var out = App.live(h('div')), hint = h('div');
    function check() {
      var r = S.judge(les, ta.value), old = a.stars[les.id] || 0;
      out.textContent = '';
      if (r.stage === 'asm') { out.appendChild(h('div', { class: 'msg bad', 'data-as-res': 'syntax', text: syntax(r.errors[0]) })); App.sfx('fail'); return; }
      if (!r.solved) {
        var f = r.tests.filter(function (x) { return !x.ok; })[0], inp = nums(f.in);
        out.appendChild(h('div', { class: 'msg bad', 'data-as-res': 'no', text: f.why === 'loop' ? t('as_bad_loop', inp) : f.why === 'out' ? t('as_bad_out', inp, nums(f.want), nums(f.got)) : t('as_bad_err', inp, f.why) })); App.sfx('fail'); return;
      }
      if (r.stars > old) { a.stars[les.id] = r.stars; App.persist(); }
      out.appendChild(h('div', { class: 'msg ok', 'data-as-res': 'ok', text: '★'.repeat(r.stars) + ' ' + t('as_ok', r.size, r.par) }));
      if (ix + 1 < S.LESSONS.length) out.appendChild(h('button', { class: 'primary', 'data-as-nextles': '1', text: t('as_nextles'), onclick: function () { go(S.LESSONS[ix + 1].id); } }));
      var item = list.querySelector('[data-as="' + les.id + '"]'); item.classList.add(a.stars[les.id] === 3 ? 'full' : 'done'); item.querySelector('.mstars').textContent = '★'.repeat(a.stars[les.id]);
      App.won(r.stars, old);
    }
    [ta, h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-as-check': '1', text: t('as_check'), onclick: check }),
      h('button', { 'data-as-watch': '1', text: t('as_watch'), onclick: function () { mine.hidden = false; mine.restart(); mine.scrollIntoView({ block: 'nearest' }); } }),
      h('button', { 'data-as-hint': '1', text: t('as_hint'), onclick: function () { hint.textContent = ''; hint.appendChild(h('p', { class: 'msg', text: les.hint[lang] })); App.rlog({ k: 'hint', m: les.id, l: 1 }); } }),
      App.solButton(les.id, function () { ta.value = les.solution; a.src[les.id] = ta.value; App.persist(); if (!mine.hidden) mine.restart(); })),
    out, hint, mine].forEach(function (el) { work.appendChild(el); });
    main.appendChild(h('div', { class: 'argrid c8grid' }, list, work));
  }
  App.asmSchool = { mount: mount };
})();
