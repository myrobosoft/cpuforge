'use strict';
// Touch multi-select: the "Select" toggle makes taps add/remove parts and a finger drag on empty space draw a box.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage(); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa');
  await p.evaluate(() => {
    App.save.tourSeen = { logic: true, cpu: true }; App.save.updBannerSeen = true;
    App.save.circuits.sandbox = { seq: 20, nodes: [
      { id: 'n1', type: 'IN', x: 20, y: 40, name: 'A', value: 0 }, { id: 'n2', type: 'NAND', x: 120, y: 40 }, { id: 'n3', type: 'NOT', x: 220, y: 40 },
      { id: 'n4', type: 'OUT', x: 320, y: 40, name: 'Y' }, { id: 'n5', type: 'NOR', x: 220, y: 160 }], wires: [
      { id: 'w1', from: 'n1', to: 'n2', pin: 0 }, { id: 'w2', from: 'n1', to: 'n2', pin: 1 }, { id: 'w3', from: 'n2', to: 'n3', pin: 0 }, { id: 'w4', from: 'n3', to: 'n4', pin: 0 }] };
    App.save.lastLogic = null; App.save.logic = { T0: { stars: 1 } }; App.persist(); App.setTab('logic');
  });
  await p.waitForSelector('svg.cv [data-node]'); await p.waitForTimeout(400);
  const btn = p.locator('[data-selmode]'); must(await btn.count() === 1, 'the Select button exists');
  must(await btn.getAttribute('aria-pressed') === 'false', 'starts off');
  const selN = () => p.locator('svg.cv .node.sel').count();
  const centre = async (id) => { await p.locator('[data-node="' + id + '"]').scrollIntoViewIfNeeded(); return p.evaluate((id) => { const r = document.querySelector('[data-node="' + id + '"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, l: r.left, t: r.top }; }, id); };
  await btn.scrollIntoViewIfNeeded(); await btn.tap(); await p.waitForTimeout(150);
  must(await btn.getAttribute('aria-pressed') === 'true', 'tapping turns it on');
  // taps add parts one by one
  let c = await centre('n2'); await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(120);
  c = await centre('n3'); await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(120);
  must(await selN() === 2, 'two taps select two parts, got ' + await selN());
  c = await centre('n3'); await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(120);
  must(await selN() === 1, 'tapping a selected part again removes it, got ' + await selN());
  // a finger drag on empty space draws a box (real touch events through CDP)
  const cdp = await ctx.newCDPSession(p);
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const a = await centre('n1'), d = await centre('n4');
  const x0 = Math.max(2, a.l - 6), y0 = Math.max(2, a.t - 8);
  await touch('touchStart', x0, y0);
  for (let i = 1; i <= 8; i++) await touch('touchMove', x0 + (d.l + d.w + 10 - x0) * i / 8, y0 + (d.t + d.h + 10 - y0) * i / 8);
  const drawn = await p.locator('svg.cv .marq').count();
  await touch('touchEnd', 0, 0); await p.waitForTimeout(200);
  must(drawn === 1, 'a box is drawn while the finger moves, got ' + drawn);
  must(await selN() >= 4, 'the box selects the top row on top of the earlier pick, got ' + await selN());
  must(!(await p.evaluate(() => document.querySelector('svg.cv [data-node="n5"]').classList.contains('sel'))), 'the loose NOR (outside the box) stays unselected');
  // the very first tap after a finger-drawn box must still register (no stuck gesture)
  c = await centre('n5'); await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(150);
  must(await p.evaluate(() => document.querySelector('svg.cv [data-node="n5"]').classList.contains('sel')), 'the first tap after a box adds the NOR');
  // delete the group through the toolbar and undo
  const del = p.locator('[data-selmode] + button'); await del.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const bx = await del.boundingBox(); await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.waitForTimeout(250);
  must(await p.evaluate(() => App.save.circuits.sandbox.nodes.length) === 0, 'delete removes all five selected parts');
  await p.locator('[data-undo]').tap(); await p.waitForTimeout(250);
  must(await p.evaluate(() => App.save.circuits.sandbox.nodes.length) === 5, 'undo restores them');
  // turning it off restores normal behaviour: a tap selects exactly one part
  await btn.scrollIntoViewIfNeeded(); await btn.tap(); await p.waitForTimeout(150);
  must(await btn.getAttribute('aria-pressed') === 'false', 'tapping again turns it off');
  c = await centre('n5'); await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(120);
  c = await centre('n2'); await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(120);
  must(await selN() === 1, 'with the mode off a tap selects one part only, got ' + await selN());
  console.log(errs.length ? errs.join('\n') : 'selmode ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
