'use strict';
const test = require('node:test'), assert = require('node:assert'), B = require('../src/bench.js'), S = require('../src/synth.js'), L = require('../src/logic.js');
test('parser: sets, expects, clk, comments, errors with lines', () => {
  const p = B.parse('A=1 B=0 ; set\nexpect S=1\n? C=0\nclk 3\n'); assert.ok(p.ok); assert.strictEqual(p.expects, 2); assert.deepStrictEqual(p.ops.map(o => o.k), ['set', 'expect', 'expect', 'clk']);
  const e = B.parse('A=2\nfoo\nclk 0\n'); assert.ok(!e.ok); assert.deepStrictEqual(e.errors.map(x => x.line), [1, 2, 3]);
});
test('run on a half adder: passes, fails with got/want, name errors', () => {
  const c = B.prepare('BH1').ref;
  const ok = B.run(c, B.parse('A=1 B=1\nexpect S=0 C=1\nA=0 B=1\nexpect S=1 C=0')); assert.ok(ok.ok); assert.strictEqual(ok.failed, 0); assert.strictEqual(ok.passed, 2);
  const bad = B.run(c, B.parse('A=1 B=1\nexpect S=1')); assert.strictEqual(bad.failed, 1); assert.deepStrictEqual(bad.checks[0].got, { S: 0 });
  assert.strictEqual(B.run(c, B.parse('Q=1')).errors[0].code, 'noinput'); assert.strictEqual(B.run(c, B.parse('expect Zed=1')).errors[0].code, 'nonode'); assert.strictEqual(B.run(c, B.parse('clk')).errors[0].code, 'noclk');
});
test('every bug-hunt mission: mutants exist, an exhaustive bench kills all, a lazy bench does not', () => {
  for (const m of B.MISSIONS) {
    const P = B.prepare(m.id); assert.ok(P.mutants.length >= 4, m.id + ' has mutants'); assert.ok(P.par >= 2);
    if (!P.io.clk) {
      const gen = B.generate(P.ref), r = B.judge(m.id, gen); assert.ok(r.ok, m.id); assert.strictEqual(r.killed, r.total); assert.deepStrictEqual(r.stars.slice(0, 1), [true]);
      const lazy = B.judge(m.id, gen.split('\n').slice(0, 2).join('\n')); assert.ok(lazy.ok && lazy.survivors.length > 0 && !lazy.stars[0], m.id + ' lazy bench must miss mutants');
      assert.ok(B.hint(m.id, lazy.survivors).set);
      const par = B.judge(m.id, minimalScript(P)); assert.ok(par.stars[2], m.id + ' par script earns the compact star');
    }
  }
});
function minimalScript(P) {   // greedy kill set rebuilt here independently: take vectors until all mutants die
  const n = P.io.ins.length, lines = []; let left = P.mutants.map((_, i) => i);
  const row = (c, v) => { const ch = {}; P.io.ins.forEach((nm, i) => ch[nm] = (v >> (n - 1 - i)) & 1); const s = new L.Sim(c); s.update(ch); return P.io.outs.map(o => s.get(o)).join(''); };
  while (left.length) { let best = -1, bc = 0; for (let v = 0; v < (1 << n); v++) { const c = left.filter(i => row(P.mutants[i].circuit, v) !== row(P.ref, v)).length; if (c > bc) { bc = c; best = v; } } left = left.filter(i => row(P.mutants[i].circuit, best) === row(P.ref, best)); const ch = P.io.ins.map((nm, i) => nm + '=' + ((best >> (n - 1 - i)) & 1)).join(' '), want = P.io.outs.map((o) => { const s = new L.Sim(P.ref); const cc = {}; P.io.ins.forEach((nm, i) => cc[nm] = (best >> (n - 1 - i)) & 1); s.update(cc); return o + '=' + s.get(o); }).join(' '); lines.push(ch + '\nexpect ' + want); }
  return lines.join('\n');
}
test('sequential mission BH4 needs the clock; hint gives a sequence; wrong reference expectation is reported', () => {
  const noClk = B.judge('BH4', 'X=1\nexpect Z=0'); assert.ok(noClk.ok && noClk.survivors.length > 0 && !noClk.stars[0]);   // passes the reference but never clocks, so bugs survive
  assert.strictEqual(B.judge('BH4', 'X=1 clk').stage, 'parse');
  const script = ['X=1', 'clk', 'X=0', 'clk', 'X=1', 'clk', 'expect Z=1 Q1=1 Q0=1', 'X=0', 'clk', 'expect Z=0'].join('\n');
  const r = B.judge('BH4', script); assert.ok(r.ok, JSON.stringify(r)); assert.ok(r.killed > 0);
  const wrong = B.judge('BH4', 'X=1\nclk\nexpect Z=1'); assert.strictEqual(wrong.stage, 'ref'); assert.strictEqual(wrong.failed.line, 3);
  if (r.survivors.length) assert.ok(B.hint('BH4', r.survivors).seq);
  const rich = ['X=0', 'clk', 'expect Z=0 Q1=0 Q0=0', 'X=1', 'clk', 'expect Z=0 Q1=0 Q0=1', 'X=1', 'clk', 'expect Z=0 Q1=0 Q0=1', 'X=0', 'clk', 'expect Z=0 Q1=1 Q0=0', 'X=0', 'clk', 'expect Z=0 Q1=0 Q0=0', 'X=1', 'clk', 'X=0', 'clk', 'X=1', 'clk', 'expect Z=1 Q1=1 Q0=1', 'X=1', 'clk', 'expect Z=0 Q1=0 Q0=1', 'X=0', 'clk', 'X=1', 'clk', 'expect Z=1', 'X=0', 'clk', 'expect Z=0 Q1=1 Q0=0'].join('\n');
  const rr = B.judge('BH4', rich); assert.ok(rr.ok && rr.survivors.length === 0, JSON.stringify(rr));
});
test('generate() refuses sequential circuits and covers all rows', () => {
  assert.strictEqual(B.generate(B.prepare('BH4').ref), null);
  assert.strictEqual(B.generate(B.prepare('BH2').ref).split('\n').filter(l => /expect/.test(l)).length, 8);
});
