'use strict';
const test = require('node:test'), assert = require('node:assert'), K = require('../src/codekeys.js');
test('the language is taken from data-kind, else read off the program', () => {
  assert.strictEqual(K.detect('', 'arm'), 'arm');
  assert.strictEqual(K.detect('void loop() {\n}'), 'c');
  assert.strictEqual(K.detect('while True:\n    pass'), 'py');
  assert.strictEqual(K.detect('Q0 := I0 AND I1;'), 'st');
  assert.strictEqual(K.detect('in r16, PINB'), 'avr');
  assert.strictEqual(K.detect('LOAD R0, 1'), 'asm');
  assert.strictEqual(K.detect('Q0 = (I0 | Q0) & !I1'), 'il');
  for (const k of ['=', '&', '|', '!']) assert.ok(K.KINDS.il.keys.includes(k), 'ladder rungs need ' + k);
});
test('suggestions complete the word at the cursor and include the program own names', () => {
  const t = 'loop:\n  rj';
  assert.strictEqual(K.prefixAt(t, t.length), 'rj');
  assert.deepStrictEqual(K.suggest(t, t.length, 'avr'), ['rjmp']);
  assert.ok(K.suggest('int speed = 3;\nsp', 17, 'c').includes('speed'));
  assert.deepStrictEqual(K.suggest('ld', 2, 'asm', ['LOADI', 'ADD']), []);
  assert.deepStrictEqual(K.suggest('LO', 2, 'asm', ['LOAD', 'ADD']), ['LOAD']);
  assert.ok(!K.suggest('; secretword\nse', 15, 'avr').includes('secretword'), 'comment words are not offered');
  assert.ok(K.suggest('', 0, 'py').length > 5);
});
test('a new line keeps the indentation and goes one step deeper after an opening', () => {
  const at = (s, kind) => K.indentAfter(s, s.length, kind);
  assert.strictEqual(at('  x = 1;', 'c'), '  ');
  assert.strictEqual(at('void loop() {', 'c'), '  ');
  assert.strictEqual(at('    if x:', 'py'), '        ');
  assert.strictEqual(at('IF I0 THEN', 'st'), '  ');
  assert.strictEqual(at('loop:', 'avr'), '');
});
