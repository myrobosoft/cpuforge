'use strict';
const test = require('node:test'), assert = require('node:assert');
const I = require('../src/iconcode.js');
const lv = id => I.LEVELS.find(l => l.id === id);

test('every level is solvable by its reference answer, which earns three stars', () => {
  assert.strictEqual(new Set(I.LEVELS.map(l => l.id)).size, I.LEVELS.length);
  for (const l of I.LEVELS) {
    const r = I.run(l, l.main, l.mine);
    assert.strictEqual(r.end, 'win', l.id);
    assert.strictEqual(I.stars(l, r, l.main, l.mine), 3, l.id);
    assert.ok(l.title.en && l.title.fa && l.tip.en && l.tip.fa, l.id);
    assert.ok(I.world(l).total > 0, l.id);
  }
});

test('the reference answer only uses pictures the level offers', () => {
  for (const l of I.LEVELS) {
    const used = new Set();
    (function walk(list) {
      for (const x of list) {
        if (typeof x === 'string') used.add(x);
        else if (x.r) { used.add('rep'); walk(x.b); }
        else if (x.c) used.add('mine');
        else if (x.u) { used.add('until'); walk(x.u); }
        else { used.add('if:' + x.i); walk(x.t); walk(x.e); }
      }
    })(l.main.concat(l.mine));
    for (const u of used) assert.ok(l.allow.includes(u), l.id + ' ' + u);
  }
});

test('mistakes end the run with the right reason', () => {
  const go = (id, src, mine) => I.run(lv(id), I.parse(src), I.parse(mine || '')).end;
  assert.strictEqual(go('I1', 'F'), 'short');
  assert.strictEqual(go('I1', 'LF'), 'wall');
  assert.strictEqual(go('I5', 'FF'), 'water');
  assert.strictEqual(go('I5', 'FJJFJJ'), 'win', 'stops at the last star, extra orders are not run');
  assert.strictEqual(go('I1', 'U[LR]'), 'long');
  assert.strictEqual(go('I1', 'U[]'), 'long');
  assert.strictEqual(go('I12', 'A', 'A'), 'long', 'a command that only calls itself');
  assert.strictEqual(go('I1', 'J'), 'short', 'jumping over road is allowed');
});

test('stars depend on the number of orders, and an unused command does not count', () => {
  const l = lv('I7');
  const score = (main, mine) => { const m = I.parse(main), a = I.parse(mine || ''); return I.stars(l, I.run(l, m, a), m, a); };
  assert.strictEqual(score('7[F]'), 3);
  assert.strictEqual(score('7[F]', 'FFFF'), 3);
  assert.strictEqual(score('6[F]F'), 2);
  assert.strictEqual(score('FFFFFFF'), 1);
  assert.strictEqual(score('FF'), 0);
});

test('the same program in words', () => {
  assert.strictEqual(I.toText(I.parse('2[F]U[?water[J|A]]'), I.parse('LR')),
    'def my_command():\n    turn_left()\n    turn_right()\n\nfor i in range(2):\n    forward()\nwhile stars_left():\n    if water_ahead():\n        jump()\n    else:\n        my_command()');
});
