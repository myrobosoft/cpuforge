/* ui_synth.js — "truth table → circuit" panel for the Logic lab sandbox (R2.1). */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, Synth = window.Synth;
  App.addStr({
    fs_title: { en: '🔁 Build a state machine (flip-flops)', fa: '🔁 ساخت ماشین حالت (با فلیپ‌فلاپ)' },
    fs_intro: { en: 'Draw the states and where each input leads. The game picks binary codes, simplifies the next-state logic, adds D flip-flops and a clock, and checks the result by replaying every path from the reset state (S0).', fa: 'حالت‌ها و مقصد هر ورودی را مشخص کن. بازی کد دودویی می‌گذارد، منطق حالت بعدی را ساده می‌کند، فلیپ‌فلاپ D و ساعت اضافه می‌کند و با بازپخش همهٔ مسیرها از حالت آغازین (S0) درستی را می‌سنجد.' },
    fs_states: { en: 'states', fa: 'حالت' }, fs_inputs: { en: 'inputs', fa: 'ورودی' }, fs_outputs: { en: 'outputs', fa: 'خروجی' },
    fs_state: { en: 'State', fa: 'حالت' }, fs_code: { en: 'code', fa: 'کد' }, fs_out: { en: 'Outputs (Moore: depend on the state only)', fa: 'خروجی‌ها (مور: فقط به حالت بستگی دارند)' },
    fs_when: { en: 'when', fa: 'وقتی' }, fs_eqs: { en: 'Logic', fa: 'منطق' }, fs_build: { en: '⚙ Build in sandbox', fa: '⚙ ساخت در جعبه‌شن' },
    fs_done: { en: 'State machine built and verified. Toggle the CLK button to step it.', fa: 'ماشین حالت ساخته و بررسی شد. با کلید CLK آن را قدم‌به‌قدم ببر.' },
    fs_reach: { en: 'unreachable states are not checked', fa: 'حالت‌های غیرقابل‌دسترس بررسی نمی‌شوند' },
    fs_p_det: { en: 'Detect 101', fa: 'تشخیص ۱۰۱' }, fs_p_light: { en: 'Traffic light', fa: 'چراغ راهنما' }, fs_p_tog: { en: 'Toggle (T)', fa: 'تغییر وضعیت (T)' }, fs_p_cnt: { en: 'Counter 0–3 + enable', fa: 'شمارندهٔ ۰–۳ با فعال‌ساز' },
    sy_open_hint: { en: '', fa: '' },
    sy_title: { en: '🧮 Build a circuit from a truth table', fa: '🧮 ساخت مدار از جدول درستی' },
    sy_intro: { en: 'Click the output cells (0 → 1 → x = don’t care). The game simplifies each output (Quine–McCluskey) and builds the gates for you.', fa: 'روی خانه‌های خروجی کلیک کن (۰ ← ۱ ← x = مهم نیست). بازی هر خروجی را ساده می‌کند (کوین–مک‌کلاسکی) و گیت‌ها را برایت می‌سازد.' },
    sy_inputs: { en: 'inputs', fa: 'ورودی' }, sy_outputs: { en: 'outputs', fa: 'خروجی' },
    sy_style: { en: 'Gate style', fa: 'سبک گیت' }, sy_sop: { en: 'AND / OR / NOT', fa: 'AND / OR / NOT' }, sy_nand: { en: 'NAND only', fa: 'فقط NAND' },
    sy_build: { en: '⚙ Build in sandbox', fa: '⚙ ساخت در جعبه‌شن' }, sy_clear: { en: 'Clear', fa: 'پاک' },
    sy_replace: { en: 'This replaces the circuit on the board. Continue?', fa: 'این کار مدار روی صفحه را عوض می‌کند. ادامه؟' },
    sy_done: { en: 'Circuit built and checked against your table', fa: 'مدار ساخته شد و با جدول تو بررسی شد' },
    sy_expr: { en: 'Simplified', fa: 'ساده‌شده' }, sy_cost: { en: 'transistors', fa: 'ترانزیستور' }, sy_naive: { en: 'one AND per 1-row', fa: 'یک AND برای هر ۱' },
    sy_presets: { en: 'Examples', fa: 'نمونه‌ها' }, sy_xor: { en: 'XOR', fa: 'XOR' }, sy_maj: { en: 'Majority of 3', fa: 'اکثریت از ۳' }, sy_seg: { en: '7-segment digit 0–9', fa: 'رقم ۰–۹ هفت‌قسمتی' }, sy_add: { en: 'Full adder', fa: 'جمع‌کنندهٔ کامل' },
    sy_dc_note: { en: 'x rows let the minimiser choose whatever is cheapest; the circuit is only checked on 0/1 rows.', fa: 'ردیف‌های x را ساده‌ساز به سلیقهٔ ارزان‌ترین انتخاب می‌کند؛ مدار فقط روی ردیف‌های ۰/۱ بررسی می‌شود.' }
  });
  var ON = ['a', 'b', 'c', 'd', 'e', 'f', 'g'], SEG = [0x7e, 0x30, 0x6d, 0x79, 0x33, 0x5b, 0x5f, 0x70, 0x7f, 0x7b];
  var NAMES = ['A', 'B', 'C', 'D'], OUTN = ['F', 'G', 'H', 'I', 'J', 'K', 'L'];

  function blank(n, no) { var rows = []; for (var m = 0; m < (1 << n); m++) rows.push(new Array(no).fill(0)); return rows; }

  function make(onBuild) {
    var S = { n: 3, no: 1, style: 'sop', outNames: OUTN.slice(), rows: blank(3, 1) }, root = h('details', { class: 'brief', 'data-synth': '1' }), body = h('div');
    function table() { return { inputs: NAMES.slice(0, S.n), outputs: S.outNames.slice(0, S.no), rows: S.rows }; }
    function resize(n, no) { S.n = n; S.no = no; var old = S.rows; S.rows = blank(n, no); for (var m = 0; m < S.rows.length && m < old.length; m++) for (var o = 0; o < no; o++) if (old[m][o] != null) S.rows[m][o] = old[m][o]; draw(); }
    function preset(id) {
      if (id === 'xor') { S.outNames = OUTN.slice(); S.n = 2; S.no = 1; S.rows = [[0], [1], [1], [0]]; }
      if (id === 'maj') { S.n = 3; S.no = 1; S.rows = []; for (var m = 0; m < 8; m++) S.rows.push([((m & 1) + (m >> 1 & 1) + (m >> 2 & 1)) >= 2 ? 1 : 0]); }
      if (id === 'add') { S.n = 3; S.no = 2; S.outNames = ['S', 'Cout', 'H', 'I', 'J', 'K', 'L']; S.rows = []; for (var q = 0; q < 8; q++) { var s = (q & 1) + (q >> 1 & 1) + (q >> 2 & 1); S.rows.push([s & 1, s >> 1]); } }
      if (id === 'seg') { S.outNames = ON.slice(); S.n = 4; S.no = 7; S.rows = []; for (var d = 0; d < 16; d++) S.rows.push(d < 10 ? [6, 5, 4, 3, 2, 1, 0].map(function (b) { return SEG[d] >> b & 1; }) : new Array(7).fill('x')); }
      draw();
    }
    function draw() {
      body.innerHTML = '';
      var tb = table(), an = Synth.validateTable(tb).length ? null : Synth.analyse(tb);
      function sel(label, val, max, fn) { var s = h('select', { 'data-sy': label }); for (var i = 1; i <= max; i++) s.appendChild(h('option', { value: i, text: String(i) })); s.value = val; s.onchange = function () { fn(+s.value); }; return h('label', { class: 'row' }, h('span', { text: t(label === 'n' ? 'sy_inputs' : 'sy_outputs') }), s); }
      body.appendChild(h('div', { class: 'row wrap' }, sel('n', S.n, 4, function (v) { resize(v, S.no); }), sel('o', S.no, 7, function (v) { resize(S.n, v); }),
        h('span', { class: 'dim', text: t('sy_presets') + ':' }),
        [['xor', 'sy_xor'], ['maj', 'sy_maj'], ['add', 'sy_add'], ['seg', 'sy_seg']].map(function (x) { return h('button', { class: 'ghost', 'data-sy-preset': x[0], text: t(x[1]), onclick: function () { preset(x[0]); } }); }),
        h('button', { class: 'ghost', text: t('sy_clear'), onclick: function () { S.rows = blank(S.n, S.no); draw(); } })));
      var grid = h('table', { class: 'sytbl', style: 'direction:ltr' });
      grid.appendChild(h('tr', null, tb.inputs.map(function (x) { return h('th', { text: x }); }), tb.outputs.map(function (x) { return h('th', { text: x }); })));
      S.rows.forEach(function (r, m) {
        var tr = h('tr', null, tb.inputs.map(function (_, k) { return h('td', { class: 'm', text: String(m >> (S.n - 1 - k) & 1) }); }));
        r.forEach(function (v, o) {
          tr.appendChild(h('td', null, h('button', { class: 'ghost sycell', 'data-sy-cell': m + ',' + o, text: String(v), onclick: function () { S.rows[m][o] = v === 0 ? 1 : v === 1 ? 'x' : 0; draw(); } })));
        }); grid.appendChild(tr);
      });
      body.appendChild(h('div', { style: 'overflow-x:auto' }, grid));
      body.appendChild(h('div', { class: 'dim', text: t('sy_dc_note') }));
      if (an) {
        var ex = h('div', { 'data-sy-expr': '1', style: 'direction:ltr;font-family:monospace' });
        an.forEach(function (a) { ex.appendChild(h('div', { text: a.name + ' = ' + a.expr })); });
        body.appendChild(h('div', null, h('b', { text: t('sy_expr') }), ex));
        var built = Synth.build(tb, S.style), clean = { inputs: tb.inputs, outputs: tb.outputs, rows: tb.rows.map(function (r) { return r.map(function (v) { return v === 'x' ? 0 : v; }); }) }, nv = Synth.naive(clean);
        body.appendChild(h('div', { class: 'dim', 'data-sy-cost': built.cost.transistors, style: 'direction:ltr', text: built.cost.transistors + ' ' + t('sy_cost') + '  (' + t('sy_naive') + ': ' + nv.cost.transistors + ')' }));
        var styleSel = h('select', { 'data-sy-style': '1' }, h('option', { value: 'sop', text: t('sy_sop') }), h('option', { value: 'nand', text: t('sy_nand') })); styleSel.value = S.style; styleSel.onchange = function () { S.style = styleSel.value; draw(); };
        body.appendChild(h('div', { class: 'row wrap' }, h('label', { class: 'row' }, h('span', { text: t('sy_style') }), styleSel),
          h('button', { class: 'primary', 'data-sy-build': '1', text: t('sy_build'), onclick: function () {
            var b = Synth.build(tb, S.style); if (!b.ok) return; var v = Synth.verify(tb, b.circuit); if (!v.ok) { App.toast('internal error: circuit does not match'); return; }
            onBuild(b.circuit); root.open = false; App.toast(t('sy_done'));
          } })));
      }
    }
    root.appendChild(h('summary', { 'data-sy-open': '1', style: 'cursor:pointer;font-weight:600', text: t('sy_title') })); root.appendChild(h('p', { class: 'dim', text: t('sy_intro') })); root.appendChild(body); draw();
    return root;
  }

  // ---------------- state machine panel (R2.2) ----------------
  var FS_IN = ['X', 'Y'], FS_OUT = ['Z', 'W', 'V', 'U'];
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fsmBlank(ns, nin, no, old) {
    var spec = { states: [], inputs: FS_IN.slice(0, nin), outputs: FS_OUT.slice(0, no), next: [] }, combos = 1 << nin;
    for (var i = 0; i < ns; i++) {
      var o = old && old.states[i];
      spec.states.push({ name: o ? o.name : 'S' + i, out: Array.from({ length: no }, function (_, k) { return o && o.out[k] ? 1 : 0; }) });
      spec.next.push(Array.from({ length: combos }, function (_, x) { var v = old && old.next[i] && old.next[i][x]; return v != null && v < ns ? v : (i + 1) % ns; }));
    }
    return spec;
  }
  function fsmPreset(id) {
    if (id === 'det') return { states: [{ name: 'S0', out: [0] }, { name: 'S1', out: [0] }, { name: 'S10', out: [0] }, { name: 'S101', out: [1] }], inputs: ['X'], outputs: ['Z'], next: [[0, 1], [2, 1], [0, 3], [2, 1]] };
    if (id === 'light') return { states: [{ name: 'Green', out: [0, 0, 1] }, { name: 'Yellow', out: [0, 1, 0] }, { name: 'Red', out: [1, 0, 0] }], inputs: [], outputs: ['Z', 'W', 'V'], next: [[1], [2], [0]] };
    if (id === 'tog') return { states: [{ name: 'Off', out: [0] }, { name: 'On', out: [1] }], inputs: ['X'], outputs: ['Z'], next: [[0, 1], [1, 0]] };
    return { states: [0, 1, 2, 3].map(function (i) { return { name: 'N' + i, out: [i === 3 ? 1 : 0] }; }), inputs: ['X'], outputs: ['Z'], next: [[0, 1], [1, 2], [2, 3], [3, 0]] };
  }
  function fsmDiagram(spec) {
    var n = spec.states.length, W = 300, H = 230, cx = W / 2, cy = H / 2, R = n === 2 ? 70 : 80, pos = [], inl = spec.inputs.length, lab = {};
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + 2 * Math.PI * i / n; pos.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) + (n === 2 ? 0 : 0) }); }
    if (n === 2) { pos[0] = { x: cx - 70, y: cy }; pos[1] = { x: cx + 70, y: cy }; }
    spec.next.forEach(function (row, i) { row.forEach(function (j, x) { var k = i + '>' + j, t = inl ? x.toString(2).padStart(inl, '0') : ''; (lab[k] = lab[k] || { i: i, j: j, t: [] }).t.push(t); }); });
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:420px;direction:ltr" data-fs-diagram="1"><defs><marker id="fsar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#8aa"/></marker></defs>';
    Object.keys(lab).forEach(function (k) {
      var e = lab[k], a = pos[e.i], b = pos[e.j], text = e.t.every(function (x) { return x === ''; }) ? '' : e.t.join(',');
      if (e.i === e.j) { var ox = a.x - cx, oy = a.y - cy, L = Math.hypot(ox, oy) || 1, ux = ox / L, uy = oy / L, px = a.x + ux * 20, py = a.y + uy * 20; svg += '<circle cx="' + px + '" cy="' + py + '" r="9" fill="none" stroke="#8aa" marker-end="url(#fsar)"/><text x="' + (a.x + ux * 38) + '" y="' + (a.y + uy * 38 + 4) + '" font-size="10" fill="#9ab" text-anchor="middle">' + esc(text) + '</text>'; return; }
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, off = 18, mx = (a.x + b.x) / 2 + nx * off, my = (a.y + b.y) / 2 + ny * off,
        sx = a.x + dx / len * 20, sy = a.y + dy / len * 20, ex = b.x - dx / len * 22, ey = b.y - dy / len * 22;
      svg += '<path d="M' + sx + ',' + sy + ' Q' + mx + ',' + my + ' ' + ex + ',' + ey + '" fill="none" stroke="#8aa" marker-end="url(#fsar)"/><text x="' + (mx + nx * 6) + '" y="' + (my + ny * 6 + 3) + '" font-size="10" fill="#9ab" text-anchor="middle">' + esc(text) + '</text>';
    });
    spec.states.forEach(function (st, i) { var p = pos[i]; svg += '<circle cx="' + p.x + '" cy="' + p.y + '" r="19" fill="#12202b" stroke="' + (i === 0 ? '#4ade80' : '#6cf') + '" stroke-width="' + (i === 0 ? 2 : 1) + '"/><text x="' + p.x + '" y="' + (p.y + 4) + '" font-size="10" fill="#dff" text-anchor="middle">' + esc(st.name.slice(0, 5)) + '</text>'; });
    return h('div', { html: svg + '</svg>' });
  }
  function makeFsm(onBuild) {
    var S = { ns: 4, nin: 1, no: 1, style: 'sop', spec: fsmPreset('det') }, root = h('details', { class: 'brief', 'data-fsm': '1' }), body = h('div');
    function setSpec(spec) { S.spec = spec; S.ns = spec.states.length; S.nin = spec.inputs.length; S.no = spec.outputs.length; draw(); }
    function resize(ns, nin, no) { setSpec(fsmBlank(ns, nin, no, S.spec)); }
    function draw() {
      body.innerHTML = ''; var sp = S.spec, combos = 1 << S.nin;
      function sel(key, val, min, max, fn) { var x = h('select', { 'data-fs': key }); for (var i = min; i <= max; i++) x.appendChild(h('option', { value: i, text: String(i) })); x.value = val; x.onchange = function () { fn(+x.value); }; return h('label', { class: 'row' }, h('span', { text: t('fs_' + (key === 'ns' ? 'states' : key === 'ni' ? 'inputs' : 'outputs')) }), x); }
      body.appendChild(h('div', { class: 'row wrap' }, sel('ns', S.ns, 2, 8, function (v) { resize(v, S.nin, S.no); }), sel('ni', S.nin, 0, 2, function (v) { resize(S.ns, v, S.no); }), sel('no', S.no, 1, 4, function (v) { resize(S.ns, S.nin, v); }),
        [['det', 'fs_p_det'], ['light', 'fs_p_light'], ['tog', 'fs_p_tog'], ['cnt', 'fs_p_cnt']].map(function (x) { return h('button', { class: 'ghost', 'data-fs-preset': x[0], text: t(x[1]), onclick: function () { setSpec(fsmPreset(x[0])); } }); })));
      var tb = h('table', { class: 'sytbl', style: 'direction:ltr' }), hd = h('tr', null, h('th', { text: t('fs_state') }), h('th', { text: t('fs_code') }));
      sp.outputs.forEach(function (o) { hd.appendChild(h('th', { text: o })); });
      for (var x = 0; x < combos; x++) hd.appendChild(h('th', { text: S.nin ? t('fs_when') + ' ' + sp.inputs.map(function (nm, k) { return nm + '=' + ((x >> (S.nin - 1 - k)) & 1); }).join(' ') : '→' }));
      tb.appendChild(hd);
      var nb = Synth.fsmBits(S.ns);
      sp.states.forEach(function (st, i) {
        var nm = h('input', { type: 'text', value: st.name, maxlength: 6, size: 6, 'data-fs-name': i }); nm.oninput = function () { st.name = nm.value.replace(/[^\w]/g, '') || ('S' + i); };
        nm.onchange = function () { draw(); };
        var tr = h('tr', null, h('td', null, nm), h('td', { class: 'm', text: i.toString(2).padStart(nb, '0') }));
        st.out.forEach(function (v, k) { tr.appendChild(h('td', null, h('button', { class: 'ghost sycell', 'data-fs-out': i + ',' + k, text: String(v), onclick: function () { st.out[k] = v ? 0 : 1; draw(); } }))); });
        sp.next[i].forEach(function (nx, xx) {
          var s2 = h('select', { 'data-fs-next': i + ',' + xx }); sp.states.forEach(function (q, j) { s2.appendChild(h('option', { value: j, text: q.name })); }); s2.value = nx; s2.onchange = function () { sp.next[i][xx] = +s2.value; draw(); };
          tr.appendChild(h('td', null, s2));
        }); tb.appendChild(tr);
      });
      body.appendChild(h('div', { style: 'overflow-x:auto' }, tb)); body.appendChild(h('div', { class: 'dim', text: t('fs_out') }));
      body.appendChild(fsmDiagram(sp));
      var b = Synth.buildFsm(sp, S.style);
      if (b.ok) {
        var ex = h('div', { 'data-fs-expr': '1', style: 'direction:ltr;font-family:monospace' });
        b.analysis.forEach(function (a) { ex.appendChild(h('div', { text: a.name + (a.name[0] === 'D' ? '⁺' : '') + ' = ' + a.expr })); });
        body.appendChild(h('div', null, h('b', { text: t('fs_eqs') }), ex));
        body.appendChild(h('div', { class: 'dim', style: 'direction:ltr', 'data-fs-cost': b.cost.transistors, text: b.cost.transistors + ' ' + t('sy_cost') + ' · ' + b.nb + ' DFF · ' + t('fs_reach') }));
        var styleSel = h('select', { 'data-fs-style': '1' }, h('option', { value: 'sop', text: t('sy_sop') }), h('option', { value: 'nand', text: t('sy_nand') })); styleSel.value = S.style; styleSel.onchange = function () { S.style = styleSel.value; draw(); };
        body.appendChild(h('div', { class: 'row wrap' }, h('label', { class: 'row' }, h('span', { text: t('sy_style') }), styleSel), h('button', { class: 'primary', 'data-fs-build': '1', text: t('fs_build'), onclick: function () {
          var v = Synth.verifyFsm(sp, b.circuit); if (!v.ok) { App.toast('internal error: machine does not match'); return; }
          onBuild(b.circuit); root.open = false; App.toast(t('fs_done'));
        } })));
      }
    }
    root.appendChild(h('summary', { 'data-fs-open': '1', style: 'cursor:pointer;font-weight:600', text: t('fs_title') })); root.appendChild(h('p', { class: 'dim', text: t('fs_intro') })); root.appendChild(body); draw();
    return root;
  }
  App.fsmPanel = makeFsm;
  App.synthPanel = make;
})();
