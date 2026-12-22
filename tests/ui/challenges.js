'use strict';
// Challenges tab in the real UI: every attack is won by typing its input, every defence by typing its patch.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright'); const C = require('../../src/challenges.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=chal'); await p.waitForSelector('.chgrid');
  must(await p.locator('.mitem').count() === C.LIST.length, 'challenge list');
  for (const ch of C.LIST) {
    await p.click(`.mitem[data-ch="${ch.id}"]`);
    must(await p.locator(`[data-chpanel="${ch.id}"]`).count() === 1, ch.id + ' panel');
    if (ch.kind === 'attack') {
      // wrong first, then right
      await p.fill('[data-ch-in]', ch.solution.map(v => v ^ 1).join(', ')); await p.click('[data-ch-run]');
      must(await p.locator('[data-flag]').count() === 0, ch.id + ' wrong input must not give the flag');
      await p.fill('[data-ch-in]', ch.solution.join(', ')); await p.click('[data-ch-run]');
      must(await p.locator(`[data-flag="${ch.flag}"]`).count() === 1, ch.id + ' flag after solution');
      must(await p.locator('[data-cycles]').count() === 1, ch.id + ' shows cycles');
    } else {
      await p.fill('[data-ch-code]', ch.solution); await p.click('[data-ch-check]');
      must(await p.locator(`[data-flag="${ch.flag}"]`).count() === 1, ch.id + ' flag after patch');
      await p.click('text=/↺/'); await p.click('[data-ch-check]');
      must(await p.locator('[data-ch-res] .tt tr.fail, [data-ch-res] .msg.bad').count() > 0, ch.id + ' starter code must show a failure');
    }
  }
  // hints and progress survive a reload
  await p.click('.mitem[data-ch="X1"]'); await p.click('[data-hint]'); must(await p.locator('.hintlist .msg').count() === 1, 'hint shows');
  await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('.chgrid');
  must((await p.locator('.mitem .st:has-text("✓")').count()) === C.LIST.length, 'all solved marks persist');
  // phone: no horizontal overflow
  const m = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  await m.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=chal'); await m.waitForSelector('.chgrid');
  for (const id of ['X1', 'X3', 'X5']) { await m.click(`.mitem[data-ch="${id}"]`); const o = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth); must(o <= 1, 'phone overflow ' + id + ' ' + o); }
  await m.screenshot({ path: require('os').tmpdir() + '/chal_mobile.png' });
  await p.click('.mitem[data-ch="X3"]'); await p.screenshot({ path: require('os').tmpdir() + '/chal.png' });
  console.log(errs.join('\n') || 'CHALLENGES UI OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
