/*
 * daily.js — G6: daily challenge + streak, fully offline. No DOM.
 * The problem of the day is a pure function of the calendar date, so everybody who opens the
 * game on the same date gets the same problem. The streak counts consecutive days with a full-score solve.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Daily = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  // days since 1970-01-01 for a 'YYYY-MM-DD' string (calendar math in UTC, so DST never matters)
  function dayNum(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return NaN;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    if (new Date(t).getUTCDate() !== +m[3]) return NaN; // rejects 2026-02-31 and friends
    return Math.round(t / 86400000);
  }
  function addDays(s, n) { var d = new Date((dayNum(s) + n) * 86400000); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function hash(n) { var x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; }

  // problem of the day: each block of ids.length days is a seeded shuffle of the list, so every problem comes up
  // once per block and (by fixing the block boundary) never twice in a row. ids must be a stable, ordered list.
  function perm(b, len) {
    var a = [], i, seed = hash(b + 12345);
    for (i = 0; i < len; i++) a.push(i);
    for (i = len - 1; i > 0; i--) { seed = hash(seed + i); var j = seed % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pick(date, ids) {
    var n = dayNum(date); if (isNaN(n) || !ids || !ids.length) return null;
    var len = ids.length, b = Math.floor(n / len), k = n - b * len, p = perm(b, len);
    if (len > 2 && b > 0 && p[0] === perm(b - 1, len)[len - 1]) { var t = p[0]; p[0] = p[1]; p[1] = t; }
    return ids[p[k]];
  }

  // state: { done: {date: problemId}, last: date|null, streak: n, best: n }
  function blank() { return { done: {}, last: null, streak: 0, best: 0 }; }
  function complete(state, date, problemId) {
    var s = state ? JSON.parse(JSON.stringify(state)) : blank();
    if (isNaN(dayNum(date))) return s;
    s.done = s.done || {};
    if (s.done[date]) return s; // already counted today
    s.done[date] = problemId;
    var prev = s.last, n = dayNum(date);
    if (prev && dayNum(prev) === n - 1) s.streak = (s.streak || 0) + 1;
    else if (prev && dayNum(prev) >= n) s.streak = s.streak || 1; // an older date filled in late: keep the streak as is
    else s.streak = 1;
    if (!prev || n > dayNum(prev)) s.last = date;
    s.best = Math.max(s.best || 0, s.streak);
    return s;
  }
  // the streak that is still alive on `today` (done today or yesterday), else 0
  function alive(state, today) {
    if (!state || !state.last) return 0;
    var gap = dayNum(today) - dayNum(state.last);
    return gap === 0 || gap === 1 ? (state.streak || 0) : 0;
  }
  function doneToday(state, today) { return !!(state && state.done && state.done[today]); }

  return { dateStr: dateStr, dayNum: dayNum, addDays: addDays, pick: pick, complete: complete, alive: alive, doneToday: doneToday, blank: blank };
});
