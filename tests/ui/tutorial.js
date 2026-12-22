'use strict';
// A brand-new player starts in tutorial T0; each checklist step must tick from real mouse actions.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const os = require('os');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1400, height: 950 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic'); await p.waitForSelector('svg.cv');
  const step = () => p.getAttribute('.tutorial', 'data-tut');
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  must(await step() === '0', 'starts at step 0, got ' + await step());
  await p.locator('.pal button:text-is("NOT")').click(); must(await step() === '1', 'after placing NOT -> 1, got ' + await step());
  const pt = async (sel, id) => p.evaluate(([s, i]) => { const e = [...document.querySelectorAll(s)].find(x => (x.getAttribute('data-out') || x.getAttribute('data-in')) === i); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [sel, id]);
  const ids = await p.evaluate(() => App.logicLab && null); // (ids found via DOM below)
  const info = await p.evaluate(() => [...document.querySelectorAll('[data-out]')].map(e => e.getAttribute('data-out')).concat(['|']).concat([...document.querySelectorAll('[data-in]')].map(e => e.getAttribute('data-in'))));
  const outs = info.slice(0, info.indexOf('|')), ins = info.slice(info.indexOf('|') + 1);
  // outs: A, NOT (order of creation); ins: Y(n?:0), NOT(n?:0)
  const A = outs[0], NOT = outs[1];
  const notIn = ins.find(i => i.split(':')[0] === NOT), yIn = ins.find(i => i !== notIn);
  const drag = async (a, c) => { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + c.x) / 2, (a.y + c.y) / 2, { steps: 4 }); await p.mouse.move(c.x, c.y, { steps: 4 }); await p.mouse.up(); };
  await drag(await pt('[data-out]', A), await pt('[data-in]', notIn)); must(await step() === '2', 'after A->NOT -> 2, got ' + await step());
  await drag(await pt('[data-out]', NOT), await pt('[data-in]', yIn)); must(await step() === '3', 'after NOT->Y -> 3, got ' + await step());
  const sw = await pt('[data-out]', A); await p.mouse.click(sw.x - 30, sw.y); must(await step() === '4', 'after flipping A -> 4, got ' + await step());
  await p.locator('button:has-text("✔")').first().click(); must(await step() === 'done', 'after Check -> done, got ' + await step());
  await p.screenshot({ path: os.tmpdir() + '/tut.png' });
  // L1 must not be locked even though the tutorial is a separate mission
  must(await p.locator('.mitem.lock').count() >= 0, 'sanity');
  must(await p.evaluate(() => !document.querySelectorAll('.mitem')[2].classList.contains('lock')), 'L1 is unlocked');
  console.log(errs.join('\n') || 'TUTORIAL OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
