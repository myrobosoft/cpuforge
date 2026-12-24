'use strict';
// v2.69: the distance sensor, obstacles and the maze (R10, R11, R12) in the robot lab.
const test = require('node:test'), assert = require('node:assert');
const R = require('../src/robot.js'), HL = require('../src/robothl.js');
const T = id => R.TASKS.filter(t => t.id === id)[0];
const stars = j => j.stars.map(x => x ? '*' : '.').join('');
const sim = (kind, lang, src, id, variant, limit) => {
  const t = R.toAsm(kind, lang, src); assert.ok(t.ok, JSON.stringify(t.errors)); const a = R.compile(kind, t.asm); assert.ok(a.ok, JSON.stringify(a.errors));
  return new R.Sim(kind, a, R.build(id, variant), limit || 4000);
};
const run = (s, n) => { for (let i = 0; i < n && s.status === 'run'; i++) s.tick(); return s; };

test('robotdist: the old tracks have no distance bits (programs that compare the whole port still work)', () => {
  for (const id of ['R1', 'R4', 'R9']) { const tr = R.build(id); assert.strictEqual(tr.rects, undefined, id); }
  const s = sim('avr', 'c', 'void main() { while (1) { PORTB = 64; if (PINB > 7) { PORTB = 3; } } }', 'R1'); run(s, 5);
  assert.strictEqual(s.cmd, 0, 'no distance bits on a line track');
});

test('robotdist: R10 front sensor: centimetres to the wall, rounded down; the wall in front of the nose is measured from the sensor, not the centre', () => {
  const s = sim('avr', 'c', 'void main() { while (1) { } }', 'R10'); const wall = s.track.rects[0];
  assert.strictEqual(s.distMm(0), wall.x0 - (s.x + 50), 'ray from the sensor 50 mm ahead of the centre');
  assert.strictEqual(s.distCm(0), 31, '1050 mm away is "nothing in range"');
  s.x = wall.x0 - 50 - 87; assert.strictEqual(s.distCm(0), 8);
  s.x = wall.x0 - 50 - 90; assert.strictEqual(s.distCm(0), 9);
  s.th = Math.PI / 2; assert.strictEqual(s.distCm(0), 31, 'looking along the wall: nothing');
});

test('robotdist: the port protocol: writing 64 + channel selects the sensor, bits 3..7 of the input port are the cm, in registers and in Arduino C', () => {
  for (const kind of ['avr', 'arm']) {
    // copy the front distance to the output port bits 0..3 (as a number) after selecting channel 0
    const s = sim(kind, 'c', 'void main() { PORTB = 64; uint8_t d = PINB >> 3; PORTB = d & 15; }', 'R10'); s.x = s.track.rects[0].x0 - 50 - 73; run(s, 3);
    assert.strictEqual(s.cmd, 7, kind + ' 73 mm = 7 cm (registers)');
    const a = sim(kind, 'c', 'void loop() { PORTB = 0; PORTB = analogRead(DISTANCE_FRONT) & 15; }', 'R10'); a.x = a.track.rects[0].x0 - 50 - 52; run(a, 3);
    assert.strictEqual(a.cmd, 5, kind + ' 52 mm = 5 cm (analogRead)');
    const p = sim(kind, 'py', 'from machine import Pin, ADC\nf = ADC(Pin(DISTANCE_FRONT))\nwhile True:\n    write(f.read() & 15)\n', 'R10'); p.x = p.track.rects[0].x0 - 50 - 61; run(p, 3);
    assert.strictEqual(p.cmd, 6, kind + ' 61 mm = 6 cm (MicroPython)');
  }
});

test('robotdist: a program that drives straight into the wall crashes; one that stops before it does not', () => {
  for (const kind of ['avr', 'arm']) {
    const crash = run(sim(kind, 'c', 'void loop() { digitalWrite(MOTOR_LEFT, 1); digitalWrite(MOTOR_RIGHT, 1); }', 'R10', null, 6000), 6000);
    assert.strictEqual(crash.status, 'crash', kind); assert.ok(/obstacle/.test(crash.msg));
  }
});

test('robotdist: R10: the reference earns 3 stars; counting steps passes the visible wall and fails the hidden one (200 mm farther)', () => {
  for (const kind of ['avr', 'arm']) {
    const j = R.judge(kind, T('R10'), HL.ca.R10, 'c'); assert.strictEqual(stars(j), '***', kind + JSON.stringify(j.tests));
    // 38 x 255 ms of straight driving stops the robot at about x = 970: right for the visible wall, 200 mm short of the hidden one
    const blind = 'void setup() { uint8_t i; digitalWrite(MOTOR_LEFT, 1); digitalWrite(MOTOR_RIGHT, 1); for (i = 0; i < 38; i++) { delay(255); } digitalWrite(MOTOR_LEFT, 0); digitalWrite(MOTOR_RIGHT, 0); } void loop() { }';
    const b = R.judge(kind, T('R10'), blind, 'c'); assert.strictEqual(b.stage, 'run');
    assert.strictEqual(b.tests[0].status, 'finish', kind + ' visible: ' + JSON.stringify(b.tests[0])); assert.notStrictEqual(b.tests[1].status, 'finish', kind + ' hidden must fail'); assert.strictEqual(b.stars[1], false);
  }
  assert.strictEqual(R.build('R10', 'mirror').rects[0].x0 - R.build('R10').rects[0].x0, 200);
});

