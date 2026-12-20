'use strict';
const test = require('node:test'), assert = require('node:assert');
const CC = require('../src/circuitcode.js'), L = require('../src/logic.js'), M = require('../src/missions.js');
const { REF, build } = require('./ref_logic.js');

test('every reference circuit survives a code round trip and still solves its mission', () => {
  for (const m of M.LOGIC) {
    const { c } = build(m.id, REF[m.id]);
    const e = CC.encode(m.id, c);
    if (e.error) { assert.strictEqual(e.error, 'blocks', m.id); continue; } // block missions cannot be shared
    const d = CC.decode(e.code, m.id, M.boardFor(m));
    assert.ok(d.ok, m.id + ' ' + JSON.stringify(d));
    const a = M.checkLogic(m, c), b = M.checkLogic(m, d.circuit);
    assert.strictEqual(b.ok, a.ok, m.id); assert.strictEqual(b.transistors, a.transistors, m.id);
  }
});
test('the code is short enough to paste in a chat', () => {
  const m = M.LOGIC.find(x => x.id === 'L4'), { c } = build('L4', REF.L4);
  assert.ok(CC.encode('L4', c).code.length < 900, String(CC.encode('L4', c).code.length));
});
test('a typo is caught by the checksum', () => {
  const { c } = build('L1', REF.L1), code = CC.encode('L1', c).code, i = 12;
  const bad = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
  assert.strictEqual(CC.decode(bad, 'L1').error, 'check');
});
test('wrong mission, garbage, unknown parts and foreign boards are refused', () => {
  const { c } = build('L1', REF.L1), code = CC.encode('L1', c).code;
  assert.strictEqual(CC.decode(code, 'L2').error, 'mission');
  assert.strictEqual(CC.decode('hello', 'L1').error, 'format');
  assert.strictEqual(CC.decode('', 'L1').error, 'format');
  const evil = { m: 'L1', n: [['n1', 'EVIL', 0, 0]], w: [] };
  const body = Buffer.from(JSON.stringify(evil)).toString('base64').replace(/=+$/, '');
  let h = 7; for (const ch of body) h = (h * 31 + ch.charCodeAt(0)) % 46656;
  assert.strictEqual(CC.decode('CFC1.' + body + '.' + h.toString(36), 'L1').error, 'type');
  const other = M.boardFor(M.LOGIC.find(x => x.id === 'L4'));
  assert.strictEqual(CC.decode(CC.encode('L1', c).code, 'L1', other).error, 'board');
});
test('sandbox circuits round trip, and packed blocks are refused', () => {
  const c = L.create(); L.addNode(c, 'AND', 100, 100); L.addNode(c, 'NOT', 200, 100);
  const d = CC.decode(CC.encode('', c).code, '');
  assert.ok(d.ok); assert.strictEqual(d.circuit.nodes.length, 2);
  c.nodes.push({ id: 'x9', type: 'BLK', blk: 'foo', x: 0, y: 0 });
  assert.strictEqual(CC.encode('', c).error, 'blocks');
});
test('limits: too many parts', () => {
  const o = { m: '', n: Array.from({ length: 200 }, (_, i) => ['n' + i, 'AND', 0, 0]), w: [] };
  const body = Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '');
  let h = 7; for (const ch of body) h = (h * 31 + ch.charCodeAt(0)) % 46656;
  assert.strictEqual(CC.decode('CFC1.' + body + '.' + h.toString(36), '').error, 'format');
});

test('peek names the mission without needing the board, and refuses damaged codes', () => {
  const m = M.LOGIC.find(x => !L.hasBlocks(build(x.id, REF[x.id]).c));
  const e = CC.encode(m.id, build(m.id, REF[m.id]).c);
  assert.deepStrictEqual(CC.peek(e.code), { mission: m.id });
  assert.deepStrictEqual(CC.peek(CC.encode('', L.create()).code), { mission: '' });
  assert.strictEqual(CC.peek('nonsense').error, 'format');
  assert.strictEqual(CC.peek(e.code.slice(0, -1) + (e.code.slice(-1) === 'a' ? 'b' : 'a')).error, 'check');
  assert.strictEqual(CC.peek('CFC1.' + 'x'.repeat(70000)).error, 'format');
});
