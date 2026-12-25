'use strict';
const test = require('node:test'), assert = require('node:assert');
const L = require('../src/logic.js'), Mi = require('../src/missions.js'), R = require('../src/reflogic.js');

test('every mission with a reference can be built on the board, passes, and stays on the board', () => {
  let n = 0;
  for (const m of Mi.LOGIC) {
    if (!R.has(m.id)) continue;
    const before = L.getLib(), s = R.solve(m.id);
    assert.strictEqual(L.getLib(), before, m.id + ': the block library is left as it was');
    L.setLib(Object.assign({}, before, s.blocks));
    const res = Mi.checkLogic(m, L.clone(s.circuit)); // the saved copy (JSON) is what the game loads
    assert.ok(res.ok, m.id + ' solution fails');
    for (const x of s.circuit.nodes) {
      assert.ok(x.x >= 0 && x.x <= 860 && x.y >= 0 && x.y <= 500, m.id + ' node off the board: ' + x.type + ' ' + x.x + ',' + x.y);
      if (x.type === 'BLK') assert.ok(x.blk.startsWith('sol-') && s.blocks[x.blk], m.id + ' block id');
    }
    L.setLib(before); n++;
  }
  assert.ok(n >= 30, 'solutions for ' + n + ' missions');
});

test('every logic mission has a solution', () => {
  const missing = Mi.LOGIC.filter((m) => (m.kind === 'comb' || m.kind === 'seq') && !R.has(m.id)).map((m) => m.id);
  assert.deepStrictEqual(missing, []);
});
