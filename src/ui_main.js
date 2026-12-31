/* ui_main.js — app shell: header, tabs, roadmap, language, save/load. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, Missions = window.Missions;
  var root;

  function progress(kind, era) {
    var list = (kind === 'cpu' ? Missions.CPU : Missions.LOGIC.filter(function (m) { return m.era === era; })).filter(function (m) { return !m.optional; });
    var done = 0, stars = 0, max = kind === 'cpu' ? 3 : 2;
    list.forEach(function (m) {
      var p = (kind === 'cpu' ? App.save.cpu : App.save.logic)[m.id];
      if (p && p.stars > 0) { done++; stars += p.stars; }
    });
    return { done: done, total: list.length, stars: stars, max: list.length * max };
  }

  // ---- what to do next ----
  function lStars(id) { var p = App.save.logic[id]; return p ? p.stars : 0; }
  function cStars(id) { var p = App.save.cpu[id]; return p ? p.stars : 0; }
  function sumStars(o) { var s = 0, k; o = o || {}; for (k in o) s += +o[k] || 0; return s; }
  App.WORLDS = [
    { id: 'hw', icon: '🔌', tabs: ['logic', 'quick', 'cpu', 'mach'] },
    { id: 'sw', icon: '💻', tabs: ['icons', 'codeschool', 'asmschool', 'chal', 'contest', 'bughunt', 'chip8'] },
    { id: 'ctl', icon: '🤖', tabs: ['plc', 'robot', 'cluster'] },
    { id: 'mk', icon: '🎮', tabs: ['arcade', 'gfx', 'console', 'computer'] }
  ];
  App.worldOf = function (tab) { var r = null; App.WORLDS.forEach(function (w) { if (w.tabs.indexOf(tab) >= 0) r = w.id; }); return r; };
  var FREE_TABS = ['chal', 'contest', 'mach', 'plc', 'robot', 'cluster', 'console', 'computer'];
  function moduleStars(tab) {
    var S = App.save;
    switch (tab) {
      case 'quick': return S.quick && S.quick.stars || 0;
      case 'icons': return sumStars(S.icons && S.icons.stars);
      case 'asmschool': return sumStars(S.asmschool && S.asmschool.stars);
      case 'codeschool': return sumStars(S.codeschool && S.codeschool.stars);
      case 'bughunt': return sumStars(S.bugs && S.bugs.stars);
      case 'mach': return sumStars(S.mach && S.mach.stars);
      case 'plc': return sumStars(S.plc && S.plc.stars);
      case 'robot': return sumStars(S.robot && S.robot.stars);
      case 'cluster': return sumStars(S.cluster && S.cluster.stars);
      case 'computer': return sumStars(S.comp && S.comp.stars);
      case 'console': return (S.con && S.con.stars || 0) + sumStars(S.con && S.con.gstars);
      case 'contest': { var n = 0, c = S.contest || {}, k; for (k in c) if (c[k] && c[k].best > 0) n++; return n; }
      case 'chal': return Object.keys(S.chal || {}).length;
    }
    return 0;
  }
  App.moduleStars = moduleStars;
  // the next thing to play: first unlocked unfinished logic mission, then CPU mission, then the least-played other tab
  App.nextStep = function () {
    var L = Missions.LOGIC, C = Missions.CPU, i;
    for (i = 0; i < L.length; i++) {
      if (L[i].optional || lStars(L[i].id) > 0) continue;
      if (Missions.isUnlocked(L, i, lStars, App.save.unlockAll)) return { tab: 'logic', id: L[i].id, title: L[i].id + ' · ' + L[i].title[App.lang], first: !Object.keys(App.save.logic).length };
    }
    for (i = 0; i < C.length; i++) {
      if (C[i].optional || cStars(C[i].id) > 0) continue;
      if (Missions.isUnlocked(C, i, cStars, App.save.unlockAll)) return { tab: 'cpu', id: C[i].id, title: C[i].id + ' · ' + C[i].title[App.lang] };
    }
    var best = null; FREE_TABS.forEach(function (k) { var q = moduleStars(k); if (best === null || q < best.q) best = { tab: k, q: q }; });
    return { tab: best.tab, id: null, title: t('tab_' + best.tab), free: true };
  };
  function goNext(st) {
    if (st.tab === 'logic') App.save.lastLogic = st.id; else if (st.tab === 'cpu') App.save.lastCpu = st.id;
    setTab(st.tab);
  }



  // ---- G5: profile card, titles, achievements ----
  App.checkAch = function () {
    if (App.story) App.story.check();
    if (!window.Profile) return;
    var S = App.save, first = !S.ach;
    if (first) S.ach = {};
    var fresh = window.Profile.fresh(S);
    if (!fresh.length) return;
    fresh.forEach(function (x) { S.ach[x.id] = 1; });
    App.persist();
    if (first || S.calm) return; // an older save: record what is already earned without a flood of toasts
    fresh.forEach(function (x, i) { setTimeout(function () { App.toast('🏆 ' + t('ach_new') + ': ' + x.icon + ' ' + x[App.lang]); App.sfx('ok'); }, 900 + i * 1600); });
  };

  // Teacher view: load the exported files of several students and compare them (everything stays in this browser).
  function classReportBox() {
    var R = window.Research, out = h('div', { 'data-class-out': '1', style: 'margin-top:8px;overflow-x:auto' }), docs = [];
    function num(x) { return x === null || x === undefined ? '—' : String(x); }
    function paint() {
      out.innerHTML = '';
      if (!docs.length) return;
      var r = R.classReport(docs);
      out.appendChild(h('div', { class: 'dim', style: 'font-size:.85rem', 'data-class-n': r.students.length, text: t('cr_loaded').replace('{n}', r.students.length) + (r.skipped ? ' · ' + t('cr_skipped').replace('{n}', r.skipped) : '') }));
      var ts = h('table', { class: 'tbl' }, h('tr', null, ['cr_student', 'cr_start', 'cr_min', 'cr_solved', 'cr_stars', 'cr_hints'].map(function (k) { return h('th', { text: t(k) }); })));
      r.students.forEach(function (x) { ts.appendChild(h('tr', null, [x.id, x.start, x.minutes, x.solved + '/' + x.attempted, x.stars, x.hints].map(function (v) { return h('td', { class: 'm', text: String(v) }); }))); });
      var tm = h('table', { class: 'tbl' }, h('tr', null, ['cr_mission', 'cr_tried', 'cr_ok', 'cr_avgh', 'cr_med', ''].map(function (k) { return h('th', { text: k ? t(k) : '' }); })));
      r.missions.forEach(function (x) {
        tm.appendChild(h('tr', { class: x.stuck ? 'fail' : '', 'data-class-m': x.tab + ':' + x.m }, [x.tab + ' · ' + x.m, x.attempted, x.solved, x.avgHints, num(x.medianSolveSeconds)].map(function (v) { return h('td', { class: 'm', text: String(v) }); }), h('td', { title: t('cr_stuck'), text: x.stuck ? '⚠' : '' })));
      });
      out.appendChild(ts); out.appendChild(h('div', { style: 'height:8px' })); out.appendChild(tm);
      out.appendChild(h('button', { class: 'ghost', 'data-class-csv': '1', style: 'margin-top:8px', text: '⬇ CSV', onclick: function () {
        try { var blob = new Blob([R.classCSV(docs)], { type: 'text/csv' }), a = h('a', { href: URL.createObjectURL(blob), download: 'cpu-forge-class.csv' }); document.body.appendChild(a); a.click(); document.body.removeChild(a); } catch (e) { App.toast('export failed'); }
      } }));
    }
    var inp = h('input', { type: 'file', accept: '.json,application/json', multiple: true, 'aria-label': App.t('a11y_classfile'), 'data-class-file': '1', onchange: function (e) {
      var files = Array.prototype.slice.call(e.target.files || [], 0, 60), left = files.length; docs = [];
      if (!left) { paint(); return; }
      files.forEach(function (f) {
        if (f.size > 2000000) { docs.push(null); if (!--left) paint(); return; }
        var fr = new FileReader();
        fr.onload = function () { try { docs.push(JSON.parse(fr.result)); } catch (x) { docs.push(null); } if (!--left) paint(); };
        fr.onerror = function () { docs.push(null); if (!--left) paint(); };
        fr.readAsText(f);
      });
    } });
    return h('details', { 'data-class': '1', style: 'margin-top:8px' }, h('summary', { text: '📊 ' + t('cr_title') }),
      h('p', { class: 'dim', style: 'font-size:.85rem;margin:6px 0', text: t('cr_about') }), inp, out);
  }
  function researchPanel() {
    if (!window.Research) return null;
    var R = window.Research, on = !!App.save.research && App.save.research.rec !== false, has = !!App.save.research, n = has ? App.save.research.events.length : 0;
    function btn(key, fn, cls, attr) { var b = h('button', { class: cls || 'ghost', text: t(key), onclick: fn }); if (attr) b.setAttribute(attr, '1'); return b; }
    var row = h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:6px' });
    if (!on) row.appendChild(btn('rs_on', function () { if (!App.save.research) App.save.research = R.create(Date.now()); App.save.research.rec = true; App.persist(); render(); }, 'primary', 'data-rs-on'));
    else row.appendChild(btn('rs_off', function () { App.save.research.rec = false; App.persist(); render(); }, 'ghost', 'data-rs-off'));
    if (has) {
      row.appendChild(btn('rs_export', function () {
        try { var blob = new Blob([JSON.stringify(R.exportDoc(App.save.research, Date.now()), null, 1)], { type: 'application/json' });
          var a = h('a', { href: URL.createObjectURL(blob), download: 'cpu-forge-research-' + App.save.research.id + '.json' }); document.body.appendChild(a); a.click(); document.body.removeChild(a);
        } catch (e) { App.toast('export failed'); }
      }, 'ghost', 'data-rs-export'));
      row.appendChild(btn('rs_clear', function () { if (window.confirm(t('rs_confirm'))) { delete App.save.research; App.persist(); render(); } }, 'ghost', 'data-rs-clear'));
    }
    var stateEl = h('div', { class: 'mono', 'data-rs-state': n });
    function paint() { var c = App.save.research ? App.save.research.events.length : 0; stateEl.setAttribute('data-rs-state', c); stateEl.textContent = on ? t('rs_state_on').replace('{n}', c) : (has ? t('rs_state_off') + ' · ' + c : t('rs_state_off')); }
    paint();
    return h('details', { 'data-research': on ? 'on' : 'off', ontoggle: paint }, h('summary', { text: t('rs_title') }),
      h('p', { class: 'dim', style: 'font-size:.85rem;margin:6px 0', text: t('rs_about') }), stateEl, row, classReportBox());
  }
  // Shareable progress card (PNG): rank, stars and the achievement icons. No name, no personal data.
  function drawCard(P) {
    var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d'), fa = App.lang === 'fa', font = getComputedStyle(document.body).fontFamily || 'sans-serif';
    var acc = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#4cc9f0';
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1117'); g.addColorStop(1, '#16202e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = acc; x.globalAlpha = .12; x.beginPath(); x.arc(W - 120, 160, 360, 0, 7); x.fill(); x.globalAlpha = 1;
    x.direction = fa ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = acc; x.font = '700 64px ' + font; x.fillText('⚙ ' + t('title'), W / 2, 130);
    x.fillStyle = '#9fb0c3'; x.font = '34px ' + font; x.fillText(t('tagline'), W / 2, 196);
    x.fillStyle = '#fff'; x.font = '700 110px ' + font; x.fillText(P.title[App.lang], W / 2, 360);
    x.fillStyle = '#9fb0c3'; x.font = '40px ' + font; x.fillText(t('pf_title'), W / 2, 270);
    x.fillStyle = '#ffd166'; x.font = '700 92px ' + font; x.fillText('★ ' + P.total, W / 2 - 170, 520);
    x.fillStyle = acc; x.fillText('🏆 ' + P.got + '/' + P.ach.length, W / 2 + 190, 520);
    var pct = P.next ? Math.max(0, Math.min(1, (P.total - P.title.min) / (P.next.min - P.title.min))) : 1, bx = 140, bw = W - 280;
    x.fillStyle = '#0d1117'; x.fillRect(bx, 610, bw, 22); x.fillStyle = acc; x.fillRect(bx, 610, Math.max(10, bw * pct), 22);
    x.fillStyle = '#9fb0c3'; x.font = '32px ' + font; x.fillText(P.next ? t('pf_next').replace('{n}', P.toNext).replace('{t}', P.next[App.lang]) : t('pf_max'), W / 2, 680);
    var cols = 5, cell = 176, gx = (W - cols * cell) / 2 + cell / 2, gy = 770;
    P.ach.forEach(function (a, i) {
      var cx = gx + (i % cols) * cell, cy = gy + Math.floor(i / cols) * 140;
      x.globalAlpha = a.done ? 1 : .28; x.fillStyle = a.done ? '#1d2b3d' : '#121a26'; x.beginPath(); x.arc(cx, cy, 58, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = '60px ' + font; x.fillText(a.done ? a.icon : '🔒', cx, cy + 4); x.globalAlpha = 1;
    });
    x.fillStyle = '#6b7c93'; x.font = '30px ' + font; x.fillText(new Date().toISOString().slice(0, 10) + ' · CPU Forge', W / 2, H - 60);
    return cv;
  }
  function cardBox(P) {
    var box = h('div', { 'data-card-box': '1', style: 'margin-top:8px' });
    function save(cv) {
      cv.toBlob(function (blob) {
        if (!blob) { App.toast('failed'); return; }
        var file; try { file = new File([blob], 'cpu-forge-card.png', { type: 'image/png' }); } catch (e) { file = null; }
        try { if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'CPU Forge' }).catch(function () { /* cancelled */ }); return; } } catch (e) { /* fall back to a download */ }
        var a = h('a', { href: URL.createObjectURL(blob), download: 'cpu-forge-card.png' }); document.body.appendChild(a); a.click(); document.body.removeChild(a);
      }, 'image/png');
    }
    return h('div', null, h('button', { class: 'ghost', 'data-card-make': '1', text: '🖼 ' + t('card_make'), onclick: function () {
      box.innerHTML = ''; var cv = drawCard(P); cv.setAttribute('data-card', '1'); cv.style.cssText = 'width:100%;max-width:340px;border-radius:12px;border:1px solid var(--line);display:block;margin:6px 0';
      box.appendChild(cv); box.appendChild(h('button', { class: 'primary', 'data-card-save': '1', text: '⬇ ' + t('card_save'), onclick: function () { save(cv); } }));
    } }), box);
  }
  function profileCard() {
    if (!window.Profile) return null;
    var P = window.Profile.compute(App.save), pct = P.next ? Math.max(0, Math.min(100, Math.round((P.total - P.title.min) / (P.next.min - P.title.min) * 100))) : 100;
    var grid = h('div', { class: 'achgrid', 'data-ach-grid': '1' }, P.ach.map(function (a) {
      return h('div', { class: 'ach' + (a.done ? ' on' : ''), 'data-ach': a.id + ':' + (a.done ? 1 : 0), title: a[App.lang] + ' — ' + (App.lang === 'fa' ? a.dfa : a.den) },
        h('span', { class: 'aicon', text: a.done ? a.icon : '🔒' }), h('b', { text: a[App.lang] }), h('span', { class: 'dim', text: App.lang === 'fa' ? a.dfa : a.den }));
    }));
    return h('div', { class: 'panel profile', 'data-profile': P.title.id },
      h('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:wrap;gap:8px' },
        h('h3', { style: 'margin:0', text: '🧑‍🔧 ' + t('pf_title') + ': ' + P.title[App.lang] }),
        h('span', { 'data-pf-total': P.total, text: '★ ' + P.total + ' · 🏆 ' + P.got + '/' + P.ach.length })),
      h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: 'width:' + pct + '%' })),
      h('div', { class: 'dim', style: 'font-size:.85rem;margin:4px 0 8px', text: P.next ? t('pf_next').replace('{n}', P.toNext).replace('{t}', P.next[App.lang]) : t('pf_max') }),
      cardBox(P),
      h('details', { 'data-pf-details': '1' }, h('summary', { text: t('pf_ach') }), grid), researchPanel());
  }


  // ---- G6: daily challenge ----
  App.today = function () { return window.Daily.dateStr(new Date()); };
  App.dailyIds = function () {
    var K = window.Contest, A = window.AsmTrack, ids = [];
    if (K) K.PROBLEMS.forEach(function (p) { ids.push(p.id); });
    if (A) A.PROBLEMS.forEach(function (p) { ids.push(p.id); });
    return ids;
  };
  App.dailyProblem = function (date) {
    var id = window.Daily.pick(date || App.today(), App.dailyIds()), K = window.Contest, A = window.AsmTrack, p = null;
    [K, A].forEach(function (m) { if (m) m.PROBLEMS.forEach(function (q) { if (q.id === id) p = q; }); });
    return p;
  };
  App.dailyDone = function (id) {
    var D = window.Daily, day = App.today(), cur = App.dailyProblem(day);
    if (!cur || cur.id !== id || D.doneToday(App.save.daily, day)) return;
    App.save.daily = D.complete(App.save.daily, day, id); App.persist();
    setTimeout(function () { App.toast('🔥 ' + t('dl_done').replace('{n}', App.num(App.save.daily.streak))); }, 700);
    if (App.checkAch) setTimeout(App.checkAch, 100);
  };
  function dailyCard() {
    if (!window.Daily || !window.Contest) return null;
    var D = window.Daily, day = App.today(), p = App.dailyProblem(day), S = App.save.daily, done = D.doneToday(S, day), live = D.alive(S, day);
    if (!p) return null;
    return h('div', { class: 'panel daily' + (done ? ' done' : ''), 'data-daily': p.id + ':' + (done ? 1 : 0) },
      h('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center' },
        h('h3', { style: 'margin:0', text: '📅 ' + t('dl_title') }),
        h('span', { 'data-dl-streak': live, text: '🔥 ' + t('dl_streak').replace('{n}', App.num(live)) + (S && S.best ? ' · ' + t('dl_best').replace('{n}', App.num(S.best)) : '') })),
      h('p', { style: 'margin:6px 0', text: p.id + ' · ' + p.title[App.lang] }),
      h('div', { class: 'row wrap', style: 'gap:8px;align-items:center' },
        h('button', { class: done ? '' : 'primary', 'data-dl-go': p.id, text: (done ? t('dl_again') : t('dl_go')) + ' →', onclick: function () { App.save.ctOpen = p.id; App.persist(); setTab('contest'); } }),
        h('span', { class: 'dim', text: done ? '✅ ' + t('dl_ok') : t('dl_todo') })));
  }

  // ---- demo reel: real games running on a preset CPU with the reference interpreter ----
  var reel = { timer: null, frames: null };
  function reelData() {
    if (reel.frames) return reel.frames;
    var out = [];
    try {
      var CPU = window.CPU, V = window.Vm8, c = CPU.normalize(CPU.PRESETS.classic8), asm = CPU.assemble(V.REF_INTERP, c, CPU.buildISA(c));
      V.ROMS.slice(0, 3).forEach(function (rom) {
        var r = V.runOnCpu(c, asm, rom, 48);
        if (!r.error && r.frames >= 40) out.push({ name: rom.name[App.lang] || rom.name.en, frames: V.decode(r.out), cpf: Math.round(r.cycles / r.frames), mhz: CPU.cost(c).mhz });
      });
    } catch (e) { out = []; }
    reel.frames = out; return out;
  }
  function stopReel() { if (reel.timer) { clearInterval(reel.timer); reel.timer = null; } }
  function reelCard() {
    var data = reelData(); if (!data.length) return null;
    var cv = h('canvas', { width: 176, height: 176, 'data-reel': '1', role: 'img', 'aria-label': t('rl_title') }), idx = 0, fr = 0, cap = h('div', { class: 'dim', 'data-reel-cap': '1', style: 'unicode-bidi:plaintext;text-align:start' });
    function paint() {
      var g = data[idx], f = g.frames[fr], c = cv.getContext('2d'), s = cv.width / 16, i;
      c.fillStyle = '#06130a'; c.fillRect(0, 0, cv.width, cv.height);
      for (i = 0; i < 256; i++) { c.fillStyle = f && f[i] ? '#7cfc9a' : '#0c2415'; c.fillRect((i % 16) * s + 1, Math.floor(i / 16) * s + 1, s - 2, s - 2); }
      cap.textContent = g.name + ' · Classic-8 · ' + g.cpf + ' ' + t('rl_cpf');
      cv.setAttribute('data-reel', idx + ':' + fr);
    }
    function tick() { fr++; if (fr >= data[idx].frames.length) { fr = 0; idx = (idx + 1) % data.length; } paint(); }
    paint(); stopReel();
    var reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { reduce = false; }
    if (!reduce) reel.timer = setInterval(tick, 110);
    return h('div', { class: 'panel reel', 'data-reel-card': '1' }, h('h3', { text: '🎮 ' + t('rl_title') }),
      h('div', { class: 'row', style: 'align-items:flex-start;gap:14px;flex-wrap:wrap' }, cv,
        h('div', { class: 'grow', style: 'min-width:180px' }, h('p', { style: 'margin:0 0 8px', text: t('rl_text') }), cap,
          h('div', { class: 'row wrap', style: 'margin-top:8px' }, h('button', { 'data-reel-go': 'console', text: t('rl_go') + ' →', onclick: function () { setTab('console'); } }), h('button', { 'data-reel-go': 'computer', text: t('tab_computer') + ' →', onclick: function () { setTab('computer'); } })))));
  }

  function eraCard(n, avail, prog, tab, links, stars) {
    var bar = prog ? h('div', { class: 'bar' }, h('i', { style: 'width:' + (prog.total ? prog.done / prog.total * 100 : 0) + '%' })) : null;
    return h('div', { class: 'era ' + (avail ? 'avail' : 'planned') },
      h('div', { class: 'row' }, h('h2', { class: 'grow', text: t('era' + n) }), h('span', { class: 'tag ' + (avail ? 'ok' : 'soon'), text: avail ? t('rm_available') : t('rm_planned') })),
      h('p', { class: 'dim', style: 'margin:0', text: t('era' + n + 'd') }),
      prog ? h('div', { class: 'dim', style: 'font-size:.82rem' }, prog.done + ' / ' + prog.total + ' ' + t('rm_missions') + '  ·  ' + App.stars(Math.min(prog.stars, 99), 0) + prog.stars + '/' + prog.max + ' ★') : null,
      bar,
      stars != null ? h('div', { class: 'dim', style: 'font-size:.82rem' }, '★ ' + stars) : null,
      avail ? h('div', { class: 'row wrap' }, (links || [[tab, t('rm_open')]]).map(function (l) { return h('button', { class: 'primary', 'data-era-open': l[0], text: l[1] + ' →', onclick: function () { setTab(l[0]); } }); })) : null);
  }

  function roadmap(el) {
    var nx = App.nextStep();
    // one line and the button: the menu below should be in view at once (opening every mission lives in ⚙)
    el.appendChild(h('div', { class: 'panel continue' }, h('p', { class: 'tagline', text: t('tagline') }),
      h('div', { class: 'row wrap' }, h('button', { class: 'primary big', 'data-continue': nx.tab + ':' + (nx.id || ''), text: '▶ ' + t(nx.first ? 'rm_start' : 'rm_continue') + ' — ' + nx.title, onclick: function () { goNext(nx); } }),
        nx.free ? h('span', { class: 'dim', text: t('rm_free') }) : null)));
    var sp = App.story.progress();
    el.appendChild(h('button', { class: 'panel storycard', 'data-story-card': String(sp.built), onclick: function () { App.sfx('click'); setTab('story'); } },
      h('span', { class: 'micon', 'aria-hidden': 'true', text: '🖥' }), h('b', { text: t('st_title') }), h('span', { class: 'mstars', text: t('st_parts', App.num(sp.built), App.num(sp.parts.length)) })));
    el.appendChild(menuGrid());
    var dc = App.save.calm ? null : dailyCard(); if (dc) el.appendChild(dc);
    var pc = App.save.calm ? null : profileCard(); if (pc) el.appendChild(pc);
    var rc = reelCard(); if (rc) el.appendChild(rc);
    el.appendChild(h('details', { class: 'roadbox', 'data-road': '1' }, h('summary', { text: '🗺 ' + t('tab_roadmap') }), h('div', { class: 'eras' },
      eraCard(1, true, progress('logic', 1), 'logic'), eraCard(2, true, progress('logic', 2), 'logic'), eraCard(3, true, progress('cpu'), 'cpu'),
      eraCard(4, true, null, 'mach', null, moduleStars('mach')),
      eraCard(5, true, null, 'plc', [['plc', t('tab_plc')], ['robot', t('tab_robot')], ['cluster', t('tab_cluster')]], moduleStars('plc') + moduleStars('robot') + moduleStars('cluster')),
      eraCard(6, true, null, 'console', [['console', t('tab_console')], ['computer', t('tab_computer')]], moduleStars('console') + moduleStars('computer')))));
    el.appendChild(h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h2', { class: 'grow', text: t('rm_how') }), h('button', { class: 'primary', text: '❓ ' + t('help'), onclick: function () { App.help.open('start'); } })),
      h('p', { class: 'dim', text: t('rm_intro') }),
      h('div', { class: 'howto' }, h('div', { text: t('rm_how1') }), h('div', { text: t('rm_how2') }), h('div', { text: t('rm_how3') }), h('div', { text: t('rm_fde') }))));
  }

  // '?' opens the help from anywhere (outside text fields)
  document.addEventListener('keydown', function (e) {
    var tg = e.target && e.target.tagName;
    if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '?' && App.help && !document.querySelector('.modal')) { App.help.open(); e.preventDefault(); }
  });

  // About block inside the settings menu: who made the game, which version, where the source lives. Data comes from
  // package.json through build.js (window.APP_INFO), so there is one place to edit.
  function aboutBlock() {
    var I = window.APP_INFO || {}, kids = [h('b', { text: 'ⓘ ' + t('about') + ' · ' + (I.name || 'CPU Forge') })];
    if (I.version) kids.push(h('div', { class: 'dim', 'data-about-ver': '1', text: t('about_ver') + ' ' + I.version }));
    if (I.author) kids.push(h('div', { 'data-about-by': '1', text: t('about_by') + ' ' + I.author }));
    if (I.url) kids.push(h('a', { href: I.url, target: '_blank', rel: 'noopener noreferrer', 'data-about-src': '1', style: 'display:block;overflow-wrap:anywhere;color:var(--accent)', text: t('about_src') }));
    if (I.url && I.version) {
      var res = h('div', { 'data-upd-res': '1', 'aria-live': 'polite' }), btn = h('button', { class: 'ghost', 'data-upd-check': '1', text: '🔄 ' + t('upd_check'), onclick: function () { checkUpdate(I, res, btn); } });
      kids.push(btn, res, h('div', { class: 'dim', style: 'font-size:.78rem;line-height:1.5', text: t('upd_note') }));
    }
    return h('div', { class: 'about', 'data-about': '1', style: 'border-top:1px solid var(--line,#2a3342);padding:.5em 0 .6em;margin:.3em 0;font-size:.85rem;line-height:1.7;display:flex;flex-direction:column;gap:.15em' }, kids);
  }
  // newer(a, b): is version a newer than b? ("2.64.0" vs "v2.61.1")
  function vnewer(a, b) {
    var x = String(a).replace(/^v/i, '').split('.'), y = String(b).replace(/^v/i, '').split('.');
    for (var i = 0; i < 3; i++) { var d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0); if (d) return d > 0; }
    return false;
  }
  App.vnewer = vnewer;
  // Manual only: nothing is sent anywhere until the button is pressed.
  function checkUpdate(I, res, btn) {
    var repo = /github\.com\/([^/]+\/[^/#?]+)/.exec(I.url); if (!repo) return;
    res.textContent = t('upd_checking'); btn.disabled = true;
    var done = function () { btn.disabled = false; };
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, to = ctl ? setTimeout(function () { ctl.abort(); }, 8000) : 0;
    fetch('https://api.github.com/repos/' + repo[1].replace(/\.git$/, '') + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) {
        clearTimeout(to); done(); var tag = String((j && j.tag_name) || ''); if (!/\d/.test(tag)) throw new Error('no tag');
        res.textContent = '';
        if (vnewer(tag, I.version)) {
          res.appendChild(document.createTextNode(t('upd_new') + ' ' + tag.replace(/^v/i, '') + ' · '));
          res.appendChild(h('a', { href: I.url + '/releases/latest', target: '_blank', rel: 'noopener noreferrer', 'data-upd-link': '1', style: 'color:var(--accent)', text: t('upd_get') }));
        } else res.textContent = '✓ ' + t('upd_ok') + ' (' + I.version + ')';
      })
      .catch(function () { clearTimeout(to); done(); res.textContent = t('upd_fail'); });
  }
  // "A new version was downloaded" bar (the service worker took over a page that was already open)
  App.reloadNow = function () { if (App.flush) App.flush(); location.reload(); };
  App.showUpdate = function () {
    if (document.querySelector('[data-upd-bar]')) return;
    var bar = h('div', { class: 'updbar', role: 'status', 'data-upd-bar': '1' },
      h('span', { class: 'grow', text: '⬆ ' + t('upd_ready') }),
      h('button', { class: 'primary', 'data-upd-reload': '1', text: t('upd_reload'), onclick: function () { App.reloadNow(); } }),
      h('button', { class: 'ghost', 'data-upd-later': '1', text: t('upd_later'), onclick: function () { bar.remove(); } }));
    document.body.appendChild(bar);
  };
  // the chip mark of the installed app icon (assets/icon.svg); constant markup, no user data
  function logo() {
    var el = document.createElement('span'); el.className = 'logo'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 512 512" width="26" height="26" focusable="false"><rect width="512" height="512" rx="110" fill="#3343ad"/><path d="M196 130V92M196 382v38M130 196H92M382 196h38M256 130V92M256 382v38M130 256H92M382 256h38M316 130V92M316 382v38M130 316H92M382 316h38" stroke="#ffd166" stroke-width="28" stroke-linecap="round"/><rect x="130" y="130" width="252" height="252" rx="40" fill="#f4f7ff"/><path d="M196 190h60a66 66 0 0 1 0 132h-60z" fill="#232b7a"/><path d="M196 224h-30M196 288h-30M322 256h28" stroke="#232b7a" stroke-width="18" stroke-linecap="round"/></svg>';
    return el;
  }
  var NEEDS_ASM = ['cpu', 'chal', 'contest', 'bughunt', 'arcade', 'gfx', 'console'];
  var LAB_ICON = { icons: '🧸', codeschool: '🐍', asmschool: '🎓', bughunt: '🐞', quick: '⚡', logic: '🔌', cpu: '🧠', mach: '📟', chal: '🧩', contest: '🏁', chip8: '👾', plc: '🏭', robot: '🤖', cluster: '🕸', arcade: '🕹', gfx: '🖼', console: '🎮', computer: '🖥' };
  App.addStr({
    sound: { en: 'Sound', fa: 'صدا' },
    about_lab: { en: 'About this lab', fa: 'این بخش چیست؟' },
    menu: { en: 'Menu', fa: 'منو' }, menu_title: { en: 'Main menu', fa: 'منوی اصلی' },
    md_logic: { en: 'Gates, adders, memory', fa: 'گیت، جمع‌کننده، حافظه' }, md_cpu: { en: 'Design a processor and program it', fa: 'پردازنده طراحی و برنامه‌ریزی کن' }, md_mach: { en: 'Real chips: assembly, C, Python', fa: 'تراشهٔ واقعی: اسمبلی، C، پایتون' },
    md_chal: { en: 'Crack and fix small programs', fa: 'برنامه‌ها را بشکن و درست کن' }, md_contest: { en: 'Problems with an automatic judge', fa: 'مسئله با داور خودکار' }, md_chip8: { en: 'A classic game machine', fa: 'ماشین بازی کلاسیک' },
    md_plc: { en: 'Run factory machines', fa: 'ماشین‌های کارخانه را بران' }, md_robot: { en: 'Line follower, maze, sumo', fa: 'تعقیب خط، ماز، سومو' }, md_cluster: { en: 'Many small cores together', fa: 'چند هستهٔ کوچک با هم' },
    md_bughunt: { en: 'Fix broken programs', fa: 'برنامهٔ خراب را درست کن' }, asm_first: { en: 'New to assembly? Start here', fa: 'اسمبلی بلد نیستی؟ از اینجا شروع کن' }, md_codeschool: { en: 'Learn programming from zero', fa: 'برنامه‌نویسی از صفر' }, md_asmschool: { en: 'Learn assembly from zero', fa: 'اسمبلی از صفر' }, md_quick: { en: '2 minutes: 0 or 1?', fa: '۲ دقیقه: صفر یا یک؟' }, md_arcade: { en: 'Small games on your CPU', fa: 'بازی‌های کوچک روی CPU تو' }, md_gfx: { en: 'Draw with many cores', fa: 'نقاشی با چند هسته' }, md_console: { en: 'Build a game console', fa: 'کنسول بازی بساز' }, md_computer: { en: 'Buy parts, build a computer', fa: 'قطعه بخر، کامپیوتر بساز' }
  });
  function menuGrid() {
    var stars = function (k) {
      if (k === 'logic') { var a = progress('logic', 1), b = progress('logic', 2); return a.stars + b.stars; }
      if (k === 'cpu') return progress('cpu').stars;
      if (k === 'chip8' || k === 'arcade' || k === 'gfx') return 0;
      return moduleStars(k);
    };
    return h('nav', { class: 'mainmenu', 'data-menu-grid': '1', 'aria-label': t('menu_title') }, App.WORLDS.map(function (w) {
      return h('section', { class: 'mworld', 'data-mworld': w.id }, h('h3', { text: w.icon + ' ' + t('w_' + w.id) }),
        h('div', { class: 'mtiles' }, w.tabs.map(function (k) {
          var n = stars(k);
          return h('button', { class: 'mtile', 'data-menu': k, onclick: function () { App.sfx('click'); setTab(k); } },
            h('span', { class: 'micon', 'aria-hidden': 'true', text: LAB_ICON[k] }), h('b', { text: t('tab_' + k) }), h('span', { class: 'mdesc', text: t('md_' + k) }), n ? h('span', { class: 'mstars', text: '★ ' + n }) : null);
        })));
    }));
  }
  // back to the main menu: use the history entry made on the way in, so the phone's back button and this button agree
  function toMenu() { var st = null; try { st = history.state; } catch (e) { st = null; } if (st && st.lab) history.back(); else setTab('roadmap'); }
  window.addEventListener('popstate', function () {
    if (/[#&]c=/.test(location.hash || '') || (history.state && history.state.lab) || !root || App.tab === 'roadmap') return;
    // back first closes what is on top (help, tour, full screen); only the next press leaves the lab
    if (document.querySelector('.modal-bg, .tour, .bench.full')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      try { history.pushState({ lab: App.tab }, ''); } catch (e) { /* no history */ }
      return;
    }
    show('roadmap');
  });

  function langButton() {
    return h('button', { class: 'langbtn', 'data-lang': '1', title: t('lang_btn'), text: '🌐 ' + (App.lang === 'fa' ? 'EN' : 'فا'), onclick: function () { App.lang = App.lang === 'fa' ? 'en' : 'fa'; App.save.lang = App.lang; App.persist(); render(); } });
  }

  function render() {
    try { document.documentElement.classList.toggle('calm', !!App.save.calm); } catch (e) { /* no DOM */ }
    stopReel(); setTimeout(function () { if (App.checkAch) App.checkAch(); if (App.askPersist) App.askPersist(); }, 0);
    if (window.__cfUpdate && App.showUpdate) App.showUpdate();
    if (App.help) App.help.close();
    if (App.logicLab) App.logicLab.unmount();
    if (App.cpuLab) App.cpuLab.unmount();
    document.documentElement.classList.toggle('cb', !!App.save.cb);
    document.documentElement.setAttribute('data-theme', App.save.light ? 'light' : 'dark');
    var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', App.save.light ? '#f7f1e6' : '#0d1117');
    document.documentElement.lang = App.lang;
    document.documentElement.dir = App.lang === 'fa' ? 'rtl' : 'ltr';
    document.title = t('title') + ' — ' + t('tagline');
    root.innerHTML = '';
    var fileIn = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: function (e) {
      var f = e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { try { App.importSave(String(rd.result)); App.lang = App.save.lang === 'fa' ? 'fa' : 'en'; App.toast(t('imported')); render(); } catch (er) { App.toast(t('bad_file')); } };
      rd.readAsText(f);
    } });
    var wk = App.worldOf(App.tab);
    document.body.setAttribute('data-world', wk || 'roadmap');
    var header = h('header', { class: 'top' },
      h('div', { class: 'brand' }, h(App.tab === 'roadmap' ? 'h1' : 'b', {}, logo(), document.createTextNode(' ' + t('title'))), h('span', { text: t('tagline') })),
      // one level only: the main menu, then a lab. Inside a lab the header offers the way back and says where you are.
      App.tab === 'roadmap' ? null : h('div', { class: 'here' },
        h('button', { class: 'menubtn', 'data-world': 'roadmap', 'aria-label': t('menu'), onclick: function () { App.sfx('click'); toMenu(); } }, '☰', h('span', { class: 'mword', text: ' ' + t('menu') })),
        h('h1', { class: 'labname', 'data-labname': App.tab, text: (App.tab === 'story' ? '🖥' : LAB_ICON[App.tab] || '') + ' ' + t('tab_' + App.tab) })),
      h('div', { class: 'top-tools' },
        // the language stays in the header on the first screen (a new player must find it); in a lab it is in ⚙
        App.tab === 'roadmap' ? langButton() : null,
        h('button', { class: 'primary', 'data-help': '1', title: t('help'), 'aria-label': t('help'), onclick: function () { App.help.open(); } }, h('span', { text: '❓' }), h('span', { class: 'lbl', text: ' ' + t('help') })),
        h('details', { class: 'cfg', 'data-cfg': '1' },
          h('summary', { title: t('settings'), 'aria-label': t('settings'), text: '⚙' }),
          h('div', { class: 'cfg-pop' },
            h('label', null, h('input', { type: 'checkbox', checked: App.save.unlockAll, onchange: function (e) { App.save.unlockAll = e.target.checked; App.persist(); render(); } }), t('unlock_all')),
            h('label', { title: t('cb_hint') }, h('input', { type: 'checkbox', 'data-cb': '1', checked: !!App.save.cb, onchange: function (e) { App.save.cb = e.target.checked; App.persist(); render(); } }), t('cb')),
            h('label', { title: t('calm_hint') }, h('input', { type: 'checkbox', 'data-calm': '1', checked: !!App.save.calm, onchange: function (e) { App.save.calm = e.target.checked; App.persist(); render(); } }), t('calm')),
            h('label', null, h('input', { type: 'checkbox', 'data-light': '1', checked: !!App.save.light, onchange: function (e) { App.save.light = e.target.checked; App.persist(); render(); var d2 = document.querySelector('[data-cfg]'); if (d2) d2.open = true; } }), t('light_theme')),
            h('label', null, h('input', { type: 'checkbox', 'data-mute': App.muted() ? '1' : '0', checked: !App.muted(), onchange: function (e) { App.save.mute = !e.target.checked; App.persist(); if (!App.muted()) App.sfx('click'); render(); var d2 = document.querySelector('[data-cfg]'); if (d2) d2.open = true; } }), '🔊 ' + t('sound')),
            App.tab === 'roadmap' ? null : langButton(),
            h('button', { text: '⬇ ' + t('export'), onclick: doExport }),
            h('button', { text: '⬆ ' + t('import'), onclick: function () { fileIn.click(); } }), fileIn,
            aboutBlock(),
            h('button', { class: 'ghost danger', text: '🗑 ' + t('reset_all'), onclick: function () { if (confirm(t('confirm_reset'))) { App.resetSave(); App.lang = 'en'; App.tab = 'roadmap'; render(); } } })))));
    var main = h('main'), notices = h('div', { class: 'notices', 'data-notices': '1' });
    root.appendChild(header);
    root.appendChild(notices); // "about this lab", the school hint and the tour offer share one row
    // labs that need assembly point newcomers to the school until they have solved a few lessons
    if (NEEDS_ASM.indexOf(App.tab) >= 0 && Object.keys(App.save.asmschool && App.save.asmschool.stars || {}).length < 3)
      notices.appendChild(h('button', { class: 'ghost asmfirst', 'data-asm-first': '1', text: '🎓 ' + t('asm_first'), onclick: function () { App.sfx('click'); setTab('asmschool'); } }));
    root.appendChild(main);
    if (App.tab === 'roadmap') roadmap(main);
    else if (App.tab === 'logic') App.logicLab.mount(main);
    else if (App.tab === 'quick') App.quickLab.mount(main);
    else if (App.tab === 'icons') App.iconLab.mount(main);
    else if (App.tab === 'story') App.story.mount(main);
    else if (App.tab === 'asmschool') App.asmSchool.mount(main);
    else if (App.tab === 'codeschool') App.codeSchool.mount(main);
    else if (App.tab === 'bughunt') App.bugLab.mount(main);
    else if (App.tab === 'chal') App.chalLab.mount(main);
    else if (App.tab === 'contest') App.contestLab.mount(main);
    else if (App.tab === 'arcade') App.arcadeLab.mount(main);
    else if (App.tab === 'chip8') App.chip8Lab.mount(main);
    else if (App.tab === 'gfx') App.gfxLab.mount(main);
    else if (App.tab === 'mach') App.machLab.mount(main);
    else if (App.tab === 'plc') App.plcLab.mount(main);
    else if (App.tab === 'robot') App.robotLab.mount(main);
    else if (App.tab === 'cluster') App.clusterLab.mount(main);
    else if (App.tab === 'console') App.consoleLab.mount(main);
    else if (App.tab === 'computer') App.computerLab.mount(main);
    else App.cpuLab.mount(main);
    if (App.tab !== 'roadmap') {
      // the three schools and the bug hunt redraw their own <main>, so their "about" box has to stay in it
      var intro = /^(asmschool|codeschool|bughunt)$/.test(App.tab) ? null : main.querySelector(':scope > .labintro');
      if (intro) notices.insertBefore(intro, notices.firstChild);
      var bn = App.help.banner(App.tab); if (bn) notices.appendChild(bn);
    }
  }

  function doExport() {
    try {
      var blob = new Blob([JSON.stringify(App.save, null, 1)], { type: 'application/json' });
      var a = h('a', { href: URL.createObjectURL(blob), download: 'cpu-forge-save.json' });
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    } catch (e) { App.toast('export failed'); }
  }

  App.setTab = function (k) { setTab(k); };
  function setTab(k) {
    try { // one history entry for "inside a lab": back returns to the menu
      if (k !== 'roadmap') { if (history.state && history.state.lab) history.replaceState({ lab: k }, ''); else history.pushState({ lab: k }, ''); }
      else if (history.state && history.state.lab) history.replaceState(null, '');
    } catch (e) { /* no history */ }
    show(k);
  }
  function show(k) { App.tab = k; App.save.tab = k; App.rlog({ k: 'tab' }); App.persist(); render(); window.scrollTo(0, 0); }

  document.addEventListener('DOMContentLoaded', function () {
    root = document.getElementById('app');
    App.tab = ['roadmap', 'story', 'icons', 'codeschool', 'asmschool', 'bughunt', 'logic', 'quick', 'cpu', 'chal', 'contest', 'arcade', 'chip8', 'gfx', 'mach', 'plc', 'robot', 'cluster', 'console', 'computer'].indexOf(App.save.tab) >= 0 ? App.save.tab : 'roadmap';
    var q = /[?&]tab=(roadmap|story|icons|codeschool|asmschool|bughunt|logic|quick|cpu|chal|contest|arcade|chip8|gfx|mach|plc|robot|cluster|console|computer)/.exec(location.search);
    if (q) App.tab = q[1];
    // a shared circuit link: "...#c=CODE" (works at start-up and when pasted into an already open tab)
    function openShare() {
      var sh = /[#&]c=([^&]+)/.exec(location.hash || ''); if (!sh) return false;
      var code = ''; try { code = decodeURIComponent(sh[1]); } catch (e) { code = sh[1]; }
      var r = App.prepareShare ? App.prepareShare(code) : { error: 'cc_link_bad' };
      if (r.ok) App.tab = 'logic';
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* keep the hash */ }
      if (r.error) setTimeout(function () { App.toast(t(r.error)); }, 400);
      return true;
    }
    openShare();
    window.addEventListener('hashchange', function () { if (openShare()) render(); });
    render();
  });
})();
