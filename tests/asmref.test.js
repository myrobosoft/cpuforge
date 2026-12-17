'use strict';
const test = require('node:test'), assert = require('node:assert');
const Ref = require('../src/asmref.js'), AVR = require('../src/avr.js'), ARM = require('../src/arm.js'), V = require('../src/vm8.js'), M = require('../src/mini.js'), CPU = require('../src/cpu.js');

function runAvr(code, input) { const a = AVR.assemble(code); assert.ok(a.ok, JSON.stringify(a.errors)); const m = new AVR.Machine(a.flash, { input: input || [] }); m.run(200000); assert.ok(!m.error, m.error); assert.ok(m.halted, 'did not reach sleep'); return m.out.map(o => o.v); }
function runArm(code, input) { const a = ARM.assemble(code); assert.ok(a.ok, JSON.stringify(a.errors)); const m = new ARM.Machine(a.bytes, { input: input || [] }); m.run(200000); assert.ok(!m.error, m.error); assert.ok(m.halted, 'did not reach swi 0'); return m.out.map(o => o.v); }

test('every AVR sample assembles, halts and prints what the help promises', () => {
  Ref.SECTIONS.avr.samples.forEach(s => assert.deepStrictEqual(runAvr(s.code, s.input), s.expect.out, s.id));
});
test('every C sample compiles for the AVR, halts and prints what the help promises', () => {
  const Cc = require('../src/cc.js');
  Ref.SECTIONS.cavr.samples.forEach(s => {
    const c = Cc.compile(s.code); assert.ok(c.ok, s.id + JSON.stringify(c.errors));
    assert.deepStrictEqual(runAvr(c.asm, s.input), s.expect.out, s.id);
    const r = Cc.compile(s.code, 'arm'); assert.ok(r.ok, s.id + ' (ARM) ' + JSON.stringify(r.errors)); assert.deepStrictEqual(runArm(r.asm, s.input), s.expect.out, s.id + ' (ARM)');
  });
});
test('every Python sample compiles for both chips, halts and prints what the help promises', () => {
  const Py = require('../src/py.js');
  Ref.SECTIONS.py.samples.forEach(s => {
    const c = Py.compile(s.code, 'avr'); assert.ok(c.ok, s.id + JSON.stringify(c.errors));
    assert.deepStrictEqual(runAvr(c.asm, s.input), s.expect.out, s.id);
    const r = Py.compile(s.code, 'arm'); assert.ok(r.ok, s.id + ' (ARM) ' + JSON.stringify(r.errors)); assert.deepStrictEqual(runArm(r.asm, s.input), s.expect.out, s.id + ' (ARM)');
  });
});
test('every ARM sample assembles, halts and prints what the help promises', () => {
  Ref.SECTIONS.arm.samples.forEach(s => assert.deepStrictEqual(runArm(s.code, s.input), s.expect.out, s.id));
});
test('every VM8 sample assembles and behaves as described', () => {
  Ref.SECTIONS.vm8.samples.forEach(s => {
    const a = V.assemble(s.code); assert.ok(a.ok, s.id + JSON.stringify(a.errors));
    const r = V.gameScreens(a.rom, s.keys, s.frames);
    if (s.expect.pixels) assert.strictEqual(r.frames[r.frames.length - 1].reduce((x, y) => x + y, 0), s.expect.pixels, s.id);
    if (s.expect.dotX) assert.deepStrictEqual(r.frames.slice(0, s.expect.dotX.length).map(f => f.indexOf(1) % 16), s.expect.dotX, s.id);
    if (s.expect.tones) assert.deepStrictEqual(r.tones.slice(0, s.expect.tones.length).map(x => x || 0), s.expect.tones, s.id);
  });
});
test('every Mini sample compiles for Classic-8 and prints what the help promises', () => {
  const cfg = CPU.normalize(CPU.PRESETS.classic8);
  Ref.SECTIONS.mini.samples.forEach(s => {
    const c = M.compile(s.code, CPU.PRESETS.classic8); assert.ok(c.ok, s.id + JSON.stringify(c.errors));
    const asm = CPU.assemble(c.asm, cfg, CPU.buildISA(cfg)), m = new CPU.Machine(cfg, asm, { input: s.input || [] }); m.run(200000);
    assert.deepStrictEqual(m.out.map(o => o.v), s.expect.out, s.id);
  });
});
test('every cheat-sheet line assembles (AVR and ARM)', () => {
  Ref.SECTIONS.avr.cheat.forEach(c => { const first = c[0].split(' / ')[0].replace(/ \/ .*/, ''); const line = first === 'brsh' ? 'brsh end' : first.replace(/^brsh$/, 'brsh end').replace(' loop', ' end').replace(' f', ' end'); const t = /^(brsh|brlo)$/.test(first) ? first + ' end' : line; const a = AVR.assemble(t + '\nend: nop'); assert.ok(a.ok, c[0] + ' -> ' + t + JSON.stringify(a.errors)); });
  Ref.SECTIONS.arm.cheat.forEach(c => { const first = c[0].split(' / ')[0].replace(' loop', ' end').replace(/ f$/, ' end'); const a = ARM.assemble(first + '\nend: nop'); assert.ok(a.ok, c[0] + ' -> ' + first + JSON.stringify(a.errors)); });
});
test('every mnemonic named in the AVR table really assembles', () => {
  const one = ['ldi r16, 1', 'mov r1, r2', 'movw r24, r16', 'lds r16, 0x100', 'sts 0x100, r16', 'ld r16, X', 'ld r16, X+', 'ld r16, -X', 'ld r16, Y+2', 'st Z+3, r16', 'st X+, r16', 'lpm r16, Z', 'lpm r16, Z+', 'in r16, PINB', 'out PORTB, r16', 'push r16', 'pop r16',
    'add r1, r2', 'adc r1, r2', 'sub r1, r2', 'sbc r1, r2', 'subi r16, 1', 'sbci r16, 1', 'inc r1', 'dec r1', 'neg r1', 'mul r1, r2', 'adiw r26, 1', 'sbiw r26, 1', 'clr r1', 'ser r16',
    'and r1, r2', 'or r1, r2', 'eor r1, r2', 'andi r16, 1', 'ori r16, 1', 'sbr r16, 1', 'cbr r16, 1', 'com r1', 'tst r1', 'lsl r1', 'lsr r1', 'rol r1', 'ror r1', 'asr r1', 'swap r1',
    'cp r1, r2', 'cpc r1, r2', 'cpi r16, 1', 'cpse r1, r2', 'sbrc r1, 0', 'sbrs r1, 0', 'rjmp end', 'jmp end', 'rcall end', 'call end', 'ret', 'reti', 'breq end', 'brne end', 'brcs end', 'brlo end', 'brcc end', 'brsh end', 'brlt end', 'brge end', 'brmi end', 'brpl end', 'brvs end', 'brvc end',
    'nop', 'sleep', 'break', 'sec', 'clc', 'sez', 'clz', 'sen', 'cln', 'sev', 'clv', 'ses', 'cls', 'seh', 'clh', 'set', 'clt'];
  one.forEach(l => { const a = AVR.assemble(l + '\nend: nop'); assert.ok(a.ok, l + ' ' + JSON.stringify(a.errors)); });
});
test('every mnemonic named in the ARM table really assembles', () => {
  const one = ['mov r0, #1', 'mvn r0, #1', 'add r0, r1, r2', 'adc r0, r1, r2', 'sub r0, r1, r2', 'sbc r0, r1, r2', 'rsb r0, r1, #0', 'rsc r0, r1, #0', 'and r0, r1, r2', 'orr r0, r1, r2', 'eor r0, r1, r2', 'bic r0, r1, r2', 'cmp r0, r1', 'cmn r0, r1', 'tst r0, r1', 'teq r0, r1', 'mul r0, r1, r2', 'mla r0, r1, r2, r3', 'nop',
    'ldr r0, [r1]', 'ldr r0, [r1, #4]!', 'ldr r0, [r1], #4', 'ldr r0, [r1, r2, lsl #2]', 'ldr r0, =0x12345', 'str r0, [r1]', 'ldrb r0, [r1]', 'strb r0, [r1]', 'push {r4, lr}', 'pop {r4, lr}', 'stmfd sp!, {r0, r1}', 'ldmfd sp!, {r0, r1}', 'b end', 'beq end', 'bl end', 'bx lr', 'swi 1', 'movlt r0, r1', 'adds r0, r0, #1', 'mov r0, r1, lsl r2'];
  one.forEach(l => { const a = ARM.assemble(l + '\nend: nop'); assert.ok(a.ok, l + ' ' + JSON.stringify(a.errors)); });
});
test('AVR call / ret work, also when skipped by cpse (regression: CALL was not decoded)', () => {
  assert.deepStrictEqual(runAvr('ldi r16,5\ncall f\nout PORTB, r16\nsleep\nf: inc r16\nret'), [6]);
  assert.deepStrictEqual(runAvr('ldi r16,5\nldi r17,5\ncpse r16,r17\ncall f\nout PORTB, r16\nsleep\nf: inc r16\nret'), [5]);
});
test('the reference has a reasonable shape: bilingual text everywhere', () => {
  Ref.ORDER.forEach(id => { const s = Ref.SECTIONS[id]; assert.ok(s.intro.en && s.intro.fa, id); assert.ok(s.samples.length >= 3, id);
    s.notes.forEach(n => assert.ok(n.en && n.fa, id)); s.groups.forEach(g => { assert.ok(g.title.en && g.title.fa); g.rows.forEach(r => { assert.strictEqual(r.length, 5); assert.ok(r[1] && r[2], r[0]); }); });
    s.samples.forEach(x => { assert.ok(x.title.en && x.title.fa && x.why.en && x.why.fa && x.code, x.id); }); });
});
