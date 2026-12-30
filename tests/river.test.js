'use strict';
const test = require('node:test'), assert = require('node:assert'), C = require('../src/chip8.js');
const rom = C.ROMS.find(r => r.id === 'river');
const addr = n => rom.asm.labels[n] !== undefined ? rom.asm.labels[n] : rom.asm.labels[n.toLowerCase()];
function boot() { const m = new C.Machine(rom.rom); m.seed = 12345; return m; }
// run until the next pass through a label
function runTo(m, a, max) { for (let i = 0; i < (max || 100000); i++) { m.step(); if (i % 3 === 0) m.tick60(); assert.ok(!m.error, m.error); if (m.pc === a) return true; } return false; }
// a simple pilot: stay on the water; line up with a boat (or raft) and fire; a boat that cannot be lined up with is passed by
function pilot(m, shoot) {
  const rows = addr('rows'), near = [8, 9, 10, 11, 12, 13, 14, 15].map(r => m.mem[rows + r]);
  const lo = Math.max.apply(null, near) + 8, hi = Math.min.apply(null, near) + 31, boatX = m.v[12];
  let want = Math.round((lo + hi) / 2);
  if (m.v[14] !== 2 && m.v[13] < 28) {
    const x = m.v[11];
    if (m.v[13] >= 20 && Math.abs(x - boatX) >= 5) want = x < boatX ? Math.min(want, boatX - 5) : Math.max(want, boatX + 5);   // too late to turn in
    else if (boatX >= lo && boatX <= hi) want = boatX;
    else if (Math.abs(want - boatX) < 5) want = boatX < want ? boatX + 5 : boatX - 5;
  }
  want = Math.max(lo, Math.min(hi, want));
  m.keys[4] = m.v[11] > want + 1 ? 1 : 0; m.keys[6] = m.v[11] < want - 1 ? 1 : 0; m.keys[5] = shoot ? 1 : 0;
}

test('river patrol: assembles, and both shores are on screen with the fuel gauge full', () => {
  assert.ok(rom.asm.ok, JSON.stringify(rom.asm.errors));
  const m = boot(); assert.ok(runTo(m, addr('main')));
  for (let y = 0; y < 32; y++) { assert.strictEqual(m.disp[y * 64 + 10], 1, 'left shore ' + y); assert.strictEqual(m.disp[y * 64 + 46], 1, 'right shore ' + y); }
  assert.strictEqual(m.v[9], 30); assert.ok(m.disp[2 * 64 + 62] && m.disp[31 * 64 + 62]);
});

test('river patrol: the picture always matches the river table, and a careful pilot scores and survives', () => {
  const m = boot(); runTo(m, addr('main'));
  let ticks = 0; const over = addr('over');
  for (; ticks < 1500; ticks++) {
    pilot(m, true);
    let died = false;
    for (let i = 0; i < 100000; i++) { m.step(); if (i % 3 === 0) m.tick60(); assert.ok(!m.error, m.error); if (m.pc === over) { died = true; break; } if (m.pc === addr('main')) break; }
    if (died) break;
    assert.ok(m.stack.length === 0, 'no stack growth');
    for (let r = 0; r < 12; r++) { const L = m.mem[addr('rows') + r]; assert.ok(L >= 4 && L <= 16, 'shore in range'); assert.strictEqual(m.disp[r * 2 * 64 + L], 1, 'row ' + r + ' drawn at ' + L); }
  }
  assert.ok(ticks > 400, 'survived ' + ticks + ' ticks'); assert.ok(m.v[5] > 0, 'score ' + m.v[5]);
});

test('river patrol: flying into the shore ends the game, and 5 starts a new one', () => {
  const m = boot(); runTo(m, addr('main')); m.keys[4] = 1;
  assert.ok(runTo(m, addr('over')), 'crashed');
  m.keys[4] = 0; m.keys[5] = 0; assert.ok(runTo(m, addr('again')));
  m.keys[5] = 1; assert.ok(runTo(m, addr('main')), 'restarted'); assert.strictEqual(m.v[9], 30);
});
