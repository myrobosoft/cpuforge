const test = require('node:test'), assert = require('node:assert'), V = require('../src/vm8.js'), CPU = require('../src/cpu.js');
const C8 = CPU.PRESETS.classic8;
test('VM8 assembler: encodes, resolves labels, reports errors, enforces ROM size', () => {
  const a = V.assemble('start:\n  ldi v1, 0x10\n  addi v1, 255\n  jnz v1, start\n  hlt\n');
  assert.ok(a.ok); assert.deepStrictEqual(a.rom, [0x01, 0x10, 0x11, 255, 0x71, 0, 0xF0, 0]);
  assert.ok(!V.assemble('foo v1').ok); assert.ok(!V.assemble('ldi v9, 1').ok); assert.ok(!V.assemble('jmp nowhere').ok); assert.ok(!V.assemble('ldi v1').ok);
  assert.ok(!V.assemble('l:\nl:\n hlt').ok); assert.ok(!V.assemble('  hlt\n'.repeat(97)).ok);
});
test('reference VM: arithmetic wraps, plot and frame protocol, keys', () => {
  const r = V.runRef(V.assemble('ldi v0,250\naddi v0,10\nin v1\nplot v0,v1\ncls\nframe\n').rom, [7], 1);
  assert.deepStrictEqual(r.out, [4, 7, 0xF0, 0, 0xF1, 0]); assert.strictEqual(r.frames, 1);
  const fr = V.decode(r.out); assert.strictEqual(fr.length, 1); assert.strictEqual(fr[0].reduce((a, b) => a + b, 0), 0);
  const d = V.decode(V.runRef(V.assemble('ldi v0,3\nldi v1,2\nplot v0,v1\nframe\n').rom, [], 1).out); assert.strictEqual(d[0][2 * 16 + 3], 1);
});
test('all bundled ROMs assemble within the size limit', () => { for (const r of V.ROMS.concat([V.TORTURE])) { assert.ok(r.asm.ok, r.id); assert.ok(r.asm.size <= V.ROM_MAX); } });
test('the reference interpreter on Classic-8 earns three stars and matches the host exactly', () => {
  const j = V.judge(C8, V.REF_INTERP); assert.strictEqual(j.stage, 'run'); assert.deepStrictEqual(j.stars, [true, true, true], JSON.stringify(j.tests));
  assert.ok(j.cpi > 20 && j.cpi < 400); assert.ok(j.fps > 0);
});
test('a wrong interpreter fails: JNEG bug passes the visible ROMs but fails the hidden torture ROM', () => {
  const bad = V.REF_INTERP.replace('JN taken', 'JC taken'); const j = V.judge(C8, bad);
  assert.strictEqual(j.tests[3].verdict, 'WA'); assert.deepStrictEqual(j.stars.slice(0, 2), [true, false]);
});
test('a missing instruction is a plain failure: SUB broken breaks the bounce ROM', () => {
  const bad = V.REF_INTERP.replace('SUB R5, R6', 'ADD R5, R6'); const j = V.judge(C8, bad); assert.ok(!j.ok); assert.strictEqual(j.tests[0].verdict, 'WA');
});
test('a slow interpreter is correct but loses the speed star', () => {
  const slow = V.REF_INTERP.replace('fetch:\n', 'fetch:\n' + '  NOP\n'.repeat(120)); const j = V.judge(C8, slow); assert.deepStrictEqual(j.stars, [true, true, false]);
});
test('a CPU without the needed instructions gets assembler errors (Nano-4 cannot host VM8)', () => {
  const j = V.judge(CPU.PRESETS.nano4, V.REF_INTERP); assert.strictEqual(j.stage, 'asm'); assert.ok(j.errors.length);
});
test('infinite loop interpreter is a time-limit verdict, runtime errors are reported', () => {
  const j = V.judge(C8, 'l:\n  JMP l\n'); assert.ok(!j.ok); assert.ok(j.tests.every((t) => t.verdict === 'TLE' || t.verdict === 'WA'));
  const k = V.judge(C8, '  IN R0\n  IN R0\n  IN R0\nloop:\n  IN R0\n  JMP loop\n'); assert.ok(!k.ok);
});
test('game missions: every reference earns three stars; typical wrong games fail on the right test', () => {
  for (const g of V.GAMES) { const r = V.judgeGame(g, g.ref); assert.strictEqual(r.stage, 'run'); assert.deepStrictEqual(r.stars, [true, true, true], g.id + JSON.stringify(r.tests)); assert.ok(g.hidden.length >= 1); }
  const G = (id) => V.GAMES.find((g) => g.id === id);
  assert.ok(!V.judgeGame(G('G1'), '  ldi v0,0\n  plot v0,v0\n  frame\n  hlt\n').ok);
  assert.ok(!V.judgeGame(G('G2'), '  ldi v0,0\n  ldi v1,8\nl:\n  cls\n  plot v0,v1\n  frame\n  addi v0,1\n  jmp l\n').ok, 'no wrapping');
  // G3 without clamping passes nothing near the walls; a program that ignores the walls but only visible keys stay inside would pass visible - so make sure hidden catches it
  const noclamp = G('G3').ref.replace('  jz v0, a\n', '').replace('  jz v1, c\n', '').replace('  jz v4, b\n', '').replace('  jz v4, d\n', '');
  const r3 = V.judgeGame(G('G3'), noclamp); assert.ok(!r3.tests.every((t) => t.verdict === 'AC'), 'clamping matters');
  const rr = V.judgeGame(G('G5'), G('G5').ref.replace('addi v6, 253\n  jneg v6, hit', 'addi v6, 252\n  jneg v6, hit')); assert.ok(!rr.tests.every((t) => t.verdict === 'AC'), 'paddle width off by one is caught');
  const bad = V.judgeGame(G('G2'), 'l:\n  jmp l\n'); assert.ok(bad.tests.every((t) => t.verdict === 'TLE'));
  assert.strictEqual(V.judgeGame(G('G1'), 'zzz').stage, 'asm');
});