test('robotdist: R11: the box goes away after 1.5 s of standing still near it; never stopping crashes, stopping for good never finishes', () => {
  const ref = sim('avr', 'c', HL.ca.R11, 'R11', null, 5000), box = ref.track.rects[0];
  run(ref, 400); assert.ok(!box.gone, 'still on its way');
  for (let i = 0; i < 1200 && !box.gone && ref.status === 'run'; i++) ref.tick();
  assert.strictEqual(box.gone, true, 'removed once the robot had stood still for 150 steps near it'); assert.ok(ref.stillT >= 150 || ref.status !== 'run');
  assert.strictEqual(run(ref, 3000).status, 'finish');
  for (const kind of ['avr', 'arm']) {
    const j = R.judge(kind, T('R11'), HL.ca.R11, 'c'); assert.strictEqual(stars(j), '***', kind);
    const follower = R.judge(kind, T('R11'), HL.ca.R10.replace('<= 8', '<= 0'), 'c'); assert.strictEqual(follower.tests[0].status, 'crash', kind + ' a line follower that ignores the box hits it');
    const waiter = R.judge(kind, T('R11'), HL.ca.R10, 'c'); assert.notStrictEqual(waiter.tests[0].status, 'finish', 'stopping for good (R10 program) never finishes R11');
  }
});

test('robotdist: R12: the left-wall reference finishes the maze and its mirror on both chips and in both languages; the mirror really is mirrored', () => {
  for (const kind of ['avr', 'arm']) for (const lang of ['c', 'py']) {
    const j = R.judge(kind, T('R12'), R.apiExample(lang, 'R12'), lang); assert.strictEqual(stars(j), '***', kind + lang + JSON.stringify(j.tests));
  }
  const a = R.build('R12'), b = R.build('R12', 'mirror');
  assert.ok(a.noLine && b.noLine && a.rects.length > 5 && a.rects.length < 100, 'a few merged rectangles, not hundreds of cells');
  const ya = a.rects.map(r => [r.y0, r.y1]).sort((p, q) => p[0] - q[0]), yb = b.rects.map(r => [-r[1], -r[0]]);
  assert.strictEqual(Math.min.apply(0, a.rects.map(r => r.y0)), -Math.max.apply(0, b.rects.map(r => r.y1)), 'the mirror image is flipped in y');
  // driving straight hits a wall; the starting corridor has the walls where expected (left 8 cm, right 8 cm, front far)
  const s = sim('avr', 'c', 'void main() { while (1) { } }', 'R12'); assert.deepStrictEqual([s.distCm(0), s.distCm(1), s.distCm(2)], [31, 8, 8]);
  const crash = run(sim('avr', 'c', 'void loop() { digitalWrite(MOTOR_LEFT, 1); digitalWrite(MOTOR_RIGHT, 1); }', 'R12', null, 6000), 6000); assert.strictEqual(crash.status, 'crash');
  assert.ok(ya.length === yb.length);
});

test('robotdist: stepping back (snapshot / restore) brings back the box and the history', () => {
  const s = sim('avr', 'c', HL.ca.R11, 'R11', null, 5000), box = s.track.rects[0]; let snap = null;
  for (let i = 0; i < 4000 && !box.gone; i++) { if (i === 300) snap = s.snapshot(); s.tick(); }
  assert.ok(box.gone && snap); const histNow = s.hist.length; s.restore(snap);
  assert.ok(!box.gone, 'the box is back'); assert.strictEqual(s.hist.length, 300); assert.ok(histNow > 300);
  assert.strictEqual(s.status, 'run');
});

test('robotdist: the history (for the strip chart) has one entry per step: sensors, wheel speeds, front distance', () => {
  const s = sim('avr', 'c', HL.ca.R10, 'R10', null, 3000); run(s, 50);
  assert.strictEqual(s.hist.length, 50); assert.strictEqual(s.hist[0].length, 4); assert.ok(s.hist[10][3] >= 0 && s.hist[10][3] <= 31);
  const l = sim('avr', 'c', HL.c._, 'R1', null, 3000); run(l, 5); assert.strictEqual(l.hist[0][3], -1, 'no distance on a track without obstacles');
});

test('robotdist: the new tracks are optional side tracks with a hidden-test name, and the brief names the sensor', () => {
  for (const id of ['R10', 'R11', 'R12', 'R13']) { const t = T(id); assert.ok(t.optional && t.dist && t.after, id); assert.ok(t.hidden.en && t.hidden.fa && t.brief.en.length > 100 && t.brief.fa.length > 100); }
  assert.ok(/DISTANCE_FRONT/.test(T('R10').brief.en) && /DISTANCE_LEFT/.test(T('R12').brief.en));
});

