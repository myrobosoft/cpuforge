/* story.js — "Build your own computer": the core missions, in their normal order, grouped into the parts of a computer.
 * No DOM. A part is built when every mission of its chapter is solved. */
(function (root) {
  'use strict';
  var CHAPTERS = [
    { id: 'gates', tab: 'logic', ids: ['T0', 'L1', 'L1b', 'L1c', 'L1d', 'L2'],
      name: { en: 'Gate chips', fa: 'تراشه‌های گیت' }, why: { en: 'Everything in a computer is made of these switches.', fa: 'همه‌چیزِ کامپیوتر از همین کلیدها ساخته می‌شود.' } },
    { id: 'adder', tab: 'logic', ids: ['L3', 'L4'],
      name: { en: 'Adder', fa: 'جمع‌کننده' }, why: { en: 'Your gates can now add numbers.', fa: 'گیت‌هایت حالا عدد جمع می‌کنند.' } },
    { id: 'control', tab: 'logic', ids: ['L5', 'L6', 'L7', 'L7d', 'L8', 'L9'],
      name: { en: 'Selector and checker', fa: 'انتخاب‌گر و مقایسه‌گر' }, why: { en: 'The computer can choose a path and compare values.', fa: 'کامپیوتر می‌تواند مسیر انتخاب کند و مقدارها را بسنجد.' } },
    { id: 'memory', tab: 'logic', ids: ['S1', 'S2', 'S3', 'S4', 'S5'],
      name: { en: 'Memory and clock', fa: 'حافظه و ساعت' }, why: { en: 'Now it can remember, count and move step by step.', fa: 'حالا یادش می‌ماند، می‌شمارد و گام‌به‌گام جلو می‌رود.' } },
    { id: 'blocks', tab: 'logic', ids: ['B1', 'B2', 'B2b', 'B3', 'B4', 'B5', 'B6'],
      name: { en: 'ALU, registers and RAM', fa: 'ALU، ثبات‌ها و RAM' }, why: { en: 'The big blocks of a processor, built from your parts.', fa: 'بلوک‌های بزرگ پردازنده، از قطعه‌های خودت.' } },
    { id: 'cpu', tab: 'cpu', ids: ['C1', 'C2', 'C3', 'C4', 'C5'],
      name: { en: 'Processor', fa: 'پردازنده' }, why: { en: 'The blocks together run your first programs.', fa: 'بلوک‌ها کنار هم اولین برنامه‌هایت را اجرا می‌کنند.' } },
    { id: 'game', tab: 'cpu', ids: ['C6', 'C7', 'C8', 'C9', 'C10'],
      name: { en: 'Screen and a game', fa: 'نمایشگر و بازی' }, why: { en: 'Your computer sorts, controls lights and plays Pong.', fa: 'کامپیوترت مرتب می‌کند، چراغ کنترل می‌کند و پونگ بازی می‌کند.' } }
  ];
  // solved(tab, id) -> boolean
  function progress(solved) {
    var parts = CHAPTERS.map(function (c) {
      var left = c.ids.filter(function (id) { return !solved(c.tab, id); });
      return { chapter: c, done: c.ids.length - left.length, total: c.ids.length, built: !left.length, next: left[0] || null };
    });
    var cur = parts.filter(function (p) { return !p.built; })[0] || null;
    return { parts: parts, built: parts.filter(function (p) { return p.built; }).length, current: cur, finished: !cur };
  }
  var api = { CHAPTERS: CHAPTERS, progress: progress };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Story = api;
})(this);
