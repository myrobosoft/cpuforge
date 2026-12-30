/*
 * ui_editor.js — line numbers on every code box, and one readable way of showing code errors.
 */
(function () {
  'use strict';
  var App = window.App, h = App.h;
  App.addStr({
    ed_line: { en: 'Line {0}', fa: 'خط {0}' },
    ed_more: { en: '… and {0} more. Fix the first ones and try again.', fa: '… و {0} خطای دیگر. اول همین‌ها را درست کن.' }
  });
  var valueProp = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
  var SKIP = '[data-pk-text], [data-ce-in]'; // boxes for pasting files and share codes, not programs

  function wrap(ta) {
    if (ta.cfNumbers || !ta.parentNode || ta.matches(SKIP) || ta.closest('.edcol')) return;
    var nums = h('div', { class: 'lnums', 'aria-hidden': 'true' }), inner = h('div');
    nums.appendChild(inner);
    var box = h('div', { class: 'lnwrap' });
    var focused = document.activeElement === ta;
    ta.parentNode.insertBefore(box, ta); box.appendChild(nums); box.appendChild(ta);
    if (focused) ta.focus();
    ta.setAttribute('wrap', 'off');
    var count = 0, bad = {};
    function style() {
      var s = getComputedStyle(ta);
      inner.style.font = s.font; inner.style.lineHeight = s.lineHeight;
      inner.style.paddingTop = (parseFloat(s.paddingTop) + parseFloat(s.borderTopWidth)) + 'px';
    }
    function scroll() { inner.style.transform = 'translateY(' + (-ta.scrollTop) + 'px)'; }
    function draw(force) {
      var n = valueProp.get.call(ta).split('\n').length;
      if (n !== count || force) {
        count = n; inner.textContent = '';
        for (var i = 1; i <= n; i++) inner.appendChild(h('div', { class: bad[i] ? 'bad' : '', text: String(i) }));
      }
      scroll();
    }
    // "load example" and friends set .value directly, which fires no event
    Object.defineProperty(ta, 'value', { configurable: true, get: function () { return valueProp.get.call(this); },
      set: function (v) { valueProp.set.call(this, v); bad = {}; draw(true); } });
    ta.addEventListener('input', function () { var had = Object.keys(bad).length; bad = {}; draw(!!had); });
    ta.addEventListener('scroll', scroll);
    ta.cfNumbers = { mark: function (lines) { bad = {}; lines.forEach(function (l) { bad[l] = true; }); draw(true); } };
    style(); draw(true);
  }
  // code that is only shown (examples, help, listings) gets the same numbers. They are drawn by CSS, so the text of the
  // block, what "copy" gives and what a screen reader says stay exactly the code.
  var NOT_CODE = '.edcol pre, [data-pz-brief]';
  function number(pre) {
    if (pre.matches(NOT_CODE)) return;
    if (!/\n[^\n]*\S/.test(pre.textContent.replace(/^\s+/, ''))) return; // one line needs no number
    var kids = Array.prototype.slice.call(pre.children);
    if (kids.length) {
      if (!kids.every(function (k) { return k.tagName === 'SPAN'; })) return;
      kids.forEach(function (k) { k.classList.add('cl'); });
    } else {
      var lines = pre.textContent.match(/[^\n]*\n|[^\n]+$/g);
      if (!lines) return;
      pre.textContent = '';
      lines.forEach(function (l) { pre.appendChild(h('span', { class: 'cl', text: l })); });
    }
    var from = +pre.getAttribute('data-ln-start') || 1;
    pre.style.counterReset = 'cl ' + (from - 1);
    pre.classList.add('ln');
  }
  function scan(node) {
    if (node.nodeType !== 1) return;
    if (node.matches('textarea.asmbox')) wrap(node);
    else if (node.matches('pre')) number(node);
    else {
      Array.prototype.forEach.call(node.querySelectorAll('textarea.asmbox'), wrap);
      Array.prototype.forEach.call(node.querySelectorAll('pre'), number);
    }
  }
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      // a listing whose text is replaced later is numbered again
      if (m.target.tagName === 'PRE') { if (!m.target.children.length) number(m.target); return; }
      Array.prototype.forEach.call(m.addedNodes, scan);
    });
  }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);

  // the message of one error in the reader's language
  App.errText = function (e) {
    if (typeof e === 'string') e = { en: e };
    if (e.code && !e.en) return App.msg(e);
    if (App.lang === 'fa') return e.fa || window.ErrFa.fa(e.en) || e.en || e.code || '';
    return e.en || e.code || '';
  };
  function jump(ta, line) {
    var lines = ta.value.split('\n'), start = 0;
    for (var i = 0; i < line - 1 && i < lines.length; i++) start += lines[i].length + 1;
    ta.focus(); ta.setSelectionRange(start, start + (lines[line - 1] || '').length);
    var lh = parseFloat(getComputedStyle(ta).lineHeight) || 18;
    ta.scrollTop = Math.max(0, (line - 3) * lh); ta.scrollLeft = 0;
    ta.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  // errors: [{ line, en, fa? }]; opts: { title, editor: the textarea they belong to, attrs, text(e) }
  App.errBox = function (errors, opts) {
    opts = opts || {};
    var ta = opts.editor, list = (errors || []).filter(Boolean), shown = list.slice(0, 5);
    var box = h('div', Object.assign({ class: 'msg bad errbox' }, opts.attrs || {}));
    if (opts.title) box.appendChild(h('b', { text: opts.title }));
    shown.forEach(function (e) {
      var row = h('div', { class: 'errrow' }), src = ta && e.line ? (ta.value.split('\n')[e.line - 1] || '').trim() : '';
      if (e.line) row.appendChild(ta ? h('button', { type: 'button', class: 'errline', 'data-err-line': e.line, text: App.t('ed_line', e.line), onclick: function () { jump(ta, e.line); } })
        : h('span', { class: 'errline', text: App.t('ed_line', e.line) }));
      row.appendChild(h('span', { class: 'errmsg', text: (opts.text || App.errText)(e) }));
      if (src) row.appendChild(h('code', { class: 'errsrc', text: src }));
      box.appendChild(row);
    });
    if (list.length > shown.length) box.appendChild(h('div', { class: 'dim', text: App.t('ed_more', list.length - shown.length) }));
    var mark = function () { if (ta && ta.cfNumbers) ta.cfNumbers.mark(list.map(function (e) { return e.line; }).filter(Boolean)); };
    if (ta && ta.cfNumbers) mark(); else if (ta) setTimeout(mark, 0);
    return box;
  };
})();
