/*
 * research.js — an OPT-IN, local-only progress timeline that a teacher or researcher can export. No DOM.
 * Nothing leaves the device by itself: the player (or teacher) switches it on, plays, and exports a JSON file.
 * It never stores code, names, free text or device details — only: which tab / mission, when, the stars a
 * judging gave, and how often hints were opened. The id is random; the start is a date, not a time.
 * Events: { t: seconds since start, k: 'tab' | 'judge' | 'hint', tab, m?: mission id, s?: stars, p?: previous stars, l?: hint level }
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Research = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var FORMAT = 'cpu-forge-research', VERSION = 1, MAX = 4000, IDLE_CAP = 300;
  var KINDS = { tab: 1, judge: 1, hint: 1 };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateOf(ms) { var d = new Date(ms); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function randId() { var s = ''; for (var i = 0; i < 8; i++) s += Math.floor(Math.random() * 16).toString(16); return s; }
  function create(now) { return { id: randId(), start: dateOf(now), t0: now, events: [], dropped: 0 }; }

  function record(log, ev, now) {
    if (!log || !ev || !KINDS[ev.k]) return false;
    if (log.events.length >= MAX) { log.dropped++; return false; }
    var e = { t: Math.max(0, Math.round((now - log.t0) / 1000)), k: ev.k, tab: String(ev.tab || '').slice(0, 16) };
    if (ev.m) e.m = String(ev.m).slice(0, 24);
    if (typeof ev.s === 'number') e.s = ev.s;
    if (typeof ev.p === 'number') e.p = ev.p;
    if (typeof ev.l === 'number') e.l = ev.l;
    log.events.push(e); return true;
  }

  // per-mission summary and time per tab (a gap longer than IDLE_CAP seconds counts as a break, not as work)
  function summarize(log) {
    var by = {}, tabs = {}, ev = log.events, i, e, key, s;
    for (i = 0; i < ev.length; i++) {
      e = ev[i];
      if (i + 1 < ev.length) { var gap = Math.min(IDLE_CAP, Math.max(0, ev[i + 1].t - e.t)); tabs[e.tab] = (tabs[e.tab] || 0) + gap; if (e.m) { key = e.tab + ':' + e.m; (by[key] = by[key] || blank(e)).seconds += gap; } }
      if (!e.m) continue; key = e.tab + ':' + e.m; s = by[key] = by[key] || blank(e);
      if (e.k === 'tab') s.visits++;
      if (e.k === 'judge') { s.judges++; if (s.firstJudgeT === null) s.firstJudgeT = e.t; if (e.s > s.bestStars) s.bestStars = e.s; if (e.s > 0) { s.wins++; if (s.firstSolveT === null) s.firstSolveT = e.t; } }
      if (e.k === 'hint') { if (e.l === 1) s.hint1++; else if (e.l === 2) s.hint2++; }
    }
    var last = ev.length ? ev[ev.length - 1].t : 0;
    return { totalSeconds: last, events: ev.length, dropped: log.dropped || 0, secondsPerTab: tabs, missions: by };
  }
  function blank(e) { return { tab: e.tab, m: e.m, visits: 0, judges: 0, wins: 0, bestStars: 0, hint1: 0, hint2: 0, firstJudgeT: null, firstSolveT: null, seconds: 0 }; }

  function exportDoc(log, now) {
    return { format: FORMAT, version: VERSION, id: log.id, start: log.start, exported: dateOf(now), note: 'Anonymous local progress timeline. No code, names or free text are stored.', summary: summarize(log), events: log.events };
  }
  function valid(doc) { return !!doc && doc.format === FORMAT && doc.version === VERSION && Array.isArray(doc.events); }

  // ---- class report: several exported files (one per student) -> one comparison table ----
  function cleanEvents(doc) {
    return doc.events.filter(function (e) { return e && KINDS[e.k] && isFinite(e.t) && e.t >= 0 && typeof e.tab === 'string'; })
      .map(function (e) { return { t: +e.t, k: e.k, tab: e.tab.slice(0, 16), m: typeof e.m === 'string' ? e.m.slice(0, 24) : undefined, s: isFinite(e.s) ? +e.s : undefined, p: isFinite(e.p) ? +e.p : undefined, l: isFinite(e.l) ? +e.l : undefined }; });
  }
  function median(a) { if (!a.length) return null; a = a.slice().sort(function (x, y) { return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2); }
  function classReport(docs) {
    var students = [], agg = {}, skipped = 0;
    (docs || []).forEach(function (doc) {
      if (!valid(doc)) { skipped++; return; }
      var sm = summarize({ events: cleanEvents(doc), dropped: 0 }), st = { id: String(doc.id || '?').slice(0, 12), start: String(doc.start || '').slice(0, 10), minutes: 0, solved: 0, stars: 0, hints: 0, attempted: 0 };
      Object.keys(sm.secondsPerTab).forEach(function (k) { st.minutes += sm.secondsPerTab[k]; });
      st.minutes = Math.round(st.minutes / 60);
      Object.keys(sm.missions).forEach(function (k) {
        var x = sm.missions[k]; if (!x.judges && !x.hint1 && !x.hint2) return;
        st.attempted++; if (x.wins) { st.solved++; st.stars += x.bestStars; } st.hints += x.hint1 + x.hint2;
        var a = agg[k] = agg[k] || { key: k, tab: x.tab, m: x.m, attempted: 0, solved: 0, hints: 0, judges: 0, firstSolves: [] };
        a.attempted++; a.judges += x.judges; a.hints += x.hint1 + x.hint2; if (x.wins) { a.solved++; if (x.firstSolveT !== null) a.firstSolves.push(x.firstSolveT); }
      });
      students.push(st);
    });
    var missions = Object.keys(agg).map(function (k) {
      var a = agg[k]; return { key: a.key, tab: a.tab, m: a.m, attempted: a.attempted, solved: a.solved, avgHints: Math.round(10 * a.hints / a.attempted) / 10, avgJudges: Math.round(10 * a.judges / a.attempted) / 10,
        medianSolveSeconds: median(a.firstSolves), stuck: a.attempted >= 2 && a.solved / a.attempted < 0.5 };
    }).sort(function (x, y) { return (y.attempted - x.attempted) || (x.key < y.key ? -1 : 1); });
    return { students: students, missions: missions, skipped: skipped };
  }
  function csvCell(v) { v = v === null || v === undefined ? '' : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  // one row per student and mission
  function classCSV(docs) {
    var rows = [['student', 'start', 'tab', 'mission', 'judges', 'wins', 'best_stars', 'hint1', 'hint2', 'first_solve_s', 'seconds']];
    (docs || []).forEach(function (doc) {
      if (!valid(doc)) return;
      var sm = summarize({ events: cleanEvents(doc), dropped: 0 });
      Object.keys(sm.missions).sort().forEach(function (k) { var x = sm.missions[k]; rows.push([doc.id, doc.start, x.tab, x.m, x.judges, x.wins, x.bestStars, x.hint1, x.hint2, x.firstSolveT, x.seconds]); });
    });
    return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\n') + '\n';
  }

  return { FORMAT: FORMAT, VERSION: VERSION, MAX: MAX, IDLE_CAP: IDLE_CAP, create: create, record: record, summarize: summarize, exportDoc: exportDoc, valid: valid, classReport: classReport, classCSV: classCSV };
});
