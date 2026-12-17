/* ui_alu.js — R4.3: "use my gate-level circuit as my CPU's ALU" (panel in the Logic lab) + registration of the saved ALU with the CPU engine. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, Alu = window.Alu, CPU = window.CPU, Logic = window.Logic;
  App.addStr({
    al_title: { en: '🔌 Use as my CPU ALU', fa: '🔌 به‌عنوان ALU پردازنده‌ام' },
    al_intro: { en: 'Checks the circuit on the board against the 4-bit ALU spec (inputs A3..A0 B3..B0 OP2..OP0, outputs C Y3..Y0, all 2048 rows). If it passes it is saved and a 4-bit CPU can use it: the CPU then pays your real transistors and its clock follows your longest gate path.', fa: 'مدار روی صفحه را با مشخصات ALU چهاربیتی می‌سنجد (ورودی‌ها A3..A0 و B3..B0 و OP2..OP0، خروجی‌ها C و Y3..Y0، هر ۲۰۴۸ ردیف). اگر قبول شود ذخیره می‌شود و یک CPU چهاربیتی می‌تواند از آن استفاده کند: آن‌وقت CPU ترانزیستورهای واقعی تو را می‌پردازد و کلاکش از طولانی‌ترین مسیر گیت تو می‌آید.' },
    al_use: { en: 'Check and seat it', fa: 'بسنج و بنشان' }, al_clear: { en: 'Remove my ALU', fa: 'برداشتن ALU من' },
    al_ok: { en: 'Seated: {t} transistors, {g} gates, depth {d}. Pick “gate-level ALU” in the CPU designer (4-bit).', fa: 'نشست: {t} ترانزیستور، {g} گیت، عمق {d}. در طراح CPU گزینهٔ «ALU گیت‌سطحی» را (برای ۴ بیت) انتخاب کن.' },
    al_have: { en: 'Seated now: {t} transistors, depth {d}.', fa: 'اکنون نشسته: {t} ترانزیستور، عمق {d}.' }, al_none: { en: 'No ALU seated yet.', fa: 'هنوز ALUای ننشسته.' },
    al_bad: { en: 'Not accepted:', fa: 'قبول نشد:' }, al_cleared: { en: 'ALU removed; CPUs use the built-in ALU again.', fa: 'ALU برداشته شد؛ CPUها دوباره از ALU توکار استفاده می‌کنند.' },
    al_e_names: { en: 'missing input/output names: {x}', fa: 'نام ورودی/خروجی کم است: {x}' }, al_e_seq: { en: 'an ALU must be purely combinational (no flip-flops, latches or clock)', fa: 'ALU باید ترکیبی محض باشد (بدون فلیپ‌فلاپ، لچ و کلاک)' },
    al_e_rows: { en: '{n} of 2048 rows wrong, e.g. A={a} B={b} OP={o}: expected C={ec} Y={ey}, got C={gc} Y={gy}', fa: '{n} ردیف از ۲۰۴۸ غلط است، مثلاً A={a} B={b} OP={o}: انتظار C={ec} Y={ey}، به‌دست آمد C={gc} Y={gy}' },
    al_e_other: { en: 'invalid circuit', fa: 'مدار نامعتبر' },
    f_alu: { en: 'ALU', fa: 'ALU' }, alu_builtin: { en: 'built-in', fa: 'توکار' }, alu_custom: { en: 'gate-level ALU (mine)', fa: 'ALU گیت‌سطحی (خودم)' },
    alu_need: { en: 'Seat an ALU first (Logic lab, mission B6).', fa: 'اول یک ALU بنشان (آزمایشگاه منطق، مأموریت B6).' }
  });
  function fill(s, p) { Object.keys(p || {}).forEach(function (k) { s = s.split('{' + k + '}').join(String(p[k])); }); return s; }

  // saved circuit -> engine
  App.aluInfo = function () { return CPU.getCustomAlu(); };
  App.aluRegister = function () {
    var s = App.save && App.save.myAlu;
    if (s && s.circuit) { try { var c = Logic.clone(s.circuit); if (Alu.check(c).ok) { CPU.setCustomAlu(Alu.make(c)); return true; } } catch (e) { /* fall through */ } }
    CPU.setCustomAlu(null); return false;
  };
  App.aluRegister();

  function errText(r) {
    var er = r.errors || [], miss = er.filter(function (e) { return e.code === 'noin' || e.code === 'noout'; }).map(function (e) { return e.name; });
    if (miss.length) return fill(t('al_e_names'), { x: miss.join(', ') });
    if (er.some(function (e) { return e.code === 'seq'; })) return t('al_e_seq');
    if (r.bad && r.bad.length) {
      var b = r.bad[0], v = function (x) { return parseInt(x.join(''), 2); }, a = b.in.slice(0, 4), bb = b.in.slice(4, 8), o = b.in.slice(8);
      return fill(t('al_e_rows'), { n: r.bad.length, a: v(a), b: v(bb), o: v(o), ec: b.want[0], ey: v(b.want.slice(1)), gc: b.got[0], gy: v(b.got.slice(1)) });
    }
    return t('al_e_other');
  }

  App.aluPanel = function (getCircuit, onChange) {
    var msg = h('div', { class: 'dim', style: 'unicode-bidi:plaintext;margin-top:.3rem' }), cur = h('div', { class: 'dim', 'data-alu-cur': '' });
    function showCur() {
      var a = CPU.getCustomAlu();
      cur.textContent = a ? fill(t('al_have'), { t: a.transistors, d: a.depth }) : t('al_none');
      cur.setAttribute('data-alu-cur', a ? '1' : '0');
    }
    var use = h('button', { 'data-alu-use': '', text: t('al_use'), onclick: function () {
      var r = Alu.check(getCircuit());
      if (!r.ok) { msg.style.color = ''; msg.textContent = t('al_bad') + ' ' + errText(r); msg.setAttribute('data-alu-msg', 'bad'); return; }
      App.save.myAlu = { circuit: Alu.pack(getCircuit()) }; App.persist(); App.aluRegister();
      var a = CPU.getCustomAlu();
      msg.textContent = fill(t('al_ok'), { t: a.transistors, g: a.gates, d: a.depth }); msg.setAttribute('data-alu-msg', 'ok'); showCur(); if (onChange) onChange();
    } });
    var clr = h('button', { class: 'ghost', 'data-alu-clear': '', text: t('al_clear'), onclick: function () {
      App.save.myAlu = null; App.persist(); App.aluRegister(); msg.textContent = t('al_cleared'); msg.setAttribute('data-alu-msg', 'cleared'); showCur(); if (onChange) onChange();
    } });
    showCur();
    return h('details', { class: 'brief', 'data-alu': '' }, h('summary', { text: t('al_title') }),
      h('p', { class: 'dim', text: t('al_intro') }), h('div', { class: 'row' }, use, clr), cur, msg);
  };
})();
