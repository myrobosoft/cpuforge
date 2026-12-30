'use strict';
// Laptop screens: the logic board and its Check button are on the first screen; the mission text moves aside, and back when narrow.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const lang of ['fa', 'en']) {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 680 } }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); App.setTab('logic'); });
    await p.waitForTimeout(400);
    const bottom = async s => p.locator(s).first().evaluate(e => e.getBoundingClientRect().bottom);
    must(await bottom('svg.cv') <= 680, lang + ': whole board on screen (' + await bottom('svg.cv') + ')');
    must(await bottom('[data-board-check]') <= 680, lang + ': Check button on screen (' + await bottom('[data-board-check]') + ')');
    const inSide = () => p.evaluate(() => { const x = document.querySelector('[data-brief-side]'); return x.parentNode === document.querySelector('.lab').lastElementChild; });
    must(await inSide(), lang + ': mission text in the side column');
    await p.setViewportSize({ width: 900, height: 680 }); await p.waitForTimeout(300);
    must(!await inSide(), lang + ': mission text back above the board when narrow');
    await p.setViewportSize({ width: 1366, height: 680 }); await p.waitForTimeout(300);
    for (const [tab, sel] of [['plc', '[data-pl-code]'], ['robot', '[data-rb-code]'], ['mach', '[data-mc-code]']]) {
      await p.evaluate(t => App.setTab(t), tab); await p.waitForTimeout(300);
      must(await p.locator(sel).evaluate(e => e.getBoundingClientRect().height) <= 680 * 0.36, lang + ' ' + tab + ': editor leaves room for its buttons');
    }
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'desktop ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
