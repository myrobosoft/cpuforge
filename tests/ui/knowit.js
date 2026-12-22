'use strict';
// A brand-new player can open every mission with one button; a returning player does not see it.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(400);
  must(await p.locator('[data-knowit-btn]').count() === 1, 'a new player sees the shortcut');
  must(await p.evaluate(() => !!App.save.unlockAll) === false, 'locked at first');
  await p.click('[data-knowit-btn]'); await p.waitForTimeout(300);
  must(await p.evaluate(() => App.save.unlockAll) === true, 'unlock all is on');
  must(await p.locator('[data-knowit-btn]').count() === 0, 'the shortcut disappears once used');
  // a returning player (some progress) never sees it
  await p.evaluate(() => { App.save.unlockAll = false; App.save.logic.T0 = { stars: 1 }; App.persist(); }); await p.reload(); await p.waitForTimeout(400);
  must(await p.locator('[data-knowit-btn]').count() === 0, 'not shown to a returning player');
  // English text exists (fresh player, switch language with the EN button)
  const q = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); q.on('pageerror', e => errs.push('pageerror ' + e.message));
  await q.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await q.waitForTimeout(300); await q.click('[data-lang]'); await q.waitForTimeout(300);
  must(/Already know this/.test(await q.textContent('[data-knowit]')), 'english text');
  console.log(errs.length ? errs.join('\n') : 'knowit ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
