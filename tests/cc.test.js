'use strict';
// v2.50: the C compiler for the AVR. Every compiled program is RUN on the AVR simulator and compared with an
// independent JavaScript oracle (expressions and statements are generated randomly and evaluated in JS with the
// documented semantics: 8-bit unsigned, wrap at 256, shifts >= 8 give 0, x/0 = 255 and x%0 = x).
const test = require('node:test'), assert = require('node:assert');
const Cc = require('../src/cc.js'), AVR = require('../src/avr.js'), ARM = require('../src/arm.js'), MC = require('../src/machines.js');

function lcg(seed) { let a = seed >>> 0; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a >>> 8; }; }
function buildT(src, T) { const c = Cc.compile(src, T); if (!c.ok) return { c }; const a = (T === 'arm' ? ARM : AVR).assemble(c.asm); assert.ok(a.ok, 'generated asm must assemble: ' + (a.errors && a.errors[0] && a.errors[0].en) + '\n' + c.asm); return { c, a }; }
function execT(b, input, mem, T) { const m = T === 'arm' ? new ARM.Machine(b.a.bytes, { input: input || [], mem: mem || [] }) : new AVR.Machine(b.a.flash, { input: input || [], mem: mem || [] }); const r = m.run(3000000); return { out: m.out.map(o => o.v), cycles: m.cycles, reason: r.reason, error: m.error, m }; }
function runCT(src, input, mem, T) { const b = buildT(src, T); assert.ok(b.c.ok, JSON.stringify(b.c.errors) + (b.c.ok ? '' : ' ' + Cc.describe(b.c.errors[0], 'en'))); const r = execT(b, input, mem, T); assert.strictEqual(r.reason, 'halt', src + '\n' + (r.error || r.reason)); return r.out; }
function codeOfT(src, T) { const c = Cc.compile(src, T); assert.ok(!c.ok, 'should not compile:\n' + src); return c.errors[0].code; }


const AVR_ONLY = new Set(['a loop body larger than a short branch reaches: the compiler falls back to long jumps', 'PORTB/DDRB read-modify-write and compound assignment on hardware names', 'the generated assembly carries the C lines as comments and is deterministic']);
function TT(name, fn) {
  ['avr', 'arm'].forEach(T => test(name + ' [' + T + ']', { skip: T === 'arm' && AVR_ONLY.has(name) }, () => {
    const build = src => buildT(src, T), exec = (b, i, m) => execT(b, i, m, T), runC = (src, i, m) => runCT(src, i, m, T), codeOf = src => codeOfT(src, T);
    return fn({ T, build, exec, runC, codeOf });
  }));
}

// ---------------------------------------------------------------- the six machine tasks, in C, through the real judge
TT('the six Machines tasks solved in C are judged correct (star 1)', ({ T, build, exec, runC, codeOf }) => {
  MC.TASKS.forEach(t => {
    const c = Cc.compile(Cc.REF_C[t.id], T); assert.ok(c.ok, t.id + ' ' + JSON.stringify(c.errors));
    const r = MC.judge(T, t, c.asm);
    assert.strictEqual(r.stage, 'run', t.id); assert.ok(r.ok, t.id + ' ' + JSON.stringify(r.tests.filter(x => x.verdict !== 'AC')));
  });
});

