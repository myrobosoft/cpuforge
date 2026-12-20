const test = require('node:test'), assert = require('node:assert'), P = require('../src/plc.js');
const run = (src, tl) => { const a = P.assemble(src); assert.ok(a.ok, JSON.stringify(a.errors)); return P.runTimeline(a, tl); };
test('seal-in rung latches and STOP wins', () => {
  const o = run('Q0 = (I0 | Q0) & !I1', [0, 1, 0, 0, 2, 0, 3]);
  assert.deepStrictEqual(o, [0, 1, 1, 1, 0, 0, 0]);
});
test('errors: bad syntax, unknown bit, writing an input, double coil, undefined timer, mixing', () => {
  const e = (s) => { const a = P.assemble(s); assert.ok(!a.ok, s); return a.errors[0].en; };
  e('Q0 = I0 &'); e('Q0 = X5'); e('Q99 = I0'); assert.match(e('I0 = Q0'), /input/);
  assert.match(e('Q0 = I0\nQ0 = I1'), /double coil/); assert.match(e('Q0 = T3'), /no TON/);
  assert.match(e('Q0 = I0\nSET Q0 = I1'), /mix|SET\/RST|plain/); e('hello world'); e('TON T9, 5 = I0');
});
test('TON: done exactly at preset scans and resets when input drops', () => {
  const o = run('TON T0, 3 = I0\nQ0 = T0', [1, 1, 1, 1, 0, 1, 1, 1]);
  assert.deepStrictEqual(o, [0, 0, 1, 1, 0, 0, 0, 1]);
});
test('CTU counts rising edges only, with RESET', () => {
  const o = run('CTU C0, 3 = I0 RESET I1\nQ0 = C0', [1, 1, 0, 1, 0, 1, 0, 2, 0, 1]);
  assert.deepStrictEqual(o, [0, 0, 0, 0, 0, 1, 1, 0, 0, 0]);
});
test('rising edge contact fires for one scan; SET/RST latch', () => {
  const o = run('Q0 = ^I0\nSET Q1 = I0\nRST Q1 = I1', [0, 1, 1, 1, 0, 2]);
  assert.deepStrictEqual(o, [0, 3, 2, 2, 2, 0]);
});
test('snapshot/restore replays identically', () => {
  const a = P.assemble('TON T0, 4 = I0\nQ0 = T0'), m = new P.Machine(a); m.scan(1); m.scan(1); const s = m.snapshot(); m.scan(1); m.scan(1); const x = m.outMask(); m.restore(s); m.scan(1); m.scan(1); assert.strictEqual(m.outMask(), x);
});
test('every reference solution earns three stars, scan counts are meaningful', () => {
  for (const t of P.TASKS.filter(x => !x.stOnly)) { const r = P.judge(t, t.ref); assert.ok(r.ok && r.robust, t.id + JSON.stringify(r.tests.filter(x => x.verdict !== 'AC'))); assert.deepStrictEqual(r.stars, [true, true, true]); assert.ok(t.tests.length >= 2 || t.plant.length >= 2); }
});
const TK = (id) => P.TASKS.find((x) => x.id === id); // the list now has side missions in between: look tasks up by id
test('wrong programs fail: no seal-in, no interlock, traffic light too fast, counter without reset', () => {
  assert.ok(!P.judge(TK('P1'), 'Q0 = I0 & !I1').ok);
  assert.ok(!P.judge(TK('P2'), 'Q0 = (I0 | Q0) & !I2\nQ1 = (I1 | Q1) & !I2').ok);
  const fast = TK('P3').ref.replace('T0, 30', 'T0, 15'); assert.ok(!P.judge(TK('P3'), fast).ok);
  assert.ok(!P.judge(TK('P4'), 'CTU C0, 5 = I0\nQ0 = C0').ok);
  assert.ok(!P.judge(TK('P5'), 'Q0 = (!I0 | Q0) & !I1').ok);
});
test('timer off by one scan is tolerated; a robust-only difference loses the robust star', () => {
  const t = TK('P3'), off = t.ref.replace('T0, 30', 'T0, 31'); const r = P.judge(t, off); assert.ok(r.ok, JSON.stringify(r.tests));
  const alt = 'Q0 = (I0 | Q0) & !I1'; const r2 = P.judge(TK('P1'), alt); assert.ok(r2.ok && r2.robust);
});
test('a verbose but correct program loses the compact star', () => {
  const v = 'M0 = I0\nM1 = I1\nM2 = M0 | Q0\nM3 = !M1\nQ0 = M2 & M3\n'; const r = P.judge(TK('P1'), v); assert.ok(r.ok); assert.deepStrictEqual(r.stars, [true, true, false]);
});
test('plant missions: reference passes closed-loop scenarios; naive programs fail with a reason', () => {
  const tank = P.TASKS.find(t => t.id === 'P6'), lift = P.TASKS.find(t => t.id === 'P7');
  for (const t of [tank, lift]) { const r = P.judge(t, t.ref); assert.deepStrictEqual(r.stars, [true, true, true], JSON.stringify(r.tests)); }
  let r = P.judge(tank, 'Q0 = !I0 | (Q0 & !I1)'); assert.ok(r.ok && !r.robust, 'no leak handling: scenario 1 ok, 2 fails'); assert.ok(r.tests[1].msg);
  r = P.judge(tank, 'Q0 = 0'); assert.ok(!r.ok && /dry/.test(r.tests[0].msg));
  r = P.judge(tank, 'Q0 = 1'); assert.ok(!r.ok && /overflow/.test(r.tests[0].msg));
  r = P.judge(lift, 'Q0 = I3 | I4 | I5\nQ1 = I3'); assert.ok(!r.ok);
  r = P.judge(lift, 'Q0 = 1\nQ1 = 1'); assert.match(r.tests[0].msg, /short circuit/);
  r = P.judge(lift, 'Q0 = 1'); assert.match(r.tests[0].msg, /shaft/);
});

