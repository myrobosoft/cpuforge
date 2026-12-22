'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const T = require('../../src/asmtrack.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1300 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept()); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=contest'); await p.waitForSelector('.chgrid');
  for (const id of ['A1', 'A2', 'A3', 'A4', 'A5']) must(await p.locator('.mitem[data-ct="' + id + '"]').count() === 1, id + ' listed');
  await p.click('.mitem[data-ct="A1"]'); await p.waitForSelector('[data-as-intro]'); must(await p.locator('[data-ct-code-val]').count() === 0, 'no share code for track problems');
  await p.selectOption('[data-ct-lang]', 'mini'); await p.fill('[data-ct-code]', T.REF.A1); await p.click('[data-ct-submit]'); await p.waitForTimeout(300);
  must(await p.locator('[data-ct-score="100"]').count() === 1, 'Mini reference assembler scores 100 on A1');
  await p.click('.mitem[data-ct="A4"]'); await p.selectOption('[data-ct-lang]', 'mini'); await p.fill('[data-ct-code]', T.REF.A4); await p.click('[data-ct-submit]'); await p.waitForTimeout(500);
  must(await p.locator('[data-ct-score="100"]').count() === 1, 'A4 (labels and jumps) scores 100'); must(await p.locator('[data-ct-compiled] pre').count() === 1, 'compiled assembly shown');
  await p.click('.mitem[data-ct="A5"]'); await p.selectOption('[data-ct-lang]', 'mini'); await p.fill('[data-ct-code]', T.REF.A5); await p.click('[data-ct-submit]'); await p.waitForTimeout(800);
  must(await p.locator('[data-ct-score="100"]').count() === 1, 'A5 (two passes) scores 100');
  await p.fill('[data-ct-code]', 'x = in(); out(x);'); await p.click('[data-ct-submit]'); must(await p.locator('[data-ct-score="100"]').count() === 0, 'a wrong assembler does not score 100');
  await p.waitForTimeout(300); await p.reload(); await p.waitForSelector('.chgrid'); must(/(100|۱۰۰)\/(100|۱۰۰)/.test(await p.locator('.mitem[data-ct="A1"]').innerText()), 'progress persists');
  console.log(errs.length ? errs.join('\n') : 'asmtrack ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