// ---------------------------------------------------------------- expression oracle (random trees, C precedence in the printer)
const BIN = [['||', 1], ['&&', 2], ['|', 3], ['^', 4], ['&', 5], ['==', 6], ['!=', 6], ['<', 7], ['<=', 7], ['>', 7], ['>=', 7], ['<<', 8], ['>>', 8], ['+', 9], ['-', 9], ['*', 10], ['/', 10], ['%', 10]];
function genExpr(r, d) {
  if (d <= 0 || r() % 5 === 0) { const k = r() % 4; return k === 0 ? { t: 'n', v: [0, 1, 2, 3, 7, 8, 15, 16, 100, 127, 128, 200, 255][r() % 13] } : { t: 'v', n: 'abc'[r() % 3] }; }
  const k = r() % 12;
  if (k === 0) return { t: 'u', op: ['-', '~', '!'][r() % 3], e: genExpr(r, d - 1) };
  if (k === 1) return { t: 'c', c: genExpr(r, d - 1), a: genExpr(r, d - 1), b: genExpr(r, d - 1) };
  const o = BIN[r() % BIN.length]; return { t: 'b', op: o[0], a: genExpr(r, d - 1), b: genExpr(r, d - 1) };
}
const PR = Object.fromEntries(BIN);
function show(e, outer) {
  if (e.t === 'n') return String(e.v); if (e.t === 'v') return e.n;
  if (e.t === 'u') return e.op + (e.e.t === 'u' ? '(' + show(e.e, 11) + ')' : show(e.e, 11)); // never print `--x`
  if (e.t === 'c') { const s = show(e.c, 1) + ' ? ' + show(e.a, 0) + ' : ' + show(e.b, 0); return outer > 0 ? '(' + s + ')' : s; }
  const p = PR[e.op], s = show(e.a, p) + ' ' + e.op + ' ' + show(e.b, p + 1); return p < outer ? '(' + s + ')' : s; // left associative: the right side needs the stricter bound
}
function ev(e, env) {
  switch (e.t) {
    case 'n': return e.v; case 'v': return env[e.n];
    case 'u': { const x = ev(e.e, env); return e.op === '-' ? (256 - x) & 255 : e.op === '~' ? x ^ 255 : +(x === 0); }
    case 'c': return ev(e.c, env) ? ev(e.a, env) : ev(e.b, env);
  }
  const a = ev(e.a, env);
  if (e.op === '&&') return +(a !== 0 && ev(e.b, env) !== 0); if (e.op === '||') return +(a !== 0 || ev(e.b, env) !== 0);
  const b = ev(e.b, env);
  switch (e.op) {
    case '+': return (a + b) & 255; case '-': return (a - b) & 255; case '*': return (a * b) & 255;
    case '/': return b === 0 ? 255 : Math.floor(a / b); case '%': return b === 0 ? a : a % b;
    case '&': return a & b; case '|': return a | b; case '^': return a ^ b;
    case '<<': return b >= 8 ? 0 : (a << b) & 255; case '>>': return b >= 8 ? 0 : a >> b;
    case '==': return +(a === b); case '!=': return +(a !== b); case '<': return +(a < b); case '<=': return +(a <= b); case '>': return +(a > b); case '>=': return +(a >= b);
  }
}
const INPUTS = [[0, 0, 0], [1, 255, 128], [255, 1, 2], [200, 100, 7], [3, 0, 255], [127, 128, 64], [16, 5, 9]];
TT('random expressions: compiled code == JS oracle (value, and used as a condition)', ({ T, build, exec, runC, codeOf }) => {
  const r = lcg(2024); let compiled = 0, skipped = 0;
  for (let n = 0; n < 420; n++) {
    const e = genExpr(r, 1 + (n % 5)), txt = show(e, 0);
    const asValue = 'void main() { uint8_t a = PINB, b = PINB, c = PINB; PORTB = ' + txt + '; }';
    const asCond = 'void main() { uint8_t a = PINB, b = PINB, c = PINB; if (' + txt + ') PORTB = 1; else PORTB = 0; while (' + txt + ') { PORTB = 9; break; } }';
    const b1 = build(asValue);
    if (!b1.c.ok) { assert.strictEqual(b1.c.errors[0].code, 'division0', txt + ' ' + JSON.stringify(b1.c.errors)); skipped++; continue; }
    const b2 = build(asCond); assert.ok(b2.c.ok, txt);
    compiled++;
    INPUTS.forEach(inp => {
      const env = { a: inp[0], b: inp[1], c: inp[2] }, want = ev(e, env);
      const g = exec(b1, inp); assert.strictEqual(g.reason, 'halt', txt); assert.deepStrictEqual(g.out, [want], 'value: ' + txt + ' with ' + inp);
      const h = exec(b2, inp), t = want !== 0 ? 1 : 0; assert.deepStrictEqual(h.out, t ? [1, 9] : [0], 'condition: ' + txt + ' with ' + inp);
    });
  }
  assert.ok(compiled > 330, 'most random expressions must compile (' + compiled + ' compiled, ' + skipped + ' skipped)');
});