// ---- Structured Text ----
test('ST references earn three stars on every mission (ladder and ST run on the same machine)', () => {
  for (const t of P.TASKS) { const r = P.judge(t, t.stRef, 'st'); assert.strictEqual(r.stage, 'run', t.id); assert.deepStrictEqual(r.stars, [true, true, true], t.id); assert.strictEqual(r.lang, 'st'); }
});
test('ST and ladder references produce identical outputs on random input timelines', () => {
  let seed = 12345; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed >>> 8; };
  for (const t of P.TASKS.filter(x => !x.plant)) {
    const a = P.assemble(t.ref), b = P.assembleST(t.stRef), n = t.io.inn.length;
    for (let k = 0; k < 20; k++) {
      const tl = []; let m = 0; for (let i = 0; i < 400; i++) { if (rnd() % 7 === 0) m = rnd() & ((1 << n) - 1); tl.push(m); }
      assert.deepStrictEqual(P.runTimeline(b, tl), P.runTimeline(a, tl), t.id + ' run ' + k);
    }
  }
});
test('ST semantics: a variable keeps its value until assigned again; RISE, XOR, ELSIF/ELSE', () => {
  const run = (src, tl) => P.runTimeline(P.assembleST(src), tl);
  assert.deepStrictEqual(run('IF I0 THEN Q0 := TRUE; END_IF;', [0, 1, 0, 0]), [0, 1, 1, 1]);                       // sticks, like SET
  assert.deepStrictEqual(run('IF I0 THEN Q0 := TRUE; ELSE Q0 := FALSE; END_IF;', [0, 1, 0, 1]), [0, 1, 0, 1]);     // a coil
  assert.deepStrictEqual(run('Q0 := I0 XOR I1;', [0, 1, 2, 3]), [0, 1, 1, 0]);
  assert.deepStrictEqual(run('IF RISE(I0) THEN Q0 := NOT Q0; END_IF;', [1, 1, 0, 1, 1, 0, 1]), [1, 1, 1, 0, 0, 0, 1]);
  assert.deepStrictEqual(run('IF I0 THEN Q0 := 1; ELSIF I1 THEN Q1 := 1; ELSE Q2 := 1; END_IF;', [0, 2, 1]), [4, 6, 7]);
  assert.deepStrictEqual(run('(* comment *) Q0 := I0 & I1; // tail', [3, 1]), [1, 0]);
});
test('ST errors are specific and carry line numbers', () => {
  const e = (src) => P.assembleST(src).errors.map(x => x.line + ':' + x.en).join(' | ');
  assert.match(e('Q0 := I0;\nI1 := TRUE;'), /^2:I1 is an input/);
  assert.match(e('IF I0 THEN Q0 := 1;'), /expected END_IF/);
  assert.match(e('M0 := T0;'), /no TON call defines it/);
  assert.match(e('TON(T0, 5, I0);\nTON(T0, 6, I0);'), /already defined on line 1/);
  assert.match(e('IF I0 THEN TON(T0, 3, I0); END_IF;'), /top level/);
  assert.match(e('T0 := TRUE;'), /read-only/);
  assert.match(e('Q16 := 1;'), /does not exist/);
  assert.match(e('Q0 = I0;'), /assignment is :=/);
  assert.match(e('Q0 := I0 $ I1;'), /unexpected character "\$"/);
  assert.match(e('Q0 := I0 AND;'), /unexpected ";"/);
});
test('ST on the plant missions: sticky output without a release is caught by the plant', () => {
  const tank = P.TASKS.find(t => t.id === 'P6');
  const sticky = 'IF NOT I0 THEN Q0 := TRUE; END_IF;\nIF I1 THEN Q0 := FALSE; END_IF;\n';   // no leak handling
  const r = P.judge(tank, sticky, 'st'); assert.strictEqual(r.stage, 'run'); assert.strictEqual(r.stars[1], false);
});
test('ST: an IF line counts as executed only when one of its branches runs', () => {
  const m = new P.Machine(P.assembleST('IF I0 THEN Q0 := TRUE; END_IF;\nQ1 := I1;'));
  m.scan(0); assert.deepStrictEqual(m.exec, [2]); m.scan(1); assert.deepStrictEqual(m.exec, [1, 1, 2]);
});

