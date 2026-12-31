/* ui_story.js — the story screen: a computer that gains its parts as the core missions are solved. Rules in story.js. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, S = window.Story, M = window.Missions;
  App.addStr({
    tab_story: { en: 'Build', fa: 'ساخت' },
    st_title: { en: 'Build your own computer', fa: 'کامپیوتر خودت را بساز' },
    st_intro: { en: 'Solve the missions in order. Each finished chapter puts a new part on your board, until the computer runs a game.', fa: 'مأموریت‌ها را به‌ترتیب حل کن. هر فصلِ تمام‌شده قطعه‌ای تازه روی بردت می‌گذارد، تا کامپیوتر بازی اجرا کند.' },
    st_parts: { en: '{0} of {1} parts built', fa: '{0} از {1} قطعه ساخته شده' },
    st_go: { en: '▶ Next: {0}', fa: '▶ بعدی: {0}' },
    st_done: { en: '🎉 Your computer is complete. You built it from single gates.', fa: '🎉 کامپیوترت کامل شد. آن را از گیت‌های تکی ساختی.' },
    st_built: { en: 'Built', fa: 'ساخته شد' },
    st_new: { en: 'New part on your computer: {0}', fa: 'قطعهٔ تازه روی کامپیوترت: {0}' },
    st_board: { en: 'Your computer', fa: 'کامپیوتر تو' }
  });
  function solved(tab, id) { var p = (tab === 'cpu' ? App.save.cpu : App.save.logic)[id]; return !!(p && p.stars > 0); }
  function progress() { return S.progress(solved); }
  function list(tab) { return tab === 'cpu' ? M.CPU : M.LOGIC; }
  function mission(tab, id) { return list(tab).filter(function (m) { return m.id === id; })[0]; }
  function open(tab, id) {
    if (tab === 'cpu') App.save.lastCpu = id; else App.save.lastLogic = id;
    App.sfx('click'); App.setTab(tab);
  }
  // one slot per part on the motherboard: x, y, w, h
  var SLOTS = { gates: [14, 14, 92, 46], adder: [114, 14, 62, 46], control: [184, 14, 122, 46], memory: [14, 68, 92, 92], cpu: [114, 68, 92, 92], blocks: [214, 68, 92, 42], game: [214, 118, 92, 42] };
  var TAGS = { gates: 'NAND', adder: 'A+B', control: 'MUX =', memory: 'FLIP-FLOP', cpu: 'CPU', blocks: 'ALU RAM', game: 'PONG ▮●▮' };
  function board(p) {
    var s = '<svg class="st-board" viewBox="0 0 320 174" role="img" aria-label="' + t('st_board') + ': ' + t('st_parts', App.num(p.built), App.num(p.parts.length)) + '" dir="ltr">' +
      '<rect class="pcb" x="2" y="2" width="316" height="170" rx="10"/><path class="trace" d="M60 60V68 M145 60V68 M245 60V68 M106 37H114 M176 37H184 M106 114H114 M206 89H214 M206 139H214"/>';
    p.parts.forEach(function (x) {
      var id = x.chapter.id, r = SLOTS[id], cls = x.built ? 'built' : x.done ? 'partly' : 'empty';
      s += '<g class="slot ' + cls + '" data-st-slot="' + id + '"><rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" rx="5"/>' +
        '<text x="' + (r[0] + r[2] / 2) + '" y="' + (r[1] + r[3] / 2 + 4) + '" text-anchor="middle">' + (x.built || x.done ? TAGS[id] : '?') + '</text>' +
        (x.done && !x.built ? '<rect class="bar" x="' + (r[0] + 6) + '" y="' + (r[1] + r[3] - 7) + '" width="' + ((r[2] - 12) * x.done / x.total) + '" height="3"/>' : '') + '</g>';
    });
    return h('div', { class: 'st-wrap', html: s + '</svg>' });
  }
  function mount(main) {
    var p = progress(), lang = App.lang, box = h('div', { class: 'st' });
    box.appendChild(h('div', { class: 'panel' }, board(p), h('b', { 'data-st-count': String(p.built), text: t('st_parts', App.num(p.built), App.num(p.parts.length)) }),
      p.finished ? h('p', { 'data-st-done': '1', class: 'msg ok', text: t('st_done') })
        : h('button', { class: 'primary big', 'data-st-next': p.current.chapter.tab + ':' + p.current.next, text: t('st_go', p.current.next + ' · ' + mission(p.current.chapter.tab, p.current.next).title[lang]), onclick: function () { open(p.current.chapter.tab, p.current.next); } }),
      h('p', { class: 'dim', text: t('st_intro') })));
    p.parts.forEach(function (x, i) {
      var c = x.chapter, now = p.current === x;
      var d = h('details', { class: 'panel st-ch' + (x.built ? ' built' : ''), 'data-st-ch': c.id },
        h('summary', null, h('b', { text: (i + 1) + '. ' + c.name[lang] }), h('span', { class: 'mstars', text: x.built ? '✓ ' + t('st_built') : x.done + '/' + x.total })),
        h('p', { class: 'dim', text: c.why[lang] }),
        h('div', { class: 'row wrap' }, c.ids.map(function (id) {
          var L = list(c.tab), ix = L.indexOf(mission(c.tab, id)), ok = M.isUnlocked(L, ix, function (k) { var v = (c.tab === 'cpu' ? App.save.cpu : App.save.logic)[k]; return v ? v.stars : 0; }, App.save.unlockAll);
          return h('button', { class: 'ghost', 'data-st-m': c.tab + ':' + id, disabled: !ok && !solved(c.tab, id), text: (solved(c.tab, id) ? '✓ ' : ok ? '' : '🔒 ') + id + ' · ' + L[ix].title[lang], onclick: function () { open(c.tab, id); } });
        })));
      if (now) d.open = true;
      box.appendChild(d);
    });
    main.appendChild(box);
  }
  // after a win: say which part was just built. An older save records what it already has, silently.
  function check() {
    var st = App.save.story = App.save.story || {}, first = !st.seen, p = progress();
    if (first) st.seen = {};
    var fresh = p.parts.filter(function (x) { return x.built && !st.seen[x.chapter.id]; });
    if (!fresh.length) return;
    fresh.forEach(function (x) { st.seen[x.chapter.id] = 1; });
    App.persist();
    if (first && p.built > 1 || App.save.calm) return;
    fresh.forEach(function (x, i) { setTimeout(function () { App.toast('🖥 ' + t('st_new', x.chapter.name[App.lang])); App.sfx('ok'); }, 2200 + i * 1600); });
  }
  App.story = { mount: mount, check: check, progress: progress };
})();
