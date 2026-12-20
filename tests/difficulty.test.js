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
