'use strict';
// Light theme and breadboard view: off by default, both toggle, both are saved, and wiring still works on the breadboard.
const ROOT = require('path').resolve(__dirname, '..', '..');
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 7'], viewport: { width: 412, height: 1400 } })).newPage(), errs = []; // tall, so no dot hides under the bottom bar
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push(m); };
  await p.goto('file://' + ROOT + '/dist/index.html');
  await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); App.setTab('logic'); });
  const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  must(await bg() === 'rgb(13, 17, 23)', 'default is dark: ' + await bg());
  await p.locator('[data-cfg] > summary').tap(); await p.locator('[data-light]').check(); await p.waitForTimeout(200);
  must(await bg() === 'rgb(247, 241, 230)', 'light background: ' + await bg());
  await p.reload(); await p.waitForTimeout(400);
  must(await bg() === 'rgb(247, 241, 230)', 'light theme is saved');
  await p.evaluate(() => App.setTab('logic'));
  const ids = await p.evaluate(() => Missions.LOGIC.map((m) => m.id));
  await p.locator('.mitem').nth(ids.indexOf('T0') + 1).evaluate((x) => x.click());
  must(await p.locator('svg.cv.bread').count() === 0, 'breadboard is off by default');
  await p.locator('[data-bread]').tap();
  must(await p.locator('svg.cv.bread .swplate').count() >= 1 && await p.locator('svg.cv.bread .dome').count() >= 1, 'switch and LED drawn as parts');
  await p.locator('.palette button, .benchpal button').filter({ hasText: /^NOT$/ }).first().tap();
  must(await p.locator('svg.cv.bread .chip').count() === 1, 'the gate is drawn as a chip');
  const ports = await p.evaluate(() => ({ o: [...document.querySelectorAll('[data-out]')].map((e) => e.getAttribute('data-out')), i: [...document.querySelectorAll('[data-in]')].map((e) => e.getAttribute('data-in')) }));
  const nodes = await p.evaluate(() => [...document.querySelectorAll('[data-node]')].map((e) => e.getAttribute('data-node')));
  must(nodes.length === 3, 'three parts: ' + nodes.length);
  const gate = await p.evaluate(() => document.querySelector('.chip').closest('[data-node]').getAttribute('data-node'));
  const sw = await p.evaluate(() => document.querySelector('.swplate').closest('[data-node]').getAttribute('data-node'));
  const led = await p.evaluate(() => document.querySelector('.dome').closest('[data-node]').getAttribute('data-node'));
  await p.waitForTimeout(600); // let the page settle before reading positions
  const tap = async (sel) => {
    const c = await p.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
    await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(150);
  };
  await tap('[data-out="' + sw + '"]'); await tap('[data-in="' + gate + ':0"]');
  await tap('[data-out="' + gate + '"]'); await tap('[data-in="' + led + ':0"]');
  must(await p.locator('svg.cv.bread .wire').count() >= 2, 'two jumper wires, got ' + await p.locator('svg.cv .wire').count() + ' ports ' + JSON.stringify(ports));
  must(await p.locator('svg.cv.bread .dome.on').count() === 1, 'NOT of 0 lights the LED');
  await p.locator('[data-board-check]').tap(); await p.waitForTimeout(400);
  must(await p.evaluate(() => !!App.save.bread), 'view is saved');
  await p.locator('[data-bread]').tap();
  must(await p.locator('svg.cv.bread').count() === 0 && await p.locator('.chip').count() === 0, 'back to symbols');
  console.log(errs.length ? errs.join('\n') : 'themebread ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
