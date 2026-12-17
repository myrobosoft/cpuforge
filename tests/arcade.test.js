'use strict';
const test = require('node:test'); const assert = require('node:assert');
const A = require('../src/arcade.js'), CPU = require('../src/cpu.js');
const cfg = CPU.PRESETS.classic8;
const mk = (c, src, maze) => new A.Game(c || cfg, src || A.PROGRAM, maze);

test('maze default is valid and has open cells', () => {
  assert.deepStrictEqual(A.validateMaze(A.DEFAULT_MAZE), []);
  assert.ok(A.openCells(A.DEFAULT_MAZE).length > 20);
});
test('the starter program assembles on Classic-8 and starts in the setup state', () => {
  const g = mk(); assert.ok(g.ok, JSON.stringify(g.errors));
  assert.deepStrictEqual(g.state, { px: 1, py: 1, gx: 6, gy: 6, st: 0 }); assert.strictEqual(g.frame, 0); assert.strictEqual(g.score, 0);
});
test('moving: right walks, walls block, the player never leaves free cells', () => {
  const g = mk(); g.stepFrame(8); assert.strictEqual(g.state.px, 2); assert.strictEqual(g.score, 10);
  const ok = (maze, s) => !((maze[s.py] >> s.px) & 1);
  for (let i = 0; i < 40; i++) { g.stepFrame([1, 2, 4, 8][i % 4]); assert.ok(ok(g.maze, g.state), 'in wall at frame ' + g.frame); if (g.done) break; }
  const h = mk(); h.stepFrame(4); assert.strictEqual(h.state.px, 1, 'wall on the left blocks'); h.stepFrame(1); assert.strictEqual(h.state.py, 1);
});
test('pellets are eaten once and the score counts them', () => {
  const g = mk(); g.stepFrame(8); g.stepFrame(4); g.stepFrame(8); // 2,1 then back to 1,1 then 2,1
  assert.strictEqual(g.score, 10);
});
test('the ghost chases and eventually catches an idle player', () => {
  const g = mk(); for (let i = 0; i < 80 && !g.done; i++) g.stepFrame(0);
  assert.strictEqual(g.done, 'caught'); assert.strictEqual(g.state.st, 1);
});
test('frame stepping is deterministic and rewind restores state exactly', () => {
  const a = mk(), b = mk(), snaps = [];
  const moves = [8, 8, 2, 2, 4, 1, 0, 8];
  for (const j of moves) { snaps.push(a.snapshot()); a.stepFrame(j); b.stepFrame(j); }
  assert.strictEqual(a.snapshot(), b.snapshot());
  a.restore(snaps[3]); const c = mk(); for (const j of moves.slice(0, 3)) c.stepFrame(j);
  assert.strictEqual(a.snapshot(), c.snapshot());
  a.stepFrame(moves[3]); c.stepFrame(moves[3]); assert.strictEqual(a.snapshot(), c.snapshot());
});
test('your CPU decides the frame rate: single-cycle needs fewer cycles per frame', () => {
  const multi = mk(); multi.stepFrame(8);
  const single = mk(Object.assign({}, cfg, { micro: 'single' })); single.stepFrame(8);
  assert.ok(single.cyclesLast < multi.cyclesLast); assert.ok(multi.fps() > 0);
});
test('a CPU that lacks what the game needs reports a clear error instead of running', () => {
  const g = mk(CPU.PRESETS.nano4); assert.ok(!g.ok); assert.ok(g.errors.length);
});
test('a custom maze is respected, and invalid mazes are refused', () => {
  const maze = A.DEFAULT_MAZE.slice(); maze[1] = 129 | 4; // wall at (2,1)
  const g = mk(null, null, maze); g.stepFrame(8); assert.strictEqual(g.state.px, 1);
  const bad = A.DEFAULT_MAZE.slice(); bad[0] = 0; assert.ok(!mk(null, null, bad).ok);
  const bad2 = A.DEFAULT_MAZE.slice(); bad2[1] |= 2; assert.ok(!mk(null, null, bad2).ok);
});
test('clearing every pellet wins', () => {
  // open maze: a 2x2 room is enough to win quickly
  const maze = [255, 255, 255, 255, 255, 255, 255, 255]; maze[1] = 255 & ~2 & ~4; maze[2] = 255 & ~2 & ~4; maze[6] = 255 & ~64;
  const g = mk(null, null, maze); g.stepFrame(8); g.stepFrame(2); g.stepFrame(4);
  assert.strictEqual(g.done, 'win', 'score ' + g.score);
});

test('challenge A1 (speed): the starter is the baseline, the optimised reference earns 3 stars, wrong behaviour earns none', () => {
  const cfg = CPU.PRESETS.classic8, a = A.judgeSpeed(cfg, A.PROGRAM); assert.deepStrictEqual(a.stars, [true, false, false]); assert.strictEqual(a.ratio, 1);
  const b = A.judgeSpeed(cfg, A.OPT); assert.deepStrictEqual(b.stars, [true, true, true], JSON.stringify(b));
  const c = A.judgeSpeed(cfg, A.PROGRAM.replace('LDI R2, 6        ; ghost x', 'LDI R2, 5        ; ghost x')); assert.ok(!c.same); assert.deepStrictEqual(c.stars, [false, false, false]);
  assert.ok(A.judgeSpeed(cfg, '  NOPE\n').stage === 'asm');
});
test('challenge A2 (CTF): a diagonal move walks through the wall of the buggy build, nothing else does', () => {
  const cfg = CPU.PRESETS.classic8;
  const ok = A.judgeAttack(cfg, [10]); assert.ok(ok.ok && ok.flag === A.FLAG);
  assert.ok(!A.judgeAttack(cfg, [8, 8, 2, 2, 4]).ok, 'normal moves are blocked by walls');
  assert.ok(A.judgeAttack(cfg, []).bad && A.judgeAttack(cfg, new Array(21).fill(0)).bad && A.judgeAttack(cfg, [99]).bad);
  // the original program has no such hole
  assert.ok(A.judgeFix(cfg, A.PROGRAM).ok);
});
test('challenge A3 (patch): the buggy build fails, the original program passes, a broken patch fails too', () => {
  const cfg = CPU.PRESETS.classic8;
  const bad = A.judgeFix(cfg, A.BUGGY); assert.ok(!bad.ok && bad.inWall > 0);
  assert.ok(A.judgeFix(cfg, A.PROGRAM).ok);
  const nomove = A.judgeFix(cfg, A.PROGRAM.replace('  MOV R0, R4       ; not a wall: move', '  NOP')); assert.ok(!nomove.ok && !nomove.same);
});
