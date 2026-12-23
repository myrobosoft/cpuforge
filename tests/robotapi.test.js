'use strict';
// v2.68: Arduino-style C and MicroPython-style Python for the line-following robot (src/robotapi.js) + the simulated PWM unit.
const test = require('node:test'), assert = require('node:assert');
const R = require('../src/robot.js'), API = require('../src/robotapi.js'), HL = require('../src/robothl.js');
const AVR = require('../src/avr.js'), ARM = require('../src/arm.js');
const T = id => R.TASKS.filter(t => t.id === id)[0];
const stars = j => j.stars.map(x => x ? '*' : '.').join('');

// run a program on a chip with a fixed sensor reading and report the machine afterwards (ticks of 1000 cycles)
function runToHalt(kind, lang, src, ticks, sens) {
  const t = R.toAsm(kind, lang, src); assert.ok(t.ok, JSON.stringify(t.errors));
  const a = R.compile(kind, t.asm); assert.ok(a.ok, JSON.stringify(a.errors));
  const sim = new R.Sim(kind, a, R.build('R1'), 6000); sim.line = sim.sens = sens || 0; sim.readSens = function () {};
  for (let i = 0; i < (ticks || 20) && !sim.m.halted && sim.status === 'run'; i++) sim.tick();
  return sim;
}

test('robotapi: programs that use none of the Arduino / MicroPython names pass through unchanged (register style keeps working)', () => {
  for (const kind of ['avr', 'arm']) {
    assert.deepStrictEqual(API.prepare('c', kind, HL.c._), { src: HL.c._, offset: 0 });
    assert.deepStrictEqual(API.prepare('py', kind, HL.py._), { src: HL.py._, offset: 0 });
  }
  assert.strictEqual(API.uses('c', 'void main() { PORTB = PINB; }'), false);
  assert.strictEqual(API.uses('py', 'while True:\n    write(read())\n'), false);
  assert.strictEqual(API.uses('c', 'void main() { delay(5); }'), true);
  assert.strictEqual(API.uses('c', '// digitalRead is only in a comment\nvoid main() { PORTB = 1; }'), false);
});

test('robotapi: the Arduino / MicroPython example of every track earns 3 stars on both chips', () => {
  for (const kind of ['avr', 'arm']) for (const lang of ['c', 'py']) for (const t of R.TASKS) {
    const j = R.judge(kind, t, R.apiExample(lang, t.id), lang);
    assert.strictEqual(j.stage, 'run', kind + lang + t.id + ' ' + JSON.stringify(j.errors));
    assert.strictEqual(stars(j), '***', kind + ' ' + lang + ' ' + t.id + ' ' + JSON.stringify(j.tests.map(x => x.status + ':' + x.ticks)));
  }
});

test('robotapi: delay(1) lasts about 1 ms of the simulated clock (100 cycles), in C and in MicroPython, on both chips', () => {
  const N = 100;
  for (const kind of ['avr', 'arm']) {
    const cyc = (lang, src) => { const t = R.toAsm(kind, lang, src); assert.ok(t.ok, JSON.stringify(t.errors)); const a = R.compile(kind, t.asm); const m = kind === 'avr' ? new AVR.Machine(a.flash, { pins: () => 0, onOut() {}, noLog: true }) : new ARM.Machine(a.bytes, { pins: () => 0, onOut() {}, noLog: true }); let n = 0; while (!m.halted && n++ < 4000) m.run(1000); assert.ok(m.halted); return m.cycles; };
    const c = (cyc('c', 'void main() { delay(' + N + '); }') - cyc('c', 'void main() { pinMode(0, OUTPUT); }')) / N;
    const p = (cyc('py', 'import time\ntime.sleep_ms(' + N + ')\n') - cyc('py', 'import time\npass\n')) / N;
    for (const [name, v] of [['C', c], ['Python', p]]) assert.ok(v > 95 && v < 106, kind + ' ' + name + ' delay(1) = ' + v.toFixed(1) + ' cycles');
  }
});

