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
  // a fixed sandbox circuit (switch, NOT, LED well apart), so the test does not depend on where new parts land
  await p.evaluate(() => App.setTab('roadmap'));
  await p.evaluate(() => {
    App.save.circuits.sandbox = { seq: 20, nodes: [{ id: 'n1', type: 'IN', x: 40, y: 100, name: 'A', value: 0 }, { id: 'n2', type: 'NOT', x: 260, y: 100 }, { id: 'n3', type: 'OUT', x: 460, y: 100, name: 'Y' }], wires: [] };
    App.save.lastLogic = null; App.persist(); App.setTab('logic');
  });
  await p.locator('.mitem').first().evaluate((x) => x.click());
  await p.waitForSelector('svg.cv [data-node="n2"]'); await p.waitForTimeout(600);
  must(await p.locator('svg.cv.bread').count() === 0, 'breadboard is off by default');
  await p.locator('[data-bread]').tap(); await p.waitForTimeout(400);
  must(await p.locator('svg.cv.bread .swplate').count() === 1 && await p.locator('svg.cv.bread .dome').count() === 1 && await p.locator('svg.cv.bread .chip').count() === 1, 'switch, chip and LED drawn as parts');
  const tap = async (sel) => {
    const c = await p.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
    await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(150);
  };
  const state = () => p.evaluate(() => JSON.stringify(App.save.circuits.sandbox.wires.map((w) => w.from + '>' + w.to)) + ' armed=' + document.querySelectorAll('.port.armed').length);
  await tap('[data-out="n1"]'); await tap('[data-in="n2:0"]');
  must(await p.locator('svg.cv.bread .wire').count() === 1, 'switch to chip: ' + await state());
  await tap('[data-out="n2"]'); await tap('[data-in="n3:0"]');
  must(await p.locator('svg.cv.bread .wire').count() === 2, 'chip to LED: ' + await state());
  must(await p.locator('svg.cv.bread .dome.on').count() === 1, 'NOT of 0 lights the LED');
  must(await p.evaluate(() => !!App.save.bread), 'view is saved');
  await p.locator('[data-bread]').tap();
  must(await p.locator('svg.cv.bread').count() === 0 && await p.locator('.chip').count() === 0, 'back to symbols');
  console.log(errs.length ? errs.join('\n') : 'themebread ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
