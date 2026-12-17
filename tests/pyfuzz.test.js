'use strict';
// Stress fuzz for the Python-subset compiler (both chips): random Python programs (functions with locals, nested calls, constants,
// lists, len, min/max, chained comparisons, and/or/not, tuple swaps, for-range in every form, while, break/continue, elif)
// compiled for AVR and ARM and compared with a JS oracle that implements the documented semantics (8-bit wrap, 0/1 logic).
const test = require('node:test'), assert = require('node:assert');
const Py = require('../src/py.js'), AVR = require('../src/avr.js'), ARM = require('../src/arm.js');
function lcg(seed) { let a = seed >>> 0; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a >>> 8; }; }

const BINOPS = ['+', '-', '*', '//', '%', '&', '|', '^', '<<', '>>', '==', '!=', '<', '<=', '>', '>='];
const LVL = { '|': 6, '^': 7, '&': 8, '<<': 9, '>>': 9, '+': 10, '-': 10, '*': 11, '//': 11, '%': 11, '==': 5, '!=': 5, '<': 5, '<=': 5, '>': 5, '>=': 5 };
const CMPOPS = ['==', '!=', '<', '<=', '>', '>='];
let VARS = ['x', 'y', 'z'];

function gE(r, d, vars, fns) {
  if (d <= 0 || r() % 5 === 0) {
    const k = r() % 6;
    if (k === 0) return { t: 'n', v: [0, 1, 2, 3, 7, 8, 9, 15, 16, 100, 127, 128, 200, 254, 255][r() % 15] };
    if (k === 1) return r() % 2 ? { t: 'k' } : { t: 'ln' };
    return { t: 'v', n: vars[r() % vars.length] };
  }
  const k = r() % 17, S = () => gE(r, d - 1, vars, fns);
  if (k === 0) return { t: 'u', op: ['-', '~', 'not'][r() % 3], e: S() };
  if (k === 1) return { t: 'c', c: S(), a: S(), b: S() };
  if (k === 2 && fns.length) { const f = fns[r() % fns.length]; return { t: 'f', f, args: f.params.map(S) }; }
  if (k === 3) return { t: 'ix', e: S() };
  if (k === 4) return { t: r() % 2 ? 'and' : 'or', a: S(), b: S() };
  if (k === 5) return { t: r() % 2 ? 'mn' : 'mx', a: S(), b: S() };
  if (k === 6) return { t: 'ch', a: S(), o1: CMPOPS[r() % 6], b: { t: 'v', n: vars[r() % vars.length] }, o2: CMPOPS[r() % 6], c: S() };
  return { t: 'b', op: BINOPS[r() % BINOPS.length], a: S(), b: S() };
}
function level(e) {
  switch (e.t) {
    case 'u': return e.op === 'not' ? 4 : 12;
    case 'b': return LVL[e.op];
    case 'ch': return 5;
    case 'and': return 3; case 'or': return 2; case 'c': return 1;
  }
  return 13;
}
function show(e, need) {
  let s;
  switch (e.t) {
    case 'n': s = String(e.v); break;
    case 'v': s = e.n; break;
    case 'k': s = 'K'; break;
    case 'ln': s = 'len(arr)'; break;
    case 'u': s = (e.op === 'not' ? 'not ' : e.op) + show(e.e, e.op === 'not' ? 4 : 12); break;
    case 'f': s = e.f.name + '(' + e.args.map(a => show(a, 1)).join(', ') + ')'; break;
    case 'ix': s = 'arr[(' + show(e.e, 1) + ') & 3]'; break;
    case 'mn': case 'mx': s = (e.t === 'mn' ? 'min' : 'max') + '(' + show(e.a, 1) + ', ' + show(e.b, 1) + ')'; break;
    case 'and': s = show(e.a, 3) + ' and ' + show(e.b, 4); break;
    case 'or': s = show(e.a, 2) + ' or ' + show(e.b, 3); break;
    case 'c': s = show(e.a, 2) + ' if ' + show(e.c, 2) + ' else ' + show(e.b, 1); break;
    case 'ch': s = show(e.a, 6) + ' ' + e.o1 + ' ' + e.b.n + ' ' + e.o2 + ' ' + show(e.c, 6); break;
    case 'b': { const p = LVL[e.op], cmp = p === 5; s = show(e.a, cmp ? 6 : p) + ' ' + e.op + ' ' + show(e.b, cmp ? 6 : p + 1); break; }
  }
  return level(e) < need ? '(' + s + ')' : s;
}
function bop(op, a, b) {
  switch (op) {
    case '+': return (a + b) & 255; case '-': return (a - b) & 255; case '*': return (a * b) & 255;
    case '//': return b === 0 ? 255 : Math.floor(a / b); case '%': return b === 0 ? a : a % b;
    case '&': return a & b; case '|': return a | b; case '^': return a ^ b;
    case '<<': return b >= 8 ? 0 : (a << b) & 255; case '>>': return b >= 8 ? 0 : a >> b;
    case '==': return +(a === b); case '!=': return +(a !== b); case '<': return +(a < b); case '<=': return +(a <= b); case '>': return +(a > b); case '>=': return +(a >= b);
  }
}
function ev(e, env, st) {
  switch (e.t) {
    case 'n': return e.v;
    case 'v': return env[e.n];
    case 'k': return 3;
    case 'ln': return 4;
    case 'u': { const x = ev(e.e, env, st); return e.op === '-' ? (256 - x) & 255 : e.op === '~' ? x ^ 255 : +(x === 0); }
    case 'c': return ev(e.c, env, st) ? ev(e.a, env, st) : ev(e.b, env, st);
    case 'ix': return st.arr[ev(e.e, env, st) & 3];
    case 'and': return +(ev(e.a, env, st) !== 0 && ev(e.b, env, st) !== 0);
    case 'or': return +(ev(e.a, env, st) !== 0 || ev(e.b, env, st) !== 0);
    case 'mn': { const a = ev(e.a, env, st), b = ev(e.b, env, st); return Math.min(a, b); }
    case 'mx': { const a = ev(e.a, env, st), b = ev(e.b, env, st); return Math.max(a, b); }
    case 'ch': { const a = ev(e.a, env, st), b = env[e.b.n]; if (!bop(e.o1, a, b)) return 0; return bop(e.o2, b, ev(e.c, env, st)); }
    case 'f': { const args = e.args.map(a => ev(a, env, st)), fe = {}; e.f.params.forEach((p, i) => { fe[p] = args[i]; }); return callFn(e.f, fe, st); }
    case 'b': { const a = ev(e.a, env, st), b = ev(e.b, env, st); return bop(e.op, a, b); }
  }
}
function callFn(f, fe, st) {
  if (f.kind === 'expr') return ev(f.e1, fe, st);
  if (f.kind === 'loc') { fe.t = ev(f.e1, fe, st); fe.t = bop(f.op, fe.t, ev(f.e2, fe, st)); return ev(f.e3, fe, st); }
  return bop(f.cmp, ev(f.ca, fe, st), ev(f.cb, fe, st)) ? ev(f.e1, fe, st) : ev(f.e2, fe, st);
}
function defOf(f) {
  const hd = 'def ' + f.name + '(' + f.params.join(', ') + '):\n';
  if (f.kind === 'expr') return hd + '    return ' + show(f.e1, 1) + '\n';
  if (f.kind === 'loc') return hd + '    t = ' + show(f.e1, 1) + '\n    t ' + f.op + '= ' + show(f.e2, 1) + '\n    return ' + show(f.e3, 1) + '\n';
  return hd + '    if ' + show(f.ca, 6) + ' ' + f.cmp + ' ' + show(f.cb, 6) + ':\n        return ' + show(f.e1, 1) + '\n    return ' + show(f.e2, 1) + '\n';
}