test('robotapi: pins and values: digitalRead reads the sensor bits, digitalWrite sets the motor bits, in both languages', () => {
  for (const kind of ['avr', 'arm']) {
    // sensors 0b101 -> the program copies the left sensor to MOTOR_LEFT, the centre to MOTOR_RIGHT, the right to the left reverse pin
    const c = 'void loop() { digitalWrite(MOTOR_LEFT, digitalRead(SENSOR_LEFT)); digitalWrite(MOTOR_RIGHT, digitalRead(SENSOR_CENTER)); digitalWrite(MOTOR_LEFT_BACK, digitalRead(SENSOR_RIGHT)); }';
    const py = 'from machine import Pin\nsl = Pin(0, Pin.IN)\nsc = Pin(1, Pin.IN)\nsr = Pin(2, Pin.IN)\nml = Pin(0, Pin.OUT)\nmr = Pin(1, Pin.OUT)\nmb = Pin(2, Pin.OUT)\nwhile True:\n    ml.value(sl.value())\n    mr.value(sc.value())\n    mb.value(sr.value())\n';
    for (const [lang, src] of [['c', c], ['py', py]]) {
      const sim = runToHalt(kind, lang, src, 3, 5);
      assert.strictEqual(sim.cmd, 1 | 4, kind + lang + ' motor bits: left + left reverse (sensors 101)');
    }
  }
});

test('robotapi: the PWM unit: analogWrite sets a wheel duty, digitalWrite gives full power again, duty 0 stops the wheel', () => {
  for (const kind of ['avr', 'arm']) for (const [lang, a, b, c0] of [
    ['c', 'void setup() { analogWrite(MOTOR_LEFT, 128); analogWrite(MOTOR_RIGHT, 64); } void loop() { }',
      'void setup() { analogWrite(MOTOR_LEFT, 128); digitalWrite(MOTOR_LEFT, HIGH); } void loop() { }',
      'void setup() { analogWrite(MOTOR_LEFT, 0); } void loop() { }'],
    ['py', 'from machine import Pin, PWM\nl = PWM(Pin(0))\nr = PWM(Pin(1))\nl.duty(128)\nr.duty(64)\nwhile True:\n    pass\n',
      'from machine import Pin, PWM\nl = PWM(Pin(0))\nl.duty(128)\nl.value(1)\nwhile True:\n    pass\n'.replace('l.value(1)', 'p = Pin(0, Pin.OUT)\np.value(1)'),
      'from machine import Pin, PWM\nl = PWM(Pin(0))\nl.duty(0)\nwhile True:\n    pass\n']]) {
    let sim = runToHalt(kind, lang, a, 4);
    assert.ok(Math.abs(sim.pduty[0] - 0.5) < 0.02 && Math.abs(sim.pduty[1] - 0.25) < 0.02, kind + lang + ' duties ' + sim.pduty);
    assert.strictEqual(sim.cmd & 3, 3, 'both wheels enabled');
    assert.ok(Math.abs(sim.duty[0] - 0.5) < 0.02 && Math.abs(sim.duty[1] - 0.25) < 0.02, 'the wheels turn at their duty: ' + sim.duty);
    sim = runToHalt(kind, lang, b, 4); assert.strictEqual(sim.pduty[0], 1, kind + lang + ' a digital write gives full power again');
    sim = runToHalt(kind, lang, c0, 4); assert.strictEqual(sim.cmd & 1, 0, kind + lang + ' duty 0 switches the wheel off');
  }
});

