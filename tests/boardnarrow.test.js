'use strict';
// v2.72: on a phone a fresh mission board puts the lamps closer to the switches; everything else about the board is the same.
const test = require('node:test'), assert = require('node:assert');
const Mi = require('../src/missions.js');
test('boardFor(m, { narrow: true }) moves only the lamps (x 560 instead of 800); switches, names, count, y are unchanged', () => {
  for (const m of Mi.LOGIC) {
    const a = Mi.boardFor(m), b = Mi.boardFor(m, { narrow: true });
    assert.strictEqual(a.nodes.length, b.nodes.length, m.id);
    a.nodes.forEach((n, i) => {
      const q = b.nodes[i]; assert.strictEqual(n.type, q.type); assert.strictEqual(n.name, q.name); assert.strictEqual(n.y, q.y); assert.strictEqual(!!n.locked, !!q.locked);
      assert.strictEqual(q.x, n.type === 'OUT' ? 560 : n.x, m.id + ' ' + n.type);
    });
    assert.ok(a.nodes.some(n => n.type === 'OUT' && n.x === 800), m.id + ' the default board is the wide one');
  }
});
test('the same circuit built on either board is checked the same (positions do not matter to the checker)', () => {
  const m = Mi.LOGIC.find(x => x.id === 'T0'), Logic = require('../src/logic.js');
  for (const opts of [undefined, { narrow: true }]) {
    const c = Mi.boardFor(m, opts), A = c.nodes.find(n => n.name === 'A'), Y = c.nodes.find(n => n.name === 'Y');
    const g = Logic.addNode(c, 'NOT', 300, 40); Logic.addWire(c, A.id, g.id, 0); Logic.addWire(c, g.id, Y.id, 0);
    assert.strictEqual(Mi.checkLogic(m, c).ok, true, JSON.stringify(opts));
  }
});
