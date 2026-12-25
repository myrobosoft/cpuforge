'use strict';
// Every other lab has a "show a solution" button that passes its own judge; on a phone no help topic, hint or lab runs off the side.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const ctx = await b.newContext({ ...devices['Pixel 7'] }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', d => d.accept());
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa');
  await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.save.unlockAll = true; });
  const wide = () => p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.querySelector('main').scrollWidth) - innerWidth);
  const solve = async (tab, judge, key) => {
    await p.evaluate(t => App.setTab(t), tab); await p.waitForTimeout(200);
    await p.locator('[data-sol="' + key + '"]').tap(); await p.waitForTimeout(150);
    await p.locator(judge).tap(); await p.waitForTimeout(1500);
    must(await wide() <= 1, tab + ' fits the screen');
  };
  await solve('mach', '[data-mc-judge]', 'mc');
  must(await p.evaluate(() => Object.values(App.save.mach.stars).some(n => n >= 1)), 'the machine solution passes');
  await solve('plc', '[data-pl-judge]', 'pl');
  must(await p.evaluate(() => Object.values(App.save.plc.stars).some(n => n >= 1)), 'the PLC solution passes');
  must(await p.evaluate(() => { const t = document.querySelector('[data-pl-code]'), j = document.querySelector('[data-pl-judge]'); return j.getBoundingClientRect().top - t.getBoundingClientRect().bottom < 70; }), 'PLC: Judge sits right under the editor');
  await solve('cluster', '[data-cl-judge]', 'cl');
  must(await p.evaluate(() => Object.values(App.save.cluster.stars).some(n => n >= 1)), 'the cluster solution passes');
  await p.evaluate(() => { App.save.robot = App.save.robot || {}; App.save.robot.lang = 'asm'; });
  await solve('robot', '[data-rb-judge]', 'rb');
  must(await p.evaluate(() => Object.values(App.save.robot.stars).some(n => n >= 1)), 'the robot solution passes');
  // every help topic fits (no sideways scrolling text)
  await p.evaluate(() => App.setTab('logic')); await p.locator('[data-help]').first().tap(); await p.waitForTimeout(200);
  const n = await p.locator('.mnav button').count(); must(n >= 10, 'help topics: ' + n);
  for (let i = 0; i < n; i++) {
    await p.evaluate(i => document.querySelectorAll('.mnav button')[i].click(), i);
    const bad = await p.evaluate(() => [...document.querySelectorAll('.mbody, .mbody *')].filter(e => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 4 && !e.closest('.dia-scroll') && e.tagName !== 'BUTTON').map(e => e.tagName + '.' + e.className).slice(0, 3));
    must(!bad.length, 'help topic ' + i + ' runs off the side: ' + bad.join());
  }
  console.log(errs.length ? errs.join('\n') : 'solveother ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
