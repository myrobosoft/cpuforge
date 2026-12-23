'use strict';
// v2.54: the line-following robot can be programmed in the C and Python subsets as well as in assembly.
const test = require('node:test'), assert = require('node:assert');
const R = require('../src/robot.js');
const PLAIN = R.TASKS.filter(t => !t.pwm && !t.dist && t.id !== 'R8');   // R8 needs bar counting: the plain follower stops at the first bar

test('robot: the C and the Python reference earn 3 stars on every non-PWM track, on both chips', () => {
  for (const kind of ['avr', 'arm']) for (const lang of ['c', 'py']) for (const t of PLAIN) {
    const j = R.judge(kind, t, R.REF_HL[lang], lang);
    assert.strictEqual(j.stage, 'run', kind + lang + t.id + ' ' + JSON.stringify(j.errors));
    assert.deepStrictEqual(j.stars, [true, true, true], kind + ' ' + lang + ' ' + t.id + ' ' + JSON.stringify(j.tests.map(x => x.status + ':' + x.ticks)));
  }
});
test('robot: the same behaviour in C, Python and assembly gives the same ticks (the loop is far faster than a 10 ms step)', () => {
  for (const kind of ['avr', 'arm']) for (const t of PLAIN) {
    const a = R.judge(kind, t, R.refSrc(kind, t.id)).tests.map(x => x.ticks), c = R.judge(kind, t, R.REF_HL.c, 'c').tests.map(x => x.ticks), p = R.judge(kind, t, R.REF_HL.py, 'py').tests.map(x => x.ticks);
    assert.deepStrictEqual(c, a, kind + t.id + ' C vs assembly'); assert.deepStrictEqual(p, a, kind + t.id + ' Python vs assembly');
  }
});
test('robot: wrong programs in C and Python are judged, not crashed (always straight fails, stopping at once fails)', () => {
  const t = R.TASKS[0];
  for (const [lang, src] of [['c', 'void main() { while (1) { PORTB = 3; } }'], ['py', 'while True:\n    write(3)\n']]) {
    const j = R.judge('avr', t, src, lang); assert.strictEqual(j.stage, 'run'); assert.strictEqual(j.stars[0], false, lang + ' straight-only must not finish R1');
  }
  assert.strictEqual(R.judge('arm', t, 'void main() { PORTB = 0; }', 'c').stars[0], false, 'a program that ends at once does not finish');
});
test('robot: compile errors come back with a line and both languages, never thrown', () => {
  for (const [lang, src, line] of [['c', 'void main() {\n  x = 1;\n}', 2], ['py', 'a = 1\nb = 1 / 2\n', 2], ['c', 'void main( {', 1]]) {
    for (const kind of ['avr', 'arm']) {
      const j = R.judge(kind, R.TASKS[0], src, lang); assert.strictEqual(j.stage, 'asm'); assert.strictEqual(j.ok, false);
      assert.strictEqual(j.errors[0].line, line, lang + ' ' + src); assert.ok(j.errors[0].en && j.errors[0].fa, 'both languages');
    }
  }
  assert.strictEqual(R.toAsm('avr', 'c', undefined).ok, false);   // junk input does not throw
});
test('robot: assembly still works unchanged, and the default language is assembly', () => {
  assert.deepStrictEqual(R.judge('avr', R.TASKS[0], R.refSrc('avr', 'R1')).stars, [true, true, true]);
  assert.strictEqual(R.toAsm('avr', undefined, 'x').asm, 'x'); assert.strictEqual(R.toAsm('arm', 'asm', 'y').asm, 'y');
});
test('robot: PWM tracks accept a C program too (own timing loop), and a classic follower fails them as before', () => {
  const t = R.TASKS.filter(x => x.id === 'R6')[0], j = R.judge('avr', t, R.REF_HL.c, 'c');
  assert.strictEqual(j.stage, 'run'); assert.strictEqual(j.stars[2], false);
});

test('robot: the high-level tracks (R7b gentle cup, R8 count the bars, R9 school zone) are solved by their C and Python examples on both chips', () => {
  for (const kind of ['avr', 'arm']) for (const lang of ['c', 'py']) for (const id of ['R6', 'R7', 'R7b', 'R8', 'R9']) {
    const t = R.TASKS.filter(x => x.id === id)[0], j = R.judge(kind, t, R.exampleFor(lang, id), lang);
    assert.strictEqual(j.stage, 'run', kind + lang + id + ' ' + JSON.stringify(j.errors));
    assert.deepStrictEqual(j.stars, [true, true, true], kind + ' ' + lang + ' ' + id + ' ' + JSON.stringify(j.tests.map(x => x.status + ':' + x.ticks)));
  }
});
test('robot: every optional high-level track rejects the shortcuts it is about', () => {
  const T = id => R.TASKS.filter(x => x.id === id)[0], plain = R.REF_HL.c;
  for (const kind of ['avr', 'arm']) {
    // R8: the plain follower stops at the first bar and the message says so; R9 too
    for (const id of ['R8', 'R9']) { const j = R.judge(kind, T(id), plain, 'c'); assert.strictEqual(j.stars[0], false); assert.match(j.tests[0].msg, /stopped before the finish/, id); }
    // R9: counting bars but never slowing down is disqualified for speeding inside the zone
    const noSlow = R.exampleFor('c', 'R9').replace('if (n == 1) d = 3;', 'if (n == 1) d = 8;'); let j = R.judge(kind, T('R9'), noSlow, 'c'); assert.strictEqual(j.tests[0].status, 'speeding', kind + ' R9 without slowing');
    // R9: slow everywhere obeys the limit but is far too late for the time star
    const slowAll = R.exampleFor('c', 'R9').replace('if (n == 2) d = 8;', 'if (n == 2) d = 3;').replace('d = 8;   // d', 'd = 3;   // d').replace('t = 0, d = 8;', 't = 0, d = 3;'); j = R.judge(kind, T('R9'), slowAll, 'c');
    assert.strictEqual(j.stars[0], true, 'slow everywhere finishes'); assert.strictEqual(j.stars[2], false, 'but not within 1.3x');
    // R7b: the bang-bang follower and the R7 controller (too sharp for this cup) both spill it
    for (const src of [plain, R.exampleFor('c', 'R7')]) { j = R.judge(kind, T('R7b'), src, 'c'); assert.strictEqual(j.stars[0], false); assert.strictEqual(j.tests[0].status, 'jerky'); }
  }
});
test('robot: the new tracks are mirror-safe (the hidden track has the bars on the other side as well) and the zone is only on R9', () => {
  for (const id of ['R8', 'R9']) { const a = R.build(id), m = R.build(id, 'mirror'); assert.strictEqual(m.bars.length, 3); assert.deepStrictEqual(m.bars.map(b => b.cx), a.bars.map(b => b.cx)); }
  assert.ok(R.build('R9').vzones.length === 1 && !R.build('R8').vzones && !R.build('R7b').vzones);
});
