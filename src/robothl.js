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

  // ---- v2.68: the same tracks in Arduino C and MicroPython (robotapi.js adds the functions in front before compiling) ----
  // pin n of the sensors is bit n of PINB (SENSOR_LEFT 0, CENTER 1, RIGHT 2); pin n of the motors is bit n of PORTB (MOTOR_LEFT 0, RIGHT 1, then the two reverse pins 2 and 3)
  var CA = {}, PM = {};
  var C_PINS = [
    'void setup() {',
    '  pinMode(SENSOR_LEFT, INPUT);',
    '  pinMode(SENSOR_CENTER, INPUT);',
    '  pinMode(SENSOR_RIGHT, INPUT);',
    '  pinMode(MOTOR_LEFT, OUTPUT);',
    '  pinMode(MOTOR_RIGHT, OUTPUT);',
    '}'
  ];
  var C_SENSE = [
    '  uint8_t l = digitalRead(SENSOR_LEFT);',
    '  uint8_t c = digitalRead(SENSOR_CENTER);',
    '  uint8_t r = digitalRead(SENSOR_RIGHT);   // 1 = black line under that sensor'
  ];
  function cDrive(analog) {
    return analog ? [
      'void drive(uint8_t lf, uint8_t rf, uint8_t lb, uint8_t rb) {   // forward and reverse for each wheel',
      '  analogWrite(MOTOR_LEFT, lf ? speed : 0);     // PWM: speed 0..255',
      '  analogWrite(MOTOR_RIGHT, rf ? speed : 0);',
      '  digitalWrite(MOTOR_LEFT_BACK, lb);',
      '  digitalWrite(MOTOR_RIGHT_BACK, rb);',
      '}'
    ] : [
      'void drive(uint8_t lf, uint8_t rf, uint8_t lb, uint8_t rb) {   // forward and reverse for each wheel',
      '  digitalWrite(MOTOR_LEFT, lf);',
      '  digitalWrite(MOTOR_RIGHT, rf);',
      '  digitalWrite(MOTOR_LEFT_BACK, lb);',
      '  digitalWrite(MOTOR_RIGHT_BACK, rb);',
      '}'
    ];
  }
  var C_STEER = [
    '  if (!l && !c && !r) {                  // line lost (a dashed gap): straight, unless it was last seen on a side',
    '    if (side == 1) drive(0, 1, 1, 0);        // pivot left',
    '    else if (side == 2) drive(1, 0, 0, 1);   // pivot right',
    '    else drive(1, 1, 0, 0);',
    '  } else {',
    '    side = 0;',
    '    if (l && !r) side = 1;',
    '    if (r && !l) side = 2;',
    '    if (side == 1) drive(0, 1, 0, 0);        // line on the left: only the right wheel',
    '    else if (side == 2) drive(1, 0, 0, 0);   // line on the right: only the left wheel',
    '    else drive(1, 1, 0, 0);',
    '  }'
  ];
  CA._ = J(['uint8_t side = 0;   // where the line was last seen: 1 left, 2 right, 0 centre'].concat(C_PINS, [''], cDrive(false), ['', 'void loop() {'], C_SENSE, [
    '  if (l && c && r) { drive(0, 0, 0, 0); return; }   // finish bar: stop'
  ], C_STEER, ['}']));
  // R6: the plain follower at half speed (analogWrite 128 = 50 % duty)
  CA.R6 = J(['uint8_t side = 0, speed = 128;   // speed: PWM duty of the wheels, 0..255'].concat(C_PINS, [''], cDrive(true), ['', 'void loop() {'], C_SENSE, [
    '  if (l && c && r) { drive(0, 0, 0, 0); return; }'
  ], C_STEER, ['}']));
  // R7 / R7b: proportional steering: k is the steering state, the inner wheel is slowed by (k - 128)
  function cP(lo, hi, step) {
    return J([
      'uint8_t k = 128;   // steering state (128 = straight)',
      ''].concat(C_PINS, ['', 'void loop() {', '  uint8_t dl = 255, dr = 255;'], C_SENSE, [
      '  if (l && r) { analogWrite(MOTOR_LEFT, 0); analogWrite(MOTOR_RIGHT, 0); return; }   // both outer sensors black = the finish bar (works even when the robot is not square to it)',
      '  if (r && !l) { if (k < ' + hi + ') k += ' + step + '; }          // line on the right: steer right',
      '  else if (l && !r) { if (k > ' + lo + ') k -= ' + step + '; }     // line on the left: steer left',
      '  else if (c && !l && !r) { if (k > 128) k -= ' + step + '; else if (k < 128) k += ' + step + '; }   // centred: relax',
      '  if (k > 128) dr = 255 - (k - 128);   // slow the inner wheel: P control',
      '  if (k < 128) dl = 255 - (128 - k);',
      '  analogWrite(MOTOR_LEFT, dl);',
      '  analogWrite(MOTOR_RIGHT, dr);',
      '}']));
  }
  CA.R7 = cP(32, 224, 32); CA.R7b = cP(32, 224, 16);   // R7b: the same, in finer steps
  // R8 / R9: count the bars (a rising edge of "all three black")
  function cBars(slow) {
    return J(['uint8_t side = 0, n = 0, was = 0' + (slow ? ', speed = 255;   // speed: PWM duty, 255 = full' : ';   // n: bars counted, was: the last reading was a bar')].concat(C_PINS, [''], cDrive(!!slow), ['', 'void loop() {'], C_SENSE, [
      '  if (l && c && r) {',
      '    if (!was) {',
      '      n++; was = 1;                   // a new bar: count it once, not on every reading'
    ], slow ? ['      if (n == 1) speed = 96;         // bar 1: the zone starts, slow down', '      if (n == 2) speed = 255;        // bar 2: the zone is over, full speed'] : [], [
      '    }',
      '    if (n == 3) { drive(0, 0, 0, 0); return; }   // the third bar is the finish',
      '    drive(1, 1, 0, 0);                // the first two: just drive over them',
      '  } else {',
      '    was = 0;'
    ], C_STEER.map(function (x) { return '  ' + x; }), ['  }', '}']));
  }
  CA.R8 = cBars(false); CA.R9 = cBars(true);
  // R10 / R11: the distance sensor. analogRead(DISTANCE_FRONT) = centimetres to the nearest thing ahead (31 = nothing within 31 cm)
  CA.R10 = J(['uint8_t side = 0;   // where the line was last seen: 1 left, 2 right, 0 centre'].concat(C_PINS, [''], cDrive(false), ['', 'void loop() {'], C_SENSE, [
    '  if (analogRead(DISTANCE_FRONT) <= 8) { drive(0, 0, 0, 0); return; }   // 8 cm from the wall: stop'
  ], C_STEER, ['}']));
  CA.R11 = J(['uint8_t side = 0;   // where the line was last seen: 1 left, 2 right, 0 centre'].concat(C_PINS, [''], cDrive(false), ['', 'void loop() {'], C_SENSE, [
    '  if (l && c && r) { drive(0, 0, 0, 0); return; }                       // finish bar: stop for good',
    '  if (analogRead(DISTANCE_FRONT) <= 9) { drive(0, 0, 0, 0); return; }   // something ahead: wait (loop() runs again and again until it is gone)'
  ], C_STEER, ['}']));


  // R13: sumo. Back off when a line sensor sees the black edge, push when the front sensor sees the block, otherwise spin left to look for it
  CA.R13 = J([
    'void setup() {',
    '  pinMode(MOTOR_LEFT, OUTPUT);',
    '  pinMode(MOTOR_RIGHT, OUTPUT);',
    '}',
    '',
    'void drive(uint8_t lf, uint8_t rf, uint8_t lb, uint8_t rb) {',
    '  digitalWrite(MOTOR_LEFT, lf);',
    '  digitalWrite(MOTOR_RIGHT, rf);',
    '  digitalWrite(MOTOR_LEFT_BACK, lb);',
    '  digitalWrite(MOTOR_RIGHT_BACK, rb);',
    '}',
    '',
    'void loop() {',
    '  uint8_t edge = digitalRead(SENSOR_LEFT) | digitalRead(SENSOR_CENTER) | digitalRead(SENSOR_RIGHT);',
    '  if (edge) {                                   // the black edge of the ring: back off and turn away',
    '    drive(0, 0, 1, 1);',
    '    delay(250);',
    '    drive(0, 1, 1, 0);',
    '    delay(250);',
    '    return;',
    '  }',
    '  if (analogRead(DISTANCE_FRONT) < 31) {        // the block is ahead: push',
    '    drive(1, 1, 0, 0);',
    '  } else {                                      // nothing ahead: spin left on the spot and look',
    '    drive(0, 1, 1, 0);',
    '  }',
    '}'
  ]);
  // R12: the maze. Keep the left wall at 8 cm (steer by the PWM unit), pivot right when the front is blocked, stop on the black exit bar
  CA.R12 = J([
    'void setup() {',
    '  pinMode(MOTOR_LEFT, OUTPUT);',
    '  pinMode(MOTOR_RIGHT, OUTPUT);',
    '}',
    '',
    'void go(uint8_t left, uint8_t right) {          // wheel speeds 0..255, both forward',
    '  analogWrite(MOTOR_LEFT, left);',
    '  analogWrite(MOTOR_RIGHT, right);',
    '  digitalWrite(MOTOR_LEFT_BACK, 0);',
    '  digitalWrite(MOTOR_RIGHT_BACK, 0);',
    '}',
    '',
    'void loop() {',
    '  uint8_t f = analogRead(DISTANCE_FRONT);      // cm to the wall ahead',
    '  uint8_t l = analogRead(DISTANCE_LEFT);       // cm to the wall on the left (31 = an opening)',
    '  uint8_t s = digitalRead(SENSOR_LEFT) | digitalRead(SENSOR_CENTER) | digitalRead(SENSOR_RIGHT);',
    '  uint8_t d, left = 255, right = 255;',
    '  if (s) { go(0, 0); return; }                  // the black bar: the exit',
    '  if (f < 9) {                                  // wall ahead: pivot right',
    '    analogWrite(MOTOR_LEFT, 200);',
    '    analogWrite(MOTOR_RIGHT, 0);',
    '    digitalWrite(MOTOR_RIGHT_BACK, 1);',
    '    return;',
    '  }',
    '  if (l > 8) {                                  // too far from the left wall (or an opening): steer left',
    '    d = l - 8;',
    '    if (d > 6) d = 6;',
    '    left = 255 - 35 * d;',
    '  }',
    '  if (l < 8) {                                  // too close: steer right',
    '    d = 8 - l;',
    '    if (d > 6) d = 6;',
    '    right = 255 - 35 * d;',
    '  }',
    '  go(left, right);                              // proportional steering: the bigger the error, the slower the inner wheel',
    '}'
  ]);

  var P_PINS = [
    'from machine import Pin',
    '',
    's_left = Pin(SENSOR_LEFT, Pin.IN)        # pin numbers: sensors 0 1 2, motors 0 1 (forward) 2 3 (reverse)',
    's_centre = Pin(SENSOR_CENTER, Pin.IN)',
    's_right = Pin(SENSOR_RIGHT, Pin.IN)'
  ];
  var P_SENSE = [
    '    l = s_left.value()',
    '    c = s_centre.value()',
    '    r = s_right.value()   # 1 = black line under that sensor'
  ];
  function pDrive(analog) {
    return analog ? [
      'from machine import PWM',
      'm_left = PWM(Pin(MOTOR_LEFT))     # a wheel with speed control (duty 0..255)',
      'm_right = PWM(Pin(MOTOR_RIGHT))',
      'm_left_back = Pin(MOTOR_LEFT_BACK, Pin.OUT)',
      'm_right_back = Pin(MOTOR_RIGHT_BACK, Pin.OUT)',
      '',
      'def drive(lf, rf, lb, rb):   # forward and reverse for each wheel',
      '    m_left.duty(speed if lf else 0)',
      '    m_right.duty(speed if rf else 0)',
      '    m_left_back.value(lb)',
      '    m_right_back.value(rb)'
    ] : [
      'm_left = Pin(MOTOR_LEFT, Pin.OUT)',
      'm_right = Pin(MOTOR_RIGHT, Pin.OUT)',
      'm_left_back = Pin(MOTOR_LEFT_BACK, Pin.OUT)',
      'm_right_back = Pin(MOTOR_RIGHT_BACK, Pin.OUT)',
      '',
      'def drive(lf, rf, lb, rb):   # forward and reverse for each wheel',
      '    m_left.value(lf)',
      '    m_right.value(rf)',
      '    m_left_back.value(lb)',
      '    m_right_back.value(rb)'
    ];
  }
  var P_STEER = [
    '    if not l and not c and not r:     # line lost (a dashed gap): straight, unless it was last seen on a side',
    '        if side == 1:',
    '            drive(0, 1, 1, 0)         # pivot left',
    '        elif side == 2:',
    '            drive(1, 0, 0, 1)         # pivot right',
    '        else:',
    '            drive(1, 1, 0, 0)',
    '    else:',
    '        side = 0',
    '        if l and not r:',
    '            side = 1',
    '        if r and not l:',
    '            side = 2',
    '        if side == 1:',
    '            drive(0, 1, 0, 0)         # line on the left: only the right wheel',
    '        elif side == 2:',
    '            drive(1, 0, 0, 0)         # line on the right: only the left wheel',
    '        else:',
    '            drive(1, 1, 0, 0)'
  ];
  PM._ = J(P_PINS.concat([''], pDrive(false), ['', 'side = 0   # where the line was last seen: 1 left, 2 right, 0 centre', 'while True:'], P_SENSE, [
    '    if l and c and r:   # finish bar: stop',
    '        drive(0, 0, 0, 0)',
    '        break'
  ], P_STEER));
  PM.R6 = J(P_PINS.concat([''], pDrive(true), ['', 'side = 0', 'speed = 128   # PWM duty of the wheels, 0..255', 'while True:'], P_SENSE, [
    '    if l and c and r:',
    '        drive(0, 0, 0, 0)',
    '        break'
  ], P_STEER));
  function pP(lo, hi, step) {
    return J(P_PINS.concat(['from machine import PWM', 'm_left = PWM(Pin(MOTOR_LEFT))', 'm_right = PWM(Pin(MOTOR_RIGHT))', '', 'k = 128   # steering state (128 = straight)', 'while True:'], P_SENSE, [
      '    dl = 255',
      '    dr = 255',
      '    if l and r:   # both outer sensors black = the finish bar (works even when the robot is not square to it)',
      '        m_left.duty(0)',
      '        m_right.duty(0)',
      '        break',
      '    if r and not l:',
      '        if k < ' + hi + ':',
      '            k += ' + step + '   # line on the right: steer right',
      '    elif l and not r:',
      '        if k > ' + lo + ':',
      '            k -= ' + step + '   # line on the left: steer left',
      '    elif c and not l and not r:',
      '        if k > 128:',
      '            k -= ' + step + '   # centred: relax',
      '        elif k < 128:',
      '            k += ' + step,
      '    if k > 128:',
      '        dr = 255 - (k - 128)   # slow the inner wheel: P control',
      '    if k < 128:',
      '        dl = 255 - (128 - k)',
      '    m_left.duty(dl)',
      '    m_right.duty(dr)']));
  }
  PM.R7 = pP(32, 224, 32); PM.R7b = pP(32, 224, 16);
  function pBars(slow) {
    return J(P_PINS.concat([''], pDrive(!!slow), ['', 'side = 0', 'n = 0      # bars counted', 'was = 0    # the last reading was a bar'].concat(slow ? ['speed = 255   # PWM duty, 255 = full'] : [], ['while True:']), P_SENSE, [
      '    if l and c and r:',
      '        if not was:',
      '            n += 1   # a new bar: count it once, not on every reading',
      '            was = 1'
    ], slow ? ['            if n == 1:', '                speed = 96    # bar 1: the zone starts, slow down', '            if n == 2:', '                speed = 255   # bar 2: the zone is over, full speed'] : [], [
      '        if n == 3:   # the third bar is the finish',
      '            drive(0, 0, 0, 0)',
      '            break',
      '        drive(1, 1, 0, 0)   # the first two: just drive over them',
      '    else:',
      '        was = 0'
    ], P_STEER.map(function (x) { return '    ' + x; })));
  }
  PM.R8 = pBars(false); PM.R9 = pBars(true);
  var P_DIST = ['from machine import ADC', 'front = ADC(Pin(DISTANCE_FRONT))   # distance in cm, 0..31 (31 = nothing in range)'];
  PM.R10 = J(P_PINS.concat(P_DIST, [''], pDrive(false), ['', 'side = 0   # where the line was last seen: 1 left, 2 right, 0 centre', 'while True:'], P_SENSE, [
    '    if front.read() <= 8:   # 8 cm from the wall: stop',
    '        drive(0, 0, 0, 0)',
    '        break'
  ], P_STEER));
  PM.R11 = J(P_PINS.concat(P_DIST, [''], pDrive(false), ['', 'side = 0', 'while True:'], P_SENSE, [
    '    if l and c and r:                # finish bar: stop for good',
    '        drive(0, 0, 0, 0)',
    '        break',
    '    elif front.read() <= 9:          # something ahead: wait until it is gone',
    '        drive(0, 0, 0, 0)',
    '    else:'
  ], P_STEER.map(function (x) { return '    ' + x; })));


  PM.R13 = J([
    'from machine import Pin, ADC',
    'from time import sleep_ms',
    '',
    's_left = Pin(SENSOR_LEFT, Pin.IN)',
    's_centre = Pin(SENSOR_CENTER, Pin.IN)',
    's_right = Pin(SENSOR_RIGHT, Pin.IN)',
    'front = ADC(Pin(DISTANCE_FRONT))',
    'm_left = Pin(MOTOR_LEFT, Pin.OUT)',
    'm_right = Pin(MOTOR_RIGHT, Pin.OUT)',
    'b_left = Pin(MOTOR_LEFT_BACK, Pin.OUT)',
    'b_right = Pin(MOTOR_RIGHT_BACK, Pin.OUT)',
    '',
    'def drive(lf, rf, lb, rb):',
    '    m_left.value(lf)',
    '    m_right.value(rf)',
    '    b_left.value(lb)',
    '    b_right.value(rb)',
    '',
    'while True:',
    '    if s_left.value() or s_centre.value() or s_right.value():   # the black edge: back off and turn away',
    '        drive(0, 0, 1, 1)',
    '        sleep_ms(250)',
    '        drive(0, 1, 1, 0)',
    '        sleep_ms(250)',
    '    elif front.read() < 31:         # the block is ahead: push',
    '        drive(1, 1, 0, 0)',
    '    else:                           # nothing ahead: spin left and look',
    '        drive(0, 1, 1, 0)'
  ]);

  PM.R12 = J([
    'from machine import Pin, PWM, ADC',
    '',
    's_left = Pin(SENSOR_LEFT, Pin.IN)',
    's_centre = Pin(SENSOR_CENTER, Pin.IN)',
    's_right = Pin(SENSOR_RIGHT, Pin.IN)',
    'front = ADC(Pin(DISTANCE_FRONT))   # cm to the wall ahead, 0..31',
    'wall = ADC(Pin(DISTANCE_LEFT))     # cm to the wall on the left (31 = an opening)',
    'm_left = PWM(Pin(MOTOR_LEFT))',
    'm_right = PWM(Pin(MOTOR_RIGHT))',
    'back = Pin(MOTOR_RIGHT_BACK, Pin.OUT)',
    '',
    'while True:',
    '    f = front.read()',
    '    l = wall.read()',
    '    if s_left.value() or s_centre.value() or s_right.value():   # the black bar: the exit',
    '        m_left.duty(0)',
    '        m_right.duty(0)',
    '        break',
    '    if f < 9:                       # wall ahead: pivot right',
    '        m_left.duty(200)',
    '        m_right.duty(0)',
    '        back.value(1)',
    '        continue',
    '    back.value(0)',
    '    left = 255',
    '    right = 255',
    '    if l > 8:                       # too far from the left wall (or an opening): steer left',
    '        d = l - 8',
    '        if d > 6:',
    '            d = 6',
    '        left = 255 - 35 * d',
    '    if l < 8:                       # too close: steer right',
    '        d = 8 - l',
    '        if d > 6:',
    '            d = 6',
    '        right = 255 - 35 * d',
    '    m_left.duty(left)               # proportional steering: the bigger the error, the slower the inner wheel',
    '    m_right.duty(right)'
  ]);

  // the example for a track: the task-specific one when there is one, else the plain follower
  function exampleFor(lang, id) { var set = lang === 'py' ? PY : C; return set[id] || set._; }
  // v2.68: the same in Arduino C / MicroPython (the default in the app); exampleFor() above keeps the register style
  function apiExample(lang, id) { var set = lang === 'py' ? PM : CA; return set[id] || set._; }
  return { c: C, py: PY, ca: CA, pm: PM, exampleFor: exampleFor, apiExample: apiExample };
});
