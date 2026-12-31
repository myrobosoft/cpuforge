'use strict';
// Arcade tab: frame stepping, rewind, play, character + maze editing, code errors, persistence.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1300, height: 1000 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const st = async () => { const e = p.locator('.ar-stats'); return { f: +await e.getAttribute('data-ar-frame'), s: +await e.getAttribute('data-ar-score'), x: +await e.getAttribute('data-ar-px'), y: +await e.getAttribute('data-ar-py'), d: await e.getAttribute('data-ar-done') }; };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=arcade'); await p.waitForSelector('[data-ar-canvas]');
  let s = await st(); must(s.f === 0 && s.x === 1 && s.y === 1, 'initial state ' + JSON.stringify(s));
  await p.evaluate(() => { window.__sfx = []; const o = App.sfx; App.sfx = (n, a) => { window.__sfx.push(n); return o(n, a); }; });
  await p.click('[data-ar-dir="right"]'); s = await st(); must(s.f === 1 && s.x === 2 && s.s === 10, 'one frame right ' + JSON.stringify(s));
  must((await p.evaluate(() => window.__sfx)).includes('click'), 'collecting a dot makes a sound');
  await p.click('[data-ar-dir="right"]'); await p.click('[data-ar-dir="down"]'); s = await st(); must(s.f === 3, 'three frames');
  await p.click('[data-ar-back]'); await p.click('[data-ar-back]'); s = await st(); must(s.f === 1 && s.x === 2 && s.y === 1, 'rewind two frames ' + JSON.stringify(s));
  await p.click('[data-ar-step]'); s = await st(); must(s.f === 2, 'next frame without input');
  await p.keyboard.press('ArrowLeft'); s = await st(); must(s.f === 3, 'keyboard moves a frame');
  await p.click('[data-ar-instr]'); must(await p.locator('.panel table.tt td').count() > 5, 'registers shown');
  // canvas actually drawn
  must(await p.evaluate(() => { const c = document.querySelector('[data-ar-canvas]'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 120) n++; return n > 500; }), 'canvas has content');
  // play until caught (idle player)
  await p.click('[data-ar-reset]'); await p.selectOption('[data-ar-speed]', '15'); await p.click('[data-ar-play]');
  await p.waitForFunction(() => document.querySelector('.ar-stats').getAttribute('data-ar-done') === 'caught', null, { timeout: 15000 });
  s = await st(); must(s.d === 'caught', 'caught while idle');
  must((await p.evaluate(() => window.__sfx)).includes('fail'), 'being caught makes a sound');
  // character editing: toggle a pixel, preset, colour; persists
  await p.click('[data-px="p0:0:0"]'); await p.click('[data-ar-preset="2"]');
  await p.fill('[data-ar-col="p"]', '#ff00ff');
  // maze editing: add a wall at (2,1) and the player cannot step right
  await p.click('[data-mz="2,1"]'); s = await st(); must(s.f === 0, 'maze edit restarts the game');
  await p.click('[data-ar-dir="right"]'); s = await st(); must(s.x === 1, 'new wall blocks the player ' + JSON.stringify(s));
  await p.click('[data-mz="0,0"]'); must(await p.locator('[data-mz="0,0"].wall').count() === 1, 'border stays a wall');
  await p.click('[data-mz="2,1"]'); // remove again
  // code errors
  await p.fill('[data-ar-code]', '  BOGUS R1\n'); await p.click('[data-ar-apply]');
  must(await p.locator('[data-ar-err]').count() === 1, 'assembly error shown');
  await p.click('text=/↺ Original|↺ برنامهٔ اصلی/'); must(await p.locator('[data-ar-err]').count() === 0, 'original program restores the game');
  // persistence
  await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('[data-ar-canvas]');
  must(await p.locator('[data-ar-col="p"]').inputValue() === '#ff00ff', 'colour persists');
  must(await p.locator('[data-px="p0:0:0"]').count() === 1, 'sprite grid present');
  // a CPU that cannot run the game (no stack) -> clear error, then fix by design
  await p.evaluate(() => { App.save.cfg = Object.assign({}, CPU.PRESETS.nano4); App.persist(); }); await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('[data-ar-canvas]');
  must(await p.locator('[data-ar-err]').count() === 1, 'nano-4 cannot run the game');
  // game challenges (CPU back to a working design first)
  await p.evaluate(() => { App.save.cfg = null; App.persist(); }); await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('[data-ar-canvas]');
  must(await p.locator('[data-ar-challenges] details').count() === 3, 'three challenges');
  await p.click('[data-ac="A1"] summary'); await p.click('[data-ac-check="A1"]'); must(await p.locator('[data-ac-stars="1"]').count() === 1, 'A1 starter: one star');
  p.once('dialog', d => d.accept()); await p.click('[data-ac="A1"] >> text=/Show a solution|نمایش پاسخ/'); await p.click('[data-ac-check="A1"]'); must(await p.locator('[data-ac-stars="3"]').count() === 1, 'A1 optimised: three stars');
  await p.click('[data-ac="A2"] summary'); await p.fill('[data-ac-seq]', '8, 8'); await p.click('[data-ac-check="A2"]'); must(await p.locator('[data-ac-flag]').count() === 0, 'A2 no flag for normal moves');
  await p.fill('[data-ac-seq]', '10'); await p.click('[data-ac-check="A2"]'); must(await p.locator('[data-ac-flag="FLAG{diagonal-skips-the-wall-check}"]').count() === 1, 'A2 flag');
  await p.click('[data-ac="A3"] summary'); await p.click('[data-ac-check="A3"]'); must(await p.locator('[data-ac-fixed]').count() === 0, 'A3 buggy is not fixed');
  await p.fill('[data-ac-code="A3"]', await p.evaluate(() => Arcade.PROGRAM)); await p.click('[data-ac-check="A3"]'); must(await p.locator('[data-ac-fixed]').count() === 1, 'A3 fixed');
  // mobile layout: no horizontal overflow
  const mp = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); mp.on('pageerror', e => errs.push('mobile ' + e));
  await mp.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=arcade'); await mp.waitForSelector('[data-ar-canvas]');
  must(await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), 'no horizontal overflow on phone');
  await b.close(); if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log('ARCADE UI OK');
})();
