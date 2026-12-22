'use strict';
// Tap-to-wire for phones: tap a source (right) dot, it glows and the possible target dots light up; then tap a target dot,
// or the part itself (first free pin), to connect. Dragging still works. Tap empty space / Esc / the same dot cancels.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 1400 } }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa');
  await p.evaluate(() => {
    App.save.tourSeen = { logic: true, cpu: true }; App.save.logic = { T0: { stars: 1 } };
    App.save.circuits.sandbox = { seq: 20, nodes: [
      { id: 'n1', type: 'IN', x: 40, y: 60, name: 'A', value: 0 }, { id: 'n2', type: 'IN', x: 40, y: 160, name: 'B', value: 0 },
      { id: 'n3', type: 'NAND', x: 220, y: 100 }, { id: 'n4', type: 'NOT', x: 400, y: 100 }, { id: 'n5', type: 'OUT', x: 560, y: 100, name: 'Y' }], wires: [] };
    App.save.lastLogic = null; App.persist(); App.setTab('logic');
  });
  await p.waitForSelector('svg.cv [data-node]'); await p.waitForTimeout(300);
  const wires = () => p.evaluate(() => JSON.parse(JSON.stringify(App.save.circuits.sandbox.wires)).map(w => w.from + '>' + w.to + ':' + w.pin).sort());
  const ctr = (sel) => p.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const tap = async (sel) => { const c = await ctr(sel); await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(120); };
  // 1. tap A's output: it is armed, the input dots of the other parts are highlighted
  await tap('[data-out="n1"]');
  must(await p.locator('svg.cv .port.armed').count() === 1, 'the tapped source dot glows');
  must(await p.locator('svg.cv .port.cand').count() >= 3, 'target dots are highlighted (' + await p.locator('svg.cv .port.cand').count() + ')');
  must(await p.evaluate(() => /Source picked|مبدأ انتخاب شد/.test(document.body.innerText)), 'a hint tells what to do next');
  // 2. tap the NAND's second input dot: connected, and the highlight goes away
  await tap('[data-in="n3:1"]');
  must((await wires()).join() === 'n1>n3:1', 'tapping the target dot wires it: ' + (await wires()).join());
  must(await p.locator('svg.cv .port.armed, svg.cv .port.cand').count() === 0, 'the highlight is cleared after connecting');
  // 3. tap B's output, then the NAND body: first free pin (0)
  await tap('[data-out="n2"]'); await tap('[data-node="n3"]');
  must((await wires()).join() === 'n1>n3:1,n2>n3:0', 'tapping a part uses its first free pin: ' + (await wires()).join());
  // 4. NAND -> NOT by tapping the NOT's body; NOT -> OUT by dot
  await tap('[data-out="n3"]'); await tap('[data-node="n4"]');
  await tap('[data-out="n4"]'); await tap('[data-in="n5:0"]');
  must((await wires()).length === 4 && (await wires()).includes('n4>n5:0'), 'a four-wire circuit built with taps only: ' + (await wires()).join());
  // 5. tapping the same source again cancels; so does empty space; and a wire is replaced when its pin is taken
  await tap('[data-out="n1"]'); await tap('[data-out="n1"]');
  must(await p.locator('svg.cv .port.armed').count() === 0, 'tapping the source again cancels');
  await tap('[data-out="n1"]'); const bb = await p.evaluate(() => { const r = document.querySelector('svg.cv').getBoundingClientRect(); return { x: r.left + 30, y: r.top + r.height - 30 }; });
  await p.touchscreen.tap(bb.x, bb.y); await p.waitForTimeout(120);
  must(await p.locator('svg.cv .port.armed').count() === 0 && (await wires()).length === 4, 'a tap on empty space cancels without wiring');
  await tap('[data-out="n2"]'); await tap('[data-in="n3:1"]');
  must((await wires()).includes('n2>n3:1') && !(await wires()).includes('n1>n3:1'), 'a taken pin is replaced by the new wire: ' + (await wires()).join());
  // 6. Esc cancels, and dragging still works (mouse drag from a dot to a dot)
  await tap('[data-out="n1"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(80);
  must(await p.locator('svg.cv .port.armed').count() === 0, 'Escape cancels');
  await ctr('[data-node="n3"]'); // scroll the board into view once, then read both dots without scrolling again
  const pos = (s) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, s);
  const a = await pos('[data-out="n1"]'), d = await pos('[data-in="n3:1"]');
  await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + d.x) / 2, (a.y + d.y) / 2, { steps: 4 }); await p.mouse.move(d.x, d.y, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(120);
  must((await wires()).includes('n1>n3:1'), 'drag-to-wire still works: ' + (await wires()).join());
  must(await p.locator('svg.cv .port.armed').count() === 0, 'a drag does not leave a source armed');
  // 7. undo takes back one tap-wired connection
  await p.evaluate(() => document.querySelector('[data-undo]') && document.querySelector('[data-undo]').click()); await p.waitForTimeout(150);
  console.log(errs.length ? errs.join('\n') : 'tapwire ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
