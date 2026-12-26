/* ui_gfx.js — Graphics tab: drive a 16x16 display chip from your own CPU (PLOT / RECT / sprites). */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, G = window.Gpu, CPU = window.CPU;
  function tx(o) { return o[App.lang] || o.en; }
  function fnum(n) { return App.lang === 'fa' ? String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) : String(n); }
  App.addStr({
    tab_gfx: { en: 'Graphics', fa: 'گرافیک' },
    gf_intro: { en: 'Your CPU drives a tiny display chip through the OUT port. The chip understands three commands — PLOT (1, x, y), RECT (2, x, y, w, h) and CLEAR (3) — and keeps the picture in its framebuffer. Match the target picture, then make it fast: this is how graphics hardware was born.',
      fa: 'CPU تو از طریق درگاه OUT یک تراشهٔ نمایش کوچک را می‌راند. تراشه سه فرمان می‌فهمد — PLOT (۱، x، y)، RECT (۲، x، y، w، h) و CLEAR (۳) — و تصویر را در فریم‌بافر نگه می‌دارد. تصویر هدف را بساز و بعد سریعش کن: این‌طور سخت‌افزار گرافیک پدید آمد.' },
    gf_list: { en: 'Missions', fa: 'مأموریت‌ها' }, gf_target: { en: 'Target', fa: 'هدف' }, gf_yours: { en: 'Your picture', fa: 'تصویر تو' },
    gf_run: { en: '▶ Run on my CPU', fa: '▶ اجرا روی CPU من' }, gf_ref: { en: '💡 Show a solution', fa: '💡 نمایش یک راه‌حل' }, gf_ref_ok: { en: 'Show a solution? Solving it yourself is the fun part.', fa: 'راه‌حل نمایش داده شود؟ لذت اصلی حل‌کردن خودت است.' },
    gf_ok: { en: 'Picture matches!', fa: 'تصویر درست است!' }, gf_diff: { en: 'pixels differ', fa: 'پیکسل متفاوت' },
    gf_cyc: { en: 'cycles', fa: 'کلاک' }, gf_size: { en: 'program words', fa: 'کلمهٔ برنامه' }, gf_out: { en: 'values sent to the chip', fa: 'مقدار ارسالی به تراشه' },
    gf_cmds: { en: 'GPU commands', fa: 'فرمان‌های GPU' },
    gf_s1: { en: 'correct', fa: 'درست' }, gf_s2: { en: 'fast', fa: 'سریع' }, gf_s3: { en: 'small', fa: 'کوچک' }, gf_par: { en: 'par', fa: 'حد' },
    gf_err: { en: 'Error', fa: 'خطا' }, gf_log: { en: 'What the chip received', fa: 'آنچه تراشه دریافت کرد' }, gf_allowed: { en: 'Commands allowed', fa: 'فرمان‌های مجاز' },
    gf_cmp: { en: 'Reference solution on Classic-8 for comparison', fa: 'راه‌حل مرجع روی Classic-8 برای مقایسه' }, gf_lesson: { en: 'Lesson', fa: 'درس' }
  });
  var S = null;
  function sv() { var a = App.save.gfx = App.save.gfx || {}; a.stars = a.stars || {}; a.code = a.code || {}; if (!a.last) a.last = 'G1'; return a; }
  function mis() { return G.MISSIONS.filter(function (m) { return m.id === S.id; })[0]; }
  function cfg() { return App.save.cfg ? App.save.cfg : CPU.PRESETS.classic8; }
  function drawFB(cv, fb, color) {
    var ctx = cv.getContext('2d'), c = cv.width / G.N; ctx.fillStyle = '#0a0f15'; ctx.fillRect(0, 0, cv.width, cv.height);
    for (var y = 0; y < G.N; y++) for (var x = 0; x < G.N; x++) { ctx.fillStyle = fb && fb[y * G.N + x] ? color : '#151b24'; ctx.fillRect(x * c + 1, y * c + 1, c - 2, c - 2); }
  }
  function stars(m) { var s = sv().stars[m.id] || 0; return (s >= 1 ? '★' : '☆') + (s >= 2 ? '★' : '☆') + (s >= 3 ? '★' : '☆'); }
  function list() {
    var box = h('div', { class: 'panel' }, h('h3', { text: '🖼 ' + t('gf_list') })), l = h('div', { class: 'mlist' });
    G.MISSIONS.forEach(function (m) { l.appendChild(h('button', { class: 'mitem' + (S.id === m.id ? ' on' : ''), 'data-gf': m.id, onclick: function () { S.id = m.id; sv().last = m.id; App.persist(); draw(); } }, h('span', { text: m.id + ' · ' + tx(m.title) }), h('span', { class: 'st', text: stars(m) }))); });
    box.appendChild(l); return box;
  }
  var listBox, mainBox, root;
  function draw() {
    var m = mis(), a = sv(), box = h('div', { class: 'panel chpanel', 'data-gfpanel': m.id });
    box.appendChild(h('h3', { text: m.id + ' · ' + tx(m.title) })); box.appendChild(h('p', { text: tx(m.brief) }));
    box.appendChild(h('div', { class: 'dim', text: t('gf_allowed') + ': ' + m.allowed.join(', ') + '   ·   ' + t('gf_par') + ': ' + fnum(m.parCycles) + ' ' + t('gf_cyc') + ', ' + fnum(m.parWords) + ' ' + t('gf_size') }));
    var les = h('details', { class: 'lesson' }); les.appendChild(h('summary', { text: '📘 ' + t('gf_lesson') })); var p = h('p'); p.innerHTML = tx(m.lesson); les.appendChild(p); box.appendChild(les);
    var cvT = h('canvas', { width: 192, height: 192, class: 'gfcv', 'data-gf-target': '1', role: 'img', 'aria-label': (App.lang === 'en' ? 'Target picture' : 'تصویر هدف') }), cvY = h('canvas', { width: 192, height: 192, class: 'gfcv', 'data-gf-yours': '1', role: 'img', 'aria-label': (App.lang === 'en' ? 'Your picture' : 'تصویر تو') });
    drawFB(cvT, m.target, '#facc15'); drawFB(cvY, null, '#4ade80');
    box.appendChild(h('div', { class: 'row wrap', style: 'gap:18px;direction:ltr' }, h('div', null, h('div', { class: 'dim', text: t('gf_target') }), cvT), h('div', null, h('div', { class: 'dim', text: t('gf_yours') }), cvY)));
    var ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-gf-code': '1', spellcheck: 'false', rows: 16, placeholder: '; OUT 1, x, y  =  PLOT\n  HLT' });
    ta.value = a.code[m.id] != null ? a.code[m.id] : ''; ta.addEventListener('input', function () { a.code[m.id] = ta.value; App.persist(); });
    var res = App.live(h('div', { 'data-gf-res': '1' }));
    function run() {
      var r = G.judge(m, cfg(), ta.value); res.innerHTML = '';
      if (r.stage === 'design' || r.stage === 'asm') { res.appendChild(h('div', { class: 'msg bad', 'data-gf-err': '1', text: t('gf_err') + ': ' + r.errors.map(function (e) { return (e.line ? 'L' + e.line + ' ' : '') + (e.en || ''); }).join(' | ') })); drawFB(cvY, null, '#4ade80'); return; }
      drawFB(cvY, r.fb, '#4ade80');
      if (r.gpuError) res.appendChild(h('div', { class: 'msg bad', 'data-gf-err': '1', text: t('gf_err') + ': ' + r.gpuError.en }));
      if (r.stage === 'limit' || r.stage === 'crash') res.appendChild(h('div', { class: 'msg bad', 'data-gf-err': '1', text: t('gf_err') + ': ' + (r.errors[0] && r.errors[0].en || '') }));
      var n = r.stars.filter(Boolean).length;
      res.appendChild(h('div', { class: 'msg ' + (r.correct ? 'good' : ''), 'data-gf-stars': n, 'data-gf-diff': r.diff, text: (r.correct ? '✓ ' + t('gf_ok') : fnum(r.diff) + ' ' + t('gf_diff')) }));
      res.appendChild(h('div', { class: 'row wrap', style: 'gap:14px' },
        h('span', { text: (r.stars[0] ? '★ ' : '☆ ') + t('gf_s1') }), h('span', { text: (r.stars[1] ? '★ ' : '☆ ') + t('gf_s2') + ' (≤ ' + fnum(m.parCycles) + ')' }), h('span', { text: (r.stars[2] ? '★ ' : '☆ ') + t('gf_s3') + ' (≤ ' + fnum(m.parWords) + ')' })));
      res.appendChild(h('div', { class: 'dim', style: 'direction:ltr', 'data-gf-cycles': r.cycles, text: t('gf_cyc') + ' ' + r.cycles + ' · ' + t('gf_size') + ' ' + r.size + ' · ' + t('gf_out') + ' ' + r.outs.length + ' · ' + t('gf_cmds') + ' ' + r.cmds.length + ' · ' + cfg().name }));
      if (r.cmds.length) {
        var shown = r.cmds.slice(0, 12).map(function (c) { return c.n + (c.args.length ? ' ' + c.args.join(',') : ''); }).join('   ');
        res.appendChild(h('div', { class: 'dim', style: 'direction:ltr;text-align:left', text: t('gf_log') + ': ' + shown + (r.cmds.length > 12 ? ' … (+' + (r.cmds.length - 12) + ')' : '') }));
      }
      App.won(n, a.stars[m.id] || 0); if (n > (a.stars[m.id] || 0)) { a.stars[m.id] = n; App.persist(); var nl = list(); listBox.replaceWith(nl); listBox = nl; }
    }
    box.appendChild(ta);
    box.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-gf-run': '1', text: t('gf_run'), onclick: run }),
      h('button', { class: 'ghost', 'data-gf-ref': '1', text: t('gf_ref'), onclick: function () { if (!window.confirm(t('gf_ref_ok'))) return; ta.value = m.ref; a.code[m.id] = m.ref; App.persist(); } })));
    box.appendChild(res);
    mainBox.replaceWith(box); mainBox = box; var nl2 = list(); listBox.replaceWith(nl2); listBox = nl2;
  }
  function mount(main) {
    S = { id: sv().last && G.MISSIONS.some(function (m) { return m.id === sv().last; }) ? sv().last : 'G1' };
    main.appendChild(App.intro(t('gf_intro')));
    listBox = h('div'); mainBox = h('div'); root = h('div', { class: 'chgrid' }, listBox, mainBox); main.appendChild(root); listBox.replaceWith(list()); listBox = root.children[0]; draw();
  }
  App.gfxLab = { mount: mount };
})();