// statements
function gS(r, d, ctx, fns) {
  const lv = () => ctx.vars[r() % ctx.vars.length], ex = () => gE(r, 2, ctx.vars, fns), k = r() % (d > 0 ? 15 : 7);
  const AUGS = ['=', '+=', '-=', '&=', '|=', '^=', '*=', '//=', '%=', '<<=', '>>='];
  if (k <= 1) return { t: 'as', lv: VARS[r() % VARS.length], op: AUGS[r() % AUGS.length], e: ex() };
  if (k === 2) return { t: 'aa', i: ex(), op: ['=', '+=', '^=', '-='][r() % 4], e: ex() };
  if (k === 3) return { t: 'em', e: ex(), how: ['emit', 'write', 'print'][r() % 3] };
  if (k === 4) { const a = VARS[r() % VARS.length], b = VARS[r() % VARS.length]; return r() % 2 ? { t: 'sw', a, b } : { t: 'swa', i: r() % 4, j: r() % 4 }; }
  if (k === 5) return { t: 'as', lv: VARS[r() % VARS.length], op: '=', e: ex() };
  if (k === 6) return { t: 'as', lv: VARS[r() % VARS.length], op: AUGS[1 + r() % 10], e: ex() };
  if (k <= 9) return { t: 'if', c: ex(), a: blk(r, d - 1, ctx, fns), elif: r() % 3 === 0 ? { c: ex(), b: blk(r, d - 1, ctx, fns) } : null, b: r() % 2 ? blk(r, d - 1, ctx, fns) : null };
  if (ctx.depth < 2 && k <= 12) {
    const dep = ctx.depth, iv = 'i' + dep; ctx.depth++; ctx.vars = ctx.vars.concat([iv]);
    const kinds = ['n', 'ab', 'dn', 'dn1', 'st2', 'dyn', 'wh'], kind = kinds[r() % kinds.length];
    const s = { t: 'loop', kind, iv, dep, n: 1 + r() % 4, a: r() % 4, b: 0, step: 2 + r() % 2, dv: VARS[r() % VARS.length], body: blk(r, d - 1, ctx, fns) };
    s.b = s.a + 1 + r() % 4; ctx.depth--; ctx.vars = ctx.vars.filter(x => x !== iv); return s;
  }
  if (ctx.depth > 0 && k === 13) return { t: r() % 2 ? 'brk' : 'cnt', c: ex() };
  return { t: 'if', c: ex(), a: blk(r, d - 1, ctx, fns), elif: null, b: null };
}
function blk(r, d, ctx, fns) { const n = 1 + r() % 3, o = []; for (let i = 0; i < n; i++) o.push(gS(r, d, ctx, fns)); return o; }
function pr(list, ind) {
  return list.map(s => {
    const p = ind + '    ';
    switch (s.t) {
      case 'as': return ind + s.lv + ' ' + s.op + ' ' + show(s.e, 1) + '\n';
      case 'aa': return ind + 'arr[(' + show(s.i, 1) + ') & 3] ' + s.op + ' ' + show(s.e, 1) + '\n';
      case 'em': return ind + s.how + '(' + show(s.e, 1) + ')\n';
      case 'sw': return ind + s.a + ', ' + s.b + ' = ' + s.b + ', ' + s.a + '\n';
      case 'swa': return ind + 'arr[' + s.i + '], arr[' + s.j + '] = arr[' + s.j + '], arr[' + s.i + ']\n';
      case 'if': return ind + 'if ' + show(s.c, 1) + ':\n' + pr(s.a, p) + (s.elif ? ind + 'elif ' + show(s.elif.c, 1) + ':\n' + pr(s.elif.b, p) : '') + (s.b ? ind + 'else:\n' + pr(s.b, p) : '');
      case 'brk': return ind + 'if ' + show(s.c, 1) + ':\n' + p + 'break\n';
      case 'cnt': return ind + 'if ' + show(s.c, 1) + ':\n' + p + 'continue\n';
      case 'loop': {
        const I = s.iv, hd = {
          n: 'for ' + I + ' in range(' + s.n + '):\n',
          ab: 'for ' + I + ' in range(' + s.a + ', ' + s.b + '):\n',
          dn: 'for ' + I + ' in range(' + s.n + ', 0, -1):\n',
          dn1: 'for ' + I + ' in range(' + s.n + ', -1, -1):\n',
          st2: 'for ' + I + ' in range(' + s.a + ', ' + (s.b * 20) + ', ' + s.step * 7 + '):\n',
          dyn: 'for ' + I + ' in range(' + s.dv + ' & 3):\n',
          wh: I + ' = ' + s.n + '\n' + ind + 'while ' + I + ':\n' + p + I + ' -= 1\n'
        }[s.kind];
        return ind + hd + pr(s.body, p);
      }
    }
  }).join('');
}
class Brk {} class Cnt {}
function runBody(body, env, st, iv, val) { if (iv) env[iv] = val; try { ex(body, env, st); } catch (x) { if (x instanceof Brk) return 'b'; if (x instanceof Cnt) return 'c'; throw x; } return ''; }
function ex(list, env, st) {
  for (const s of list) {
    const val = e => ev(e, env, st);
    switch (s.t) {
      case 'as': { const v = val(s.e), cur = env[s.lv]; env[s.lv] = s.op === '=' ? v : bop(s.op.slice(0, -1), cur, v); break; }
      case 'aa': { const ix = val(s.i) & 3, v = val(s.e), cur = st.arr[ix]; st.arr[ix] = s.op === '=' ? v : bop(s.op.slice(0, -1), cur, v); break; }
      case 'em': st.out.push(val(s.e)); break;
      case 'sw': { const t = env[s.a]; env[s.a] = env[s.b]; env[s.b] = t; break; }
      case 'swa': { const t = st.arr[s.i]; st.arr[s.i] = st.arr[s.j]; st.arr[s.j] = t; break; }
      case 'if': if (val(s.c)) ex(s.a, env, st); else if (s.elif && val(s.elif.c)) ex(s.elif.b, env, st); else if (s.b) ex(s.b, env, st); break;
      case 'brk': if (val(s.c)) throw new Brk(); break;
      case 'cnt': if (val(s.c)) throw new Cnt(); break;
      case 'loop': {
        let vals = [];
        if (s.kind === 'n') for (let i = 0; i < s.n; i++) vals.push(i);
        else if (s.kind === 'ab') for (let i = s.a; i < s.b; i++) vals.push(i);
        else if (s.kind === 'dn') for (let i = s.n; i > 0; i--) vals.push(i);
        else if (s.kind === 'dn1') for (let i = s.n; i >= 0; i--) vals.push(i);
        else if (s.kind === 'st2') for (let i = s.a; i < s.b * 20; i += s.step * 7) vals.push(i);
        else if (s.kind === 'dyn') { const n = env[s.dv] & 3; for (let i = 0; i < n; i++) vals.push(i); } // the bound is evaluated once
        if (s.kind === 'wh') { let n = s.n; env[s.iv] = n; while (env[s.iv]) { env[s.iv] = (env[s.iv] + 255) & 255; const r = runBody(s.body, env, st, null); if (r === 'b') break; } break; }
        for (const v of vals) { const r = runBody(s.body, env, st, s.iv, v); if (r === 'b') break; }
        break;
      }
    }
  }
}

