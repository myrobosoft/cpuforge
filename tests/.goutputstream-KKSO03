'use strict';
const test = require('node:test'), assert = require('node:assert');
const Py = require('../src/py.js'), AVR = require('../src/avr.js'), ARM = require('../src/arm.js'), MC = require('../src/machines.js');
function run(src, inp, T, mem) {
  const c = Py.compile(src, T); assert.ok(c.ok, T + ' ' + JSON.stringify(c.errors) + '\n' + src);
  const a = (T === 'arm' ? ARM : AVR).assemble(c.asm); assert.ok(a.ok, T + ' asm');
  const m = T === 'arm' ? new ARM.Machine(a.bytes, { input: inp || [], mem }) : new AVR.Machine(a.flash, { input: inp || [], mem }), r = m.run(2000000);
  assert.strictEqual(r.reason, 'halt', T + ' ' + r.reason); return m.out.map(o => o.v);
}
const both = (name, src, inp, want) => test('Python: ' + name, () => { ['avr', 'arm'].forEach(T => assert.deepStrictEqual(run(src, inp, T), want, T)); });

test('Python: the six reference programs solve the six Machines tasks on both chips (3 stars on AVR for the simple ones is not required)', () => {
  ['avr', 'arm'].forEach(T => MC.TASKS.forEach(task => {
    const c = Py.compile(Py.REF_PY[task.id], T); assert.ok(c.ok, T + task.id + JSON.stringify(c.errors));
    const r = MC.judge(T, task, c.asm); assert.ok(r.stars && r.stars[0], T + ' ' + task.id + ' must be correct');
  }));
});
both('8-bit wrap-around (-1 is 255, 200 + 100 is 44, a * b wraps)', 'a = read()\nwrite(a + 100)\nwrite(0 - 1)\nwrite(-a)\nwrite(a * 3)\nwrite(~a)\n', [200], [44, 255, 56, 88, 55]);
both('// and % (x // 0 gives 255, x % 0 gives x)', 'a = read()\nb = read()\nwrite(a // b)\nwrite(a % b)\n', [17, 5], [3, 2]);
both('// and % by zero', 'a = read()\nb = read()\nwrite(a // b)\nwrite(a % b)\n', [17, 0], [255, 17]);
both('and / or / not give 0 or 1', 'a = read()\nb = read()\nwrite(a and b)\nwrite(a or b)\nwrite(not a)\nwrite(a < b < 9)\n', [5, 7], [1, 1, 0, 1]);
both('conditional expression and chained comparison', 'x = read()\nwrite(10 if x > 3 else 20)\nwrite(1 if 2 < x <= 9 else 0)\n', [5], [10, 1]);
both('global and local variables', 'total = 0\ndef add(n):\n    t = n * 2\n    return t\ndef bump():\n    global total\n    total += 1\nfor i in range(3):\n    bump()\n    total += add(i)\nwrite(total)\n', [], [9]);
both('a variable called max or sum shadows nothing important', 'max = read()\nsum = 0\nfor i in range(max):\n    sum += i\nwrite(sum)\n', [5], [10]);
both('constants (N = 8) are usable as list sizes and loop ends', 'N = 4\na = [0] * N\nfor i in range(N):\n    a[i] = i * i\nwrite(a[3])\nwrite(len(a))\n', [], [9, 4]);
both('list literal, len, swap of two elements', 'a = [3, 1, 2]\na[0], a[2] = a[2], a[0]\nwrite(a[0])\nwrite(a[1])\nwrite(a[2])\nwrite(len(a))\n', [], [2, 1, 3, 3]);
both('swap of two variables', 'x = read()\ny = read()\nx, y = y, x\nwrite(x)\nwrite(y)\n', [4, 9], [9, 4]);
both('range: 1, 2 and 3 arguments, negative steps and the -1 end', 'for i in range(3):\n    write(i)\nfor i in range(2, 5):\n    write(i)\nfor i in range(10, 3, -2):\n    write(i)\nfor i in range(2, -1, -1):\n    write(i)\nfor i in range(1, 9, 3):\n    write(i)\n', [], [0, 1, 2, 2, 3, 4, 10, 8, 6, 4, 2, 1, 0, 1, 4, 7]);
both('range bound is evaluated once (changing n inside the loop does not change the count)', 'n = 3\nn = read()\ncount = 0\nfor i in range(n):\n    n = 0\n    count += 1\nwrite(count)\n', [4], [4]);
both('range with start above the end runs zero times', 'for i in range(5, 2):\n    write(1)\nwrite(7)\n', [], [7]);
both('while, break, continue, elif', 'i = 0\nwhile 1:\n    i += 1\n    if i == 2:\n        continue\n    elif i > 4:\n        break\n    else:\n        write(i)\n', [], [1, 3, 4]);
both('min and max', 'a = read()\nb = read()\nwrite(min(a, b))\nwrite(max(a, b))\n', [9, 4], [4, 9]);
both('functions: argument expressions, nested calls, no return value', 'def f(a, b):\n    return a * 3 + b\ndef show(v):\n    write(v)\nshow(f(2 + 1, f(1, 1)))\n', [], [13]);
both('PINB and PORTB can be used directly', 'x = PINB\nPORTB = x + 1\n', [7], [8]);
both('print and write are the same; several arguments write in order', 'print(1)\nwrite(2, 3)\n', [], [1, 2, 3]);
both('if __name__ == "__main__" and def main()', 'def main():\n    write(read() + 1)\nif __name__ == "__main__":\n    main()\n', [4], [5]);
both('same-line blocks and comments', 'x = read()  # input\nif x: write(1)\nelse: write(0)\n', [3], [1]);
both('a list of 9+ elements is filled by a loop; nonzero fill value', 'a = [7] * 12\nwrite(a[0] + a[11])\n', [], [14]);
test('Python: MEM reads and writes the machine task data', () => {
  ['avr', 'arm'].forEach(T => assert.deepStrictEqual(run('MEM[2] = MEM[0] + MEM[1]\nwrite(MEM[2])\n', [], T, [3, 4, 0]), [7], T));
});

