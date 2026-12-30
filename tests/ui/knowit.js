'use strict';
// The first screen shows the menu at once: the "open every mission" switch lives only in ⚙, and each lab's long
// introduction is folded to one line.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const lang of ['en', 'fa']) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    must(await p.locator('[data-knowit]').count() === 0, lang + ': no shortcut block above the menu');
    const top = await p.evaluate(() => Math.round(document.querySelector('[data-menu]').getBoundingClientRect().top));
    must(top < 400, lang + ': the first lab tile is high on the first screen (' + top + ' px)');
    await p.click('[data-cfg] > summary'); await p.waitForTimeout(100);
    await p.locator('[data-cfg] input[type=checkbox]').first().check(); await p.waitForTimeout(200);
    must(await p.evaluate(() => App.save.unlockAll) === true, lang + ': ⚙ opens every mission');
    await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); });
    for (const k of ['mach', 'chal', 'contest', 'chip8', 'plc', 'robot', 'cluster', 'arcade', 'gfx', 'console', 'computer']) {
      await p.evaluate(x => App.setTab(x), k); await p.waitForTimeout(120);
      const d = p.locator('[data-notices] details.labintro, main details.labintro').first();
      must(await d.count() === 1, lang + ' ' + k + ': has a foldable intro');
      if (!await d.count()) continue;
      must(await d.evaluate(e => !e.open && e.getBoundingClientRect().height < 60), lang + ' ' + k + ': folded to one line');
      await d.locator('summary').click();
      must(await d.evaluate(e => e.open && e.querySelector('p').textContent.length > 60), lang + ' ' + k + ': opens with its text');
    }
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'knowit ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