// ---------------------------------------------------------------- statement oracle (assignments, if/else, loops, arrays)
function genStmt(r, d, ctx) {
  const k = r() % (d > 0 ? 9 : 5), v = () => 'xyz'[r() % 3], ex = () => genExpr(r, 2);
  if (k <= 1) return { t: 'as', lv: v(), op: ['=', '+=', '-=', '&=', '|=', '^=', '*='][r() % 7], e: ex() };
  if (k === 2) return { t: 'id', lv: v(), op: ['++', '--'][r() % 2] };
  if (k === 3) return { t: 'aa', i: r() % 4, op: ['=', '+=', '^='][r() % 3], e: ex() };
  if (k === 4) return { t: 'av', i: v(), e: ex() };            // arr[x & 3] = e  with a variable index
  if (k === 5 || k === 6) return { t: 'if', c: ex(), a: block(r, d - 1, ctx), b: r() % 2 ? block(r, d - 1, ctx) : null };
  if (k === 7 && !ctx.inLoop) { ctx.inLoop = true; const s = { t: 'for', n: 1 + r() % 5, body: block(r, d - 1, ctx) }; ctx.inLoop = false; return s; }
  return { t: 'if', c: ex(), a: block(r, d - 1, ctx), b: null };
}
function block(r, d, ctx) { const n = 1 + r() % 3, o = []; for (let i = 0; i < n; i++) o.push(genStmt(r, d, ctx)); return o; }
function pr(list, ind) {
  return list.map(s => {
    const p = ind + '  ';
    if (s.t === 'as') return ind + s.lv + ' ' + s.op + ' ' + show(s.e, 0) + ';\n';
    if (s.t === 'id') return ind + s.lv + s.op + ';\n';
    if (s.t === 'aa') return ind + 'arr[' + s.i + '] ' + s.op + ' ' + show(s.e, 0) + ';\n';
    if (s.t === 'av') return ind + 'arr[' + s.i + ' & 3] = ' + show(s.e, 0) + ';\n';
    if (s.t === 'if') return ind + 'if (' + show(s.c, 0) + ') {\n' + pr(s.a, p) + ind + '}' + (s.b ? ' else {\n' + pr(s.b, p) + ind + '}' : '') + '\n';
    return ind + 'for (i = 0; i < ' + s.n + '; i++) {\n' + pr(s.body, p) + ind + '}\n';
  }).join('');
}
function exStmt(list, env) {
  list.forEach(s => {
    if (s.t === 'as') { const e = { a: env.x, b: env.y, c: env.z }, e2 = Object.assign({}, env, { a: env.x, b: env.y, c: env.z }); const val = ev(s.e, e2); const cur = env[s.lv]; env[s.lv] = s.op === '=' ? val : s.op === '+=' ? (cur + val) & 255 : s.op === '-=' ? (cur - val) & 255 : s.op === '&=' ? cur & val : s.op === '|=' ? cur | val : s.op === '^=' ? cur ^ val : (cur * val) & 255; }
    else if (s.t === 'id') env[s.lv] = (env[s.lv] + (s.op === '++' ? 1 : 255)) & 255;
    else if (s.t === 'aa') { const val = ev(s.e, { a: env.x, b: env.y, c: env.z }), cur = env.arr[s.i]; env.arr[s.i] = s.op === '=' ? val : s.op === '+=' ? (cur + val) & 255 : cur ^ val; }
    else if (s.t === 'av') env.arr[env[s.i] & 3] = ev(s.e, { a: env.x, b: env.y, c: env.z });
    else if (s.t === 'if') { if (ev(s.c, { a: env.x, b: env.y, c: env.z })) exStmt(s.a, env); else if (s.b) exStmt(s.b, env); }
    else for (let i = 0; i < s.n; i++) exStmt(s.body, env);
  });
}
// the expression generator uses the names a,b,c: inside statements they are x,y,z, so declare a,b,c as copies of the variables used
TT('random programs (assignments, if/else, for, arrays): compiled code == JS oracle', ({ T, build, exec, runC, codeOf }) => {
  const r = lcg(777); let ok = 0;
  for (let n = 0; n < 160; n++) {
    const ctx = { inLoop: false }, prog = block(r, 2, ctx);
    // expressions read a,b,c; keep a,b,c equal to x,y,z by re-reading them before every top-level statement
    const src = 'uint8_t arr[4];\nvoid main() {\n  uint8_t x = PINB, y = PINB, z = PINB, i;\n  uint8_t a, b, c;\n' + prog.map(s => '  a = x; b = y; c = z;\n' + pr([s], '  ')).join('') +
      '  PORTB = x; PORTB = y; PORTB = z; PORTB = arr[0]; PORTB = arr[1]; PORTB = arr[2]; PORTB = arr[3];\n}\n';
    const b = build(src);
    if (!b.c.ok) { assert.strictEqual(b.c.errors[0].code, 'division0', src + JSON.stringify(b.c.errors)); continue; }
    ok++;
    INPUTS.slice(0, 5).forEach(inp => {
      const env = { x: inp[0], y: inp[1], z: inp[2], arr: [0, 0, 0, 0] };
      // the oracle re-copies a,b,c per top-level statement exactly like the program does; nested statements use the same a,b,c snapshot
      prog.forEach(s => { exStmtTop(s, env); });
      const g = exec(b, inp); assert.strictEqual(g.reason, 'halt', src);
      assert.deepStrictEqual(g.out, [env.x, env.y, env.z].concat(env.arr), src + '\ninputs ' + inp);
    });
  }
  assert.ok(ok > 120, ok + ' programs compiled');
});
// a,b,c are a SNAPSHOT of x,y,z taken before each top-level statement (they are not updated inside it)
function exStmtTop(s, env) {
  const snap = { a: env.x, b: env.y, c: env.z };
  (function run(list) {
    list.forEach(st => {
      const val = e => ev(e, snap);
      if (st.t === 'as') { const v = val(st.e), cur = env[st.lv]; env[st.lv] = st.op === '=' ? v : st.op === '+=' ? (cur + v) & 255 : st.op === '-=' ? (cur - v) & 255 : st.op === '&=' ? cur & v : st.op === '|=' ? cur | v : st.op === '^=' ? cur ^ v : (cur * v) & 255; }
      else if (st.t === 'id') env[st.lv] = (env[st.lv] + (st.op === '++' ? 1 : 255)) & 255;
      else if (st.t === 'aa') { const v = val(st.e), cur = env.arr[st.i]; env.arr[st.i] = st.op === '=' ? v : st.op === '+=' ? (cur + v) & 255 : cur ^ v; }
      else if (st.t === 'av') env.arr[env[st.i] & 3] = val(st.e);
      else if (st.t === 'if') { if (val(st.c)) run(st.a); else if (st.b) run(st.b); }
      else for (let i = 0; i < st.n; i++) run(st.body);
    });
  })([s]);
}

