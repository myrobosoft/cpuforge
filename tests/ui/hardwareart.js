'use strict';
// The hardware pictures follow the program: PLC parts switch on, the chip's LEDs show the port, the board shows the chosen
// parts, the console is a handheld with a d-pad, and cluster values appear between cores. No sideways scroll on a phone.
const ROOT = require('path').resolve(__dirname, '..', '..');
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 7'], viewport: { width: 412, height: 1400 } })).newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('dialog', (d) => d.accept());
  const must = (c, m) => { if (!c) errs.push(m); };
  await p.goto('file://' + ROOT + '/dist/index.html');
  await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.save.unlockAll = true; App.persist(); });
  const go = async (t) => { await p.evaluate((t) => App.setTab(t), t); await p.waitForTimeout(400); };
  const click = async (s) => { await p.locator(s).first().evaluate((x) => x.click()); await p.waitForTimeout(150); };
  const wide = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  await go('plc'); await click('[data-sol="pl"]'); await click('[data-pl-asm]');
  must(await p.locator('[data-pl-q] svg.dev').count() >= 1, 'PLC outputs are drawn as parts');
  must(await p.locator('.spin.on').count() === 0, 'motor is still before START');
  await click('[data-pl-in="0"]'); await click('[data-pl-scan]');
  must(await p.locator('.spin.on').count() === 1, 'motor spins when Q0 is on');
  must(await wide() <= 0, 'plc: no sideways scroll');

  await go('mach'); await click('[data-sol="mc"]'); await click('[data-mc-asm]');
  must(await p.locator('[data-art-chip="avr"] [data-led="1"]').count() === 0, 'LEDs dark before the program runs');
  await click('[data-mc-run]');
  const out = await p.locator('[data-art-chip]').getAttribute('data-art-out');
  must(out !== '' && await p.locator('[data-art-chip] [data-led="1"]').count() === Number(out).toString(2).split('1').length - 1, 'LEDs show PORTB = ' + out);
  must(await wide() <= 0, 'mach: no sideways scroll');

  await go('computer');
  must(await p.locator('[data-art-part="mem:onchip"]').count() === 1, 'board shows the default memory');
  await p.locator('[data-cm-sel="mem"]').selectOption('dram');
  must(await p.locator('[data-art-part="mem:dram"]').count() === 1, 'board follows the chosen memory');
  must(await wide() <= 0, 'computer: no sideways scroll');

  await go('console');
  const boxes = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.handheld [data-cn-key]')].map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('data-cn-key'), [r.x, r.y]]; })));
  must(boxes['4'][1] < boxes['1'][1] && boxes['8'][1] > boxes['1'][1] && boxes['1'][0] < boxes['2'][0] && boxes['16'][0] > boxes['2'][0], 'd-pad layout ' + JSON.stringify(boxes));
  must(await p.locator('.handheld [data-cn-canvas]').count() === 1, 'screen is inside the handheld');
  must(await wide() <= 0, 'console: no sideways scroll');

  await go('cluster'); await click('[data-sol="cl"]');
  let seen = 0; for (let i = 0; i < 6 && !seen; i++) { await click('[data-cl-step]'); seen = await p.locator('.clport').count(); }
  must(seen > 0, 'a value shows on the wire between cores');
  must(await wide() <= 0, 'cluster: no sideways scroll');

  console.log(errs.length ? errs.join('\n') : 'hardwareart ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
