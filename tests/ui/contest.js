'use strict';
// Contest tab in the real UI: every reference solution scores full marks, partial credit works, archive links are present.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const K = require('../../src/contest.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=contest'); await p.waitForSelector('.chgrid');
  must(await p.locator('.mitem').count() === K.PROBLEMS.length + require('../../src/asmtrack.js').PROBLEMS.length + 1, 'list has problems + archive');
  for (const pr of K.PROBLEMS) {
    await p.click(`.mitem[data-ct="${pr.id}"]`);
    must(await p.locator(`[data-ctpanel="${pr.id}"]`).count() === 1, pr.id + ' panel');
    await p.fill('[data-ct-code]', '  IN R0\n  OUT R0\n  HLT\n'); await p.click('[data-ct-submit]');
    must(await p.locator('[data-ct-res] tr[data-sub]').count() === 3, pr.id + ' three subtask rows');
    await p.fill('[data-ct-code]', K.REF[pr.id]); await p.click('[data-ct-submit]');
    must(await p.locator('[data-ct-score="100"]').count() === 1, pr.id + ' full score');
    must(await p.locator('[data-ct-res] tr.fail').count() === 0, pr.id + ' no failing rows');
  }
  must(await p.locator('[data-ct-total="600"]').count() === 1, 'total 600 after all solved');
  await p.click('.mitem[data-ct="P1"]'); await p.fill('[data-ct-code]', '  IN R0\n  OUT R0\n  HLT\n'); await p.click('[data-ct-submit]');
  must(await p.locator('[data-ct-score="20"]').count() === 1, 'partial credit 20');
  must(await p.locator('[data-ct-total="600"]').count() === 1, 'best score is kept');
  await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('.chgrid');
  must(await p.locator('[data-ct-total="600"]').count() === 1, 'scores persist');
  // R1.3: personal bests, share code, comparison
  await p.click('.mitem[data-ct="P1"]');
  must(await p.locator('[data-ct-pb="P1"]').count() === 1 && !/ندارد|No full/.test(await p.locator('[data-ct-pb="P1"]').textContent()), 'personal best shown after reload');
  await p.fill('[data-ct-code]', K.REF.P1); await p.click('[data-ct-submit]');
  const code = await p.locator('[data-ct-code-val]').getAttribute('data-ct-code-val'); must(K.parseCode(code).ok, 'share code valid: ' + code);
  await p.fill('[data-ct-cmp-in]', code); await p.click('[data-ct-cmp]');
  must(await p.locator('[data-cmp]').count() === 3 && (await p.locator('[data-cmp="cyc"] td').last().textContent()) === '0', 'self comparison has zero deltas');
  await p.fill('[data-ct-cmp-in]', code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a')); await p.click('[data-ct-cmp]');
  must(await p.locator('[data-ct-cmp-out] .msg.bad').count() === 1, 'typo code rejected');
  await p.fill('[data-ct-cmp-in]', 'nonsense'); await p.click('[data-ct-cmp]');
  must(await p.locator('[data-ct-cmp-out] .msg.bad').count() === 1, 'garbage rejected');
  await p.click('.mitem[data-ct="archive"]');
  must(await p.locator('[data-arch]').count() === K.ARCHIVE.length, 'archive entries');
  must(await p.locator('[data-ctpanel="archive"] a[href^="https://"]').count() >= 4, 'official links');
  const hrefs = await p.$$eval('[data-ctpanel="archive"] a', a => a.map(x => x.rel));
  must(hrefs.every(r => /noopener/.test(r)), 'links use noopener');
  await b.close(); if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log('contest UI ok');
})();
