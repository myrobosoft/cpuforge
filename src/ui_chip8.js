/* ui_chip8.js — CHIP-8 tab: a classic 1970s game-console VM. Run ROMs, step instruction/frame, rewind, write your own in assembly. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, C = window.Chip8;
  function fnum(n) { return App.lang === 'fa' ? String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) : String(n); }
  App.addStr({
    tab_chip8: { en: 'CHIP-8', fa: 'CHIP-8' },
    c8_intro: { en: 'CHIP-8 is a tiny virtual game console from the 1970s: 4 KB of RAM, 16 registers, a 64×32 one-colour screen and a 16-key pad. It is the classic first emulator project. The games here were written for CPU Forge. Step one instruction or one video frame, rewind, read the registers, edit the assembly and run your own game.',
      fa: 'CHIP-8 یک کنسول بازی مجازی کوچک از دههٔ ۷۰ است: ۴ کیلوبایت RAM، ۱۶ ثبات، صفحهٔ ۶۴×۳۲ تک‌رنگ و صفحه‌کلید ۱۶ کلیدی. پروژهٔ کلاسیک اولین شبیه‌ساز است. بازی‌های این‌جا برای CPU Forge نوشته شده‌اند. یک دستور یا یک فریم جلو برو، به عقب برگرد، ثبات‌ها را بخوان، اسمبلی را عوض کن و بازی خودت را اجرا کن.' },
    c8_rom: { en: 'Game', fa: 'بازی' }, c8_file: { en: 'Load a .ch8 file', fa: 'بارگذاری فایل ch8.' },
    c8_ipf: { en: 'instructions per frame', fa: 'دستور در هر فریم' },
    c8_pad: { en: 'Keypad (keyboard: 1234 / QWER / ASDF / ZXCV)', fa: 'صفحه‌کلید (کیبورد: 1234 / QWER / ASDF / ZXCV)' },
    c8_src: { en: 'Assembly (edit and run)', fa: 'اسمبلی (ویرایش و اجرا)' }, c8_apply: { en: '⚙ Assemble & run', fa: '⚙ اسمبل و اجرا' },
    c8_orig: { en: '↺ Original', fa: '↺ نسخهٔ اصلی' }, c8_err: { en: 'Assembly error', fa: 'خطای اسمبلی' },
    c8_inside: { en: 'Inside the machine', fa: 'درون ماشین' }, c8_cycles: { en: 'instructions run', fa: 'دستورهای اجراشده' },
    c8_binary: { en: 'A binary ROM was loaded (no source). You can step and watch it.', fa: 'یک ROM باینری بارگذاری شد (بدون متن). می‌توانی قدم‌به‌قدم ببینی.' },
    c8_crash: { en: 'The machine stopped', fa: 'ماشین متوقف شد' }, c8_ref: { en: 'CHIP-8 reference: 00E0 CLS · 1NNN JP · 2NNN CALL · 6XNN LD · 7XNN ADD · 8XYn ALU · ANNN LD I · CXNN RND · DXYN DRW · EX9E SKP · FX0A wait key',
      fa: 'مرجع CHIP-8: 00E0 پاک‌کردن · 1NNN پرش · 2NNN فراخوانی · 6XNN بارگیری · 7XNN جمع · 8XYn ALU · ANNN بارگیری I · CXNN تصادفی · DXYN کشیدن · EX9E پرش با کلید · FX0A انتظار کلید' }
  });
  var KEYMAP = { '1': 1, '2': 2, '3': 3, '4': 12, q: 4, w: 5, e: 6, r: 13, a: 7, s: 8, d: 9, f: 14, z: 10, x: 0, c: 11, v: 15 };
  var PAD = [[1, 2, 3, 12], [4, 5, 6, 13], [7, 8, 9, 14], [10, 0, 11, 15]], KL = { 1: '1', 2: '2', 3: '3', 12: '4', 4: 'Q', 5: 'W', 6: 'E', 13: 'R', 7: 'A', 8: 'S', 9: 'D', 14: 'F', 10: 'Z', 0: 'X', 11: 'C', 15: 'V' };
  var S = null, timer = null, keyDown = null, keyUp = null;
  function sv() { var a = App.save.chip8 = App.save.chip8 || {}; a.src = a.src || {}; if (!a.rom) a.rom = C.ROMS[0].id; if (!a.ipf) a.ipf = 12; return a; }
  function stop() { if (timer) { clearInterval(timer); timer = null; } if (S) S.playing = false; }
  function romObj() { return C.ROMS.filter(function (r) { return r.id === sv().rom; })[0] || C.ROMS[0]; }

  function load() {
    var a = sv(), r = romObj(), src = a.src[r.id] != null ? a.src[r.id] : r.src, asm;
    stop(); S.snaps = []; S.err = null;
    if (S.binary) { S.m = new C.Machine(S.binary); }
    else { asm = C.assemble(src); if (!asm.ok) { S.err = asm.errors; S.m = new C.Machine([]); S.m.error = 'no program'; } else S.m = new C.Machine(asm.rom); }
    S.src = src;
  }
  function frame() { var m = S.m; if (m.error) { stop(); return; } S.snaps.push(m.snapshot()); if (S.snaps.length > 300) S.snaps.shift(); var was = m.st; m.frame(sv().ipf); if (m.st > was) App.sfx('buzz', (m.st + 1) / 60); if (m.error) stop(); }  // the program set the sound timer
  function paint() {
    var cv = S.cv, ctx = cv.getContext('2d'), m = S.m, sc = cv.width / 64; ctx.fillStyle = '#06210f'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#86efac';
    for (var y = 0; y < 32; y++) for (var x = 0; x < 64; x++) if (m.disp[y * 64 + x]) ctx.fillRect(x * sc, y * sc, sc, sc);
  }
  function side() {
    var m = S.m, b = S.side; b.innerHTML = '';
    if (S.err) b.appendChild(App.errBox(S.err, { title: t('c8_err'), editor: document.querySelector('[data-c8-code]'), attrs: { 'data-c8-err': '1' } }));
    else if (m.error) b.appendChild(h('div', { class: 'msg bad', 'data-c8-crash': '1', text: t('c8_crash') + ': ' + App.errText(m.error) }));
    var tb = h('table', { class: 'tt', style: 'direction:ltr' }), r1 = h('tr'), r2 = h('tr'), r3 = h('tr'), r4 = h('tr');
    for (var i = 0; i < 8; i++) { r1.appendChild(h('th', { text: 'V' + i })); r2.appendChild(h('td', { text: m.v[i] })); r3.appendChild(h('th', { text: 'V' + (i + 8).toString(16).toUpperCase() })); r4.appendChild(h('td', { text: m.v[i + 8] })); }
    tb.appendChild(r1); tb.appendChild(r2); tb.appendChild(r3); tb.appendChild(r4);
    b.appendChild(h('div', { style: 'overflow-x:auto' }, tb));
    var op = (m.mem[m.pc] << 8) | m.mem[m.pc + 1];
    b.appendChild(h('div', { class: 'dim', 'data-c8-state': m.cycles, style: 'direction:ltr;text-align:left',
      text: 'PC=' + C.hex(m.pc, 3) + '  I=' + C.hex(m.i, 3) + '  DT=' + m.dt + '  ST=' + m.st + '  SP=' + m.stack.length + '  next: ' + C.hex(op, 4) + ' ' + C.disasm(op) + '   · ' + t('c8_cycles') + ': ' + m.cycles }));
  }
  function refresh() { paint(); side(); S.btnPlay.textContent = S.playing ? t('ar_pause') : t('ar_play'); S.btnBack.disabled = !S.snaps.length; }
  function tick() { if (!S.cv.isConnected) { stop(); return; } frame(); refresh(); }

  function mount(main) {
    stop(); var a = sv();
    S = { m: null, snaps: [], playing: false, binary: null, speed: 1 }; load();
    main.appendChild(App.intro(t('c8_intro')));
    S.cv = h('canvas', { width: 512, height: 256, class: 'arcv c8cv', 'data-c8-canvas': '1', role: 'img', 'aria-label': (App.lang === 'en' ? 'CHIP-8 screen' : 'صفحهٔ CHIP-8') }); S.side = h('div');
    var sel = h('select', { 'data-c8-rom': '1', onchange: function (e) { a.rom = e.target.value; var rr = romObj(); if (rr.ipf) { a.ipf = rr.ipf; if (ipf) ipf.value = a.ipf; } S.binary = null; load(); renderEditor(); refresh(); } }, C.ROMS.map(function (r) { return h('option', { value: r.id, selected: r.id === a.rom, text: r.name[App.lang] }); }));
    var fileIn = h('input', { type: 'file', accept: '.ch8,.bin,application/octet-stream', style: 'display:none', onchange: function (e) {
      var f = e.target.files[0]; if (!f) return; var rd = new FileReader();
      rd.onload = function () { S.binary = Array.prototype.slice.call(new Uint8Array(rd.result)); load(); renderEditor(); refresh(); }; rd.readAsArrayBuffer(f);
    } });
    S.btnPlay = h('button', { class: 'primary', 'data-c8-play': '1', onclick: function () { if (S.playing) { stop(); refresh(); return; } if (S.m.error) return; S.playing = true; timer = setInterval(tick, 1000 / 60 * S.speed); refresh(); } });
    S.btnBack = h('button', { 'data-c8-back': '1', text: t('ar_back'), onclick: function () { stop(); if (S.snaps.length) S.m.restore(S.snaps.pop()); refresh(); } });
    var step = h('button', { 'data-c8-step': '1', text: t('ar_step'), onclick: function () { stop(); frame(); refresh(); } });
    var instr = h('button', { class: 'ghost', 'data-c8-instr': '1', text: t('ar_instr'), onclick: function () { stop(); S.m.step(); refresh(); } });
    var rst = h('button', { class: 'ghost', text: t('ar_reset'), onclick: function () { load(); refresh(); } });
    var ipf = h('input', { type: 'number', min: 1, max: 200, value: a.ipf, 'data-c8-ipf': '1', style: 'width:5em', onchange: function (e) { a.ipf = Math.max(1, Math.min(200, +e.target.value || 12)); App.persist(); } });
    var pad = h('div', { class: 'c8pad', 'data-c8-pad': '1' });
    PAD.forEach(function (row) { row.forEach(function (k) {
      var b = h('button', { class: 'dpad', 'data-c8-key': k, text: k.toString(16).toUpperCase() + ' · ' + KL[k] });
      function down(e) { if (e) e.preventDefault(); S.m.keys[k] = 1; b.classList.add('on'); } function up() { S.m.keys[k] = 0; b.classList.remove('on'); }
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
      pad.appendChild(b);
    }); });
    S.hint = h('p', { class: 'dim' });
    var left = h('div', { class: 'panel' }, h('div', { class: 'row wrap' }, h('label', null, t('c8_rom') + ' ', sel), h('button', { class: 'ghost', text: t('c8_file'), onclick: function () { fileIn.click(); } }), fileIn),
      S.hint, S.cv, h('div', { class: 'row wrap' }, S.btnBack, step, S.btnPlay, instr, rst), h('div', { class: 'row wrap' }, h('label', null, t('c8_ipf') + ' ', ipf)),
      h('h4', { text: t('c8_pad') }), pad, h('h4', { text: '🧠 ' + t('c8_inside') }), S.side);
    var ed = h('div', { class: 'panel' });
    function renderEditor() {
      ed.innerHTML = ''; var r = romObj(); S.hint.textContent = '🎮 ' + r.keys[App.lang];
      ed.appendChild(h('h3', { text: '🕹 ' + t('c8_src') }));
      if (S.binary) { ed.appendChild(h('div', { class: 'msg', text: t('c8_binary') })); return; }
      var ta = h('textarea', { class: 'asmbox', 'aria-label': App.t('a11y_code'), 'data-c8-code': '1', spellcheck: 'false', rows: 24 }); ta.value = S.src;
      ta.addEventListener('input', function () { a.src[r.id] = ta.value; App.persist(); });
      ed.appendChild(ta);
      ed.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-c8-apply': '1', text: t('c8_apply'), onclick: function () { load(); refresh(); } }),
        h('button', { class: 'ghost', text: t('c8_orig'), onclick: function () { delete a.src[r.id]; App.persist(); load(); renderEditor(); refresh(); } })));
      ed.appendChild(h('p', { class: 'dim', style: 'direction:ltr;text-align:left', text: t('c8_ref') }));
    }
    renderEditor();
    main.appendChild(h('div', { class: 'argrid c8grid' }, left, ed));
    main.appendChild(App.spritePanel('chip8', {
      get: function () { var r = romObj(); return S.binary ? '' : (a.src[r.id] != null ? a.src[r.id] : r.src); },
      set: function (txt) { var r = romObj(); a.src[r.id] = txt; App.persist(); S.binary = null; load(); renderEditor(); refresh(); },
      append: function (txt) { var r = romObj(), cur = S.binary ? '' : (a.src[r.id] != null ? a.src[r.id] : r.src); a.src[r.id] = cur.replace(/\s+$/, '') + '\n' + txt + '\n'; App.persist(); S.binary = null; load(); renderEditor(); refresh(); }
    }));
    if (keyDown) { document.removeEventListener('keydown', keyDown); document.removeEventListener('keyup', keyUp); }
    function tgt(e) { return /^(TEXTAREA|INPUT|SELECT)$/.test((e.target && e.target.tagName) || ''); }
    keyDown = function (e) { if (App.tab !== 'chip8' || tgt(e)) return; var k = KEYMAP[e.key.toLowerCase()]; if (k !== undefined && S) { S.m.keys[k] = 1; var b = document.querySelector('[data-c8-key="' + k + '"]'); if (b) b.classList.add('on'); } };
    keyUp = function (e) { if (App.tab !== 'chip8' || !S) return; var k = KEYMAP[e.key.toLowerCase()]; if (k !== undefined) { S.m.keys[k] = 0; var b = document.querySelector('[data-c8-key="' + k + '"]'); if (b) b.classList.remove('on'); } };
    document.addEventListener('keydown', keyDown); document.addEventListener('keyup', keyUp);
    refresh();
  }
  App.chip8Lab = { mount: mount };
})();
