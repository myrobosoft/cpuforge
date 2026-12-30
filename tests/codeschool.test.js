'use strict';
const test = require('node:test'), assert = require('node:assert'), S = require('../src/codeschool.js');
for (const lang of S.LANGS) {
  test(lang + ': every example runs and every solution earns three stars', () => {
    for (const l of S.lessons(lang)) {
      if (l.demo) { const p = S.compile(lang, l.demo); assert.ok(p.ok, l.id + ' demo ' + JSON.stringify(p.errors)); const m = S.machine(p, l.input); m.run(100000); assert.ok(m.halted && !m.error && m.out.length, l.id + ' demo runs ' + m.error); }
      const r = S.judge(lang, l, l.solution);
      assert.deepStrictEqual([r.stage, r.solved, r.stars], ['run', true, 3], l.id + ' ' + JSON.stringify(r).slice(0, 300));
      assert.strictEqual(S.judge(lang, l, l.starter).solved, false, l.id + ' the starter is not already a solution');
      for (const k of ['title', 'text', 'task', 'hint']) assert.ok(l[k].en && l[k].fa, l.id + ' ' + k);
    }
  });
}
function walk(lang, src, input) {
  const p = S.compile(lang, src), m = S.machine(p, input), seen = [];
  for (let i = 0; i < 100 && !m.halted && !m.error; i++) { if (S.lineAt(p, m)) seen.push(S.lineAt(p, m)); S.step(p, m); }
  return { seen, p, m };
}
test('stepping follows the source lines, round loops and into functions', () => {
  const a = walk('py', 'n = read()\nwhile n > 0:\n    n -= 1\nprint(n)\n', [2]);
  assert.deepStrictEqual(a.seen, [1, 2, 3, 2, 3, 2, 4]);
  assert.deepStrictEqual(S.vars(a.p, a.m).map(v => [v.name, v.values[0]]), [['n', 0]]);
  const b = walk('c', 'uint8_t f(uint8_t x) {\n  return x + 1;\n}\nvoid main() {\n  PORTB = f(PINB);\n}\n', [4]);
  assert.deepStrictEqual(b.seen.slice(0, 2), [5, 2]); assert.strictEqual(b.m.out[0].v, 5);
});
test('wrong, endless and unreadable programs are told apart', () => {
  const l = S.lessons('py')[5];
  assert.strictEqual(S.judge('py', l, 'while True:\n    pass\n').tests[0].why, 'loop');
  const bad = S.judge('py', l, 'n = = 1\n'); assert.strictEqual(bad.stage, 'compile'); assert.strictEqual(bad.errors[0].line, 1);
  assert.strictEqual(S.judge('py', l, 'n = read()\nprint(n)\n').tests[0].why, 'out');
  assert.match(S.judge('py', l, 'a = read()\nb = read()\n').tests[0].why, /no more input/);
});
