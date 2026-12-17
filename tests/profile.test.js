const test = require('node:test'), assert = require('node:assert'), P = require('../src/profile.js'), Mi = require('../src/missions.js');
test('empty save: apprentice, nothing unlocked', () => {
  const r = P.compute({}); assert.strictEqual(r.total, 0); assert.strictEqual(r.title.id, 'novice'); assert.strictEqual(r.got, 0);
  assert.ok(r.next && r.toNext === 6); assert.ok(r.ach.length >= 12);
});
test('achievements need bilingual text and unique ids', () => {
  const ids = new Set(); for (const a of P.ACH) { assert.ok(a.en && a.fa && a.den && a.dfa && a.icon, a.id); assert.ok(!ids.has(a.id)); ids.add(a.id); }
});
test('logic and cpu stars drive titles and achievements', () => {
  const S = { logic: { L1: { stars: 2 }, L2: { stars: 1 }, L4: { stars: 1 }, S2: { stars: 1 } }, cpu: { C1: { stars: 3 } } };
  const r = P.compute(S); assert.strictEqual(r.total, 8);
  assert.strictEqual(r.title.id, 'tech');
  const got = r.ach.filter((x) => x.done).map((x) => x.id);
  for (const id of ['first_gate', 'nand', 'adder', 'memory', 'tight', 'first_cpu']) assert.ok(got.includes(id), id);
  assert.ok(!got.includes('all_logic'));
});
test('tutorial stars do not count', () => { assert.strictEqual(P.compute({ logic: { T0: { stars: 2 } } }).total, 0); });
test('all logic solved unlocks the logic achievement', () => {
  const logic = {}; Mi.LOGIC.forEach((m) => { logic[m.id] = { stars: 1 }; });
  assert.ok(P.compute({ logic }).ach.find((x) => x.id === 'all_logic').done);
});
test('module stars, contest and explorer', () => {
  const S = { mach: { stars: { M1: 3 } }, plc: { stars: { P1: 1 } }, robot: { stars: { R1: 1 } }, cluster: { stars: { C1: 2 } }, comp: { stars: { B1: 1 } }, con: { stars: 1, gstars: { G1: 2 } }, contest: { P1: { best: 40 }, P2: { best: 10 }, P3: { best: 5 } }, myAlu: { circuit: {} } };
  const r = P.compute(S), got = r.ach.filter((x) => x.done).map((x) => x.id);
  for (const id of ['avr', 'plc', 'robot', 'cluster', 'console', 'computer', 'contester', 'three', 'explorer', 'my_alu']) assert.ok(got.includes(id), id);
});
test('fresh() reports only unrecorded achievements; garbage saves do not throw', () => {
  const S = { logic: { L1: { stars: 1 } } };
  assert.deepStrictEqual(P.fresh(S).map((x) => x.id), ['first_gate']);
  S.ach = { first_gate: 1 }; assert.deepStrictEqual(P.fresh(S), []);
  assert.doesNotThrow(() => P.compute({ logic: null, cpu: 5, mach: { stars: 'x' }, contest: { a: null } }));
});
test('titles are ascending', () => { for (let i = 1; i < P.TITLES.length; i++) assert.ok(P.TITLES[i].min > P.TITLES[i - 1].min); });
test('optional side missions: well-formed, branch from an earlier mission, never required for "Logic complete"', () => {
  const ids = Mi.LOGIC.map((m) => m.id), side = Mi.LOGIC.filter((m) => m.optional);
  assert.ok(side.length >= 9);
  for (const m of side) {
    assert.ok(ids.includes(m.after) && ids.indexOf(m.after) < ids.indexOf(m.id), m.id + ' branches from an earlier mission');
    assert.ok(!Mi.LOGIC.find((x) => x.id === m.after).optional, m.id + ' does not hang off another side mission');
  }
  const req = Mi.LOGIC.filter((m) => !m.tutorial && !m.optional), S = { logic: {} };
  req.forEach((m) => { S.logic[m.id] = { stars: 1 }; });
  assert.ok(P.compute(S).ach.find((a) => a.id === 'all_logic').done, 'finishing the main path completes logic');
  const S2 = { logic: {} }; req.slice(0, -1).forEach((m) => { S2.logic[m.id] = { stars: 1 }; }); side.forEach((m) => { S2.logic[m.id] = { stars: 1 }; });
  assert.ok(!P.compute(S2).ach.find((a) => a.id === 'all_logic').done, 'side missions cannot stand in for the main path');
  assert.ok(P.compute(S2).ach.find((a) => a.id === 'side_quests').done);
});
test('CPU side missions: optional, branch from an earlier mission, count for stars and the explorer achievement only', () => {
  const side = Mi.CPU.filter((m) => m.optional), ids = Mi.CPU.map((m) => m.id);
  assert.ok(side.length >= 5);
  for (const m of side) { assert.ok(ids.indexOf(m.after) >= 0 && ids.indexOf(m.after) < ids.indexOf(m.id), m.id); assert.ok(!Mi.CPU.find((x) => x.id === m.after).optional, m.id); }
  const cpu = {}; side.forEach((m) => { cpu[m.id] = { stars: 3 }; });
  const r = P.compute({ cpu });
  assert.ok(r.ach.find((a) => a.id === 'side_quests').done, 'five CPU side missions earn the explorer achievement');
  assert.strictEqual(r.areas.cpu.solved, 0, 'side missions do not count as main-path progress');
  assert.strictEqual(r.total, side.length * 3, 'but their stars count toward the title');
});
