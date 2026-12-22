'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright'); const os = require('os');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 13'] }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  const shot = async n => p.screenshot({ path: os.tmpdir() + '/mob_' + n + '.png' });
  const overflow = async n => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) errs.push('H-overflow ' + n + ': ' + o + 'px'); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300); await shot('road'); await overflow('roadmap');
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic'); await p.waitForSelector('svg.cv'); await p.evaluate(() => { App.help.close && App.help.close(); });
  await shot('logic'); await overflow('logic');
  await p.evaluate(() => { App.save.cpuSub = 'program'; App.setTab('cpu'); }); await p.waitForTimeout(300); await shot('prog'); await overflow('program');
  await p.evaluate(() => { App.save.cpuSub = 'design'; App.setTab('cpu'); }); await p.waitForTimeout(300); await shot('design'); await overflow('design');
  console.log(errs.join('\n') || 'MOBILE OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
