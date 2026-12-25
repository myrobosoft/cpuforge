'use strict';
// Phone: an opened hint wraps (no sideways page), "build the solution on the board" places a passing circuit worth one star,
// Undo brings the player's circuit back, and the Check button sits right under the board (also once, not twice).
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const lang of ['fa', 'en']) {
    const ctx = await b.newContext({ ...devices['Pixel 7'] }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    p.on('dialog', d => d.accept());
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang);
    await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = { logic: true }; App.save.unlockAll = true; App.persist(); App.setTab('logic'); });
    const wide = () => p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.querySelector('main').scrollWidth) - innerWidth);
    const ids = await p.evaluate(() => Missions.LOGIC.map(m => m.id));
    for (const id of ['T0', 'L4', 'B1', 'S5', 'B5']) {
      await p.locator('.mitem').nth(ids.indexOf(id) + 1).evaluate(e => e.click()); await p.waitForTimeout(150);
      for (let i = 0; i < 2; i++) await p.evaluate(() => { const x = document.querySelector('.hints button:not([data-sol-board])'); if (x) x.click(); });
      await p.waitForTimeout(150);
      must(await wide() <= 1, lang + ' ' + id + ': the opened hint keeps the page inside the screen, extra ' + await wide());
      await p.locator('[data-sol-board]').tap(); await p.waitForTimeout(500);
      must(await p.locator('svg.cv [data-node]').count() > 1, lang + ' ' + id + ': the solution is on the board');
      must(await p.locator('[data-board-check]').count() === 1, 'one Check button');
      const gap = await p.evaluate(() => document.querySelector('[data-board-check]').getBoundingClientRect().top - document.querySelector('.cvwrap').getBoundingClientRect().bottom);
      must(gap >= 0 && gap < 70, lang + ' ' + id + ': Check is right under the board, gap ' + gap);
      await p.locator('[data-board-check]').tap(); await p.waitForTimeout(300);
      const rec = await p.evaluate((k) => App.save.logic[k], id);
      must(rec && rec.stars === 1 && rec.best === null, lang + ' ' + id + ': passes with exactly one star and no record: ' + JSON.stringify(rec));
      must(await p.locator('[data-sol-star]').count() === 1, 'says why it is one star');
      must(await wide() <= 1, lang + ' ' + id + ': results fit, extra ' + await wide());
    }
    // the player's own circuit comes back with Undo
    await p.locator('.mitem').nth(ids.indexOf('L1') + 1).evaluate(e => e.click()); await p.waitForTimeout(150);
    await p.locator('.pal button').first().tap(); const mine = await p.locator('svg.cv [data-node]').count();
    for (let i = 0; i < 2; i++) await p.evaluate(() => { const x = document.querySelector('.hints button:not([data-sol-board])'); if (x) x.click(); });
    await p.locator('[data-sol-board]').tap(); await p.waitForTimeout(300);
    await p.locator('.benchact button').first().tap(); await p.waitForTimeout(200);
    must(await p.locator('svg.cv [data-node]').count() === mine, lang + ': Undo restores my circuit');
    // sandbox has no Check button
    await p.locator('.mitem').first().evaluate(e => e.click()); await p.waitForTimeout(150);
    must(!await p.locator('[data-board-check]').isVisible(), lang + ': no Check in the sandbox');
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'solveboard ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
