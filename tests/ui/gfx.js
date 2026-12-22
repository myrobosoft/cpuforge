'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright'); const G = require('../../src/gpu.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('dialog', d => d.accept());
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=gfx'); await p.waitForSelector('.chgrid');
  must(await p.locator('.mitem').count() === G.MISSIONS.length, 'mission list');
  for (const m of G.MISSIONS) {
    await p.click(`.mitem[data-gf="${m.id}"]`);
    await p.fill('[data-gf-code]', '  HLT\n'); await p.click('[data-gf-run]'); must(await p.locator('[data-gf-diff]').getAttribute('data-gf-diff') !== '0', m.id + ' empty program is wrong');
    await p.fill('[data-gf-code]', m.ref); await p.click('[data-gf-run]');
    must(await p.locator('[data-gf-diff="0"][data-gf-stars="3"]').count() === 1, m.id + ' reference gets 3 stars');
    const px = await p.evaluate(() => { const c = document.querySelector('[data-gf-yours]'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 150 && d[i] < 120) n++; return n; });
    must(px > 100, m.id + ' your canvas drawn');
  }
  await p.click('.mitem[data-gf="G1"]'); await p.fill('[data-gf-code]', '  LDI R0, 9\n  OUT R0\n  HLT\n'); await p.click('[data-gf-run]'); must(await p.locator('[data-gf-err]').count() >= 1, 'gpu error shown');
  await p.fill('[data-gf-code]', '  BOGUS\n'); await p.click('[data-gf-run]'); must(await p.locator('[data-gf-err]').count() === 1, 'asm error shown');
  await p.click('.mitem[data-gf="G4"]'); await p.click('[data-gf-ref]'); must((await p.inputValue('[data-gf-code]')).includes('RECT'), 'show solution');
  await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('.chgrid');
  must((await p.locator('.mitem[data-gf="G1"] .st').textContent()).includes('★★★'), 'stars persist');
  const mp = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); mp.on('pageerror', e => errs.push('mobile ' + e));
  await mp.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=gfx'); await mp.waitForSelector('.chgrid'); must(await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), 'no overflow on phone');
  await b.close(); if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log('GFX UI OK');
})();
