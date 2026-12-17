/* ui_sprite.js — the sprite / picture painter panel (CHIP-8: 8xN sprites and a 64x32 screen, VM8: a 16x16 picture).
 * The maths lives in spriteed.js (tested by running its output on the emulators); this file is only the editor. */
(function () {
  'use strict';
  var App = window.App, h = App.h, SE = window.SpriteEd;
  function L(en, fa) { return App.lang === 'en' ? en : fa; }

  // A pixel grid on a canvas: mouse / touch drag paints (the first pixel decides draw or erase), keyboard: arrows + Space.
  function pixelGrid(w, hh, cell, onChange, label) {
    var G = { w: w, h: hh, bits: new Uint8Array(w * hh), cx: 0, cy: 0, focus: false };
    var cv = h('canvas', { class: 'pxgrid', tabindex: '0', role: 'application', 'aria-label': label,
      style: 'max-width:100%;height:auto;image-rendering:pixelated;touch-action:none;cursor:crosshair;border:1px solid #2a3846;border-radius:4px;direction:ltr' });
    G.cv = cv;
    function size() { cv.width = G.w * cell; cv.height = G.h * cell; }
    G.draw = function () {
      var c = cv.getContext('2d'), x, y; c.fillStyle = '#06130a'; c.fillRect(0, 0, cv.width, cv.height);
      for (y = 0; y < G.h; y++) for (x = 0; x < G.w; x++) { c.fillStyle = G.bits[y * G.w + x] ? '#7cfc9a' : '#0c2415'; c.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2); }
      if (G.focus) { c.strokeStyle = '#ffd24a'; c.lineWidth = 2; c.strokeRect(G.cx * cell + 1, G.cy * cell + 1, cell - 2, cell - 2); }
    };
    G.resize = function (nw, nh) {
      var nb = new Uint8Array(nw * nh), x, y; for (y = 0; y < Math.min(nh, G.h); y++) for (x = 0; x < Math.min(nw, G.w); x++) nb[y * nw + x] = G.bits[y * G.w + x];
      G.w = nw; G.h = nh; G.bits = nb; G.cx = Math.min(G.cx, nw - 1); G.cy = Math.min(G.cy, nh - 1); size(); G.draw();
    };
    G.set = function (bits) { G.bits = Uint8Array.from(bits); G.draw(); };
    function at(e) { var r = cv.getBoundingClientRect(); return { x: Math.max(0, Math.min(G.w - 1, Math.floor((e.clientX - r.left) / r.width * G.w))), y: Math.max(0, Math.min(G.h - 1, Math.floor((e.clientY - r.top) / r.height * G.h))) }; }
    var paint = null;
    cv.addEventListener('pointerdown', function (e) { var p = at(e), i = p.y * G.w + p.x; paint = G.bits[i] ? 0 : 1; G.bits[i] = paint; G.cx = p.x; G.cy = p.y; cv.setPointerCapture(e.pointerId); cv.focus(); G.draw(); e.preventDefault(); });
    cv.addEventListener('pointermove', function (e) { if (paint === null) return; var p = at(e); G.bits[p.y * G.w + p.x] = paint; G.cx = p.x; G.cy = p.y; G.draw(); });
    function end() { if (paint === null) return; paint = null; onChange(); }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('focus', function () { G.focus = true; G.draw(); }); cv.addEventListener('blur', function () { G.focus = false; G.draw(); });
    cv.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key, step = e.shiftKey ? 8 : 1, used = true;
      if (k === 'ArrowLeft') G.cx = Math.max(0, G.cx - step); else if (k === 'ArrowRight') G.cx = Math.min(G.w - 1, G.cx + step);
      else if (k === 'ArrowUp') G.cy = Math.max(0, G.cy - step); else if (k === 'ArrowDown') G.cy = Math.min(G.h - 1, G.cy + step);
      else if (k === ' ' || k === 'Enter') { var i = G.cy * G.w + G.cx; G.bits[i] = G.bits[i] ? 0 : 1; onChange(); }
      else used = false;
      if (used) { e.preventDefault(); G.draw(); App.announce('(' + (G.cx + 1) + ',' + (G.cy + 1) + ') ' + (G.bits[G.cy * G.w + G.cx] ? L('on', 'روشن') : L('off', 'خاموش'))); }
    });
    size(); G.draw(); return G;
  }
  function copyBtn(get) { return h('button', { class: 'ghost', 'data-sp-copy': '1', text: '📋 ' + L('Copy', 'کپی'), onclick: function () { App.copy(get()); App.toast(L('Copied', 'کپی شد')); } }); }
  function btn(text, fn, attrs) { return h('button', Object.assign({ class: 'ghost', text: text, onclick: fn }, attrs || {})); }

  // io: { get(): current program text, set(text): replace it, append(text): add at the end }
  App.spritePanel = function (kind, io) {
    var box = h('details', { class: 'panel', 'data-sprite-panel': kind }, h('summary', { text: '🎨 ' + (kind === 'chip8' ? L('Sprite and screen painter', 'ویرایشگر اسپرایت و صفحه') : L('Picture painter', 'نقاشی تصویر')) }));
    var body = h('div'); box.appendChild(body);
    var mode = kind === 'chip8' ? 'sprite' : 'picture';

    function draw() {
      body.innerHTML = '';
      if (kind === 'chip8') {
        var sel = h('select', { 'data-sp-mode': '1', onchange: function (e) { mode = e.target.value; draw(); } },
          h('option', { value: 'sprite', selected: mode === 'sprite', text: L('Sprite 8×N (DB data)', 'اسپرایت ۸×N (دادهٔ DB)') }),
          h('option', { value: 'screen', selected: mode === 'screen', text: L('Whole screen 64×32 (a program)', 'کل صفحه ۶۴×۳۲ (یک برنامه)') }));
        body.appendChild(h('div', { class: 'row wrap' }, h('label', null, L('Mode', 'حالت') + ' ', sel)));
      }
      if (mode === 'sprite') spriteMode(); else if (mode === 'screen') screenMode(); else pictureMode();
    }

    function spriteMode() {
      var rows = [0x18, 0x3C, 0x7E, 0xFF, 0xFF, 0x7E, 0x3C, 0x18], name = 'sprite', out = h('pre', { class: 'asmbox', 'data-sp-out': '1', style: 'direction:ltr;text-align:left;margin:6px 0' });
      var g = pixelGrid(8, rows.length, 28, sync, L('Sprite grid 8 columns. Arrows move, Space paints.', 'شبکهٔ اسپرایت ۸ ستونی. فلش‌ها حرکت، Space رنگ می‌کند.'));
      g.set(SE.rowsToBits(rows)); g.cv.setAttribute('data-sp-grid', '1');
      function text() { return SE.spriteToDB(name, SE.bitsToRows(g.bits)); }
      function sync() { out.textContent = text(); }
      function apply(fn) { var r = fn(SE.bitsToRows(g.bits)); g.set(SE.rowsToBits(r)); sync(); }
      var nameIn = h('input', { type: 'text', value: name, maxlength: 16, 'data-sp-name': '1', style: 'width:9em', 'aria-label': L('Label', 'برچسب'), oninput: function (e) { name = SE.cleanName(e.target.value, 'sprite'); sync(); } });
      var rowsIn = h('input', { type: 'number', min: 1, max: SE.MAX_ROWS, value: rows.length, 'data-sp-rows': '1', style: 'width:4.5em', 'aria-label': L('Rows', 'ردیف‌ها'),
        onchange: function (e) { var n = Math.max(1, Math.min(SE.MAX_ROWS, +e.target.value || 1)); e.target.value = n; g.resize(8, n); sync(); } });
      var found = SE.parseSprites(io.get()), pick = h('select', { 'data-sp-pick': '1', 'aria-label': L('Sprites found in your program', 'اسپرایت‌های پیدا‌شده در برنامه') },
        found.map(function (s, i) { return h('option', { value: i, text: s.name + ' (' + s.rows.length + ')' }); }));
      body.appendChild(h('p', { class: 'dim', text: L('Click or drag to paint, click again to erase. Keyboard: Tab to the grid, arrows, Space.', 'با کلیک یا کشیدن رنگ کن و با کلیک دوباره پاک کن. کیبورد: Tab به شبکه، فلش‌ها، Space.') }));
      body.appendChild(h('div', { class: 'row wrap' }, h('label', null, L('Label', 'برچسب') + ' ', nameIn), h('label', null, L('Rows', 'ردیف‌ها') + ' ', rowsIn)));
      body.appendChild(h('div', { style: 'margin:6px 0' }, g.cv));
      body.appendChild(h('div', { class: 'row wrap' },
        btn(L('Clear', 'پاک'), function () { g.set(new Uint8Array(g.w * g.h)); sync(); }), btn(L('Invert', 'وارونه'), function () { apply(SE.invert); }),
        btn('↔', function () { apply(SE.flipH); }, { title: L('Flip horizontally', 'آینه افقی'), 'aria-label': L('Flip horizontally', 'آینه افقی') }),
        btn('↕', function () { apply(SE.flipV); }, { title: L('Flip vertically', 'آینه عمودی'), 'aria-label': L('Flip vertically', 'آینه عمودی') }),
        btn('←', function () { apply(function (r) { return SE.shiftX(r, -1); }); }, { 'aria-label': L('Shift left', 'جابه‌جایی چپ') }), btn('→', function () { apply(function (r) { return SE.shiftX(r, 1); }); }, { 'aria-label': L('Shift right', 'جابه‌جایی راست') }),
        btn('↑', function () { apply(function (r) { return SE.shiftY(r, -1); }); }, { 'aria-label': L('Shift up', 'جابه‌جایی بالا') }), btn('↓', function () { apply(function (r) { return SE.shiftY(r, 1); }); }, { 'aria-label': L('Shift down', 'جابه‌جایی پایین') })));
      body.appendChild(h('div', { class: 'row wrap' }, h('label', null, L('Edit a sprite from your program', 'ویرایش یک اسپرایت برنامه') + ' ', pick),
        btn(L('Load', 'بارگذاری'), function () { var s = found[+pick.value]; if (!s) return; name = s.name; nameIn.value = name; rowsIn.value = s.rows.length; g.resize(8, s.rows.length); g.set(SE.rowsToBits(s.rows)); sync(); }, { 'data-sp-load': '1' })));
      body.appendChild(out);
      body.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'primary', 'data-sp-insert': '1', text: L('Insert at the end of the program', 'افزودن به انتهای برنامه'), onclick: function () { io.append(text()); found = SE.parseSprites(io.get()); pick.innerHTML = ''; found.forEach(function (sp, i) { pick.appendChild(h('option', { value: i, text: sp.name + ' (' + sp.rows.length + ')' })); }); App.toast(L('Added. Load it with LD I, ', 'اضافه شد. با LD I, ') + name + L('', ' بارگذاری کن')); } }), copyBtn(text)));
      body.appendChild(h('p', { class: 'dim', style: 'direction:ltr;text-align:left', text: 'LD I, ' + name + '   ·   LD V0, x   ·   LD V1, y   ·   DRW V0, V1, N' }));
      sync();
    }

    function screenMode() {
      var info = h('div', { class: 'dim', 'data-sp-info': '1' });
      var g = pixelGrid(64, 32, 10, sync, L('Screen painter 64 by 32. Arrows move (Shift = 8), Space paints.', 'نقاشی صفحهٔ ۶۴ در ۳۲. فلش‌ها حرکت (Shift = ۸)، Space رنگ می‌کند.')); g.cv.setAttribute('data-sp-grid', '1');
      function sync() { var r = SE.screenToChip8(g.bits); info.textContent = r.chunks + ' ' + L('chunks', 'تکه') + ' · ' + r.dataBytes + ' ' + L('data bytes', 'بایت داده') + ' · ' + L('a complete program that draws this screen', 'یک برنامهٔ کامل که این صفحه را می‌کشد'); }
      body.appendChild(h('p', { class: 'dim', text: L('Paint a title screen or a background. “Use as program” writes a program that draws it with DRW.', 'یک صفحهٔ عنوان یا پس‌زمینه بکش. «استفاده به‌عنوان برنامه» برنامه‌ای می‌نویسد که آن را با DRW می‌کشد.') }));
      body.appendChild(g.cv);
      body.appendChild(h('div', { class: 'row wrap' }, btn(L('Clear', 'پاک'), function () { g.set(new Uint8Array(g.w * g.h)); sync(); }),
        btn(L('Invert', 'وارونه'), function () { g.set(g.bits.map(function (v) { return v ? 0 : 1; })); sync(); }),
        h('button', { class: 'primary', 'data-sp-use': '1', text: L('Use as program', 'استفاده به‌عنوان برنامه'), onclick: function () {
          if (io.get().trim() && !window.confirm(L('Replace the program in the editor? (“Original” brings the sample back.)', 'برنامهٔ ویرایشگر جایگزین شود؟ (دکمهٔ «اصلی» نمونه را برمی‌گرداند.)'))) return;
          io.set(SE.screenToChip8(g.bits).src); } }),
        copyBtn(function () { return SE.screenToChip8(g.bits).src; })));
      body.appendChild(info); sync();
    }

    function pictureMode() {
      var info = h('div', { 'data-sp-info': '1', style: 'direction:ltr;text-align:left' });
      var g = pixelGrid(16, 16, 22, sync, L('Picture painter 16 by 16. Arrows move (Shift = 8), Space paints.', 'نقاشی تصویر ۱۶ در ۱۶. فلش‌ها حرکت (Shift = ۸)، Space رنگ می‌کند.')); g.cv.setAttribute('data-sp-grid', '1');
      var use;
      function sync() { var r = SE.pictureToVM8(g.bits); info.className = r.fits ? 'dim' : 'warn-t'; info.textContent = r.bytes + ' / ' + r.max + ' bytes · ' + r.pixels + ' pixels (≈ ' + r.maxPixels + ' max)' + (r.fits ? '' : ' — ' + L('too big for the ROM: erase some pixels', 'برای ROM بزرگ است: چند پیکسل را پاک کن')); if (use) use.disabled = !r.fits; }
      body.appendChild(h('p', { class: 'dim', text: L('Paint a picture; the game ROM has only 192 bytes, so this suits small icons. “Use as program” writes the PLOT code.', 'تصویری بکش؛ ROM بازی فقط ۱۹۲ بایت است، پس برای آیکون‌های کوچک مناسب است. «استفاده به‌عنوان برنامه» کد PLOT را می‌نویسد.') }));
      body.appendChild(g.cv);
      use = h('button', { class: 'primary', 'data-sp-use': '1', text: L('Use as game program', 'استفاده به‌عنوان برنامهٔ بازی'), onclick: function () {
        if (io.get().trim().split('\n').filter(function (l) { return l.trim() && l.trim()[0] !== ';'; }).length && !window.confirm(L('Replace the game program in the editor?', 'برنامهٔ بازی در ویرایشگر جایگزین شود؟'))) return;
        io.set(SE.pictureToVM8(g.bits).src); } });
      body.appendChild(h('div', { class: 'row wrap' }, btn(L('Clear', 'پاک'), function () { g.set(new Uint8Array(256)); sync(); }),
        btn(L('Invert', 'وارونه'), function () { g.set(g.bits.map(function (v) { return v ? 0 : 1; })); sync(); }), use, copyBtn(function () { return SE.pictureToVM8(g.bits).src; })));
      body.appendChild(info); sync();
    }
    draw(); return box;
  };
})();
