'use strict';
// The painter's generators are checked by RUNNING their output on the real CHIP-8 and VM8 and comparing pixels.
const test = require('node:test'), assert = require('node:assert'), S = require('../src/spriteed.js'), C = require('../src/chip8.js'), V = require('../src/vm8.js');
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

test('sprite text round trip (DB lines <-> rows), incl. bin/dec/hex and 15-row limit', () => {
  const rows = [0x18, 0x3C, 0x7E, 0xFF, 0xFF, 0x7E, 0x3C, 0x18, 0x81, 0x42];
  const txt = S.spriteToDB('my ship!', rows);
  assert.match(txt, /^myship:/); assert.strictEqual(txt.split('\n').length, 3); // 10 rows = 2 DB lines of <= 8
  const back = S.parseSprites(txt); assert.strictEqual(back.length, 1); assert.deepStrictEqual(back[0].rows, rows);
  const mixed = S.parseSprites('a:\n  DB 0b1010, 5, 0xFF ; note\nb:\n  LD V0, 1\nc:\n  DB 0x1, 300\nd:\n  DB ' + new Array(16).fill('1').join(','));
  assert.deepStrictEqual(mixed.map(x => x.name), ['a']);            // b has no data, c has a bad byte, d has 16 rows
  assert.deepStrictEqual(mixed[0].rows, [10, 5, 255]);
  assert.strictEqual(S.spriteToDB('x', new Array(40).fill(1)).split('\n').length, 1 + 2); // capped at 15 rows -> 2 DB lines
});
test('a generated sprite assembles and draws exactly its pixels', () => {
  const r = rng(3);
  for (let n = 0; n < 40; n++) {
    const h = 1 + Math.floor(r() * 15), rows = Array.from({ length: h }, () => Math.floor(r() * 256));
    const src = ['  LD I, spr', '  LD V0, 10', '  LD V1, 4', '  DRW V0, V1, ' + h, 'end:', '  JP end', S.spriteToDB('spr', rows)].join('\n');
    const a = C.assemble(src); assert.ok(a.ok, JSON.stringify(a.errors)); const m = new C.Machine(a.rom); m.frame(20);
    for (let y = 0; y < h; y++) for (let c = 0; c < 8; c++) assert.strictEqual(m.disp[(4 + y) * 64 + 10 + c], (rows[y] >> (7 - c)) & 1, 'row ' + y + ' col ' + c);
  }
});
test('transforms: flips, invert and wrapping shifts are exact', () => {
  const rows = [0b10000001, 0b11000000, 0b00000011];
  assert.deepStrictEqual(S.flipH(rows), [0b10000001, 0b00000011, 0b11000000]);
  assert.deepStrictEqual(S.flipV(rows), [0b00000011, 0b11000000, 0b10000001]);
  assert.deepStrictEqual(S.invert(rows), [0b01111110, 0b00111111, 0b11111100]);
  assert.deepStrictEqual(S.shiftX([0b10000001], 1), [0b11000000]);       // right: bit0 wraps to bit7
  assert.deepStrictEqual(S.shiftX([0b10000001], -1), [0b00000011]);
  assert.deepStrictEqual(S.shiftY(rows, 1), [rows[2], rows[0], rows[1]]); // down by one, wrapping
  for (const k of [0, 8, 16, -8]) assert.deepStrictEqual(S.shiftX(rows, k), rows);
  assert.deepStrictEqual(S.bitsToRows(S.rowsToBits(rows)), rows);
});
test('screenToChip8: random and extreme 64x32 pictures run to exactly the same screen', () => {
  const r = rng(11), cases = [];
  cases.push(new Uint8Array(64 * 32));                                                         // empty
  cases.push(new Uint8Array(64 * 32).fill(1));                                                 // full
  const corners = new Uint8Array(64 * 32); [0, 63, 31 * 64, 31 * 64 + 63, 15 * 64 + 8, 14 * 64 + 7, 29 * 64 + 56, 30 * 64 + 56].forEach(i => corners[i] = 1); cases.push(corners);
  for (let d of [0.02, 0.1, 0.5, 0.9]) { const p = new Uint8Array(64 * 32); for (let i = 0; i < p.length; i++) p[i] = r() < d ? 1 : 0; cases.push(p); }
  for (const px of cases) {
    const g = S.screenToChip8(px), a = C.assemble(g.src); assert.ok(a.ok, JSON.stringify(a.errors));
    const m = new C.Machine(a.rom); for (let i = 0; i < 3; i++) m.frame(60);
    assert.ok(!m.error, m.error);
    for (let i = 0; i < px.length; i++) if (m.disp[i] !== px[i]) assert.fail('pixel ' + i + ' differs (' + (i % 64) + ',' + Math.floor(i / 64) + ')');
    assert.ok(g.dataBytes <= 256 && a.rom.length < 3000);
  }
});
test('pictureToVM8: output plots exactly the painted pixels; over-budget pictures are reported, not truncated', () => {
  const r = rng(5);
  for (let n = 0; n < 25; n++) {
    const px = new Uint8Array(256), k = Math.floor(r() * 40); for (let j = 0; j < k; j++) px[Math.floor(r() * 256)] = 1;
    const g = S.pictureToVM8(px); assert.ok(g.fits, g.bytes + ' bytes for ' + g.pixels + ' pixels');
    const a = V.assemble(g.src); assert.ok(a.ok || !a.errors.length, JSON.stringify(a.errors)); assert.ok(a.rom.length <= V.ROM_MAX);
    assert.strictEqual(a.rom.length, g.bytes);
    const fr = V.decode(V.runRef(a.rom, [0], 1, 100000).out); assert.strictEqual(fr.length, 1);
    for (let i = 0; i < 256; i++) assert.strictEqual(fr[0][i], px[i], 'pixel ' + i);
  }
  const big = new Uint8Array(256).fill(1), g = S.pictureToVM8(big);
  assert.ok(!g.fits && g.bytes > S.VM8_ROM && g.maxPixels > 20 && g.maxPixels < 60);
  assert.ok(S.pictureToVM8(new Uint8Array(256)).fits);
});
