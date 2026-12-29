'use strict';
// every assembler / PLC message a beginner can provoke has a Persian text
const test = require('node:test'), assert = require('node:assert');
const E = require('../src/errfa.js'), AVR = require('../src/avr.js'), ARM = require('../src/arm.js'), Plc = require('../src/plc.js');

test('AVR, ARM and PLC mistakes are all translated', () => {
  const got = [];
  for (const src of ['ldi r1, 5', 'foo r2', 'rjmp nowhere', 'add r16, x', 'ldi r16, 999', 'a:\na:']) got.push(...(AVR.assemble(src).errors || []));
  for (const src of ['foo r1', 'mov r1', 'b nowhere', 'mov r99, #1', 'mov r0, #257', 'push {}']) got.push(...(ARM.assemble(src).errors || []));
  for (const src of ['Q0 = I0 &', 'Q9 = (I1', 'I0 = I1', 'Q0 = I0\nQ0 = I1', 'hello']) got.push(...(Plc.assemble(src).errors || []));
  for (const src of ['Q0 = I0;', 'Q0 := foo;', 'Q0 := I0 AND;', 'IF I0 THEN']) got.push(...(Plc.assembleST(src).errors || []));
  assert.ok(got.length >= 15, 'collected ' + got.length);
  const missing = got.filter(e => !E.fa(e.en)).map(e => e.en);
  assert.deepStrictEqual(missing, []);
});

test('numbers and names stay in the translated message; unknown text is left alone', () => {
  assert.ok(E.fa('LDI needs r16-r31 (got r1)').includes('r1)'));
  assert.ok(E.fa('Unknown instruction "foo"').includes('foo'));
  assert.strictEqual(E.fa('something nobody wrote'), null);
});
