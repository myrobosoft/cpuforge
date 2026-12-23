/*
 * robotapi.js — v2.68: Arduino-style C and MicroPython-style Python for the line-following robot. No DOM.
 *
 * The robot lab's C and Python compilers (cc.js, py.js) only know the chip's registers: PINB (sensors) and PORTB (motors),
 * read() and write(). This module lets a program use the calls people meet on real boards instead:
 *
 *   C (Arduino)       pinMode(p, m)  digitalRead(p)  digitalWrite(p, v)  analogWrite(p, v)  delay(ms)
 *                     setup() + loop()  (a main() is generated)      INPUT OUTPUT HIGH LOW  SENSOR_* MOTOR_*
 *   Python (MicroPython)  from machine import Pin, PWM   import time
 *                     s = Pin(1, Pin.IN)   m = Pin(0, Pin.OUT)   s.value()   m.value(1)   m.on() m.off()
 *                     pwm = PWM(Pin(0))   pwm.duty(128)          time.sleep_ms(10)
 *
 * How: a short prelude (the Arduino functions written in the same C / Python subset) is put in front of the program and the
 * result goes through the ordinary compiler, so what you see after "Assemble" is exactly what the chip runs. The MicroPython
 * objects are plain pin numbers underneath (a Pin variable holds its number, p.value() becomes a function call): this is
 * a line-by-line text rewrite, so error line numbers stay the ones in the user's file.
 *
 * Differences from the real boards (also in the help): pin n of the input side is sensor bit n and pin n of the output side
 * is motor bit n (like PINB / PORTB on an AVR); every value is 8-bit; delay(ms) takes 0..255; analogWrite / PWM.duty take 0..255
 * and only pins 0 and 1 (the forward motors) have a PWM unit. The unit is part of the simulated robot, like the timer of a real
 * board: writing the output port with bit 7 set is a duty command (bit 6 = wheel, bits 0..5 = duty 0..63), after which that wheel
 * runs at its duty whenever its motor bit is on, whatever the program is doing. (So the program has nothing to keep up.)
 * Programs that use none of these names are passed through unchanged, so the register style keeps working.
 */
