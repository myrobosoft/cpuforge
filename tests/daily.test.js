const test = require('node:test'), assert = require('node:assert'), D = require('../src/daily.js');
const ids = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'A1', 'A2', 'A3', 'A4', 'A5'];
test('the same date always gives the same problem, and it is always valid', () => {
  for (let i = 0; i < 400; i++) { const d = D.addDays('2026-01-01', i); assert.strictEqual(D.pick(d, ids), D.pick(d, ids)); assert.ok(ids.includes(D.pick(d, ids))); }
});
test('problems vary and every problem shows up; no problem repeats on consecutive days', () => {
  const seen = new Set(); let prev = null;
  for (let i = 0; i < 365; i++) { const p = D.pick(D.addDays('2026-01-01', i), ids); seen.add(p); if (prev !== null) assert.notStrictEqual(p, prev, 'repeat on day ' + i); prev = p; }
  assert.strictEqual(seen.size, ids.length);
});
test('date helpers: validation, leap years, month ends', () => {
  assert.ok(isNaN(D.dayNum('2026-02-31'))); assert.ok(isNaN(D.dayNum('nope'))); assert.strictEqual(D.pick('bad', ids), null); assert.strictEqual(D.pick('2026-01-01', []), null);
  assert.strictEqual(D.addDays('2028-02-28', 1), '2028-02-29'); assert.strictEqual(D.addDays('2027-02-28', 1), '2027-03-01'); assert.strictEqual(D.addDays('2026-12-31', 1), '2027-01-01');
  assert.strictEqual(D.dayNum('1970-01-02'), 1); assert.strictEqual(D.dateStr(new Date(2026, 11, 5)), '2026-12-05');
});
test('streak: grows on consecutive days, resets after a gap, never double counts', () => {
  let s = D.complete(null, '2026-03-01', 'P1'); assert.strictEqual(s.streak, 1);
  s = D.complete(s, '2026-03-01', 'P1'); assert.strictEqual(s.streak, 1);
  s = D.complete(s, '2026-03-02', 'P2'); s = D.complete(s, '2026-03-03', 'P3'); assert.strictEqual(s.streak, 3); assert.strictEqual(s.best, 3);
  s = D.complete(s, '2026-03-06', 'P4'); assert.strictEqual(s.streak, 1); assert.strictEqual(s.best, 3);
  assert.strictEqual(D.complete(s, '2026-02-31', 'P1').last, '2026-03-06');
});
test('alive(): today or yesterday keeps the streak, two days off breaks it', () => {
  const s = D.complete(D.complete(null, '2026-03-01', 'P1'), '2026-03-02', 'P2');
  assert.strictEqual(D.alive(s, '2026-03-02'), 2); assert.strictEqual(D.alive(s, '2026-03-03'), 2); assert.strictEqual(D.alive(s, '2026-03-04'), 0); assert.strictEqual(D.alive(null, '2026-03-04'), 0);
  assert.ok(D.doneToday(s, '2026-03-02')); assert.ok(!D.doneToday(s, '2026-03-03'));
});
test('complete() does not mutate its input', () => { const a = D.complete(null, '2026-03-01', 'P1'), snap = JSON.stringify(a); D.complete(a, '2026-03-02', 'P2'); assert.strictEqual(JSON.stringify(a), snap); });