function mk(seed, many) {
  const r = lcg(seed), fns = [], nf = r() % 4;
  for (let i = 0; i < nf; i++) {
    const params = ['a', 'b', 'c'].slice(0, 1 + r() % 3), kind = ['expr', 'loc', 'cond'][r() % 3], f = { name: 'f' + i, params, kind };
    if (kind === 'expr') f.e1 = gE(r, 3, params, fns.slice());
    else if (kind === 'loc') { const pv = params.concat(['t']); f.e1 = gE(r, 2, params, fns.slice()); f.op = ['+', '-', '^', '&', '|', '*'][r() % 6]; f.e2 = gE(r, 2, pv, fns.slice()); f.e3 = gE(r, 2, pv, fns.slice()); }
    else { f.cmp = CMPOPS[r() % 6]; f.ca = gE(r, 2, params, fns.slice()); f.cb = gE(r, 2, params, fns.slice()); f.e1 = gE(r, 2, params, fns.slice()); f.e2 = gE(r, 2, params, fns.slice()); }
    fns.push(f);
  }
  const ctx = { depth: 0, vars: VARS.slice() }, prog = blk(r, 2, ctx, fns), initList = r() % 2;
  let src = 'K = 3\nN = 4\n' + (initList ? 'arr = [5, 6, 7, 8]\n' : 'arr = [0] * N\n');
  fns.forEach(f => { src += defOf(f); });
  src += 'def emit(v):\n    write(v)\n';
  src += 'x = read()\ny = read()\nz = read()\n' + (many ? 'u = 5\nv = 6\nw = 7\nk = 8\nl = 9\nm = 10\nn = 11\n' : '');
  src += pr(prog, '');
  if (many) src += 'write(u)\nwrite(v)\nwrite(w)\nwrite(k)\nwrite(l)\nwrite(m)\nwrite(n)\n';
  src += 'write(x)\nwrite(y)\nwrite(z)\nwrite(arr[0])\nwrite(arr[1])\nwrite(arr[2])\nwrite(arr[3])\n';
  return { src, prog, fns, initList };
}
const INP = [[0, 0, 0], [1, 255, 128], [255, 1, 2], [200, 100, 7], [3, 0, 255], [17, 33, 250]];
const SKIP = ['division0', 'bounds', 'complexidx'];
function fuzz(SEEDS, BASE, many, long) {
  VARS = many ? ['x', 'y', 'z', 'u', 'v', 'w', 'k', 'l', 'm', 'n'] : ['x', 'y', 'z'];
  let bad = 0, tested = 0, skipped = 0; const msgs = [];
  for (let n = 0; n < SEEDS; n++) {
    const { src, prog, initList } = mk(BASE * 100000 + n, many);
    for (const T of ['avr', 'arm']) {
      const c = Py.compile(src, T, { forceLong: long });
      if (!c.ok) { if (SKIP.includes(c.errors[0].code)) { skipped++; continue; } bad++; msgs.push('COMPILE FAIL ' + T + ' ' + JSON.stringify(c.errors[0]) + ' ' + Py.describe(c.errors[0], 'en') + '\n' + src); continue; }
      const a = (T === 'arm' ? ARM : AVR).assemble(c.asm); if (!a.ok) { bad++; msgs.push('ASM FAIL ' + T + ' ' + a.errors[0].en + '\n' + src); continue; }
      for (const inp of INP) {
        const m = T === 'arm' ? new ARM.Machine(a.bytes, { input: inp }) : new AVR.Machine(a.flash, { input: inp }), rr = m.run(3000000);
        const env = { x: inp[0], y: inp[1], z: inp[2], u: 5, v: 6, w: 7, k: 8, l: 9, m: 10, n: 11 }, st = { arr: initList ? [5, 6, 7, 8] : [0, 0, 0, 0], out: [] };
        ex(prog, env, st);
        const want = st.out.concat(many ? [env.u, env.v, env.w, env.k, env.l, env.m, env.n] : [], [env.x, env.y, env.z], st.arr), got = m.out.map(o => o.v); tested++;
        if (rr.reason !== 'halt' || JSON.stringify(want) !== JSON.stringify(got)) { bad++; msgs.push('MISMATCH ' + T + ' inputs ' + inp + ' reason ' + rr.reason + ' ' + (m.error || '') + '\nwant ' + JSON.stringify(want) + '\ngot  ' + JSON.stringify(got) + '\n' + src); break; }
      }
    }
  }
  return { bad, tested, skipped, msgs };
}
const MODES = [['few registers', false, false, 1], ['many variables (spills)', true, false, 2], ['forced long jumps (AVR)', false, true, 3], ['many variables + long jumps', true, true, 4]];
MODES.forEach(([name, many, long, base]) => test('Python fuzz: ' + name + ' — compiled code == JS oracle on both chips', () => {
  const r = fuzz(110, 700 + base, many, long);
  assert.strictEqual(r.bad, 0, r.msgs.slice(0, 2).join('\n---\n'));
  assert.ok(r.tested > 1000, 'enough runs: ' + r.tested + ' (skipped ' + r.skipped + ')');
}));
