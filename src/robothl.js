/*
 * robothl.js — v2.55: reference programs for the line-following robot in C and in the Python subset. No DOM.
 * Sensors: PINB / read() (bit0 left, bit1 centre, bit2 right, 1 = black).  Motors: PORTB = m / write(m) (bit0 left fwd, bit1 right fwd).
 * "_" is the plain line follower (remembers the last side it saw the line on); the others are the examples of the
 * PWM and the high-level tracks (R6, R7, R7b, R8, R9). Each one is also the reference whose time sets the par of a track
 * that has no hand-written assembly reference (R7b, R8, R9: robot.js compiles the C one for the chip).
 */
(function (root, factory) {
  var api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.RobotHL = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function J(a) { return a.join('\n') + '\n'; }
  var C = {}, PY = {};

  C._ = J([
    'uint8_t last = 0;   // last non-zero sensor reading',
    'void main() {',
    '  while (1) {',
    '    uint8_t s = PINB, m;   // bit0 left, bit1 centre, bit2 right',
    '    if (s == 7) { PORTB = 0; return; }   // finish bar',
    '    if (s == 0) {          // line lost: straight (a dashed gap) unless last seen on a side',
    '      m = 3;',
    '      if (last == 1 || last == 3) m = 6;   // pivot left',
    '      if (last == 4 || last == 6) m = 9;   // pivot right',
    '    } else {',
    '      last = s;',
    '      m = 3;',
    '      if (s == 1 || s == 3) m = 2;   // line on the left: only the right motor',
    '      if (s == 4 || s == 6) m = 1;   // line on the right: only the left motor',
    '    }',
    '    PORTB = m;',
    '  }',
    '}'
  ]);
  PY._ = J([
    'last = 0   # last non-zero sensor reading',
    'while True:',
    '    s = read()   # bit0 left, bit1 centre, bit2 right',
    '    if s == 7:   # finish bar',
    '        write(0)',
    '        break',
    '    if s == 0:   # line lost: straight (a dashed gap) unless last seen on a side',
    '        m = 3',
    '        if last == 1 or last == 3:',
    '            m = 6   # pivot left',
    '        if last == 4 or last == 6:',
    '            m = 9   # pivot right',
    '    else:',
    '        last = s',
    '        m = 3',
    '        if s == 1 or s == 3:',
    '            m = 2   # line on the left: only the right motor',
    '        if s == 4 or s == 6:',
    '            m = 1   # line on the right: only the left motor',
    '    write(m)'
  ]);

  // R6: the plain follower, but the wheels only run half of the time (software PWM, 50 % duty = half speed)
  C.R6 = J([
    'uint8_t last = 0, t = 0;   // t counts 0..7; the wheels run only while t < 4 (50 % duty)',
    'void main() {',
    '  while (1) {',
    '    uint8_t s = PINB, m;',
    '    if (s == 7) { PORTB = 0; return; }',
    '    if (s == 0) {',
    '      m = 3;',
    '      if (last == 1 || last == 3) m = 6;',
    '      if (last == 4 || last == 6) m = 9;',
    '    } else {',
    '      last = s;',
    '      m = 3;',
    '      if (s == 1 || s == 3) m = 2;',
    '      if (s == 4 || s == 6) m = 1;',
    '    }',
    '    if (t >= 4) m = 0;   // PWM: motors off for the second half of every period',
    '    PORTB = m;',
    '    t = (t + 1) & 7;',
    '  }',
    '}'
  ]);
  PY.R6 = J([
    'last = 0',
    't = 0   # counts 0..7; the wheels run only while t < 4 (50 % duty)',
    'while True:',
    '    s = read()',
    '    if s == 7:',
    '        write(0)',
    '        break',
    '    if s == 0:',
    '        m = 3',
    '        if last == 1 or last == 3:',
    '            m = 6',
    '        if last == 4 or last == 6:',
    '            m = 9',
    '    else:',
    '        last = s',
    '        m = 3',
    '        if s == 1 or s == 3:',
    '            m = 2',
    '        if s == 4 or s == 6:',
    '            m = 1',
    '    if t >= 4:',
    '        m = 0   # PWM: motors off for the second half of every period',
    '    write(m)',
    '    t = (t + 1) & 7'
  ]);

  // proportional steering with PWM: k is the steering state (centre = mid), the correction slows the inner wheel by (k - mid)/per
  function pctrl(per, lo, hi, lang) {
    var mid = per / 2, mask = per - 1;
    if (lang === 'c') return J([
      'uint8_t k = ' + mid + ', t = 0, dl = ' + per + ', dr = ' + per + ';   // k: steering state (' + mid + ' = straight), t: PWM step',
      'void main() {',
      '  while (1) {',
      '    uint8_t v = PINB, m = 0;',
      '    if (v == 7) { PORTB = 0; return; }',
      '    if (t == 0) {                       // update the controller once per PWM period',
      '      if (v == 4 || v == 6) { if (k < ' + hi + ') k++; }          // line on the right: steer right',
      '      else if (v == 1 || v == 3) { if (k > ' + lo + ') k--; }     // line on the left: steer left',
      '      else if (v == 2) { if (k > ' + mid + ') k--; else if (k < ' + mid + ') k++; }   // centred: relax',
      '      dl = ' + per + '; dr = ' + per + ';',
      '      if (k > ' + mid + ') dr = ' + per + ' - (k - ' + mid + ');   // slow the inner wheel: P control',
      '      if (k < ' + mid + ') dl = ' + per + ' - (' + mid + ' - k);',
      '    }',
      '    if (t < dl) m = 1;                  // software PWM: a wheel runs while t < its duty',
      '    if (t < dr) m |= 2;',
      '    PORTB = m;',
      '    t = (t + 1) & ' + mask + ';',
      '  }',
      '}'
    ]);
    return J([
      'k = ' + mid + '   # steering state (' + mid + ' = straight)',
      't = 0   # PWM step',
      'dl = ' + per,
      'dr = ' + per,
      'while True:',
      '    v = read()',
      '    if v == 7:',
      '        write(0)',
      '        break',
      '    if t == 0:   # update the controller once per PWM period',
      '        if v == 4 or v == 6:',
      '            if k < ' + hi + ':',
      '                k += 1   # line on the right: steer right',
      '        elif v == 1 or v == 3:',
      '            if k > ' + lo + ':',
      '                k -= 1   # line on the left: steer left',
      '        elif v == 2:',
      '            if k > ' + mid + ':',
      '                k -= 1   # centred: relax',
      '            elif k < ' + mid + ':',
      '                k += 1',
      '        dl = ' + per,
      '        dr = ' + per,
      '        if k > ' + mid + ':',
      '            dr = ' + per + ' - (k - ' + mid + ')   # slow the inner wheel: P control',
      '        if k < ' + mid + ':',
      '            dl = ' + per + ' - (' + mid + ' - k)',
      '    m = 0',
      '    if t < dl:',
      '        m = 1   # software PWM: a wheel runs while t < its duty',
      '    if t < dr:',
      '        m |= 2',
      '    write(m)',
      '    t = (t + 1) & ' + mask
    ]);
  }
  C.R7 = pctrl(8, 1, 7, 'c');    PY.R7 = pctrl(8, 1, 7, 'py');
  C.R7b = pctrl(16, 4, 12, 'c'); PY.R7b = pctrl(16, 4, 12, 'py');

  // R8: count the bars (rising edges of "all three sensors black"); the third one is the finish
  C.R8 = J([
    'uint8_t n = 0, was = 0, last = 0;   // n: bars counted, was: the previous reading was a bar',
    'void main() {',
    '  while (1) {',
    '    uint8_t s = PINB, m;',
    '    if (s == 7) {',
    '      if (!was) { n++; was = 1; }   // a new bar: count it once, not on every reading',
    '      if (n == 3) { PORTB = 0; return; }   // the third bar is the finish',
    '      m = 3;                          // the first two: just drive over them',
    '    } else {',
    '      was = 0;',
    '      if (s == 0) {',
    '        m = 3;',
    '        if (last == 1 || last == 3) m = 6;',
    '        if (last == 4 || last == 6) m = 9;',
    '      } else {',
    '        last = s;',
    '        m = 3;',
    '        if (s == 1 || s == 3) m = 2;',
    '        if (s == 4 || s == 6) m = 1;',
    '      }',
    '    }',
    '    PORTB = m;',
    '  }',
    '}'
  ]);
  PY.R8 = J([
    'n = 0      # bars counted',
    'was = 0    # the previous reading was a bar',
    'last = 0',
    'while True:',
    '    s = read()',
    '    if s == 7:',
    '        if was == 0:',
    '            n += 1   # a new bar: count it once, not on every reading',
    '            was = 1',
    '        if n == 3:',
    '            write(0)   # the third bar is the finish',
    '            break',
    '        m = 3   # the first two: just drive over them',
    '    else:',
    '        was = 0',
    '        if s == 0:',
    '            m = 3',
    '            if last == 1 or last == 3:',
    '                m = 6',
    '            if last == 4 or last == 6:',
    '                m = 9',
    '        else:',
    '            last = s',
    '            m = 3',
    '            if s == 1 or s == 3:',
    '                m = 2',
    '            if s == 4 or s == 6:',
    '                m = 1',
    '    write(m)'
  ]);

  // R9: bar 1 starts the school zone (slow: duty 3/8), bar 2 ends it (full speed), bar 3 is the finish
  C.R9 = J([
    'uint8_t n = 0, was = 0, last = 0, t = 0, d = 8;   // d: duty of the wheels in eighths (8 = full speed)',
    'void main() {',
    '  while (1) {',
    '    uint8_t s = PINB, m;',
    '    if (s == 7) {',
    '      if (!was) {',
    '        n++; was = 1;',
    '        if (n == 1) d = 3;   // bar 1: the zone starts, slow down',
    '        if (n == 2) d = 8;   // bar 2: the zone is over, full speed',
    '      }',
    '      if (n == 3) { PORTB = 0; return; }',
    '      m = 3;',
    '    } else {',
    '      was = 0;',
    '      if (s == 0) {',
    '        m = 3;',
    '        if (last == 1 || last == 3) m = 6;',
    '        if (last == 4 || last == 6) m = 9;',
    '      } else {',
    '        last = s;',
    '        m = 3;',
    '        if (s == 1 || s == 3) m = 2;',
    '        if (s == 4 || s == 6) m = 1;',
    '      }',
    '    }',
    '    if (t >= d) m = 0;   // software PWM: the wheels run only while t < d',
    '    PORTB = m;',
    '    t = (t + 1) & 7;',
    '  }',
    '}'
  ]);
  PY.R9 = J([
    'n = 0      # bars counted',
    'was = 0    # the previous reading was a bar',
    'last = 0',
    't = 0',
    'd = 8      # duty of the wheels in eighths (8 = full speed)',
    'while True:',
    '    s = read()',
    '    if s == 7:',
    '        if was == 0:',
    '            n += 1',
    '            was = 1',
    '            if n == 1:',
    '                d = 3   # bar 1: the zone starts, slow down',
    '            if n == 2:',
    '                d = 8   # bar 2: the zone is over, full speed',
    '        if n == 3:',
    '            write(0)',
    '            break',
    '        m = 3',
    '    else:',
    '        was = 0',
    '        if s == 0:',
    '            m = 3',
    '            if last == 1 or last == 3:',
    '                m = 6',
    '            if last == 4 or last == 6:',
    '                m = 9',
    '        else:',
    '            last = s',
    '            m = 3',
    '            if s == 1 or s == 3:',
    '                m = 2',
    '            if s == 4 or s == 6:',
    '                m = 1',
    '    if t >= d:',
    '        m = 0   # software PWM: the wheels run only while t < d',
    '    write(m)',
    '    t = (t + 1) & 7'
  ]);

  // the example for a track: the task-specific one when there is one, else the plain follower
  function exampleFor(lang, id) { var set = lang === 'py' ? PY : C; return set[id] || set._; }
  return { c: C, py: PY, exampleFor: exampleFor };
});
