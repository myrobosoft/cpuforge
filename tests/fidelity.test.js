'use strict';
// The help ("How accurate is it?") promises these. Each simulator is compared with an independent formula.
const test = require('node:test'), assert = require('node:assert');
const A = require('../src/avr.js'), R = require('../src/arm.js');
const bit = (x, i) => (x >> i) & 1;

function avrFlags(line, a, b, c) {
  const as = A.assemble('ldi r16,' + a + '\nldi r17,' + b + '\n' + (c ? 'sec' : 'clc') + '\n' + line + '\nsleep'); const m = new A.Machine(as.flash, {}); m.run(1000);
  return { r: m.mem[16], C: m.flag(0), Z: m.flag(1), N: m.flag(2), V: m.flag(3), S: m.flag(4), H: m.flag(5) };
}
function addRef(a, b, c) { const r = (a + b + c) & 255, a7 = bit(a, 7), b7 = bit(b, 7), r7 = bit(r, 7), a3 = bit(a, 3), b3 = bit(b, 3), r3 = bit(r, 3);
  const V = (a7 & b7 & (1 - r7)) | ((1 - a7) & (1 - b7) & r7); return { r, C: (a7 & b7) | (b7 & (1 - r7)) | ((1 - r7) & a7), N: r7, V, S: r7 ^ V, H: (a3 & b3) | (b3 & (1 - r3)) | ((1 - r3) & a3) }; }
function subRef(a, b, c) { const r = (a - b - c) & 255, a7 = bit(a, 7), b7 = bit(b, 7), r7 = bit(r, 7), a3 = bit(a, 3), b3 = bit(b, 3), r3 = bit(r, 3);
  const V = (a7 & (1 - b7) & (1 - r7)) | ((1 - a7) & b7 & r7); return { r, C: ((1 - a7) & b7) | (b7 & r7) | (r7 & (1 - a7)), N: r7, V, S: r7 ^ V, H: ((1 - a3) & b3) | (b3 & r3) | (r3 & (1 - a3)) }; }

test('AVR add/adc/sub/sbc/cp: result and flags C N V S H equal the datasheet equations on edge values', () => {
  const pick = [0, 1, 2, 7, 8, 15, 16, 31, 63, 64, 100, 126, 127, 128, 129, 200, 240, 254, 255];
  for (const a of pick) for (const b of pick) for (const c of [0, 1]) {
    for (const [mn, ref, wantR] of [['add r16,r17', addRef(a, b, 0)], ['adc r16,r17', addRef(a, b, c)], ['sub r16,r17', subRef(a, b, 0)], ['sbc r16,r17', subRef(a, b, c)], ['cp r16,r17', subRef(a, b, 0), a]]) {
      const g = avrFlags(mn, a, b, c), want = wantR === undefined ? ref.r : wantR, tag = mn + ' a=' + a + ' b=' + b + ' c=' + c;
      assert.strictEqual(g.r, want, tag + ' result');
      for (const k of 'CNVSH') assert.strictEqual(g[k], ref[k], tag + ' flag ' + k);
      if (!mn.startsWith('sbc')) assert.strictEqual(g.Z, +(ref.r === 0), tag + ' flag Z');
    }
  }
});

test('AVR breq/brlo/brlt/brmi/brvs agree with a direct comparison on all 65,536 pairs', () => {
  for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) {
    // ldi and out never touch the flags, so every branch sees the flags of the single cp
    const s = 'ldi r16,' + a + '\nldi r17,' + b + '\nldi r20,0\nldi r21,0\nldi r22,0\nldi r23,0\nldi r24,0\ncp r16,r17\nbreq e\nrjmp x1\ne: ldi r20,1\nx1: brlo l\nrjmp x2\nl: ldi r21,1\nx2: brlt t\nrjmp x3\nt: ldi r22,1\nx3: brmi mi\nrjmp x4\nmi: ldi r23,1\nx4: brvs vs\nrjmp x5\nvs: ldi r24,1\nx5: out PORTB,r20\nout PORTB,r21\nout PORTB,r22\nout PORTB,r23\nout PORTB,r24\nsleep';
    const as = A.assemble(s), m = new A.Machine(as.flash, {}); m.run(1000);
    const sa = a > 127 ? a - 256 : a, sb = b > 127 ? b - 256 : b, d = sa - sb, r = (a - b) & 255;
    assert.deepStrictEqual(m.out.map(o => o.v), [+(a === b), +(a < b), +(sa < sb), +((r & 128) !== 0), +(d < -128 || d > 127)], a + ' ' + b);
  }
});

const TV = [0, 1, 2, 0x7fffffff, 0x80000000, 0x80000001, 0xffffffff, 0xfffffffe, 100, 255, 256, 65535, 0x12345678];
test('ARM: the ten comparison conditions agree with signed and unsigned comparison', () => {
  const C = { eq: (a, b) => a === b, ne: (a, b) => a !== b, hs: (a, b) => a >= b, lo: (a, b) => a < b, hi: (a, b) => a > b, ls: (a, b) => a <= b, ge: (a, b) => (a | 0) >= (b | 0), lt: (a, b) => (a | 0) < (b | 0), gt: (a, b) => (a | 0) > (b | 0), le: (a, b) => (a | 0) <= (b | 0) };
  for (const a of TV) for (const b of TV) for (const k of Object.keys(C)) {
    const as = R.assemble('ldr r1,=' + a + '\nldr r2,=' + b + '\nmov r0,#0\ncmp r1,r2\nmov' + k + ' r0,#1\nswi 1\nswi 0'), m = new R.Machine(as.bytes, {}); m.run(1000);
    assert.strictEqual(m.out[0].v, C[k](a >>> 0, b >>> 0) ? 1 : 0, k + ' ' + a + ' ' + b);
  }
});
test('ARM: adds and subs set N Z C V like the arithmetic says', () => {
  for (const a of TV) for (const b of TV) for (const op of ['adds', 'subs']) {
    const s = 'ldr r1,=' + a + '\nldr r2,=' + b + '\n' + op + ' r0,r1,r2\nmovmi r3,#1\nmoveq r4,#1\nmovcs r5,#1\nmovvs r6,#1\nmov r0,r3\nswi 1\nmov r0,r4\nswi 1\nmov r0,r5\nswi 1\nmov r0,r6\nswi 1\nswi 0';
    const as = R.assemble(s), m = new R.Machine(as.bytes, {}); m.run(1000);
    const X = a >>> 0, Y = b >>> 0; let res, C, V;
    if (op === 'adds') { const t = X + Y; res = t >>> 0; C = t > 0xffffffff ? 1 : 0; V = ((~(X ^ Y) & (X ^ res)) >>> 31) & 1; } else { res = (X - Y) >>> 0; C = X >= Y ? 1 : 0; V = (((X ^ Y) & (X ^ res)) >>> 31) & 1; }
    assert.deepStrictEqual(m.out.map(o => o.v), [res >>> 31, res === 0 ? 1 : 0, C, V], op + ' ' + a + ' ' + b);
  }
});
