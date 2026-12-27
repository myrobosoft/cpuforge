/* codekeys.js — a helper bar for writing code on a phone: symbols, cursor keys, undo, indent and word completion,
 * docked just above the on-screen keyboard. The word logic is pure and unit-tested; the bar exists only in a browser. */
(function (root) {
  'use strict';
  var COMMON = ['(', ')', ',', ';', ':', '=', '+', '-', '*', '/'];
  var KINDS = {
    avr: { keys: [',', ':', ';', '-', '(', ')', '+'], words: 'ldi mov in out add sub inc dec cpi cp rjmp breq brne brlo brge sbi cbi ld st lds sts and andi or ori eor lsl lsr rcall ret sleep nop PINB PORTB DDRB r16 r17 r18 r19 r20' },
    arm: { keys: [',', ':', '#', '[', ']', '-', '@'], words: 'mov add sub mul ldr str ldrb strb cmp b beq bne blt bgt ble bge bl bx lr and orr eor lsl lsr swi nop r0 r1 r2 r3 r4 r5' },
    asm: { keys: [',', ':', ';', '[', ']', '#', '-'], words: 'LOAD STORE MOV ADD SUB AND OR XOR NOT SHL SHR CMP JMP JZ JNZ JC JNC IN OUT HLT NOP CALL RET PUSH POP R0 R1 R2 R3' },
    c: { keys: ['{', '}', '(', ')', ';', '=', '<', '>', '!', '&', '|', '+', '-', '*', '/', ',', '[', ']', '"'], words: 'void int setup loop if else while for return digitalRead digitalWrite analogWrite pinMode delay HIGH LOW INPUT OUTPUT', snips: ['if (|) {\n  \n}', 'while (|) {\n  \n}', 'for (int i = 0; i < |; i++) {\n  \n}', 'void loop() {\n  |\n}'] },
    py: { keys: [':', '(', ')', '=', '.', ',', '<', '>', '!', '+', '-', '*', '/', '_', '[', ']', '#', '"'], words: 'def if elif else while for in range return True False and or not from import machine Pin PWM time sleep_ms value duty', snips: ['while True:\n    |', 'if |:\n    ', 'for i in range(|):\n    ', 'def |():\n    '] },
    st: { keys: [':=', ';', '(', ')', ':', '<', '>', '=', '+', '-', '*', '/', ',', '.', '#'], words: 'IF THEN ELSE ELSIF END_IF AND OR NOT XOR TRUE FALSE VAR END_VAR TON TOF CTU CASE OF END_CASE', snips: ['IF | THEN\n  \nEND_IF;'] },
    il: { keys: ['=', '&', '|', '!', '(', ')', '^', ','], words: 'I0 I1 I2 Q0 Q1 Q2 M0 M1 T0 T1 C0 SET RST TON CTU RESET' },
    circuit: { keys: ['=', '(', ')', ',', '.', '_'], words: 'AND OR NOT XOR NAND NOR XNOR' },
    chip8: { keys: [',', ':', ';', '[', ']'], words: 'LD ADD SUB JP SE SNE DRW CALL RET CLS SKP SKNP RND AND OR XOR SHL SHR SUBN DB I DT ST V0 V1 V2 V3 V4 V5 VF' },
    cluster: { keys: [',', ':', ';', '-'], words: 'mov add sub jmp jez jnz jgz jlz neg swp nop x y in out n e s w' },
    vm8: { keys: [',', ':', ';', '-'], words: 'ldi addi mov add sub and jmp jnz jz jneg plot cls frame in beep time hlt r0 r1 r2 r3 r4 r5 r6 r7' },
    mini: { keys: ['{', '}', '(', ')', ';', '=', '<', '>', '!', '&', '|', '^', '+', '-', '*', '[', ']'], words: 'if else while in out let mem', snips: ['while (|) {\n  \n}', 'if (|) {\n  \n}'] },
    bench: { keys: ['=', '?', '#'], words: 'expect' }
  };
  // editors whose language is fixed by the lab (the CPU ones also get the current design's own instructions)
  var ATTR = { 'data-c8-code': 'chip8', 'data-cl-src': 'cluster', 'data-cn-gcode': 'vm8', 'data-cn-game': 'vm8', 'data-code': 'circuit', 'data-bn-script': 'bench',
    'data-gf-code': 'asm', 'data-ar-code': 'asm', 'data-ac-code': 'asm', 'data-ch-code': 'asm', 'data-ct-code': 'asm', 'data-cn-interp': 'asm' };
  function kindFor(attrs, lang) {
    for (var k in ATTR) if (attrs.indexOf(k) >= 0) return lang === 'mini' && (k === 'data-ct-code' || k === 'data-cn-interp') ? 'mini' : ATTR[k];
    return null;
  }
  var WORD = /[A-Za-z_][A-Za-z0-9_]*/g;

  // which language is in this editor? an explicit data-kind wins; otherwise look at the text
  function detect(text, kind) {
    if (kind && KINDS[kind]) return kind;
    if (/:=|\bEND_IF\b/.test(text)) return 'st';
    if (/^\s*(SET |RST |TON |CTU )?[QMTC]\d[^\n]*=/m.test(text)) return 'il';
    if (/^\s*(def |while True:|from \w+ import|import \w)/m.test(text)) return 'py';
    if (/\bvoid\s+\w+\s*\(|[{}]|\bint\s+\w+\s*[=;]/.test(text)) return 'c';
    if (/\b(PINB|PORTB|ldi|rjmp)\b/i.test(text)) return 'avr';
    if (/\b(ldr|str|swi)\b/i.test(text)) return 'arm';
    return 'asm';
  }
  // the unfinished word just before the cursor
  function prefixAt(text, pos) { var m = /[A-Za-z_][A-Za-z0-9_]*$/.exec(text.slice(0, pos)); return m ? m[0] : ''; }
  // words to offer: those the program already uses (labels, variables) and the language's own words
  function suggest(text, pos, kind, extra, max) {
    var pre = prefixAt(text, pos), low = pre.toLowerCase(), seen = {}, out = [];
    var typed = (text.slice(0, pos - pre.length) + ' ' + text.slice(pos)).replace(/(\/\/|;|#|@)[^\n]*/g, ' ').match(WORD) || [];
    var lang = (extra && extra.length ? extra.concat(kind === 'asm' ? ['R0', 'R1', 'R2', 'R3'] : []) : KINDS[kind].words.split(' '));
    (pre ? typed.concat(lang) : lang).forEach(function (w) {
      var k = w.toLowerCase();
      if (seen[k] || w.length < 2 && pre || k === low || k.indexOf(low) !== 0) return;
      seen[k] = 1; out.push(w);
    });
    return out.slice(0, max || 12);
  }
  // the indentation of the line that follows the cursor
  function indentAfter(text, pos, kind) {
    var line = text.slice(text.lastIndexOf('\n', pos - 1) + 1, pos), ind = /^[ \t]*/.exec(line)[0];
    var code = line.replace(/(\/\/|#).*$/, '').trim(), step = kind === 'py' ? '    ' : '  ';
    if (/\{$/.test(code) || kind === 'py' && /:$/.test(code) || kind === 'st' && /\b(THEN|ELSE|OF|DO)$/i.test(code)) ind += step;
    return ind;
  }
  var api = { KINDS: KINDS, COMMON: COMMON, ATTR: ATTR, kindFor: kindFor, detect: detect, prefixAt: prefixAt, suggest: suggest, indentAfter: indentAfter };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.CodeKeys = api;

  /* ---------------- the bar ---------------- */
  var doc = root.document, bar = null, ed = null, closed = null, hideT = 0;
  function isCode(el) { return !!el && el.tagName === 'TEXTAREA' && !el.readOnly && (el.classList.contains('asmbox') && !el.hasAttribute('data-ce-statement') && !el.hasAttribute('data-ce-in') && !el.hasAttribute('data-pk-text') || el.hasAttribute('data-code') || el.hasAttribute('data-pz-code') || !!el.closest('.edcol')); }
  function touch() { return root.matchMedia && root.matchMedia('(pointer: coarse)').matches; }
  // fill in data-kind / data-words for editors that don't set them themselves
  function describe(el) {
    if (el.hasAttribute('data-kind') && !el.hasAttribute('data-ck-auto')) return;
    var A = root.App, save = A && A.save || {};
    var lang = el.hasAttribute('data-ct-code') ? (doc.querySelector('[data-ct-lang]') || {}).value : el.hasAttribute('data-cn-interp') ? save.con && save.con.lang : null;
    var kind = kindFor(Array.prototype.map.call(el.attributes, function (a) { return a.name; }), lang);
    if (!kind) return;
    el.setAttribute('data-kind', kind); el.setAttribute('data-ck-auto', '1'); el.removeAttribute('data-words');
    if (kind === 'asm' && root.CPU) {
      try { var cfg = root.CPU.normalize(save.cfg || root.CPU.PRESETS.classic8), isa = root.CPU.buildISA(cfg); if (isa.ok) el.setAttribute('data-words', isa.list.map(function (o) { return o.m; }).join(' ')); } catch (e) { /* keep the general words */ }
    }
  }
  function kindOf() { return detect(ed.value, ed.getAttribute('data-kind')); }
  function insert(s) {   // execCommand keeps the phone's own undo history; setRangeText is the fallback
    ed.focus();
    var caret = s.indexOf('|'); if (s.length > 1 && caret >= 0) s = s.replace('|', ''); else caret = -1;
    var start = ed.selectionStart, ok = false;
    if (caret >= 0 || s.indexOf('\n') >= 0) { var ind = /^[ \t]*/.exec(ed.value.slice(ed.value.lastIndexOf('\n', start - 1) + 1, start))[0]; if (ind) { if (caret >= 0) caret += (s.slice(0, caret).match(/\n/g) || []).length * ind.length; s = s.replace(/\n/g, '\n' + ind); } }
    try { ok = doc.execCommand('insertText', false, s); } catch (e) { /* fall back */ }
    if (!ok) { ed.setRangeText(s, start, ed.selectionEnd, 'end'); ed.dispatchEvent(new Event('input', { bubbles: true })); }
    if (caret >= 0) ed.setSelectionRange(start + caret, start + caret);
    words();
  }
  function move(d) { ed.focus(); var p = Math.max(0, Math.min(ed.value.length, (d < 0 ? ed.selectionStart : ed.selectionEnd) + d)); ed.setSelectionRange(p, p); words(); }
  function btn(label, attr, fn, aria) {
    var b = doc.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute(attr, label); if (aria) b.setAttribute('aria-label', aria);
    ['pointerdown', 'mousedown'].forEach(function (t) { b.addEventListener(t, function (e) { e.preventDefault(); }); });   // the editor keeps focus, the keyboard stays up
    b.addEventListener('click', fn); return b;
  }
  function words() {
    if (!ed || !bar) return;
    var row = bar.querySelector('.ck-words'), kind = kindOf(), pre = prefixAt(ed.value, ed.selectionStart);
    var extra = (ed.getAttribute('data-words') || '').split(' ').filter(Boolean);
    row.textContent = '';
    var list = suggest(ed.value, ed.selectionStart, kind, extra), whole = pre && !list.length;
    if (whole) list = suggest('', 0, kind, extra);   // the word is already finished: offer the language's words for what comes next
    list.forEach(function (w) {
      row.appendChild(btn(w, 'data-ck-word', function () {
        if (whole) insert(' ' + w + ' ');
        else { var p = prefixAt(ed.value, ed.selectionStart); ed.setSelectionRange(ed.selectionStart - p.length, ed.selectionEnd); insert(w + ' '); }
      }));
    });
    if (!pre || whole) (KINDS[kind].snips || []).forEach(function (s) { row.appendChild(btn(s.split('\n')[0].replace('|', '…'), 'data-ck-snip', function () { insert(s); })); });
    row.scrollLeft = 0;
  }
  function dock() {   // sit on top of the on-screen keyboard
    if (!bar) return;
    var v = root.visualViewport, below = v ? Math.max(0, root.innerHeight - v.height - v.offsetTop) : 0;
    bar.style.bottom = below + 'px';
    doc.documentElement.style.setProperty('--ck-h', bar.offsetHeight + 'px');
  }
  function show(el) {
    clearTimeout(hideT);
    if (!touch() || closed === el) return;
    if (bar && ed === el) { describe(el); words(); return; }
    hide(); ed = el; describe(el);
    var fa = root.App && root.App.lang === 'fa', kind = kindOf();
    bar = doc.createElement('div'); bar.className = 'codekeys'; bar.setAttribute('dir', 'ltr'); bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', fa ? 'کلیدهای کمکی کدنویسی' : 'Code keys');
    var w = doc.createElement('div'); w.className = 'ck-words';
    var k = doc.createElement('div'); k.className = 'ck-keys';
    k.appendChild(btn('⇥', 'data-ck', function () { insert('  '); }, fa ? 'تورفتگی' : 'Indent'));
    k.appendChild(btn('◀', 'data-ck', function () { move(-1); }, fa ? 'مکان‌نما به چپ' : 'Cursor left'));
    k.appendChild(btn('▶', 'data-ck', function () { move(1); }, fa ? 'مکان‌نما به راست' : 'Cursor right'));
    k.appendChild(btn('↶', 'data-ck', function () { ed.focus(); doc.execCommand('undo'); words(); }, fa ? 'برگرداندن' : 'Undo'));
    k.appendChild(btn('↵', 'data-ck', function () { insert('\n' + indentAfter(ed.value, ed.selectionStart, kindOf()).slice(/^[ \t]*/.exec(ed.value.slice(ed.value.lastIndexOf('\n', ed.selectionStart - 1) + 1, ed.selectionStart))[0].length)); }, fa ? 'خط تازه' : 'New line'));
    KINDS[kind].keys.forEach(function (c) { k.appendChild(btn(c, 'data-ck', function () { insert(c); })); });
    k.appendChild(btn('✕', 'data-ck', function () { closed = ed; hide(); }, fa ? 'بستن' : 'Close'));
    bar.appendChild(w); bar.appendChild(k); doc.body.appendChild(bar);
    doc.documentElement.classList.add('has-codekeys');
    words(); dock();
    setTimeout(function () { if (bar && ed === el) { dock(); var r = el.getBoundingClientRect(); if (r.top > root.innerHeight * 0.4 || r.bottom < 80) el.scrollIntoView({ block: 'start' }); } }, 300);
  }
  function hide() {
    if (!bar) return;
    bar.remove(); bar = null; ed = null;
    doc.documentElement.classList.remove('has-codekeys'); doc.documentElement.style.removeProperty('--ck-h');
  }
  doc.addEventListener('focusin', function (e) {
    var el = e.target;
    if (isCode(el)) { el.setAttribute('autocapitalize', 'off'); el.setAttribute('autocorrect', 'off'); el.setAttribute('autocomplete', 'off'); show(el); }
  });
  doc.addEventListener('focusout', function (e) {
    if (e.target !== ed) return;
    closed = null; clearTimeout(hideT);
    hideT = setTimeout(function () { if (doc.activeElement !== ed) hide(); }, 150);
  });
  doc.addEventListener('click', function (e) { if (e.target === closed) { closed = null; show(e.target); } else if (bar && !doc.contains(ed)) hide(); });
  doc.addEventListener('input', function (e) { if (e.target === ed) words(); });
  doc.addEventListener('change', function (e) { if (bar && e.target !== ed) hide(); });
  doc.addEventListener('selectionchange', function () { if (ed && doc.activeElement === ed) words(); });
  // Enter keeps the indentation (one step deeper after "{", a Python ":" or an ST "THEN")
  doc.addEventListener('beforeinput', function (e) {
    var el = e.target;
    if (e.inputType !== 'insertLineBreak' || !isCode(el)) return;
    var ind = indentAfter(el.value, el.selectionStart, detect(el.value, el.getAttribute('data-kind')));
    if (!ind) return;
    e.preventDefault();
    var ok = false; try { ok = doc.execCommand('insertText', false, '\n' + ind); } catch (x) { /* fall back */ }
    if (!ok) { el.setRangeText('\n' + ind, el.selectionStart, el.selectionEnd, 'end'); el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  if (root.visualViewport) { root.visualViewport.addEventListener('resize', dock); root.visualViewport.addEventListener('scroll', dock); }
  root.addEventListener('popstate', hide);
})(this);