// ---------------------------------------------------------------- hand-written programs
TT('functions: parameters, return values, nested calls, the same function twice in one call', ({ T, build, exec, runC, codeOf }) => {
  const src = 'uint8_t add(uint8_t a, uint8_t b) { return a + b; }\nuint8_t twice(uint8_t x) { return add(x, x); }\nvoid show(uint8_t v) { PORTB = v; }\n' +
    'void main() {\n  uint8_t x = PINB;\n  show(add(x, 1));\n  show(twice(add(x, 2)));\n  show(add(add(1, 2), add(3, add(x, 4))));\n}\n';
  assert.deepStrictEqual(runC(src, [10]), [11, 24, 20]);
  assert.deepStrictEqual(runC(src, [250]), [251, (252 * 2) & 255, (1 + 2 + 3 + 250 + 4) & 255]);
});
TT('globals, initialised arrays, #define, char literals, hex and binary', ({ T, build, exec, runC, codeOf }) => {
  const src = '#include <stdint.h>\n#define N 4\n#define MASK 0x0F\nuint8_t table[N] = {10, 20, 30, 40};\nuint8_t total = 5;\n' +
    'void main() {\n  uint8_t i, s = total;\n  for (i = 0; i < N; i++) s += table[i];\n  PORTB = s;\n  PORTB = \'A\' + 1;\n  PORTB = 0b1010 & MASK;\n  PORTB = table[N - 1] >> 1;\n}\n';
  assert.deepStrictEqual(runC(src), [105, 66, 10, 20]);
});
TT('8-bit wrap-around, shifts and division follow the documented rules', ({ T, build, exec, runC, codeOf }) => {
  const src = 'void main() {\n  uint8_t a = PINB, b = PINB;\n  PORTB = a + b; PORTB = a - b; PORTB = a * b; PORTB = a / b; PORTB = a % b;\n  PORTB = a << b; PORTB = a >> b; PORTB = ~a; PORTB = -a; PORTB = a > b; PORTB = !a;\n}\n';
  const want = (a, b) => [(a + b) & 255, (a - b) & 255, (a * b) & 255, b ? Math.floor(a / b) : 255, b ? a % b : a, b >= 8 ? 0 : (a << b) & 255, b >= 8 ? 0 : a >> b, a ^ 255, (256 - a) & 255, +(a > b), +(a === 0)];
  [[200, 100], [7, 0], [255, 255], [1, 8], [100, 3], [0, 5], [77, 9]].forEach(p => assert.deepStrictEqual(runC(src, p), want(p[0], p[1]), p.join(',')));
});
TT('control flow: do-while, break, continue, ternary, nested loops, for with a declaration', ({ T, build, exec, runC, codeOf }) => {
  const src = 'void main() {\n  uint8_t n = PINB, s = 0, k = 0;\n  do { s += k; k++; } while (k < n);\n  PORTB = s;\n' +
    '  for (uint8_t i = 0; i < 20; i++) { if (i == 3) continue; if (i == 7) break; k += i; }\n  PORTB = k;\n' +
    '  uint8_t c = 0;\n  for (uint8_t i = 0; i < 4; i++) for (uint8_t j = 0; j < 3; j++) c++;\n  PORTB = c;\n  PORTB = n > 5 ? 1 : 2;\n  while (1) { c--; if (c == 5) break; }\n  PORTB = c;\n}\n';
  assert.deepStrictEqual(runC(src, [10]), [45, 10 + (0 + 1 + 2 + 4 + 5 + 6) & 255, 12, 1, 5]);
});
TT('more than 8 variables spill to RAM and still work; arrays: variable index, +=, ++, MEM', ({ T, build, exec, runC, codeOf }) => {
  const src = 'void main() {\n  uint8_t a=1,b=2,c=3,d=4,e=5,f=6,g=7,h=8,i=9,j=10,k=11,l=12;\n  uint8_t t[5];\n  uint8_t q;\n  for (q = 0; q < 5; q++) t[q] = q * 3;\n  t[2] += 100; t[q - 1]++; t[0] ^= 255;\n  PORTB = a+b+c+d+e+f+g+h+i+j+k+l;\n  PORTB = t[0]; PORTB = t[1]; PORTB = t[2]; PORTB = t[3]; PORTB = t[4];\n  PORTB = MEM[0] + MEM[2];\n  MEM[1] = 77;\n  PORTB = MEM[1];\n}\n';
  assert.deepStrictEqual(runC(src, [], [5, 6, 7]), [78, 255, 3, 106, 9, 13, 12, 77]);
});
TT('a loop body larger than a short branch reaches: the compiler falls back to long jumps', ({ T, build, exec, runC, codeOf }) => {
  let body = ''; for (let i = 0; i < 70; i++) body += '    x = x + ' + (i % 7 + 1) + '; y ^= x;\n';
  const src = 'void main() {\n  uint8_t x = PINB, y = 0, n = 3;\n  while (n) {\n' + body + '    n--;\n  }\n  PORTB = x; PORTB = y;\n}\n';
  const c = Cc.compile(src); assert.ok(c.ok); assert.ok(c.info.long, 'long jumps were used');
  let x = 9, y = 0; for (let n = 0; n < 3; n++) for (let i = 0; i < 70; i++) { x = (x + (i % 7 + 1)) & 255; y ^= x; }
  assert.deepStrictEqual(runC(src, [9]), [x, y]);
});
TT('PORTB/DDRB read-modify-write and compound assignment on hardware names', ({ T, build, exec, runC, codeOf }) => {
  assert.deepStrictEqual(runC('void main() { DDRB = 255; PORTB = 1; PORTB |= 4; PORTB <<= 1; }'), [1, 5, 10]);
});
TT('main may be `int main(void)` and may return', ({ T, build, exec, runC, codeOf }) => {
  assert.deepStrictEqual(runC('int main(void) { PORTB = 3; if (PINB) return 0; PORTB = 4; return 0; }', [1]), [3]);
  assert.deepStrictEqual(runC('int main(void) { PORTB = 3; if (PINB) return 0; PORTB = 4; return 0; }', [0]), [3, 4]);
});
TT('the generated assembly carries the C lines as comments and is deterministic', ({ T, build, exec, runC, codeOf }) => {
  const a = Cc.compile(Cc.REF_C.M2), b = Cc.compile(Cc.REF_C.M2);
  assert.strictEqual(a.asm, b.asm); assert.match(a.asm, /; 4: while \(a != b\)/); assert.match(a.asm, /sub r\d+, r\d+/);
  assert.ok(a.info.vars.some(v => v.name === 'a' && /^r\d+$/.test(v.where)), 'the variables of the hot loop live in registers');
});

