const test = require('node:test'), assert = require('node:assert'), R = require('../src/robot.js');
test('reference programs (AVR and ARM) finish every track, including the mirrored hidden ones', () => {
  for (const kind of ['avr', 'arm']) for (const t of R.TASKS) {
    const r = R.judge(kind, t, R.refSrc(kind, t.id)); assert.ok(r.ok, kind + t.id + JSON.stringify(r.tests)); assert.deepStrictEqual(r.stars, [true, true, true], kind + t.id);
  }
});
test('AVR and ARM references behave identically on the same track (same physics, same logic)', () => {
  for (const t of R.TASKS) {
    const a = R.runTrack('avr', R.refSrc('avr', t.id), t.id, null, 9000).ticks, b = R.runTrack('arm', R.refSrc('arm', t.id), t.id, null, 9000).ticks;
    if (R.build(t.id).pwm) assert.ok(Math.abs(a - b) <= 20, t.id + ' ' + a + ' vs ' + b); else assert.strictEqual(a, b, t.id);   // PWM programs differ by a few instructions per loop
  }
});
test('bad programs fail for the right reason', () => {
  const stopNow = '  clr r17\n  out PORTB, r17\n  sleep\n', straight = '  ldi r17, 3\nl:\n  out PORTB, r17\n  rjmp l\n', spin = '  ldi r17, 6\nl:\n  out PORTB, r17\n  rjmp l\n';
  assert.strictEqual(R.runTrack('avr', stopNow, 'R1', null, 3000).status, 'timeout');
  const s = R.runTrack('avr', straight, 'R2', null, 3000); assert.strictEqual(s.status, 'lost');
  assert.strictEqual(R.runTrack('avr', spin, 'R1', null, 3000).status, 'timeout');
  const r = R.judge('avr', R.TASKS.find((t) => t.id === 'R2'), straight); assert.ok(!r.ok && r.stars.every((x) => !x));
});
test('a program that only follows the line without memory fails the dashed track', () => {
  const naive = 'loop:\n  in r16, PINB\n  clr r17\n  cpi r16, 7\n  breq out\n  cpi r16, 1\n  brne a\n  ldi r17, 2\na:\n  cpi r16, 2\n  brne b\n  ldi r17, 3\nb:\n  cpi r16, 4\n  brne out\n  ldi r17, 1\nout:\n  out PORTB, r17\n  rjmp loop\n';
  assert.notStrictEqual(R.runTrack('avr', naive, 'R4', null, 4000).status, 'finish');
});
test('assembly errors are reported, runtime errors become a crash', () => {
  assert.strictEqual(R.judge('avr', R.TASKS.find((t) => t.id === 'R1'), 'foo r1').stage, 'asm');
  const c = R.runTrack('avr', '  lds r16, 0x2000\n', 'R1', null, 100); assert.strictEqual(c.status, 'crash');
});
test('snapshot/restore replays the same robot run', () => {
  const a = R.compile('avr', R.REF.avr), s = new R.Sim('avr', a, R.build('R3'), 4000); for (let i = 0; i < 100; i++) s.tick(); const snap = s.snapshot();
  for (let i = 0; i < 200; i++) s.tick(); const x = [s.x, s.y, s.ticks]; s.restore(snap); for (let i = 0; i < 200; i++) s.tick(); assert.deepStrictEqual([s.x, s.y, s.ticks], x);
});

