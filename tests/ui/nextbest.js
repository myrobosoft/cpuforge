'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
const { REF, build } = require(ROOT + '/tests/ref_logic.js');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); const must = (c, m) => { if (!c) errs.push(m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  const { c } = build('T0', REF.T0);
  await p.evaluate((c) => { App.save.tourSeen = { logic: true, cpu: true }; App.save.circuits.T0 = c; App.save.lastLogic = 'T0'; App.persist(); App.setTab('logic'); }, c);
  await p.waitForSelector('[data-undo]'); await p.waitForTimeout(300);
  must(await p.locator('[data-next]').count() === 0, 'no next button before checking');
  await p.click('button.primary:has-text("✔")'); await p.waitForTimeout(500);
  must(await p.locator('[data-best]').count() === 1, 'best bar shown after a solve');
  const nx = p.locator('[data-next]'); must(await nx.count() === 1, 'next-mission button after a solve');
  must((await nx.getAttribute('data-next')) === 'L1', 'next mission is L1, got ' + await nx.getAttribute('data-next'));
  await nx.click(); await p.waitForTimeout(400);
  must(await p.evaluate(() => App.save.lastLogic) === 'L1', 'next button switches mission');
  must(await p.locator('[data-next]').count() === 0, 'result cleared on the new mission');
  // "?" opens the help
  await p.keyboard.press('?'); await p.waitForSelector('.modal'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  must(await p.locator('.modal').count() === 0, '? opens and Escape closes the help');
  console.log(errs.length ? errs.join('\n') : 'nextbest ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
