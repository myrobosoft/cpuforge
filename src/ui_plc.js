/* ui_plc.js — PLC tab: ladder logic with a live scan-cycle simulator and industrial missions. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, P = window.Plc;
  App.addStr({
    tab_plc: { en: 'PLC', fa: 'PLC' },
    pl_intro: { en: 'A PLC is the industrial computer that runs factories, elevators and traffic lights. It repeats one scan forever: read inputs → run every rung top to bottom → write outputs. Programs are ladder logic: contacts in series (AND), in parallel (OR), and coils. Here each rung is a text line; the ladder drawing below lights up live as power flows.',
      fa: 'PLC کامپیوتر صنعتی است که کارخانه، آسانسور و چراغ راهنمایی را اداره می‌کند. یک اسکن را بی‌نهایت تکرار می‌کند: خواندن ورودی‌ها ← اجرای همهٔ راگ‌ها از بالا به پایین ← نوشتن خروجی‌ها. برنامه به‌صورت نردبان (ladder) است: کنتاکت‌های سری (AND)، موازی (OR) و کویل. این‌جا هر راگ یک خط متن است و نردبان زیرش هم‌زمان با جریان برق روشن می‌شود.' },
    pl_task: { en: 'Mission', fa: 'مأموریت' }, pl_asm: { en: '⚙ Compile & reset', fa: '⚙ کامپایل و ریست' }, pl_scan: { en: '▸ One scan', fa: '▸ یک اسکن' },
    pl_back: { en: '◂ Back', fa: '◂ عقب' }, pl_play: { en: '▶ Run (10 scans/s)', fa: '▶ اجرا (۱۰ اسکن در ثانیه)' }, pl_pause: { en: '⏸ Pause', fa: '⏸ توقف' },
    pl_judge: { en: '✔ Judge (hidden tests)', fa: '✔ داوری (تست‌های پنهان)' }, pl_err: { en: 'Compile error', fa: 'خطای کامپایل' },
    pl_inputs: { en: 'Inputs (click to flip)', fa: 'ورودی‌ها (برای تغییر کلیک کن)' }, pl_outputs: { en: 'Outputs', fa: 'خروجی‌ها' },
    pl_analog: { en: 'Analog', fa: 'آنالوگ' }, pl_stonly: { en: 'this mission needs Structured Text', fa: 'این مأموریت Structured Text می‌خواهد' },
    pl_lang: { en: 'Language', fa: 'زبان' }, pl_ld: { en: 'Ladder (text)', fa: 'نردبان (متنی)' }, pl_st: { en: 'Structured Text', fa: 'Structured Text (متن ساخت‌یافته)' },
    pl_watch: { en: 'Watch (M bits, timers, counters)', fa: 'پایش (بیت‌های M، تایمرها، شمارنده‌ها)' },
    pl_syntax_st: { en: 'Q0 := (I0 OR Q0) AND NOT I1;  ·  IF c THEN … ELSIF c THEN … ELSE … END_IF;  ·  TON(T0, 30, expr);  CTU(C0, 5, expr, reset);  ·  RISE(x)  ·  XOR  ·  integers: + - * / MOD  = <> < <= > >=  N0–N15, AI0–AI3 (in), AQ0–AQ1 (out, 0–100)  ·  (* comment *)  ·  a variable KEEPS its value until assigned again', fa: 'Q0 := (I0 OR Q0) AND NOT I1;  ·  IF c THEN … ELSIF c THEN … ELSE … END_IF;  ·  TON(T0, 30, expr);  CTU(C0, 5, expr, reset);  ·  RISE(x)  ·  XOR  ·  عدد صحیح: ‏+ - * / MOD  = <> < <= > >=  ‏N0–N15، AI0–AI3 (ورودی)، AQ0–AQ1 (خروجی ۰ تا ۱۰۰)  ·  (* توضیح *)  ·  متغیر تا وقتی دوباره مقدار نگیرد مقدارش را نگه می‌دارد' },
    pl_l6: { en: '6. Ladder and Structured Text run on the same machine. A ladder coil is rewritten every scan; in ST a variable is written only when its statement runs, so Q0 := TRUE inside an IF behaves like SET (it sticks!) and you need an explicit Q0 := FALSE to release it. Timers and counters are called at the top level so they run on every scan. IEC 61131-3 ST is what most real PLCs (Siemens TIA, CODESYS, Rockwell) use for anything that is not simple logic.', fa: '۶. نردبان و Structured Text روی یک ماشین اجرا می‌شوند. کویل نردبان هر اسکن دوباره نوشته می‌شود؛ در ST متغیر فقط وقتی نوشته می‌شود که دستورش اجرا شود، پس Q0 := TRUE داخل IF مثل SET رفتار می‌کند (می‌چسبد!) و برای آزاد کردنش باید صریحاً Q0 := FALSE بنویسی. تایمر و شمارنده در سطح بالا صدا زده می‌شوند تا هر اسکن اجرا شوند. ST استاندارد IEC 61131-3 چیزی است که بیشتر PLCهای واقعی (زیمنس TIA، CODESYS، راک‌ول) برای منطق غیرساده به‌کار می‌برند.' },
    pl_l7: { en: '7. Analog control: real plants rarely have just ON/OFF sensors. AI0 is a number and AQ0 is a number, and your program computes one from the other. An on/off valve swings the level up and down; a valve opening proportional to the error (a P controller) settles smoothly. Look at the steady offset when the demand changes: that is why real controllers add an integral term (I of PID), which you can build with an N register that accumulates the error.', fa: '۷. کنترل آنالوگ: کارخانهٔ واقعی کم‌تر فقط سنسور روشن/خاموش دارد. AI0 یک عدد و AQ0 یک عدد است و برنامهٔ تو یکی را از دیگری حساب می‌کند. شیر روشن/خاموش سطح را بالا و پایین می‌اندازد؛ بازشدن شیر متناسب با خطا (کنترل‌کنندهٔ P) نرم به جای خود می‌نشیند. وقتی مصرف عوض می‌شود به انحراف ماندگار دقت کن: به همین دلیل کنترل‌کننده‌های واقعی جملهٔ انتگرالی (I در PID) اضافه می‌کنند که با یک ثبات N که خطا را جمع می‌کند می‌سازی.' },
    pl_state: { en: 'scan', fa: 'اسکن' }, pl_ladder: { en: 'Ladder diagram (live)', fa: 'نردبان (زنده)' },
    pl_replay: { en: 'Play test', fa: 'پخش تست' }, pl_stop_replay: { en: '■ Manual inputs', fa: '■ ورودی دستی' },
    pl_syntax: { en: 'Q0 = (I0 | Q0) & !I1  ·  & series · | parallel · ! normally-closed · ^ rising edge  ·  SET Q1 = …  RST Q1 = …  ·  TON T0, 30 = …  ·  CTU C0, 5 = … RESET …  ·  // comment  ·  1 scan = 100 ms', fa: 'نمونه: \u2066Q0 = (I0 | Q0) & !I1\u2069\n\u2066&\u2069 سری\n\u2066|\u2069 موازی\n\u2066!\u2069 کنتاکت بسته\n\u2066^\u2069 لبهٔ بالارونده\nنشاندن و پاک‌کردن: \u2066SET Q1 = …   RST Q1 = …\u2069\nتایمر: \u2066TON T0, 30 = …\u2069\nشمارنده: \u2066CTU C0, 5 = … RESET …\u2069\nیادداشت: \u2066//\u2069\nهر اسکن ۱۰۰ میلی‌ثانیه است.' },
    pl_stars: { en: 'Stars: correct · robust (random hidden timelines) · compact (≤ reference rungs + 1)', fa: 'ستاره‌ها: درست · مقاوم (خط‌زمان‌های تصادفی پنهان) · فشرده (حداکثر راگ مرجع + ۱)' },
    pl_rungs: { en: 'rungs', fa: 'راگ' }, pl_par: { en: 'reference', fa: 'مرجع' },
    pl_mism: { en: 'first mismatch at scan', fa: 'اولین اختلاف در اسکن' }, pl_exp: { en: 'expected', fa: 'انتظار' }, pl_got: { en: 'got', fa: 'گرفتی' },
    pl_scen: { en: 'Scenario', fa: 'سناریو' }, pl_plant: { en: 'Simulated machine', fa: 'ماشین شبیه‌سازی‌شده' }, pl_sc_run: { en: '⏵ Start scenario', fa: '⏵ شروع سناریو' }, pl_fail: { en: 'Failed', fa: 'شکست' }, pl_tank: { en: 'water level', fa: 'سطح آب' }, pl_leak: { en: 'LEAK', fa: 'نشتی' },
    pl_learn: { en: 'Ideas to notice', fa: 'نکته‌هایی برای دقت' },
    pl_l1: { en: '1. Scan cycle: a PLC does not "wait"; it re-evaluates every rung each scan. A bit written by a rung is seen by the rungs below it in the same scan and by the rungs above it only in the next scan.', fa: '۱. چرخهٔ اسکن: PLC «منتظر نمی‌ماند»؛ هر اسکن همهٔ راگ‌ها را دوباره حساب می‌کند. بیتی که یک راگ می‌نویسد در همان اسکن برای راگ‌های پایین‌تر و در اسکن بعد برای راگ‌های بالاتر دیده می‌شود.' },
    pl_l2: { en: '2. Seal-in: a contact of the output coil itself in parallel with the start button holds the output on after release — a one-bit memory, built from the same logic gates you learned first.', fa: '۲. خودنگهدار: یک کنتاکت از خود کویل خروجی که موازی با دکمهٔ استارت است، خروجی را بعد از رها کردن روشن نگه می‌دارد — یک حافظهٔ یک‌بیتی ساخته‌شده از همان گیت‌های منطقی اول مسیر.' },
    pl_l3: { en: '3. Double coil: two rungs driving the same output fight each other and the last one wins — a classic bug. Combine them with | or use SET/RST.', fa: '۳. کویل دوبل: دو راگ که یک خروجی را می‌رانند با هم می‌جنگند و آخری برنده است — یک باگ کلاسیک. آن‌ها را با | ترکیب کن یا از SET/RST استفاده کن.' },
    pl_l4: { en: '4. Safety: real machines wire STOP as a normally-closed contact so a cut wire stops the machine. Interlocks (not both directions!) belong in the logic AND in the wiring.', fa: '۴. ایمنی: در ماشین‌های واقعی STOP به‌صورت کنتاکت نرمال‌بسته سیم‌کشی می‌شود تا با قطع سیم ماشین بایستد. قفل‌ها (هرگز دو جهت هم‌زمان!) هم در منطق و هم در سیم‌کشی لازم است.' },
    pl_l5: { en: '5. Real-world names: Siemens/Allen-Bradley write contacts as XIC/XIO/OTE; the IEC 61131-3 standard also has Structured Text. This simulator is simplified (no analog values, no Function Block Diagram).', fa: '۵. نام‌های دنیای واقعی: زیمنس و آلن‌بردلی کنتاکت را XIC/XIO/OTE می‌نویسند؛ استاندارد IEC 61131-3 زبان Structured Text هم دارد. این شبیه‌ساز ساده است (بدون مقدار آنالوگ و بدون FBD).' }
  });
  var S = null, timer = null;
  function sv() { var a = App.save.plc = App.save.plc || {}; a.src = a.src || {}; a.stars = a.stars || {}; if (!a.task) a.task = P.TASKS[0].id; return a; }
  function plang() { return task().stOnly || sv().lang === 'st' ? 'st' : 'ld'; }
  function srcStore() { var a = sv(); if (plang() === 'st') { a.srcSt = a.srcSt || {}; return a.srcSt; } return a.src; }
  function task() { var id = sv().task; return P.TASKS.filter(function (x) { return x.id === id; })[0] || P.TASKS[0]; }
  function stop() { if (timer) { clearInterval(timer); timer = null; } if (S) S.playing = false; }

  function compile() {
    stop(); S.snaps = []; S.err = null; S.m = null; var a = plang() === 'st' ? P.assembleST(S.ta.value) : P.assemble(S.ta.value);
    if (!a.ok) { S.err = a.errors; S.prog = null; return; } S.prog = a; S.m = new P.Machine(a); S.m.scan(S.mask); S.m.reset();
  }
  function inputMask() { if (S.sim) return S.sim.sc.inputs(S.sim.st, S.sim.scans); if (S.tl) return S.tl[Math.min(S.m ? S.m.scans : 0, S.tl.length - 1)]; return S.mask; }
  function scan() {
    var m = S.m; if (!m) return;
    if (S.sim) { if (S.sim.msg || S.sim.scans >= S.sim.sc.len) { stop(); return; } S.snaps.push({ m: m.snapshot(), sim: JSON.parse(JSON.stringify({ st: S.sim.st, scans: S.sim.scans, msg: S.sim.msg, at: S.sim.at })) }); if (S.snaps.length > 1500) S.snaps.shift(); P.simScan(S.sim, m); return; } if (S.tl && m.scans >= S.tl.length) { stop(); return; }
    S.snaps.push(m.snapshot()); if (S.snaps.length > 1500) S.snaps.shift(); m.scan(inputMask());
  }
  function chip(n, m) {
    var v = m.vals[n.id], c;
    switch (n.t) {
      case 'var': return h('span', { class: 'lad-c' + (v ? ' on' : ''), text: '[ ' + n.n + ' ]' });
      case 'const': return h('span', { class: 'lad-c' + (v ? ' on' : ''), text: '[ ' + n.v + ' ]' });
      case 'not': if (n.a.t === 'var') return h('span', { class: 'lad-c' + (v ? ' on' : ''), text: '[/ ' + n.a.n + ' ]' }); return h('span', { class: 'lad-s' }, h('span', { class: 'lad-c' + (v ? ' on' : ''), text: '/' }), chip(n.a, m));
      case 'rise': if (n.a.t === 'var') return h('span', { class: 'lad-c' + (v ? ' on' : ''), text: '[↑ ' + n.a.n + ' ]' }); return h('span', { class: 'lad-s' }, h('span', { class: 'lad-c' + (v ? ' on' : ''), text: '↑' }), chip(n.a, m));
      case 'and': c = h('span', { class: 'lad-s' }); n.c.forEach(function (x, i) { if (i) c.appendChild(h('span', { class: 'dim', text: '─' })); c.appendChild(chip(x, m)); }); return c;
      default: c = h('span', { class: 'lad-p' }); n.c.forEach(function (x) { c.appendChild(chip(x, m)); }); return c;
    }
  }
  function ladder() {
    var box = h('div', { class: 'ladder', 'data-pl-ladder': '1' }); if (!S.prog) return box; var m = S.m;
    if (S.prog.lang === 'st') {
      var ran = {}; (m.exec || []).forEach(function (l) { ran[l] = 1; });
      S.prog.lines.forEach(function (ln, i) { if (/^\s*$/.test(ln)) return; box.appendChild(h('div', { class: 'rung' + (ran[i + 1] ? ' live' : ''), 'data-pl-stline': (i + 1) + ':' + (ran[i + 1] ? 1 : 0), style: 'unicode-bidi:plaintext;text-align:left;direction:ltr;white-space:pre' }, h('span', { class: 'no', text: String(i + 1) }), h('span', { text: ln }))); });
      var w = [], j; for (j = 0; j < 32; j++) if (m.M[j]) w.push('M' + j); for (j = 0; j < 8; j++) { if (m.tacc[j] || m.tdone[j]) w.push('T' + j + '=' + m.tacc[j]); if (m.cacc[j] || m.cdone[j]) w.push('C' + j + '=' + m.cacc[j]); }
      box.appendChild(h('div', { class: 'dim', 'data-pl-watch': w.join(' '), style: 'unicode-bidi:plaintext;text-align:start', text: t('pl_watch') + ': ' + (w.join('  ') || '—') }));
      return box;
    }
    S.prog.rungs.forEach(function (rg, i) {
      var on = m.rv[i] ? 1 : 0, tail;
      if (rg.kind === 'ton') tail = h('span', { class: 'lad-coil' + (m.tdone[rg.idx] ? ' on' : ''), text: 'TON T' + rg.idx + '  ' + m.tacc[rg.idx] + '/' + rg.preset });
      else if (rg.kind === 'ctu') tail = h('span', { class: 'lad-coil' + (m.cdone[rg.idx] ? ' on' : ''), text: 'CTU C' + rg.idx + '  ' + m.cacc[rg.idx] + '/' + rg.preset + (rg.reset ? '  ⟲' : '') });
      else tail = h('span', { class: 'lad-coil' + (m[rg.tgt.k][rg.tgt.i] ? ' on' : ''), text: '( ' + (rg.kind === 'set' ? 'S ' : rg.kind === 'rst' ? 'R ' : '') + rg.tgt.n + ' )' });
      var row = h('div', { class: 'rung' + (on ? ' live' : ''), 'data-pl-rung': i + ':' + on }, h('span', { class: 'no', text: String(i + 1) }), chip(rg.expr, m), h('span', { class: 'dim', text: '─' }), tail);
      if (rg.reset) row.appendChild(h('span', { class: 'dim', text: ' RESET ' })), row.appendChild(chip(rg.reset, m));
      box.appendChild(row);
    });
    return box;
  }
  function io() {
    var tk = task(), box = h('div'), m = S.m, mask = m ? ((S.tl || S.sim) ? (m.scans ? m.I.reduce(function (a, b, i) { return a | (b << i); }, 0) : 0) : S.mask) : S.mask;
    box.appendChild(h('h4', { text: t('pl_inputs') }));
    var ins = h('div', { class: 'plio' });
    tk.io.inn.forEach(function (lab, i) {
      ins.appendChild(h('button', { class: ((mask >> i) & 1) ? 'on' : '', 'data-pl-in': i, disabled: !!(S.tl || S.sim), text: lab + ' · ' + ((mask >> i) & 1), onclick: function () { S.mask ^= 1 << i; refresh(); } }));
    });
    box.appendChild(ins);
    if (tk.io.analog) {
      var an = h('div', { class: 'dim', 'data-pl-analog': m ? m.AI[0] + ':' + m.AQ[0] : '0:0', style: 'unicode-bidi:plaintext;text-align:start' }, t('pl_analog') + ': AI0 = ' + (m ? m.AI[0] : 0) + '   ·   AQ0 = ' + (m ? m.AQ[0] : 0) + ' %');
      box.appendChild(an); box.appendChild(h('div', { style: 'direction:ltr;height:10px;border:1px solid #7b8da6;border-radius:4px;overflow:hidden;max-width:220px' }, h('div', { style: 'height:100%;background:#1d6fa5;width:' + (m ? m.AQ[0] : 0) + '%' })));
    }
    box.appendChild(h('h4', { text: t('pl_outputs') }));
    var outs = h('div', { class: 'plio plout' });
    tk.io.out.forEach(function (lab, i) {
      var on = !!(m && m.Q[i]), el = h('span', { class: 'lamp' + (on ? ' on' : ''), 'data-pl-q': i + ':' + (on ? 1 : 0) });
      el.innerHTML = window.Art.device(lab, on); el.appendChild(document.createTextNode(lab)); outs.appendChild(el); });
    box.appendChild(outs);
    box.appendChild(h('div', { class: 'dim', 'data-pl-scans': m ? m.scans : 0, style: 'direction:ltr;text-align:left', text: t('pl_state') + ': ' + (m ? m.scans : 0) + '  (' + ((m ? m.scans : 0) / 10).toFixed(1) + ' s)' }));
    return box;
  }
  function plantView() {
    var box = h('div', { 'data-pl-plant': '1' }); if (!S.sim) return box; var v = S.sim.sc.view(S.sim.st);
    box.appendChild(h('h4', { text: t('pl_plant') + ' — ' + S.sim.sc.name[App.lang] }));
    if (v.kind === 'tank') {
      box.appendChild(h('div', { style: 'direction:ltr;position:relative;height:150px;width:90px;border:2px solid #7b8da6;border-radius:0 0 8px 8px;background:#0b1017;overflow:hidden', 'data-pl-level': Math.round(v.level) },
        h('div', { style: 'position:absolute;bottom:0;left:0;right:0;background:' + (v.leak ? '#b45309' : '#1d6fa5') + ';height:' + v.level * 1.5 + 'px' }),
        h('div', { style: 'position:absolute;bottom:30px;left:0;right:0;border-top:1px dashed #7ee787' }), h('div', { style: 'position:absolute;bottom:120px;left:0;right:0;border-top:1px dashed #ff6b6b' })));
      box.appendChild(h('div', { class: 'dim', style: 'direction:ltr;text-align:left', text: t('pl_tank') + ': ' + v.level.toFixed(0) + (v.leak ? '   💧 ' + t('pl_leak') : '') + (v.setpoint != null && S.m ? '   ·   AQ0 ' + S.m.AQ[0] + ' %' : '') }));
    } else {
      var shaft = h('div', { style: 'direction:ltr;position:relative;height:150px;width:90px;border:2px solid #7b8da6;border-radius:6px;background:#0b1017', 'data-pl-pos': v.pos });
      [0, 1, 2].forEach(function (f) { shaft.appendChild(h('div', { style: 'position:absolute;left:0;right:0;bottom:' + (f * 60 + 10) + 'px;border-top:1px dashed #3a4a5c;font-size:.7rem;color:#7b8da6', text: 'F' + f })); });
      shaft.appendChild(h('div', { style: 'position:absolute;left:28px;width:34px;height:26px;background:#f0b429;border-radius:4px;bottom:' + (v.pos * 6 + 10) + 'px' }));
      box.appendChild(shaft);
    }
    if (S.sim.msg) box.appendChild(h('div', { class: 'msg bad', 'data-pl-fail': '1', text: t('pl_fail') + ' (' + S.sim.at + '): ' + S.sim.msg }));
    return box;
  }
  function judgeView() {
    var r = S.res, box = h('div'); if (!r) return box;
    if (r.stage !== 'run') { box.appendChild(App.errBox(r.errors, { title: t('pl_err'), editor: S.ta, attrs: { 'data-pl-jerr': '1' } })); return box; }
    r.tests.forEach(function (x) {
      if (r.plant) { box.appendChild(h('div', { class: x.verdict === 'AC' ? 'good-t' : 'bad-t', style: 'text-align:start', text: '#' + x.n + ' ' + x.name[App.lang] + ' — ' + (x.verdict === 'AC' ? 'AC' : x.msg + ' (' + x.scan + ')') })); return; }
      box.appendChild(h('div', { class: x.verdict === 'AC' ? 'good-t' : 'bad-t', style: 'direction:ltr;text-align:left', text: '#' + x.n + ' ' + x.verdict + (x.verdict === 'AC' ? '' : ' — ' + t('pl_mism') + ' ' + x.scan + ': ' + t('pl_exp') + ' Q=' + P.bits(x.exp, tkOut()) + ', ' + t('pl_got') + ' Q=' + P.bits(x.got, tkOut())) }));
    });
    box.appendChild(h('div', { class: 'msg ' + (r.ok ? 'ok' : 'bad'), 'data-pl-stars': r.stars.map(function (s) { return s ? 1 : 0; }).join(''), style: 'direction:ltr;text-align:left', text: (r.stars[0] ? '★' : '☆') + (r.stars[1] ? '★' : '☆') + (r.stars[2] ? '★' : '☆') + '   ' + r.rungs + ' ' + t('pl_rungs') + ' / ' + t('pl_par') + ' ' + r.par }));
    box.appendChild(h('div', { class: 'dim', text: t('pl_stars') }));
    return box;
  }
  function tkOut() { return task().io.out.length; }
  function refresh() {
    S.errBox.innerHTML = ''; if (S.err) S.errBox.appendChild(App.errBox(S.err, { title: t('pl_err'), editor: S.ta, attrs: { 'data-pl-err': '1' } }));
    S.ioBox.innerHTML = ''; S.ioBox.appendChild(io()); S.plBox.innerHTML = ''; S.plBox.appendChild(plantView()); S.ladBox.innerHTML = ''; var lad = ladder(); if (lad.childNodes.length) S.ladBox.appendChild(h('h4', { text: t('pl_ladder') })); S.ladBox.appendChild(lad);
    S.jbox.innerHTML = ''; S.jbox.appendChild(judgeView());
    S.btnBack.disabled = !S.snaps.length; S.btnPlay.textContent = S.playing ? t('pl_pause') : t('pl_play');
  }
  function mount(main) {
    stop(); var a = sv(), tk = task(); S = { m: null, prog: null, snaps: [], err: null, res: null, mask: 0, tl: null, sim: null, playing: false };
    main.appendChild(App.intro(t('pl_intro')));
    var selT = h('select', { 'data-pl-task': '1', onchange: function (e) { a.task = e.target.value; App.persist(); App.setTab('plc'); } }, P.TASKS.map(function (x) { return h('option', { value: x.id, selected: x.id === a.task, title: t('lv_tip'), text: (x.optional ? '✦ ' : '') + x.id + ' · ' + x.title[App.lang] + ' ' + App.dots('PL' + x.id.slice(1)) }); }));
    S.ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-pl-code': '1', 'data-kind': plang() === 'st' ? 'st' : 'il', spellcheck: 'false', rows: 14 }); S.ta.value = srcStore()[tk.id] != null ? srcStore()[tk.id] : (plang() === 'st' ? '(* ' : '// ') + tk.io.inn.join(', ') + '  →  ' + tk.io.out.join(', ') + (plang() === 'st' ? ' *)' : '') + '\n';
    S.ta.addEventListener('input', function () { srcStore()[tk.id] = S.ta.value; App.persist(); });
    S.errBox = h('div'); S.plBox = h('div'); S.ioBox = h('div', { class: 'plioBox' }); S.ladBox = h('div'); S.jbox = App.live(h('div'));
    S.btnBack = h('button', { 'data-pl-back': '1', text: t('pl_back'), onclick: function () { stop(); if (S.snaps.length && S.m) { var sn = S.snaps.pop(); if (S.sim) { S.m.restore(sn.m); S.sim.st = sn.sim.st; S.sim.scans = sn.sim.scans; S.sim.msg = sn.sim.msg; S.sim.at = sn.sim.at; } else S.m.restore(sn); } refresh(); } });
    S.btnPlay = h('button', { 'data-pl-play': '1', onclick: function () { if (S.playing) { stop(); refresh(); return; } if (!S.m) compile(); if (!S.m) { refresh(); return; } S.playing = true; timer = setInterval(function () { if (!S.ioBox.isConnected) { stop(); return; } scan(); refresh(); }, 100); refresh(); } });
    var bScan = h('button', { 'data-pl-scan': '1', text: t('pl_scan'), onclick: function () { stop(); if (!S.m) compile(); scan(); refresh(); } });
    var bAsm = h('button', { class: 'primary', 'data-pl-asm': '1', text: t('pl_asm'), onclick: function () { S.tl = null; S.sim = null; S.mask = 0; compile(); refresh(); } });
    var bJ = h('button', { class: 'primary', 'data-pl-judge': '1', text: t('pl_judge'), onclick: function () {
      S.res = P.judge(task(), S.ta.value, plang());
      if (S.res.stage === 'run') { var n = S.res.stars.filter(Boolean).length, old = a.stars[tk.id] || 0; if (n > old) a.stars[tk.id] = n; App.persist(); App.won(n, old); }
      refresh(); } });
    var selR = h('select', { 'aria-label': App.t('a11y_test'), 'data-pl-testsel': '1' }, (tk.plant ? tk.plant : tk.tests).map(function (x, i) { return h('option', { value: i, text: (tk.plant ? t('pl_scen') + ' #' + (i + 1) + ' · ' + x.name[App.lang] : t('pl_replay') + ' #' + (i + 1)) }); }));
    var bRep = h('button', { 'data-pl-replay': '1', text: '⏵ ' + t(tk.plant ? 'pl_sc_run' : 'pl_replay'), onclick: function () { compile(); if (!S.m) { refresh(); return; } if (tk.plant) { S.sim = P.newSim(tk.plant[+selR.value]); S.tl = null; } else { S.tl = tk.tests[+selR.value]; S.sim = null; } S.mask = 0; refresh(); } });
    var bMan = h('button', { class: 'ghost', text: t('pl_stop_replay'), onclick: function () { stop(); S.tl = null; S.sim = null; compile(); refresh(); } });
    var selL = h('select', { 'data-pl-lang': '1', disabled: !!tk.stOnly, title: tk.stOnly ? t('pl_stonly') : '', onchange: function (e) { a.lang = e.target.value; App.persist(); App.setTab('plc'); } }, h('option', { value: 'ld', selected: plang() === 'ld', text: t('pl_ld') }), h('option', { value: 'st', selected: plang() === 'st', text: t('pl_st') }));
    var total = P.TASKS.reduce(function (s, x) { return s + (a.stars[x.id] || 0); }, 0);
    var left = h('div', { class: 'panel' }, h('div', { class: 'row wrap' }, h('label', null, t('pl_task') + ' ', selT), h('label', null, t('pl_lang') + ' ', selL), h('span', { class: 'dim', 'data-pl-total': total, style: 'direction:ltr', text: '★ ' + total + ' / ' + P.TASKS.length * 3 })),
      h('p', { text: tk.brief[App.lang] }), S.ta,
      h('div', { class: 'row wrap' }, bAsm, bJ, (plang() === 'st' ? tk.stRef : tk.ref) ? App.solButton('pl', function () { S.ta.value = plang() === 'st' ? tk.stRef : tk.ref; S.ta.dispatchEvent(new Event('input')); }) : null), S.errBox, h('p', { class: 'dim', dir: 'auto', 'data-help-lines': '1', text: t(plang() === 'st' ? 'pl_syntax_st' : 'pl_syntax') }), S.jbox);
    var right = h('div', { class: 'panel plsim' }, h('div', { class: 'row wrap' }, bScan, S.btnBack, S.btnPlay), h('div', { class: 'row wrap' }, selR, bRep, bMan), S.plBox, S.ioBox, S.ladBox);
    main.appendChild(h('div', { class: 'argrid c8grid' }, left, right));
    var learn = h('div', { class: 'panel' }, h('h3', { text: '💡 ' + t('pl_learn') })); ['pl_l1', 'pl_l2', 'pl_l3', 'pl_l4', 'pl_l5', 'pl_l6', 'pl_l7'].forEach(function (k) { learn.appendChild(h('p', { text: t(k) })); });
    main.appendChild(learn); compile(); refresh();
  }
  App.plcLab = { mount: mount };
})();
