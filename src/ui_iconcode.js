/* ui_iconcode.js — "Code with pictures": the screen. Rules and levels are in iconcode.js. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, I = window.IconCode;
  App.addStr({
    tab_icons: { en: 'Code with pictures', fa: 'کدنویسی با نماد' }, md_icons: { en: 'For first-time programmers', fa: 'اولین قدم برنامه‌نویسی' },
    ic_program: { en: 'Your program', fa: 'برنامهٔ تو' }, ic_mine: { en: 'My command', fa: 'دستور خودم' }, ic_main_h: { en: 'Tap a picture button to add an order. Tap an order in your program to remove it.', fa: 'برای اضافه کردن دستور، دکمهٔ تصویری آن را بزن. برای برداشتن، در برنامه روی همان دستور بزن.' },
    ic_F: { en: 'Forward', fa: 'جلو' }, ic_L: { en: 'Turn left', fa: 'بچرخ چپ' }, ic_R: { en: 'Turn right', fa: 'بچرخ راست' }, ic_J: { en: 'Jump', fa: 'بپر' },
    ic_rep: { en: 'Repeat', fa: 'تکرار' }, ic_call: { en: 'My command', fa: 'دستور خودم' }, ic_until: { en: 'Until done', fa: 'تا تمام شود' },
    ic_if_ahead: { en: 'If road ahead', fa: 'اگر جلو راه است' }, ic_if_water: { en: 'If water ahead', fa: 'اگر جلو آب است' }, ic_if_left: { en: 'If road on left', fa: 'اگر چپ راه است' }, ic_else: { en: 'else', fa: 'وگرنه' },
    ic_times: { en: 'times', fa: 'بار' }, ic_go: { en: '▶ Run', fa: '▶ اجرا' }, ic_stop: { en: '⏹ Stop', fa: '⏹ توقف' }, ic_step: { en: '⏯ One step', fa: '⏯ یک قدم' }, ic_undo: { en: '↶ Undo', fa: '↶ برگشت' }, ic_clear: { en: '🗑 Empty', fa: '🗑 خالی کن' },
    ic_slow: { en: '🐢 Slow', fa: '🐢 آهسته' }, ic_fast: { en: '🐇 Fast', fa: '🐇 تند' }, ic_hint: { en: '💡 Hint', fa: '💡 راهنمایی' }, ic_solve: { en: 'Show me one answer', fa: 'یک جواب نشانم بده' }, ic_next: { en: 'Next level →', fa: 'مرحلهٔ بعد ←' },
    ic_win: { en: 'You did it! {0} with {1} orders.', fa: 'آفرین! {0} با {1} دستور.' }, ic_shorter: { en: '★★★ needs {0} orders or fewer.', fa: '★★★ با {0} دستور یا کمتر.' },
    ic_wall: { en: 'Bump! There is no road there. Look at the highlighted order.', fa: 'آخ! آنجا راه نیست. دستورِ روشن‌شده را ببین.' }, ic_water: { en: 'Splash! The robot fell into water.', fa: 'شلپ! ربات افتاد توی آب.' },
    ic_short: { en: 'The orders ran out: {0} of {1} stars taken.', fa: 'دستورها تمام شد: {0} از {1} ستاره جمع شد.' }, ic_long: { en: 'The robot is going round and round without finishing.', fa: 'ربات دور خودش می‌چرخد و تمام نمی‌کند.' }, ic_empty: { en: 'First add an order.', fa: 'اول یک دستور بگذار.' },
    ic_text: { en: 'The same program in words (like Python)', fa: 'همین برنامه به زبان نوشتاری (شبیه پایتون)' }, ic_board: { en: 'Game board', fa: 'صفحهٔ بازی' }, ic_count: { en: 'orders: {0} · ★★★ up to {1}', fa: 'دستورها: {0} · ★★★ تا {1}' }, ic_level: { en: 'Level {0}', fa: 'مرحلهٔ {0}' }, ic_full: { en: 'That is enough orders. Try a repeat box.', fa: 'دستورها خیلی زیاد شد. از جعبهٔ تکرار کمک بگیر.' }
  });
  var ICON = { F: '⬆', L: '↺', R: '↻', J: '⤴' }, S = { id: null, main: [], mine: [], target: null, history: [], run: null, at: 0, timer: 0, fast: false, els: null, angle: 0 };

  function store() { var s = App.save.icons; if (!s.stars) s.stars = {}; if (!s.prog) s.prog = {}; return s; }
  function level() { return I.LEVELS.filter(function (l) { return l.id === S.id; })[0]; }
  function open(k) { return k === 0 || App.save.unlockAll || (store().stars[I.LEVELS[k - 1].id] || 0) > 0 || (store().stars[I.LEVELS[k].id] || 0) > 0; }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  // a saved program may have been edited by hand: keep only well-formed orders
  function clean(list, depth) {
    if (!Array.isArray(list) || depth > 6) return [];
    return list.slice(0, 60).map(function (x) {
      if (x === 'F' || x === 'L' || x === 'R' || x === 'J') return x;
      if (!x || typeof x !== 'object') return null;
      if (x.r) return { r: Math.min(9, Math.max(2, x.r | 0)), b: clean(x.b, depth + 1) };
      if (x.c) return { c: 1 };
      if (x.u) return { u: clean(x.u, depth + 1) };
      if (x.i === 'ahead' || x.i === 'water' || x.i === 'left') return { i: x.i, t: clean(x.t, depth + 1), e: clean(x.e, depth + 1) };
      return null;
    }).filter(Boolean);
  }
  function load(id) {
    halt(); S.id = id; var p = store().prog[id] || {};
    S.main = clean(p.m, 0); S.mine = clean(p.a, 0); S.target = S.main; S.history = []; S.run = null; S.angle = null;
  }
  function keep() { store().prog[S.id] = { m: S.main, a: S.mine }; store().last = S.id; App.persist(); }
  function remember() { S.history.push(copy({ m: S.main, a: S.mine })); if (S.history.length > 40) S.history.shift(); }
  // after undo or load the lists are new objects, so the selected box falls back to the main program
  function change(fn) { halt(); S.run = null; remember(); fn(); keep(); refresh(); }

  // ------------------------------------------------------------ the board (our own little robot, drawn here)
  var C = 44;
  function starShape(x, y) {
    var p = [], k; for (k = 0; k < 10; k++) { var r = k % 2 ? 6 : 14, a = Math.PI * k / 5 - Math.PI / 2; p.push((x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1)); }
    return '<polygon class="ic-star" points="' + p.join(' ') + '"/>';
  }
  function boardSvg(w) {
    var out = [];
    w.cells.forEach(function (row, y) {
      for (var x = 0; x < w.w; x++) {
        var c = row[x] || '#', X = x * C, Y = y * C;
        if (c === '#') out.push('<rect class="ic-rock" x="' + (X + 4) + '" y="' + (Y + 4) + '" width="' + (C - 8) + '" height="' + (C - 8) + '" rx="12"/>');
        else if (c === '~') out.push('<rect class="ic-water" x="' + (X + 1) + '" y="' + (Y + 1) + '" width="' + (C - 2) + '" height="' + (C - 2) + '" rx="6"/><path class="ic-wave" d="M' + (X + 9) + ' ' + (Y + 18) + 'q6 -6 13 0t13 0M' + (X + 9) + ' ' + (Y + 30) + 'q6 -6 13 0t13 0"/>');
        else out.push('<rect class="ic-floor" x="' + (X + 1) + '" y="' + (Y + 1) + '" width="' + (C - 2) + '" height="' + (C - 2) + '" rx="6"/>' + (c === '*' ? '<g data-ic-star="' + x + ',' + y + '">' + starShape(X + C / 2, Y + C / 2) + '</g>' : ''));
      }
    });
    out.push('<g class="ic-bot" data-ic-bot="1"><rect x="-15" y="-15" width="30" height="30" rx="9"/><circle cx="6" cy="-6" r="3.6"/><circle cx="6" cy="6" r="3.6"/><path d="M15 -7L22 0L15 7z"/><rect class="ic-wheel" x="-11" y="-19" width="16" height="5" rx="2"/><rect class="ic-wheel" x="-11" y="14" width="16" height="5" rx="2"/></g>');
    return '<svg class="ic-svg" direction="ltr" role="img" aria-label="' + t('ic_board') + '" viewBox="0 0 ' + w.w * C + ' ' + w.h * C + '" style="max-width:' + w.w * 62 + 'px">' + out.join('') + '</svg>';
  }
  function place(x, y, d) {
    var bot = S.els && S.els.board.querySelector('[data-ic-bot]'); if (!bot) return;
    var want = d * 90; if (S.angle === null) S.angle = want; else S.angle += ((want - S.angle) % 360 + 540) % 360 - 180; // turn the short way
    bot.style.transform = 'translate(' + (x * C + C / 2) + 'px,' + (y * C + C / 2) + 'px) rotate(' + S.angle + 'deg)';
    bot.setAttribute('data-ic-bot', x + ',' + y + ',' + d);
  }
  function resetBoard() { var w = I.world(level()); S.angle = null; S.els.board.innerHTML = boardSvg(w); place(w.x, w.y, w.d); }

  // ------------------------------------------------------------ running
  function halt() { if (S.timer) { clearInterval(S.timer); S.timer = 0; } }
  function mark(id) {
    var box = S.els.prog, old = box.querySelectorAll('.ic-now'), i; for (i = 0; i < old.length; i++) old[i].classList.remove('ic-now');
    var el = id != null && box.querySelector('[data-ic-id="' + id + '"]'); if (el) el.classList.add('ic-now');
  }
  function ready() {
    if (S.run) return true;
    if (!S.main.length) { say(t('ic_empty'), ''); return false; }
    S.run = I.run(level(), S.main, S.mine); S.at = 0; resetBoard(); say('', ''); return true;
  }
  function tick() {
    var r = S.run; if (!r) return halt();
    if (S.at < r.steps.length) {
      var s = r.steps[S.at++]; place(s.x, s.y, s.d); mark(s.id);
      s.taken.forEach(function (k) { var e = S.els.board.querySelector('[data-ic-star="' + k + '"]'); if (e && !e.classList.contains('gone')) { e.classList.add('gone'); App.sfx('click'); } });
    }
    if (S.at >= r.steps.length) finish();
  }
  function finish() {
    halt(); var r = S.run; S.run = null; S.els.go.textContent = t('ic_go');
    var l = level(), got = I.stars(l, r, S.main, S.mine), used = I.size(S.main) + (I.usesMine(S.main) ? I.size(S.mine) : 0);
    if (r.end === 'win') {
      var old = store().stars[l.id] || 0; if (got > old) { store().stars[l.id] = got; App.persist(); }
      var k = I.LEVELS.indexOf(l);
      say(t('ic_win', '★★★'.slice(0, got) + '☆☆☆'.slice(got), App.num(used)) + (got < 3 ? ' ' + t('ic_shorter', App.num(l.par)) : ''), 'ok', k < I.LEVELS.length - 1 ? I.LEVELS[k + 1].id : null);
      strip(); App.won(got, old);
    } else {
      say(r.end === 'short' ? t('ic_short', App.num(r.got), App.num(r.total)) : t('ic_' + r.end), 'no');
      S.els.board.firstChild.classList.add(r.end === 'water' ? 'ic-wet' : 'ic-oops'); App.sfx('fail');
    }
  }
  function go() {
    if (S.timer) { halt(); S.run = null; S.els.go.textContent = t('ic_go'); resetBoard(); mark(null); return; }
    S.run = null; if (!ready()) return;
    S.els.go.textContent = t('ic_stop'); S.timer = setInterval(function () { if (!document.body.contains(S.els.board)) return halt(); tick(); }, S.fast ? 140 : 430);
    if (S.els.board.scrollIntoView && S.els.board.getBoundingClientRect().top < 0) S.els.board.scrollIntoView({ block: 'nearest' });
  }
  function step() { if (S.timer) { halt(); S.els.go.textContent = t('ic_go'); } if (ready()) tick(); }

  // ------------------------------------------------------------ the program
  function say(text, cls, next) {
    var m = S.els.msg; m.innerHTML = ''; m.className = 'ic-msg ' + cls;
    if (text) m.appendChild(h('span', { text: text }));
    if (next) m.appendChild(h('button', { class: 'primary', 'data-ic-next': next, text: t('ic_next'), onclick: function () { load(next); mountInside(); window.scrollTo(0, 0); } }));
  }
  function count() { return I.size(S.main) + I.size(S.mine); }
  function add(node) {
    if (count() >= 60) return say(t('ic_full'), 'no');
    var into = S.target;
    change(function () { into.push(node); if (node.b) S.target = node.b; else if (node.u) S.target = node.u; else if (node.t) S.target = node.t; });
    App.sfx('click');
  }
  function drawList(list, path, label) {
    var box = h('div', { class: 'ic-list' + (list === S.target ? ' sel' : ''), 'data-ic-list': path || 'main', onclick: function (e) { e.stopPropagation(); if (S.target !== list) { S.target = list; refresh(); } } });
    if (label) box.appendChild(h('span', { class: 'ic-lab', text: label }));
    list.forEach(function (x, k) {
      var id = path + k, remove = function (e) { e.stopPropagation(); change(function () { list.splice(k, 1); S.target = list; }); };
      if (typeof x === 'string') box.appendChild(h('button', { class: 'ic-op', 'data-ic-id': id, 'data-ic-op': x, title: t('ic_' + x), 'aria-label': t('ic_' + x), text: ICON[x], onclick: remove }));
      else if (x.c) box.appendChild(h('button', { class: 'ic-op mine', 'data-ic-id': id, 'data-ic-op': 'call', title: t('ic_call'), 'aria-label': t('ic_call'), text: '🟣', onclick: remove }));
      else {
        var head = h('div', { class: 'ic-head' }), block = h('div', { class: 'ic-block ' + (x.r ? 'rep' : x.u ? 'until' : 'cond'), 'data-ic-id': id }, head);
        if (x.r) head.appendChild(h('button', { class: 'ic-n', 'data-ic-n': x.r, text: '🔁 ' + App.num(x.r) + ' ' + t('ic_times'), onclick: function (e) { e.stopPropagation(); change(function () { x.r = x.r >= 9 ? 2 : x.r + 1; }); } }));
        else head.appendChild(h('b', { text: x.u ? '🔂 ' + t('ic_until') : '❓ ' + t('ic_if_' + x.i) }));
        head.appendChild(h('button', { class: 'ic-x', 'data-ic-del': id, 'aria-label': '✕', text: '✕', onclick: remove }));
        if (x.r) block.appendChild(drawList(x.b, id + '.b.'));
        else if (x.u) block.appendChild(drawList(x.u, id + '.u.'));
        else { block.appendChild(drawList(x.t, id + '.t.')); block.appendChild(drawList(x.e, id + '.e.', t('ic_else'))); }
        box.appendChild(block);
      }
    });
    if (!list.length) box.appendChild(h('span', { class: 'ic-empty', text: '＋' }));
    return box;
  }
  function refresh() {
    var E = S.els, l = level(); if (!E) return;
    // a box that no longer exists cannot stay selected
    var found = false; (function seek(list) { if (list === S.target) found = true; list.forEach(function (x) { if (typeof x !== 'string') [x.b, x.u, x.t, x.e].forEach(function (s) { if (s) seek(s); }); }); })(S.main);
    if (!found && S.target !== S.mine) S.target = S.main;
    E.prog.innerHTML = '';
    E.prog.appendChild(h('div', { class: 'ic-title' }, h('b', { text: t('ic_program') }), h('span', { class: 'dim', 'data-ic-count': String(count()), text: t('ic_count', App.num(count()), App.num(l.par)) })));
    E.prog.appendChild(drawList(S.main, ''));
    if (l.allow.indexOf('mine') >= 0) { E.prog.appendChild(h('div', { class: 'ic-title' }, h('b', { text: '🟣 ' + t('ic_mine') }))); E.prog.appendChild(drawList(S.mine, 'A.')); }
    E.go.textContent = t('ic_go');
    E.code.textContent = I.toText(S.main, S.mine);
    resetBoard(); say('', '');
  }
  function palette(l) {
    return h('div', { class: 'ic-pal' }, l.allow.map(function (a) {
      var icon, label, make, cls = 'ic-key';
      if (ICON[a]) { icon = ICON[a]; label = t('ic_' + a); make = function () { return a; }; }
      else if (a === 'rep') { icon = '🔁'; label = t('ic_rep'); cls += ' rep'; make = function () { return { r: 2, b: [] }; }; }
      else if (a === 'mine') { icon = '🟣'; label = t('ic_call'); cls += ' mine'; make = function () { return { c: 1 }; }; }
      else if (a === 'until') { icon = '🔂'; label = t('ic_until'); cls += ' until'; make = function () { return { u: [] }; }; }
      else { var c = a.slice(3); icon = { ahead: '❓⬆', water: '❓💧', left: '❓↺' }[c]; label = t('ic_if_' + c); cls += ' cond'; make = function () { return { i: c, t: [], e: [] }; }; }
      return h('button', { class: cls, 'data-ic-add': a, onclick: function () { add(make()); } }, h('span', { class: 'ic-ico', 'aria-hidden': 'true', text: icon }), h('span', { text: label }));
    }));
  }
  function strip() {
    var E = S.els; E.strip.innerHTML = '';
    I.CHAPTERS.forEach(function (ch) {
      var row = h('div', { class: 'ic-chap' }, h('span', { class: 'ic-chname', text: ch.name[App.lang] }));
      I.LEVELS.forEach(function (l, k) {
        if (l.ch !== ch.id) return;
        var st = store().stars[l.id] || 0;
        row.appendChild(h('button', { class: 'ic-lv' + (l.id === S.id ? ' on' : '') + (st ? ' done' : ''), 'data-ic-level': l.id, disabled: !open(k), 'aria-label': t('ic_level', App.num(k + 1)) + ' · ' + l.title[App.lang], onclick: function () { load(l.id); mountInside(); } },
          h('b', { text: App.num(k + 1) }), h('small', { text: st ? '★★★'.slice(0, st) : open(k) ? '·' : '🔒' })));
      });
      E.strip.appendChild(row);
    });
  }
  function mountInside() {
    var el = S.host, l = level(), k = I.LEVELS.indexOf(l), ch = I.CHAPTERS[l.ch - 1], E = S.els = {};
    el.innerHTML = '';
    E.strip = h('div', { class: 'ic-strip' }); E.board = h('div', { class: 'ic-board' }); E.prog = h('div', { class: 'ic-prog' }); E.msg = h('div', { 'aria-live': 'polite' }); E.code = h('pre', { class: 'ic-code', dir: 'ltr' });
    E.go = h('button', { class: 'primary', 'data-ic-run': '1', onclick: go });
    var speed = h('button', { class: 'ghost', 'data-ic-speed': '1', text: t(S.fast ? 'ic_fast' : 'ic_slow'), onclick: function () { S.fast = !S.fast; speed.textContent = t(S.fast ? 'ic_fast' : 'ic_slow'); if (S.timer) { go(); go(); } } });
    var tip = h('div', { class: 'ic-tip', hidden: true, 'data-ic-tip': '1' }, h('p', { text: l.tip[App.lang] }),
      h('button', { class: 'ghost', 'data-ic-solve': '1', text: t('ic_solve'), onclick: function () { change(function () { S.main = copy(l.main); S.mine = copy(l.mine); S.target = S.main; }); } }));
    el.appendChild(h('div', { class: 'panel ic' }, E.strip,
      h('div', { class: 'ic-grid' },
        h('div', { class: 'ic-left' },
          h('h3', { class: 'ic-name', 'data-ic-name': l.id, text: App.num(k + 1) + '. ' + l.title[App.lang] }),
          I.LEVELS[k - 1] && I.LEVELS[k - 1].ch === l.ch ? null : h('p', { class: 'ic-intro', text: ch.intro[App.lang] }),
          E.board,
          h('div', { class: 'row wrap ic-ctl' }, E.go, h('button', { 'data-ic-step': '1', text: t('ic_step'), onclick: step }), speed, h('button', { class: 'ghost', 'data-ic-hint': '1', text: t('ic_hint'), onclick: function () { tip.hidden = !tip.hidden; } })),
          tip, E.msg),
        h('div', { class: 'ic-right' },
          palette(l), E.prog,
          h('div', { class: 'row wrap ic-ctl' },
            h('button', { class: 'ghost', 'data-ic-undo': '1', text: t('ic_undo'), onclick: function () { var was = S.history.pop(); if (!was) return; halt(); S.run = null; S.main = was.m; S.mine = was.a; S.target = S.main; keep(); refresh(); } }),
            h('button', { class: 'ghost', 'data-ic-clear': '1', text: t('ic_clear'), onclick: function () { if (count()) change(function () { S.main = []; S.mine = []; S.target = S.main; }); } })),
          h('p', { class: 'dim ic-how', text: t('ic_main_h') }),
          h('details', {}, h('summary', { text: t('ic_text') }), E.code)))));
    strip(); refresh();
    var on = E.strip.querySelector('.on'); if (on && E.strip.scrollWidth > E.strip.clientWidth) E.strip.scrollLeft += on.getBoundingClientRect().left - E.strip.getBoundingClientRect().left - E.strip.clientWidth / 2;
  }
  function mount(el) {
    halt(); S.host = el;
    if (!S.id) { var next = I.LEVELS.filter(function (l, k) { return open(k) && !(store().stars[l.id] > 0); })[0]; S.id = (next || I.LEVELS[0]).id; }
    load(S.id); mountInside();
  }
  App.iconLab = { mount: mount };
})();
