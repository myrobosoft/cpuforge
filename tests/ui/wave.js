'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1400, height: 1000 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=cpu'); await p.waitForSelector('[data-tour]');
  await p.evaluate(() => { document.querySelectorAll('.subtabs button')[1].click(); }); await p.waitForSelector('[data-wave-rec]');
  await p.fill('textarea', '  LDI R0, 3\n  LDI R1, 0\nl:\n  ADD R1, R0\n  DEC R0\n  JNZ l\n  OUT R1\n  HLT\n'); await p.waitForTimeout(500);
  await p.click('[data-wave-rec]'); await p.waitForTimeout(200);
  const box = await p.locator('.wavecv').boundingBox(); must(box && box.height > 150, 'canvas grew to hold the rows');
  await p.mouse.click(box.x + 66 + 120, box.y + 60); const cur = await p.locator('[data-wave-read]').textContent(); must(/(cursor|نشانگر) = /.test(cur) && /PC=/.test(cur) && /R1=/.test(cur), 'cursor read-out: ' + cur);
  const t1 = +await p.locator('[data-wave-read]').getAttribute('data-wave-cursor'); await p.click('[data-wave-in]'); await p.click('[data-wave-fit]'); must(t1 > 0, 'cursor time');
  await p.evaluate(() => { document.querySelector('main details summary').click(); }); await p.click('[data-wave-sig="R5"]'); const h1 = (await p.locator('.wavecv').boundingBox()).height; must(h1 < box.height, 'unchecking a signal hides its row');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-wave-vcd]')]); const txt = require('fs').readFileSync(await dl.path(), 'utf8'); must(txt.includes('$enddefinitions') && /\$var wire 8 \S+ R1/.test(txt), 'VCD download');
  await p.screenshot({ path: process.env.SHOT || '/tmp/wave.png' });
  console.log(errs.length ? errs.join('\n') : 'wave ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