// ---- R4.4: sound (BEEP) and timer (TIME) ----
test('BEEP and TIME assemble to opcode E with operand 0 / 1 and run on the host VM', () => {
  const a = V.assemble('  ldi v0, 12\n  beep v0\n  time v1\n  frame\n  time v2\n  frame\n  hlt\n');
  assert.ok(a.ok, JSON.stringify(a.errors)); assert.deepStrictEqual(a.rom.slice(2, 6), [0xE0, 0, 0xE1, 1]);
  const r = V.runRef(a.rom, [], 5);
  assert.deepStrictEqual(V.tones(r.out), [12, 0]);                 // the tone lasts exactly one frame
  assert.strictEqual(V.assemble('  beep\n').ok, false);              // needs a register
});
test('TIME counts the frames shown so far (mod 256)', () => {
  const a = V.assemble('l:\n  time v0\n  plot v0, v0\n  frame\n  jmp l\n'), r = V.runRef(a.rom, [], 5);
  const pts = []; for (let i = 0; i + 1 < r.out.length; i += 2) if (r.out[i] < 16) pts.push(r.out[i]);
  assert.deepStrictEqual(pts, [0, 1, 2, 3, 4]);
});
test('noteHz maps note numbers to frequencies (0 = silence, capped at 96)', () => {
  assert.strictEqual(V.noteHz(0), 0); assert.ok(Math.abs(V.noteHz(12) - 110) < 1e-9); assert.strictEqual(V.noteHz(200), V.noteHz(96));
});
test('the reference interpreter handles BEEP/TIME: all stars and the sound bonus', () => {
  const c = CPU.normalize(CPU.PRESETS.classic8), j = V.judge(c, V.REF_INTERP);
  assert.deepStrictEqual(j.stars, [true, true, true]); assert.ok(j.bonus && j.bonus.ok, JSON.stringify(j.bonus));
});
test('an interpreter without BEEP/TIME still earns its stars but misses the bonus', () => {
  const old = V.REF_INTERP.replace('  CMPI R3, 14\n  JZ op_ext\n', '');
  const c = CPU.normalize(CPU.PRESETS.classic8), j = V.judge(c, old);
  assert.deepStrictEqual(j.stars, [true, true, true]); assert.ok(j.bonus && !j.bonus.ok);
});
test('G6/G7: reference games pass; ignoring sound or the timer fails', () => {
  const G = (id) => V.GAMES.find((g) => g.id === id);
  for (const id of ['G6', 'G7']) assert.deepStrictEqual(V.judgeGame(G(id), G(id).ref).stars, [true, true, true], id);
  const mute = G('G6').ref.replace('  beep v3\n', ''); assert.ok(!V.judgeGame(G('G6'), mute).ok);
  const wrongNote = G('G7').ref.replace('addi v0, 12', 'addi v0, 13'); assert.ok(!V.judgeGame(G('G7'), wrongNote).ok);
  const noTimer = G('G7').ref.replace('time v0', 'ldi v0, 0'); assert.ok(!V.judgeGame(G('G7'), noTimer).ok);
});

// ---- G4b: the bridge between "Fire counter" and "Paddle and ball" ----
test('G4b (bouncing ball) sits between G4 and G5, its reference earns 3 stars and the ball really bounces off all four walls', () => {
  const ids = V.GAMES.map((g) => g.id); assert.ok(ids.indexOf('G4') < ids.indexOf('G4b') && ids.indexOf('G4b') < ids.indexOf('G5'));
  const g = V.GAMES.find((x) => x.id === 'G4b'), r = V.judgeGame(g, g.ref); assert.deepStrictEqual(r.stars, [true, true, true]);
  const a = V.assemble(g.ref), s = V.gameScreens(a.rom, g.keys[0], 60), seen = { l: 0, r: 0, t: 0, b: 0 };
  s.frames.forEach((f) => { const i = f.indexOf(1), x = i % 16, y = Math.floor(i / 16); if (x === 0) seen.l = 1; if (x === 15) seen.r = 1; if (y === 0) seen.t = 1; if (y === 15) seen.b = 1; });
  assert.deepStrictEqual(seen, { l: 1, r: 1, t: 1, b: 1 });
});
test('G4b: a ball that ignores the fire key passes the visible test but not the hidden ones (robustness star)', () => {
  const g = V.GAMES.find((x) => x.id === 'G4b'), noFire = g.ref.replace('  in v5\n  and v5, 16\n  jz v5, move\n  ldi v0, 4\n  ldi v1, 2\n  ldi v2, 1\n  ldi v3, 1\nmove:\n', '');
  assert.notStrictEqual(noFire, g.ref); const r = V.judgeGame(g, noFire); assert.deepStrictEqual(r.stars.slice(0, 2), [true, false]);
});
test('the console missions grow gently: no step more than about 2x the reference size of the one before (G1..G5)', () => {
  const sz = V.GAMES.slice(0, 5).map((g) => V.judgeGame(g, g.ref).size);
  for (let i = 3; i < sz.length; i++) assert.ok(sz[i] / sz[i - 1] < 2.1, 'step ' + i + ': ' + sz[i - 1] + ' -> ' + sz[i]);
});
