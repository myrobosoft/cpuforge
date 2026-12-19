'use strict';
// Independent check of the oracles used by the C and Python fuzz tests: run the same random programs with REAL gcc and REAL CPython.
const { execFileSync, spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const have = cmd => { try { return spawnSync(cmd, ['--version'], { stdio: 'ignore' }).status === 0; } catch (e) { return false; } };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'realcheck-'));

function toC(src) {
  src = src.replace('void emit(uint8_t v) { PORTB = v; }', 'void emit(uint8_t v) { printf("%u\\n", v); }')
    .replace(/uint8_t x = PINB, y = PINB, z = PINB/, 'uint8_t x = X0, y = Y0, z = Z0').replace(/PORTB = ([^;]*);/g, 'emit($1);')
    .replace('void main() {', 'void prog(uint8_t X0, uint8_t Y0, uint8_t Z0) {');
  return '#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\n' + src + '\nint main(int c, char **v) { prog(atoi(v[1]), atoi(v[2]), atoi(v[3])); return 0; }\n';
}
function runGcc(seeds, base, many) {
  const G = require('./c_gen.js'); G.set(many, false); const d = tmp();
  let tested = 0, ub = 0, bad = 0; const msgs = [];
  for (let n = 0; n < seeds; n++) {
    const { src, prog } = G.mk(base * 100000 + n);
    fs.writeFileSync(d + '/p.c', toC(src));
    try { execFileSync('gcc', ['-O0', '-fwrapv', '-w', '-o', d + '/p', d + '/p.c'], { stdio: 'pipe' }); } catch (e) { bad++; msgs.push('GCC COMPILE FAIL ' + String(e.stderr).slice(0, 200) + '\n' + src); continue; }
    for (const inp of G.INP) {
      const env = { x: inp[0], y: inp[1], z: inp[2], u: 5, v: 6, w: 7, k: 8, l: 9, m: 10, n: 11 }, st = { arr: [0, 0, 0, 0], out: [] };
      try { G.ex(prog, env, st); } catch (e) { if (e instanceof G.UB) { ub++; continue; } throw e; }
      const want = st.out.concat(many ? [env.u, env.v, env.w, env.k, env.l, env.m, env.n] : [], [env.x, env.y, env.z], st.arr);
      const r = spawnSync(d + '/p', inp.map(String), { timeout: 5000 }); tested++;
      const o = r.stdout.toString().trim(), got = o === '' ? [] : o.split('\n').map(Number);
      if (r.status !== 0 || JSON.stringify(want) !== JSON.stringify(got)) { bad++; msgs.push('MISMATCH inp ' + inp + '\noracle ' + JSON.stringify(want) + '\ngcc    ' + JSON.stringify(got) + '\n' + src); }
    }
  }
  fs.rmSync(d, { recursive: true, force: true }); return { tested, ub, bad, msgs };
}
const PRE = 'import sys\n_in=iter(int(a) for a in sys.argv[1:4])\ndef read(): return next(_in)\n_out=[]\ndef write(v): _out.append(int(v))\nprint=write\n';
function runPython(seeds, base, many) {
  const G = require('./py_gen.js'); G.setVars(many); const d = tmp();
  let tested = 0, ub = 0, bad = 0; const msgs = [];
  for (let n = 0; n < seeds; n++) {
    const { src, prog, initList } = G.mk(base * 100000 + n, many);
    fs.writeFileSync(d + '/p.py', PRE + src + '\nsys.stdout.write("\\n".join(map(str,_out))+"\\n")\n');
    for (const inp of G.INP) {
      const env = { x: inp[0], y: inp[1], z: inp[2], u: 5, v: 6, w: 7, k: 8, l: 9, m: 10, n: 11 }, st = { arr: initList ? [5, 6, 7, 8] : [0, 0, 0, 0], out: [] };
      try { G.ex(prog, env, st); } catch (e) { if (e instanceof G.UB) { ub++; continue; } throw e; }
      const want = st.out.concat(many ? [env.u, env.v, env.w, env.k, env.l, env.m, env.n] : [], [env.x, env.y, env.z], st.arr);
      const r = spawnSync('python3', ['-I', d + '/p.py', ...inp.map(String)], { timeout: 5000 }); tested++;
      const o = r.stdout.toString().trim(), got = o === '' ? [] : o.split('\n').map(Number);
      if (r.status !== 0 || JSON.stringify(want) !== JSON.stringify(got)) { bad++; msgs.push('MISMATCH inp ' + inp + '\noracle  ' + JSON.stringify(want) + '\ncpython ' + JSON.stringify(got) + '\n' + String(r.stderr).slice(-200) + '\n' + src); }
    }
  }
  fs.rmSync(d, { recursive: true, force: true }); return { tested, ub, bad, msgs };
}
module.exports = { have, runGcc, runPython };