// every message exists in both languages and mentions the right thing
const BAD = [
  ['tabs', '\tx = 1\n'], ['dedent', 'if 1:\n        x = 1\n    y = 2\n'], ['unexpindent', 'x = 1\n    y = 2\n'], ['needindent', 'if 1:\nx = 1\n'],
  ['float', 'x = 1.5\n'], ['str', 'x = "hi"\n'], ['unsup', 'import os\n'], ['unsup', 'x = None\n'], ['unsup', 'class A:\n    pass\n'], ['truediv', 'x = 4 / 2\n'], ['truediv', 'x = 1\nx /= 2\n'],
  ['pow', 'x = 2 ** 3\n'], ['attr', 'a = [1]\na.append(2)\n'], ['multidim', 'a = [1]\nwrite(a[0][1])\n'], ['chainassign', 'a = b = 0\n'], ['tuplecount', 'a, b = 1, 2, 3\n'],
  ['listuse', 'x = [1] + 1\n'], ['listmul', 'a = [1, 2] * 2\n'], ['listcomp', 'a = [i for i in range(3)]\n'], ['emptylist', 'a = []\n'], ['listsize', 'n = read()\na = [0] * n\n'],
  ['arrsize2', 'a = [0] * 3\na = [0] * 4\n'], ['kindmix', 'a = [0] * 3\na = 5\n'], ['lenarg', 'x = 1\nwrite(len(x))\n'], ['rangeuse', 'x = range(3)\n'], ['rangeargs', 'for i in range(1, 2, 3, 4):\n    pass\n'],
  ['rangestep', 'for i in range(0, 9, 0):\n    pass\n'], ['rangestep2', 'n = read()\nfor i in range(0, n, 2):\n    pass\n'], ['rangewrap', 'for i in range(0, 250, 20):\n    pass\n'], ['foriter', 'a = [1]\nfor v in a:\n    pass\n'],
  ['loopelse', 'while 0:\n    pass\nelse:\n    pass\n'], ['nesteddef', 'def f():\n    def g():\n        pass\n'], ['defparam', 'def f(a=1):\n    pass\n'], ['toplevelret', 'return 1\n'], ['chain', 'def f(a):\n    return a\nx = read()\nwrite(1 < f(x) < 3)\n'],
  ['semicolon', 'x = 1; y = 2\n'], ['annot', 'x: int = 1\n'], ['range', 'x = 256\n'], ['void', 'def f():\n    pass\nx = f()\n'], ['undeclared', 'write(nothing)\n'], ['recursion', 'def f(n):\n    return f(n)\nwrite(f(1))\n'],
  ['builtinvar', 'x = len\n'], ['args', 'write(min(1))\n'], ['division0', 'x = read() // 0\n'], ['bounds', 'a = [0] * 3\nwrite(a[5])\n'], ['reserved', 'MEM = 3\n']
];
test('Python: every kind of mistake gives a coded, translated message (and the compiler never throws)', () => {
  BAD.forEach(([code, src]) => ['avr', 'arm'].forEach(T => {
    const c = Py.compile(src, T); assert.ok(!c.ok, code + ' should fail: ' + JSON.stringify(src));
    assert.strictEqual(c.errors[0].code, code, JSON.stringify(src) + ' -> ' + JSON.stringify(c.errors[0]));
    const en = Py.describe(c.errors[0], 'en'), fa = Py.describe(c.errors[0], 'fa');
    assert.ok(en && fa && en !== fa && !/\{\w+\}/.test(en + fa) && en !== code, code + ': ' + en + ' | ' + fa);
    assert.ok(c.errors[0].line >= 1, code + ' has a line number');
  }));
  ['', '\n', 'def', 'def f(:\n', 'if', 'x = (', 'x = [1,', 'for i in', 'while', '\u0000', 'x = ', '   ', '#only a comment', 'if 1:\n', 'def f():\n', 'x = 1 +\n', ')', 'else:\n', 'x = 1 if 2\n'].forEach(src => {
    ['avr', 'arm'].forEach(T => { const c = Py.compile(src, T); assert.strictEqual(typeof c.ok, 'boolean', JSON.stringify(src)); if (!c.ok) assert.ok(c.errors[0].code, JSON.stringify(src)); });
  });
  assert.ok(!Py.compile(undefined, 'avr').ok);
});
test('Python: the line numbers point at the Python source; an empty program is a program that does nothing', () => {
  const c = Py.compile('x = 1\ny = 2\nwrite(z)\n', 'avr'); assert.strictEqual(c.errors[0].line, 3);
  ['avr', 'arm'].forEach(T => assert.deepStrictEqual(run('', [], T), [], T));
});
test('Python: constants cost nothing and a loop over a constant is a plain counter', () => {
  const a = Py.compile('N = 3\nfor i in range(N):\n    write(i)\n', 'avr'), b = Py.compile('for i in range(3):\n    write(i)\n', 'avr');
  assert.strictEqual(a.info.bytes, b.info.bytes);
});
test('Python: the generated assembly names Python (not C) in its header', () => {
  ['avr', 'arm'].forEach(T => { const a = Py.compile('write(read())\n', T).asm; assert.ok(/Python compiler/.test(a.split('\n')[0]), T); assert.ok(!/ C compiler/.test(a.split('\n')[0]), T); });
});
