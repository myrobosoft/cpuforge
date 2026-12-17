/*
 * profile.js — G5: player profile, titles and achievements, computed from the save. No DOM.
 * Everything is derived from the save object, so achievements can never get out of sync with progress.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./missions.js'));
  else root.Profile = factory(root.Missions);
})(typeof self !== 'undefined' ? self : this, function (Missions) {
  'use strict';

  function sum(o) { var s = 0, k; o = o || {}; for (k in o) s += +o[k] || 0; return s; }
  function max(o) { var m = 0, k; o = o || {}; for (k in o) m = Math.max(m, +o[k] || 0); return m; }
  function cnt(o) { var n = 0, k; o = o || {}; for (k in o) if ((+o[k] || 0) > 0) n++; return n; }
  function st(map, id) { var p = map && map[id]; return p ? (+p.stars || 0) : 0; }

  // per-area summaries: { stars, solved, best }
  function areas(S) {
    var L = Missions.LOGIC.filter(function (m) { return !m.tutorial; }), C = Missions.CPU;
    var a = {};
    // optional side missions add stars but are never required for "Logic complete"
    a.logic = { stars: 0, solved: 0, best: 0, total: L.filter(function (m) { return !m.optional; }).length, side: 0, sideTotal: L.filter(function (m) { return m.optional; }).length };
    L.forEach(function (m) {
      var s = st(S.logic, m.id); a.logic.stars += s; a.logic.best = Math.max(a.logic.best, s);
      if (s > 0) { if (m.optional) a.logic.side++; else a.logic.solved++; }
    });
    a.cpu = { stars: 0, solved: 0, best: 0, total: C.filter(function (m) { return !m.optional; }).length, side: 0, sideTotal: C.filter(function (m) { return m.optional; }).length };
    C.forEach(function (m) {
      var s = st(S.cpu, m.id); a.cpu.stars += s; a.cpu.best = Math.max(a.cpu.best, s);
      if (s > 0) { if (m.optional) a.cpu.side++; else a.cpu.solved++; }
    });
    function mod(o) { return { stars: sum(o), solved: cnt(o), best: max(o) }; }
    a.mach = mod(S.mach && S.mach.stars); a.plc = mod(S.plc && S.plc.stars); a.robot = mod(S.robot && S.robot.stars);
    a.cluster = mod(S.cluster && S.cluster.stars); a.computer = mod(S.comp && S.comp.stars);
    var g = S.con && S.con.gstars;
    a.console = { stars: (S.con && S.con.stars || 0) + sum(g), solved: cnt(g) + ((S.con && S.con.stars) > 0 ? 1 : 0), best: Math.max(S.con && S.con.stars || 0, max(g)) };
    var cn = 0, k, c = S.contest || {};
    for (k in c) if (c[k] && c[k].best > 0) cn++;
    a.contest = { stars: cn, solved: cn, best: cn ? 3 : 0 };
    var ch = Object.keys(S.chal || {}).length;
    a.chal = { stars: ch, solved: ch, best: ch ? 3 : 0 };
    return a;
  }

  var TITLES = [
    { min: 0, id: 'novice', en: 'Apprentice', fa: 'کارآموز' },
    { min: 6, id: 'tech', en: 'Technician', fa: 'تکنسین' },
    { min: 18, id: 'maker', en: 'Circuit Maker', fa: 'مدارساز' },
    { min: 40, id: 'eng', en: 'Engineer', fa: 'مهندس' },
    { min: 75, id: 'arch', en: 'Architect', fa: 'معمار' },
    { min: 120, id: 'master', en: 'Forge Master', fa: 'استاد کارگاه' }
  ];

  // achievements: id, icon, en/fa name + how to earn it, test(S, areas) -> bool
  var ACH = [
    { id: 'first_gate', icon: '💡', en: 'First light', fa: 'اولین روشنایی', den: 'Solve any logic mission.', dfa: 'هر مأموریت منطق را حل کن.', f: function (S, a) { return a.logic.solved >= 1; } },
    { id: 'nand', icon: '🧱', en: 'Universal builder', fa: 'سازندهٔ همه‌کاره', den: 'Build XOR from NAND only (L2).', dfa: 'XOR را فقط با NAND بساز (L2).', f: function (S) { return st(S.logic, 'L2') > 0; } },
    { id: 'adder', icon: '➕', en: 'Adder', fa: 'جمع‌کننده', den: 'Solve the full adder (L4).', dfa: 'تمام‌جمع‌کننده را حل کن (L4).', f: function (S) { return st(S.logic, 'L4') > 0; } },
    { id: 'memory', icon: '🧠', en: 'It remembers', fa: 'به یاد می‌آورد', den: 'Solve the flip-flop mission (S2).', dfa: 'مأموریت فلیپ‌فلاپ را حل کن (S2).', f: function (S) { return st(S.logic, 'S2') > 0; } },
    { id: 'tight', icon: '🎯', en: 'Tight design', fa: 'طراحی فشرده', den: 'Earn the par star on any logic mission.', dfa: 'ستارهٔ حد استاندارد را در یک مأموریت منطق بگیر.', f: function (S, a) { return a.logic.best >= 2; } },
    { id: 'side_quests', icon: '🧭', en: 'Explorer of side paths', fa: 'کاوشگر مسیرهای فرعی', den: 'Solve 5 optional (✦) missions, in the logic lab or the CPU lab.', dfa: 'پنج مأموریت اختیاری (✦) را در آزمایشگاه منطق یا CPU حل کن.', f: function (S, a) { return a.logic.side + a.cpu.side >= 5; } },
    { id: 'all_logic', icon: '🏁', en: 'Logic complete', fa: 'منطق کامل', den: 'Solve every logic mission.', dfa: 'همهٔ مأموریت‌های منطق را حل کن.', f: function (S, a) { return a.logic.total > 0 && a.logic.solved >= a.logic.total; } },
    { id: 'my_alu', icon: '🔌', en: 'My own ALU', fa: 'ALU خودم', den: 'Seat a gate-level ALU in your CPU.', dfa: 'یک ALU گیت‌سطحی را در CPU خودت بنشان.', f: function (S) { return !!(S.myAlu && S.myAlu.circuit); } },
    { id: 'first_cpu', icon: '🖥', en: 'First program', fa: 'اولین برنامه', den: 'Solve any CPU mission.', dfa: 'هر مأموریت CPU را حل کن.', f: function (S, a) { return a.cpu.solved >= 1; } },
    { id: 'avr', icon: '🔧', en: 'Real silicon', fa: 'تراشهٔ واقعی', den: 'Earn a star on an AVR or ARM mission.', dfa: 'در یک مأموریت AVR یا ARM ستاره بگیر.', f: function (S, a) { return a.mach.stars >= 1; } },
    { id: 'plc', icon: '🏭', en: 'Factory floor', fa: 'کف کارخانه', den: 'Earn a star on a PLC mission.', dfa: 'در یک مأموریت PLC ستاره بگیر.', f: function (S, a) { return a.plc.stars >= 1; } },
    { id: 'robot', icon: '🤖', en: 'Line follower', fa: 'خط‌دنبال‌کن', den: 'Earn a star on a robot mission.', dfa: 'در یک مأموریت ربات ستاره بگیر.', f: function (S, a) { return a.robot.stars >= 1; } },
    { id: 'cluster', icon: '🕸', en: 'Many cores', fa: 'چندهسته‌ای', den: 'Earn a star on a cluster mission.', dfa: 'در یک مأموریت خوشه ستاره بگیر.', f: function (S, a) { return a.cluster.stars >= 1; } },
    { id: 'console', icon: '🎮', en: 'Console maker', fa: 'سازندهٔ کنسول', den: 'Run a game on your own CPU in the console tab.', dfa: 'در تب کنسول یک بازی را روی CPU خودت اجرا کن.', f: function (S, a) { return a.console.stars >= 1; } },
    { id: 'computer', icon: '🧰', en: 'Full computer', fa: 'کامپیوتر کامل', den: 'Pass any "My computer" scenario.', dfa: 'یکی از سناریوهای «کامپیوتر من» را بگذران.', f: function (S, a) { return a.computer.stars >= 1; } },
    { id: 'contester', icon: '🏆', en: 'Contestant', fa: 'مسابقه‌دهنده', den: 'Score points on 3 different contest problems.', dfa: 'در ۳ مسئلهٔ مسابقه امتیاز بگیر.', f: function (S, a) { return a.contest.solved >= 3; } },
    { id: 'three', icon: '⭐', en: 'Three stars', fa: 'سه ستاره', den: 'Earn three stars on any CPU, PLC, robot, cluster, console or computer mission.', dfa: 'در یک مأموریت CPU، PLC، ربات، خوشه، کنسول یا کامپیوتر سه ستاره بگیر.', f: function (S, a) { return a.cpu.best >= 3 || a.mach.best >= 3 || a.plc.best >= 3 || a.robot.best >= 3 || a.cluster.best >= 3 || a.computer.best >= 3 || a.console.best >= 3; } },
    { id: 'daily1', icon: '📅', en: 'Daily player', fa: 'بازیکن روزانه', den: 'Solve a daily challenge with full score.', dfa: 'یک چالش روزانه را با امتیاز کامل حل کن.', f: function (S) { return !!(S.daily && S.daily.done && Object.keys(S.daily.done).length); } },
    { id: 'streak3', icon: '🔥', en: 'On fire', fa: 'در اوج', den: 'Solve the daily challenge 3 days in a row.', dfa: 'چالش روزانه را ۳ روز پشت‌سرهم حل کن.', f: function (S) { return !!(S.daily && S.daily.best >= 3); } },
    { id: 'explorer', icon: '🧭', en: 'Explorer', fa: 'کاوشگر', den: 'Earn progress in 6 different areas.', dfa: 'در ۶ بخش مختلف پیشرفت داشته باش.', f: function (S, a) { var n = 0, k; for (k in a) if (a[k].stars > 0 || a[k].solved > 0) n++; return n >= 6; } }
  ];

  function compute(S) {
    S = S || {};
    var a = areas(S), total = 0, k;
    for (k in a) total += a[k].stars;
    var ti = 0, i;
    for (i = 0; i < TITLES.length; i++) if (total >= TITLES[i].min) ti = i;
    var next = TITLES[ti + 1] || null;
    var ach = ACH.map(function (d) { var ok = false; try { ok = !!d.f(S, a); } catch (e) { ok = false; } return { id: d.id, icon: d.icon, en: d.en, fa: d.fa, den: d.den, dfa: d.dfa, done: ok }; });
    return { total: total, areas: a, title: TITLES[ti], titleIndex: ti, next: next, toNext: next ? next.min - total : 0, ach: ach, got: ach.filter(function (x) { return x.done; }).length };
  }

  // ids unlocked now but not yet recorded in S.ach (the caller records them and announces)
  function fresh(S) {
    var seen = (S && S.ach) || {};
    return compute(S).ach.filter(function (x) { return x.done && !seen[x.id]; });
  }

  return { compute: compute, fresh: fresh, TITLES: TITLES, ACH: ACH };
});