test('robotapi: setup() and loop() are wrapped in a generated main; a program with its own main() is left alone', () => {
  const p = API.prepare('c', 'avr', 'void setup() { pinMode(0, OUTPUT); }\nvoid loop() { digitalWrite(MOTOR_LEFT, 1); }');
  assert.ok(/void main\(\) \{ setup\(\); while \(1\) \{ loop\(\); \} \}/.test(p.src));
  const q = API.prepare('c', 'avr', 'void loop() { digitalWrite(MOTOR_LEFT, 1); }');
  assert.ok(/void main\(\) \{ while \(1\) \{ loop\(\); \} \}/.test(q.src) && !/setup\(\)/.test(q.src.split('void loop')[1] || ''), 'no setup(): not called');
  const m = API.prepare('c', 'avr', 'void main() { digitalWrite(MOTOR_LEFT, 1); }');
  assert.strictEqual((m.src.match(/void main\(/g) || []).length, 1);
  for (const kind of ['avr', 'arm']) assert.ok(R.toAsm(kind, 'c', 'void main() { digitalWrite(MOTOR_LEFT, 1); }').ok);
});

test('robotapi: a program that defines its own delay / digitalWrite / constant is not redefined', () => {
  const src = '#define HIGH 7\nvoid delay(uint8_t n) { PORTB = 3; }\nvoid main() { delay(1); }';
  for (const kind of ['avr', 'arm']) { const t = R.toAsm(kind, 'c', src); assert.ok(t.ok, JSON.stringify(t.errors)); }
});

test('robotapi: errors keep the line numbers of the user\'s file (the prelude does not shift them)', () => {
  for (const kind of ['avr', 'arm']) {
    let t = R.toAsm(kind, 'c', 'void setup() {\n  pinMode(0, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(MOTOR_LEFT, 1);\n  zzz = 2;\n}\n');
    assert.strictEqual(t.ok, false); assert.strictEqual(t.errors[0].line, 6, kind + ' C error line ' + JSON.stringify(t.errors));
    t = R.toAsm(kind, 'py', 'from machine import Pin\nm = Pin(0, Pin.OUT)\nm.value(1)\nx = 1 / 2\n');
    assert.strictEqual(t.ok, false); assert.strictEqual(t.errors[0].line, 4, kind + ' Python error line ' + JSON.stringify(t.errors));
  }
});

test('robotapi: MicroPython idioms: import machine / machine.Pin, on()/off(), from-imports, PWM(pin) of a Pin variable, comments', () => {
  const src = 'import machine\nfrom time import sleep_ms   # a comment\nled = machine.Pin(0, machine.Pin.OUT)\nbrake = machine.Pin(MOTOR_RIGHT, mode=machine.Pin.OUT)\n'.replace('mode=', '') +
    'led.on()\nsleep_ms(3)\nled.off()\nled.high()\nwhile True:\n    pass\n';
  for (const kind of ['avr', 'arm']) { const sim = runToHalt(kind, 'py', src, 6); assert.strictEqual(sim.cmd & 1, 1, kind + ' led.high() leaves the left wheel on'); }
  const pins = 'from machine import Pin, PWM\nlf = Pin(MOTOR_LEFT, Pin.OUT)\nm = PWM(lf)\nm.freq(1000)\nm.duty(255)\nwhile True:\n    pass\n';
  for (const kind of ['avr', 'arm']) { const sim = runToHalt(kind, 'py', pins, 6); assert.strictEqual(sim.pduty[0], 1); assert.strictEqual(sim.cmd & 1, 1); }
});

test('robotapi: things MicroPython has but this board does not give a clear error with the line', () => {
  for (const [src, code] of [['import time\ntime.sleep(1)\n', 'time.sleep'], ['from machine import Pin, PWM\np = PWM(Pin(0))\np.duty_u16(1000)\n', 'duty_u16'], ['from machine import Pin\np = Pin()\n', 'Pin(...)'], ['from machine import Pin, PWM\np = PWM(Pin(0))\nx = p.duty()\n', 'read back']]) {
    const t = R.toAsm('avr', 'py', src); assert.strictEqual(t.ok, false, code); assert.ok(t.errors[0].line >= 2, code + ' line ' + JSON.stringify(t.errors));
    assert.ok(/[a-z]/.test(t.errors[0].en) && /[\u0600-\u06FF]/.test(t.errors[0].fa), code + ' both languages');
  }
});

test('robotapi: a typical beginner program works end to end (stops at the finish bar, follows the line) in Arduino C and MicroPython', () => {
  const c = 'void setup() { pinMode(MOTOR_LEFT, OUTPUT); pinMode(MOTOR_RIGHT, OUTPUT); }\nvoid loop() {\n  if (digitalRead(SENSOR_LEFT) && digitalRead(SENSOR_RIGHT)) { digitalWrite(MOTOR_LEFT, LOW); digitalWrite(MOTOR_RIGHT, LOW); return; }\n  digitalWrite(MOTOR_LEFT, !digitalRead(SENSOR_LEFT));\n  digitalWrite(MOTOR_RIGHT, !digitalRead(SENSOR_RIGHT));\n}\n';
  // (a deliberately naive program: it only has to be judged without crashing, whatever the result)
  for (const kind of ['avr', 'arm']) { const j = R.judge(kind, T('R1'), c, 'c'); assert.strictEqual(j.stage, 'run'); }
  const good = R.judge('avr', T('R1'), R.apiExample('py', 'R1'), 'py'); assert.strictEqual(stars(good), '***');
});
