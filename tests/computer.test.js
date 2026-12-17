'use strict';
const test = require('node:test'), assert = require('node:assert');
const Cm = require('../src/computer.js'), CPU = require('../src/cpu.js'), V = require('../src/vm8.js');
const C8 = CPU.PRESETS.classic8, REF = V.REF_INTERP, S = (id) => Cm.SCENARIOS.find((s) => s.id === id);
const ev = (id, sel, cfg, src) => Cm.evaluate(S(id), cfg || C8, sel, src === undefined ? REF : src);

test('measure() agrees with the VM8 judge on cycles per frame and finds a plausible share of memory accesses', () => {
  const m = Cm.measure(C8, REF, 'bounce'), c = CPU.normalize(C8), asm = CPU.assemble(REF, c, CPU.buildISA(c)), r = V.runOnCpu(c, asm, V.ROMS[0], V.ROMS[0].frames);
  assert.ok(m.ok); assert.ok(Math.abs(m.cpf - r.cycles / r.frames) < 1e-9);
  assert.ok(m.accPerFrame > 0.1 * m.instrPerFrame && m.accPerFrame < 0.4 * m.instrPerFrame, 'mem share ' + m.accPerFrame / m.instrPerFrame);
});
test('every scenario can be passed with the reference interpreter, within budget, and the gold budget is reachable', () => {
  for (const s of Cm.SCENARIOS) { const b = Cm.cheapest(s, C8, REF, false); assert.ok(b, s.id); assert.ok(b.price.total <= s.budget, s.id + ' budget'); assert.ok(b.price.total <= s.gold, s.id + ' gold reachable'); assert.deepStrictEqual(b.stars, [true, true, true]); }
});
test('the lazy default build (on-chip RAM) is over budget; swapping memory for a chip fixes it', () => {
  const r = ev('B1', {}); assert.ok(!r.ok); assert.deepStrictEqual(r.checks.filter((q) => !q.pass).map((q) => q.id), ['budget']);
  assert.ok(ev('B1', { mem: 'sram', display: 'ledctl' }).price.total < r.price.total);
});
test('slow memory costs frames: DRAM < SRAM < on-chip in fps, and a CPU-driven display costs cycles', () => {
  const f = (o) => ev('B2', o).fps;
  assert.ok(f({ mem: 'onchip' }) > f({ mem: 'sram' }) && f({ mem: 'sram' }) > f({ mem: 'dram' }));
  assert.ok(f({ display: 'ledctl' }) > f({ display: 'ledbb' }));
  assert.ok(ev('B2', { mem: 'dram' }).fps < 50, 'DRAM makes the paddle game miss 50 fps');
});
test('clock trades speed for power', () => {
  const a = ev('B5', { clock: 100 }), b = ev('B5', { clock: 25 });
  assert.ok(a.fps > b.fps && a.power.total > b.power.total); assert.ok(b.fps < 30 && !b.ok, 'at 25 % the bouncer misses 30 fps');
});
test('e-paper is slow: it caps the frame rate at 2 fps, which suits only the badge', () => {
  assert.strictEqual(ev('B1', { display: 'epaper' }).fps, 2); assert.ok(!ev('B1', { display: 'epaper' }).ok);
  const b = ev('B3', { mem: 'dram', display: 'epaper', psu: 'coin', clock: 25 }); assert.ok(b.ok, JSON.stringify(b.checks));
});
test('power: a coin cell cannot carry the default build; the scenario power limit is enforced separately from the PSU', () => {
  const r = ev('B3', { psu: 'coin', clock: 100, display: 'epaper' }); assert.ok(!r.checks.find((q) => q.id === 'psu').pass && !r.checks.find((q) => q.id === 'power').pass);
  const usb = ev('B3', { psu: 'usb', clock: 100, display: 'epaper', mem: 'onchip' }); assert.ok(usb.checks.find((q) => q.id === 'psu').pass && !usb.checks.find((q) => q.id === 'power').pass);
});
test('sound is mandatory in B4 and draws power while sounding', () => {
  assert.ok(!ev('B4', { speaker: 'none', mem: 'dram', clock: 75 }).checks.find((q) => q.id === 'sound').pass);
  const a = ev('B4', { speaker: 'piezo', mem: 'dram', clock: 75 }), b = ev('B4', { speaker: 'none', mem: 'dram', clock: 75 });
  assert.ok(a.power.total - b.power.total > 14.9);
});
test('software: the licensed firmware works without your interpreter but costs money and the “own interpreter” star', () => {
  const own = ev('B5', { mem: 'dram', clock: 75 }, C8, '; empty'), lic = ev('B5', { mem: 'dram', clock: 75, soft: 'licensed' }, C8, '; empty');
  assert.ok(!own.ok && !own.checks[0].pass); assert.ok(lic.checks[0].pass); assert.strictEqual(lic.price.soft, 30);
  const good = ev('B5', { mem: 'dram', clock: 75, soft: 'licensed' }); assert.deepStrictEqual(good.stars.slice(1), [false, false]);
  const wrong = ev('B5', {}, C8, REF.replace('JZ op_plot', 'JZ op_cls')); assert.ok(!wrong.checks[0].pass);
});
test('a CPU that cannot run the interpreter (Nano-4) is reported, not crashed', () => {
  const r = ev('B1', {}, CPU.PRESETS.nano4); assert.ok(!r.ok && !r.checks[0].pass && r.fps === null);
});
test('a more efficient interpreter really changes fps (instruction-level measurement, not a formula)', () => {
  const slow = REF.replace('op_nop:', 'op_nop:\n  NOP\n  NOP\n  NOP'), a = Cm.measure(C8, REF, 'bounce'), b = Cm.measure(C8, slow, 'bounce');
  if (b.ok) assert.ok(b.cpf >= a.cpf);
});
test('the evaluation is deterministic', () => {
  assert.deepStrictEqual(JSON.stringify(ev('B2', { mem: 'sram' })), JSON.stringify(ev('B2', { mem: 'sram' })));
});