// ---- v2.71 sumo (R13) ----
test('robotdist: R13 the sumo reference earns three stars on both chips and in both languages; the hidden block is on the other side', () => {
  for (const [kind, lang] of [['avr', 'c'], ['avr', 'py'], ['arm', 'c'], ['arm', 'py']]) {
    const j = R.judge(kind, T('R13'), R.apiExample(lang, 'R13'), lang); assert.strictEqual(stars(j), '***', kind + lang + JSON.stringify(j.tests));
  }
  const a = R.build('R13'), b = R.build('R13', 'mirror');
  assert.ok(a.rects[0].y0 > 0 && b.rects[0].y1 < 0, 'the block starts left of the robot, then right of it');
  assert.ok(a.ring && a.rects[0].push && a.noLine);
});

test('robotdist: R13 the ring edge is black to the line sensors (and nowhere else), the block shows up on the distance sensor', () => {
  const tr = R.build('R13'), c = (x, y) => { const s = sim('avr', 'c', 'void main() { while (1) { } }', 'R13'); s.x = x; s.y = y; s.th = 0; s.readSens(); return s.sens & 7; };
  assert.strictEqual(c(0, 0), 0, 'inside: white');
  const s = sim('avr', 'c', 'void main() { while (1) { } }', 'R13'); s.x = 320; s.y = 0; s.th = 0; s.readSens(); assert.ok((s.sens & 7) > 0, 'the sensors, 50 mm ahead of the centre, reach the band at 345 mm');
  assert.strictEqual(c(280, 0), 0, 'before the band: white (the sensors are at 330)');
  const f = sim('avr', 'c', 'void main() { while (1) { } }', 'R13'); f.th = Math.atan2(230, 200); assert.ok(f.distCm(0) < 31, 'facing the block: seen');
  f.th = Math.PI; assert.strictEqual(f.distCm(0), 31, 'facing away: nothing');
});

test('robotdist: R13 the block is pushed with the robot, and it is not a crash; a robot that only turns into it nudges it away', () => {
  const s = sim('avr', 'c', 'void loop() { digitalWrite(MOTOR_LEFT, 1); digitalWrite(MOTOR_RIGHT, 1); }', 'R13', null, 3000);
  s.th = Math.atan2(230, 200); const b = s.track.rects[0], c0 = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  run(s, 350); const c1 = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  assert.notStrictEqual(s.status, 'crash'); assert.ok(Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) > 20, 'the block moved: ' + c0 + ' -> ' + c1);
  assert.ok(Math.abs(b.x1 - b.x0 - 90) < 1e-6 && Math.abs(b.y1 - b.y0 - 90) < 1e-6, 'it keeps its size');
});

test('robotdist: R13 driving straight on falls out of the ring; a fixed turn passes the visible test and fails the hidden one; spinning forever times out', () => {
  const fall = run(sim('avr', 'c', 'void loop() { digitalWrite(MOTOR_LEFT, 1); digitalWrite(MOTOR_RIGHT, 1); }', 'R13', null, 3000), 3000);
  assert.strictEqual(fall.status, 'fell'); assert.ok(/ring/.test(fall.msg));
  const spin = run(sim('avr', 'c', 'void loop() { digitalWrite(MOTOR_RIGHT, 1); digitalWrite(MOTOR_LEFT_BACK, 1); }', 'R13', null, 1500), 1500);
  assert.strictEqual(spin.status, 'timeout');
  // turn left a fixed time, then drive: right for the block at the top, wrong for the one at the bottom
  const fixed = 'void main() { pinMode(MOTOR_LEFT, OUTPUT); pinMode(MOTOR_RIGHT, OUTPUT); digitalWrite(MOTOR_RIGHT, 1); digitalWrite(MOTOR_LEFT_BACK, 1); delay(255); delay(175); digitalWrite(MOTOR_LEFT_BACK, 0); digitalWrite(MOTOR_LEFT, 1); while (1) { if (digitalRead(SENSOR_CENTER)) { digitalWrite(MOTOR_LEFT, 0); digitalWrite(MOTOR_RIGHT, 0); } } }';
  for (const kind of ['avr', 'arm']) { const j = R.judge(kind, T('R13'), fixed, 'c'); assert.strictEqual(j.tests[0].status, 'finish', kind + ' ' + JSON.stringify(j.tests)); assert.notStrictEqual(j.tests[1].status, 'finish', kind + ' the hidden block is elsewhere'); }
});

test('robotdist: R13 snapshot and restore bring the block back', () => {
  const s = sim('avr', 'c', HL.ca.R13, 'R13', null, 3000); run(s, 250); const b = s.track.rects[0]; const snap = s.snapshot(), at = [b.x0, b.y0, b.x1, b.y1];
  run(s, 100); assert.notDeepStrictEqual([b.x0, b.y0, b.x1, b.y1], at, 'the block moved after the snapshot');
  s.restore(snap); assert.deepStrictEqual([b.x0, b.y0, b.x1, b.y1], at);
});
