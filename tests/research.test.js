'use strict';
const test = require('node:test'), assert = require('node:assert'), R = require('../src/research.js');
const T0 = Date.UTC(2026, 11, 13, 8, 30, 0);
function sample() {
  const l = R.create(T0), at = s => T0 + s * 1000;
  R.record(l, { k: 'tab', tab: 'logic', m: 'L3' }, at(0));
  R.record(l, { k: 'judge', tab: 'logic', m: 'L3', s: 0, p: 0 }, at(40));
  R.record(l, { k: 'hint', tab: 'logic', m: 'L3', l: 1 }, at(50));
  R.record(l, { k: 'judge', tab: 'logic', m: 'L3', s: 1, p: 0 }, at(120));
  R.record(l, { k: 'hint', tab: 'logic', m: 'L3', l: 2 }, at(125));
  R.record(l, { k: 'judge', tab: 'logic', m: 'L3', s: 2, p: 1 }, at(200));
  R.record(l, { k: 'tab', tab: 'cpu', m: 'C1' }, at(260));
  R.record(l, { k: 'judge', tab: 'cpu', m: 'C1', s: 3, p: 0 }, at(5000));   // a long idle gap
  return l;
}
test('records compact events and ignores unknown kinds', () => {
  const l = R.create(T0); assert.strictEqual(l.start, '2026-12-13'); assert.match(l.id, /^[0-9a-f]{8}$/);
  assert.ok(R.record(l, { k: 'tab', tab: 'logic', m: 'L1' }, T0 + 4400));
  assert.ok(!R.record(l, { k: 'keystroke', tab: 'logic' }, T0));
  assert.deepStrictEqual(l.events, [{ t: 4, k: 'tab', tab: 'logic', m: 'L1' }]);
});
test('the summary counts judgings, wins, hints and the first solve per mission', () => {
  const s = R.summarize(sample()).missions['logic:L3'];
  assert.strictEqual(s.judges, 3); assert.strictEqual(s.wins, 2); assert.strictEqual(s.bestStars, 2);
  assert.strictEqual(s.hint1, 1); assert.strictEqual(s.hint2, 1); assert.strictEqual(s.firstJudgeT, 40); assert.strictEqual(s.firstSolveT, 120);
});
test('a long idle gap is capped, so time on task is not inflated', () => {
  const r = R.summarize(sample());
  assert.strictEqual(r.secondsPerTab.logic, 260);                       // 0 → 260 s of real work on the logic tab
  assert.ok(r.secondsPerTab.cpu === undefined || r.secondsPerTab.cpu <= R.IDLE_CAP);
  assert.strictEqual(r.totalSeconds, 5000);
});
test('export is anonymous: no code, no names, no clock time; round-trips as JSON', () => {
  const doc = R.exportDoc(sample(), T0 + 99000), txt = JSON.stringify(doc);
  assert.ok(R.valid(JSON.parse(txt))); assert.strictEqual(doc.exported, '2026-12-13');
  assert.deepStrictEqual(Object.keys(doc).sort(), ['events', 'exported', 'format', 'id', 'note', 'start', 'summary', 'version']);
  assert.ok(!/T\d\d:\d\d/.test(txt), 'no time of day');
  doc.events.forEach(e => assert.deepStrictEqual(Object.keys(e).filter(k => !['t', 'k', 'tab', 'm', 's', 'p', 'l'].includes(k)), []));
});
test('the log is capped and counts what it had to drop', () => {
  const l = R.create(T0); for (let i = 0; i < R.MAX + 25; i++) R.record(l, { k: 'tab', tab: 'logic' }, T0 + i);
  assert.strictEqual(l.events.length, R.MAX); assert.strictEqual(l.dropped, 25); assert.strictEqual(R.summarize(l).dropped, 25);
});
test('invalid documents are rejected', () => { assert.ok(!R.valid(null)); assert.ok(!R.valid({ format: 'x' })); assert.ok(!R.valid({ format: R.FORMAT, version: 9, events: [] })); });

test('class report merges several students and flags a stuck mission', () => {
  const mk = (id, evs) => ({ format: 'cpu-forge-research', version: 1, id, start: '2026-12-01', events: evs });
  const j = (t, m, s) => ({ t, k: 'judge', tab: 'logic', m, s, p: 0 }), hint = (t, m, l) => ({ t, k: 'hint', tab: 'logic', m, l });
  const a = mk('aaaa', [j(10, 'L1', 2), j(40, 'L2', 0), hint(50, 'L2', 1), j(90, 'L2', 0)]);
  const b = mk('bbbb', [j(5, 'L1', 1), j(30, 'L2', 0), hint(31, 'L2', 2)]);
  const bad = { format: 'nope' };
  const r = R.classReport([a, b, bad, null]);
  assert.strictEqual(r.students.length, 2); assert.strictEqual(r.skipped, 2);
  const l1 = r.missions.find(x => x.m === 'L1'), l2 = r.missions.find(x => x.m === 'L2');
  assert.strictEqual(l1.solved, 2); assert.strictEqual(l1.stuck, false); assert.strictEqual(l1.medianSolveSeconds, 8);
  assert.strictEqual(l2.solved, 0); assert.strictEqual(l2.stuck, true); assert.strictEqual(l2.avgHints, 1);
  assert.strictEqual(r.students[0].solved, 1); assert.strictEqual(r.students[0].stars, 2);
});
test('class report survives hostile files and the CSV neutralises formulas', () => {
  const evil = { format: 'cpu-forge-research', version: 1, id: '=HYPERLINK("x")', start: '2026-01-01', events: [{ t: 'x', k: 'judge', tab: 'logic' }, { t: 1, k: 'evil', tab: 'logic' }, { t: 2, k: 'judge', tab: 'logic', m: '=cmd|calc', s: 1 }, null, 5] };
  const r = R.classReport([evil]); assert.strictEqual(r.students.length, 1);
  const csv = R.classCSV([evil]); const lines = csv.trim().split('\n');
  assert.strictEqual(lines.length, 2); assert.ok(lines[1].startsWith("'=HYPERLINK") || lines[1].startsWith('"\'=HYPERLINK'), lines[1]);
  assert.ok(!/(^|,)=/.test(lines[1]), 'no cell starts with =');
});
