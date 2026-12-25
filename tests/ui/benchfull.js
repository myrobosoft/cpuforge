'use strict';
// Phones: pinch with two fingers zooms the board (and a one-finger gesture is abandoned), and the "Full screen" button
// makes the workbench fill the screen, with a goal line and a Check button, and Esc / Exit brings it back.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const ctx = await b.newContext({ ...devices['Pixel 7'], locale: 'en' }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=en&tab=logic'); await p.waitForSelector('svg.cv');
  await p.evaluate(() => { App.save.seen = true; }); await p.locator('.mitem').nth(5).click(); await p.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q.x, y: q.y, id: i + 1 })) });
  const zoom = () => p.evaluate(() => App.save.zoom || 1);
  const wrapBox = async () => { await p.locator('svg.cv').scrollIntoViewIfNeeded(); return p.locator('.cvwrap').boundingBox(); };
  must(await zoom() >= 1, 'a phone starts at fit zoom: ' + await zoom());
  must(await p.evaluate(() => { const w = document.querySelector('.cvwrap').getBoundingClientRect(); return [...document.querySelectorAll('svg.cv [data-node]')].every(n => { const r = n.getBoundingClientRect(); return r.left >= w.left - 1 && r.right <= w.right + 1; }); }), 'a fresh board is fully in view');
  // pinch out on an empty part of the board
  let bx = await wrapBox(), cx = bx.x + bx.width / 2, cy = bx.y + bx.height * 0.7;
  await touch('touchStart', [{ x: cx - 20, y: cy }, { x: cx + 20, y: cy }]);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [{ x: cx - 20 - i * 6, y: cy }, { x: cx + 20 + i * 6, y: cy }]);
  await touch('touchEnd', []);
  const z1 = await zoom(); must(z1 > 1.8 && z1 <= 3, 'pinching out zooms in: ' + z1);
  must(await p.evaluate(() => App.save.zoomSet === true), 'the zoom is remembered as the player\'s choice');
  must(await p.evaluate(() => { const c = document.querySelector('.cvwrap'); return c.scrollWidth > c.clientWidth; }), 'the zoomed board can be panned');
  // pinch in again
  bx = await wrapBox(); cx = bx.x + bx.width / 2; cy = bx.y + bx.height * 0.7;
  await touch('touchStart', [{ x: cx - 80, y: cy }, { x: cx + 80, y: cy }]);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [{ x: cx - 80 + i * 7, y: cy }, { x: cx + 80 - i * 7, y: cy }]);
  await touch('touchEnd', []);
  const z2 = await zoom(); must(z2 < z1 - 0.5, 'pinching in zooms out: ' + z2 + ' < ' + z1);
  must(await p.evaluate(() => App.save.zoom >= 1), 'never below fit');
  must(await p.evaluate(() => !document.querySelector('.bench').classList.contains('full')), 'not full screen at first');
  // full screen
  await p.locator('[data-full]').scrollIntoViewIfNeeded(); await p.locator('[data-full]').tap(); await p.waitForTimeout(200);
  must(await p.evaluate(() => document.querySelector('.bench').classList.contains('full')), 'the Full screen button opens the workbench');
  const fb = await p.locator('.bench').boundingBox(), vp = p.viewportSize();
  must(Math.abs(fb.x) < 2 && Math.abs(fb.y) < 2 && fb.width >= vp.width - 2 && fb.height >= vp.height - 2, 'it covers the screen: ' + JSON.stringify(fb));
  must((await p.locator('.benchgoal').innerText()).length > 10, 'the goal is shown on top');
  must(await p.locator('[data-board-check]').isVisible(), 'a Check button is there');
  must(await p.locator('.pal button').first().isVisible(), 'the parts palette is there');
  must(await p.locator('[data-undo]').isVisible(), 'Undo is there');
  const cv = await p.locator('.cvwrap').boundingBox(); must(cv.height > vp.height * 0.4, 'the board gets most of the screen: ' + cv.height + ' of ' + vp.height);
  // a part can be added and the board still works in full screen
  const n0 = await p.evaluate(() => document.querySelectorAll('svg.cv [data-node]').length);
  await p.locator('.pal button:text-is("NOT")').tap(); await p.waitForTimeout(150);
  must(await p.evaluate(() => document.querySelectorAll('svg.cv [data-node]').length) === n0 + 1, 'adding a part works in full screen');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  must(await p.evaluate(() => !document.querySelector('.bench').classList.contains('full') && !document.documentElement.classList.contains('benchfull')), 'Escape leaves full screen');
  await p.locator('[data-full]').tap(); await p.waitForTimeout(150);
  await p.locator('[data-full]').tap(); await p.waitForTimeout(150);
  must(await p.evaluate(() => !document.querySelector('.bench').classList.contains('full')), 'the same button leaves full screen');
  await p.locator('[data-full]').tap(); await p.waitForTimeout(150);
  await p.locator('[data-board-check]').tap(); await p.waitForTimeout(300);
  must(await p.evaluate(() => !document.querySelector('.bench').classList.contains('full')), 'Check leaves full screen so the result is visible');
  must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
  console.log(errs.length ? errs.join('\n') : 'benchfull ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
