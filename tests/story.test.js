'use strict';
const test = require('node:test'), assert = require('node:assert'), S = require('../src/story.js'), M = require('../src/missions.js');
test('the chapters hold every required mission exactly once, in the normal order', () => {
  for (const tab of ['logic', 'cpu']) {
    const want = (tab === 'cpu' ? M.CPU : M.LOGIC).filter(m => !m.optional).map(m => m.id);
    assert.deepStrictEqual([].concat(...S.CHAPTERS.filter(c => c.tab === tab).map(c => c.ids)), want, tab);
  }
});
test('following the path never meets a locked mission', () => {
  const done = {};
  for (let step = 0; step < 100; step++) {
    const p = S.progress((tab, id) => !!done[id]); if (p.finished) return assert.strictEqual(p.built, 7);
    const c = p.current.chapter, list = c.tab === 'cpu' ? M.CPU : M.LOGIC, i = list.findIndex(m => m.id === p.current.next);
    assert.ok(M.isUnlocked(list, i, id => done[id] ? 3 : 0, false), p.current.next + ' is locked');
    done[p.current.next] = true;
  }
  assert.fail('the path does not end');
});