test('classic missions R1-R5 keep the old "last value written" motor model (no PWM averaging)', () => {
  const want = { R1: 1527, R2: 1959, R3: 1729, R4: 1345, R5: 2667 };
  for (const id of Object.keys(want)) assert.strictEqual(R.runTrack('avr', R.REF.avr, id, null, 9000).ticks, want[id], id);
  for (const id of Object.keys(want)) assert.strictEqual(R.build(id).pwm, undefined);
});
test('PWM: the wheel runs at the fraction of the tick the motor bit was on', () => {
  // toggle the left-forward bit every other pass: duty ~50 %
  const src = 'loop:\n  ldi r16, 1\n  out PORTB, r16\n  clr r16\n  out PORTB, r16\n  rjmp loop\n';
  const a = R.compile('avr', src), s = new R.Sim('avr', a, R.build('R6'), 100); s.tick();
  assert.ok(s.duty[0] > 0.2 && s.duty[0] < 0.8, 'duty ' + s.duty[0]); assert.strictEqual(s.duty[1], 0);
  // the same program on a classic track counts as "off" at the end of the tick
  const c = new R.Sim('avr', a, R.build('R1'), 100); c.tick(); assert.ok(c.duty[0] === 0 || c.duty[0] === 1);
});
test('PWM missions: the old on/off follower is rejected with a clear reason; the PWM references finish', () => {
  for (const kind of ['avr', 'arm']) {
    const r6 = R.runTrack(kind, R.REF[kind], 'R6', null, 9000), r7 = R.runTrack(kind, R.REF[kind], 'R7', null, 9000);
    assert.strictEqual(r6.status, 'speeding'); assert.match(r6.msg, /speed limit/);
    assert.strictEqual(r7.status, 'jerky'); assert.match(r7.msg, /spilled/);
    for (const id of ['R6', 'R7']) for (const v of [null, 'mirror']) assert.strictEqual(R.runTrack(kind, R.refSrc(kind, id), id, v, 9000).status, 'finish', kind + id + v);
  }
});
test('R6: 75 % duty is over the limit, 50 % passes; a 25 % crawl finishes but misses the speed star', () => {
  const base = R.refSrc('avr', 'R6'), gate = '  sbrs r19, 0        ; PWM gate: motors on every other pass (duty 50%)\n  clr r17';
  assert.ok(base.includes(gate));
  const fast = base.replace(gate, '  mov r18, r19\n  andi r18, 3\n  cpi r18, 3\n  brne ok\n  clr r17\nok:');
  assert.strictEqual(R.runTrack('avr', fast, 'R6', null, 9000).status, 'speeding');
  const crawl = base.replace(gate, '  mov r18, r19\n  andi r18, 3\n  breq ok\n  clr r17\nok:');   // on one pass in four
  const j = R.judge('avr', R.TASKS.find(t => t.id === 'R6'), crawl);
  assert.strictEqual(j.stage, 'run'); assert.strictEqual(j.stars[2], false);
});
test('robot side missions: the generic reference solves each new track on both chips and in the mirror; a program that ignores the line fails', () => {
  const side = R.TASKS.filter((t) => t.optional && !t.dist);   // the distance-sensor tracks (R10..R12) have their own tests in robotdist.test.js
  assert.deepStrictEqual(side.map((t) => t.id), ['R1b', 'R2b', 'R4b', 'R5b', 'R8', 'R7b', 'R9']);
  for (const t of side) {
    assert.ok(R.TASKS.some((x) => x.id === t.after && !x.optional), t.id + ' branches from a main mission');
    for (const kind of ['avr', 'arm']) {
      const j = R.judge(kind, t, R.refSrc(kind, t.id));
      assert.ok(j.ok && j.tests.every((x) => x.status === 'finish'), t.id + ' ' + kind + ' ' + JSON.stringify(j.tests));
    }
    const tr = R.build(t.id), bar = tr.bars[tr.bars.length - 1]; assert.ok(R.CPT > 0 && tr.paths.length >= 1, 'track exists');
    assert.ok(R.build(t.id, 'mirror').mirror, t.id + ' has a mirror variant');
    const j = R.judge('avr', t, '  ldi r16, 3\nloop:\n  out PORTB, r16\n  rjmp loop'); assert.ok(!j.ok, t.id + ': driving straight must fail');
    assert.ok(Math.hypot(bar.cx - tr.end[0], bar.cy - tr.end[1]) < 1, 'the finish bar sits at the end of the line');
  }
  // the hairpin ends facing home: the finish bar is turned half a circle
  assert.ok(Math.abs(Math.abs(R.build('R5b').bars[0].th) - Math.PI) < 1e-9);
});
