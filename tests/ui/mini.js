'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const M = require('../../src/mini.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1200 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept()); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=contest'); await p.waitForSelector('.chgrid');
  await p.click('.mitem[data-ct="P3"]'); await p.selectOption('[data-ct-lang]', 'mini'); await p.waitForTimeout(150);
  await p.fill('[data-ct-code]', 'a = in(); b = ; out(a);'); await p.click('[data-ct-submit]');
  must(await p.locator('[data-ct-minierr] li').count() === 1, 'syntax error shown with a message'); must(/1/.test(await p.locator('[data-ct-minierr] li').textContent()), 'error has a line number');
  await p.fill('[data-ct-code]', M.REF.P3); await p.click('[data-ct-submit]'); await p.waitForTimeout(200);
  must(await p.locator('[data-ct-score="100"]').count() === 1, 'Mini solution to P3 scores 100'); must(await p.locator('[data-ct-compiled] pre').count() === 1, 'compiled assembly is shown');
  must(/JNC|JC/.test(await p.locator('[data-ct-compiled] pre').textContent()), 'assembly looks right');
  await p.waitForTimeout(300); await p.reload(); await p.waitForSelector('.chgrid'); await p.click('.mitem[data-ct="P3"]');
  must((await p.inputValue('[data-ct-code]')).includes('while (a != b)'), 'Mini source and language persist');
  await p.selectOption('[data-ct-lang]', 'asm'); must(!(await p.inputValue('[data-ct-code]')).includes('while'), 'assembly text kept separately');
  console.log(errs.length ? errs.join('\n') : 'mini ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
