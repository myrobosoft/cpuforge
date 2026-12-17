/* ui_wave.js — reusable waveform widget (canvas): zoom, pan, cursor read-out, signal selection, VCD download. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, W = window.Wave;
  App.addStr({
    wv_title: { en: 'Waveform', fa: 'موج‌نگار' }, wv_record: { en: '● Record', fa: '● ضبط' }, wv_fit: { en: 'Fit', fa: 'جا شدن' }, wv_vcd: { en: 'Download VCD', fa: 'دانلود VCD' },
    wv_signals: { en: 'Signals', fa: 'سیگنال‌ها' }, wv_empty: { en: 'Nothing recorded yet.', fa: 'هنوز چیزی ضبط نشده.' },
    wv_hint: { en: 'Click the diagram to place the cursor, drag to pan, use + / − to zoom. VCD opens in GTKWave and other waveform viewers.', fa: 'روی نمودار کلیک کن تا نشانگر بنشیند، بکش تا جابه‌جا شود، با + و − زوم کن. فایل VCD در GTKWave و دیگر نمایشگرهای موج باز می‌شود.' },
    wv_cycle: { en: 'time (cycles)', fa: 'زمان (چرخه)' }, wv_scan: { en: 'time (scans)', fa: 'زمان (اسکن)' }, wv_at: { en: 'cursor', fa: 'نشانگر' }
  });
  var LABEL = 66, ROW = 26, AXIS = 24;
  function fmt(sig, v) { if (v === null || v === undefined) return '—'; if (sig.kind === 'bus') return (v >>> 0).toString(16).toUpperCase(); return String(v); }
  function nice(raw) { var p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }

  function make() {
    var S = { trace: null, off: 0, ppu: 10, cursor: null, hidden: {} }, el = h('div', { class: 'wave', 'data-wave': '1', style: 'direction:ltr;text-align:left' });
    var cv = h('canvas', { class: 'wavecv', role: 'img', 'aria-label': (App.lang === 'en' ? 'Waveform of the simulation' : 'موج‌نگار شبیه‌سازی'), style: 'width:100%;height:60px;display:block;border:1px solid #2a3846;border-radius:6px;background:#0b1017;touch-action:none;cursor:crosshair' });
    var read = h('div', { class: 'mono dim', 'data-wave-read': '1', style: 'font-size:.8rem;margin-top:4px;word-break:break-word' });
    var sigBox = h('details', null, h('summary', { text: t('wv_signals') })), sigList = h('div', { class: 'row wrap' }); sigBox.appendChild(sigList);
    var bFit = h('button', { 'data-wave-fit': '1', text: t('wv_fit'), onclick: function () { fit(); draw(); } }), bIn = h('button', { 'data-wave-in': '1', text: '+', onclick: function () { zoom(1.6); } }), bOut = h('button', { text: '−', onclick: function () { zoom(1 / 1.6); } });
    var bVcd = h('button', { class: 'ghost', 'data-wave-vcd': '1', text: '⬇ ' + t('wv_vcd'), onclick: function () {
      if (!S.trace) return; var blob = new Blob([W.toVCD(S.trace)], { type: 'text/plain' }), a = h('a', { href: URL.createObjectURL(blob), download: 'cpu-forge-' + S.trace.unit + '.vcd' }); document.body.appendChild(a); a.click(); a.remove(); } });
    var info = h('span', { class: 'dim', style: 'font-size:.8rem' });
    el.appendChild(h('div', { class: 'row wrap' }, bFit, bOut, bIn, bVcd, info)); el.appendChild(sigBox); el.appendChild(cv); el.appendChild(read); el.appendChild(h('div', { class: 'dim', style: 'font-size:.78rem', text: t('wv_hint') }));
    function visible() { return S.trace ? S.trace.signals.filter(function (s) { return !s.hidden && !S.hidden[s.name]; }) : []; }
    function width() { return Math.max(300, cv.clientWidth || 600); }
    function fit() { if (!S.trace) return; S.off = 0; S.ppu = Math.max(0.5, (width() - LABEL - 12) / Math.max(1, S.trace.end)); }
    function zoom(f) { if (!S.trace) return; var mid = S.cursor !== null ? S.cursor : S.off + (width() - LABEL) / S.ppu / 2, x = (mid - S.off) * S.ppu; S.ppu = Math.min(200, Math.max(0.3, S.ppu * f)); S.off = mid - x / S.ppu; clamp(); draw(); }
    function clamp() { var span = (width() - LABEL - 8) / S.ppu; S.off = Math.max(-2 / S.ppu * 4, Math.min(S.off, Math.max(0, S.trace.end - span + 4))); if (S.trace.end * S.ppu < width() - LABEL) S.off = 0; }
    function X(tm) { return LABEL + (tm - S.off) * S.ppu; }
    function draw() {
      var tr = S.trace, sigs = visible(), w = width(), hh = AXIS + Math.max(1, sigs.length) * ROW + 6, dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); cv.style.height = hh + 'px'; var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#0b1017'; c.fillRect(0, 0, w, hh);
      if (!tr) return; c.font = '11px ui-monospace,Menlo,Consolas,monospace'; c.textBaseline = 'middle';
      var step = nice(60 / S.ppu), t0 = Math.floor(S.off / step) * step, tm;
      c.strokeStyle = '#243241'; c.fillStyle = '#7b8da6'; c.lineWidth = 1;
      for (tm = t0; X(tm) < w; tm += step) { var x = Math.round(X(tm)) + 0.5; if (x < LABEL) continue; c.beginPath(); c.moveTo(x, AXIS - 4); c.lineTo(x, hh); c.stroke(); c.fillText(String(Math.round(tm * 100) / 100), x + 3, 10); }
      sigs.forEach(function (s, i) {
        var y0 = AXIS + i * ROW, yc = y0 + ROW / 2, lo = y0 + ROW - 6, hi = y0 + 6, k, a, b, v, xa, xb;
        c.fillStyle = '#0b1017'; c.fillRect(0, y0, LABEL - 4, ROW); c.fillStyle = '#cdd6e0'; c.fillText(s.name, 6, yc);
        c.save(); c.beginPath(); c.rect(LABEL, y0, w - LABEL, ROW); c.clip();
        if (s.kind === 'clk') {
          c.strokeStyle = '#7b8da6'; c.beginPath(); var half = 0.5; for (tm = Math.max(0, Math.floor(S.off)); tm < tr.end && X(tm) < w; tm++) { xa = X(tm); xb = X(tm + half); if (S.ppu < 4) { c.moveTo(xa, hi); c.lineTo(xa, lo); } else { c.moveTo(xa, lo); c.lineTo(xa, hi); c.lineTo(xb, hi); c.lineTo(xb, lo); c.lineTo(X(tm + 1), lo); } } c.stroke();
        } else {
          for (k = 0; k < s.ch.length; k++) {
            a = s.ch[k][0]; b = k + 1 < s.ch.length ? s.ch[k + 1][0] : tr.end; v = s.ch[k][1]; xa = X(a); xb = X(b); if (xb < LABEL || xa > w) continue;
            if (s.kind === 'bit') {
              var yy = v ? hi : lo; c.strokeStyle = v ? '#7cfc9a' : '#4a6b57'; c.lineWidth = 2; c.beginPath(); if (k > 0) { c.moveTo(xa, s.ch[k - 1][1] ? hi : lo); c.lineTo(xa, yy); } else c.moveTo(xa, yy); c.lineTo(xb, yy); c.stroke();
            } else {
              c.strokeStyle = s.kind === 'text' ? '#c792ea' : '#7aa2f7'; c.lineWidth = 1.5; var ex = Math.min(3, (xb - xa) / 3);
              c.beginPath(); c.moveTo(xa + ex, hi); c.lineTo(xb - ex, hi); c.lineTo(xb, yc); c.lineTo(xb - ex, lo); c.lineTo(xa + ex, lo); c.lineTo(xa, yc); c.closePath(); c.stroke();
              var txt = s.kind === 'text' ? String(v) : fmt(s, v); if (xb - xa > txt.length * 6.6 + 8) { c.fillStyle = '#e6edf3'; c.fillText(txt, Math.max(xa, LABEL) + 6, yc); }
            }
          }
        }
        c.restore(); c.strokeStyle = '#1b2733'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y0 + ROW + 0.5); c.lineTo(w, y0 + ROW + 0.5); c.stroke();
      });
      if (S.cursor !== null) { var cx = Math.round(X(S.cursor)) + 0.5; if (cx >= LABEL) { c.strokeStyle = '#f0b429'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, AXIS - 6); c.lineTo(cx, hh); c.stroke(); } }
      info.textContent = (tr.unit === 'scan' ? t('wv_scan') : t('wv_cycle')) + ': 0 … ' + tr.end;
      readout();
    }
    function readout() {
      if (!S.trace) { read.textContent = ''; return; } if (S.cursor === null) { read.textContent = ''; return; }
      var tm = Math.min(S.trace.end, Math.max(0, S.cursor)), parts = [t('wv_at') + ' = ' + Math.round(tm * 100) / 100]; visible().forEach(function (s) { if (s.kind !== 'clk') parts.push(s.name + '=' + (s.kind === 'text' ? W.valueAt(s, tm) : fmt(s, W.valueAt(s, tm)))); });
      read.textContent = parts.join('  ·  '); read.setAttribute('data-wave-cursor', Math.round(tm * 100) / 100);
    }
    var drag = null;
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, off: S.off, moved: false }; });
    cv.addEventListener('pointermove', function (e) { if (!drag || !S.trace) return; var dx = e.clientX - drag.x; if (Math.abs(dx) > 3) drag.moved = true; if (drag.moved) { S.off = drag.off - dx / S.ppu; clamp(); draw(); } });
    cv.addEventListener('pointerup', function (e) { if (drag && !drag.moved && S.trace) { var r = cv.getBoundingClientRect(), x = e.clientX - r.left; if (x >= LABEL) { S.cursor = S.off + (x - LABEL) / S.ppu; draw(); } } drag = null; });
    window.addEventListener('resize', function () { if (cv.isConnected) draw(); });
    function show(trace) {
      S.trace = trace; S.cursor = null; sigList.innerHTML = '';
      if (trace) trace.signals.filter(function (s) { return !s.hidden; }).forEach(function (s) { sigList.appendChild(h('label', { class: 'dim', style: 'margin-right:10px' }, h('input', { type: 'checkbox', checked: !S.hidden[s.name], 'data-wave-sig': s.name, onchange: function (e) { S.hidden[s.name] = !e.target.checked; draw(); } }), ' ' + s.name)); });
      fit(); draw();
    }
    el.show = show; el.state = S; el.redraw = function () { fit(); draw(); };
    setTimeout(function () { if (el.isConnected) { fit(); draw(); } }, 0);
    return el;
  }
  App.wave = { make: make };
})();
