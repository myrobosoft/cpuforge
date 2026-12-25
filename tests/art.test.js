'use strict';
const test = require('node:test'), assert = require('node:assert');
const Art = require('../src/art.js'), Plc = require('../src/plc.js');

test('every PLC output label gets a sensible machine part, and "on" is visible', () => {
  const kinds = {};
  Plc.TASKS.forEach((t) => t.io.out.forEach((l) => { kinds[l] = Art.deviceKind(l); assert.notStrictEqual(Art.device(l, true), Art.device(l, false), l + ' looks the same on and off'); }));
  assert.equal(kinds['Q0 Motor'], 'motor'); assert.equal(kinds['Q1 Alarm'], 'beacon'); assert.equal(kinds['Q0 Red'], 'lamp');
});

test('the chip shows the port value on eight LEDs', () => {
  const s = Art.chip({ arch: 'avr', inName: 'PINB', outName: 'PORTB', inV: 5, outV: 0xA1 });
  assert.equal((s.match(/data-led="1"/g) || []).length, 3); assert.equal((s.match(/data-led="/g) || []).length, 8);
  assert.ok(s.includes('PORTB = 161') && s.includes('PINB = 5'));
  assert.ok(Art.chip({ arch: 'arm', inName: 'IN', outName: 'OUT', inV: null, outV: null }).includes('OUT = —'));
});

test('the motherboard draws the chosen parts and escapes text', () => {
  const s = Art.board({ sel: { mem: 'dram', display: 'epaper', speaker: 'piezo', psu: 'usb', clock: 50 }, names: { display: '<x>' }, ok: true });
  for (const part of ['mem:dram', 'display:epaper', 'speaker:piezo', 'psu:usb']) assert.ok(s.includes('data-art-part="' + part + '"'), part);
  assert.ok(s.includes('&lt;x&gt;') && !s.includes('<x>') && s.includes('PASS'));
});
