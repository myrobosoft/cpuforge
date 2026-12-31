/* ui_quick.js — "Quick circuit": the two-minute gate-reading game. Rules are in quick.js. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, Q = window.Quick;
  App.addStr({
    tab_quick: { en: 'Quick circuit', fa: 'مدار سریع' },
    qk_how: { en: '2 minutes. Follow the wires from left to right and say what comes out: 0 or 1. Longer streaks bring bigger circuits and more points. A wrong answer costs 3 seconds.', fa: '۲ دقیقه. سیم‌ها را از چپ به راست دنبال کن و بگو خروجی چیست: ۰ یا ۱. پاسخ‌های درستِ پشت‌سرهم مدار بزرگ‌تر و امتیاز بیشتر می‌آورد. هر پاسخ غلط ۳ ثانیه کم می‌کند.' },
    qk_start: { en: '▶ Start', fa: '▶ شروع' }, qk_again: { en: '↻ Play again', fa: '↻ دوباره' }, qk_time: { en: 'Time', fa: 'زمان' }, qk_score: { en: 'Score', fa: 'امتیاز' },
    qk_streak: { en: 'Streak', fa: 'پشت‌سرهم' }, qk_best: { en: 'Best', fa: 'رکورد' }, qk_over: { en: 'Time is up', fa: 'وقت تمام شد' }, qk_record: { en: 'New record!', fa: 'رکورد تازه!' },
    qk_right: { en: 'Right', fa: 'درست' }, qk_wrong: { en: 'Wrong, it was', fa: 'غلط، جواب این بود:' }, qk_tally: { en: '{0} right, {1} wrong', fa: '{0} درست، {1} غلط' },
    qk_stars: { en: 'Stars at {0}, {1} and {2} points. Keys 0 and 1 work too.', fa: 'ستاره در {0}، {1} و {2} امتیاز. کلیدهای ۰ و ۱ صفحه‌کلید هم کار می‌کنند.' }
  });
  var S = { run: null, timer: 0, els: null, record: false };
  function best() { return App.save.quick && App.save.quick.best || 0; }
  function stop() { if (S.timer) { clearInterval(S.timer); S.timer = 0; } }

  // where every gate sits: column = depth from the inputs, row = middle of what feeds it
  function draw(q) {
    var H = 54, W = 340, inY = [], y = [], col = [], n = q.inputs.length, out = [], i;
    var height = Math.max(n * H, 2 * H), GW = 70, GH = 40;
    for (i = 0; i < n; i++) inY.push((i + 0.5) * height / n);
    var depth = 1;
    q.gates.forEach(function (g, k) {
      var c = 1; g.from.forEach(function (r) { if (r.charAt(0) === 'g') c = Math.max(c, col[+r.slice(1)] + 1); });
      col[k] = c; depth = Math.max(depth, c);
      y[k] = g.from.reduce(function (a, r) { return a + (r.charAt(0) === 'i' ? inY[+r.slice(1)] : y[+r.slice(1)]); }, 0) / g.from.length;
    });
    var gx = function (k) { return depth === 1 ? 130 : 70 + (col[k] - 1) * 120; };
    q.gates.forEach(function (g, k) {
      var pins = g.type === 'NOT' ? [GH / 2] : [GH / 3, 2 * GH / 3];
      g.from.forEach(function (r, p) {
        var isIn = r.charAt(0) === 'i', j = +r.slice(1), x1 = isIn ? 36 : gx(j) + GW, y1 = isIn ? inY[j] : y[j], y2 = y[k] - GH / 2 + pins[p], mx = gx(k) - 12 - p * 6;
        out.push('<path class="lead qk-wire" d="M' + x1 + ' ' + y1 + 'H' + mx + 'V' + y2 + 'H' + gx(k) + '"/>');
      });
    });
    q.gates.forEach(function (g, k) {
      out.push('<g transform="translate(' + gx(k) + ' ' + (y[k] - GH / 2) + ')">' + App.gateSymbol(g.type, GW, GH) + '<text class="pinname gname" text-anchor="middle" x="' + GW / 2 + '" y="' + (GH + 10) + '">' + g.type + '</text></g>');
    });
    for (i = 0; i < n; i++) out.push('<g data-qk-in="' + q.inputs[i] + '"><rect class="qk-bit' + (q.inputs[i] ? ' on' : '') + '" x="4" y="' + (inY[i] - 16) + '" width="32" height="32" rx="7"/><text class="qk-num' + (q.inputs[i] ? ' on' : '') + '" x="20" y="' + (inY[i] + 6) + '" text-anchor="middle">' + q.inputs[i] + '</text></g>');
    var last = q.gates.length - 1, ox = gx(last) + GW;
    out.push('<path class="lead qk-wire" d="M' + ox + ' ' + y[last] + 'H' + (W - 40) + '"/><rect class="qk-bit" x="' + (W - 40) + '" y="' + (y[last] - 16) + '" width="34" height="32" rx="7"/><text class="qk-num" x="' + (W - 23) + '" y="' + (y[last] + 6) + '" text-anchor="middle">?</text>');
    var text = q.gates.map(function (g) { return g.type + ' of ' + g.from.map(function (r) { return r.charAt(0) === 'i' ? q.inputs[+r.slice(1)] : 'gate ' + (+r.slice(1) + 1); }).join(' and '); }).join('; ');
    return '<svg class="qk-svg" role="img" aria-label="' + text + '" viewBox="0 -4 ' + W + ' ' + (height + 16) + '" direction="ltr">' + out.join('') + '</svg>';
  }

  function paint() {
    var r = S.run, E = S.els; if (!E) return;
    E.time.textContent = App.num(r ? Math.ceil(r.left / 1000) : Q.TIME / 1000);
    E.score.textContent = App.num(r ? r.score : 0);
    E.streak.textContent = App.num(r ? r.streak : 0);
    E.best.textContent = App.num(best());
    E.bar.style.width = (r ? r.left / Q.TIME * 100 : 100) + '%';
  }
  function board() {
    var r = S.run, E = S.els; E.area.innerHTML = '';
    if (!r || r.over) {
      var n = r ? Q.stars(r.score) : 0;
      E.area.appendChild(h('div', { class: 'qk-card', 'data-qk-card': r ? 'over' : 'ready' },
        r ? h('h3', { text: t('qk_over') }) : null,
        r ? h('div', { class: 'qk-big', 'data-qk-final': r.score, text: App.num(r.score) + '  ' + '★★★'.slice(0, n) + '☆☆☆'.slice(n) }) : h('p', { text: t('qk_how') }),
        r && S.record ? h('p', { class: 'qk-rec', text: '🏆 ' + t('qk_record') }) : null,
        r ? h('p', { text: t('qk_tally', App.num(r.right), App.num(r.wrong)) }) : null,
        h('button', { class: 'primary big', 'data-qk-start': '1', text: t(r ? 'qk_again' : 'qk_start'), onclick: begin }),
        h('p', { class: 'dim', text: t('qk_stars', App.num(Q.STARS[0]), App.num(Q.STARS[1]), App.num(Q.STARS[2])) })));
      return;
    }
    var pic = h('div', { class: 'qk-pic', 'data-qk-q': r.q.level }); pic.innerHTML = draw(r.q); E.area.appendChild(pic);
    E.area.appendChild(h('div', { class: 'qk-keys', dir: 'ltr' }, [0, 1].map(function (v) {
      return h('button', { class: 'qk-key', 'data-qk-key': v, text: String(v), onclick: function () { press(v); } });
    })));
  }
  function finish() {
    stop(); var r = S.run; S.record = r.score > best();
    if (S.record) { App.save.quick = { best: r.score, stars: Q.stars(r.score) }; App.persist(); }
    App.sfx(S.record ? 'ok' : 'click'); board(); paint();
  }
  function press(v) {
    var r = S.run; if (!r || r.over) return;
    Q.answer(r, v);
    S.els.msg.textContent = r.last.ok ? '✓ ' + t('qk_right') : '✗ ' + t('qk_wrong') + ' ' + r.last.q.answer;
    S.els.msg.className = 'qk-msg ' + (r.last.ok ? 'ok' : 'no');
    App.sfx(r.last.ok ? 'click' : 'fail');
    if (r.over) return finish();
    board(); paint();
  }
  function begin() {
    stop(); S.run = Q.start(); S.record = false; S.els.msg.textContent = ''; board(); paint();
    var mine = S.els, seen = Date.now();
    S.timer = setInterval(function () {
      var now = Date.now(), d = now - seen; seen = now;
      if (S.els !== mine || !document.body.contains(mine.area)) { stop(); S.run = null; return; } // left the game: the run is dropped
      if (document.hidden || document.querySelector('.modal-bg')) return; // the clock waits while you cannot see the circuit
      Q.tick(S.run, d); if (S.run.over) return finish();
      paint();
    }, 100);
  }
  document.addEventListener('keydown', function (e) {
    if (App.tab !== 'quick' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal-bg')) return;
    var v = e.key === '0' || e.key === '۰' ? 0 : e.key === '1' || e.key === '۱' ? 1 : null;
    if (v !== null) press(v);
  });

  function mount(el) {
    stop(); S.run = null;
    var E = S.els = {}, stat = function (k) { E[k] = h('b', { 'data-qk': k }); return h('div', { class: 'qk-stat' }, h('span', { text: t('qk_' + k) }), E[k]); };
    E.area = h('div', {}); E.msg = h('div', { class: 'qk-msg', 'aria-live': 'polite' }); E.bar = h('i');
    el.appendChild(h('div', { class: 'panel qk' }, h('div', { class: 'qk-stats' }, stat('time'), stat('score'), stat('streak'), stat('best')),
      h('div', { class: 'meter' }, E.bar), E.area, E.msg));
    board(); paint();
  }
  App.quickLab = { mount: mount };
})();
