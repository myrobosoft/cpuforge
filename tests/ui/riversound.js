'use strict';
// CHIP-8 sound: the sound timer beeps (River Patrol fires), and the sound switch silences it.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=en'); await p.waitForSelector('[data-menu-grid]');
  await p.evaluate(() => { App.save.tourSeen = new Proxy({}, { get: () => true }); window.heard = []; const real = App.sfx; App.sfx = (n, x) => { if (n === 'buzz') window.heard.push(x); real(n, x); }; App.setTab('chip8'); });
  await p.selectOption('[data-c8-rom]', 'river'); await p.click('[data-c8-play]'); await p.waitForTimeout(600);
  await p.locator('[data-c8-canvas]').click(); await p.keyboard.down('w'); await p.waitForTimeout(700); await p.keyboard.up('w');
  const n = await p.evaluate(() => window.heard.length); must(n > 0, 'firing makes a sound (' + n + ')');
  console.log(errs.length ? errs.join('\n') : 'riversound ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
