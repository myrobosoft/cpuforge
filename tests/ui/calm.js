'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  must(await p.locator('[data-daily]').count() === 1 && await p.locator('[data-profile]').count() === 1, 'daily and profile cards shown by default');
  await p.click('details.cfg > summary'); await p.click('[data-calm]'); await p.waitForTimeout(500);
  must(await p.locator('[data-daily]').count() === 0 && await p.locator('[data-profile]').count() === 0, 'calm mode hides both cards');
  await p.reload(); await p.waitForTimeout(500);
  must(await p.locator('[data-daily]').count() === 0, 'calm mode survives a reload');
  await p.click('details.cfg > summary'); await p.click('[data-calm]'); await p.waitForTimeout(500);
  must(await p.locator('[data-daily]').count() === 1, 'turning calm off brings the cards back');
  console.log(errs.length ? errs.join('\n') : 'calm ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