(function (root, factory) {
  var api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.RobotAPI = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // inner-loop counts that make delay(1) last about 100 cycles = 1 ms of the simulated clock (measured per chip and language, see tests/robotapi.test.js)
  var CAL = {
    c:  { avr: { plain: 23 }, arm: { plain: 15 } },
    py: { avr: { plain: 23 }, arm: { plain: 15 } }
  };
  function J(a) { return a.join('\n') + '\n'; }
  function count(s) { return s === '' ? 0 : s.split('\n').length - 1; }

  var C_NAMES = ['pinMode', 'digitalRead', 'digitalWrite', 'analogWrite', 'analogRead', 'delay'];
  var C_CONSTS = { INPUT: 0, OUTPUT: 1, HIGH: 1, LOW: 0, SENSOR_LEFT: 0, SENSOR_CENTER: 1, SENSOR_RIGHT: 2, MOTOR_LEFT: 0, MOTOR_RIGHT: 1, MOTOR_LEFT_BACK: 2, MOTOR_RIGHT_BACK: 3, DISTANCE_FRONT: 3, DISTANCE_LEFT: 4, DISTANCE_RIGHT: 5 };

  function stripComments(src) { return String(src).replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, function (m) { return m.replace(/[^\n]/g, ' '); }); }

  // ---------------------------------------------------------------- C
  function usesC(src) {
    var t = stripComments(src), i, k;
    for (i = 0; i < C_NAMES.length; i++) if (new RegExp('\\b' + C_NAMES[i] + '\\s*\\(').test(t)) return true;
    if (/\bvoid\s+loop\s*\(/.test(t) && !/\bmain\s*\(/.test(t)) return true;
    for (k in C_CONSTS) if (new RegExp('\\b' + k + '\\b').test(t)) return true;
    return false;
  }
  function definesC(t, name) { return new RegExp('\\b(void|uint8_t)\\s+' + name + '\\s*\\(').test(t) || new RegExp('#define\\s+' + name + '\\b').test(t); }

  function prepareC(kind, src) {
    var t = stripComments(src);
    if (!usesC(src)) return { src: String(src), offset: 0 };
    var cal = CAL.c[kind] || CAL.c.avr, pwm = /\banalogWrite\s*\(/.test(t), L = [], k;
    for (k in C_CONSTS) if (!definesC(t, k)) L.push('#define ' + k + ' ' + C_CONSTS[k]);
    L.push('uint8_t _pb = 0;   // the motor bits last written');
    if (!definesC(t, 'pinMode')) L.push('void pinMode(uint8_t p, uint8_t m) { }');
    if (!definesC(t, 'digitalRead')) L.push('uint8_t digitalRead(uint8_t p) { uint8_t s = PINB; return (s >> p) & 1; }');
    if (!definesC(t, 'digitalWrite')) L.push(pwm
      ? 'void digitalWrite(uint8_t p, uint8_t v) { if (p < 2) { PORTB = 128 | (p << 6) | 63; } if (v) { _pb |= 1 << p; } else { _pb &= ~(1 << p); } PORTB = _pb; }   // full power again'
      : 'void digitalWrite(uint8_t p, uint8_t v) { if (v) { _pb |= 1 << p; } else { _pb &= ~(1 << p); } PORTB = _pb; }');
    if (pwm && !definesC(t, 'analogWrite')) L.push(
      'void analogWrite(uint8_t p, uint8_t v) {   // v: 0..255; PORTB with bit 7 set = a duty command for the wheel',
      '  if (p < 2) {',
      '    PORTB = 128 | (p << 6) | (v >> 2);',
      '    if (v) { _pb |= 1 << p; } else { _pb &= ~(1 << p); }',
      '    PORTB = _pb;',
      '  } else { digitalWrite(p, v > 127); }',
      '}');
    if (/\banalogRead\s*\(/.test(t) && !definesC(t, 'analogRead')) L.push('uint8_t analogRead(uint8_t p) { PORTB = 64 | (p - 3); return PINB >> 3; }   // distance sensor: cm, 0..31 (31 = nothing in range)');
    if (!definesC(t, 'delay')) L.push('void delay(uint8_t ms) { uint8_t i, j; for (i = 0; i < ms; i++) { for (j = 0; j < ' + cal.plain + '; j++) { } } }');
    var pre = L.join('\n') + '\n', post = '';
    if (/\bvoid\s+loop\s*\(/.test(t) && !/\bmain\s*\(/.test(t)) post = '\nvoid main() {' + (/\bvoid\s+setup\s*\(/.test(t) ? ' setup();' : '') + ' while (1) { loop(); } }\n';
    return { src: pre + String(src) + post, offset: count(pre) };
  }

  // ---------------------------------------------------------------- Python
  var PY_CONSTS = ['SENSOR_LEFT = 0', 'SENSOR_CENTER = 1', 'SENSOR_RIGHT = 2', 'MOTOR_LEFT = 0', 'MOTOR_RIGHT = 1', 'MOTOR_LEFT_BACK = 2', 'MOTOR_RIGHT_BACK = 3', 'DISTANCE_FRONT = 3', 'DISTANCE_LEFT = 4', 'DISTANCE_RIGHT = 5'];
  function usesPy(src) {
    var t = String(src).replace(/#[^\n]*/g, '');
    return /^\s*(from\s+(machine|time|utime)\s+import|import\s+(machine|time|utime))\b/m.test(t) || /\b(Pin|PWM|ADC)\s*\(/.test(t) || /\bsleep_ms\s*\(/.test(t);
  }
  // index of the ')' that closes the '(' at position open (strings do not exist in the subset); -1 if unbalanced
  function matchParen(s, open) { var d = 0, i; for (i = open; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') { d--; if (d === 0) return i; } } return -1; }
  function splitArgs(a) { var out = [], d = 0, cur = '', i; for (i = 0; i < a.length; i++) { var ch = a[i]; if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim() !== '' || out.length) out.push(cur.trim()); return out; }

  // rewrite one line of code (no comment) ; returns {code, errs:[codeName]}
  function rewriteLine(code, errs) {
    var s = code, m, guard = 0;
    s = s.replace(/\b(machine|time|utime)\.(?=[A-Za-z_])/g, function (all, mod) { return mod === 'machine' ? '' : 'time.'; });
    s = s.replace(/\btime\.sleep_ms\b/g, 'delay').replace(/\bsleep_ms\s*\(/g, 'delay(');
    if (/\btime\.(sleep|sleep_us)\b/.test(s)) { errs.push('sleep'); s = s.replace(/\btime\.(sleep|sleep_us)\b/g, 'delay'); }
    // Pin(n, ...) and PWM(p, ...) -> the first argument (the pin number)
    var re = /\b(Pin|PWM|ADC)\s*\(/g;
    while ((m = re.exec(s)) !== null && guard++ < 50) {
      if (m.index > 0 && s[m.index - 1] === '.') continue;
      var open = m.index + m[0].length - 1, close = matchParen(s, open);
      if (close < 0) break;
      var args = splitArgs(s.slice(open + 1, close)), first = args.length ? args[0] : '';
      if (first === '' || /^[A-Za-z_]\w*\s*=/.test(first)) { errs.push('pinarg'); first = '0'; }
      s = s.slice(0, m.index) + first + s.slice(close + 1); re.lastIndex = m.index;   // rescan: PWM(Pin(0)) -> Pin(0) -> 0
    }
    s = s.replace(/\bPin\.IN\b/g, '0').replace(/\bPin\.OUT\b/g, '1');
    // method calls on a pin variable
    var mre = /\b([A-Za-z_]\w*)\.(value|on|off|high|low|duty|duty_u16|freq|init|read|read_u16)\s*\(/g;
    guard = 0;
    while ((m = mre.exec(s)) !== null && guard++ < 200) {
      var o = m.index + m[0].length - 1, c = matchParen(s, o); if (c < 0) break;
      var a = splitArgs(s.slice(o + 1, c)), name = m[1], meth = m[2], rep;
      if (meth === 'value') rep = a.length ? '_pin_write(' + name + ', ' + a[0] + ')' : '_pin_read(' + name + ')';
      else if (meth === 'on' || meth === 'high') rep = '_pin_write(' + name + ', 1)';
      else if (meth === 'off' || meth === 'low') rep = '_pin_write(' + name + ', 0)';
      else if (meth === 'duty') { if (a.length) rep = '_pwm_duty(' + name + ', ' + a[0] + ')'; else { errs.push('dutyread'); rep = '0'; } }
      else if (meth === 'duty_u16') { errs.push('dutyu16'); rep = '_nop()'; }
      else if (meth === 'read') rep = '_adc_read(' + name + ')';
      else if (meth === 'read_u16') { errs.push('readu16'); rep = '_nop()'; }
      else rep = '_nop()';   // freq(), init(): nothing to set on the simulated board
      s = s.slice(0, m.index) + rep + s.slice(c + 1); mre.lastIndex = m.index;   // rescan: a.value(b.value()) has a call inside
    }
    return s;
  }

  function preparePy(kind, src) {
    if (!usesPy(src)) return { src: String(src), offset: 0 };
    var lines = String(src).split('\n'), errors = [], pwm = false, i;
    for (i = 0; i < lines.length; i++) {
      var raw = lines[i], hash = raw.indexOf('#'), code = hash < 0 ? raw : raw.slice(0, hash), cmt = hash < 0 ? '' : raw.slice(hash);
      var ind = /^\s*/.exec(code)[0];
      if (/^\s*(from\s+(machine|time|utime)\s+import\s+.+|import\s+(machine|time|utime)(\s+as\s+\w+)?)\s*$/.test(code)) { lines[i] = ind + 'pass' + (cmt ? '  ' + cmt : ''); continue; }
      var errs = [], out = rewriteLine(code, errs);
      if (/_pwm_duty\(/.test(out)) pwm = true;
      errs.forEach(function (e) { errors.push({ line: i + 1, code: e }); });
      lines[i] = out + cmt;
    }
    var cal = CAL.py[kind] || CAL.py.avr, L = PY_CONSTS.slice();
    L.push('_pb = 0', 'def _nop():', '    pass');
    L.push('def _pin_read(p):', '    return (read() >> p) & 1');
    L.push('def _pin_write(p, v):', '    global _pb');
    if (pwm) L.push('    if p < 2:', '        write(128 | (p << 6) | 63)   # a digital write gives full power again');
    L.push('    if v:', '        _pb |= 1 << p', '    else:', '        _pb &= ~(1 << p)', '    write(_pb)');
    if (pwm) L.push(
      'def _pwm_duty(p, v):   # v: 0..255; write() with bit 7 set = a duty command for the wheel',
      '    global _pb',
      '    if p < 2:',
      '        write(128 | (p << 6) | (v >> 2))',
      '        if v:',
      '            _pb |= 1 << p',
      '        else:',
      '            _pb &= ~(1 << p)',
      '        write(_pb)',
      '    else:',
      '        _pin_write(p, v > 127)');
    if (/_adc_read\(/.test(lines.join('\n'))) L.push('def _adc_read(p):   # distance sensor: cm, 0..31 (31 = nothing in range)', '    write(64 | (p - 3))', '    return read() >> 3');
    L.push('def delay(ms):', '    for i in range(ms):', '        for j in range(' + cal.plain + '):', '            pass');
    var pre = L.join('\n') + '\n';
    return { src: pre + lines.join('\n'), offset: count(pre), errors: errors };
  }

  var PYERR = {
    sleep: ['time.sleep() is not available (no floats): use time.sleep_ms(n) with n from 0 to 255.', 'time.sleep() در دسترس نیست (اعشار نداریم): از time.sleep_ms(n) با n بین ۰ تا ۲۵۵ استفاده کن.'],
    pinarg: ['Pin(...) needs the pin number as its first argument, for example Pin(1, Pin.IN).', 'Pin(...) باید شمارهٔ پین را به‌عنوان اولین آرگومان بگیرد، مثلاً Pin(1, Pin.IN).'],
    dutyread: ['pwm.duty() cannot be read back here: keep the value in a variable.', 'مقدار pwm.duty() قابل خواندن نیست: آن را در یک متغیر نگه دار.'],
    readu16: ['ADC.read_u16() is not available: use adc.read(), which gives the distance in cm (0..31).', 'ADC.read_u16() در دسترس نیست: از adc.read() استفاده کن؛ فاصله را به سانتی‌متر می‌دهد (۰ تا ۳۱).'],
    dutyu16: ['duty_u16() is not available: use pwm.duty(v) with v from 0 to 255.', 'duty_u16() در دسترس نیست: از pwm.duty(v) با v بین ۰ تا ۲۵۵ استفاده کن.']
  };
  function describe(code, lang) { var e = PYERR[code]; return e ? e[lang === 'fa' ? 1 : 0] : code; }

  function prepare(lang, kind, src) { return lang === 'py' ? preparePy(kind, src) : prepareC(kind, src); }
  function uses(lang, src) { return lang === 'py' ? usesPy(src) : usesC(src); }

  return { prepare: prepare, uses: uses, describe: describe, CAL: CAL, C_CONSTS: C_CONSTS };
});
