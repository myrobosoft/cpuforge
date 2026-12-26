/* ui_puzzle.js — "Puzzle maker" panel in the Logic-lab sandbox: write a truth table, share it as a code; solve a friend's puzzle on the board. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t;
  App.addStr({
    pz_title: { en: '🧩 Puzzle maker', fa: '🧩 سازندهٔ معما' },
    pz_intro: { en: 'Make your own logic puzzle: name the inputs and outputs, fill in the truth table, choose the gates and a transistor limit. Share the code; a friend loads it here and solves it on the board.', fa: 'معمای منطقی خودت را بساز: نام ورودی‌ها و خروجی‌ها را بنویس، جدول درستی را پر کن، گیت‌های مجاز و حد ترانزیستور را انتخاب کن. کد را بفرست؛ دوستت همین‌جا بارگذاری می‌کند و روی تخته حل می‌کند.' },
    pz_make: { en: 'Make', fa: 'ساختن' }, pz_solve: { en: 'Solve a code', fa: 'حل یک کد' },
    pz_name: { en: 'Title', fa: 'عنوان' }, pz_ins: { en: 'Inputs (comma separated, up to 4)', fa: 'ورودی‌ها (با کاما، تا ۴)' }, pz_outs: { en: 'Outputs (up to 3)', fa: 'خروجی‌ها (تا ۳)' },
    pz_allowed: { en: 'Gates', fa: 'گیت‌ها' }, pz_all: { en: 'All 7 gates', fa: 'هر ۷ گیت' }, pz_basic: { en: 'NOT, AND, OR only', fa: 'فقط NOT و AND و OR' }, pz_nand: { en: 'NAND only', fa: 'فقط NAND' },
    pz_par: { en: 'Transistor limit (for the 2nd star)', fa: 'حد ترانزیستور (برای ستارهٔ دوم)' },
    pz_copy: { en: '📋 Copy puzzle code', fa: '📋 کپی کد معما' }, pz_try: { en: '▶ Try it myself', fa: '▶ خودم حل کنم' },
    pz_copied: { en: 'Code copied. A friend can load it under “Solve a code”.', fa: 'کد کپی شد. دوستت می‌تواند آن را در «حل یک کد» بارگذاری کند.' },
    pz_ph: { en: 'Paste a puzzle code (CFP1.…)', fa: 'کد معما را بچسبان (CFP1.…)' }, pz_load: { en: '📥 Load puzzle', fa: '📥 بارگذاری معما' },
    pz_check: { en: '✔ Check my circuit', fa: '✔ بررسی مدار من' }, pz_loaded: { en: 'Puzzle loaded. The inputs and outputs are on the board.', fa: 'معما بارگذاری شد. ورودی‌ها و خروجی‌ها روی تخته هستند.' },
    pz_ok: { en: 'Solved!', fa: 'حل شد!' }, pz_wrong: { en: 'rows wrong', fa: 'ردیف اشتباه' }, pz_lean: { en: 'within the limit', fa: 'در حد مجاز' }, pz_over: { en: 'over the limit', fa: 'بیش از حد مجاز' },
    pz_replace: { en: 'Replace the circuit on the board with the puzzle board?', fa: 'مدار روی تخته با تختهٔ معما عوض شود؟' },
    pz_e_nins: { en: 'Use 1 to 4 inputs.', fa: 'بین ۱ تا ۴ ورودی بگذار.' }, pz_e_nouts: { en: 'Use 1 to 3 outputs.', fa: 'بین ۱ تا ۳ خروجی بگذار.' },
    pz_e_name: { en: 'Names must start with a letter, letters/digits only, up to 4 characters ("{n}").', fa: 'نام باید با حرف انگلیسی شروع شود، فقط حرف و عدد و حداکثر ۴ نویسه («{n}»).' },
    pz_e_dupname: { en: 'The name "{n}" is used twice.', fa: 'نام «{n}» دو بار آمده است.' }, pz_e_allowed: { en: 'Choose the gates.', fa: 'گیت‌ها را انتخاب کن.' },
    pz_e_par: { en: 'The limit must be a whole number from 1 to 2000.', fa: 'حد باید عدد صحیح ۱ تا ۲۰۰۰ باشد.' }, pz_e_rows: { en: 'The table must have {n} rows.', fa: 'جدول باید {n} ردیف داشته باشد.' },
    pz_e_bits: { en: 'The table holds only 0 and 1.', fa: 'جدول فقط ۰ و ۱ دارد.' }, pz_e_constant: { en: 'The outputs never change. Make a table that is not all 0 or all 1.', fa: 'خروجی‌ها هرگز عوض نمی‌شوند. جدولی بساز که همه‌اش ۰ یا همه‌اش ۱ نباشد.' },
    pz_e_format: { en: 'That is not a puzzle code.', fa: 'این کد معما نیست.' }, pz_e_check: { en: 'The code has a typo (check failed).', fa: 'کد غلط‌تایپی دارد (بررسی ناموفق).' }
  });
  function msgOf(e) { var m = t('pz_e_' + e.code), p = e.p || {}; Object.keys(p).forEach(function (k) { m = m.split('{' + k + '}').join(String(p[k])); }); return m; }
  function names(s) { return String(s || '').split(/[\s,،]+/).filter(Boolean); }

  function make(getCircuit, setCircuit) {
    var P = window.Puzzle, M = window.Missions;
    var st = { rows: null, mission: null };
    var root = h('details', { class: 'brief', 'data-puzzle': '1' }, h('summary', { text: t('pz_title') }), h('p', { class: 'dim', style: 'font-size:.85rem;margin:6px 0', text: t('pz_intro') }));
    var title = h('input', { type: 'text', maxlength: 40, 'data-pz-title': '1', placeholder: t('pz_name') });
    var ins = h('input', { type: 'text', value: 'A, B', 'data-pz-ins': '1', style: 'width:140px' }), outs = h('input', { type: 'text', value: 'Y', 'data-pz-outs': '1', style: 'width:100px' });
    var allowed = h('select', { 'data-pz-allowed': '1' }, h('option', { value: 'ALL', text: t('pz_all') }), h('option', { value: 'BASIC', text: t('pz_basic') }), h('option', { value: 'NAND', text: t('pz_nand') }));
    var par = h('input', { type: 'number', min: 1, max: 2000, value: 20, 'data-pz-par': '1', style: 'width:80px' });
    var grid = h('div', { 'data-pz-grid': '1', style: 'overflow-x:auto;margin:8px 0' }), msg = h('div', { class: 'dim', style: 'font-size:.85rem;min-height:1.2em', 'data-pz-msg': '1' });
    function say(text, bad) { msg.textContent = text; msg.style.color = bad ? '#ff8b8b' : ''; }

    function paintGrid() {
      var I = names(ins.value).slice(0, P.MAX_IN), O = names(outs.value).slice(0, P.MAX_OUT), n = 1 << I.length;
      if (!st.rows || st.rows.length !== n || st.rows[0].length !== O.length) { st.rows = []; for (var i = 0; i < n; i++) st.rows.push(O.map(function () { return 0; })); }
      var tb = h('table', { class: 'tbl' }, h('tr', null, I.map(function (x) { return h('th', { text: x }); }).concat(O.map(function (x) { return h('th', { text: '→ ' + x }); }))));
      st.rows.forEach(function (r, k) {
        tb.appendChild(h('tr', null, I.map(function (_, b) { return h('td', { class: 'm', text: String((k >> (I.length - 1 - b)) & 1) }); }).concat(O.map(function (_, j) {
          return h('td', null, h('input', { type: 'checkbox', checked: !!r[j], 'aria-label': k + ' ' + (j + 1), 'data-pz-cell': k + ':' + j, onchange: function (e) { st.rows[k][j] = e.target.checked ? 1 : 0; } }));
        }))));
      });
      grid.innerHTML = ''; grid.appendChild(tb);
    }
    ins.oninput = outs.oninput = function () { st.rows = null; paintGrid(); };
    function spec() { return { title: title.value, ins: names(ins.value), outs: names(outs.value), rows: st.rows, allowed: allowed.value, par: +par.value }; }

    var copyBtn = h('button', { 'data-pz-copy': '1', text: t('pz_copy'), onclick: function () {
      var e = P.encode(spec()); if (!e.ok) { say(msgOf(e.errors[0]), true); return; }
      code.value = e.code; App.copy(e.code); say(t('pz_copied'));
    } });
    var tryBtn = h('button', { class: 'ghost', 'data-pz-try': '1', text: t('pz_try'), onclick: function () {
      var e = P.encode(spec()); if (!e.ok) { say(msgOf(e.errors[0]), true); return; }
      code.value = e.code; loadBtn.click();
    } });
    var code = h('textarea', { rows: 3, 'data-pz-code': '1', placeholder: t('pz_ph'), style: 'width:100%;font-family:ui-monospace,monospace;font-size:.78rem;unicode-bidi:plaintext;text-align:start' });
    var out = h('div', { 'data-pz-out': '1' });
    var brief = h('pre', { class: 'mono', 'data-pz-brief': '1', style: 'white-space:pre-wrap;margin:6px 0;unicode-bidi:plaintext;text-align:start' });
    var checkBtn = h('button', { class: 'primary', 'data-pz-check': '1', style: 'display:none', text: t('pz_check'), onclick: function () {
      if (!st.mission) return;
      var r = M.checkLogic(st.mission, getCircuit()); out.innerHTML = '';
      r.messages.forEach(function (x) { out.appendChild(h('div', { class: 'msg bad', text: App.msg(x) })); });
      if (r.messages.length) return;
      var bad = r.rows.filter(function (x) { return !x.ok; }), I = st.mission.inputs, O = st.mission.outputs;
      bad.slice(0, 4).forEach(function (x) { out.appendChild(h('div', { class: 'msg warn mono', text: I.map(function (n, k) { return n + '=' + x.in[k]; }).join(' ') + ' → ' + O.map(function (n, k) { return n + ' ' + x.expect[k] + ' ≠ ' + x.got[k]; }).join(' ') })); });
      if (r.ok) {
        out.appendChild(h('div', { class: 'msg good', 'data-pz-solved': '1', text: '✓ ' + t('pz_ok') + ' ' + r.transistors + '/' + st.mission.par + ' · ' + (r.achievements.lean ? '★★ ' + t('pz_lean') : '★ ' + t('pz_over')) }));
        App.sfx && App.sfx('ok');
      } else out.appendChild(h('div', { class: 'msg bad', 'data-pz-wrong': bad.length, text: bad.length + ' ' + t('pz_wrong') }));
    } });
    var loadBtn = h('button', { 'data-pz-load': '1', text: t('pz_load'), onclick: function () {
      var d = P.decode(code.value); out.innerHTML = '';
      if (!d.ok) { say(msgOf(d.errors[0]), true); return; }
      var c = getCircuit(); if (c && c.nodes.length && !window.confirm(t('pz_replace'))) return;
      st.mission = d.mission; setCircuit(M.boardFor(d.mission));
      brief.textContent = (d.spec.title ? d.spec.title + '\n' : '') + d.mission.brief[App.lang] + '\n' + t('allowed') + ': ' + d.mission.allowed.join(' ') + ' · ' + t('pz_par') + ': ' + d.spec.par;
      checkBtn.style.display = ''; say(t('pz_loaded'));
    } });
    paintGrid();
    root.appendChild(h('div', { class: 'row wrap', style: 'gap:8px' }, h('b', { text: t('pz_make') })));
    root.appendChild(h('div', { class: 'row wrap', style: 'gap:8px;margin:6px 0' }, title, h('label', null, t('pz_ins') + ' ', ins), h('label', null, t('pz_outs') + ' ', outs), h('label', null, t('pz_allowed') + ' ', allowed), h('label', null, t('pz_par') + ' ', par)));
    root.appendChild(grid);
    root.appendChild(h('div', { class: 'row wrap', style: 'gap:8px' }, copyBtn, tryBtn));
    root.appendChild(h('div', { class: 'row', style: 'margin-top:10px' }, h('b', { text: t('pz_solve') })));
    root.appendChild(code); root.appendChild(h('div', { class: 'row wrap', style: 'gap:8px;margin-top:6px' }, loadBtn, checkBtn)); root.appendChild(msg); root.appendChild(brief); root.appendChild(out);
    return root;
  }
  App.puzzlePanel = make;
})();
