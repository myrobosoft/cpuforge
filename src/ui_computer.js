/* ui_computer.js — "My computer" tab (R4.6): buy parts around your CPU with a budget; the scorecard measures fps, power and price. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, Cm = window.Computer, CPU = window.CPU, V = window.Vm8;
  App.addStr({
    tab_computer: { en: 'My Computer', fa: 'کامپیوتر من' },
    cm_intro: { en: 'Everything you built comes together here. Your CPU (from the CPU lab) is the heart; around it you buy memory, a display, a speaker and a power supply with a limited budget. The scorecard does not guess: the game ROM really runs through your interpreter on your CPU, counting cycles and memory accesses per frame. Slow memory adds wait states, a CPU-driven display steals cycles, a lower clock saves power but costs frames. Can you pass the scenario cheaply?', fa: 'هرچه ساخته‌ای این‌جا کنار هم می‌آید. CPU تو (از آزمایشگاه CPU) قلب است؛ دورش با بودجهٔ محدود حافظه، نمایشگر، بلندگو و منبع توان می‌خری. کارت امتیاز حدس نمی‌زند: ROM بازی واقعاً با مفسر تو روی CPU تو اجرا می‌شود و چرخه و دسترسی حافظه در هر فریم شمرده می‌شود. حافظهٔ کند حالت انتظار اضافه می‌کند، نمایشگری که CPU می‌راند چرخه می‌دزدد و کلاک پایین‌تر توان را کم می‌کند ولی فریم هم کم می‌شود. می‌توانی ارزان قبول شوی؟' },
    cm_task: { en: 'Scenario', fa: 'سناریو' }, cm_cpu: { en: 'Your CPU', fa: 'CPU تو' }, cm_parts: { en: 'Parts', fa: 'قطعه‌ها' },
    cm_mem: { en: 'Memory', fa: 'حافظه' }, cm_disp: { en: 'Display', fa: 'نمایشگر' }, cm_spk: { en: 'Speaker', fa: 'بلندگو' }, cm_psu: { en: 'Power supply', fa: 'منبع توان' }, cm_clk: { en: 'Clock', fa: 'کلاک' }, cm_soft: { en: 'Software', fa: 'نرم‌افزار' },
    cm_card: { en: 'Scorecard', fa: 'کارت امتیاز' }, cm_req: { en: 'Requirements', fa: 'الزام‌ها' },
    cm_fps: { en: 'frame rate {v} fps (needs ≥ {l})', fa: 'نرخ فریم {v} (حداقل {l}) فریم در ثانیه' },
    cm_psu_c: { en: 'power {v} mW within the supply ({l} mW)', fa: 'توان {v} میلی‌وات در حد منبع ({l} میلی‌وات)' },
    cm_pow_c: { en: 'power {v} mW within the scenario limit ({l} mW)', fa: 'توان {v} میلی‌وات در حد سناریو ({l} میلی‌وات)' },
    cm_snd_c: { en: 'a speaker is fitted', fa: 'بلندگو نصب شده' },
    cm_bud_c: { en: 'price {v} within the budget ({l})', fa: 'قیمت {v} در حد بودجه ({l})' },
    cm_soft_c: { en: 'the game runs correctly through the interpreter', fa: 'بازی با مفسر درست اجرا می‌شود' },
    cm_why_asm: { en: 'your interpreter does not assemble on your CPU (see the Console tab)', fa: 'مفسر تو روی CPU تو اسمبل نمی‌شود (تب کنسول را ببین)' },
    cm_why_isa: { en: 'your CPU design is invalid', fa: 'طراحی CPU نامعتبر است' },
    cm_why_wrong: { en: 'the output differs from the reference — judge your interpreter in the Console tab', fa: 'خروجی با مرجع فرق دارد — مفسرت را در تب کنسول داوری کن' },
    cm_why_run: { en: 'the interpreter crashed', fa: 'مفسر خراب شد' }, cm_why_frames: { en: 'no frame came out in time', fa: 'در زمان مجاز فریمی تولید نشد' },
    cm_price: { en: 'Price', fa: 'قیمت' }, cm_power: { en: 'Power', fa: 'توان' }, cm_cycles: { en: 'Cycles per frame', fa: 'چرخه در هر فریم' },
    cm_p_cpu: { en: 'CPU (gates, without RAM)', fa: 'CPU (گیت‌ها، بدون RAM)' },
    cm_b_interp: { en: 'interpreter', fa: 'مفسر' }, cm_b_ws: { en: 'memory wait states', fa: 'حالت انتظار حافظه' }, cm_b_drive: { en: 'display driving', fa: 'راندن نمایشگر' }, cm_b_ref: { en: 'DRAM refresh', fa: 'تازه‌سازی DRAM' },
    cm_clk_hz: { en: 'clock {k} kHz · {a} memory accesses per frame', fa: 'کلاک {k} کیلوهرتز · {a} دسترسی حافظه در هر فریم' },
    cm_stars: { en: 'Stars: ① all requirements met · ② …with your own interpreter (no licensed firmware) · ③ …and within the gold price', fa: 'ستاره‌ها: ① همهٔ الزام‌ها · ② …با مفسر خودت (بدون میان‌افزار مجوزی) · ③ …و در قیمت طلایی' },
    cm_gold: { en: 'gold price', fa: 'قیمت طلایی' }, cm_budget: { en: 'budget', fa: 'بودجه' }, cm_limit: { en: 'power limit', fa: 'سقف توان' }, cm_target: { en: 'min frame rate', fa: 'حداقل نرخ فریم' },
    cm_hint: { en: '💡 Show a build that works (spoiler)', fa: '💡 یک ساخت قابل قبول را نشان بده (لو دادن)' }, cm_hint_t: { en: 'A passing build for the reference interpreter on your CPU:', fa: 'یک ساخت قبول‌شده برای مفسر مرجع روی CPU تو:' }, cm_nohint: { en: 'No combination of parts passes with this CPU — try a faster or cheaper CPU design.', fa: 'با این CPU هیچ ترکیبی قبول نمی‌شود — CPU سریع‌تر یا ارزان‌تر طراحی کن.' },
    cm_best: { en: 'best', fa: 'بهترین' }, cm_none: { en: '— (not simulated)', fa: '— (شبیه‌سازی نشد)' },
    cm_learn: { en: 'Ideas to notice', fa: 'نکته‌هایی برای دقت' },
    cm_l1: { en: '1. Every part trades price, speed and power. RAM built from your own gates is fastest but the most expensive; a DRAM chip is cheap but each access waits three extra cycles and the chip needs refresh.', fa: '۱. هر قطعه قیمت، سرعت و توان را معامله می‌کند. RAM ساخته‌شده از گیت‌های خودت سریع‌ترین ولی گران‌ترین است؛ تراشهٔ DRAM ارزان است ولی هر دسترسی سه چرخهٔ اضافه صبر می‌کند و تازه‌سازی هم می‌خواهد.' },
    cm_l2: { en: '2. Software is a part too: a tighter interpreter means fewer cycles per frame, so you can use slower, cheaper memory or a lower clock. That is why real products optimise code before buying a faster chip.', fa: '۲. نرم‌افزار هم یک قطعه است: مفسر فشرده‌تر یعنی چرخهٔ کمتر در هر فریم، پس می‌توانی حافظهٔ کندتر و ارزان‌تر یا کلاک پایین‌تر بگیری. برای همین محصول‌های واقعی پیش از خرید تراشهٔ سریع‌تر، کد را بهینه می‌کنند.' },
    cm_l3: { en: '3. Power matters as much as speed: dynamic power grows with the clock, so the same chip that eats a coin cell at full speed runs happily at a quarter of it. Battery devices spend most of their life asleep or slow.', fa: '۳. توان به اندازهٔ سرعت مهم است: توان پویا با کلاک بالا می‌رود، پس همان تراشه‌ای که در سرعت کامل باتری سکه‌ای را می‌خورد با یک‌چهارم سرعت راحت کار می‌کند. دستگاه‌های باتری‌دار بیشتر عمرشان را خواب یا کند می‌گذرانند.' },
    cm_l4: { en: '4. The numbers are a model (a toy clock of kHz instead of MHz, simple power and price formulas), but the trade-offs are the real ones every hardware team faces: bill of materials vs performance vs battery life.', fa: '۴. عددها یک مدل‌اند (ساعت اسباب‌بازی کیلوهرتزی به‌جای مگاهرتز، فرمول‌های ساده برای توان و قیمت) ولی بده‌بستان‌ها همان‌هایی است که هر تیم سخت‌افزار با آن روبه‌روست: هزینهٔ قطعات در برابر کارایی در برابر عمر باتری.' }
  });
  var S = null;
  function sv() { var a = App.save.comp = App.save.comp || {}; a.sel = a.sel || {}; a.stars = a.stars || {}; if (!a.task) a.task = Cm.SCENARIOS[0].id; return a; }
  function scn() { var id = sv().task; return Cm.SCENARIOS.filter(function (x) { return x.id === id; })[0] || Cm.SCENARIOS[0]; }
  function cfg() { return App.save.cfg ? App.save.cfg : CPU.PRESETS.classic8; }
  function interp() { return App.save.con && App.save.con.interp != null ? App.save.con.interp : ''; }
  function sel() { var a = sv(); return Object.assign({}, Cm.DEFAULT, a.sel[a.task] || {}); }
  function fill(s, p) { Object.keys(p || {}).forEach(function (k) { s = s.split('{' + k + '}').join(String(p[k])); }); return s; }
  function f1(x) { return (Math.round(x * 10) / 10).toString(); }
  function partName(kind, id) { return Cm.part(kind, id).name[App.lang]; }

  function checkText(q, r) {
    if (q.id === 'soft') return q.pass ? t('cm_soft_c') : t('cm_soft_c') + ' — ' + t('cm_why_' + (q.why || 'wrong'));
    if (q.id === 'fps') return r.fps == null ? t('cm_fps').replace('{v}', '—').replace('{l}', q.limit) : fill(t('cm_fps'), { v: f1(r.fps), l: q.limit });
    if (q.id === 'psu') return fill(t('cm_psu_c'), { v: f1(q.value), l: q.limit });
    if (q.id === 'power') return fill(t('cm_pow_c'), { v: f1(q.value), l: q.limit });
    if (q.id === 'sound') return t('cm_snd_c');
    return fill(t('cm_bud_c'), { v: q.value, l: q.limit });
  }
  function card() {
    var s = scn(), r = S.r, box = h('div', { 'data-cm-card': r.ok ? 1 : 0 });
    r.checks.forEach(function (q) {
      if (q.id === 'power' && s.powerLimit == null) return; if (q.id === 'sound' && !s.needSound) return;
      box.appendChild(h('div', { class: q.pass ? 'good-t' : 'bad-t', 'data-cm-check': q.id + ':' + (q.pass ? 1 : 0), style: 'text-align:start', text: (q.pass ? '✓ ' : '✗ ') + checkText(q, r) }));
    });
    box.appendChild(h('div', { class: 'msg ' + (r.ok ? 'ok' : 'bad'), 'data-cm-stars': r.stars.map(function (x) { return x ? 1 : 0; }).join(''), style: 'unicode-bidi:plaintext', text: (r.stars[0] ? '★' : '☆') + (r.stars[1] ? '★' : '☆') + (r.stars[2] ? '★' : '☆') + '   ' + t('cm_price') + ' ' + r.price.total + ' / ' + t('cm_budget') + ' ' + s.budget + ' · ' + t('cm_gold') + ' ' + s.gold }));
    box.appendChild(h('div', { class: 'dim', text: t('cm_stars') })); return box;
  }
  function breakdown() {
    var r = S.r, m = r.meas, box = h('div');
    box.appendChild(h('div', { class: 'dim', style: 'unicode-bidi:plaintext', 'data-cm-price': r.price.total, text: t('cm_price') + ': CPU ' + r.price.cpu + ' + ' + t('cm_mem') + ' ' + r.price.mem + ' + ' + t('cm_disp') + ' ' + r.price.display + ' + ' + t('cm_spk') + ' ' + r.price.speaker + ' + ' + t('cm_psu') + ' ' + r.price.psu + ' + ' + t('cm_soft') + ' ' + r.price.soft + ' = ' + r.price.total }));
    box.appendChild(h('div', { class: 'dim', style: 'unicode-bidi:plaintext', 'data-cm-power': f1(r.power.total), text: t('cm_power') + ': CPU ' + f1(r.power.cpu) + ' + ' + t('cm_mem') + ' ' + f1(r.power.mem) + ' + ' + t('cm_disp') + ' ' + f1(r.power.display) + ' + ' + t('cm_spk') + ' ' + f1(r.power.speaker) + ' = ' + f1(r.power.total) + ' mW' }));
    if (m.ok) {
      var se = sel(), mem = Cm.part('mem', se.mem), disp = Cm.part('display', se.display), ws = m.accPerFrame * mem.ws, drive = disp.drive, ref = (m.cpf + ws + drive) * mem.refresh;
      box.appendChild(h('div', { class: 'dim', style: 'unicode-bidi:plaintext', 'data-cm-cycles': Math.round(r.effCycles), text: t('cm_cycles') + ': ' + t('cm_b_interp') + ' ' + Math.round(m.cpf) + ' + ' + t('cm_b_ws') + ' ' + Math.round(ws) + ' + ' + t('cm_b_drive') + ' ' + drive + ' + ' + t('cm_b_ref') + ' ' + Math.round(ref) + ' = ' + Math.round(r.effCycles) }));
      box.appendChild(h('div', { class: 'dim', style: 'unicode-bidi:plaintext', text: fill(t('cm_clk_hz'), { k: f1(r.mhz * 1e6 / Cm.SCALE * (+se.clock) / 100 / 1000), a: Math.round(m.accPerFrame) }) }));
    }
    return box;
  }
  function recompute() {
    var s = scn(), a = sv(); S.r = Cm.evaluate(s, cfg(), sel(), interp());
    var n = S.r.stars.filter(Boolean).length; if (n > (a.stars[s.id] || 0)) { App.won(n, a.stars[s.id] || 0, true); a.stars[s.id] = n; App.persist(); }
    var q = sel(); S.artBox.innerHTML = window.Art.board({ sel: q, ok: S.r.ok, names: { display: q.display === 'epaper' ? 'e-paper' : 'LED 16×16' } });
    S.cardBox.innerHTML = ''; S.cardBox.appendChild(card()); S.brk.innerHTML = ''; S.brk.appendChild(breakdown());
    var tot = Cm.SCENARIOS.reduce(function (q, x) { return q + (a.stars[x.id] || 0); }, 0); S.totalEl.setAttribute('data-cm-total', tot); S.totalEl.textContent = '★ ' + tot + ' / ' + Cm.SCENARIOS.length * 3;
  }
  function picker(kind, label, key, optsFn) {
    var a = sv(), cur = sel()[key];
    return h('label', null, label + ' ', h('select', { 'data-cm-sel': key, onchange: function (e) { a.sel[a.task] = Object.assign({}, a.sel[a.task] || {}); a.sel[a.task][key] = key === 'clock' ? +e.target.value : e.target.value; App.persist(); recompute(); } }, optsFn().map(function (o) { return h('option', { value: o.v, selected: String(o.v) === String(cur), text: o.t }); })));
  }
  function mount(main) {
    var a = sv(), s = scn(), c = CPU.normalize(cfg()), k = CPU.cost(c);
    S = { r: null };
    main.appendChild(h('div', { class: 'msg', text: t('cm_intro') }));
    var selT = h('select', { 'data-cm-task': '1', onchange: function (e) { a.task = e.target.value; App.persist(); App.setTab('computer'); } }, Cm.SCENARIOS.map(function (x) { return h('option', { value: x.id, selected: x.id === a.task, text: x.id + ' · ' + x.title[App.lang] + (a.stars[x.id] ? '  ' + '★'.repeat(a.stars[x.id]) : '') }); }));
    S.totalEl = h('span', { class: 'dim', 'data-cm-total': 0, style: 'direction:ltr' });
    var req = t('cm_target') + ' ' + s.fps + ' fps · ' + t('cm_budget') + ' ' + s.budget + ' · ' + t('cm_gold') + ' ' + s.gold + (s.powerLimit != null ? ' · ' + t('cm_limit') + ' ' + s.powerLimit + ' mW' : '') + (s.needSound ? ' · 🔊' : '') + ' · ROM: ' + s.rom;
    main.appendChild(h('div', { class: 'panel' }, h('div', { class: 'row wrap' }, h('label', null, t('cm_task') + ' ', selT), S.totalEl), h('p', { text: s.brief[App.lang] }), h('p', { class: 'dim', style: 'unicode-bidi:plaintext', text: req }),
      h('div', { class: 'dim', style: 'unicode-bidi:plaintext', text: t('cm_cpu') + ': ' + c.name + ' · ' + c.bits + '-bit · ' + k.gates + ' gates · ' + f1(k.mhz) + ' MHz → ' + f1(k.mhz) + ' kHz (toy clock) · ' + f1(k.powerMw) + ' mW' })));
    var pickers = h('div', { class: 'row wrap' },
      picker('mem', t('cm_mem'), 'mem', function () { return Cm.PARTS.mem.map(function (o) { return { v: o.id, t: o.name[App.lang] }; }); }),
      picker('display', t('cm_disp'), 'display', function () { return Cm.PARTS.display.map(function (o) { return { v: o.id, t: o.name[App.lang] }; }); }),
      picker('speaker', t('cm_spk'), 'speaker', function () { return Cm.PARTS.speaker.map(function (o) { return { v: o.id, t: o.name[App.lang] }; }); }),
      picker('psu', t('cm_psu'), 'psu', function () { return Cm.PARTS.psu.map(function (o) { return { v: o.id, t: o.name[App.lang] }; }); }),
      picker('clock', t('cm_clk'), 'clock', function () { return Cm.PARTS.clock.map(function (v) { return { v: v, t: v + ' %' }; }); }),
      picker('soft', t('cm_soft'), 'soft', function () { return Cm.PARTS.soft.map(function (o) { return { v: o.id, t: o.name[App.lang] }; }); }));
    S.cardBox = h('div'); S.brk = h('div'); S.hintBox = h('div');
    var bHint = h('button', { class: 'ghost', 'data-cm-hint': '1', text: t('cm_hint'), onclick: function () {
      var b = Cm.cheapest(scn(), cfg(), V.REF_INTERP, true); S.hintBox.innerHTML = '';
      if (!b) { S.hintBox.appendChild(h('div', { class: 'msg bad', text: t('cm_nohint') })); return; }
      var q = b.sel; S.hintBox.appendChild(h('div', { class: 'msg', 'data-cm-hinttext': '1', text: t('cm_hint_t') + ' ' + [partName('mem', q.mem), partName('display', q.display), partName('speaker', q.speaker), partName('psu', q.psu), q.clock + ' %', partName('soft', q.soft)].join(' · ') + ' — ' + t('cm_price') + ' ' + b.price.total })); } });
    S.artBox = h('div', { class: 'artbox' });
    main.appendChild(h('div', { class: 'panel' }, h('h3', { text: t('cm_parts') }), pickers, S.artBox));
    main.appendChild(h('div', { class: 'panel' }, h('h3', { text: t('cm_card') }), S.cardBox, S.brk, bHint, S.hintBox));
    var learn = h('div', { class: 'panel' }, h('h3', { text: '💡 ' + t('cm_learn') })); ['cm_l1', 'cm_l2', 'cm_l3', 'cm_l4'].forEach(function (q) { learn.appendChild(h('p', { text: t(q) })); }); main.appendChild(learn);
    recompute();
  }
  App.computerLab = { mount: mount };
})();