// ---------------------------------------------------------------- errors: the first problem is reported with its code and line
TT('compile errors', ({ T, build, exec, runC, codeOf }) => {
  const cases = [
    ['void main() { x = 1; }', 'undeclared'], ['void main() { uint8_t a; uint8_t a; }', 'redeclared'], ['void main() { uint8_t a = 300; }', 'range'],
    ['void main() { int a = 1; }', 'type'], ['void main() { char a = 1; }', 'type'], ['int f() { return 1; } void main() { }', 'type'],
    ['void main() { uint8_t a = 1 }', 'syntax'], ['void main() { uint8_t a; if (a = 1) {} }', 'assignexpr'], ['void main() { uint8_t a, b; b = a++; }', 'incdec'],
    ['uint8_t f(uint8_t n) { return f(n); } void main() { f(1); }', 'recursion'], ['uint8_t f() { return g(); } uint8_t g() { return f(); } void main() { f(); }', 'recursion'],
    ['void main() { uint8_t a[4]; a[4] = 1; }', 'bounds'], ['void main() { uint8_t a[4]; a = 1; }', 'arrayuse'], ['void main() { uint8_t a; a[0] = 1; }', 'scalaridx'],
    ['void f() {} void main() { uint8_t a = f(); }', 'void'], ['uint8_t f(uint8_t a) { return a; } void main() { f(1, 2); }', 'args'],
    ['void f() { return 1; } void main() { }', 'retvoid'], ['uint8_t f() { return; } void main() { }', 'retval'],
    ['void main() { break; }', 'breakout'], ['void main() { PINB = 1; }', 'readonly'], ['void main() { 1 = 2; }', 'lvalue'], ['void main() { 3 + 4; }', 'exprstmt'],
    ['void main() { uint8_t a = 5 / 0; }', 'division0'], ['void main() { uint8_t a; a = 1 % (2 - 2); }', 'division0'], ['void f() { }', 'nomain'],
    ['void main() { uint8_t PORTB; }', 'reserved'], ['#define F(x) x\nvoid main() { }', 'macro'], ['#ifdef X\nvoid main() { }', 'directive'],
    ['void main() { /* open', 'comment'], ['void main() { uint8_t a = $; }', 'char'], ['void main() { uint8_t n = 3; uint8_t a[n]; }', 'notconst'],
    ['uint8_t big[0]; void main() { }', 'arrsize'], ['uint8_t big[300]; void main() { }', 'range'], ['uint8_t a[2] = {1,2,3}; void main() { }', 'arrinit'], ['uint8_t a[200], b[200], c[200], d[200], e[200], f[200]; void main() { }', 'ram'],
    ['uint8_t g = PINB; void main() { }', 'notconst'], ['void main() { uint8_t a[3]; uint8_t i; a[i++] += 1; }', 'incdec']
  ];
  cases.forEach(([src, code]) => assert.strictEqual(codeOf(src), code, src));
  const e = Cc.compile('void main() {\n  uint8_t a;\n  b = 2;\n}').errors[0];
  assert.strictEqual(e.line, 3); assert.match(Cc.describe(e, 'en'), /"b" is not declared/); assert.match(Cc.describe(e, 'fa'), /«b»/);
  Object.keys({ char: 1, syntax: 1, recursion: 1, ram: 1 }).forEach(k => assert.ok(Cc.describe({ code: k, p: {} }, 'fa').length > 5));
});