test('ST integers: arithmetic, comparisons, N registers, analog inputs and outputs with clamping', () => {
  const run = (src, ai) => { const m = new P.Machine(P.assembleST(src)); const out = []; ai.forEach(a => { m.scan(0, a); out.push([m.N[0], m.AQ[0], m.outMask()]); }); return out; };
  assert.deepStrictEqual(run('N0 := N0 + AI0 * 2 - 1;', [[3], [3]]).map(x => x[0]), [5, 10]);
  assert.deepStrictEqual(run('AQ0 := AI0 * 30;', [[1], [5], [-1]]).map(x => x[1]), [30, 100, 0]);                        // clamped to 0..100
  assert.deepStrictEqual(run('Q0 := AI0 > 10 AND AI0 <> 20;', [[5], [15], [20]]).map(x => x[2]), [0, 1, 0]);
  assert.deepStrictEqual(run('N0 := 7 / 2;\nN1 := 7 MOD 4;\nQ0 := N0 = 3 AND N1 = 3;', [[0]]).map(x => x[2]), [1]);
  assert.deepStrictEqual(run('N0 := 5 / 0;', [[0]]).map(x => x[0]), [0]);                                             // never crashes
  assert.deepStrictEqual(run('N0 := -4 + 1;', [[0]]).map(x => x[0]), [-3]);
  assert.match(P.assembleST('AI0 := 1;').errors[0].en, /input/); assert.match(P.assembleST('N16 := 1;').errors[0].en, /does not exist/);
});
test('P8 analog level control: the proportional reference passes, on/off valves fail the tight hidden band', () => {
  const t = P.TASKS.find(x => x.id === 'P8'), r = P.judge(t, t.stRef, 'st');
  assert.deepStrictEqual(r.stars, [true, true, true]);
  for (const bang of ['IF AI0 < 49 THEN AQ0 := 100; ELSE AQ0 := 0; END_IF;', 'IF AI0 < 45 THEN AQ0 := 100; ELSIF AI0 > 55 THEN AQ0 := 0; END_IF;']) {
    const b = P.judge(t, bang, 'st'); assert.strictEqual(b.tests[0].verdict, 'AC'); assert.strictEqual(b.tests[1].verdict, 'WA'); assert.match(b.tests[1].msg, /band 50 ± 3/);
  }
  assert.match(P.judge(t, 'AQ0 := 25;', 'st').tests[0].msg, /ran dry|overflowed|band/);
  assert.match(P.judge(t, 'N0 := 1', 'ld').errors[0].en, /Structured Text/);        // ladder cannot do analog
});

