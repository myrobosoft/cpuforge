/* ui_bench.js — test-bench panel for the Logic lab sandbox: free bench on your own circuit + "bug hunt" missions (R2.3). */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, Bench = window.Bench;
  App.addStr({
    bn_title: { en: '🧪 Test bench', fa: '🧪 تست‌بنچ' },
    bn_intro: { en: 'Write a script to test a circuit: set inputs, say what you expect, pulse the clock. Test your own circuit, or hunt bugs: your script must pass on the correct circuit and fail on every hidden buggy copy.', fa: 'برای آزمودن مدار یک اسکریپت بنویس: ورودی‌ها را بگذار، بگو چه انتظار داری، ساعت را پالس بده. یا مدار خودت را بیازمای، یا شکار باگ کن: اسکریپتت باید روی مدار درست پاس شود و روی هر نسخهٔ خرابِ پنهان رد شود.' },
    bn_syntax: { en: 'A=1 B=0 sets inputs · expect S=1 C=0 checks outputs (also "A=1 expect S=1" on one line) · clk / clk 3 pulses the clock · ; starts a comment', fa: 'A=1 B=0 ورودی را می‌گذارد · expect S=1 C=0 خروجی را بررسی می‌کند (می‌شود در یک خط: «A=1 expect S=1») · clk یا clk 3 ساعت را پالس می‌دهد · ; شروع توضیح' },
    bn_mode: { en: 'Target', fa: 'هدف' }, bn_free: { en: 'My circuit on the board', fa: 'مدار من روی صفحه' },
    bn_run: { en: '▶ Run', fa: '▶ اجرا' }, bn_gen: { en: '⚡ Generate from my circuit', fa: '⚡ ساختن از مدار من' }, bn_hint: { en: '💡 Hint', fa: '💡 راهنمایی' },
    bn_ios: { en: 'Inputs', fa: 'ورودی‌ها' }, bn_outs: { en: 'Outputs', fa: 'خروجی‌ها' }, bn_hidden: { en: 'hidden buggy copies', fa: 'نسخهٔ خراب پنهان' }, bn_par: { en: 'compact par', fa: 'حد فشرده' },
    bn_clkneeded: { en: 'needs the clock (CLK)', fa: 'ساعت (CLK) لازم است' },
    bn_checks: { en: 'checks passed', fa: 'بررسی پاس شد' }, bn_killed: { en: 'buggy copies caught', fa: 'نسخهٔ خراب گرفته شد' }, bn_exp: { en: 'expect lines', fa: 'خط expect' },
    bn_s1: { en: 'all bugs caught', fa: 'همهٔ باگ‌ها گرفته شد' }, bn_s2: { en: 'within par + 2 expect lines', fa: 'حداکثر ۲ خط expect بیشتر از حد' }, bn_s3: { en: 'within par', fa: 'در حد فشرده' },
    bn_reffail: { en: 'Your script fails on the CORRECT circuit (line {line}: wanted {want}, got {got}). Fix the script first.', fa: 'اسکریپتت روی مدار «درست» هم رد می‌شود (خط {line}: انتظار {want}، مقدار {got}). اول اسکریپت را درست کن.' },
    bn_surv: { en: '{n} buggy copies still pass your script.', fa: '{n} نسخهٔ خراب هنوز از اسکریپتت رد می‌شوند.' },
    bn_hint_row: { en: 'One surviving bug shows itself when: {set}', fa: 'یکی از باگ‌های زنده وقتی دیده می‌شود که: {set}' },
    bn_hint_seq: { en: 'One surviving bug shows itself after feeding X = {seq} (one bit per clock) and checking all outputs.', fa: 'یکی از باگ‌های زنده بعد از دادن X = {seq} (هر بیت یک ساعت) و بررسی همهٔ خروجی‌ها دیده می‌شود.' },
    bn_nohint: { en: 'Run your script first; the hint needs a surviving bug.', fa: 'اول اسکریپت را اجرا کن؛ راهنمایی به یک باگ زنده نیاز دارد.' },
    bn_nogen: { en: 'Generate works for combinational circuits with named inputs and LEDs (up to 6 inputs).', fa: 'ساختن فقط برای مدار ترکیبی با ورودی و LED نام‌دار است (تا ۶ ورودی).' },
    bn_e_syntax: { en: 'cannot read "{t}"', fa: '«{t}» خوانده نشد' }, bn_e_empty: { en: 'empty line', fa: 'خط خالی' }, bn_e_toolong: { en: 'script too long (max 200 lines)', fa: 'اسکریپت خیلی بلند است (حداکثر ۲۰۰ خط)' }, bn_e_clkn: { en: 'clk count must be 1–64', fa: 'تعداد clk باید ۱ تا ۶۴ باشد' },
    bn_e_noinput: { en: 'no input with that name', fa: 'ورودی‌ای با این نام نیست' }, bn_e_nonode: { en: 'no output/node with that name', fa: 'خروجی یا گرهٔ با این نام نیست' }, bn_e_noclk: { en: 'this circuit has no CLK', fa: 'این مدار CLK ندارد' }, bn_e_noexpect: { en: 'add at least one expect line', fa: 'دست‌کم یک خط expect بنویس' }, bn_e_circuit: { en: 'circuit problem: {why}', fa: 'مشکل مدار: {why}' },
    bn_line: { en: 'line', fa: 'خط' }
  });
  function etext(e) { var m = t('bn_e_' + e.code), p = e.p || {}; Object.keys(p).forEach(function (k) { m = m.split('{' + k + '}').join(String(p[k])); }); return (e.line ? t('bn_line') + ' ' + e.line + ': ' : '') + m; }
  function kv(o) { return Object.keys(o).map(function (k) { return k + '=' + o[k]; }).join(' '); }

  function make(getCircuit) {
    App.save.bench = App.save.bench || {}; App.save.benchScript = App.save.benchScript || {};
    var root = h('details', { class: 'brief', 'data-bench': '1' }), mode = 'free', lastSurv = null;
    var body = h('div'), out = h('div', { 'data-bn-out': '1' }), ta = h('textarea', { class: 'asmbox', 'data-bn-script': '1', rows: 9, spellcheck: 'false', style: 'direction:ltr' });
    var info = h('div'), sel = h('select', { 'data-bn-mode': '1' }, h('option', { value: 'free', text: t('bn_free') }));
    Bench.MISSIONS.forEach(function (m) { var st = (App.save.bench[m.id] || {}).stars || 0; sel.appendChild(h('option', { value: m.id, text: m.id + ' · ' + m.title[App.lang] + (st ? '  ' + App.stars(st, 3) : '') })); });
    function loadScript() { var v = App.save.benchScript[mode]; ta.value = v != null ? v : ''; }
    ta.addEventListener('input', function () { App.save.benchScript[mode] = ta.value; App.persist(); });
    function drawInfo() {
      info.innerHTML = ''; out.innerHTML = ''; lastSurv = null;
      if (mode === 'free') return;
      var P = Bench.prepare(mode), m = P.mission;
      info.appendChild(h('p', { text: m.brief[App.lang] }));
      info.appendChild(h('div', { class: 'dim', style: 'unicode-bidi:plaintext', text: t('bn_ios') + ': ' + P.io.ins.join(', ') + ' · ' + t('bn_outs') + ': ' + P.io.outs.join(', ') + (P.io.clk ? ' · ' + t('bn_clkneeded') : '') + ' · ' + P.mutants.length + ' ' + t('bn_hidden') + ' · ' + t('bn_par') + ': ' + P.par })); 
    }
    function showErrors(errs) { var ul = h('ul', { style: 'color:var(--bad)' }); errs.slice(0, 8).forEach(function (e) { ul.appendChild(h('li', { text: etext(e) })); }); out.appendChild(ul); }
    function run() {
      out.innerHTML = ''; lastSurv = null; var src = ta.value;
      if (mode === 'free') {
        var ps = Bench.parse(src); if (!ps.ok) return showErrors(ps.errors);
        var r = Bench.run(getCircuit(), ps); if (!r.ok) return showErrors(r.errors);
        out.appendChild(h('div', { class: 'msg ' + (r.failed ? 'bad' : 'good'), 'data-bn-summary': r.passed + '/' + (r.passed + r.failed), text: r.passed + '/' + (r.passed + r.failed) + ' ' + t('bn_checks') }));
        var ul = h('ul', { style: 'direction:ltr;font-family:monospace;list-style:none;padding:0' });
        r.checks.forEach(function (c) { ul.appendChild(h('li', { 'data-bn-check': c.pass ? 'pass' : 'fail', style: 'color:var(--' + (c.pass ? 'good' : 'bad') + ')', text: (c.pass ? '✓ ' : '✗ ') + t('bn_line') + ' ' + c.line + '  expect ' + kv(c.want) + (c.pass ? '' : '   (got ' + kv(c.got) + ')') })); });
        out.appendChild(ul); return;
      }
      var j = Bench.judge(mode, src);
      if (!j.ok) {
        if (j.stage === 'ref') { var f = j.failed; return out.appendChild(h('div', { class: 'msg bad', 'data-bn-reffail': '1', text: t('bn_reffail').replace('{line}', f.line).replace('{want}', kv(f.want)).replace('{got}', kv(f.got)) })); }
        return showErrors(j.errors || []);
      }
      lastSurv = j.survivors; var best = App.save.bench[mode] || { stars: 0 }; if (j.score > best.stars) { App.save.bench[mode] = { stars: j.score }; App.persist(); }
      out.appendChild(h('div', { class: 'msg ' + (j.survivors.length ? '' : 'good'), 'data-bn-killed': j.killed + '/' + j.total, text: j.killed + '/' + j.total + ' ' + t('bn_killed') + ' · ' + j.expects + ' ' + t('bn_exp') + ' (' + t('bn_par') + ' ' + j.par + ')  ' + App.stars(j.score, 3) }));
      var stl = h('ul', { class: 'dim' }); [['bn_s1', 0], ['bn_s2', 1], ['bn_s3', 2]].forEach(function (x) { stl.appendChild(h('li', { text: (j.stars[x[1]] ? '★ ' : '☆ ') + t(x[0]) })); }); out.appendChild(stl);
      if (j.survivors.length) out.appendChild(h('div', { class: 'dim', text: t('bn_surv').replace('{n}', j.survivors.length) }));
    }
    var hintBtn = h('button', { class: 'ghost', 'data-bn-hint': '1', text: t('bn_hint'), onclick: function () {
      if (mode === 'free') return; if (!lastSurv || !lastSurv.length) { App.toast(t('bn_nohint')); return; }
      var hh = Bench.hint(mode, lastSurv); if (!hh) return; out.appendChild(h('div', { class: 'msg', 'data-bn-hinttext': '1', text: t(hh.kind === 'row' ? 'bn_hint_row' : 'bn_hint_seq').replace('{set}', hh.set || '').replace('{seq}', hh.seq || '') }));
    } });
    var genBtn = h('button', { class: 'ghost', 'data-bn-gen': '1', text: t('bn_gen'), onclick: function () {
      var g = Bench.generate(getCircuit()); if (!g) { App.toast(t('bn_nogen')); return; } ta.value = g; App.save.benchScript[mode] = g; App.persist();
    } });
    function syncButtons() { hintBtn.style.display = mode === 'free' ? 'none' : ''; genBtn.style.display = mode === 'free' ? '' : 'none'; }
    sel.onchange = function () { mode = sel.value; loadScript(); drawInfo(); syncButtons(); };
    body.appendChild(h('p', { class: 'dim', text: t('bn_intro') })); body.appendChild(h('label', { class: 'row' }, h('span', { text: t('bn_mode') }), sel)); body.appendChild(info);
    body.appendChild(h('div', { class: 'dim', style: 'unicode-bidi:plaintext', text: t('bn_syntax') })); body.appendChild(ta);
    body.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-bn-run': '1', text: t('bn_run'), onclick: run }), genBtn, hintBtn)); body.appendChild(out);
    root.appendChild(h('summary', { 'data-bn-open': '1', style: 'cursor:pointer;font-weight:600', text: t('bn_title') })); root.appendChild(body);
    loadScript(); syncButtons(); return root;
  }
  App.benchPanel = make;
})();
