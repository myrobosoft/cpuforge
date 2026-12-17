'use strict';
// The Tetris sample ROM is checked as a program: invariants on every game tick, its subroutines against JS oracles, and real scenarios.
const test = require('node:test'), assert = require('node:assert'), C = require('../src/chip8.js');
const ROM = C.ROMS.find(r => r.id === 'tetris');
function build(fastGravity) {
  const src = fastGravity ? ROM.src.replace(/LD VD, 20/g, 'LD VD, 2') : ROM.src, a = C.assemble(src);
  assert.ok(a.ok, JSON.stringify(a.errors)); return a;
}
const A = build(false), F = build(true);
const rng = seed => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
const sb = v => (v << 24) >> 24;
function pieceCells(m, L) { const o = []; for (let k = 0; k < 4; k++) o.push([m.v[11] + sb(m.mem[L.cur + 2 * k]), m.v[12] + sb(m.mem[L.cur + 2 * k + 1])]); return o; }
function board(m, L) { const b = []; for (let r = 0; r < 16; r++) b.push(Array.from(m.mem.slice(L.board + r * 10, L.board + r * 10 + 10))); return b; }
function setBoard(m, L, rows) { rows.forEach((row, r) => row.forEach((v, c) => { m.mem[L.board + r * 10 + c] = v; })); }
// the screen must show exactly the board + the falling piece + both walls
function consistent(m, L, tag) {
  const B = board(m, L), P = new Set(pieceCells(m, L).map(c => c.join(',')));
  for (const k of P) { const [x, y] = k.split(',').map(Number); assert.ok(x >= 0 && x <= 9 && y >= 0 && y <= 15, tag + ' piece outside the board ' + k); assert.ok(!B[y][x], tag + ' piece overlaps a block ' + k); }
  for (let r = 0; r < 16; r++) for (let c = 0; c < 10; c++) {
    assert.ok(B[r][c] === 0 || B[r][c] === 1, tag + ' board value ' + B[r][c]);
    const want = B[r][c] || P.has(c + ',' + r) ? 1 : 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.strictEqual(m.disp[(2 * r + dy) * 64 + 22 + 2 * c + dx], want, tag + ' screen != board at cell ' + c + ',' + r);
  }
  for (let y = 0; y < 32; y++) assert.ok(m.disp[y * 64 + 21] && m.disp[y * 64 + 42], tag + ' wall missing at y=' + y);
}
function play(a, seed, frames, ipf, keyfn, onTick, onFrame) {
  const m = new C.Machine(a.rom); m.seed = seed; let ticks = 0;
  for (let f = 0; f < frames && !m.error; f++) {
    keyfn && keyfn(m, f);
    for (let k = 0; k < ipf && !m.error; k++) { m.step(); if (m.pc === a.labels.main) { ticks++; onTick && onTick(m, ticks); } }
    m.tick60(); onFrame && onFrame(m, f);
  }
  assert.ok(!m.error, m.error); return { m, ticks };
}
function randomKeys(seed) { const r = rng(seed); return (m, f) => { if (f % 2 === 0) { m.keys.fill(0); const x = r(); if (x < .28) m.keys[4] = 1; else if (x < .56) m.keys[6] = 1; else if (x < .74) m.keys[5] = 1; else if (x < .84) m.keys[8] = 1; } }; }
// run a subroutine on a machine that is sitting at the start of the game loop, then return
function call(m, a, label, maxSteps) { const save = { pc: m.pc, st: m.stack.slice() }; m.stack.push(a.labels.main); m.pc = a.labels[label]; for (let k = 0; k < (maxSteps || 20000) && m.pc !== a.labels.main; k++) m.step(); assert.ok(!m.error, m.error); assert.strictEqual(m.pc, a.labels.main, label + ' did not return'); m.stack = save.st; m.pc = save.pc; }
function atMain(a, seed) { const m = new C.Machine(a.rom); m.seed = seed || 1; for (let k = 0; k < 100000 && m.pc !== a.labels.main; k++) m.step(); assert.strictEqual(m.pc, a.labels.main); return m; }