test('PLC side missions: references match independent oracles and wrong programs fail', () => {
  const seg = (l) => { const o = []; l.forEach((x) => { for (let i = 0; i < x[1]; i++) o.push(x[0]); }); return o; };
  const out = (t, tl) => P.runTimeline(P.assemble(t.ref), tl);
  const side = P.TASKS.filter((t) => t.optional); assert.deepStrictEqual(side.map((t) => t.id), ['P1b', 'P2b', 'P3b', 'P4b']);
  for (const t of side) assert.ok(P.TASKS.some((x) => x.id === t.after && !x.optional), t.id + ' branches from a main mission');
  // two-hand: on only while both buttons are held and no e-stop
  let tl = seg([[0, 3], [1, 2], [3, 3], [1, 1], [3, 2], [0, 2], [2, 2], [3, 2], [7, 2], [3, 1], [0, 2]]);
  assert.deepStrictEqual(out(TK('P1b'), tl), tl.map((m) => ((m & 1) && (m & 2) && !(m & 4)) ? 1 : 0));
  // toggle: one flip per press, however long the press lasts
  tl = seg([[0, 2], [1, 10], [0, 3], [1, 1], [0, 3], [1, 5], [0, 2], [1, 1], [0, 2]]);
  let q = 0, prev = 0; assert.deepStrictEqual(out(TK('P2b'), tl), tl.map((m) => { if (m && !prev) q ^= 1; prev = m; return q; }));
  // flasher: from the second phase on, 10 scans lit / 10 scans dark; off at once when disabled
  const fl = out(TK('P3b'), seg([[1, 100]])); const runs = []; let c = 1; for (let i = 1; i < fl.length; i++) { if (fl[i] === fl[i - 1]) c++; else { runs.push(c); c = 1; } }
  assert.deepStrictEqual(runs.slice(1, 5), [10, 10, 10, 10]);
  assert.strictEqual(out(TK('P3b'), seg([[1, 30], [0, 3]])).slice(-3).join(''), '000');
  // stairwell light: off 30 scans after the LAST press; a later press restarts the time; cancel is immediate
  tl = seg([[0, 3], [1, 2], [0, 20], [1, 1], [0, 60]]); let o = out(TK('P4b'), tl); const last = 3 + 2 + 20, off = o.indexOf(0, last);
  assert.ok(o[last + 28] === 1 && Math.abs(off - (last + 1 + 30)) <= 1, 'timeout ' + off);
  o = out(TK('P4b'), seg([[0, 2], [1, 1], [0, 5], [2, 1], [0, 3]]));
  assert.deepStrictEqual(o, [0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0], 'on from the press, off at once when I1 (cancel) arrives');
  // wrong programs
  assert.ok(!P.judge(TK('P1b'), 'Q0 = I0 | I1').ok);
  assert.ok(!P.judge(TK('P2b'), 'Q0 = I0').ok);
  assert.ok(!P.judge(TK('P3b'), 'Q0 = I0').ok);
  assert.ok(!P.judge(TK('P4b'), 'Q0 = (I0 | Q0) & !I1').ok);
});

test('PLC P2c (first timer): the reference matches an independent oracle and wrong programs fail', () => {
  const seg = (l) => { const o = []; l.forEach((x) => { for (let i = 0; i < x[1]; i++) o.push(x[0]); }); return o; };
  const t = TK('P2c'), tl = seg([[0, 3], [1, 10], [0, 4], [1, 30], [0, 3], [1, 19], [0, 2], [1, 20], [0, 2], [1, 25], [0, 5]]);
  let run = 0; const want = tl.map((m) => { run = m & 1 ? run + 1 : 0; return run >= 20 ? 1 : 0; });
  assert.deepStrictEqual(P.runTimeline(P.assemble(t.ref), tl), want, 'beacon on after 20 scans held, off on release');
  assert.ok(!P.judge(t, 'Q0 = I0').ok, 'no timer');
  assert.ok(!P.judge(t, 'TON T0, 10 = I0\nQ0 = T0').ok, 'timer far too short');
  assert.ok(!P.judge(t, 'TON T0, 20 = I0\nSET Q0 = T0').ok, 'latching instead of following the button');
  assert.ok(!P.judge(t, 'TON T0, 20 = I0 | Q0\nQ0 = T0').ok, 'a timer that is kept alive by its own output');
  assert.ok(P.judge(t, t.stRef, 'st').ok, 'the Structured Text reference passes');
});
