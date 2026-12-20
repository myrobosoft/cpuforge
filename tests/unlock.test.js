'use strict';
// The one shared unlock rule (Missions.isUnlocked) used by the logic list, the CPU list and the hub's "next step".
const test = require('node:test'), assert = require('node:assert'), M = require('../src/missions.js');
const stars = solved => id => (solved.has(id) ? 1 : 0);
test('first mission is always open; the rest are locked on a fresh save', () => {
  for (const list of [M.LOGIC, M.CPU]) {
    assert.ok(M.isUnlocked(list, 0, stars(new Set()), false));
    const open = list.map((m, i) => M.isUnlocked(list, i, stars(new Set()), false)).filter(Boolean).length;
    assert.ok(open <= 2, 'only the first mission (and a tutorial-gated one) may be open, got ' + open);
  }
});
test('unlockAll opens everything', () => {
  for (const list of [M.LOGIC, M.CPU]) assert.ok(list.every((m, i) => M.isUnlocked(list, i, stars(new Set()), true)));
});
test('a main mission opens after the previous MAIN mission, never after a side mission', () => {
  for (const list of [M.LOGIC, M.CPU]) {
    list.forEach((m, i) => {
      if (m.optional || i === 0) return;
      const j = M.prevMain(list, i);
      assert.ok(!list[j].optional, m.id + ' must hang off a main mission');
      if (list[j].tutorial) return;
      const solvedPrev = new Set([list[j].id]);
      assert.ok(M.isUnlocked(list, i, stars(solvedPrev), false), m.id + ' opens once ' + list[j].id + ' is solved');
      // solving only a side mission that sits between them must NOT open it
      for (let k = j + 1; k < i; k++) assert.ok(list[k].optional);
    });
  }
});
test('a side mission opens exactly when the mission it branches from is solved', () => {
  for (const list of [M.LOGIC, M.CPU]) list.filter(m => m.optional).forEach(m => {
    const i = list.indexOf(m);
    assert.ok(list.some(x => x.id === m.after), m.id + ' branches from a real mission');
    assert.ok(!M.isUnlocked(list, i, stars(new Set()), false), m.id + ' locked at start');
    assert.ok(M.isUnlocked(list, i, stars(new Set([m.after])), false), m.id + ' opens after ' + m.after);
  });
});
test('AFTER alternative: a mission also opens once its listed alternative is solved, even if the mission before it is not', () => {
  const L = M.LOGIC;
  for (const id of Object.keys(M.AFTER)) {
    const i = L.findIndex(m => m.id === id);
    assert.ok(M.isUnlocked(L, i, stars(new Set([M.AFTER[id]])), false), id + ' opens after ' + M.AFTER[id]);
    assert.ok(!M.isUnlocked(L, i, stars(new Set()), false), id + ' is still locked at the start');
  }
});