test('the ROM is registered, fits in 4 KB, asks for speed 100 and has a keys hint in both languages', () => {
  assert.ok(ROM && ROM.asm.ok); assert.ok(ROM.rom.length < 1200); assert.strictEqual(ROM.ipf, 100); assert.ok(ROM.keys.en && ROM.keys.fa);
});
test('every tick of 12 random games: the screen shows exactly the board plus the falling piece', () => {
  for (let seed = 1; seed <= 12; seed++) { const L = A.labels; play(A, seed * 7919, 2500, 100, randomKeys(seed), (m, t) => consistent(m, L, 'seed ' + seed + ' tick ' + t)); }
});
test('fast gravity: many landings, game over and restart keep everything consistent', () => {
  const L = F.labels; let overs = 0, restarts = 0, landed = 0;
  const inOver = m => m.pc >= L.gameover && m.pc <= L.gameover + 6;
  for (let seed = 1; seed <= 24; seed++) {
    let prev = null, wasOver = false; const keys = randomKeys(seed + 100);
    play(F, seed * 31337, 7000, 100, (m, f) => { keys(m, f); if (wasOver) { m.keys.fill(0); m.keys[5] = 1; } }, (m, t) => {
      consistent(m, L, 'fast seed ' + seed + ' tick ' + t);
      const b = JSON.stringify(board(m, L)); if (prev && b !== prev) landed++; prev = b;
      if (wasOver) { restarts++; wasOver = false; assert.strictEqual(m.v[14], 0, 'lines reset after restart'); assert.ok(board(m, L).every(row => row.every(v => v === 0)), 'board emptied after restart'); }
    }, m => { if (inOver(m) && !wasOver) { overs++; wasOver = true; } });
  }
  assert.ok(landed > 100, 'pieces landed: ' + landed); assert.ok(overs > 5, 'games ended: ' + overs); assert.ok(restarts >= overs - 24, 'restarts: ' + restarts + ' of ' + overs);
});
test('clear_lines equals a plain JS "remove the full rows" on 400 random boards', () => {
  const r = rng(5), L = A.labels, m = atMain(A);
  for (let n = 0; n < 400; n++) {
    const rows = []; for (let y = 0; y < 16; y++) { const mode = r(); rows.push(Array.from({ length: 10 }, () => (mode < .35 ? 1 : mode < .5 ? (r() < .5 ? 1 : 0) : r() < .6 ? 1 : 0))); }
    if (n % 7 === 0) rows[Math.floor(r() * 16)] = new Array(10).fill(1);
    if (n % 11 === 0) for (let y = 0; y < 16; y++) rows[y] = new Array(10).fill(1);
    setBoard(m, L, rows); m.v[14] = 0;
    const kept = rows.filter(row => row.some(v => !v)), full = 16 - kept.length, want = new Array(full).fill(0).map(() => new Array(10).fill(0)).concat(kept);
    call(m, A, 'clear_lines'); assert.deepStrictEqual(board(m, L), want, 'board ' + n); assert.strictEqual(m.v[14], full, 'lines ' + n);
  }
});
test('coll (the collision test) equals a JS oracle on 600 random positions', () => {
  const r = rng(9), L = A.labels, m = atMain(A);
  for (let n = 0; n < 600; n++) {
    const rows = Array.from({ length: 16 }, () => Array.from({ length: 10 }, () => (r() < .3 ? 1 : 0))); setBoard(m, L, rows);
    const cells = Array.from({ length: 4 }, () => [Math.floor(r() * 5) - 2, Math.floor(r() * 5) - 2]); cells.forEach(([dx, dy], k) => { m.mem[L.tmp + 2 * k] = dx & 255; m.mem[L.tmp + 2 * k + 1] = dy & 255; });
    const px = Math.floor(r() * 14) - 2, py = Math.floor(r() * 20) - 2; m.v[8] = px & 255; m.v[9] = py & 255;
    const want = cells.some(([dx, dy]) => { const x = px + dx, y = py + dy; return x < 0 || x > 9 || y < 0 || y > 15 || rows[y][x] === 1; }) ? 1 : 0;
    call(m, A, 'coll'); assert.strictEqual(m.v[15], want, 'case ' + n + ' piece ' + JSON.stringify(cells) + ' at ' + px + ',' + py);
  }
});
test('rotation turns (dx, dy) into (-dy, dx); the square stays put; a blocked rotation changes nothing', () => {
  const L = A.labels;
  function withPiece(id, px, py) { const m = atMain(A, 3); for (let k = 0; k < 8; k++) m.mem[L.cur + k] = m.mem[L.pieces + id * 8 + k]; m.mem[L.pidv] = id; m.v[11] = px; m.v[12] = py; m.v[10] = 0; m.v[13] = 20; return m; }
  function press(m, n) { m.keys[5] = 1; for (let f = 0; f < n; f++) { for (let k = 0; k < 100; k++) m.step(); m.tick60(); } m.keys[5] = 0; }
  for (const id of [0, 2, 3, 4, 5, 6]) {
    const m = withPiece(id, 5, 6), before = pieceCells(m, L); press(m, 3);
    const want = before.map(([x, y]) => { const dx = x - 5, dy = y - 6; return [5 - dy, 6 + dx]; }); assert.deepStrictEqual(pieceCells(m, L).map(c => c.join()).sort(), want.map(c => c.join()).sort(), 'piece ' + id);
  }
  let m = withPiece(1, 5, 6); const sq = pieceCells(m, L).join(); press(m, 3); assert.strictEqual(pieceCells(m, L).join(), sq, 'square rotated');
  // a T piece with a block where its rotation would go: the rotation is refused and nothing changes
  const m2 = withPiece(2, 5, 6); setBoard(m2, L, Array.from({ length: 16 }, (_, y) => Array.from({ length: 10 }, (_, x) => (y === 5 && x === 5 ? 1 : 0)))); const t0 = pieceCells(m2, L).join(); press(m2, 3);
  assert.strictEqual(pieceCells(m2, L).join(), t0, 'a blocked T must not rotate');
});
test('scenarios: one row, a tetris (4 rows) and two split rows are cleared and what was above falls the right distance', () => {
  const L = A.labels; function drop(rowsInit, cells, px, py, want, lines) {
    const m = atMain(A, 4); setBoard(m, L, rowsInit); cells.forEach(([dx, dy], k) => { m.mem[L.cur + 2 * k] = dx & 255; m.mem[L.cur + 2 * k + 1] = dy & 255; }); m.v[11] = px; m.v[12] = py; m.v[13] = 20; m.v[10] = 0; m.v[14] = 0; m.rnd = () => 0;
    for (let f = 0; f < 3000 && m.v[14] < lines && !m.error; f++) { for (let k = 0; k < 100; k++) m.step(); m.tick60(); } assert.ok(!m.error, m.error); assert.strictEqual(m.v[14], lines);
    for (let f = 0; f < 200 && m.pc !== L.main; f++) { for (let k = 0; k < 100 && m.pc !== L.main; k++) m.step(); if (m.pc !== L.main) m.tick60(); } assert.strictEqual(m.pc, L.main); assert.deepStrictEqual(board(m, L).slice(2), want.slice(2), 'board after the clear (rows 2..15)');
    consistent(m, L, 'after clear');
  }
  const E = () => new Array(10).fill(0), full = x => Array.from({ length: 10 }, (_, c) => (c === x ? 0 : 1));
  const empty = Array.from({ length: 16 }, E);
  // 1) one row: horizontal I fills the gap in row 15
  let init = empty.map(r => r.slice()); init[15] = [1, 1, 1, 0, 0, 0, 0, 1, 1, 1]; let want = empty.map(r => r.slice());
  drop(init, [[-1, 0], [0, 0], [1, 0], [2, 0]], 4, 2, want, 1);
  // 2) a tetris: vertical I in column 9 completes rows 12..15; two loose blocks above fall by four rows
  init = empty.map(r => r.slice()); for (let y = 12; y <= 15; y++) init[y] = full(9); init[11] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0]; want = empty.map(r => r.slice()); want[15] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0];
  drop(init, [[0, -1], [0, 0], [0, 1], [0, 2]], 9, 3, want, 4);
  // 3) rows 13 and 15 are completed, row 14 is not: row 14 becomes the new bottom row; the piece's cell above it and the loose block fall onto it, in order
  init = empty.map(r => r.slice()); init[13] = full(0); init[15] = full(0); init[14] = [0, 1, 1, 1, 1, 0, 0, 0, 0, 0]; init[11] = [0, 0, 0, 0, 0, 0, 0, 0, 1, 0];
  want = empty.map(r => r.slice()); want[15] = [1, 1, 1, 1, 1, 0, 0, 0, 0, 0]; want[14] = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]; want[13] = [0, 0, 0, 0, 0, 0, 0, 0, 1, 0];
  drop(init, [[0, -1], [0, 0], [0, 1], [0, 2]], 0, 3, want, 2);
});
test('soft drop falls faster than gravity; left/right stop at the walls', () => {
  const L = A.labels; let m = atMain(A, 8); m.v[12] = 2; const y0 = m.v[12]; m.keys[8] = 1;
  for (let f = 0; f < 40; f++) { for (let k = 0; k < 100; k++) m.step(); m.tick60(); } assert.ok(m.v[12] - y0 >= 8 || m.v[12] < y0, 'soft drop moved the piece ' + (m.v[12] - y0)); // it may already have landed and respawned (y reset to 2)
  m = atMain(A, 8); for (let f = 0; f < 60; f++) { m.keys.fill(0); m.keys[4] = 1; for (let k = 0; k < 100; k++) m.step(); m.tick60(); }
  assert.ok(Math.min(...pieceCells(m, L).map(c => c[0])) === 0, 'left wall reached, not passed');
  m = atMain(A, 8); for (let f = 0; f < 60; f++) { m.keys.fill(0); m.keys[6] = 1; for (let k = 0; k < 100; k++) m.step(); m.tick60(); }
  assert.ok(Math.max(...pieceCells(m, L).map(c => c[0])) === 9, 'right wall reached, not passed');
});
