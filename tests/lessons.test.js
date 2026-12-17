'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Mi = require('../src/missions.js');
const LD = require('../src/lessons_data.js');
const all = Mi.LOGIC.concat(Mi.CPU);

test('every mission has a complete bilingual lesson', () => {
  for (const m of all) {
    const l = LD.LESSONS[m.id];
    assert.ok(l, 'lesson ' + m.id);
    for (const lang of ['en', 'fa']) {
      assert.ok(l.t[lang] && l.key[lang] && l.q.q[lang] && l.q.why[lang], m.id + ' ' + lang);
      assert.ok(l.p[lang].length >= 2 && l.p[lang].every(Boolean), m.id + ' paragraphs ' + lang);
      assert.ok(l.q.o[lang].length >= 2 && l.q.o[lang].every(Boolean));
    }
    assert.strictEqual(l.q.o.en.length, l.q.o.fa.length, m.id);
    assert.ok(Number.isInteger(l.q.a) && l.q.a >= 0 && l.q.a < l.q.o.en.length, m.id + ' answer idx');
  }
});
test('CPU traces run to HLT', () => {
  for (const m of Mi.CPU) {
    const r = LD.traceRows(m, 1000);
    assert.ok(r && r.rows.length > 0 && r.halted, m.id);
  }
});

// ---- deep-dive layer: every lesson must have it, complete and bilingual ----
const bil = (o, what) => { for (const lang of ['en', 'fa']) assert.ok(o && o[lang] && (Array.isArray(o[lang]) ? o[lang].length && o[lang].every((x) => typeof x === 'string' && x.length > 20) : String(o[lang]).length > 5), what + ' ' + lang); };
test('every lesson has a complete bilingual deep dive', () => {
  for (const m of all) {
    const d = LD.DEEP[m.id]; assert.ok(d, 'deep ' + m.id);
    bil(d.why, m.id + ' why'); assert.ok(d.why.en.length >= 2 && d.why.en.length === d.why.fa.length, m.id + ' why len');
    bil(d.worked.t, m.id + ' worked title'); bil(d.worked.steps, m.id + ' worked');
    assert.ok(d.worked.steps.en.length >= 4 && d.worked.steps.en.length === d.worked.steps.fa.length, m.id + ' steps');
    bil(d.mistakes, m.id + ' mistakes'); assert.ok(d.mistakes.en.length >= 3 && d.mistakes.en.length === d.mistakes.fa.length, m.id + ' mistakes len');
    bil(d.further, m.id + ' further'); assert.ok(d.further.en.length >= 2 && d.further.en.length === d.further.fa.length, m.id + ' further len');
    bil(d.try, m.id + ' try');
    assert.ok(d.quiz.length >= 2, m.id + ' quiz count');
    for (const q of d.quiz) {
      bil(q.q, m.id + ' q'); bil(q.why, m.id + ' q why');
      assert.strictEqual(q.o.en.length, q.o.fa.length); assert.ok(q.o.en.length >= 2);
      assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < q.o.en.length, m.id + ' answer idx');
    }
  }
  assert.deepStrictEqual(Object.keys(LD.DEEP).filter((k) => !all.some((m) => m.id === k)), [], 'no deep entry without a mission');
});