// ---------------------------------------------------------------- ARM specifics
test('ARM: PORTB/DDRB cannot be read back, DDRB writes are ignored, the same C file runs on both chips', () => {
  assert.strictEqual(codeOfT('void main() { PORTB = 1; PORTB |= 4; }', 'arm'), 'armio');
  assert.strictEqual(codeOfT('void main() { uint8_t a = DDRB; }', 'arm'), 'armio');
  assert.deepStrictEqual(runCT('void main() { DDRB = 255; PORTB = PINB + 1; }', [41], [], 'arm'), [42]);
  Object.keys(Cc.REF_C).forEach(id => { const a = Cc.compile(Cc.REF_C[id], 'arm'), v = Cc.compile(Cc.REF_C[id], 'avr'); assert.ok(a.ok && v.ok, id); });
  const c = Cc.compile(Cc.REF_C.M2, 'arm'); assert.match(c.asm, /@ 4: while \(a != b\)/); assert.ok(c.info.vars.some(v => v.name === 'a' && /^r(4|5|6|7|8|9|10)$/.test(v.where)));
  assert.strictEqual(Cc.compile(Cc.REF_C.M2, 'arm').asm, Cc.compile(Cc.REF_C.M2, 'arm').asm);
});
test('ARM: a function that calls keeps its return address, a leaf function does not', () => {
  const c = Cc.compile('uint8_t leaf(uint8_t x) { return x + 1; }\nuint8_t mid(uint8_t x) { return leaf(x) + leaf(x); }\nvoid main() { PORTB = mid(PINB); }', 'arm');
  assert.ok(c.ok); const a = c.asm.split('fn_mid:')[1], b = c.asm.split('fn_leaf:')[1].split('fn_mid:')[0];
  assert.match(a, /push \{lr\}/); assert.match(a, /pop \{pc\}/); assert.ok(!/push \{lr\}/.test(b)); assert.match(b, /bx lr/);
  assert.deepStrictEqual(runCT('uint8_t leaf(uint8_t x) { return x + 1; }\nuint8_t mid(uint8_t x) { return leaf(x) + leaf(x); }\nvoid main() { PORTB = mid(PINB); }', [20], [], 'arm'), [42]);
});
