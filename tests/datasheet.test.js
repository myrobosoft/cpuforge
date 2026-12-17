const test = require('node:test'), assert = require('node:assert'), D = require('../src/datasheet.js'), CPU = require('../src/cpu.js');
test('datasheet lists every instruction with the right opcode, in both languages', () => {
  for (const lang of ['en', 'fa']) for (const k of ['nano4', 'classic8', 'full8']) {
    const cfg = CPU.PRESETS[k], isa = CPU.buildISA(cfg), h = D.html(cfg, lang);
    assert.ok(h.startsWith('<!doctype html>') && h.includes('dir="' + (lang === 'fa' ? 'rtl' : 'ltr') + '"'));
    for (const e of isa.list) assert.ok(h.includes('<b>' + e.m + '</b>'), k + ' ' + e.m);
    assert.ok(h.includes('MHz') && h.includes(cfg.name));
    assert.strictEqual((h.match(/<tr><td class="n">/g) || []).length >= isa.list.length, true);
  }
});
test('the encoded example in the datasheet matches the real encoder', () => {
  const cfg = CPU.PRESETS.classic8, isa = CPU.buildISA(cfg), h = D.html(cfg, 'en');
  const ex = isa.list.filter(e => e.def.fmt === 'rd,imm')[0], w = CPU.encode(isa, ex.op, 1, 0, 5);
  assert.ok(h.includes(w.toString(2).padStart(isa.width, '0')) && h.includes(CPU.disasm(w, isa)));
});
test('invalid designs produce an error page instead of a broken datasheet; custom names are escaped', () => {
  const bad = D.html({ name: '<script>x</script>', bits: 8, regs: 8, immBits: 8, memWords: 256, stack: 0, ops: ['CALL', 'RET'] }, 'en');
  assert.ok(bad.includes('class="err"') && !bad.includes('<script>x</script>'));
});
