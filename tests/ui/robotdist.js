'use strict';
// v2.69: the robot lab's obstacle tracks (R10..R12), distance read-out, strip chart and the speed slider.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const ctx = await b.newContext({ viewport: { width: 1300, height: 1100 } }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=robot'); await p.waitForSelector('[data-rb-code]');
  await p.evaluate(() => { window.App.lang = 'en'; window.App.save.lang = 'en'; window.App.setTab('robot'); }); await p.waitForSelector('[data-rb-code]');
  must(await p.locator('[data-rb-chart]').count() === 1, 'the strip chart canvas is there');
  must(await p.locator('[data-rb-speed]').inputValue() === '5', 'the speed slider starts at 5');
  await p.locator('[data-rb-speed]').fill('12'); must((await p.locator('[data-rb-speedlbl]').innerText()).includes('12'), 'the speed label follows');
  must(await p.evaluate(() => window.App.save.robot.speed === 12 || JSON.stringify(window.App.save.robot).includes('"speed":12')), 'the speed is saved');
  must(await p.locator('[data-rb-dist]').count() === 0, 'no distance read-out on a line track');
  // R12: the maze
  await p.selectOption('[data-rb-task]', 'R12'); await p.waitForSelector('[data-rb-lang]');
  await p.selectOption('[data-rb-lang]', 'c'); await p.waitForSelector('[data-rb-ex]');
  await p.click('[data-rb-ex]'); must(/analogRead\(DISTANCE_LEFT\)/.test(await p.inputValue('[data-rb-code]')), 'the maze example reads the left distance');
  await p.click('[data-rb-step50]'); await p.waitForSelector('[data-rb-dist]');
  must(/^31\/8\/8$/.test(await p.locator('[data-rb-dist]').getAttribute('data-rb-dist')), 'the read-out at the start of the maze: front 31, left 8, right 8 cm: ' + await p.locator('[data-rb-dist]').getAttribute('data-rb-dist'));
  // the canvas draws walls: sample a pixel where the first wall piece is (left of the start, x about -130)
  const dark = await p.evaluate(() => { const cv = document.querySelector('[data-rb-canvas]'), c = cv.getContext('2d'); const d = c.getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 0x47 && d[i + 1] === 0x55 && d[i + 2] === 0x69) n++; return n; });
  must(dark > 2000, 'the walls are painted on the canvas: ' + dark);
  const chartInk = await p.evaluate(() => { const cv = document.querySelector('[data-rb-chart]'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 0x16 && d[i + 1] === 0xa3 && d[i + 2] === 0x4a) n++; return n; });
  must(chartInk > 50, 'the strip chart shows the wheel speed (green ink): ' + chartInk);
  await p.click('[data-rb-judge]'); await p.waitForSelector('[data-rb-stars]', { timeout: 60000 });
  must(await p.locator('[data-rb-stars]').getAttribute('data-rb-stars') === '111', 'the maze reference earns 3 stars: ' + await p.locator('[data-rb-stars]').getAttribute('data-rb-stars'));
  // R11: the box is drawn amber until it is taken away
  await p.selectOption('[data-rb-task]', 'R11'); await p.waitForSelector('[data-rb-lang]');
  const amber = () => p.evaluate(() => { const cv = document.querySelector('[data-rb-canvas]'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 0xf5 && d[i + 1] === 0x9e && d[i + 2] === 0x0b) n++; return n; });
  await p.selectOption('[data-rb-lang]', 'c'); await p.click('[data-rb-ex]'); await p.click('[data-rb-step]');
  must(await amber() > 50, 'the box on the line is painted amber');
  // R13: the sumo ring (black band) and the blue block are painted, and the example earns 3 stars
  await p.selectOption('[data-rb-task]', 'R13'); await p.waitForSelector('[data-rb-lang]'); await p.selectOption('[data-rb-lang]', 'c'); await p.click('[data-rb-ex]');
  const px = (r, g, bl) => p.evaluate(([r, g, bl]) => { const cv = document.querySelector('[data-rb-canvas]'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === r && d[i + 1] === g && d[i + 2] === bl) n++; return n; }, [r, g, bl]);
  must(await px(0x11, 0x18, 0x27) > 3000, 'the black ring band is painted: ' + await px(0x11, 0x18, 0x27));
  must(await px(0x25, 0x63, 0xeb) > 300, 'the block is painted blue: ' + await px(0x25, 0x63, 0xeb));
  await p.click('[data-rb-judge]'); await p.waitForSelector('[data-rb-stars]', { timeout: 60000 });
  must(await p.locator('[data-rb-stars]').getAttribute('data-rb-stars') === '111', 'the sumo reference earns 3 stars: ' + await p.locator('[data-rb-stars]').getAttribute('data-rb-stars'));
  // phone width: the chart and the canvas fit
  const m = await (await b.newContext({ ...devices['Pixel 7'], locale: 'en' })).newPage(); m.on('pageerror', e => errs.push(String(e)));
  await m.goto('file://' + ROOT + '/dist/index.html?lang=en&tab=robot'); await m.waitForSelector('[data-rb-chart]');
  must(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal scroll on a phone');
  console.log(errs.length ? errs.join('\n') : 'robotdist ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
