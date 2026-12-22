'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const C = require('../../src/cluster.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const attr = (sel, a) => p.locator(sel).getAttribute(a);
  const fillAll = async (srcs) => { for (let i = 0; i < srcs.length; i++) await p.fill('[data-cl-src="' + i + '"]', srcs[i]); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=cluster'); await p.waitForSelector('[data-cl-task]');
  must(await p.locator('[data-cl-src]').count() === 2, 'C1 has two cores');
  // empty cores: the machine deadlocks, not hangs
  await p.click('[data-cl-play]'); await p.waitForTimeout(500); must(await attr('[data-cl-status]', 'data-cl-status') === 'deadlock', 'starter programs deadlock and are reported');
  // a compile error is shown with the core and line
  await fillAll(['MOV IN, N', '']); await p.click('[data-cl-compile]'); must(await p.locator('[data-cl-err]').count() === 1, 'compile error shown');
  // correct solution: run by steps, then judge
  const t1 = C.TASKS[0]; await fillAll(t1.ref); await p.click('[data-cl-compile]'); must(await p.locator('[data-cl-err]').count() === 0, 'no error for the reference');
  for (let i = 0; i < 6; i++) await p.click('[data-cl-step]'); must(+await attr('[data-cl-status]', 'data-cl-cycles') === 6, 'six single cycles');
  await p.click('[data-cl-back]'); must(+await attr('[data-cl-status]', 'data-cl-cycles') === 5, 'back undoes one cycle');
  await p.click('[data-cl-play]'); await p.waitForTimeout(1200); must(await attr('[data-cl-status]', 'data-cl-status') === 'done', 'the run completes');
  must((await attr('[data-cl-out]', 'data-cl-out')) === '7,-3,1,15,21,-9,9,3', 'output is 2x+1 for every input');
  await p.click('[data-cl-judge]'); must(await attr('[data-cl-stars]', 'data-cl-stars') === '111', 'reference earns 3 stars on C1');
  // C2: grid vs one core
  await p.selectOption('[data-cl-task]', 'C2'); await p.waitForSelector('[data-cl-src="3"]'); must(await p.locator('[data-cl-src]').count() === 4, 'C2 has a 2x2 grid');
  const t2 = C.TASKS[1]; await fillAll(t2.ref); await p.click('[data-cl-judge]'); must(await attr('[data-cl-stars]', 'data-cl-stars') === '111', 'reference grid earns 3 stars on C2 (faster than one core)');
  await p.click('[data-cl-single]'); await p.waitForSelector('[data-cl-src="0"]'); must(await p.locator('[data-cl-src]').count() === 1, 'one-core mode shows one editor');
  await fillAll(t2.refSingle); await p.click('[data-cl-judge]'); const one = await attr('[data-cl-one]', 'data-cl-one'); must(/^\d+$/.test(one) && +one > 700, 'one-core total cycles reported (' + one + ')');
  await p.click('[data-cl-single]'); must(await p.locator('[data-cl-src]').count() === 4, 'back to the grid');
  // a swapped collector fails
  await fillAll([t2.ref[0], t2.ref[1], t2.ref[2], 'MOV W, OUT\nMOV N, OUT']); await p.click('[data-cl-judge]'); must((await attr('[data-cl-stars]', 'data-cl-stars'))[1] === '0', 'wrong order fails the hidden-test star');
  await fillAll(t2.ref); await p.waitForTimeout(400);
  const total = +await attr('[data-cl-total]', 'data-cl-total'); must(total >= 6, 'stars are counted (' + total + ')');
  await p.reload(); await p.waitForSelector('[data-cl-src]'); must((await p.inputValue('[data-cl-src="1"]')).includes('JEZ'), 'programs persist after reload');
  must(!/undefined|NaN/.test(await p.evaluate(() => document.body.innerText)), 'no undefined/NaN');
  console.log(errs.length ? errs.join('\n') : 'cluster ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
