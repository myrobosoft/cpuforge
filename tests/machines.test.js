'use strict';
const test = require('node:test'); const assert = require('node:assert');
const M = require('../src/machines.js'), CPU = require('../src/cpu.js'), K = require('../src/contest.js');

for (const t of M.TASKS) {
  for (const kind of ['avr', 'arm']) test(`${t.id} ${kind}: reference solution passes every hidden test with all stars`, () => {
    const r = M.judge(kind, t, t.ref[kind]); assert.strictEqual(r.stage, 'run', JSON.stringify(r.errors));
    assert.ok(r.ok, JSON.stringify(r.tests.filter((x) => x.verdict !== 'AC')));
    assert.deepStrictEqual(r.stars, [true, true, true]);
  });
  test(`${t.id}: the tests have several cases and the empty program fails`, () => {
    assert.ok(t.tests.length >= 8);
    assert.ok(!M.judge('avr', t, '  sleep\n').ok); assert.ok(!M.judge('arm', t, '  swi 0\n').ok);
  });
}
test('errors are reported per architecture', () => {
  const t = M.TASKS[0];
  assert.strictEqual(M.judge('avr', t, '  nope\n').stage, 'asm'); assert.strictEqual(M.judge('arm', t, '  nope\n').stage, 'asm');
  assert.strictEqual(M.judge('avr', t, 'l:\n  rjmp l\n').tests[0].verdict, 'TLE'); assert.strictEqual(M.judge('arm', t, 'l:\n  b l\n').tests[0].verdict, 'TLE');
});
test('a slow-but-correct program loses the speed star', () => {
  const t = M.TASKS[0];
  const slow = '  in r16, PINB\n  clr r17\n  ldi r20, 255\nw:\n  dec r20\n  brne w\nloop:\n  tst r16\n  breq done\n  add r17, r16\n  dec r16\n  rjmp loop\ndone:\n  out PORTB, r17\n  sleep\n';
  const r = M.judge('avr', t, slow); assert.ok(r.ok); assert.deepStrictEqual(r.stars.slice(0, 2), [true, false]);
});
test('comparison table: same answer on AVR, ARM and your CPU; real architectural differences show up', () => {
  const rows = (id) => M.compare(M.TASKS.find((t) => t.id === id), CPU.PRESETS.classic8, K);
  const gcd = rows('M2'); assert.ok(gcd.every((r) => r.skip || r.ok), JSON.stringify(gcd));
  const pop = rows('M3'); assert.ok(pop[1].cycles < pop[0].cycles, 'ARM shifter + conditional execution beats AVR in cycles for popcount');
  assert.ok(gcd[1].us < gcd[0].us, 'ARM at its clock is faster in time');
  const mul = rows('M5'); assert.ok(mul[0].ok && mul[1].ok && mul[2].skip);
  assert.ok(mul[0].bytes < mul[1].bytes, 'AVR code is smaller here (16-bit opcodes)');
  const sum = rows('M1'); assert.ok(sum[2].ok && sum[2].us > 0);
  const weak = M.compare(M.TASKS[0], CPU.PRESETS.nano4, K)[2]; assert.ok(!weak.ok && weak.note);
});
