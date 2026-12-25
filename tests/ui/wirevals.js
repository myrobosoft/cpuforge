'use strict';
// Wire values: every wire shows the 0/1 it carries (so a circuit can be traced by eye), the "0/1 Values" button turns that off,
// an output nothing is wired to still shows its value, and in full screen the board fits the box (also when the phone is sideways).
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const ctx = await b.newContext({ ...devices['Pixel 7'], locale: 'en' }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=en');
  await p.evaluate(() => {
    App.save.tourSeen = { logic: true, cpu: true }; App.save.seen = true; App.save.logic = { T0: { stars: 1 } };
    const w = (id, from, to, pin) => ({ id, from, to, pin, fp: 0 });
    App.save.circuits.sandbox = { seq: 30, nodes: [
      { id: 'n1', type: 'IN', x: 40, y: 60, name: 'A', value: 1 }, { id: 'n2', type: 'IN', x: 40, y: 160, name: 'B', value: 0 },
      { id: 'n3', type: 'NAND', x: 220, y: 100 }, { id: 'n4', type: 'NOT', x: 400, y: 100 }, { id: 'n5', type: 'OUT', x: 560, y: 100, name: 'Y' },
      { id: 'n6', type: 'NOR', x: 220, y: 300 }],
      wires: [w('w1', 'n1', 'n3', 0), w('w2', 'n2', 'n3', 1), w('w3', 'n3', 'n4', 0), w('w4', 'n4', 'n5', 0)] };
    App.save.lastLogic = null; App.persist(); App.setTab('logic');
  });
  await p.waitForSelector('svg.cv [data-node]'); await p.waitForTimeout(300);
  const texts = () => p.evaluate(() => [...document.querySelectorAll('svg.cv .vbadge')].map(g => g.querySelector('text').textContent + (g.classList.contains('on') ? '+' : '-')));
  let t0 = await texts();
  must(await p.locator('[data-vals]').getAttribute('aria-pressed') === 'true', 'the Values button is on by default');
  // 4 wires + the NOR's output that nothing uses
  must(t0.length === 5, 'a badge per wire and one for the unused output: ' + t0.join());
  // A=1, B=0: A->NAND is 1, B->NAND is 0, NAND out is 1, NOT out is 0
  must(t0.slice().sort().join() === ['0-', '0-', '1+', '1+', '1+'].sort().join(), 'the values are right (A=1,B=0): ' + t0.join());
  // flip A with a tap: the badges follow (A->NAND goes 1 -> 0)
  const ones = (a) => a.filter(x => x.endsWith('+')).length;
  await p.locator('svg.cv [data-node="n1"]').first().tap(); await p.waitForTimeout(250);
  const t1 = await texts(); must(ones(t1) === ones(t0) - 1, 'flipping A updates the badges: ' + t0.join() + ' -> ' + t1.join());
  await p.locator('svg.cv [data-node="n1"]').first().tap(); await p.waitForTimeout(250);
  // switch off
  await p.locator('[data-vals]').tap(); await p.waitForTimeout(150);
  must(await p.locator('svg.cv .vbadge').count() === 0, 'switching Values off hides the badges');
  must(await p.evaluate(() => App.save.vals === false), 'the choice is saved');
  await p.locator('[data-vals]').tap(); await p.waitForTimeout(150);
  must(await p.locator('svg.cv .vbadge').count() === 5, 'and on again shows them');
  // badges are large enough to read on a phone (screen pixels)
  const px = await p.evaluate(() => { const r = document.querySelector('svg.cv .vbadge text').getBoundingClientRect(); return r.height; });
  must(px >= 8, 'badge text is at least 8px tall on a phone: ' + px);
  // badges never block taps: the part under one can still be reached
  must(await p.evaluate(() => [...document.querySelectorAll('svg.cv .vbadge')].every(g => g.getAttribute('pointer-events') === 'none')), 'badges let taps through');
  // full screen: every part is inside the visible box (portrait and sideways), and sideways the board gets real height
  const view = () => p.evaluate(() => { const w = document.querySelector('.cvwrap').getBoundingClientRect(); const ns = [...document.querySelectorAll('svg.cv [data-node]')];
    return { bw: Math.round(w.width), bh: Math.round(w.height), all: ns.every(n => { const r = n.getBoundingClientRect(); return r.left >= w.left - 1 && r.right <= w.right + 1 && r.top >= w.top - 1 && r.bottom <= w.bottom + 1; }) }; });
  await p.locator('[data-full]').scrollIntoViewIfNeeded(); await p.locator('[data-full]').tap(); await p.waitForTimeout(250);
  let f = await view(); must(f.all, 'full screen, portrait: every part is in view ' + JSON.stringify(f));
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(350);
  f = await view(); must(f.all, 'full screen, sideways: every part is in view ' + JSON.stringify(f));
  must(f.bh >= 200, 'sideways the board box is at least 200px tall: ' + JSON.stringify(f));
  must(f.bw >= 600, 'and wide: ' + JSON.stringify(f));
  must(!await p.locator('[data-board-check]').isVisible() && await p.locator('.pal button').first().isVisible(), 'the parts are reachable sideways (the sandbox has nothing to check)');
  must(await p.evaluate(() => { const r = document.querySelector('.bench').getBoundingClientRect(); return r.height <= innerHeight + 1 && document.querySelector('.bench').scrollHeight <= innerHeight + 2; }), 'sideways, the workbench needs no vertical scrolling');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  console.log(errs.length ? errs.join('\n') : 'wirevals ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
