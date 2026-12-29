'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require(require.resolve('playwright', { paths: [ROOT] }));
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  await p.evaluate(() => App.setTab('console')); await p.waitForTimeout(300);
  const ok = async (c, m) => { if (!(await p.evaluate(c))) errs.push('FAIL ' + m); };
  // switch to Mini
  await p.selectOption('[data-cn-lang]', 'mini'); await p.waitForTimeout(300);
  await ok(() => /Mini/.test(document.querySelector('[data-cn-interp]').value), 'stub shown');
  // stub: compiles but plays nothing -> judge says not yet
  await p.click('[data-cn-judge]'); await p.waitForTimeout(1500);
  await ok(() => !document.querySelector('[data-cn-jerr]'), 'stub compiles');
  // reference
  await p.click('[data-cn-ref]'); await p.waitForTimeout(200);
  await ok(() => /while \(run\)/.test(document.querySelector('[data-cn-interp]').value), 'ref loaded');
  await p.click('[data-cn-judge]'); await p.waitForTimeout(4000);
  await ok(() => document.querySelector('[data-cn-compiled]'), 'compiled asm shown');
  await ok(() => App.save.con.stars === 3, 'three stars with Mini ref');
  // run a game with the Mini interpreter
  await p.click('[data-cn-run]'); await p.waitForTimeout(1200); await p.click('[data-cn-run]');
  await ok(() => +document.querySelector('[data-cn-frames]').getAttribute('data-cn-frames') > 3, 'frames run on mini interpreter');
  // compile error shows
  await p.fill('[data-cn-interp]', 'x = ;'); await p.click('[data-cn-judge]'); await p.waitForTimeout(500);
  await ok(() => document.querySelector('[data-cn-jerr]') && /Line 1|خط 1/.test(document.querySelector('[data-cn-jerr]').textContent), 'compile error with line');
  // persistence + switching back keeps assembly
  await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => App.setTab('console')); await p.waitForTimeout(300);
  await ok(() => document.querySelector('[data-cn-lang]').value === 'mini' && document.querySelector('[data-cn-interp]').value === 'x = ;', 'mini source persisted');
  await p.selectOption('[data-cn-lang]', 'asm'); await p.waitForTimeout(300);
  await ok(() => !/x = ;/.test(document.querySelector('[data-cn-interp]').value), 'asm source separate');
  await ok(() => !/undefined|NaN/.test(document.body.innerText), 'no undefined');
  console.log(errs.length ? errs.join('\n') : 'console mini ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
