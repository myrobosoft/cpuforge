'use strict';
// Difficulty guard: the main path of the logic lab must climb gently. Size of the reference solution (parts the
// player wires up by hand) may not jump by more than 3.5x from one main mission to the next. Side missions are exempt.
const test = require('node:test'), assert = require('node:assert');
const M = require('../src/missions.js'), R = require('./ref_logic.js');
const FIXED = new Set(['IN', 'OUT', 'CLK', 'HIGH', 'LOW']);
const hand = (id) => R.build(id, R.REF[id]).c.nodes.filter((n) => !FIXED.has(n.type)).length;
// Known steep steps that are accepted because a block (packed sub-circuit) shrinks the real work. Revisit after player feedback.
const KNOWN = { B5: 'RAM: each cell is meant to be packed into a block and used four times' };

test('no main-path logic mission is more than 3.5x bigger than the one before it', () => {
  const main = M.LOGIC.filter((m) => !m.optional); let prev = null; const bad = [];
  for (const m of main) { const n = hand(m.id); if (prev && n / prev.n > 3.5 && !KNOWN[m.id]) bad.push(m.id + ' ' + prev.n + ' -> ' + n); prev = { id: m.id, n }; }
  assert.deepStrictEqual(bad, []);
});
test('no main-path logic mission needs more than 25 hand-built parts', () => {
  for (const m of M.LOGIC.filter((x) => !x.optional)) assert.ok(hand(m.id) <= 25, m.id + ' has ' + hand(m.id));
});
test('the stepping stones sit right before the missions they prepare', () => {
  const ids = M.LOGIC.map((m) => m.id), at = (id) => ids.indexOf(id);
  assert.ok(at('L1b') < at('L1c') && at('L1c') < at('L1d') && at('L1d') < at('L2'), 'AND and OR from NAND come before XOR');
  assert.ok(at('L7d') < at('L8') && at('L7d') > at('L7'), 'equality comes before the comparator');
  assert.ok(at('B2') < at('B2b') && at('B2b') < at('B3'), 'the incrementer comes before the counter');
});
test('every KNOWN exception is still a real exception (the list must not rot)', () => {
  const main = M.LOGIC.filter((m) => !m.optional);
  for (const id of Object.keys(KNOWN)) { const i = main.findIndex((m) => m.id === id); assert.ok(i > 0 && hand(id) / hand(main[i - 1].id) > 3.5, id + ' is no longer steep, delete it from KNOWN'); }
});

// Robot and machine tasks: the reference solutions (the smallest working program we ship) must not jump in size.
test('difficulty: robot and machine references grow smoothly', () => {
  const R = require('../src/robot.js'), Mc = require('../src/machines.js');
  const lines = s => String(s || '').split('\n').filter(l => l.trim() && !/^\s*(;|@|\/\/)/.test(l)).length;
  for (const kind of ['avr', 'arm']) {
    let prev = 0;
    for (const t of R.TASKS) {
      const ref = R.refTicks(kind, t.id);
      assert.ok(ref.ok, 'robot ' + kind + ' ' + t.id + ': the reference must finish the track');
      // the distance-sensor tracks (R10..R12) have no hand-written assembly: their reference is the Arduino C a player writes (the compiled
      // assembly carries the whole Arduino prelude). Guard the C instead: short, and not much longer than the previous one.
      if (t.dist) { const c = lines(require('../src/robothl.js').ca[t.id]); assert.ok(c <= 60, 'robot ' + t.id + ' reference C is ' + c + ' lines (max 60)'); continue; }
      const n = lines(R.refSrc(kind, t.id));
      assert.ok(n <= 120, 'robot ' + kind + ' ' + t.id + ' reference is ' + n + ' lines (max 120)');
      // KNOWN exception: R7b's reference is the C example compiled to assembly (see HL_REF_TASKS in robot.js), so on ARM it
      // counts 109 lines after 48 (2.3x) although the C a player writes is far shorter. Not measured with a real player yet.
      const known = kind === 'arm' && t.id === 'R7b';
      if (prev && !known) assert.ok(n / prev <= 2.1, 'robot ' + kind + ' ' + t.id + ': ' + n + ' lines after ' + prev + ' is a jump of more than 2.1x');
      prev = n;
    }
  }
  for (const key of ['avr', 'arm']) {
    let prev = 0;
    for (const t of Mc.TASKS) {
      const n = lines(t.ref[key]);
      assert.ok(n >= 3 && n <= 40, 'machine ' + key + ' ' + t.id + ' reference is ' + n + ' lines');
      if (prev) assert.ok(n / prev <= 2.5, 'machine ' + key + ' ' + t.id + ': ' + n + ' lines after ' + prev + ' is a jump of more than 2.5x');
      prev = n;
    }
  }
});
