'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  await p.evaluate(() => { App.save.tourSeen = { logic: true, cpu: true }; App.save.lastLogic = null; App.persist(); App.setTab('logic'); });
  await p.waitForSelector('[data-undo]'); await p.waitForTimeout(200);
  const must = (c, m) => { if (!c) errs.push(m); };
  const nodes = () => p.evaluate(() => { const k = Object.keys(App.save.circuits)[0]; const s = App.save.circuits[k]; return s ? s.nodes.length : 0; });
  must(await p.locator('[data-undo]').isDisabled() && await p.locator('[data-redo]').isDisabled(), 'undo/redo disabled on a fresh board');
  // add two parts from the palette
  const pal = p.locator('.pal button'); const n0 = await pal.count(); must(n0 >= 1, 'palette has parts');
  await pal.nth(0).click(); await p.waitForTimeout(200); await pal.nth(0).click(); await p.waitForTimeout(500);
  const n2 = await nodes(); must(n2 >= 4, 'two parts added (' + n2 + ')');
  must(!(await p.locator('[data-undo]').isDisabled()), 'undo enabled after edits');
  await p.click('[data-undo]'); await p.waitForTimeout(500); must(await nodes() === n2 - 1, 'undo removes the last part');
  await p.click('[data-undo]'); await p.waitForTimeout(500); must(await nodes() === n2 - 2, 'second undo');
  must(await p.locator('[data-undo]').isDisabled(), 'undo disabled again at the start');
  await p.click('[data-redo]'); await p.waitForTimeout(500); must(await nodes() === n2 - 1, 'redo brings a part back');
  // keyboard: Ctrl+Z then Ctrl+Y
  await p.keyboard.press('Control+z'); await p.waitForTimeout(500); must(await nodes() === n2 - 2, 'Ctrl+Z');
  await p.keyboard.press('Control+y'); await p.waitForTimeout(500); must(await nodes() === n2 - 1, 'Ctrl+Y');
  await p.keyboard.press('Control+Shift+z'); await p.waitForTimeout(300); must(await nodes() === n2, 'Ctrl+Shift+Z redoes too');
  // a new edit clears the redo stack
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300); await pal.nth(0).click(); await p.waitForTimeout(400);
  must(await p.locator('[data-redo]').isDisabled(), 'redo cleared by a new edit');
  // clear board is undoable
  await p.click('text=/^(Clear|پاک)/'); await p.waitForTimeout(400); const nc = await nodes();
  await p.click('[data-undo]'); await p.waitForTimeout(400); must(await nodes() > nc, 'clearing the board can be undone');
  console.log(errs.length ? errs.join('\n') : 'undo ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
